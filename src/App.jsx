import { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import { useScrollReveal } from './hooks/useScrollReveal';
import { useToast } from './hooks/useToast';
import IntroLoader from './components/IntroLoader';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import ChatWorkspace from './components/ChatWorkspace';
import Features from './components/Features';
import HowItWorks from './components/HowItWorks';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';

export default function App() {
  useScrollReveal();
  const { toasts, addToast, removeToast } = useToast();

  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState('chat');
  const [health, setHealth] = useState(null);
  const [apiError, setApiError] = useState('');

  const [knowledge, setKnowledge] = useState([]);
  const [memories, setMemories] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId] = useState(null);
  const [sending, setSending] = useState(false);

  const loadAll = useCallback(async () => {
    setApiError('');
    try {
      const [h, k, m, c] = await Promise.all([
        api.health(),
        api.listKnowledge(),
        api.listMemories(),
        api.listConversations(),
      ]);
      setHealth(h);
      setKnowledge(k.items || []);
      setMemories(m.items || []);
      setConversations(c.items || []);
      setActiveConvId((prev) => prev || c.items?.[0]?.id || null);
    } catch (err) {
      setApiError(err.message || 'Could not connect to the backend API.');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const refreshHealth = useCallback(async () => {
    const data = await api.health();
    setHealth(data);
    return data;
  }, []);

  const handleCopy = useCallback(
    async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        addToast('Copied to clipboard.', 'success');
      } catch {
        addToast('Could not copy automatically. Please select and copy.', 'error');
      }
    },
    [addToast]
  );

  // ---- Chat & History Actions ----
  const handleSendMessage = async (text) => {
    setSending(true);
    try {
      const res = await api.sendMessage(activeConvId, text);
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === res.conversation.id);
        if (exists) {
          return prev.map((c) => (c.id === res.conversation.id ? res.conversation : c));
        }
        return [res.conversation, ...prev];
      });
      setActiveConvId(res.conversation.id);

      if (res.memorySaved) {
        setMemories((prev) => [res.memorySaved, ...prev]);
        addToast(`Saved to memory: "${res.memorySaved.value}"`, 'success');
      }
      refreshHealth().catch(() => {});
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSending(false);
    }
  };

  const handleCreateConversation = async () => {
    try {
      const res = await api.createConversation('New Conversation');
      setConversations((prev) => [res.item, ...prev]);
      setActiveConvId(res.item.id);
      setActiveTab('chat');
      addToast('Started a new chat thread.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleRenameConversation = async (id, title) => {
    try {
      const res = await api.renameConversation(id, title);
      setConversations((prev) => prev.map((c) => (c.id === id ? res.item : c)));
      addToast('Conversation renamed.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteConversation = async (id) => {
    try {
      await api.deleteConversation(id);
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (activeConvId === id) {
          setActiveConvId(next[0]?.id || null);
        }
        return next;
      });
      addToast('Conversation deleted.', 'info');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleExportConversation = (conv) => {
    const lines = [
      `Kova AI Transcript: ${conv.title}`,
      `Exported: ${new Date().toLocaleString()}`,
      '----------------------------------------',
      '',
    ];
    (conv.messages || []).forEach((m) => {
      lines.push(`${m.role === 'user' ? 'You' : 'Kova AI'}:`);
      lines.push(m.content);
      lines.push('');
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'kova-chat'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    addToast('Transcript exported.', 'success');
  };

  // ---- Database Actions ----
  const handleCreateKnowledge = async (payload) => {
    const res = await api.createKnowledge(payload);
    setKnowledge((prev) => [res.item, ...prev]);
    addToast(`Added "${res.item.title}" to custom database.`, 'success');
    refreshHealth().catch(() => {});
  };

  const handleUpdateKnowledge = async (id, payload) => {
    const res = await api.updateKnowledge(id, payload);
    setKnowledge((prev) => prev.map((item) => (item.id === id ? res.item : item)));
    addToast('Database entry updated.', 'success');
  };

  const handleDeleteKnowledge = async (id) => {
    try {
      await api.deleteKnowledge(id);
      setKnowledge((prev) => prev.filter((item) => item.id !== id));
      addToast('Database entry removed.', 'info');
      refreshHealth().catch(() => {});
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleImportKnowledge = async (entries) => {
    const res = await api.importKnowledge(entries);
    setKnowledge((prev) => [...res.items, ...prev]);
    addToast(`Imported ${res.importedCount} entries into your database.`, 'success');
    refreshHealth().catch(() => {});
  };

  // ---- Memory Actions ----
  const handleCreateMemory = async (payload) => {
    const res = await api.createMemory(payload);
    setMemories((prev) => [res.item, ...prev]);
    addToast('Saved to Memory Bank.', 'success');
    refreshHealth().catch(() => {});
  };

  const handleSaveMemoryFromMsg = async (text) => {
    try {
      await handleCreateMemory({ label: 'From Chat', value: text });
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleToggleMemory = async (id, active) => {
    try {
      const res = await api.updateMemory(id, { active });
      setMemories((prev) => prev.map((m) => (m.id === id ? res.item : m)));
      addToast(active ? 'Memory activated.' : 'Memory paused.', 'info');
      refreshHealth().catch(() => {});
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteMemory = async (id) => {
    try {
      await api.deleteMemory(id);
      setMemories((prev) => prev.filter((m) => m.id !== id));
      addToast('Memory deleted.', 'info');
      refreshHealth().catch(() => {});
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  // ---- Hero Actions ----
  const jumpToWorkspace = (tab) => {
    setActiveTab(tab);
    document.getElementById('workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleHeroPrompt = (prompt) => {
    jumpToWorkspace('chat');
    setTimeout(() => {
      handleSendMessage(prompt);
    }, 280);
  };

  const stats = {
    knowledgeCount: knowledge.length || health?.stats?.knowledgeCount || 0,
    activeMemoryCount: memories.filter((m) => m.active).length || health?.stats?.activeMemoryCount || 0,
  };

  return (
    <>
      {showIntro && <IntroLoader onDone={() => setShowIntro(false)} />}

      <Navbar onJumpToTab={setActiveTab} />

      <main>
        <Hero
          stats={stats}
          providerName={health?.provider?.activeProvider || 'local'}
          onStartChat={() => jumpToWorkspace('chat')}
          onOpenDatabase={() => jumpToWorkspace('database')}
          onQuickPrompt={handleHeroPrompt}
        />

        <ChatWorkspace
          activeTab={activeTab}
          onTabChange={setActiveTab}
          conversations={conversations}
          activeConvId={activeConvId}
          onSelectConversation={setActiveConvId}
          onCreateConversation={handleCreateConversation}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={handleDeleteConversation}
          onExportConversation={handleExportConversation}
          sending={sending}
          onSendMessage={handleSendMessage}
          onSaveMemoryFromMsg={handleSaveMemoryFromMsg}
          knowledge={knowledge}
          onCreateKnowledge={handleCreateKnowledge}
          onUpdateKnowledge={handleUpdateKnowledge}
          onDeleteKnowledge={handleDeleteKnowledge}
          onImportKnowledge={handleImportKnowledge}
          memories={memories}
          onCreateMemory={handleCreateMemory}
          onToggleMemory={handleToggleMemory}
          onDeleteMemory={handleDeleteMemory}
          health={health}
          onRefreshHealth={refreshHealth}
          onCopy={handleCopy}
          onToast={addToast}
          apiError={apiError}
        />

        <Features />
        <HowItWorks />
        <ContactSection onToast={addToast} />
      </main>

      <Footer onToast={addToast} onJumpToTab={setActiveTab} />
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </>
  );
}
