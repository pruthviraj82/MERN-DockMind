import { pipeline } from '@huggingface/transformers';
import { EMBEDDING_DIMENSIONS } from '../config/constants.js';

const MODEL = 'Xenova/all-MiniLM-L6-v2';

let extractorPromise = null;

// The model loads once, on first use. Every later call reuses it.
function getExtractor() {
  extractorPromise ??= pipeline('feature-extraction', MODEL).catch((err) => {
    extractorPromise = null; // allow a retry on the next call
    throw err;
  });
  return extractorPromise;
}

// Pass small batches (we use 16). Returns one array of 384 numbers per text.
export async function embedTexts(texts) {
  const extractor = await getExtractor();
  // normalize: true makes every vector length 1, so a dot product equals cosine similarity
  const output = await extractor(texts, { pooling: 'mean', normalize: true });
  const vectors = output.tolist();

  if (vectors[0]?.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(`Expected ${EMBEDDING_DIMENSIONS} numbers per embedding, got ${vectors[0]?.length}`);
  }
  return vectors;
}

export async function embedText(text) {
  const [vector] = await embedTexts([text]);
  return vector;
}

// Loads the model early so the first user does not wait for it
export async function warmUpEmbeddings() {
  await embedText('warm up');
}