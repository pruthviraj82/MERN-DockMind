import OpenAI from 'openai';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const models = env.LLM_MODELS.split(',').map((m) => m.trim()).filter(Boolean);

let client = null;

export function ensureLlmConfigured() {
  if (!env.LLM_API_KEY) {
    throw new HttpError(500, 'LLM_API_KEY is not configured on the server');
  }
}

function getClient() {
  ensureLlmConfigured();
  client ??= new OpenAI({ baseURL: env.LLM_BASE_URL, apiKey: env.LLM_API_KEY });
  return client;
}

// Errors where trying the next model can help
function worthTryingNextModel(err) {
  const status = err?.status;
  return status === undefined || status === 404 || status === 408 || status === 429 || status >= 500;
}

function failureToHttpError(err) {
  if (err?.status === 429) {
    return new HttpError(429, 'The AI service is busy or its free limit was reached. Try again in a minute.');
  }
  return new HttpError(502, 'The AI service is unavailable right now. Please try again.');
}

const baseParams = (model, messages, overrides = {}) => ({
  model,
  messages,
  temperature: overrides.temperature ?? env.LLM_TEMPERATURE,
  max_tokens: overrides.maxTokens ?? env.LLM_MAX_TOKENS,
});

// maxRetries 0: our own fallback loop handles retries, so waits do not stack up
const requestOptions = (signal) => ({ timeout: env.LLM_TIMEOUT_MS, maxRetries: 0, signal });

export async function generateAnswer(messages, overrides = {})  {
  const llm = getClient();
  let lastError;

  for (const model of models) {
    try {
      const completion = await llm.chat.completions.create(
                baseParams(model, messages, overrides),
        requestOptions()
      );

      const answer = completion.choices?.[0]?.message?.content?.trim();
      if (!answer) throw new Error('The model returned an empty answer');

      return { answer, model, usage: completion.usage ?? null };
    } catch (err) {
      lastError = err;
      console.warn(`LLM model ${model} failed (${err.status ?? err.name}): ${err.message}`);
      if (!worthTryingNextModel(err)) break;
    }
  }

  throw failureToHttpError(lastError);
}

// Yields { type: 'token', content } many times, then { type: 'done', model, usage }
export async function* streamAnswer(messages, { signal } = {}) {
  const llm = getClient();
  let lastError;

  for (const model of models) {
    let received = false;

    try {
      const stream = await llm.chat.completions.create(
        { ...baseParams(model, messages), stream: true },
        requestOptions(signal)
      );

      let usage = null;
      for await (const chunk of stream) {
        if (chunk.usage) usage = chunk.usage;

        const content = chunk.choices?.[0]?.delta?.content;
        if (content) {
          received = true;
          yield { type: 'token', content };
        }
      }

      if (!received) throw new Error('The model returned an empty answer');

      yield { type: 'done', model, usage };
      return;
    } catch (err) {
      if (signal?.aborted) return; // the browser left, so stop quietly

      lastError = err;
      console.warn(`LLM model ${model} failed (${err.status ?? err.name}): ${err.message}`);

      // Once words have reached the user we cannot switch models mid-answer
      if (received || !worthTryingNextModel(err)) break;
    }
  }

  throw failureToHttpError(lastError);
}