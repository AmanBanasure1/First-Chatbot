const STEPS = [
  {
    num: '01',
    title: 'Add Your Knowledge',
    text: 'Type facts directly into the Database Manager or bulk import JSON, CSV, and TXT files in seconds.',
  },
  {
    num: '02',
    title: 'Set Friendly Memories',
    text: 'Save preferences like preferred tone, answer length, or user name so every chat feels thoughtful.',
  },
  {
    num: '03',
    title: 'Connect Your API (Optional)',
    text: 'Start free in Local RAG mode, or add your Gemini, OpenAI, or custom key safely inside backend .env.',
  },
  {
    num: '04',
    title: 'Chat, Save & Deploy',
    text: 'Users get clear, cited answers while threads persist in History—ready to deploy with Docker or Node.',
  },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="section" style={{ paddingTop: '48px' }}>
      <div className="container">
        <div className="section-header reveal">
          <span className="section-eyebrow">How It Works</span>
          <h2 className="section-title">
            From your notes to <em>friendly</em> answers.
          </h2>
          <p className="section-subtitle">
            Four clear steps take you from an empty folder to a live, deployable custom database assistant.
          </p>
        </div>

        <div className="steps-grid">
          {STEPS.map((step) => (
            <div key={step.num} className="card step-card reveal">
              <div className="step-num">{step.num}</div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
