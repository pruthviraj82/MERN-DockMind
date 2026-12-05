import { z } from 'zod';

const schema = z.object({
    MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  MONGODB_URI: z
    .string()
    .startsWith('mongodb', 'MONGODB_URI must start with mongodb:// or mongodb+srv://'),
  MONGODB_DB: z.string().min(1).default('documind'),
});

const result = schema.safeParse(process.env);

if (!result.success) {
  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`Invalid environment settings:\n${problems}`);
  process.exit(1);
}

export const env = result.data;