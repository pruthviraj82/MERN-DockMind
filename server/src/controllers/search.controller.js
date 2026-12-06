import { env } from '../config/env.js';
import { retrieve } from '../services/retrieval.service.js';

export async function searchDocuments(req, res) {
  const { question, topK } = req.body;
  const results = await retrieve({ userId: req.user.id, question, topK });

  res.json({ question, minScore: env.MIN_SCORE, results });
}