import { retrieve } from './retrieval.service.js';
import { generateAnswer } from './llm.service.js';
import { buildMessages, UNKNOWN_ANSWER } from './prompt.service.js';

const toSource = (chunk) => ({
  documentId: chunk.documentId,
  documentName: chunk.documentName,
  chunkIndex: chunk.chunkIndex,
  page: chunk.page,
  score: chunk.score,
  excerpt: chunk.text.slice(0, 160),
});

// Models may use a curly apostrophe, so normalize before comparing
const saidUnknown = (answer) =>
  answer
    .replace(/[\u2018\u2019]/g, "'")
    .toLowerCase()
    .startsWith("i don't know based on the provided documents");

export async function answerQuestion({ userId, question, history, topK }) {
  const results = await retrieve({ userId, question, topK });
  const relevant = results.filter((result) => result.relevant);

  // Nothing close enough: do not spend tokens asking the AI
  if (relevant.length === 0) {
    return { answer: UNKNOWN_ANSWER, sources: [], usage: null, model: null };
  }

  const { messages, usedChunks } = buildMessages({ question, chunks: relevant, history });
  const { answer, model, usage } = await generateAnswer(messages);

  return {
    answer,
    // If the AI said it does not know, the sources would only confuse the reader
    sources: saidUnknown(answer) ? [] : usedChunks.map(toSource),
    usage,
    model,
  };
}