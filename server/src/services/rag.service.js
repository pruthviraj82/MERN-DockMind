import { retrieve } from './retrieval.service.js';
import { generateAnswer } from './llm.service.js';
import { buildMessages, UNKNOWN_ANSWER } from './prompt.service.js';
import { standaloneQuestion } from './rewrite.service.js';

export { UNKNOWN_ANSWER };

const toSource = (chunk) => ({
  documentId: chunk.documentId,
  documentName: chunk.documentName,
  chunkIndex: chunk.chunkIndex,
  page: chunk.page,
  score: chunk.score,
  excerpt: chunk.text.slice(0, 160),
});

// Models may use a curly apostrophe, so normalize before comparing
export const saidUnknown = (answer) =>
  answer
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
    .startsWith("i don't know based on the provided documents");

// Rewrite, search and prompt building, shared by the normal and the streaming routes
export async function prepare({ userId, question, history = [], topK }) {
  const searchQuestion = await standaloneQuestion(question, history);
  const rewrittenQuestion = searchQuestion !== question ? searchQuestion : null;

  const results = await retrieve({ userId, question: searchQuestion, topK });
  const relevant = results.filter((result) => result.relevant);

  // Nothing close enough: do not spend tokens asking the AI
  if (relevant.length === 0) return { unknown: true, rewrittenQuestion };

  const { messages, usedChunks } = buildMessages({ question, chunks: relevant, history });
  return { unknown: false, messages, sources: usedChunks.map(toSource), rewrittenQuestion };
}

export async function answerQuestion(params) {
  const prepared = await prepare(params);
  const { rewrittenQuestion } = prepared;

  if (prepared.unknown) {
    return { answer: UNKNOWN_ANSWER, sources: [], usage: null, model: null, rewrittenQuestion };
  }

  const { answer, model, usage } = await generateAnswer(prepared.messages);

  return {
    answer,
    // If the AI said it does not know, the sources would only confuse the reader
    sources: saidUnknown(answer) ? [] : prepared.sources,
    usage,
    model,
    rewrittenQuestion,
  };
}