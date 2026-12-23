export function typeSlug(type) {
  const s = String(type || '').toLowerCase();
  if (s.includes('indian')) return 'indian';
  if (s.includes('spell')) return 'spelling';
  if (s.includes('punct')) return 'punct';
  if (s.includes('tone')) return 'tone';
  if (s.includes('clarity')) return 'clarity';
  if (s.includes('word')) return 'word';
  return 'grammar';
}

/**
 * Turn the original text + located errors into display segments.
 * `decisions` maps error id -> 'accepted' | 'rejected' (default accepted).
 * kind: "plain" | "changed" (accepted fix) | "flagged" (original mistake)
 */
export function buildSegments(source, errors, decisions = {}) {
  const segs = [];
  let cursor = 0;
  let k = 0;
  for (const e of errors || []) {
    let index = Number.isInteger(e.index) ? e.index : source.indexOf(e.original, cursor);
    const matches = index >= 0 && index >= cursor && source.slice(index, index + e.original.length) === e.original;
    if (!matches) index = source.indexOf(e.original, cursor);
    if (index === -1 || index < cursor) continue;

    if (index > cursor) segs.push({ key: `p${k++}`, text: source.slice(cursor, index), kind: 'plain' });
    const accepted = decisions[e.id] !== 'rejected';
    if (accepted) {
      if (e.fix) segs.push({ key: `c${k++}`, text: e.fix, kind: 'changed', errorId: e.id });
    } else {
      segs.push({ key: `r${k++}`, text: e.original, kind: 'plain', errorId: e.id });
    }
    cursor = index + e.original.length;
  }
  if (cursor < source.length) segs.push({ key: `p${k++}`, text: source.slice(cursor), kind: 'plain' });
  return segs;
}

/** Segments for the "Before" view: mistakes are flagged with the original wording. */
export function buildFlaggedSegments(source, errors) {
  const segs = [];
  let cursor = 0;
  let k = 0;
  for (const e of errors || []) {
    let index = Number.isInteger(e.index) ? e.index : source.indexOf(e.original, cursor);
    const matches = index >= 0 && index >= cursor && source.slice(index, index + e.original.length) === e.original;
    if (!matches) index = source.indexOf(e.original, cursor);
    if (index === -1 || index < cursor) continue;
    if (index > cursor) segs.push({ key: `p${k++}`, text: source.slice(cursor, index), kind: 'plain' });
    segs.push({ key: `f${k++}`, text: e.original, kind: 'flagged', errorId: e.id });
    cursor = index + e.original.length;
  }
  if (cursor < source.length) segs.push({ key: `p${k++}`, text: source.slice(cursor), kind: 'plain' });
  return segs;
}

export function segmentsText(segments) {
  return segments.map((s) => s.text).join('');
}

export function countWords(text) {
  const t = String(text || '').trim();
  return t ? t.split(/\s+/).length : 0;
}

export function truncate(text, n) {
  const t = String(text || '');
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
}
