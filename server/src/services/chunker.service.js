const sentenceSegmenter = new Intl.Segmenter('en', { granularity: 'sentence' });

function splitSentences(text) {
  return [...sentenceSegmenter.segment(text)]
    .map((part) => part.segment.trim())
    .filter(Boolean);
}

// Last resort for a piece that is still too long (tables, long URLs, no punctuation)
function splitByWords(text, maxLength) {
  const parts = [];
  let current = '';

  for (const word of text.split(/\s+/)) {
    if (word.length > maxLength) {
      // A single giant word: cut it into pieces
      if (current) {
        parts.push(current);
        current = '';
      }
      for (let i = 0; i < word.length; i += maxLength) {
        parts.push(word.slice(i, i + maxLength));
      }
    } else if (current && current.length + 1 + word.length > maxLength) {
      parts.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) parts.push(current);
  return parts;
}

// Turn pages into small units, each at most maxLength characters
function toUnits(pages, maxLength) {
  const units = [];

  for (const { page, text } of pages) {
    for (const paragraph of text.split(/\n\s*\n/)) {
      // Line ends inside a PDF paragraph are layout, not real breaks
      const flat = paragraph.replace(/\s*\n\s*/g, ' ').trim();
      if (!flat) continue;

      const pieces =
        flat.length <= maxLength
          ? [flat]
          : splitSentences(flat).flatMap((sentence) =>
              sentence.length <= maxLength ? [sentence] : splitByWords(sentence, maxLength)
            );

      pieces.forEach((piece, i) => units.push({ page, text: piece, startsParagraph: i === 0 }));
    }
  }
  return units;
}

// The end of the previous chunk, starting at a word boundary
function overlapTail(text, overlap) {
  if (overlap <= 0 || text.length <= overlap) return '';
  const tail = text.slice(-overlap);
  const firstSpace = tail.search(/\s/);
  return firstSpace === -1 ? '' : tail.slice(firstSpace + 1).trim();
}

export function chunkPages(pages, { chunkSize, overlap }) {
  // Leaves room for: overlap + one separator + one unit <= chunkSize
  const maxUnit = chunkSize - overlap - 1;
  const units = toUnits(pages, maxUnit);

  const chunks = [];
  let current = '';
  let currentPage = null;

  const flush = () => {
    if (current) chunks.push({ chunkIndex: chunks.length, page: currentPage, text: current });
  };

  for (const unit of units) {
    const separator = unit.startsParagraph ? '\n' : ' ';

    if (!current) {
      current = unit.text;
      currentPage = unit.page;
    } else if (current.length + 1 + unit.text.length > chunkSize) {
      flush();
      const tail = overlapTail(current, overlap);
      current = tail ? `${tail}${separator}${unit.text}` : unit.text;
      currentPage = unit.page; // a chunk belongs to the page where its new text starts
    } else {
      current += separator + unit.text;
    }
  }

  flush();
  return chunks;
}