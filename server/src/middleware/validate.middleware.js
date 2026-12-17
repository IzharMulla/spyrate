import { AppError } from '../utils/AppError.js';

/**
 * Validates req.body against a Zod schema and strips unknown keys
 * to prevent mass-assignment (e.g. injecting role: "admin").
 */
export function validateBody(schema) {
  return function validateMiddleware(req, res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, details));
    }

    req.body = result.data;
    return next();
  };
}

/**
 * Validates req.query against a Zod schema (rejecting repeated array params
 * or invalid filter values) and stores parsed output on req.validatedQuery.
 */
export function validateQuery(schema) {
  return function validateQueryMiddleware(req, res, next) {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || 'query',
        message: issue.message,
      }));
      return next(new AppError('Invalid query parameters', 400, details));
    }

    req.validatedQuery = result.data;
    return next();
  };
}
