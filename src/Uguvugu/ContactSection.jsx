import { useState } from 'react';
import { Send, Loader2, CheckCircle2, Mail, ShieldCheck, Server } from 'lucide-react';
import { api } from '../services/api';

export default function ContactSection({ onToast }) {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSentMessage('');

    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError('Please fill in your name, email address, and message.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.submitContact(form);
      setSentMessage(res.message || 'Thank you! Your message has been received.');
      setForm({ name: '', email: '', message: '' });
      onToast('Message sent successfully!', 'success');
    } catch (err) {
      setError(err.message);
      onToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" className="section" style={{ paddingTop: '40px' }}>
      <div className="container">
        <div className="glass-panel contact-box reveal">
          <div>
            <span className="section-eyebrow">Get In Touch</span>
            <h2 className="section-title" style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)' }}>
              Ready to deploy with <em>your</em> database?
            </h2>
            <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.98rem', lineHeight: 1.65 }}>
              Tell us about your team, knowledge base format, or preferred API provider. All messages are validated and saved directly through our backend API.
            </p>

            <div className="contact-points">
              <div className="contact-point">
                <span className="feature-icon" style={{ width: '36px', height: '36px', marginBottom: 0 }}>
                  <Server size={17} />
                </span>
                <span>Docker &amp; Node.js 18+ deployment ready</span>
              </div>
              <div className="contact-point">
                <span className="feature-icon" style={{ width: '36px', height: '36px', marginBottom: 0 }}>
                  <ShieldCheck size={17} />
                </span>
                <span>Zero API keys exposed in client bundles</span>
              </div>
              <div className="contact-point">
                <span className="feature-icon" style={{ width: '36px', height: '36px', marginBottom: 0 }}>
                  <Mail size={17} />
                </span>
                <span>Direct form validation &amp; persistent storage</span>
              </div>
            </div>
          </div>

          <form className="panel-card form-stack" onSubmit={handleSubmit} noValidate>
            {error && <div className="alert alert-error">{error}</div>}
            {sentMessage && (
              <div className="alert alert-success">
                <CheckCircle2 size={16} />
                <span>{sentMessage}</span>
              </div>
            )}

            <div>
              <label htmlFor="contact-name" className="field-label">Full Name</label>
              <input
                id="contact-name"
                type="text"
                className="input"
                placeholder="Your name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="field-label">Email Address</label>
              <input
                id="contact-email"
                type="email"
                className="input"
                placeholder="you@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="field-label">How can we help?</label>
              <textarea
                id="contact-message"
                className="textarea"
                placeholder="Share a quick note about your custom database or API setup..."
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              <span>{submitting ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
