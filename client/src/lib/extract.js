import { api } from './api.js';

const MAX_FILE_MB = 5;

/** Pull plain text out of a PDF, Word (.docx), .txt or .md file.
 *  Plain text is read in the browser; PDF and Word files are read on the server
 *  with pypdf and python-docx, so the browser needs no heavy readers. */
export async function extractTextFromFile(file) {
  if (!file) throw new Error('No file chosen.');
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(`That file is larger than ${MAX_FILE_MB} MB. Try a smaller file or paste the text instead.`);
  }
  const name = (file.name || '').toLowerCase();

  if (name.endsWith('.txt') || name.endsWith('.md')) {
    const text = await file.text();
    if (!text.trim()) throw new Error('That file is empty.');
    return text.trim();
  }

  if (name.endsWith('.doc')) {
    throw new Error('Old .doc files are not supported. Save the file as .docx or PDF and try again.');
  }

  if (name.endsWith('.pdf') || name.endsWith('.docx')) {
    const data = await api.extractFile(file);
    const text = (data?.text || '').trim();
    if (!text) throw new Error('No text was found in that file. Is it a scanned document?');
    return text;
  }

  throw new Error('Unsupported file type. Upload a PDF, Word (.docx) or .txt file.');
}
