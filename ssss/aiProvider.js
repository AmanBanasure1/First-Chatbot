import { buildLocalFriendlyReply } from './ragEngine.js';

export function getProviderStatus() {
  const configured = (process.env.AI_PROVIDER || 'local').toLowerCase();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasCustomKey = Boolean(process.env.CUSTOM_AI_BASE_URL?.trim());

  let activeProvider = 'local';
  let model = 'kova-local-rag-v1';

  if (configured === 'gemini' && hasGeminiKey) {
    activeProvider = 'gemini';
    model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  } else if (configured === 'openai' && hasOpenAIKey) {
    activeProvider = 'openai';
    model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  } else if (configured === 'custom' && hasCustomKey) {
    activeProvider = 'custom';
    model = process.env.CUSTOM_AI_MODEL || 'custom-model';
  }

  return {
    requestedProvider: configured,
    activeProvider,
    model,
    externalKeyConfigured:
      (configured === 'gemini' && hasGeminiKey) ||
      (configured === 'openai' && hasOpenAIKey) ||
      (configured === 'custom' && hasCustomKey),
    keysHiddenFromClient: true,
  };
}

function buildSystemPrompt(matches, activeMemories) {
  const dbContext = matches.length
    ? matches
        .map((m, idx) => `[Source ${idx + 1}: ${m.entry.title} (${m.entry.category})]\n${m.entry.content}`)
        .join('\n\n')
    : 'No direct match found in the custom database for this question.';

  const memoryContext = activeMemories.length
    ? activeMemories.map((m) => `- ${m.label}: ${m.value}`).join('\n')
    : 'No active saved memories.';

  return [
    'You are Kova, a warm, friendly, and clear AI chatbot designed for all ages.',
    'Reply in the same language the user writes in (English, Hindi or Hinglish).',
    'Always explain answers in simple, easy-to-understand everyday language.',
    'Answer primarily using the Custom Database Context below. If the database does not cover the question, kindly say so and suggest adding it to the database.',
    'Honor the Active Saved Memories below naturally without sounding robotic.',
    '',
    '--- ACTIVE SAVED MEMORIES ---',
    memoryContext,
    '',
    '--- CUSTOM DATABASE CONTEXT ---',
    dbContext,
  ].join('\n');
}

async function callGemini({ systemPrompt, message, history }) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const contents = [
    ...history.slice(-6).map((msg) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    })),
    { role: 'user', parts: [{ text: message }] },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: { maxOutputTokens: 2048 },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.filter((p) => !p.thought).map((p) => p.text || '').join('');
  if (!text) throw new Error('Gemini API returned an empty response');
  return text.trim();
}

async function callOpenAICompatible({ baseUrl, apiKey, model, systemPrompt, message, history }) {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-6).map((msg) => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content,
    })),
    { role: 'user', content: message },
  ];

  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers,
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify({ model, messages, temperature: 0.4, max_tokens: 512 }),
  });

  if (!response.ok) {
    throw new Error(`Upstream AI API returned status ${response.status}`);
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error('Upstream AI API returned an empty response');
  return text.trim();
}

export async function generateAnswer({ message, matches, activeMemories, history, memorySaved }) {
  const status = getProviderStatus();

  // When a user explicitly asks to save a memory, confirm immediately with clarity
  if (memorySaved || status.activeProvider === 'local') {
    return {
      text: buildLocalFriendlyReply({ message, matches, activeMemories, memorySaved }),
      provider: 'local-rag',
      model: 'kova-local-rag-v1',
      fallbackUsed: false,
    };
  }

  const systemPrompt = buildSystemPrompt(matches, activeMemories);

  try {
    let text = '';
    if (status.activeProvider === 'gemini') {
      text = await callGemini({ systemPrompt, message, history });
    } else if (status.activeProvider === 'openai') {
      text = await callOpenAICompatible({
        baseUrl: 'https://api.openai.com/v1',
        apiKey: process.env.OPENAI_API_KEY,
        model: status.model,
        systemPrompt,
        message,
        history,
      });
    } else if (status.activeProvider === 'custom') {
      text = await callOpenAICompatible({
        baseUrl: process.env.CUSTOM_AI_BASE_URL,
        apiKey: process.env.CUSTOM_AI_API_KEY,
        model: status.model,
        systemPrompt,
        message,
        history,
      });
    }

    return {
      text,
      provider: status.activeProvider,
      model: status.model,
      fallbackUsed: false,
    };
  } catch (err) {
    console.warn(`[Kova AI] Provider "${status.activeProvider}" failed, using local RAG fallback:`, err.message);
    return {
      text: buildLocalFriendlyReply({ message, matches, activeMemories, memorySaved: null }),
      provider: 'local-rag',
      model: 'kova-local-rag-v1',
      fallbackUsed: true,
    };
  }
}
