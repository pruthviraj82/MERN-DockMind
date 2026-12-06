import { HttpError } from '../utils/httpError.js';

// validate(schema) returns a middleware that checks req.body
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

  if (!result.success) {
    const message = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
      .join('; ');
    return next(new HttpError(400, message));
  }

  req.body = result.data; // the cleaned values (trimmed, lowercased)
  next();
};