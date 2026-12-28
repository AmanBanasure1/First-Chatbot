import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_PATH = process.env.DB_FILE_PATH
  ? path.resolve(process.env.DB_FILE_PATH)
  : path.join(__dirname, 'data', 'store.json');

const SEED_DATA = {
  knowledge: [
    {
      id: 'kb-getting-started',
      title: 'Getting Started with Kova AI',
      category: 'Basics',
      tags: ['setup', 'start', 'welcome', 'how to use', 'beginner'],
      content:
        'Kova AI is a friendly helper that reads your own custom database to give clear, simple answers. To get started, open the Custom Database tab and add your own notes, FAQs, or product guides. As soon as you save an entry, Kova uses it immediately in chat—no complicated training wait required.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-custom-database',
      title: 'How the Custom Database Works',
      category: 'Database',
      tags: ['database', 'upload', 'import', 'json', 'csv', 'txt', 'train', 'knowledge'],
      content:
        'You can add facts one by one, edit them anytime, or bulk import JSON, CSV, or plain text files right from the Database Manager. When someone asks a question, Kova searches the titles, tags, categories, and full text to pick the best matches and explains the answer in everyday language.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-memory-save',
      title: 'How Memory Save Helps You',
      category: 'Memory',
      tags: ['memory', 'remember', 'preferences', 'personalization', 'name'],
      content:
        'Kova can remember helpful facts about your conversation style, name, or favorite topics. You can say "Remember that I like short answers" or add a memory manually in the Memory Bank tab. You stay in complete control: toggle any memory off, edit it, or delete it with one click.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-chat-history',
      title: 'Chat History & Exporting Conversations',
      category: 'History',
      tags: ['history', 'save', 'export', 'threads', 'conversations', 'past chats'],
      content:
        'Every chat thread is saved automatically in your History sidebar so you can pick up where you left off. You can start fresh conversations, rename threads to keep things organized, search past chats, delete old ones, or download any chat transcript as a text or JSON file.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-api-security',
      title: 'API Integration & Security',
      category: 'API',
      tags: ['api', 'key', 'security', 'gemini', 'openai', 'backend', 'integration', 'env'],
      content:
        'Kova keeps all secret API keys safely on the backend server inside environment variables (.env). Your browser never sees your Gemini, OpenAI, or custom API keys. Out of the box, Kova runs in Local RAG mode with zero keys needed, and you can connect any cloud or self-hosted AI provider whenever you are ready.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-all-ages',
      title: 'Simple Language for Every Age Group',
      category: 'Accessibility',
      tags: ['kids', 'seniors', 'family', 'simple', 'easy', 'friendly', 'accessibility'],
      content:
        'Kova is built so students, parents, professionals, and older adults can all use it comfortably. Buttons have clear labels, text stays sharp and easy to read with high contrast, and answers avoid confusing technical jargon unless you ask for extra detail.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-support-hours',
      title: 'Support & Deployment Help',
      category: 'Support',
      tags: ['support', 'deploy', 'docker', 'hosting', 'contact', 'help', 'hours'],
      content:
        'You can deploy Kova AI with Docker, Render, Railway, or any Node.js 18+ server using the included Dockerfile and README guide. If you need help customizing your database schema or API endpoints, send a message through the Contact form at the bottom of the page.',
      updatedAt: new Date().toISOString(),
    },
    {
      id: 'kb-privacy',
      title: 'Data Privacy & Control',
      category: 'Security',
      tags: ['privacy', 'data', 'ownership', 'delete', 'safe', 'local'],
      content:
        'Your database entries, saved memories, and chat transcripts are stored in your own backend database file. Nothing is sold or shared with third parties, and you can export or wipe any record whenever you want.',
      updatedAt: new Date().toISOString(),
    },
  ],
  memories: [
    {
      id: 'mem-tone-default',
      label: 'Friendly Style',
      value: 'Keep answers warm, encouraging, and easy to understand for all ages.',
      active: true,
      createdAt: new Date().toISOString(),
    },
  ],
  conversations: [
    {
      id: 'conv-welcome',
      title: 'Welcome to Kova AI',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      messages: [
        {
          id: 'msg-welcome-1',
          role: 'assistant',
          content:
            "Hi there! I'm Kova, your friendly AI helper. I answer questions using your own custom database in plain, simple language—and I can remember helpful preferences for our chats. Try asking \"How does the custom database work?\" or teach me something new by saying \"Remember that I prefer short answers.\"",
          sources: [{ id: 'kb-getting-started', title: 'Getting Started with Kova AI', category: 'Basics' }],
          provider: 'local-rag',
          timestamp: new Date().toISOString(),
        },
      ],
    },
  ],
  contacts: [],
  newsletter: [],
};

function ensureStoreFile() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify(SEED_DATA, null, 2), 'utf-8');
  }
}

export function readDB() {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      knowledge: Array.isArray(parsed.knowledge) ? parsed.knowledge : [],
      memories: Array.isArray(parsed.memories) ? parsed.memories : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      contacts: Array.isArray(parsed.contacts) ? parsed.contacts : [],
      newsletter: Array.isArray(parsed.newsletter) ? parsed.newsletter : [],
    };
  } catch (err) {
    // Never overwrite client data: keep a copy and stop
    fs.copyFileSync(DB_PATH, `${DB_PATH}.corrupt`);
    throw new Error(`Database file is unreadable: ${err.message}`);
  }
}

export function writeDB(data) {
  ensureStoreFile();
  const tempPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_PATH);
}

export function createId(prefix) {
  return `${prefix}-${crypto.randomBytes(6).toString('hex')}`;
}

export function getStoreStats() {
  const db = readDB();
  return {
    knowledgeCount: db.knowledge.length,
    memoryCount: db.memories.length,
    activeMemoryCount: db.memories.filter((m) => m.active).length,
    conversationCount: db.conversations.length,
    contactCount: db.contacts.length,
    newsletterCount: db.newsletter.length,
  };
}
