import { z } from 'zod';

const historyMessage = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().max(4000, 'must be at most 4000 characters'),
});

export const chatSchema = z.object({
  question: z.string().trim().min(1, 'is required').max(1000, 'must be at most 1000 characters'),
  topK: z.number().int().min(1).max(20).optional(),
  history: z.array(historyMessage).max(20).default([]),
});