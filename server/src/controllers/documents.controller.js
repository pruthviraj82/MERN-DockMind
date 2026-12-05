import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { Chunk, PdfDocument } from '../models/index.js';
import { extractPages } from '../services/pdf.service.js';
import { chunkPages } from '../services/chunker.service.js';
import { ingestPdf } from '../services/ingestion.service.js';
import { HttpError } from '../utils/httpError.js';

const toDto = (doc) => ({
  id: doc.id,
  fileName: doc.fileName,
  pages: doc.pages,
  chunkCount: doc.chunkCount,
  status: doc.status,
  createdAt: doc.createdAt,
});

function requireFile(req) {
  if (!req.file) {
    throw new HttpError(400, "No file received. Send a PDF in a form field named 'file'");
  }
}

export async function uploadDocument(req, res) {
  requireFile(req);
  const startedAt = Date.now();

  const document = await ingestPdf({
    userId: req.user.id,
    fileName: req.file.originalname,
    buffer: req.file.buffer,
  });

  res.status(201).json({ ...toDto(document), tookMs: Date.now() - startedAt });
}

export async function listDocuments(req, res) {
  const documents = await PdfDocument.find({ userId: req.user.id }).sort({ createdAt: -1 });
  res.json(documents.map(toDto));
}

export async function deleteDocument(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, 'Document not found');

  // Filtering by userId means you can only ever delete your own documents
  const document = await PdfDocument.findOne({ _id: id, userId: req.user.id });
  if (!document) throw new HttpError(404, 'Document not found');

  // Chunks first: a leftover chunk could still be searched, a leftover record cannot
  await Chunk.deleteMany({ documentId: document._id });
  await document.deleteOne();

  res.status(204).end();
}

// Reads and chunks a PDF without saving anything (kept for debugging)
export async function previewPdf(req, res) {
  requireFile(req);

  const { totalPages, pages, characters } = await extractPages(req.file.buffer);
  const firstWithText = pages.find((p) => p.text.length > 0);

  const chunks = chunkPages(pages, { chunkSize: env.CHUNK_SIZE, overlap: env.CHUNK_OVERLAP });
  const lengths = chunks.map((c) => c.text.length);

  res.json({
    fileName: req.file.originalname,
    sizeBytes: req.file.size,
    pages: totalPages,
    characters,
    previewPage: firstWithText.page,
    preview: firstWithText.text.slice(0, 300),
    chunks: {
      count: chunks.length,
      minLength: Math.min(...lengths),
      maxLength: Math.max(...lengths),
      averageLength: Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length),
      sample: chunks.slice(0, 2),
    },
  });
}