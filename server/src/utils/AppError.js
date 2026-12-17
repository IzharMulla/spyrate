/**
 * Operational application error with an HTTP status code.
 * Thrown by services/middleware for expected failures (400, 401, 403, 404, 409).
 */
export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
