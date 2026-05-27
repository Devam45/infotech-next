/**
 * Supabase implementation of IAuthProvider (email/password, owner only).
 *
 * v1 scope: a single user (the shop owner) signs in to reach /admin.
 * No public signup, OAuth, or MFA. Maps Supabase's auth session/user shapes
 * to our vendor-neutral AuthSession/AuthUser and translates errors.
 */

import type { SupabaseClient, User as SupabaseUser } from "@supabase/supabase-js";
import type { IAuthProvider, AuthCredentials, AuthSession, AuthUser } from "@/ports/IAuthProvider";
import { UnauthorizedError, ExternalServiceError } from "@/lib/errors";
import { createSupabaseAuthClient } from "./client";

export class SupabaseAuthAdapter implements IAuthProvider {
  private readonly db: SupabaseClient;

  constructor(client?: SupabaseClient) {
    this.db = client ?? createSupabaseAuthClient();
  }

  /** Map a Supabase user to our AuthUser (role is always "owner" in v1). */
  private toAuthUser(u: SupabaseUser): AuthUser {
    return {
      id: u.id,
      email: u.email ?? "",
      displayName: (u.user_metadata?.display_name as string | undefined) ?? null,
      role: "owner",
      createdAt: new Date(u.created_at),
    };
  }

  async signIn(credentials: AuthCredentials): Promise<AuthSession> {
    const { data, error } = await this.db.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      // Invalid credentials -> Unauthorized; anything else -> service error.
      if (/invalid|credential|password|email/i.test(error.message)) {
        throw new UnauthorizedError("Invalid email or password");
      }
      throw new ExternalServiceError("supabase-auth", `sign in failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }

    if (!data.session || !data.user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    return {
      user: this.toAuthUser(data.user),
      accessToken: data.session.access_token,
      // expires_at is Unix seconds; default to +1h if absent.
      expiresAt: new Date((data.session.expires_at ?? Math.floor(Date.now() / 1000) + 3600) * 1000),
    };
  }

  async signOut(): Promise<void> {
    const { error } = await this.db.auth.signOut();
    // Idempotent: signing out with no session is not an error for us.
    if (error && !/session|missing|not.*found/i.test(error.message)) {
      throw new ExternalServiceError("supabase-auth", `sign out failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }
  }

  async getSession(): Promise<AuthSession | null> {
    const { data, error } = await this.db.auth.getSession();
    if (error) {
      throw new ExternalServiceError("supabase-auth", `get session failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }
    if (!data.session || !data.session.user) return null;
    return {
      user: this.toAuthUser(data.session.user),
      accessToken: data.session.access_token,
      expiresAt: new Date((data.session.expires_at ?? 0) * 1000),
    };
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    // getUser() verifies the token against the auth server (trustworthy).
    const { data, error } = await this.db.auth.getUser();
    if (error) {
      // No session -> not an error for our contract; return null.
      if (/session|missing|not.*found|jwt|token/i.test(error.message)) return null;
      throw new ExternalServiceError("supabase-auth", `get user failed: ${error.message}`, {
        retryable: true,
        cause: error,
      });
    }
    if (!data.user) return null;
    return this.toAuthUser(data.user);
  }
}
