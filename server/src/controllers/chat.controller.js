import { answerQuestion } from '../services/rag.service.js';

export async function chat(req, res) {
  const { question, topK, history } = req.body;
  const result = await answerQuestion({ userId: req.user.id, question, history, topK });
  res.json(result);
}