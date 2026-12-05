import { env } from '../config/env.js';
import { Chunk, PdfDocument } from '../models/index.js';
import { HttpError } from '../utils/httpError.js';
import { extractPages } from './pdf.service.js';
import { chunkPages } from './chunker.service.js';
import { embedTexts } from './embedding.service.js';

const EMBED_BATCH_SIZE = 16;

export async function ingestPdf({ userId, fileName, buffer }) {
  const { totalPages, pages } = await extractPages(buffer);
  const chunks = chunkPages(pages, { chunkSize: env.CHUNK_SIZE, overlap: env.CHUNK_OVERLAP });

  if (chunks.length > env.MAX_CHUNKS_PER_DOCUMENT) {
    throw new HttpError(
      422,
      `This PDF is too large: ${chunks.length} chunks (maximum ${env.MAX_CHUNKS_PER_DOCUMENT})`
    );
  }

  const document = await PdfDocument.create({
    userId,
    fileName,
    pages: totalPages,
    status: 'processing',
  });

  try {
    for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
      const batch = chunks.slice(i, i + EMBED_BATCH_SIZE);
      const vectors = await embedTexts(batch.map((chunk) => chunk.text));

      await Chunk.insertMany(
        batch.map((chunk, j) => ({
          userId,
          documentId: document._id,
          documentName: fileName,
          chunkIndex: chunk.chunkIndex,
          page: chunk.page,
          text: chunk.text,
          embedding: vectors[j],
        }))
      );
    }

    document.chunkCount = chunks.length;
    document.status = 'ready';
    await document.save();
    return document;
  } catch (err) {
    // Never leave half a document behind
    await Chunk.deleteMany({ documentId: document._id });
    document.status = 'failed';
    await document.save();
    throw err;
  }
}