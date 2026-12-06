import mongoose from 'mongoose';
import { EMBEDDING_DIMENSIONS } from '../config/constants.js';
import { EMBEDDING_DIMENSIONS, VECTOR_INDEX_NAME } from '../config/constants.js';

const chunkSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: 'PdfDocument', required: true },
    documentName: { type: String, required: true },
    chunkIndex: { type: Number, required: true },
    page: { type: Number, default: null },
    text: { type: String, required: true },
    embedding: {
      type: [Number],
      required: true,
      select: false,
      validate: {
        validator: (v) => Array.isArray(v) && v.length === EMBEDDING_DIMENSIONS,
        message: `embedding must contain exactly ${EMBEDDING_DIMENSIONS} numbers`,
      },
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Serves "delete or list all chunks of one document"
chunkSchema.index({ documentId: 1, chunkIndex: 1 });
// Describes the Atlas vector index. A script creates it (see scripts/createVectorIndex.js).
chunkSchema.searchIndex({
  name: VECTOR_INDEX_NAME,
  type: 'vectorSearch',
  definition: {
    fields: [
      {
        type: 'vector',
        path: 'embedding',
        numDimensions: EMBEDDING_DIMENSIONS,
        similarity: 'cosine',
      },
      { type: 'filter', path: 'userId' },
    ],
  },
});

export const Chunk = mongoose.model('Chunk', chunkSchema);