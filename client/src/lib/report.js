import { writingScore } from './utils.js';

const NAVY = [61, 43, 122];
const MAROON = [178, 58, 85];
const GOLD = [221, 143, 22];
const CHARCOAL = [36, 31, 53];
const MUTED = [101, 95, 122];
const CREAM = [245, 242, 251];
const LINE = [226, 219, 238];

/**
 * jsPDF's built-in fonts cover English / Latin-1 only. Normalise typographic
 * characters and replace anything outside that range so the PDF never shows
 * broken glyphs (Indic explanations are handled separately — see below).
 */
function pdfSafe(input) {
  return String(input ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, '?');
}

/**
 * Build and download a one-file PDF report of a checked text.
 * Uses jsPDF in the browser only; nothing is uploaded.
 * `explanationsIncluded` is false when the app is showing explanations in a
 * non-Latin script (Telugu / Hindi / Tamil), which the PDF font cannot draw.
 */
export async function downloadReport({
  original = '',
  finalText = '',
  errors = [],
  decisions = {},
  scores = {},
  tone = {},
  readability = {},
  vocabularySuggestions = [],
  indianEnglish = [],
  mode = '',
  language = '',
  explanationsIncluded = true,
  date = new Date(),
}) {
  // jsPDF is only loaded when the student actually asks for a report.
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 46;
  const maxW = W - M * 2;
  const bottom = H - 62;

  // ---- Header band --------------------------------------------------------
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, W, 98, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 98, W, 3, 'F');
  doc.setTextColor(...CREAM);
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.text('WriteCoach', M, 47);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text("Don't just fix mistakes, learn from them.", M, 65);

  const dateLabel = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const modeLabel = mode ? mode[0].toUpperCase() + mode.slice(1) : 'Formal';
  doc.setFontSize(8.5);
  doc.text(`Writing report  ·  ${dateLabel}`, W - M, 45, { align: 'right' });
  doc.text(pdfSafe(`${modeLabel} style  ·  Explanations: ${language || 'English'}`), W - M, 61, { align: 'right' });

  let y = 126;

  const ensure = (needed) => {
    if (y + needed > bottom) {
      doc.addPage();
      y = 56;
    }
  };

  const section = (title) => {
    ensure(52);
    y += 8;
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(1.2);
    doc.line(M, y, M + 26, y);
    y += 17;
    doc.setFont('times', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(...NAVY);
    doc.text(title, M, y);
    y += 14;
  };

  const paragraph = (text, { size = 10.5, color = CHARCOAL, indent = 0, font = 'helvetica', style = 'normal', lh = 14.5 } = {}) => {
    const value = pdfSafe(text).trim();
    if (!value) return;
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(value, maxW - indent);
    for (const line of lines) {
      ensure(lh);
      doc.text(line, M + indent, y);
      y += lh;
    }
  };

  // ---- Scores -------------------------------------------------------------
  const metrics = [
    ['Writing', writingScore(scores)],
    ['Grammar', scores.grammar],
    ['Clarity', scores.clarity],
    ['Vocabulary', scores.vocabulary],
  ];
  const boxGap = 10;
  const boxW = (maxW - boxGap * 3) / 4;
  const boxH = 56;
  metrics.forEach(([label, value], i) => {
    const x = M + i * (boxW + boxGap);
    const isOverall = i === 0;
    doc.setFillColor(...(isOverall ? CREAM : [255, 255, 255]));
    doc.setDrawColor(...(isOverall ? GOLD : LINE));
    doc.setLineWidth(isOverall ? 0.9 : 0.6);
    doc.rect(x, y, boxW, boxH, 'FD');
    doc.setFont('times', 'bold');
    doc.setFontSize(21);
    doc.setTextColor(...NAVY);
    doc.text(value === undefined || value === null ? '–' : String(value), x + 12, y + 30);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.setTextColor(...MUTED);
    doc.text(`${label.toUpperCase()}  / 100`, x + 12, y + 45);
  });
  y += boxH + 20;

  paragraph(`Tone: ${tone.label || 'Neutral'}${tone.note ? ` — ${tone.note}` : ''}`, { size: 10, lh: 14 });
  paragraph(`Readability: ${readability.level || '–'}${readability.note ? ` — ${readability.note}` : ''}`, { size: 10, lh: 14 });

  // ---- Texts --------------------------------------------------------------
  section('Your text');
  paragraph(original, { size: 10.5 });

  section('Improved text');
  paragraph(finalText || original, { size: 10.5 });

  // ---- Changes ------------------------------------------------------------
  section(`Changes (${errors.length})`);
  if (errors.length && !explanationsIncluded) {
    paragraph(
      `Explanations were shown in ${language || 'your chosen language'} inside WriteCoach. This PDF lists the changes without them, because the report only supports English letters.`,
      { size: 9, color: MUTED, lh: 12.5 }
    );
  }
  if (!errors.length) {
    paragraph('No mistakes were found in this text. Nicely written!', { size: 10 });
  }
  errors.forEach((e, i) => {
    ensure(46);
    const rejected = decisions[e.id] === 'rejected';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...MAROON);
    const head = pdfSafe(`${i + 1}. "${e.original}"  ->  "${e.fix || '(remove)'}"`);
    const headLines = doc.splitTextToSize(head, maxW);
    for (const line of headLines) {
      ensure(14);
      doc.text(line, M, y);
      y += 13.5;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(`${e.type}  ·  ${rejected ? 'rejected (original kept)' : 'accepted'}`, M, y);
    y += 13;
    if (explanationsIncluded) paragraph(e.explanation, { size: 9.8, indent: 14, lh: 13 });
    y += 5;
  });

  // ---- Extras -------------------------------------------------------------
  if (vocabularySuggestions.length) {
    section('Vocabulary suggestions');
    for (const v of vocabularySuggestions) {
      ensure(20);
      paragraph(`"${v.from}" -> "${v.to}"${v.why ? ` — ${v.why}` : ''}`, { size: 9.8, lh: 13 });
      y += 2;
    }
  }
  if (indianEnglish.length) {
    section('Indian English notes');
    for (const item of indianEnglish) {
      ensure(20);
      paragraph(`"${item.original}" -> "${item.fix}"${item.note ? ` — ${item.note}` : ''}`, { size: 9.8, lh: 13 });
      y += 2;
    }
  }

  ensure(28);
  y += 8;
  paragraph('AI suggestions can be wrong. Review each change before you submit your writing.', {
    size: 8.5,
    color: MUTED,
    lh: 12,
  });

  // ---- Footers ------------------------------------------------------------
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.5);
    doc.line(M, H - 44, W - M, H - 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...MUTED);
    doc.text("WriteCoach · Don't just fix mistakes, learn from them.", M, H - 30);
    doc.text(`Page ${p} of ${pages}`, W - M, H - 30, { align: 'right' });
  }

  const stamp = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  doc.save(`WriteCoach-report-${stamp}.pdf`);
}
