import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_ERROR';
  const message =
    statusCode >= 500 && env.nodeEnv === 'production'
      ? 'An unexpected internal error occurred'
      : err.message || 'An unexpected error occurred';

  if (statusCode >= 500 && env.nodeEnv !== 'test') {
    console.error('[EventFlow Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    code,
    message,
    ...(err.details ? { details: err.details } : {}),
  });
}
