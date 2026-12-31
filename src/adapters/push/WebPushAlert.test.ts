import { createECDH, createPublicKey, verify } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { IPushDevices } from "@/ports/IOwnerAlert";
import { WebPushAlert } from "./WebPushAlert";

const pair = createECDH("prime256v1");
pair.generateKeys();
const secret = pair.getPrivateKey("base64url").padStart(43, "A");

const PHONE = "https://web.push.apple.com/abc";
const LAPTOP = "https://fcm.googleapis.com/fcm/send/def";

function setup(answer: (url: string) => Response | Promise<Response>) {
  const devices = {
    list: vi.fn(async () => [PHONE, LAPTOP]),
    add: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined),
  } satisfies IPushDevices;
  const send = vi.fn(async (url: string, _init: RequestInit) => answer(url));
  const alert = new WebPushAlert(secret, "https://shop.example", devices, send as never);
  return { alert, devices, send };
}

describe("WebPushAlert", () => {
  it("rings every device with a token its push service can check, and sends it nothing else", async () => {
    const { alert, send } = setup(() => new Response(null, { status: 201 }));
    await alert.ring();

    expect(send.mock.calls.map(([url]) => url)).toEqual([PHONE, LAPTOP]);
    const init = send.mock.calls[0]![1];
    expect(init.body).toBeUndefined();
    const { Authorization } = init.headers as Record<string, string>;
    const [, token, key] = /^vapid t=(\S+), k=(\S+)$/.exec(Authorization!)!;
    expect(key).toBe(alert.publicKey);

    const [head, claims, signature] = token!.split(".") as [string, string, string];
    const read = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString());
    expect(read(head)).toEqual({ typ: "JWT", alg: "ES256" });
    expect(read(claims)).toMatchObject({
      aud: "https://web.push.apple.com",
      sub: "https://shop.example",
    });
    const hours = (read(claims).exp - Date.now() / 1000) / 3600;
    expect(hours).toBeGreaterThan(1);
    expect(hours).toBeLessThan(24);

    const point = Buffer.from(key!, "base64url");
    const publicKey = createPublicKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        x: point.subarray(1, 33).toString("base64url"),
        y: point.subarray(33).toString("base64url"),
      },
    });
    expect(
      verify(
        "sha256",
        Buffer.from(`${head}.${claims}`),
        { key: publicKey, dsaEncoding: "ieee-p1363" },
        Buffer.from(signature, "base64url"),
      ),
    ).toBe(true);
  });

  it("forgets a device that turned alerts off, and still rings the others", async () => {
    const { alert, devices } = setup(
      (url) => new Response(null, { status: url === PHONE ? 410 : 201 }),
    );
    await alert.ring();
    expect(devices.remove.mock.calls).toEqual([[PHONE]]);
  });

  it("never throws: the customer's request is saved already", async () => {
    const down = setup(() => Promise.reject(new Error("offline")));
    await expect(down.alert.ring()).resolves.toBeUndefined();
    expect(down.devices.remove).not.toHaveBeenCalled();
    down.devices.list.mockRejectedValueOnce(new Error("no table"));
    await expect(down.alert.ring()).resolves.toBeUndefined();
  });

  it("can ring one device only", async () => {
    const { alert, send } = setup(() => new Response(null, { status: 201 }));
    await alert.ring([LAPTOP]);
    expect(send.mock.calls.map(([url]) => url)).toEqual([LAPTOP]);
  });
});
