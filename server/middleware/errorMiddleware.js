import config from '../config/env.js';

export class HttpError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const message =
    status >= 500 && config.nodeEnv === 'production'
      ? 'Internal server error. Please try again later.'
      : err.message || 'An unexpected error occurred.';

  if (status >= 500) {
    console.error('[TimeThief API Error]', err);
  }

  const payload = { error: message };
  if (err.details) {
    payload.details = err.details;
  }

  res.status(status).json(payload);
}
