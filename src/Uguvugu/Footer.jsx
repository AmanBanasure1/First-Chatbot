import { useState } from 'react';
import { Sparkles, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export default function Footer({ onToast, onJumpToTab }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setStatus({ ok: false, text: 'Please enter a valid email address.' });
      return;
    }

    setLoading(true);
    try {
      const res = await api.subscribeNewsletter(email.trim());
      setStatus({ ok: true, text: res.message });
      setEmail('');
      onToast('Subscribed to updates!', 'success');
    } catch (err) {
      setStatus({ ok: false, text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const jump = (tab) => {
    onJumpToTab(tab);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="brand" style={{ color: '#ffffff', marginBottom: '14px' }}>
              <span className="brand__mark">
                <Sparkles size={18} strokeWidth={2.4} />
              </span>
              <span>Kova AI</span>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.92rem', maxWidth: '320px', lineHeight: 1.65 }}>
              Friendly custom-database AI chat with saved memory, organized history, and secure server-side API integration.
            </p>
          </div>

          <div>
            <h4>Studio</h4>
            <ul className="footer-links">
              <li><a href="#workspace" onClick={(e) => { e.preventDefault(); jump('chat'); }}>Live Chat &amp; History</a></li>
              <li><a href="#workspace" onClick={(e) => { e.preventDefault(); jump('database'); }}>Custom Database</a></li>
              <li><a href="#workspace" onClick={(e) => { e.preventDefault(); jump('memory'); }}>Memory Bank</a></li>
              <li><a href="#workspace" onClick={(e) => { e.preventDefault(); jump('api'); }}>API Integration</a></li>
            </ul>
          </div>

          <div>
            <h4>Explore</h4>
            <ul className="footer-links">
              <li><a href="#features">Features</a></li>
              <li><a href="#how-it-works">How It Works</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </div>

          <div>
            <h4>Stay Updated</h4>
            <p style={{ color: 'rgba(255,255,255,0.68)', fontSize: '0.89rem', marginBottom: '12px' }}>
              Get release notes and deployment tips for Kova AI.
            </p>
            <form onSubmit={handleSubscribe} style={{ display: 'flex', gap: '8px' }} noValidate>
              <label htmlFor="newsletter-email" className="sr-only">Email address</label>
              <input
                id="newsletter-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '999px',
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  fontSize: '0.88rem',
                }}
              />
              <button
                type="submit"
                className="btn btn-primary btn-sm"
                disabled={loading}
                aria-label="Subscribe"
                style={{ padding: '10px 14px' }}
              >
                {loading ? <Loader2 size={15} className="spin" /> : <ArrowRight size={15} />}
              </button>
            </form>
            {status && (
              <p
                style={{
                  marginTop: '8px',
                  fontSize: '0.82rem',
                  color: status.ok ? '#86efac' : '#fca5a5',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                {status.ok && <CheckCircle2 size={13} />}
                {status.text}
              </p>
            )}
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} Kova AI. All rights reserved.</span>
          <span>Built with React, Express &amp; secure server-side API architecture.</span>
        </div>
      </div>
    </footer>
  );
}
