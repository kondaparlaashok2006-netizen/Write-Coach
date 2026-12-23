/*
 * WriteCoach browser extension popup.
 * Sends selected or typed text to the student's own WriteCoach server and
 * shows the corrected text, the changes with explanations and the scores.
 * The API key lives in the server's .env and never touches this extension.
 */

const DEFAULT_SERVER = 'http://localhost:5000';
const MAX_CHARS = 6000;

const els = {
  text: document.getElementById('text'),
  count: document.getElementById('count'),
  check: document.getElementById('check'),
  useSelection: document.getElementById('use-selection'),
  clear: document.getElementById('clear'),
  status: document.getElementById('status'),
  result: document.getElementById('result'),
  scores: document.getElementById('scores'),
  corrected: document.getElementById('corrected'),
  changesTitle: document.getElementById('changes-title'),
  changes: document.getElementById('changes'),
  server: document.getElementById('server'),
  saveServer: document.getElementById('save-server'),
  openApp: document.getElementById('open-app'),
};

let server = DEFAULT_SERVER;

function normalizeServer(value) {
  let v = String(value || '')
    .trim()
    .replace(/\/+$/, '');
  if (!v) return DEFAULT_SERVER;
  if (!/^https?:\/\//i.test(v)) v = `http://${v}`;
  return v;
}

function setStatus(message, tone = '') {
  els.status.textContent = message || '';
  els.status.className = `wc-status${tone ? ` ${tone}` : ''}`;
}

function updateCount() {
  els.count.textContent = `${els.text.value.length} / ${MAX_CHARS}`;
}

function setBusy(busy) {
  els.check.disabled = busy;
  els.check.textContent = busy ? 'Checking…' : 'Check my writing';
}

function average(scores) {
  const parts = [scores.grammar, scores.clarity, scores.vocabulary].map(Number).filter((n) => Number.isFinite(n));
  if (!parts.length) return null;
  return Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);
}

function chip(label, value, extra = '') {
  const span = document.createElement('span');
  span.className = `wc-chip${extra ? ` ${extra}` : ''}`;
  span.append(`${label} `);
  const strong = document.createElement('strong');
  strong.textContent = value === null || value === undefined ? '–' : String(value);
  span.append(strong);
  return span;
}

function render(data) {
  const scores = data.scores || {};
  const overall = average(scores);
  const chips = [];
  if (overall !== null) chips.push(chip('Writing', overall, 'overall'));
  chips.push(chip('Grammar', scores.grammar), chip('Clarity', scores.clarity), chip('Vocabulary', scores.vocabulary));
  els.scores.replaceChildren(...chips);

  els.corrected.textContent = data.corrected || '';

  const errors = Array.isArray(data.errors) ? data.errors : [];
  els.changesTitle.textContent = errors.length ? `Changes (${errors.length})` : 'Changes';
  if (!errors.length) {
    const empty = document.createElement('li');
    empty.className = 'wc-change';
    empty.textContent = 'No mistakes found in this text. Nicely written!';
    els.changes.replaceChildren(empty);
  } else {
    els.changes.replaceChildren(
      ...errors.map((e) => {
        const li = document.createElement('li');
        li.className = 'wc-change';

        const top = document.createElement('p');
        top.className = 'wc-change-top';
        const oldText = document.createElement('span');
        oldText.className = 'wc-old';
        oldText.textContent = e.original;
        const arrow = document.createElement('span');
        arrow.textContent = '→';
        const newText = document.createElement('span');
        newText.className = 'wc-new';
        newText.textContent = e.fix || '(remove)';
        const type = document.createElement('span');
        type.className = 'wc-type';
        type.textContent = e.type || 'Grammar';
        top.append(oldText, arrow, newText, type);
        li.append(top);

        if (e.explanation) {
          const why = document.createElement('p');
          why.textContent = e.explanation;
          li.append(why);
        }
        return li;
      })
    );
  }
  els.result.hidden = false;
}

async function loadSettings() {
  try {
    const stored = await chrome.storage.local.get({ server: DEFAULT_SERVER });
    server = normalizeServer(stored.server);
  } catch {
    server = DEFAULT_SERVER;
  }
  els.server.value = server;
  els.openApp.href = server;
}

async function saveServer() {
  let url;
  try {
    url = new URL(normalizeServer(els.server.value));
  } catch {
    setStatus('That does not look like a web address. Try http://localhost:5000', 'error');
    return;
  }
  const next = url.origin;
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (!isLocal && chrome.permissions && chrome.permissions.request) {
    try {
      const granted = await chrome.permissions.request({ origins: [`${next}/*`] });
      if (!granted) {
        setStatus('Permission to reach that server was declined. Nothing was saved.', 'error');
        return;
      }
    } catch {
      setStatus('Could not ask for permission to reach that server.', 'error');
      return;
    }
  }
  server = next;
  try {
    await chrome.storage.local.set({ server });
  } catch {
    /* The address still works for this popup even if storage is blocked. */
  }
  els.server.value = server;
  els.openApp.href = server;
  setStatus(`Saved. WriteCoach will use ${server}.`, 'ok');
}

async function useSelection() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id) throw new Error('No active tab');
    const [injection] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => String(window.getSelection() || ''),
    });
    const selected = String((injection && injection.result) || '').trim();
    if (!selected) {
      setStatus('No text is selected on the page. Select a sentence or paragraph, then press again.', 'warn');
      return;
    }
    els.text.value = selected.slice(0, MAX_CHARS);
    updateCount();
    setStatus(
      selected.length > MAX_CHARS ? `Loaded the first ${MAX_CHARS} characters of your selection.` : 'Loaded the selected text.',
      'ok'
    );
  } catch {
    setStatus('This page does not allow reading the selection. Copy the text and paste it into the box instead.', 'error');
  }
}

async function check() {
  const text = els.text.value;
  if (!text.trim()) {
    setStatus('Select or paste some text first.', 'error');
    return;
  }
  if (text.length > MAX_CHARS) {
    setStatus(`That text is ${text.length} characters. Please check it in parts of up to ${MAX_CHARS} characters.`, 'error');
    return;
  }
  setBusy(true);
  els.result.hidden = true;
  setStatus('Checking your writing…', '');
  try {
    const res = await fetch(`${server}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, mode: 'formal', language: 'en' }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error((data && data.error) || `The server answered with HTTP ${res.status}.`);
    render(data);
    setStatus(
      data && data.mock ? 'Demo mode: the server returned sample answers (LLM_MOCK), not real AI feedback.' : 'Done. Review each change before you use it.',
      data && data.mock ? 'warn' : 'ok'
    );
  } catch (err) {
    const offline = err instanceof TypeError;
    setStatus(
      offline
        ? `Could not reach WriteCoach at ${server}. Is the server running? Open “Server settings” to change the address.`
        : err.message || 'Something went wrong. Please try again.',
      'error'
    );
  } finally {
    setBusy(false);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  await loadSettings();

  els.text.addEventListener('input', updateCount);
  els.check.addEventListener('click', check);
  els.useSelection.addEventListener('click', useSelection);
  els.saveServer.addEventListener('click', saveServer);
  els.clear.addEventListener('click', () => {
    els.text.value = '';
    updateCount();
    els.result.hidden = true;
    setStatus('');
    els.text.focus();
  });
  els.openApp.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: server });
  });

  updateCount();
});
