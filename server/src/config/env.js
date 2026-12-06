import { z } from 'zod';

const schema = z.object({
    REWRITE_FOLLOWUPS: z.stringbool().default(true),
    LLM_BASE_URL: z.string().min(1).default('https://openrouter.ai/api/v1'),
  LLM_API_KEY: z.string().optional(),
  LLM_MODELS: z.string().min(1).default('google/gemma-4-31b-it:free,google/gemma-4-26b-a4b-it:free'),
  LLM_TEMPERATURE: z.coerce.number().min(0).max(2).default(0.1),
  LLM_MAX_TOKENS: z.coerce.number().int().positive().default(700),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
  MAX_CONTEXT_CHARS: z.coerce.number().int().positive().default(7000),
  HISTORY_MESSAGES: z.coerce.number().int().min(0).max(20).default(6),
    TOP_K: z.coerce.number().int().min(1).max(20).default(5),
  MIN_SCORE: z.coerce.number().min(0).max(1).default(0.58),
    MAX_CHUNKS_PER_DOCUMENT: z.coerce.number().int().positive().default(1500),
    DNS_SERVERS: z.string().optional(),
    CHUNK_SIZE: z.coerce.number().int().min(200).default(900),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).default(150),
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
})
.refine((v) => v.CHUNK_OVERLAP <= v.CHUNK_SIZE / 2, {
    message: 'CHUNK_OVERLAP must be at most half of CHUNK_SIZE',
    path: ['CHUNK_OVERLAP'],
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