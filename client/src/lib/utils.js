export function uid(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Local calendar day as YYYY-MM-DD (not UTC, so late-night practice counts for today). */
export function dateKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayKey() {
  return dateKey(new Date());
}

export function parseKey(key) {
  const [y, m, d] = String(key || '').split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftKey(key, days) {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

/** Keys for the last `n` days ending today, oldest first. */
export function lastNDays(n, endKey = todayKey()) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) out.push(shiftKey(endKey, -i));
  return out;
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDayShort(key) {
  const d = parseKey(key);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatLongDate(d = new Date()) {
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function average(nums) {
  const list = nums.filter((n) => Number.isFinite(n));
  if (!list.length) return null;
  return Math.round(list.reduce((a, b) => a + b, 0) / list.length);
}

/**
 * The single "writing score" (0-100) shown in the Editor, Dashboard and PDF
 * report: the plain average of the three sub-scores the AI returns.
 * Returns null when a record has no usable scores.
 */
export function writingScore(scores) {
  if (!scores || typeof scores !== 'object') return null;
  const parts = [scores.grammar, scores.clarity, scores.vocabulary].map(Number).filter((n) => Number.isFinite(n));
  if (!parts.length) return null;
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

export function titleCase(s) {
  return String(s || '')
    .split(/\s+/)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}
