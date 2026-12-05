import { extractText, getDocumentProxy } from 'unpdf';
import { HttpError } from '../utils/httpError.js';

const PDF_SIGNATURE = '%PDF-';

// Same cleanup idea as normalize() in your Java PdfTextExtractor
function normalize(text) {
  return text
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractPages(buffer) {
  if (buffer.subarray(0, 5).toString('latin1') !== PDF_SIGNATURE) {
    throw new HttpError(400, 'The file is not a valid PDF');
  }

  let result;
  try {
    // new Uint8Array(...) makes a copy, so the original buffer stays intact
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    result = await extractText(pdf, { mergePages: false });
  } catch {
    throw new HttpError(422, 'Could not read this PDF (it may be damaged or password protected)');
  }

  const pages = result.text.map((pageText, index) => ({
    page: index + 1,
    text: normalize(pageText),
  }));
  const characters = pages.reduce((sum, p) => sum + p.text.length, 0);

  if (characters === 0) {
    throw new HttpError(422, 'No readable text found. This looks like a scanned PDF (images only)');
  }

  return { totalPages: result.totalPages, pages, characters };
}