import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    fileName: { type: String, required: true, trim: true },
    pages: { type: Number, default: 0 },
    chunkCount: { type: Number, default: 0 },
    status: { type: String, enum: ['processing', 'ready', 'failed'], default: 'processing' },
  },
  { timestamps: true }
);

documentSchema.index({ userId: 1, createdAt: -1 });

// The third argument fixes the collection name to "documents"
export const PdfDocument = mongoose.model('PdfDocument', documentSchema, 'documents');