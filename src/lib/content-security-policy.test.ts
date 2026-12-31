import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "../../content-security-policy.mjs";

describe("contentSecurityPolicy", () => {
  it("public pages: inline scripts allowed, every other directive in place", () => {
    const csp = contentSecurityPolicy();
    expect(csp).toContain("'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
  });

  it("admin and login: only scripts with this request's nonce, same other directives", () => {
    const csp = contentSecurityPolicy({ nonce: "abc123" });
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src"));
    expect(scriptSrc).toContain("'nonce-abc123' 'strict-dynamic'");
    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("worker-src 'self'"); // the owner's alerts (public/admin-sw.js)
  });
});
