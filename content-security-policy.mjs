/**
 * The site's Content-Security-Policy, built in one place for
 * next.config.mjs (every response) and src/middleware.ts (admin and login).
 *
 * It allows only what the site really loads: its own origin, the Supabase
 * project (product images, admin sign-in), the Google Maps embed on Contact,
 * and Vercel's preview toolbar on preview deployments.
 *
 * With a `nonce` (admin and login, where the owner's session and customer
 * data live) only scripts carrying that per-request nonce run.
 * shortcut: public pages keep script-src 'unsafe-inline' because Next's
 * inline bootstrap scripts would otherwise need a nonce, which makes a page
 * uncacheable; give them a nonce too if public pages ever handle secrets.
 *
 * @param {{ nonce?: string }} [options]
 * @returns {string}
 */
export function contentSecurityPolicy({ nonce } = {}) {
  const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const preview = process.env.VERCEL_ENV === "preview";
  const dev = process.env.NODE_ENV !== "production";
  const scripts = nonce
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'`
    : `'self' 'unsafe-inline'${preview ? " https://vercel.live" : ""}`;

  return [
    "default-src 'self'",
    `script-src ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${supabase}${preview ? " https://vercel.live https://vercel.com" : ""}`,
    "font-src 'self' data:",
    `connect-src 'self' ${supabase} ${supabase.replace(/^https/, "wss")}${preview ? " https://vercel.live wss://ws-us3.pusher.com" : ""}`,
    `frame-src https://www.google.com${preview ? " https://vercel.live" : ""}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}
