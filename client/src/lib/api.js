const AUTH_KEY = 'wc.auth';

export function readAuth() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function getToken() {
  const auth = readAuth();
  return auth?.token || null;
}

async function request(path, { method = 'POST', body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (form) {
    payload = form;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, { method, headers, body: payload });
  } catch {
    throw new Error('Could not reach the WriteCoach server. Make sure it is running (python app.py in the server folder) and try again.');
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok) {
    const err = new Error(data?.error || `The request failed (HTTP ${res.status}). Please try again.`);
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data;
}

export const api = {
  async health() {
    try {
      const res = await fetch('/api/health');
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  },

  // Writing
  analyze(payload) {
    return request('/api/analyze', { body: payload });
  },
  tool(tool, payload) {
    return request(`/api/tools/${encodeURIComponent(tool)}`, { body: payload });
  },
  chat(messages) {
    return request('/api/chat', { body: { messages } });
  },
  translate(payload) {
    return request('/api/translate', { body: payload });
  },
  languages() {
    return request('/api/translate/languages', { method: 'GET' });
  },
  extractFile(file) {
    const form = new FormData();
    form.append('file', file);
    return request('/api/extract', { method: 'POST', form });
  },

  // Auth
  login(email, password) {
    return request('/api/auth/login', { body: { email, password } });
  },
  register(name, email, password) {
    return request('/api/auth/register', { body: { name, email, password } });
  },
  me() {
    return request('/api/auth/me', { method: 'GET' });
  },
  demoAccounts() {
    return request('/api/auth/demo', { method: 'GET' });
  },

  // History & progress (logged-in users)
  history() {
    return request('/api/history', { method: 'GET' });
  },
  saveHistory(record) {
    return request('/api/history', { body: record });
  },
  deleteServerData() {
    return request('/api/me/data', { method: 'DELETE' });
  },
  getProgress() {
    return request('/api/progress', { method: 'GET' });
  },
  putProgress(progress) {
    return request('/api/progress', { method: 'PUT', body: progress });
  },

  // Classes
  myClass() {
    return request('/api/class/me', { method: 'GET' });
  },
  joinClass(code) {
    return request('/api/class/join', { body: { code } });
  },
  optInClass(share, nickname) {
    const body = nickname === undefined ? { share } : { share, nickname };
    return request('/api/class/opt-in', { body });
  },
  leaveClass() {
    return request('/api/class/leave', { method: 'DELETE' });
  },
  createClass(name) {
    return request('/api/classes', { body: { name } });
  },
  listClasses() {
    return request('/api/classes', { method: 'GET' });
  },
  teacherOverview() {
    return request('/api/teacher/overview', { method: 'GET' });
  },
};

export function friendlyError(err) {
  if (!err) return 'Something went wrong. Please try again.';
  return err.message || 'Something went wrong. Please try again.';
}
