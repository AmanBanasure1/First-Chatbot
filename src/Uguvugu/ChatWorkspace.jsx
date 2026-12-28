import { MessageSquare, Database, Brain, PlugZap } from 'lucide-react';
import HistorySidebar from './HistorySidebar';
import ChatPanel from './ChatPanel';
import DatabaseManager from './DatabaseManager';
import MemoryManager from './MemoryManager';
import ApiPanel from './ApiPanel';

export default function ChatWorkspace({
  activeTab,
  onTabChange,
  conversations,
  activeConvId,
  onSelectConversation,
  onCreateConversation,
  onRenameConversation,
  onDeleteConversation,
  onExportConversation,
  sending,
  onSendMessage,
  onSaveMemoryFromMsg,
  knowledge,
  onCreateKnowledge,
  onUpdateKnowledge,
  onDeleteKnowledge,
  onImportKnowledge,
  memories,
  onCreateMemory,
  onToggleMemory,
  onDeleteMemory,
  health,
  onRefreshHealth,
  onCopy,
  onToast,
  apiError,
}) {
  const activeConversation = conversations.find((c) => c.id === activeConvId) || conversations[0] || null;
  const activeMemoriesCount = memories.filter((m) => m.active).length;

  const tabs = [
    { id: 'chat', label: 'Live Chat & History', icon: MessageSquare, count: conversations.length },
    { id: 'database', label: 'Custom Database', icon: Database, count: knowledge.length },
    { id: 'memory', label: 'Memory Bank', icon: Brain, count: activeMemoriesCount },
    { id: 'api', label: 'API Integration', icon: PlugZap, count: null },
  ];

  return (
    <section id="workspace" className="section" style={{ paddingTop: '24px' }}>
      <div className="container">
        <div className="section-header reveal" style={{ marginBottom: '34px' }}>
          <span className="section-eyebrow">Interactive Studio</span>
          <h2 className="section-title">
            Talk, teach, and <em>remember</em> in one place.
          </h2>
          <p className="section-subtitle">
            Every tab below connects live to your backend API. Add a custom fact, switch back to chat, and ask Kova about it instantly.
          </p>
        </div>

        {apiError && (
          <div className="alert alert-error" style={{ marginBottom: '16px' }}>
            {apiError} Make sure the backend server is running with <code>npm run dev</code> or <code>npm start</code>.
          </div>
        )}

        <div className="glass-panel workspace-shell reveal">
          <div className="workspace-tabs" role="tablist" aria-label="Chatbot workspace sections">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={activeTab === id}
                className={`workspace-tab ${activeTab === id ? 'workspace-tab--active' : ''}`}
                onClick={() => onTabChange(id)}
              >
                <Icon size={16} />
                <span>{label}</span>
                {count !== null && <span className="workspace-tab__count">{count}</span>}
              </button>
            ))}
          </div>

          {activeTab === 'chat' && (
            <div className="chat-layout">
              <HistorySidebar
                conversations={conversations}
                activeId={activeConversation?.id}
                onSelect={onSelectConversation}
                onCreate={onCreateConversation}
                onRename={onRenameConversation}
                onDelete={onDeleteConversation}
                onExport={onExportConversation}
              />
              <ChatPanel
                conversation={activeConversation}
                sending={sending}
                activeMemoriesCount={activeMemoriesCount}
                onSend={onSendMessage}
                onSaveMemoryFromMsg={onSaveMemoryFromMsg}
                onCopy={onCopy}
                onExport={onExportConversation}
              />
            </div>
          )}

          {activeTab === 'database' && (
            <DatabaseManager
              entries={knowledge}
              onCreate={onCreateKnowledge}
              onUpdate={onUpdateKnowledge}
              onDelete={onDeleteKnowledge}
              onImport={onImportKnowledge}
              onToast={onToast}
            />
          )}

          {activeTab === 'memory' && (
            <MemoryManager
              memories={memories}
              onCreate={onCreateMemory}
              onToggle={onToggleMemory}
              onDelete={onDeleteMemory}
            />
          )}

          {activeTab === 'api' && (
            <ApiPanel health={health} onRefreshHealth={onRefreshHealth} onCopy={onCopy} />
          )}
        </div>
      </div>
    </section>
  );
}
