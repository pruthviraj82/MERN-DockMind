import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

export function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Turns any error into a status code and a safe message
function describe(err) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return { status: 413, message: `File too large (maximum ${env.MAX_UPLOAD_MB} MB)` };
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return { status: 400, message: "Send the PDF in a form field named 'file'" };
    }
    return { status: 400, message: err.message };
  }
  return { status: err.status ?? err.statusCode ?? 500, message: err.message };
}

// Express knows this is an error handler because it has FOUR parameters.
export function errorHandler(err, req, res, next) {
  const { status, message } = describe(err);
  const isServerError = status >= 500;

  if (isServerError) console.error(err);

  res.status(status).json({
    message: isServerError && env.NODE_ENV === 'production' ? 'Something went wrong' : message,
    ...(isServerError && env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
}