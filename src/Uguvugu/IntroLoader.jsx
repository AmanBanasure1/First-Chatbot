import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';

export default function IntroLoader({ onDone }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = setTimeout(() => setLeaving(true), 950);
    const doneTimer = setTimeout(() => {
      if (onDone) onDone();
    }, 1380);

    return () => {
      clearTimeout(leaveTimer);
      clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`intro-overlay ${leaving ? 'intro-overlay--leaving' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading Kova AI"
    >
      <div className="intro-logo">
        <Sparkles size={30} strokeWidth={2.2} />
      </div>
      <div className="intro-title">Kova AI</div>
      <div className="intro-bar" aria-hidden="true">
        <div className="intro-bar__fill" />
      </div>
    </div>
  );
}
