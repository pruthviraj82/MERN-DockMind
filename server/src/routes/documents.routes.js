import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadPdf } from '../middleware/upload.js';
import * as documents from '../controllers/documents.controller.js';

const router = Router();

router.use(requireAuth); // everything below needs a valid token, checked before the file is read

router.post('/preview', uploadPdf, documents.previewPdf);

export default router;