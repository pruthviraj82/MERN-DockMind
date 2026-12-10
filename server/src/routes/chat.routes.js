import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { chatSchema } from '../validators/chat.schemas.js';
import * as chat from '../controllers/chat.controller.js';
import { chatLimiter } from '../middleware/rateLimit.js';
const router = Router();

router.post('/', requireAuth, chatLimiter, validate(chatSchema), chat.chat);
router.post('/stream', requireAuth, chatLimiter, validate(chatSchema), chat.chatStream);

router.post('/', requireAuth, validate(chatSchema), chat.chat);
router.post('/stream', requireAuth, validate(chatSchema), chat.chatStream);

export default router;