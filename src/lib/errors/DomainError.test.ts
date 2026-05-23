import { describe, it, expect } from "vitest";
import {
  DomainError,
  ValidationError,
  NotFoundError,
  ConflictError,
  ExternalServiceError,
  UnauthorizedError,
} from "./index";

describe("DomainError hierarchy", () => {
  it("NotFoundError is instanceof its own class, DomainError, and Error", () => {
    const err = new NotFoundError("Product", "abc-123");
    expect(err).toBeInstanceOf(NotFoundError);
    expect(err).toBeInstanceOf(DomainError);
    expect(err).toBeInstanceOf(Error);
  });

  it("NotFoundError carries entity, identifier, statusCode, and code", () => {
    const err = new NotFoundError("Product", "abc-123");
    expect(err.entity).toBe("Product");
    expect(err.identifier).toBe("abc-123");
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NOT_FOUND");
    expect(err.message).toBe("Product not found: abc-123");
    expect(err.name).toBe("NotFoundError");
  });

  it("ValidationError defaults to 400 and carries field details", () => {
    const err = new ValidationError("Invalid input", {
      fields: { customer_phone: "Must be a valid Indian phone number" },
    });
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.fields).toEqual({
      customer_phone: "Must be a valid Indian phone number",
    });
  });

  it("ConflictError maps to 409", () => {
    const err = new ConflictError("Slug already exists");
    expect(err.statusCode).toBe(409);
    expect(err).toBeInstanceOf(DomainError);
  });

  it("ExternalServiceError carries service name and retryable flag", () => {
    const err = new ExternalServiceError("gemini", "rate limited", {
      retryable: true,
    });
    expect(err.statusCode).toBe(503);
    expect(err.service).toBe("gemini");
    expect(err.retryable).toBe(true);
    expect(err.message).toContain("gemini");
  });

  it("UnauthorizedError maps to 401 with a default message", () => {
    const err = new UnauthorizedError();
    expect(err.statusCode).toBe(401);
    expect(err.message).toBe("Unauthorized");
  });

  it("supports error chaining via cause", () => {
    const original = new Error("connection refused");
    const err = new ExternalServiceError("supabase", "db error", {
      cause: original,
    });
    expect(err.cause).toBe(original);
  });

  it("can catch any domain error via the DomainError base", () => {
    const errors = [
      new ValidationError("x"),
      new NotFoundError("X", "1"),
      new ConflictError("x"),
      new ExternalServiceError("s", "x"),
      new UnauthorizedError(),
    ];
    for (const err of errors) {
      expect(err).toBeInstanceOf(DomainError);
    }
    expect(errors.length).toBe(5);
  });
});
