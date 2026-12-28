import { ArrowRight, Database, ShieldCheck, Sparkles, BookOpen } from 'lucide-react';

export default function Hero({ stats, providerName, onStartChat, onOpenDatabase, onQuickPrompt }) {
  const samplePrompts = [
    'How does the custom database work?',
    'How does memory save help me?',
    'Is my API key kept safe?',
  ];

  return (
    <section id="top" className="hero">
      <div className="container hero__grid">
        <div>
          <span className="section-eyebrow enter-up">
            <Sparkles size={13} />
            Custom Database AI • Friendly for All Ages
          </span>

          <h1 className="hero-title enter-up enter-delay-1">
            Answers from <em>your</em> data, told simply.
          </h1>

          <p className="hero-subtitle enter-up enter-delay-2">
            Kova AI connects directly to your custom database, talks in a warm and easy-to-understand
            voice, remembers helpful preferences, saves full chat history, and keeps every API key
            protected on your server.
          </p>

          <div className="hero-ctas enter-up enter-delay-3">
            <button type="button" className="btn btn-primary" onClick={onStartChat}>
              Start Friendly Chat <ArrowRight size={17} />
            </button>
            <button type="button" className="btn btn-secondary" onClick={onOpenDatabase}>
              <Database size={16} />
              Open Custom Database
            </button>
          </div>

          <div className="hero-stats enter-up enter-delay-4">
            <div>
              <div className="hero-stat__value">{stats.knowledgeCount}</div>
              <div className="hero-stat__label">Database entries live</div>
            </div>
            <div>
              <div className="hero-stat__value">{stats.activeMemoryCount}</div>
              <div className="hero-stat__label">Active memories</div>
            </div>
            <div>
              <div className="hero-stat__value" style={{ textTransform: 'capitalize' }}>
                {providerName}
              </div>
              <div className="hero-stat__label">Secure backend mode</div>
            </div>
          </div>
        </div>

        <aside className="glass-panel hero-preview enter-up enter-delay-2" aria-label="Live chatbot preview">
          <div className="hero-preview__header">
            <div className="hero-preview__identity">
              <div className="msg-avatar msg-avatar--bot">
                <Sparkles size={16} />
              </div>
              <div>
                <div style={{ fontWeight: 750, fontSize: '0.96rem' }}>Kova Assistant</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                  <span className="status-dot" /> Connected to Custom DB
                </div>
              </div>
            </div>
            <span className="badge badge-dark">
              <ShieldCheck size={12} /> Keys Protected
            </span>
          </div>

          <div className="preview-bubble preview-bubble--user">
            Can you explain how my custom database teaches you?
          </div>

          <div className="preview-bubble preview-bubble--bot">
            Yes! Just add notes, FAQs, or upload a JSON/CSV file in the Database tab. I read your entries immediately and reply in clear, friendly everyday words—no complicated training wait.
            <div>
              <span className="preview-source">
                <BookOpen size={11} /> Source: How the Custom Database Works
              </span>
            </div>
          </div>

          <div className="preview-chips">
            {samplePrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="chip-btn"
                onClick={() => onQuickPrompt(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}
