import { env } from '../config/env.js';
import { embedText } from './embedding.service.js';
import { searchChunks } from './vector.service.js';

export async function retrieve({ userId, question, topK = env.TOP_K }) {
  const queryVector = await embedText(question);
  const results = await searchChunks({ userId, queryVector, limit: topK });

  return results.map((result) => ({ ...result, relevant: result.score >= env.MIN_SCORE }));
}