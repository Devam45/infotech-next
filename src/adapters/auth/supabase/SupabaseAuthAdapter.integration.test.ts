/**
 * Integration tests for SupabaseAuthAdapter.
 * Hits the REAL Supabase auth — requires .env.local with:
 *   TEST_OWNER_EMAIL, TEST_OWNER_PASSWORD  (a confirmed user you created)
 *
 * Proves login/logout works and the session is retrievable (acceptance).
 */

import { describe, it, expect } from "vitest";
import { SupabaseAuthAdapter } from "./SupabaseAuthAdapter";

const email = process.env.TEST_OWNER_EMAIL!;
const password = process.env.TEST_OWNER_PASSWORD!;

describe("SupabaseAuthAdapter (integration)", () => {
  it("signIn() with valid credentials returns a session", async () => {
    const auth = new SupabaseAuthAdapter();
    const session = await auth.signIn({ email, password });
    expect(session.accessToken).toBeTruthy();
    expect(session.user.email).toBe(email);
    expect(session.user.role).toBe("owner");
    expect(session.expiresAt.getTime()).toBeGreaterThan(Date.now());
  }, 20000);

  it("session persists: after signIn, getSession and getCurrentUser return the user", async () => {
    const auth = new SupabaseAuthAdapter();
    await auth.signIn({ email, password });

    const session = await auth.getSession();
    expect(session).not.toBeNull();
    expect(session?.user.email).toBe(email);

    const user = await auth.getCurrentUser();
    expect(user).not.toBeNull();
    expect(user?.email).toBe(email);
    expect(user?.role).toBe("owner");
  }, 20000);

  it("signIn() with wrong password throws (UnauthorizedError)", async () => {
    const auth = new SupabaseAuthAdapter();
    await expect(auth.signIn({ email, password: "definitely-wrong-password" })).rejects.toThrow();
  }, 20000);

  it("signOut() clears the session", async () => {
    const auth = new SupabaseAuthAdapter();
    await auth.signIn({ email, password });
    expect(await auth.getCurrentUser()).not.toBeNull();

    await auth.signOut();
    const after = await auth.getCurrentUser();
    expect(after).toBeNull();
  }, 20000);

  it("signOut() is idempotent (safe with no session)", async () => {
    const auth = new SupabaseAuthAdapter();
    await expect(auth.signOut()).resolves.toBeUndefined();
  }, 20000);

  it("getCurrentUser() returns null when not signed in", async () => {
    const auth = new SupabaseAuthAdapter();
    expect(await auth.getCurrentUser()).toBeNull();
  }, 20000);
});
