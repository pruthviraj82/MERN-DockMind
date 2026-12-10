import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema } from '../validators/auth.schemas.js';
import * as auth from '../controllers/auth.controller.js';
import { authLimiter } from '../middleware/rateLimit.js';
const router = Router();
router.post('/register', authLimiter, validate(registerSchema), auth.register);
router.post('/login', authLimiter, validate(loginSchema), auth.login);
router.post('/register', validate(registerSchema), auth.register);
router.post('/login', validate(loginSchema), auth.login);
router.get('/me', requireAuth, auth.me);

export default router;