import { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, BookOpen, Copy, Brain, Loader2, Download } from 'lucide-react';

const QUICK_PROMPTS = [
  'How does the custom database work?',
  'Remember that I prefer short answers',
  'Is this safe for kids and seniors?',
  'How are API keys kept secure?',
];

export default function ChatPanel({
  conversation,
  sending,
  activeMemoriesCount,
  onSend,
  onSaveMemoryFromMsg,
  onCopy,
  onExport,
}) {
  const [input, setInput] = useState('');
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [conversation?.messages?.length, sending]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput('');
    await onSend(text);
  };

  const messages = conversation?.messages || [];

  return (
    <div className="chat-panel">
      <div className="chat-panel__header">
        <div>
          <div style={{ fontWeight: 750, fontSize: '0.98rem' }}>
            {conversation?.title || 'Friendly AI Chat'}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="status-dot" />
            <span>{activeMemoriesCount} active {activeMemoriesCount === 1 ? 'memory' : 'memories'} loaded</span>
          </div>
        </div>
        {conversation && messages.length > 0 && (
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onExport(conversation)}>
            <Download size={14} /> Export
          </button>
        )}
      </div>

      <div className="chat-messages" role="log" aria-live="polite" aria-label="Chat messages">
        {messages.length === 0 ? (
          <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '420px', padding: '24px' }}>
            <div className="msg-avatar msg-avatar--bot" style={{ width: '48px', height: '48px', margin: '0 auto 14px', borderRadius: '14px' }}>
              <Sparkles size={22} />
            </div>
            <h3 style={{ fontSize: '1.15rem', marginBottom: '8px' }}>Start a friendly conversation</h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
              Ask any question from your custom database, or say &ldquo;Remember that...&rdquo; to teach Kova your preferences.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`msg-row ${isUser ? 'msg-row--user' : ''}`}>
                {!isUser && (
                  <div className="msg-avatar msg-avatar--bot" aria-hidden="true">
                    <Sparkles size={15} />
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start', width: '100%' }}>
                  <div className={`msg-bubble ${isUser ? 'msg-bubble--user' : 'msg-bubble--assistant'}`}>
                    {msg.content}

                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                        {msg.sources.map((src) => (
                          <span key={src.id} className="preview-source" style={{ marginTop: 0 }}>
                            <BookOpen size={11} /> {src.title}
                          </span>
                        ))}
                      </div>
                    )}

                    {!isUser && msg.memorySaved && (
                      <div style={{ marginTop: '10px' }}>
                        <span className="badge badge-green">
                          <Brain size={11} /> Saved to Memory Bank
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="msg-footer">
                    <button type="button" className="msg-action-btn" onClick={() => onCopy(msg.content)}>
                      <Copy size={12} /> Copy
                    </button>
                    {isUser && (
                      <button type="button" className="msg-action-btn" onClick={() => onSaveMemoryFromMsg(msg.content)}>
                        <Brain size={12} /> Save to Memory
                      </button>
                    )}
                  </div>
                </div>

                {isUser && (
                  <div className="msg-avatar msg-avatar--user" aria-hidden="true">
                    You
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="msg-row" aria-label="Assistant is typing">
            <div className="msg-avatar msg-avatar--bot">
              <Sparkles size={15} />
            </div>
            <div className="msg-bubble msg-bubble--assistant">
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      <div className="chat-suggestions" aria-label="Quick question suggestions">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="chip-btn"
            disabled={sending}
            onClick={() => onSend(prompt)}
          >
            {prompt}
          </button>
        ))}
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <label htmlFor="chat-message-input" className="sr-only">
          Type your message
        </label>
        <input
          id="chat-message-input"
          type="text"
          className="input"
          placeholder="Ask Kova anything from your custom database..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={sending}
          maxLength={2000}
        />
        <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()} aria-label="Send message">
          {sending ? <Loader2 size={17} className="spin" /> : <Send size={17} />}
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
