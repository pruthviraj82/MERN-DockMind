import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chunkPages } from './chunker.service.js';

const options = { chunkSize: 900, overlap: 150 };
const sentence = 'The quick brown fox jumps over the lazy dog. ';

test('returns no chunks for empty input', () => {
  assert.deepEqual(chunkPages([], options), []);
});

test('keeps short text in a single chunk', () => {
  const chunks = chunkPages([{ page: 1, text: 'Hello world.' }], options);
  assert.equal(chunks.length, 1);
  assert.equal(chunks[0].text, 'Hello world.');
  assert.equal(chunks[0].page, 1);
  assert.equal(chunks[0].chunkIndex, 0);
});

test('no chunk is longer than chunkSize, even with no blank lines', () => {
  const chunks = chunkPages([{ page: 1, text: sentence.repeat(200) }], options);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) {
    assert.ok(chunk.text.length <= options.chunkSize, `chunk too long: ${chunk.text.length}`);
  }
});

test('a single giant word is cut instead of breaking the limit', () => {
  const chunks = chunkPages([{ page: 1, text: 'x'.repeat(5000) }], options);
  assert.ok(chunks.length > 1);
  for (const chunk of chunks) assert.ok(chunk.text.length <= options.chunkSize);
});

test('consecutive chunks overlap', () => {
  const text = Array.from({ length: 120 }, (_, i) => `Sentence number ${i} is here.`).join(' ');
  const chunks = chunkPages([{ page: 1, text }], options);
  assert.ok(chunks.length > 1);
  assert.ok(chunks[0].text.includes(chunks[1].text.slice(0, 50)));
});

test('chunk indexes count up from zero', () => {
  const chunks = chunkPages([{ page: 1, text: sentence.repeat(100) }], options);
  chunks.forEach((chunk, i) => assert.equal(chunk.chunkIndex, i));
});

test('each chunk records the page where it starts', () => {
  const pages = [
    { page: 1, text: sentence.repeat(25) },
    { page: 2, text: sentence.repeat(25) },
  ];
  const chunks = chunkPages(pages, options);
  assert.equal(chunks[0].page, 1);
  assert.ok(chunks.some((chunk) => chunk.page === 2));
});