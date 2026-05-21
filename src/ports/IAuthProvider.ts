/**
 * Port for authentication operations.
 *
 * Implementations:
 * - SupabaseAuthAdapter (default, free tier 50K MAU)
 * - (future) ClerkAuthAdapter
 * - (future) Auth0Adapter
 *
 * v1 scope: only the shop owner authenticates (single user).
 * No public signup, no OAuth, no MFA. Email + password only.
 *
 * Used by admin route middleware to gate access to /admin/*.
 */
export interface IAuthProvider {
  /**
   * Sign in with email and password.
   * Used by the admin login page.
   *
   * @param credentials - Email and password
   * @returns The authenticated session
   * @throws UnauthorizedError if credentials are invalid
   * @throws ExternalServiceError if the auth service is unavailable
   */
  signIn(credentials: AuthCredentials): Promise<AuthSession>;

  /**
   * Sign out the current user, invalidating their session.
   * Safe to call even if no session exists (idempotent).
   *
   * @throws ExternalServiceError if the auth service is unavailable
   */
  signOut(): Promise<void>;

  /**
   * Get the current authenticated session, if any.
   * Used by middleware to verify a user is logged in.
   *
   * @returns The session if authenticated, null otherwise
   */
  getSession(): Promise<AuthSession | null>;

  /**
   * Get the currently authenticated user without full session details.
   * Lighter than getSession() — useful when you only need the user identity.
   *
   * @returns The user if authenticated, null otherwise
   */
  getCurrentUser(): Promise<AuthUser | null>;
}

/**
 * Credentials for signing in.
 */
export interface AuthCredentials {
  email: string;
  password: string;
}

/**
 * An authenticated session.
 */
export interface AuthSession {
  /** The authenticated user */
  user: AuthUser;
  /** Opaque access token (used as Authorization: Bearer header) */
  accessToken: string;
  /** When this session expires (use to schedule refresh) */
  expiresAt: Date;
}

/**
 * An authenticated user's identity.
 */
export interface AuthUser {
  /** Stable unique ID across sessions */
  id: string;
  /** Email address (verified) */
  email: string;
  /** Display name if set, otherwise null */
  displayName: string | null;
  /** Role for authorization (v1: only "owner") */
  role: AuthRole;
  /** When the account was created */
  createdAt: Date;
}

/**
 * User roles for authorization.
 * v1 only uses "owner". Future: "staff", "admin", etc.
 */
export type AuthRole = "owner";
