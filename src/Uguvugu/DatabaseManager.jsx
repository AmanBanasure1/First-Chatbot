import { useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Upload, Download, Loader2, X } from 'lucide-react';

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i += 1;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export default function DatabaseManager({
  entries,
  onCreate,
  onUpdate,
  onDelete,
  onImport,
  onToast,
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', category: 'General', tags: '', content: '' });
  const fileRef = useRef(null);

  const filtered = entries.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${item.title} ${item.category} ${(item.tags || []).join(' ')} ${item.content}`.toLowerCase().includes(q);
  });

  const resetForm = () => {
    setEditingId(null);
    setError('');
    setForm({ title: '', category: 'General', tags: '', content: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.title.trim() || !form.content.trim()) {
      setError('Please enter both a title and content for this database entry.');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await onUpdate(editingId, form);
      } else {
        await onCreate(form);
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setError('');
    setForm({
      title: item.title,
      category: item.category || 'General',
      tags: (item.tags || []).join(', '),
      content: item.content,
    });
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kova-custom-database.json';
    a.click();
    URL.revokeObjectURL(url);
    onToast('Database exported as JSON.', 'success');
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    try {
      const text = await file.text();
      let parsedEntries = [];

      if (file.name.endsWith('.json')) {
        const json = JSON.parse(text);
        parsedEntries = Array.isArray(json) ? json : [json];
      } else if (file.name.endsWith('.csv')) {
        const lines = text.split(/\r?\n/).filter((l) => l.trim());
        const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
        const titleIdx = headers.indexOf('title');
        const contentIdx = headers.indexOf('content');
        const categoryIdx = headers.indexOf('category');
        const tagsIdx = headers.indexOf('tags');

        parsedEntries = lines.slice(1).map((line) => {
          const cols = parseCsvLine(line);
          return {
            title: titleIdx >= 0 ? cols[titleIdx] : cols[0],
            content: contentIdx >= 0 ? cols[contentIdx] : cols[1] || '',
            category: categoryIdx >= 0 ? cols[categoryIdx] : 'Imported',
            tags: tagsIdx >= 0 ? cols[tagsIdx] : '',
          };
        });
      } else {
        const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
        parsedEntries = blocks.map((block, idx) => ({
          title: `${file.name.replace(/\.[^.]+$/, '')} (Part ${idx + 1})`,
          category: 'Imported TXT',
          tags: ['imported'],
          content: block,
        }));
      }

      if (!parsedEntries.length) {
        onToast('No valid entries found in the selected file.', 'error');
        return;
      }

      await onImport(parsedEntries);
    } catch (err) {
      onToast(err.message || 'Could not import that file. Check its format.', 'error');
    }
  };

  return (
    <div className="panel-grid">
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 750 }}>
            {editingId ? 'Edit Database Entry' : 'Add Custom Knowledge'}
          </h3>
          {editingId && (
            <button type="button" className="btn-ghost" onClick={resetForm} aria-label="Cancel editing">
              <X size={16} />
            </button>
          )}
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div>
            <label htmlFor="kb-title" className="field-label">Title</label>
            <input
              id="kb-title"
              type="text"
              className="input"
              placeholder="e.g. Store Return Policy"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="kb-category" className="field-label">Category</label>
            <input
              id="kb-category"
              type="text"
              className="input"
              placeholder="e.g. Policies, FAQ, Product"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="kb-tags" className="field-label">Keywords / Tags (comma separated)</label>
            <input
              id="kb-tags"
              type="text"
              className="input"
              placeholder="refund, return, shipping"
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="kb-content" className="field-label">Answer / Knowledge Content</label>
            <textarea
              id="kb-content"
              className="textarea"
              placeholder="Write the exact facts in clear, simple language..."
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? <Loader2 size={16} className="spin" /> : <Plus size={16} />}
            <span>{editingId ? 'Save Changes' : 'Add to Database'}</span>
          </button>
        </form>

        <div style={{ marginTop: '18px', paddingTop: '16px', borderTop: '1px solid var(--color-border)', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv,.txt"
            onChange={handleFileImport}
            className="sr-only"
          />
          <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Import JSON/CSV/TXT
          </button>
          <button type="button" className="btn btn-dark btn-sm" onClick={handleExportJson}>
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      <div className="panel-card">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 750 }}>
            Custom Database ({filtered.length})
          </h3>
          <div style={{ position: 'relative', minWidth: '220px', flex: '1', maxWidth: '300px' }}>
            <Search
              size={14}
              style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }}
            />
            <input
              type="search"
              className="input"
              placeholder="Search database entries..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: '32px', paddingTop: '8px', paddingBottom: '8px', fontSize: '0.86rem' }}
            />
          </div>
        </div>

        <div className="entry-list">
          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--color-text-muted)' }}>
              No matching database entries found. Add one using the form on the left.
            </div>
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="entry-item">
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '6px' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{item.title}</div>
                    <span className="badge badge-red" style={{ marginTop: '4px' }}>{item.category}</span>
                  </div>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button type="button" className="btn-ghost" onClick={() => startEdit(item)} aria-label={`Edit ${item.title}`}>
                      <Pencil size={15} />
                    </button>
                    <button type="button" className="btn-ghost" style={{ color: 'var(--color-red)' }} onClick={() => onDelete(item.id)} aria-label={`Delete ${item.title}`}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
                <p style={{ fontSize: '0.89rem', color: 'var(--color-text-secondary)', lineHeight: 1.55 }}>
                  {item.content}
                </p>
                {item.tags && item.tags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                    {item.tags.map((tag) => (
                      <span key={tag} className="badge badge-dark">#{tag}</span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
