import { useState } from 'react';
import { ShieldCheck, RefreshCw, Copy, Terminal, CheckCircle2, AlertCircle } from 'lucide-react';

export default function ApiPanel({ health, onRefreshHealth, onCopy }) {
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const data = await onRefreshHealth();
      setTestResult({ ok: true, text: `Connected! Provider "${data.provider.activeProvider}" responded normally.` });
    } catch (err) {
      setTestResult({ ok: false, text: err.message || 'Could not reach backend API.' });
    } finally {
      setTesting(false);
    }
  };

  const curlExample = `curl -X POST http://localhost:3001/api/chat \\
  -H "Content-Type: application/json" \\
  -H "x-session-id: demo-session-1234567890" \\
  -d '{"message": "How does the custom database work?"}'`;

  const jsExample = `const response = await fetch('/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'x-session-id': 'demo-session-1234567890' },
  body: JSON.stringify({
    conversationId: 'conv-welcome',
    message: 'Explain how memory save works',
  }),
});
const data = await response.json();
console.log(data.assistantMessage.content);`;

  return (
    <div className="panel-grid">
      <div className="panel-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '1.08rem', fontWeight: 750 }}>API Status & Security</h3>
          <span className="badge badge-green">
            <ShieldCheck size={12} /> Keys Server-Only
          </span>
        </div>

        <p style={{ fontSize: '0.88rem', color: 'var(--color-text-secondary)', marginBottom: '16px' }}>
          Secret keys stay inside your backend <code>.env</code> file. The browser never receives or stores your provider API keys.
        </p>

        <div className="entry-item" style={{ marginBottom: '14px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.86rem' }}>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Active Provider</div>
              <div style={{ fontWeight: 750, textTransform: 'capitalize' }}>
                {health?.provider?.activeProvider || 'local'}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Model Engine</div>
              <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                {health?.provider?.model || 'kova-local-rag-v1'}
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Database Records</div>
              <div style={{ fontWeight: 750 }}>{health?.stats?.knowledgeCount ?? 0}</div>
            </div>
            <div>
              <div style={{ color: 'var(--color-text-muted)', fontSize: '0.76rem' }}>Client Key Exposure</div>
              <div style={{ fontWeight: 750, color: 'var(--color-success)' }}>None (Protected)</div>
            </div>
          </div>
        </div>

        <button type="button" className="btn btn-dark" style={{ width: '100%' }} onClick={handleTest} disabled={testing}>
          <RefreshCw size={15} className={testing ? 'spin' : ''} />
          <span>{testing ? 'Testing Connection...' : 'Test Backend API Connection'}</span>
        </button>

        {testResult && (
          <div className={`alert ${testResult.ok ? 'alert-success' : 'alert-error'}`} style={{ marginTop: '12px' }}>
            {testResult.ok ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{testResult.text}</span>
          </div>
        )}
      </div>

      <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 750, display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Terminal size={16} color="var(--color-red)" /> cURL Example
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy(curlExample)}>
              <Copy size={13} /> Copy
            </button>
          </div>
          <pre className="code-block"><code>{curlExample}</code></pre>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 750 }}>JavaScript Fetch Integration</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onCopy(jsExample)}>
              <Copy size={13} /> Copy
            </button>
          </div>
          <pre className="code-block"><code>{jsExample}</code></pre>
        </div>
      </div>
    </div>
  );
}
