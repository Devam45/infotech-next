/**
 * Web Push without a message: it only wakes the owner's device, whose service
 * worker (public/admin-sw.js) then asks this site, with the owner's sign-in,
 * who is waiting. So Google, Apple and Mozilla, who carry the push, never see
 * a customer's name or problem, and nothing has to be encrypted for them.
 */

import { createECDH, createPrivateKey, sign, type KeyObject } from "node:crypto";
import type { IOwnerAlert, IPushDevices } from "@/ports/IOwnerAlert";
import { logger } from "@/lib/logger";

const TIMEOUT_MS = 5_000;
const HOUR_S = 3_600;

const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");

export class WebPushAlert implements IOwnerAlert {
  readonly publicKey: string;
  private readonly key: KeyObject;

  /** Throws on a private key that isn't 32 bytes in base64url (P-256). */
  constructor(
    privateKey: string,
    /** Whom a push service may contact about these pushes: the site's address. */
    private readonly contact: string,
    private readonly devices: IPushDevices,
    private readonly send: typeof fetch = fetch,
  ) {
    const pair = createECDH("prime256v1");
    pair.setPrivateKey(privateKey, "base64url");
    const point = pair.getPublicKey();
    this.publicKey = point.toString("base64url");
    this.key = createPrivateKey({
      format: "jwk",
      key: {
        kty: "EC",
        crv: "P-256",
        d: privateKey,
        x: point.subarray(1, 33).toString("base64url"),
        y: point.subarray(33).toString("base64url"),
      },
    });
  }

  async ring(only?: string[]): Promise<void> {
    try {
      const addresses = only ?? (await this.devices.list());
      await Promise.all(addresses.map((address) => this.push(address)));
    } catch (err) {
      logger.error("owner alert failed", { err: err instanceof Error ? err.message : String(err) });
    }
  }

  private async push(address: string): Promise<void> {
    const service = new URL(address).origin;
    try {
      const res = await this.send(address, {
        method: "POST",
        headers: {
          Authorization: `vapid t=${this.token(service)}, k=${this.publicKey}`,
          TTL: String(12 * HOUR_S),
          Urgency: "high",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      // Alerts were turned off, or the browser is gone.
      if (res.status === 404 || res.status === 410) await this.devices.remove(address);
      else if (!res.ok) logger.warn("owner alert refused", { service, status: res.status });
    } catch (err) {
      logger.warn("owner alert not delivered", {
        service,
        err: err instanceof Error ? err.message : String(err),
      });
    }
  }

  /** Proves to the push service that the push is ours (VAPID, RFC 8292). */
  private token(service: string): string {
    const body = `${encode({ typ: "JWT", alg: "ES256" })}.${encode({
      aud: service,
      exp: Math.floor(Date.now() / 1000) + 12 * HOUR_S,
      sub: this.contact,
    })}`;
    const signature = sign("sha256", Buffer.from(body), {
      key: this.key,
      dsaEncoding: "ieee-p1363",
    });
    return `${body}.${signature.toString("base64url")}`;
  }
}
