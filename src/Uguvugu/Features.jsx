import { Database, Brain, History, ShieldCheck, Smile, PlugZap } from 'lucide-react';

const FEATURES = [
  {
    icon: Database,
    title: 'Custom Database Grounding',
    text: 'Add, edit, search, and import JSON, CSV, or text knowledge entries. Kova answers strictly from your database and cites every source it uses.',
  },
  {
    icon: Smile,
    title: 'Simple & Friendly Language',
    text: 'Designed for students, parents, teams, and older adults alike. Replies stay warm, respectful, and free of confusing technical jargon.',
  },
  {
    icon: Brain,
    title: 'Smart Memory Save',
    text: 'Tell Kova "Remember that..." or add preferences manually. Toggle memories on or off anytime so conversations stay personal and respectful.',
  },
  {
    icon: History,
    title: 'Organized Chat History',
    text: 'Every conversation is saved cleanly in your backend store. Search old chats, rename threads, switch seamlessly, or download full transcripts.',
  },
  {
    icon: PlugZap,
    title: 'Flexible API Integration',
    text: 'Runs instantly in Local RAG mode with zero keys required—or connect Gemini, OpenAI, or any custom endpoint whenever you are ready.',
  },
  {
    icon: ShieldCheck,
    title: 'Zero Exposed Secrets',
    text: 'All API keys remain strictly inside backend environment variables (.env). Your browser only calls protected local REST endpoints.',
  },
];

export default function Features() {
  return (
    <section id="features" className="section">
      <div className="container">
        <div className="section-header reveal">
          <span className="section-eyebrow">Built for Real Use</span>
          <h2 className="section-title">
            Everything a <em>trusted</em> chatbot needs.
          </h2>
          <p className="section-subtitle">
            Simple enough for a first-time visitor, structured cleanly enough for production teams
            deploying to customers every day.
          </p>
        </div>

        <div className="features-grid">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card feature-card reveal">
              <div className="feature-icon" aria-hidden="true">
                <Icon size={22} strokeWidth={2.1} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
