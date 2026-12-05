import multer from 'multer';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024,
    files: 1,
    fields: 5,
  },
  fileFilter: (req, file, cb) => {
    const looksLikePdf =
      file.mimetype === 'application/pdf' && file.originalname.toLowerCase().endsWith('.pdf');
    if (!looksLikePdf) return cb(new HttpError(400, 'Only PDF files are accepted'));
    cb(null, true);
  },
});

// Accepts exactly one file, in the form field named "file"
export const uploadPdf = upload.single('file');