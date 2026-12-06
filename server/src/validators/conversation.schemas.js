import { z } from 'zod';

const title = z.string().trim().min(1, 'is required').max(120, 'must be at most 120 characters');

export const createConversationSchema = z.object({ title: title.optional() });
export const renameConversationSchema = z.object({ title });