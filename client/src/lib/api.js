async function request(path, body) {
  let res;
  try {
    res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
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
  analyze(payload) {
    return request('/api/analyze', payload);
  },
  tool(tool, payload) {
    return request(`/api/tools/${encodeURIComponent(tool)}`, payload);
  },
  chat(messages) {
    return request('/api/chat', { messages });
  },
};

export function friendlyError(err) {
  if (!err) return 'Something went wrong. Please try again.';
  return err.message || 'Something went wrong. Please try again.';
}
