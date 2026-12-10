import rateLimit from 'express-rate-limit';
import { HttpError } from '../utils/httpError.js';

// Routes the rejection through our normal error handler, so the JSON shape stays consistent
function limitHandler(req, res, next) {
  next(new HttpError(429, 'Too many requests. Please try again later.'));
}

// Guards register/login against password-guessing and signup spam
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitHandler,
});

// A broad safety net on every /api/* route
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitHandler,
});

// Protects your free LLM quota: keyed per logged-in user, not per IP
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
    keyGenerator: (req) => req.user?.id ?? ipKeyGenerator(req.ip),
  handler: limitHandler,
});