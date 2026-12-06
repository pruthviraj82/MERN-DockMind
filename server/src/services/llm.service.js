import OpenAI from 'openai';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const models = env.LLM_MODELS.split(',').map((m) => m.trim()).filter(Boolean);

let client = null;
function getClient() {
  if (!env.LLM_API_KEY) {
    throw new HttpError(500, 'LLM_API_KEY is not configured on the server');
  }
  client ??= new OpenAI({ baseURL: env.LLM_BASE_URL, apiKey: env.LLM_API_KEY });
  return client;
}

// Errors where trying the next model can help
function worthTryingNextModel(err) {
  const status = err?.status;
  return status === undefined || status === 404 || status === 408 || status === 429 || status >= 500;
}

export async function generateAnswer(messages) {
  const llm = getClient();
  let lastError;

  for (const model of models) {
    try {
      const completion = await llm.chat.completions.create(
        {
          model,
          messages,
          temperature: env.LLM_TEMPERATURE,
          max_tokens: env.LLM_MAX_TOKENS,
        },
        // maxRetries 0: our own fallback loop handles retries, so waits do not stack up
        { timeout: env.LLM_TIMEOUT_MS, maxRetries: 0 }
      );

      const answer = completion.choices?.[0]?.message?.content?.trim();
      if (!answer) throw new Error('The model returned an empty answer');

      return { answer, model, usage: completion.usage ?? null };
    } catch (err) {
      lastError = err;
      console.warn(`LLM model ${model} failed (${err.status ?? err.name}): ${err.message}`);
      if (!worthTryingNextModel(err)) break; // e.g. a wrong API key will not fix itself
    }
  }

  if (lastError?.status === 429) {
    throw new HttpError(429, 'The AI service is busy or its free limit was reached. Try again in a minute.');
  }
  throw new HttpError(502, 'The AI service is unavailable right now. Please try again.');
}