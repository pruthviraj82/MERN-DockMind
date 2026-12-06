import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { searchSchema } from '../validators/search.schemas.js';
import * as search from '../controllers/search.controller.js';

const router = Router();

router.post('/', requireAuth, validate(searchSchema), search.searchDocuments);

export default router;