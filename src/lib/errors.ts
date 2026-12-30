export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export const badRequest = (message = "Bad request", details?: unknown) =>
  new AppError(400, "bad_request", message, details);
export const unauthorized = (message = "Unauthorized") =>
  new AppError(401, "unauthorized", message);
export const forbidden = (message = "Forbidden") =>
  new AppError(403, "forbidden", message);
export const notFound = (message = "Not found") =>
  new AppError(404, "not_found", message);
export const conflict = (message = "Conflict") =>
  new AppError(409, "conflict", message);
export const tooMany = (message = "Rate limit exceeded") =>
  new AppError(429, "rate_limited", message);
export const serverError = (message = "Internal server error") =>
  new AppError(500, "internal_error", message);

export function asAppError(e: unknown): AppError {
  if (e instanceof AppError) return e;
  const message = e instanceof Error ? e.message : "Internal server error";
  return new AppError(500, "internal_error", message);
}
