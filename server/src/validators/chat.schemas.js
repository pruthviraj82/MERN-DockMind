import { z } from 'zod';

export const chatSchema = z.object({
  question: z.string().trim().min(1, 'is required').max(1000, 'must be at most 1000 characters'),
  topK: z.number().int().min(1).max(20).optional(),
  conversationId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid id')
    .optional(),
});