const MAX_FILE_MB = 5;

/** Pull plain text out of a PDF, Word (.docx), .txt or .md file. */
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

  if (name.endsWith('.docx')) {
    let mammoth;
    try {
      const mod = await import('mammoth/mammoth.browser');
      mammoth = mod.default || mod;
    } catch {
      throw new Error('Could not load the Word reader. Try copying the text and pasting it instead.');
    }
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const text = (result?.value || '').trim();
    if (!text) throw new Error('No text was found in that Word file. Is it a scanned document?');
    return text;
  }

  if (name.endsWith('.pdf')) {
    let pdfjs;
    let workerUrl;
    try {
      pdfjs = await import('pdfjs-dist');
      workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
      pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
    } catch {
      throw new Error('Could not load the PDF reader. Try copying the text and pasting it instead.');
    }
    const data = new Uint8Array(await file.arrayBuffer());
    let doc;
    try {
      doc = await pdfjs.getDocument({ data }).promise;
    } catch {
      throw new Error('That PDF could not be opened. It may be damaged or password-protected.');
    }
    const pages = Math.min(doc.numPages, 20);
    let out = '';
    for (let i = 1; i <= pages; i += 1) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const strings = content.items.map((item) => ('str' in item ? item.str : '')).filter(Boolean);
      out += `${strings.join(' ')}\n\n`;
    }
    const text = out.trim();
    if (!text) throw new Error('No selectable text was found in that PDF — it may be a scanned image. Copy the text and paste it instead.');
    return text;
  }

  if (name.endsWith('.doc')) {
    throw new Error('Old .doc files are not supported. Save the file as .docx or PDF and try again.');
  }

  throw new Error('Unsupported file type. Upload a PDF, Word (.docx) or .txt file.');
}
