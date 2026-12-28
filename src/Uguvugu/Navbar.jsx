import { useEffect, useState } from 'react';
import { Sparkles, Menu, X } from 'lucide-react';

const NAV_ITEMS = [
  { href: '#workspace', label: 'Chatbot Studio' },
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#testimonials', label: 'Reviews' },
  { href: '#contact', label: 'Contact' },
];

export default function Navbar({ onJumpToTab }) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleAction = (tab) => {
    setMenuOpen(false);
    if (onJumpToTab) onJumpToTab(tab);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="container navbar__inner">
          <a href="#top" className="brand" aria-label="Kova AI Home">
            <span className="brand__mark" aria-hidden="true">
              <Sparkles size={18} strokeWidth={2.4} />
            </span>
            <span>Kova AI</span>
          </a>

          <nav className="nav-links" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <a key={item.href} href={item.href} className="nav-link">
                {item.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleAction('database')}>
              Manage DB
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAction('chat')}>
              Try Chatbot
            </button>
          </div>

          <button
            type="button"
            className="nav-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </header>

      <div className={`mobile-menu ${menuOpen ? 'mobile-menu--open' : ''}`} aria-hidden={!menuOpen}>
        {NAV_ITEMS.map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="nav-link"
            style={{ fontSize: '1rem', padding: '6px 0' }}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </a>
        ))}
        <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={() => handleAction('database')}>
            Manage DB
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => handleAction('chat')}>
            Try Chatbot
          </button>
        </div>
      </div>
    </>
  );
}
