import { extractPages } from '../services/pdf.service.js';
import { HttpError } from '../utils/httpError.js';

export async function previewPdf(req, res) {
  if (!req.file) {
    throw new HttpError(400, "No file received. Send a PDF in a form field named 'file'");
  }

  const { totalPages, pages, characters } = await extractPages(req.file.buffer);
  const firstWithText = pages.find((p) => p.text.length > 0);

  res.json({
    fileName: req.file.originalname,
    sizeBytes: req.file.size,
    pages: totalPages,
    characters,
    previewPage: firstWithText.page,
    preview: firstWithText.text.slice(0, 500),
  });
}