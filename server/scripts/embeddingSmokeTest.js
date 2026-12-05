import { embedTexts } from '../src/services/embedding.service.js';

const [cat, kitten, market] = await embedTexts([
  'A cat is sleeping on the sofa.',
  'A small kitten naps on the couch.',
  'The stock market fell sharply today.',
]);

// The vectors are normalized, so a dot product is the cosine similarity
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

console.log('numbers per embedding:', cat.length);
console.log('cat vs kitten (similar meaning):', dot(cat, kitten).toFixed(3));
console.log('cat vs stock market (different):', dot(cat, market).toFixed(3));