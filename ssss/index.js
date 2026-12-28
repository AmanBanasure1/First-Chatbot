import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readDB, writeDB, createId, getStoreStats } from './db.js';
import { searchKnowledge, extractMemoryIntent } from './ragEngine.js';
import { generateAnswer, getProviderStatus } from './aiProvider.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const allowedOrigin = process.env.CORS_ORIGIN || true;

app.use(cors({ origin: allowedOrigin, credentials: false }));
app.use(express.json({ limit: '2mb' }));

// Basic security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---- Access control ----
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const hits = new Map();
setInterval(() => hits.clear(), 60_000).unref();
app.set('trust proxy', 1);
app.use('/api', (req, res, next) => {
  const n = (hits.get(req.ip) || 0) + 1;
  hits.set(req.ip, n);
  if (n > 60) return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
  const sid = String(req.get('x-session-id') || '');
  req.owner = /^[\w-]{16,64}$/.test(sid) ? sid : '';
  const personal = /^\/(chat|memories|conversations)/.test(req.path);
  if (personal && !req.owner) return res.status(400).json({ error: 'Session missing. Please reload the page.' });
  // Only the admin may change the knowledge base
  if (req.path.startsWith('/knowledge') && req.method !== 'GET') {
    if (!ADMIN_PASSWORD || req.get('x-admin-key') !== ADMIN_PASSWORD) {
      return res.status(401).json({ error: 'Admin password required.' });
    }
  }
  next();
});

// ---- Health & API Info ----
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'Kova AI Backend API',
    timestamp: new Date().toISOString(),
    provider: getProviderStatus(),
    stats: getStoreStats(),
  });
});

