import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Express knows this is an error handler because it has FOUR parameters.
export function errorHandler(err, req, res, next) {
  const status = err.status ?? err.statusCode ?? 500;
  const isServerError = status >= 500;

  if (isServerError) console.error(err);

  res.status(status).json({
    message:
      isServerError && env.NODE_ENV === 'production'
        ? 'Something went wrong'
        : err.message,
    ...(isServerError && env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}