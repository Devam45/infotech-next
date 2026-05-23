/**
 * Barrel export for the domain error hierarchy.
 * Import from "@/core/errors" instead of individual files.
 */

export {
  DomainError,
  ValidationError,
  NotFoundError,
  ConflictError,
  ExternalServiceError,
  UnauthorizedError,
} from "./DomainError";
