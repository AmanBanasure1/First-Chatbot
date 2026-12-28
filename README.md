# Kova AI — Custom Database AI Chatbot

A complete, production-ready React + Express web application for a **friendly custom-database AI chatbot** with **saved memory**, **multi-session chat history**, **easy intro animation**, and **secure backend API integration**.

## Key Features

- **Custom Knowledge Base (RAG Engine)**: Add, edit, delete, search, import (JSON/CSV/TXT), and export your own knowledge entries. Answers are strictly grounded in your database and rewritten in simple, friendly, easy-to-understand language for all ages.
- **Friendly Chatbot Experience**: Multi-turn chat with typing indicators, source citations showing which database entries were used, one-click copy, and quick "Remember this" actions.
- **Memory Save**: Save enduring facts and preferences (e.g., user name, language style, favorite topics). Toggle memories on/off or remove them anytime—Kova automatically weaves active memories into future replies.
- **Persistent Chat History**: Create new conversations, rename threads, switch seamlessly, search messages, delete old chats, and export any conversation as JSON or plain text.
- **Secure Backend API Integration**: Secret API keys (`GEMINI_API_KEY`, `OPENAI_API_KEY`, `CUSTOM_AI_API_KEY`) stay exclusively on the Node.js backend—never in frontend code. Works immediately out-of-the-box using the built-in local TF-IDF/keyword RAG engine (`AI_PROVIDER=local`), and upgrades seamlessly to Gemini, OpenAI, or any OpenAI-compatible API via `.env`.
- **Premium Design System**: Crisp white surfaces, refined crimson red secondary highlights, high-contrast black typography, deep charcoal accent, subtle blush-to-pearl gradient background, refined glass effects, smooth scroll-triggered reveals, and accessible reduced-motion support.

## Folder Structure

```text
kova-ai-chatbot/
├── package.json
├── vite.config.js
├── index.html
├── .env.example
├── Dockerfile
├── server/
│   ├── index.js          # Express REST API & production SPA server
│   ├── db.js             # Persistent atomic JSON store with seeded data
│   ├── ragEngine.js      # TF-IDF + phrase matching retrieval & friendly answer engine
│   └── aiProvider.js     # Secure Gemini / OpenAI / custom API proxy
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles/
    │   ├── tokens.css
    │   ├── global.css
    │   └── animations.css
    ├── services/
    │   └── api.js
    ├── hooks/
    │   ├── useScrollReveal.js
    │   └── useToast.js
    └── components/
        ├── IntroLoader.jsx
        ├── Navbar.jsx
        ├── Hero.jsx
        ├── ChatWorkspace.jsx
        ├── ChatPanel.jsx
        ├── DatabaseManager.jsx
        ├── MemoryManager.jsx
        ├── HistorySidebar.jsx
        ├── ApiPanel.jsx
        ├── Features.jsx
        ├── HowItWorks.jsx
        ├── Testimonials.jsx
        ├── ContactSection.jsx
        ├── Footer.jsx
        └── ToastContainer.jsx
```

## Quick Start (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment (optional for external LLM):**
   ```bash
   cp .env.example .env
   ```
   Leave `AI_PROVIDER=local` to run immediately with zero API keys, or set `AI_PROVIDER=gemini` / `openai` / `custom` and add your server-side key.
3. **Run frontend and backend together:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:3001/api/health`

## Production Deployment

### Option 1: Docker
```bash
docker build -t kova-ai-chatbot .
docker run -p 3001:3001 --env-file .env kova-ai-chatbot
```

### Option 2: Node Host (Render, Railway, Fly.io, VPS)
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Set `NODE_ENV=production` and any optional API keys in your host's environment dashboard.

## REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check server health, active AI provider, and store counts |
| `POST` | `/api/chat` | Send a message, search the custom DB + active memories, return a friendly reply with citations |
| `GET` | `/api/knowledge` | List or search custom database entries |
| `POST` | `/api/knowledge` | Add a new database entry |
| `POST` | `/api/knowledge/import` | Bulk import JSON entries into the custom database |
| `PUT` | `/api/knowledge/:id` | Update an existing database entry |
| `DELETE` | `/api/knowledge/:id` | Delete a database entry |
| `GET` | `/api/memories` | List saved memories |
| `POST` | `/api/memories` | Save a new memory fact |
| `PATCH` | `/api/memories/:id` | Toggle active state or update memory text |
| `DELETE` | `/api/memories/:id` | Delete a saved memory |
| `GET` | `/api/conversations` | List chat history threads |
| `POST` | `/api/conversations` | Create a new chat session |
| `PATCH` | `/api/conversations/:id` | Rename a chat session |
| `DELETE` | `/api/conversations/:id` | Delete a chat session |
| `POST` | `/api/contact` | Submit a contact / early-access inquiry |
| `POST` | `/api/newsletter` | Subscribe an email address |
