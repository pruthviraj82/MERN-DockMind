import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createConversationSchema,
  renameConversationSchema,
} from '../validators/conversation.schemas.js';
import * as conversations from '../controllers/conversations.controller.js';

const router = Router();

router.use(requireAuth);

router.get('/', conversations.list);
router.post('/', validate(createConversationSchema), conversations.create);
router.patch('/:id', validate(renameConversationSchema), conversations.rename);
router.delete('/:id', conversations.remove);
router.get('/:id/messages', conversations.messages);

export default router;