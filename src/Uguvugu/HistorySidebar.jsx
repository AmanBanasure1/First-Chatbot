import { useState } from 'react';
import { Plus, Search, Pencil, Trash2, Download, Check, X } from 'lucide-react';

export default function HistorySidebar({
  conversations,
  activeId,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  onExport,
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filtered = conversations.filter((conv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const inTitle = conv.title.toLowerCase().includes(q);
    const inMsgs = (conv.messages || []).some((m) => m.content.toLowerCase().includes(q));
    return inTitle || inMsgs;
  });

  const startEdit = (conv, e) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitEdit = async (id, e) => {
    e.stopPropagation();
    if (draftTitle.trim()) {
      await onRename(id, draftTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <aside className="sidebar-panel" aria-label="Chat history">
      <button type="button" className="btn btn-primary btn-sm" style={{ width: '100%' }} onClick={onCreate}>
        <Plus size={15} /> New Chat
      </button>

      <div style={{ position: 'relative' }}>
        <Search
          size={14}
          style={{
            position: 'absolute',
            left: '11px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--color-text-muted)',
          }}
        />
        <input
          type="search"
          className="input"
          placeholder="Search history..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search chat history"
          style={{ paddingLeft: '32px', paddingTop: '8px', paddingBottom: '8px', fontSize: '0.84rem' }}
        />
      </div>

      <div className="thread-list">
        {filtered.length === 0 ? (
          <div style={{ padding: '16px 8px', textAlign: 'center', fontSize: '0.84rem', color: 'var(--color-text-muted)' }}>
            No matching conversations.
          </div>
        ) : (
          filtered.map((conv) => {
            const isActive = conv.id === activeId;
            return (
              <div
                key={conv.id}
                role="button"
                tabIndex={0}
                className={`thread-item ${isActive ? 'thread-item--active' : ''}`}
                onClick={() => onSelect(conv.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(conv.id);
                  }
                }}
              >
                {editingId === conv.id ? (
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      className="input"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitEdit(conv.id, e);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      autoFocus
                      style={{ padding: '5px 8px', fontSize: '0.82rem' }}
                    />
                    <button type="button" className="btn-ghost" style={{ padding: '4px' }} onClick={(e) => commitEdit(conv.id, e)} aria-label="Save title">
                      <Check size={14} color="var(--color-success)" />
                    </button>
                    <button type="button" className="btn-ghost" style={{ padding: '4px' }} onClick={() => setEditingId(null)} aria-label="Cancel rename">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="thread-item__title">{conv.title}</div>
                    <div className="thread-item__meta">
                      <span>{(conv.messages || []).length} messages</span>
                      <span>
                        {new Date(conv.updatedAt || conv.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="thread-item__actions">
                      <button type="button" className="msg-action-btn" onClick={(e) => startEdit(conv, e)} aria-label="Rename chat">
                        <Pencil size={12} /> Rename
                      </button>
                      <button
                        type="button"
                        className="msg-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExport(conv);
                        }}
                        aria-label="Export chat transcript"
                      >
                        <Download size={12} /> Export
                      </button>
                      <button
                        type="button"
                        className="msg-action-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDelete(conv.id);
                        }}
                        aria-label="Delete chat"
                        style={{ color: 'var(--color-red)' }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