// ---- Chat Endpoint ----
app.post('/api/chat', async (req, res) => {
  try {
    const { conversationId, message } = req.body || {};
    const cleanMessage = String(message || '').trim();

    if (!cleanMessage) {
      return res.status(400).json({ error: 'Please enter a message before sending.' });
    }
    if (cleanMessage.length > 2000) {
      return res.status(400).json({ error: 'Message is too long. Please keep it under 2,000 characters.' });
    }

    const db = readDB();
    let conversation = db.conversations.find((c) => c.id === conversationId && c.owner === req.owner);

    if (!conversation) {
      conversation = {
        id: createId('conv'),
        owner: req.owner,
        title: cleanMessage.slice(0, 42) + (cleanMessage.length > 42 ? '...' : ''),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      db.conversations.unshift(conversation);
    } else if (conversation.messages.length === 0) {
      conversation.title = cleanMessage.slice(0, 42) + (cleanMessage.length > 42 ? '...' : '');
    }

    const userMsg = {
      id: createId('msg'),
      role: 'user',
      content: cleanMessage,
      timestamp: new Date().toISOString(),
    };
    conversation.messages.push(userMsg);

    // Check if user wants to save a memory directly in chat
    let memorySaved = null;
    const intent = extractMemoryIntent(cleanMessage);
    if (intent) {
      memorySaved = {
        id: createId('mem'),
        owner: req.owner,
        label: intent.label,
        value: intent.value,
        active: true,
        createdAt: new Date().toISOString(),
      };
      db.memories.unshift(memorySaved);
    }

    const activeMemories = db.memories.filter((m) => m.active && m.owner === req.owner);
    const matches = memorySaved ? [] : searchKnowledge(cleanMessage, db.knowledge, 3);

    const result = await generateAnswer({
      message: cleanMessage,
      matches,
      activeMemories,
      history: conversation.messages.slice(0, -1),
      memorySaved,
    });

    const assistantMsg = {
      id: createId('msg'),
      role: 'assistant',
      content: result.text,
      sources: matches.map((m) => ({
        id: m.entry.id,
        title: m.entry.title,
        category: m.entry.category,
        score: m.score,
      })),
      provider: result.provider,
      model: result.model,
      fallbackUsed: result.fallbackUsed,
      memorySaved,
      timestamp: new Date().toISOString(),
    };

    conversation.messages.push(assistantMsg);
    conversation.updatedAt = new Date().toISOString();
    const fresh = readDB(); // re-read: others may have saved while the AI was replying
    fresh.conversations = [conversation, ...fresh.conversations.filter((c) => c.id !== conversation.id)];
    if (memorySaved) fresh.memories.unshift(memorySaved);
    writeDB(fresh);

    res.json({
      conversation,
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      memorySaved,
    });
  } catch (err) {
    console.error('[POST /api/chat]', err);
    res.status(500).json({ error: 'Unable to generate a response right now. Please try again.' });
  }
});

// ---- Knowledge Base CRUD ----
app.get('/api/knowledge', (req, res) => {
  const db = readDB();
  const q = String(req.query.q || '').trim().toLowerCase();
  const items = q
    ? db.knowledge.filter((item) => {
        const hay = `${item.title} ${item.category} ${(item.tags || []).join(' ')} ${item.content}`.toLowerCase();
        return hay.includes(q);
      })
    : db.knowledge;
  res.json({ items, total: db.knowledge.length });
});

app.post('/api/knowledge', (req, res) => {
  const { title, category, tags, content } = req.body || {};
  const cleanTitle = String(title || '').trim();
  const cleanContent = String(content || '').trim();

  if (!cleanTitle || !cleanContent) {
    return res.status(400).json({ error: 'Both a title and content are required.' });
  }

  const parsedTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim()).filter(Boolean)
    : String(tags || '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const db = readDB();
  const entry = {
    id: createId('kb'),
    title: cleanTitle,
    category: String(category || 'General').trim() || 'General',
    tags: parsedTags,
    content: cleanContent,
    updatedAt: new Date().toISOString(),
  };

  db.knowledge.unshift(entry);
  writeDB(db);
  res.status(201).json({ item: entry });
});

app.post('/api/knowledge/import', (req, res) => {
  const { entries } = req.body || {};
  if (!Array.isArray(entries) || entries.length === 0) {
    return res.status(400).json({ error: 'Please provide an array of knowledge entries to import.' });
  }

  const db = readDB();
  const imported = [];

  for (const raw of entries.slice(0, 100)) {
    const cleanTitle = String(raw?.title || '').trim();
    const cleanContent = String(raw?.content || '').trim();
    if (!cleanTitle || !cleanContent) continue;

    const tags = Array.isArray(raw.tags)
      ? raw.tags.map((t) => String(t).trim()).filter(Boolean)
      : String(raw.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const entry = {
      id: createId('kb'),
      title: cleanTitle,
      category: String(raw.category || 'Imported').trim() || 'Imported',
      tags,
      content: cleanContent,
      updatedAt: new Date().toISOString(),
    };
    db.knowledge.unshift(entry);
    imported.push(entry);
  }

  if (!imported.length) {
    return res.status(400).json({ error: 'No valid entries found. Each entry needs a title and content.' });
  }

  writeDB(db);
  res.status(201).json({ importedCount: imported.length, items: imported });
});

app.put('/api/knowledge/:id', (req, res) => {
  const { id } = req.params;
  const { title, category, tags, content } = req.body || {};
  const db = readDB();
  const idx = db.knowledge.findIndex((item) => item.id === id);

  if (idx === -1) {
    return res.status(404).json({ error: 'Knowledge entry not found.' });
  }

  const cleanTitle = String(title ?? db.knowledge[idx].title).trim();
  const cleanContent = String(content ?? db.knowledge[idx].content).trim();
  if (!cleanTitle || !cleanContent) {
    return res.status(400).json({ error: 'Title and content cannot be empty.' });
  }

  const parsedTags = Array.isArray(tags)
    ? tags.map((t) => String(t).trim()).filter(Boolean)
    : typeof tags === 'string'
    ? tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
    : db.knowledge[idx].tags;

  db.knowledge[idx] = {
    ...db.knowledge[idx],
    title: cleanTitle,
    category: String(category ?? db.knowledge[idx].category).trim() || 'General',
    tags: parsedTags,
    content: cleanContent,
    updatedAt: new Date().toISOString(),
  };

  writeDB(db);
  res.json({ item: db.knowledge[idx] });
});

app.delete('/api/knowledge/:id', (req, res) => {
  const db = readDB();
  const next = db.knowledge.filter((item) => item.id !== req.params.id);
  if (next.length === db.knowledge.length) {
    return res.status(404).json({ error: 'Knowledge entry not found.' });
  }
  db.knowledge = next;
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---- Memory Bank CRUD ----
app.get('/api/memories', (req, res) => {
  const db = readDB();
  res.json({ items: db.memories.filter((m) => m.owner === req.owner) });
});

app.post('/api/memories', (req, res) => {
  const { label, value } = req.body || {};
  const cleanValue = String(value || '').trim();
  if (!cleanValue) {
    return res.status(400).json({ error: 'Please enter a memory fact to save.' });
  }

  const db = readDB();
  const item = {
    id: createId('mem'),
    owner: req.owner,
    label: String(label || 'User Preference').trim() || 'User Preference',
    value: cleanValue,
    active: true,
    createdAt: new Date().toISOString(),
  };
  db.memories.unshift(item);
  writeDB(db);
  res.status(201).json({ item });
});

app.patch('/api/memories/:id', (req, res) => {
  const db = readDB();
  const idx = db.memories.findIndex((m) => m.id === req.params.id && m.owner === req.owner);
  if (idx === -1) {
    return res.status(404).json({ error: 'Memory not found.' });
  }

  const { label, value, active } = req.body || {};
  db.memories[idx] = {
    ...db.memories[idx],
    label: label !== undefined ? String(label).trim() || 'Saved Note' : db.memories[idx].label,
    value: value !== undefined ? String(value).trim() || db.memories[idx].value : db.memories[idx].value,
    active: typeof active === 'boolean' ? active : db.memories[idx].active,
  };
  writeDB(db);
  res.json({ item: db.memories[idx] });
});

app.delete('/api/memories/:id', (req, res) => {
  const db = readDB();
  const next = db.memories.filter((m) => m.id !== req.params.id || m.owner !== req.owner);
  if (next.length === db.memories.length) {
    return res.status(404).json({ error: 'Memory not found.' });
  }
  db.memories = next;
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---- Chat History CRUD ----
app.get('/api/conversations', (req, res) => {
  const db = readDB();
  res.json({ items: db.conversations.filter((c) => c.owner === req.owner) });
});

app.post('/api/conversations', (req, res) => {
  const db = readDB();
  const title = String(req.body?.title || 'New Conversation').trim() || 'New Conversation';
  const conversation = {
    id: createId('conv'),
    owner: req.owner,
    title,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    messages: [],
  };
  db.conversations.unshift(conversation);
  writeDB(db);
  res.status(201).json({ item: conversation });
});

app.patch('/api/conversations/:id', (req, res) => {
  const db = readDB();
  const conv = db.conversations.find((c) => c.id === req.params.id && c.owner === req.owner);
  if (!conv) {
    return res.status(404).json({ error: 'Conversation not found.' });
  }
  const cleanTitle = String(req.body?.title || '').trim();
  if (!cleanTitle) {
    return res.status(400).json({ error: 'Conversation title cannot be empty.' });
  }
  conv.title = cleanTitle.slice(0, 80);
  conv.updatedAt = new Date().toISOString();
  writeDB(db);
  res.json({ item: conv });
});

app.delete('/api/conversations/:id', (req, res) => {
  const db = readDB();
  const next = db.conversations.filter((c) => c.id !== req.params.id || c.owner !== req.owner);
  if (next.length === db.conversations.length) {
    return res.status(404).json({ error: 'Conversation not found.' });
  }
  db.conversations = next;
  writeDB(db);
  res.json({ deleted: true, id: req.params.id });
});

// ---- Contact & Newsletter ----
app.post('/api/contact', (req, res) => {
  const { name, email, message } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim();
  const cleanMessage = String(message || '').trim();

  if (!cleanName || !cleanEmail || !cleanMessage) {
    return res.status(400).json({ error: 'Please complete your name, email, and message.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const db = readDB();
  const submission = {
    id: createId('inq'),
    name: cleanName,
    email: cleanEmail,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
  };
  db.contacts.unshift(submission);
  writeDB(db);
  res.status(201).json({ success: true, message: 'Thank you! Your message has been received.' });
});

app.post('/api/newsletter', (req, res) => {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  const db = readDB();
  if (!db.newsletter.some((n) => n.email === cleanEmail)) {
    db.newsletter.unshift({ email: cleanEmail, subscribedAt: new Date().toISOString() });
    writeDB(db);
  }
  res.status(201).json({ success: true, message: "You're subscribed! We'll send occasional updates." });
});

// ---- Serve Built React SPA in Production ----
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ error: 'API endpoint not found.' });
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Error handler
app.use((err, req, res, _next) => {
  console.error('[Server Error]', err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  const status = getProviderStatus();
  console.log(`Kova AI server running on http://localhost:${PORT} (provider: ${status.activeProvider})`);
});
