import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { uploadPdf } from '../middleware/upload.js';
import * as documents from '../controllers/documents.controller.js';

const router = Router();

router.use(requireAuth);

router.post('/', uploadPdf, documents.uploadDocument);
router.get('/', documents.listDocuments);
router.delete('/:id', documents.deleteDocument);
router.post('/preview', uploadPdf, documents.previewPdf);

export default router;