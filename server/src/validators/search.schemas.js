import { z } from 'zod';

export const searchSchema = z.object({
  question: z.string().trim().min(1, 'is required').max(1000, 'must be at most 1000 characters'),
  topK: z.number().int().min(1).max(20).optional(),
});