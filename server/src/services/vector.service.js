import mongoose from 'mongoose';
import { VECTOR_INDEX_NAME } from '../config/constants.js';
import { Chunk } from '../models/index.js';

export async function searchChunks({ userId, queryVector, limit }) {
  return Chunk.aggregate([
    {
      $vectorSearch: {
        index: VECTOR_INDEX_NAME,
        path: 'embedding',
        queryVector,
        numCandidates: Math.max(limit * 20, 100),
        limit,
        // Aggregations do not cast types for you, so the id must be a real ObjectId
        filter: { userId: new mongoose.Types.ObjectId(userId) },
      },
    },
    {
      $project: {
        _id: 0,
        chunkId: '$_id',
        documentId: 1,
        documentName: 1,
        chunkIndex: 1,
        page: 1,
        text: 1,
        score: { $meta: 'vectorSearchScore' },
      },
    },
  ]);
}