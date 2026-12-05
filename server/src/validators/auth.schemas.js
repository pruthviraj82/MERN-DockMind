import { z } from 'zod';

// Trim and lowercase first, then check it is a real email address
const email = z.string().trim().toLowerCase().pipe(z.email());

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'is required').max(80, 'must be at most 80 characters'),
  email,
  password: z
    .string()
    .min(8, 'must be at least 8 characters')
    .max(72, 'must be at most 72 characters'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'is required'),
});