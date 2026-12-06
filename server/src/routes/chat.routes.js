import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { chatSchema } from '../validators/chat.schemas.js';
import * as chat from '../controllers/chat.controller.js';

const router = Router();

router.post('/', requireAuth, validate(chatSchema), chat.chat);
router.post('/stream', requireAuth, validate(chatSchema), chat.chatStream);

export default router;