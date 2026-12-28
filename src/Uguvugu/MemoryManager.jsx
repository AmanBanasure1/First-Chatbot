import { useState } from 'react';
import { Brain, Plus, Trash2, Loader2, ToggleLeft, ToggleRight } from 'lucide-react';

export default function MemoryManager({ memories, onCreate, onToggle, onDelete }) {
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!value.trim()) {
      setError('Please write a memory note or preference to save.');
      return;
    }

    setSaving(true);
    try {
      await onCreate({ label: label.trim() || 'User Preference', value: value.trim() });
      setLabel('');
      setValue('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const activeCount = memories.filter((m) => m.active).length;

  return (
    <div className="panel-grid">
      <div className="panel-card">
        <h3 style={{ fontSize: '1.08rem', fontWeight: 750, marginBottom: '6px' }}>Save a Memory</h3>
        <p style={{ fontSize: '0.86rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
          Kova automatically includes every active memory when replying. You can also type &ldquo;Remember that...&rdquo; directly in chat.
        </p>

        <form className="form-stack" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}
          <div>
            <label htmlFor="mem-label" className="field-label">Label</label>
            <input
              id="mem-label"
              type="text"
              className="input"
              placeholder="e.g. User Name, Answer Style"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="mem-value" className="field-label">Memory Fact</label>
            <textarea
              id="mem-value"
              className="textarea"
              placeholder="e.g. Explain topics with simple examples and short sentences."
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Plus size={16} />}
            <span>Save Memory</span>
          </button>
        </form>
      </div>

      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 750 }}>Memory Bank</h3>
          <span className="badge badge-green">
            <Brain size={12} /> {activeCount} of {memories.length} active
          </span>
        </div>

        <div className="entry-list">
          {memories.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-muted)' }}>
              No saved memories yet. Add one on the left or say &ldquo;My name is...&rdquo; in chat.
            </div>
          ) : (
            memories.map((mem) => (
              <div
                key={mem.id}
                className="entry-item"
                style={{ opacity: mem.active ? 1 : 0.62 }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span className="badge badge-dark">{mem.label}</span>
                      {mem.active ? (
                        <span className="badge badge-green">Active</span>
                      ) : (
                        <span className="badge badge-red">Paused</span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.91rem', color: 'var(--color-text)' }}>{mem.value}</p>
                  </div>
                  <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => onToggle(mem.id, !mem.active)}
                      aria-label={mem.active ? 'Pause memory' : 'Activate memory'}
                      title={mem.active ? 'Pause memory' : 'Activate memory'}
                    >
                      {mem.active ? (
                        <ToggleRight size={22} color="var(--color-success)" />
                      ) : (
                        <ToggleLeft size={22} color="var(--color-text-muted)" />
                      )}
                    </button>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ color: 'var(--color-red)' }}
                      onClick={() => onDelete(mem.id)}
                      aria-label={`Delete memory ${mem.label}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
