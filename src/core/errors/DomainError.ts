/**
 * Domain error hierarchy.
 *
 * All errors thrown intentionally by core business logic and adapters
 * extend DomainError. This lets each layer distinguish "expected" domain
 * failures (handle gracefully) from unexpected errors (bugs, crashes).
 *
 * Usage:
 *   throw new NotFoundError("Product", productId);
 *
 *   try { ... } catch (err) {
 *     if (err instanceof NotFoundError) return 404;
 *     if (err instanceof DomainError) return err.statusCode;
 *     throw err; // unexpected — let it bubble
 *   }
 *
 * Each error carries an HTTP-style statusCode so API routes can map
 * domain errors to responses without a giant switch statement.
 */

/**
 * Base class for all domain errors.
 * Never thrown directly — always throw a specific subclass.
 */
export abstract class DomainError extends Error {
  /** HTTP-style status code this error maps to (used by API routes). */
  abstract readonly statusCode: number;

  /** Stable machine-readable error code (used by clients and logs). */
  abstract readonly code: string;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    // Set the name to the actual subclass name (NotFoundError, etc.)
    this.name = this.constructor.name;
    // Preserve the original error if one caused this (error chaining)
    if (options?.cause !== undefined) {
      this.cause = options.cause;
    }
    // CRITICAL: restore the prototype chain so `instanceof` works correctly
    // after TypeScript downlevels the class to ES5/ES2015.
    // Without this, `err instanceof NotFoundError` can return false.
    Object.setPrototypeOf(this, new.target.prototype);
    // Capture a clean stack trace (V8/Node only — guarded for other runtimes)
    if (typeof Error.captureStackTrace === "function") {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Input failed validation (e.g., Zod schema rejected it).
 * Maps to HTTP 400 Bad Request.
 */
export class ValidationError extends DomainError {
  readonly statusCode = 400;
  readonly code = "VALIDATION_ERROR";

  /**
   * Optional per-field error details, e.g.,
   * { customer_phone: "Must be a valid Indian phone number" }
   */
  readonly fields?: Record<string, string>;

  constructor(message: string, options?: { fields?: Record<string, string>; cause?: unknown }) {
    super(message, { cause: options?.cause });
    this.fields = options?.fields;
  }
}

/**
 * A requested entity does not exist.
 * Maps to HTTP 404 Not Found.
 */
export class NotFoundError extends DomainError {
  readonly statusCode = 404;
  readonly code = "NOT_FOUND";

  /** The type of entity that wasn't found (e.g., "Product"). */
  readonly entity: string;
  /** The identifier that was searched for. */
  readonly identifier: string;

  constructor(entity: string, identifier: string, options?: { cause?: unknown }) {
    super(`${entity} not found: ${identifier}`, { cause: options?.cause });
    this.entity = entity;
    this.identifier = identifier;
  }
}

/**
 * The operation conflicts with existing state (e.g., duplicate slug,
 * unique constraint violation, trying to create something that exists).
 * Maps to HTTP 409 Conflict.
 */
export class ConflictError extends DomainError {
  readonly statusCode = 409;
  readonly code = "CONFLICT";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, { cause: options?.cause });
  }
}

/**
 * An external service (LLM, database, email, storage) failed in a way
 * that is not the caller's fault — network error, 5xx, timeout, rate limit.
 * Maps to HTTP 503 Service Unavailable.
 *
 * The orchestrator may catch this to trigger fallback (e.g., Gemini -> Groq).
 */
export class ExternalServiceError extends DomainError {
  readonly statusCode = 503;
  readonly code = "EXTERNAL_SERVICE_ERROR";

  /** Which service failed (e.g., "gemini", "supabase", "resend"). */
  readonly service: string;
  /** Whether retrying might succeed (rate limits and timeouts are retryable). */
  readonly retryable: boolean;

  constructor(
    service: string,
    message: string,
    options?: { retryable?: boolean; cause?: unknown },
  ) {
    super(`[${service}] ${message}`, { cause: options?.cause });
    this.service = service;
    this.retryable = options?.retryable ?? false;
  }
}

/**
 * Authentication or authorization failed — not logged in, invalid
 * credentials, or insufficient permissions.
 * Maps to HTTP 401 Unauthorized.
 */
export class UnauthorizedError extends DomainError {
  readonly statusCode = 401;
  readonly code = "UNAUTHORIZED";

  constructor(message = "Unauthorized", options?: { cause?: unknown }) {
    super(message, { cause: options?.cause });
  }
}
