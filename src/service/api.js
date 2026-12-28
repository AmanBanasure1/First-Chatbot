// Centralized API client — communicates strictly with our backend proxy.
// No secret API keys are ever stored or sent from the frontend.

const API_BASE = '/api';

function sessionId() {
  let id = localStorage.getItem('kova-session');
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('kova-session', id);
  }
  return id;
}

async function request(endpoint, options = {}, retried = false) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeout || 20000);

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-session-id': sessionId(),
        'x-admin-key': sessionStorage.getItem('kova-admin') || '',
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401 && !retried) {
      const key = window.prompt('Admin password');
      if (key) {
        sessionStorage.setItem('kova-admin', key);
        return request(endpoint, options, true);
      }
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed with status ${response.status}`);
    }

    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('The request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  health: () => request('/health'),

  // Chat
  sendMessage: (conversationId, message) =>
    request('/chat', {
      method: 'POST',
      body: JSON.stringify({ conversationId, message }),
    }),

  // Custom Knowledge Database
  listKnowledge: (query = '') =>
    request(`/knowledge${query ? `?q=${encodeURIComponent(query)}` : ''}`),
  createKnowledge: (payload) =>
    request('/knowledge', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  importKnowledge: (entries) =>
    request('/knowledge/import', {
      method: 'POST',
      body: JSON.stringify({ entries }),
    }),
  updateKnowledge: (id, payload) =>
    request(`/knowledge/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteKnowledge: (id) =>
    request(`/knowledge/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Memory Save Bank
  listMemories: () => request('/memories'),
  createMemory: (payload) =>
    request('/memories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMemory: (id, payload) =>
    request(`/memories/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteMemory: (id) =>
    request(`/memories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Chat History
  listConversations: () => request('/conversations'),
  createConversation: (title) =>
    request('/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  renameConversation: (id, title) =>
    request(`/conversations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),
  deleteConversation: (id) =>
    request(`/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  // Forms
  submitContact: (payload) =>
    request('/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  subscribeNewsletter: (email) =>
    request('/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
};
