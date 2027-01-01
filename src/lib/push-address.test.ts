import { describe, expect, it } from "vitest";
import { isPushAddress } from "./push-address";

describe("isPushAddress", () => {
  it("takes only the browsers' own push services", () => {
    for (const good of [
      "https://web.push.apple.com/abc",
      "https://fcm.googleapis.com/fcm/send/def",
      "https://wns2-pn1p.notify.windows.com/w/?token=x",
    ])
      expect(isPushAddress(good)).toBe(true);
    for (const bad of [
      "http://web.push.apple.com/abc",
      "https://evil.example/fcm.googleapis.com",
      "https://notweb.push.apple.com.evil.example/",
      "https://169.254.169.254/",
      "nonsense",
    ])
      expect(isPushAddress(bad)).toBe(false);
  });
});
