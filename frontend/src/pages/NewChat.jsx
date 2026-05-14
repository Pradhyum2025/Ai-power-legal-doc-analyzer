import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import Icon from '../components/Icon';
import { createChat, getChat, sendMessage, listChats } from '../apis/chats.js';
import { getDocuments } from '../apis/documents.js';

/* ─────────────────────────────────────────────
   Tiny helpers
───────────────────────────────────────────── */
const formatTime = (timestamp) => {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMins = Math.floor((now - date) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString();
};

/* ─────────────────────────────────────────────
   @ Mention parser helpers
───────────────────────────────────────────── */
const getMentionContext = (value, cursorPos) => {
  const textBefore = value.slice(0, cursorPos);
  const match = textBefore.match(/@([^@\s]*)$/);
  if (!match) return null;
  return { query: match[1], start: textBefore.length - match[0].length };
};

/* ─────────────────────────────────────────────
   Mention chip component (inside input)
───────────────────────────────────────────── */
const MentionChip = ({ name, onRemove }) => (
  <span className="chat-mention-chip">
    <Icon name="description" style={{ fontSize: 13 }} />
    <span>{name}</span>
    <button type="button" onClick={onRemove} className="chat-mention-chip-remove" aria-label={`Remove ${name}`}>
      <Icon name="close" style={{ fontSize: 12 }} />
    </button>
  </span>
);

/* ─────────────────────────────────────────────
   Message bubble
───────────────────────────────────────────── */
const MessageBubble = ({ message, documents, onNavigate }) => {
  const getMessageDocuments = (msg) => {
    if (!Array.isArray(msg.uploadedDocuments)) return [];
    return msg.uploadedDocuments.map((ud) => {
      if (ud && typeof ud === 'object') return { id: ud._id || ud.id, name: ud.filename || ud.name || 'Document', totalPages: ud.totalPages };
      const doc = documents.find((d) => (d._id || d.id) === ud);
      return { id: ud, name: doc?.filename || doc?.name || 'Document', totalPages: doc?.totalPages };
    });
  };

  const msgDocs = getMessageDocuments(message);

  if (message.role === 'user') {
    return (
      <div className="chat-msg-row chat-msg-row--user">
        <div className="chat-bubble chat-bubble--user">
          <p className="chat-bubble-text">{message.content}</p>
          {msgDocs.length > 0 && (
            <div className="chat-bubble-docs">
              {msgDocs.map((doc) => (
                <div key={doc.id} className="chat-bubble-doc-chip" title={doc.name}>
                  <Icon name="description" style={{ fontSize: 14 }} />
                  <span>{doc.name}</span>
                  {doc.totalPages && <span className="chat-bubble-doc-pages">{doc.totalPages}p</span>}
                </div>
              ))}
            </div>
          )}
        </div>
        <time className="chat-msg-time chat-msg-time--user">{formatTime(message.timestamp)}</time>
      </div>
    );
  }

  if (message.role === 'assistant') {
    return (
      <div className="chat-msg-row chat-msg-row--assistant">
        <div className="chat-ai-avatar">
          <Icon name="auto_awesome" style={{ fontSize: 15 }} />
        </div>
        <div className="chat-bubble-stack">
          <div className="chat-bubble chat-bubble--assistant">
            <p className="chat-bubble-text">{message.content}</p>
            {message.citations?.length > 0 && (
              <div className="chat-citation-list">
                {message.citations.map((c, i) => (
                  <button key={i} className="chat-citation-chip">
                    <Icon name="menu_book" style={{ fontSize: 13 }} />
                    <span>p.{c.page} · {c.section}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <time className="chat-msg-time">{formatTime(message.timestamp)}</time>
        </div>
      </div>
    );
  }

  return null;
};

/* ─────────────────────────────────────────────
   Typing indicator
───────────────────────────────────────────── */
const TypingIndicator = () => (
  <div className="chat-msg-row chat-msg-row--assistant">
    <div className="chat-ai-avatar">
      <Icon name="auto_awesome" style={{ fontSize: 15 }} />
    </div>
    <div className="chat-bubble chat-bubble--assistant chat-typing-bubble">
      <span className="chat-dot" /><span className="chat-dot" /><span className="chat-dot" />
    </div>
  </div>
);

/* ─────────────────────────────────────────────
   @ Mention dropdown
───────────────────────────────────────────── */
const MentionDropdown = ({ items, query, activeIndex, onSelect, anchorRef }) => {
  const filtered = query
    ? items.filter((d) => (d.filename || d.name || '').toLowerCase().includes(query.toLowerCase()))
    : items;

  if (!filtered.length) return null;

  return (
    <div className="chat-mention-dropdown">
      <div className="chat-mention-dropdown-header">
        <Icon name="folder_open" style={{ fontSize: 14 }} />
        <span>Documents</span>
      </div>
      {filtered.map((doc, idx) => {
        const did = doc._id || doc.id;
        const name = doc.filename || doc.name;
        return (
          <button
            key={did}
            type="button"
            className={`chat-mention-item${idx === activeIndex ? ' chat-mention-item--active' : ''}`}
            onMouseDown={(e) => { e.preventDefault(); onSelect(doc); }}
          >
            <div className="chat-mention-item-icon">
              <Icon name="description" style={{ fontSize: 16 }} />
            </div>
            <div className="chat-mention-item-info">
              <span className="chat-mention-item-name">{name}</span>
              {doc.totalPages && <span className="chat-mention-item-pages">{doc.totalPages} pages</span>}
            </div>
            <Icon name="north_west" style={{ fontSize: 12, opacity: 0.4 }} />
          </button>
        );
      })}
    </div>
  );
};

/* ─────────────────────────────────────────────
   Main Chat Component
───────────────────────────────────────────── */
const Chat = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();
  const { user, logout } = useAuth();

  const [activeMode, setActiveMode] = useState('single');
  const [selectedDocument, setSelectedDocument] = useState(null);
  const [selectedDocumentIds, setSelectedDocumentIds] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [recentChats, setRecentChats] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const attachProcessedRef = useRef(false);

  // @ mention state
  const [mentionCtx, setMentionCtx] = useState(null);
  const [mentionActive, setMentionActive] = useState(false);
  const [mentionIndex, setMentionIndex] = useState(0);
  const [mentionedDocs, setMentionedDocs] = useState([]);

  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const inputWrapRef = useRef(null);

  /* ── Data loading ── */
  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [docsRes, chatsRes] = await Promise.allSettled([getDocuments(), listChats()]);
        if (!mounted) return;
        if (docsRes.status === 'fulfilled') setDocuments(docsRes.value.data.allDocument || []);
        if (chatsRes.status === 'fulfilled') setRecentChats(chatsRes.value.data.allChatSessions || []);
        if (id) {
          try {
            const res = await getChat(id);
            const chat = res.data?.chatSessions || res.data;
            setMessages(chat.messages || []);
          } catch (_) { }
        }

        // If navigation included an attachDocumentId, add that document client-side (no backend send)
        try {
          const attachId = location.state?.attachDocumentId
          if (attachId && !attachProcessedRef.current) {
            const allDocs = docsRes.status === 'fulfilled' ? (docsRes.value.data.allDocument || []) : (documents || [])
            const doc = allDocs.find(d => (d._id || d.id) === attachId)
            if (doc) {
              const did = doc._id || doc.id
              setMentionedDocs(prev => prev.find(p => (p._id || p.id) === did) ? prev : [...prev, doc])
              setSelectedDocumentIds(prev => prev.includes(did) ? prev : [...prev, did])
              attachProcessedRef.current = true
            }
          }
        } catch (e) {
          // ignore
        }
      } catch (_) { }
      finally { if (mounted) setIsLoading(false); }
    };
    fetchData();
    return () => { mounted = false; };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    const autoCreate = async () => {
      if (id || !location.pathname.startsWith('/chat/new')) return;
      try {
        setIsLoading(true);
        const res = await createChat({ title: null });
        const created = res.data?.chatSessions || res.data;
        const chatId = created._id || created.id || created;
        if (!mounted) return;
        setRecentChats((prev) => [created, ...prev]);
        navigate(`/chat/${chatId}`, { replace: true });
      } catch (e) { console.error(e); }
      finally { if (mounted) setIsLoading(false); }
    };
    autoCreate();
    return () => { mounted = false; };
  }, [id, location.pathname, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [inputMessage]);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInputMessage(val);
    const cursor = e.target.selectionStart;
    const ctx = getMentionContext(val, cursor);
    if (ctx) {
      setMentionCtx(ctx);
      setMentionActive(true);
      setMentionIndex(0);
    } else {
      setMentionActive(false);
      setMentionCtx(null);
    }
  };

  const handleKeyDown = (e) => {
    if (mentionActive) {
      const filtered = mentionCtx?.query
        ? documents.filter((d) => (d.filename || d.name || '').toLowerCase().includes(mentionCtx.query.toLowerCase()))
        : documents;

      if (e.key === 'ArrowDown') { e.preventDefault(); setMentionIndex((i) => Math.min(i + 1, filtered.length - 1)); return; }
      if (e.key === 'ArrowUp') { e.preventDefault(); setMentionIndex((i) => Math.max(i - 1, 0)); return; }
      if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); if (filtered[mentionIndex]) insertMention(filtered[mentionIndex]); return; }
      if (e.key === 'Escape') { setMentionActive(false); return; }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const insertMention = (doc) => {
    const did = doc._id || doc.id;
    const name = doc.filename || doc.name;
    const before = inputMessage.slice(0, mentionCtx.start);
    const after = inputMessage.slice(mentionCtx.start + 1 + (mentionCtx.query?.length || 0));
    setInputMessage(before + after);
    setMentionActive(false);
    setMentionCtx(null);
    if (!mentionedDocs.find((d) => (d._id || d.id) === did)) {
      setMentionedDocs((prev) => [...prev, doc]);
    }
    if (!selectedDocumentIds.includes(did)) {
      setSelectedDocumentIds((prev) => [...prev, did]);
    }
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const removeMentionedDoc = (did) => {
    setMentionedDocs((prev) => prev.filter((d) => (d._id || d.id) !== did));
    setSelectedDocumentIds((prev) => prev.filter((x) => x !== did));
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() && mentionedDocs.length === 0) return;
    setIsTyping(true);
    const optimisticMsg = {
      id: `opt-${Date.now()}`,
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString(),
      uploadedDocuments: mentionedDocs,
    };
    setMessages((prev) => [...prev, optimisticMsg]);
    const sentInput = inputMessage;
    setInputMessage('');
    setMentionedDocs([]);
    setSelectedDocumentIds([]);

    try {
      let chatId = id;
      if (!chatId) {
        const createRes = await createChat({ title: null });
        const created = createRes.data?.chatSessions || createRes.data;
        chatId = created._id || created.id || created;
        setRecentChats((prev) => [created, ...prev]);
        navigate(`/chat/${chatId}`);
      }
      const payload = { role: 'user', content: sentInput.trim(), documentIds: selectedDocumentIds, chatSessionId: chatId };
      const res = await sendMessage(payload);
      const updated = res.data?.userChat || res.data;
      setMessages(updated || []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsTyping(false);
    }
  };

  const handleLogout = () => { logout(); navigate('/login'); };



  const hasInput = inputMessage.trim().length > 0 || mentionedDocs.length > 0;

  return (
    <div className="chat-container">
      <style>{`
        /* All styles are now scoped with .chat-container prefix */
        .chat-container {
          --chat-bg: #0d0e11;
          --chat-surface: #14161b;
          --chat-surface-2: #1c1f27;
          --chat-surface-3: #23272f;
          --chat-border: rgba(255,255,255,0.07);
          --chat-border-hover: rgba(255,255,255,0.14);
          --chat-accent: #6c8eff;
          --chat-accent-dim: rgba(108,142,255,0.12);
          --chat-accent-glow: rgba(108,142,255,0.25);
          --chat-text: #e8eaf0;
          --chat-text-2: #8891a8;
          --chat-text-3: #4f5668;
          --chat-user-bubble: #1a2540;
          --chat-user-bubble-border: rgba(108,142,255,0.2);
          --chat-ai-bubble: #1c1f27;
          --chat-success: #4ade80;
          --chat-warning: #fb923c;
          --chat-danger: #f87171;
          --chat-font-body: 'DM Sans', sans-serif;
          --chat-font-display: 'Instrument Serif', serif;
          --chat-radius-sm: 8px;
          --chat-radius-md: 14px;
          --chat-radius-lg: 20px;
          --chat-sidebar-w: 260px;
          --chat-transition: 0.18s ease;
        }

        .chat-container * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        /* ─ Layout ─ */
        .chat-chat-root {
          display: flex;
          flex-direction: column;
          height: 90vh;
          background: var(--chat-bg);
          overflow: hidden;
          font-family: var(--chat-font-body);
          color: var(--chat-text);
        }

        .chat-topbar {
          height: 56px; min-height: 56px;
          display: flex; align-items: center; padding: 0 16px; gap: 12px;
          border-bottom: 1px solid var(--chat-border);
          background: var(--chat-surface);
          z-index: 20;
        }
        .chat-topbar-logo {
          display: flex; align-items: center; gap: 8px;
          font-family: var(--chat-font-display); font-size: 18px; color: var(--chat-text);
          letter-spacing: -0.3px;
        }
        .chat-topbar-logo-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--chat-accent); }
        .chat-topbar-spacer { flex: 1; }
        .chat-topbar-btn {
          display: flex; align-items: center; gap: 6px;
          background: none; border: 1px solid var(--chat-border);
          color: var(--chat-text-2); border-radius: var(--chat-radius-sm);
          padding: 6px 12px; font-size: 13px; font-family: var(--chat-font-body);
          cursor: pointer; transition: var(--chat-transition);
        }
        .chat-topbar-btn:hover { border-color: var(--chat-border-hover); color: var(--chat-text); background: var(--chat-surface-2); }
        .chat-topbar-avatar {
          width: 30px; height: 30px; border-radius: 50%;
          background: var(--chat-accent-dim); border: 1px solid var(--chat-accent-glow);
          display: flex; align-items: center; justify-content: center;
          font-size: 13px; color: var(--chat-accent); font-weight: 600; cursor: pointer;
        }

        .chat-main-area { display: flex; flex: 1; overflow: hidden; }

        /* ─ Sidebar ─ */
        .chat-sidebar {
          width: var(--chat-sidebar-w); min-width: var(--chat-sidebar-w);
          background: var(--chat-surface); border-right: 1px solid var(--chat-border);
          display: flex; flex-direction: column; overflow: hidden;
          transition: width var(--chat-transition), min-width var(--chat-transition);
        }
        .chat-sidebar.collapsed { width: 0; min-width: 0; }
        .chat-sidebar-inner { width: var(--chat-sidebar-w); height: 100%; display: flex; flex-direction: column; overflow: hidden; }
        .chat-sidebar-header {
          padding: 14px 16px 10px;
          display: flex; align-items: center; justify-content: space-between;
          border-bottom: 1px solid var(--chat-border);
        }
        .chat-sidebar-title { font-size: 11px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--chat-text-3); }
        .chat-icon-btn {
          background: none; border: none; color: var(--chat-text-3); cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          border-radius: 6px; padding: 4px; transition: var(--chat-transition);
        }
        .chat-icon-btn:hover { color: var(--chat-text); background: var(--chat-surface-2); }
        .chat-new-chat-btn {
          margin: 10px 12px;
          display: flex; align-items: center; gap: 8px;
          padding: 8px 12px; border-radius: var(--chat-radius-sm);
          background: var(--chat-accent-dim); border: 1px solid var(--chat-accent-glow);
          color: var(--chat-accent); font-size: 13px; font-family: var(--chat-font-body);
          font-weight: 500; cursor: pointer; transition: var(--chat-transition); width: calc(100% - 24px);
        }
        .chat-new-chat-btn:hover { background: rgba(108,142,255,0.18); }
        .chat-sidebar-list { flex: 1; overflow-y: auto; padding: 4px 8px 12px; }
        .chat-sidebar-list::-webkit-scrollbar { width: 4px; }
        .chat-sidebar-list::-webkit-scrollbar-track { background: transparent; }
        .chat-sidebar-list::-webkit-scrollbar-thumb { background: var(--chat-surface-3); border-radius: 4px; }
        .chat-chat-item {
          display: flex; align-items: center; gap: 8px;
          padding: 8px 10px; border-radius: var(--chat-radius-sm);
          cursor: pointer; transition: var(--chat-transition);
          border: 1px solid transparent;
        }
        .chat-chat-item:hover { background: var(--chat-surface-2); border-color: var(--chat-border); }
        .chat-chat-item.active { background: var(--chat-accent-dim); border-color: var(--chat-accent-glow); }
        .chat-chat-item-icon { color: var(--chat-text-3); flex-shrink: 0; }
        .chat-chat-item.active .chat-chat-item-icon { color: var(--chat-accent); }
        .chat-chat-item-name { font-size: 13px; color: var(--chat-text-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .chat-chat-item.active .chat-chat-item-name { color: var(--chat-text); }

        /* ─ Chat area ─ */
        .chat-chat-area { flex: 1; display: flex; flex-direction: column; min-width: 0; position: relative; }

        /* Mode bar */
        .chat-mode-bar {
          display: flex; align-items: center; gap: 6px; padding: 10px 20px;
          border-bottom: 1px solid var(--chat-border); background: var(--chat-surface);
          
        }
        .chat-mode-btn {
          display: flex; align-items: center; gap: 6px;
          padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 500;
          font-family: var(--chat-font-body); cursor: pointer; transition: var(--chat-transition);
          border: 1px solid var(--chat-border); background: transparent; color: var(--chat-text-2);
        }
        .chat-mode-btn:hover { border-color: var(--chat-border-hover); color: var(--chat-text); }
        .chat-mode-btn.active { background: var(--chat-accent-dim); border-color: var(--chat-accent-glow); color: var(--chat-accent); }
        .chat-mode-sep { width: 1px; height: 20px; background: var(--chat-border); margin: 0 4px; }

        /* Messages */
        .chat-messages-scroll {
          flex: 1; overflow-y: auto; padding: 24px 0;
          display: flex; flex-direction: column; gap: 6px;
        }
        .chat-messages-scroll::-webkit-scrollbar { width: 4px; }
        .chat-messages-scroll::-webkit-scrollbar-thumb { background: var(--chat-surface-3); border-radius: 4px; }
        .chat-messages-inner { max-width: 760px; width: 100%; margin: 0 auto; padding: 0 20px; display: flex; flex-direction: column; gap: 16px; }

        .chat-empty-state {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          flex: 1; gap: 12px; padding: 40px 20px; color: var(--chat-text-3); text-align: center;
        }
        .chat-empty-icon {
          width: 52px; height: 52px; border-radius: 16px;
          background: var(--chat-surface-2); border: 1px solid var(--chat-border);
          display: flex; align-items: center; justify-content: center; color: var(--chat-text-3);
          margin-bottom: 4px;
        }
        .chat-empty-title { font-family: var(--chat-font-display); font-size: 22px; color: var(--chat-text-2); font-style: italic; }
        .chat-empty-sub { font-size: 13px; color: var(--chat-text-3); max-width: 320px; line-height: 1.6; }
        .chat-empty-hint {
          display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--chat-text-3);
          background: var(--chat-surface-2); border: 1px solid var(--chat-border);
          padding: 6px 12px; border-radius: 20px; margin-top: 4px;
        }
        .chat-empty-hint kbd {
          background: var(--chat-surface-3); border: 1px solid var(--chat-border);
          border-radius: 4px; padding: 1px 6px; font-size: 11px; font-family: monospace; color: var(--chat-text-2);
        }

        /* Message rows */
        .chat-msg-row { display: flex; gap: 10px; align-items: flex-end; }
        .chat-msg-row--user { flex-direction: row-reverse; }
        .chat-msg-row--assistant { flex-direction: row; }

        .chat-ai-avatar {
          width: 28px; height: 28px; border-radius: 8px; flex-shrink: 0;
          background: linear-gradient(135deg, var(--chat-accent-dim), rgba(108,142,255,0.05));
          border: 1px solid var(--chat-accent-glow);
          display: flex; align-items: center; justify-content: center; color: var(--chat-accent);
          margin-bottom: 20px;
        }

        .chat-bubble-stack { display: flex; flex-direction: column; gap: 4px; max-width: min(75%, 580px); }

        .chat-bubble {
          padding: 12px 16px;
          border-radius: var(--chat-radius-md);
          line-height: 1.6; font-size: 14px;
        }
        .chat-bubble--user {
          background: var(--chat-user-bubble); border: 1px solid var(--chat-user-bubble-border);
          border-radius: var(--chat-radius-md) var(--chat-radius-md) 4px var(--chat-radius-md);
          max-width: min(75%, 580px);
          margin-left: auto;
        }
        .chat-bubble--assistant {
          background: var(--chat-ai-bubble); border: 1px solid var(--chat-border);
          border-radius: var(--chat-radius-md) var(--chat-radius-md) var(--chat-radius-md) 4px;
        }
        .chat-bubble-text { white-space: pre-wrap; color: var(--chat-text); }

        .chat-bubble-docs {
          display: flex; flex-wrap: wrap; gap: 6px;
          margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.06);
          justify-content: flex-end;
        }
        .chat-bubble-doc-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 3px 8px; border-radius: 6px;
          background: rgba(255,255,255,0.04); border: 1px solid var(--chat-border);
          font-size: 12px; color: var(--chat-text-2);
        }
        .chat-bubble-doc-pages { color: var(--chat-text-3); }

        .chat-citation-list {
          display: flex; flex-wrap: wrap; gap: 6px;
          margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--chat-border);
        }
        .chat-citation-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 10px; border-radius: 6px; cursor: pointer;
          background: var(--chat-surface-3); border: 1px solid var(--chat-border);
          color: var(--chat-accent); font-size: 12px; font-family: var(--chat-font-body);
          transition: var(--chat-transition);
        }
        .chat-citation-chip:hover { border-color: var(--chat-accent); background: var(--chat-accent-dim); }

        .chat-msg-time { font-size: 11px; color: var(--chat-text-3); padding: 0 4px; }
        .chat-msg-time--user { text-align: right; }

        /* Typing bubble */
        .chat-typing-bubble { display: flex; align-items: center; gap: 5px; padding: 14px 18px; width: fit-content; }
        .chat-dot {
          width: 6px; height: 6px; border-radius: 50%; background: var(--chat-text-3);
          animation: chat-bounce 1.2s ease-in-out infinite;
        }
        .chat-dot:nth-child(2) { animation-delay: 0.2s; }
        .chat-dot:nth-child(3) { animation-delay: 0.4s; }
        @keyframes chat-bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)} }

        /* ─ Input area ─ */
        .chat-input-area {
          padding: 14px 20px 16px;
          background: var(--chat-bg);
          border-top: 1px solid var(--chat-border);
        }
        .chat-input-area-inner { max-width: 760px; margin: 0 auto; }

        /* Mentioned doc chips above input */
        .chat-mentioned-chips {
          display: flex; flex-wrap: wrap; gap: 6px;
          margin-bottom: 8px;
        }

        .chat-input-box {
          position: relative;
          display: flex; align-items: flex-end; gap: 8px;
          background: var(--chat-surface-2);
          border: 1px solid var(--chat-border);
          border-radius: var(--chat-radius-lg);
          padding: 10px 10px 10px 14px;
          transition: border-color var(--chat-transition), box-shadow var(--chat-transition);
        }
        .chat-input-box:focus-within {
          border-color: rgba(108,142,255,0.35);
          box-shadow: 0 0 0 3px rgba(108,142,255,0.08);
        }

        textarea.chat-chat-input {
          flex: 1; background: transparent; border: none; resize: none;
          color: var(--chat-text); font-size: 14px; font-family: var(--chat-font-body);
          line-height: 1.6; min-height: 40px; max-height: 140px;
          padding: 4px 0; outline: none;
        }
        textarea.chat-chat-input::placeholder { color: var(--chat-text-3); }

        .chat-input-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .chat-send-btn {
          width: 36px; height: 36px; border-radius: 10px;
          background: var(--chat-accent); border: none; cursor: pointer;
          display: flex; align-items: center; justify-content: center; color: #fff;
          transition: var(--chat-transition); flex-shrink: 0;
        }
        .chat-send-btn:hover:not(:disabled) { background: #5a7aff; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(108,142,255,0.3); }
        .chat-send-btn:disabled { background: var(--chat-surface-3); color: var(--chat-text-3); cursor: not-allowed; transform: none; box-shadow: none; }

        .chat-input-footer {
          display: flex; align-items: center; justify-content: center;
          margin-top: 8px; gap: 4px;
          font-size: 11px; color: var(--chat-text-3);
        }

        /* @ Mention chips inside the chip strip */
        .chat-mention-chip {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 8px; border-radius: 6px;
          background: var(--chat-accent-dim); border: 1px solid var(--chat-accent-glow);
          color: var(--chat-accent); font-size: 12px; font-weight: 500;
          max-width: 200px; white-space: nowrap; overflow: hidden;
        }
        .chat-mention-chip span { overflow: hidden; text-overflow: ellipsis; }
        .chat-mention-chip-remove {
          background: none; border: none; cursor: pointer;
          display: flex; align-items: center; color: var(--chat-accent);
          opacity: 0.6; padding: 0; transition: opacity var(--chat-transition); flex-shrink: 0;
        }
        .chat-mention-chip-remove:hover { opacity: 1; }

        /* @ Mention dropdown */
        .chat-mention-dropdown {
          position: absolute; bottom: calc(100% + 6px); left: 0;
          width: 280px;
          background: var(--chat-surface-2); border: 1px solid var(--chat-border-hover);
          border-radius: var(--chat-radius-md); padding: 6px;
          z-index: 100;
          box-shadow: 0 -8px 32px rgba(0,0,0,0.4);
          animation: chat-dropUp 0.12s ease;
        }
        @keyframes chat-dropUp { from{opacity:0;transform:translateY(6px)} to{opacity:1;transform:translateY(0)} }
        .chat-mention-dropdown-header {
          display: flex; align-items: center; gap: 6px;
          font-size: 10px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase;
          color: var(--chat-text-3); padding: 4px 8px 6px;
        }
        .chat-mention-item {
          display: flex; align-items: center; gap: 10px;
          width: 100%; padding: 7px 10px; border-radius: 8px;
          background: transparent; border: none; cursor: pointer;
          text-align: left; transition: background var(--chat-transition);
          font-family: var(--chat-font-body);
        }
        .chat-mention-item:hover, .chat-mention-item--active { background: var(--chat-surface-3); }
        .chat-mention-item-icon {
          width: 28px; height: 28px; border-radius: 7px;
          background: var(--chat-accent-dim); border: 1px solid var(--chat-accent-glow);
          display: flex; align-items: center; justify-content: center;
          color: var(--chat-accent); flex-shrink: 0;
        }
        .chat-mention-item-info { flex: 1; min-width: 0; }
        .chat-mention-item-name { display: block; font-size: 13px; color: var(--chat-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .chat-mention-item-pages { display: block; font-size: 11px; color: var(--chat-text-3); margin-top: 1px; }

        /* Loading */
        .chat-loading-screen {
          display: flex; flex-direction: column; align-items: center; justify-content: center;
          height: 100vh; background: var(--chat-bg); gap: 16px; color: var(--chat-text-2);
        }
        .chat-loading-spinner {
          width: 56px; height: 56px; border-radius: 16px;
          background: var(--chat-surface-2); border: 1px solid var(--chat-border);
          display: flex; align-items: center; justify-content: center;
          color: var(--chat-accent); animation: chat-pulse 1.5s ease-in-out infinite;
        }
        @keyframes chat-pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }

        /* Right panel */
        .chat-right-panel {
          width: 280px; min-width: 280px;
          background: var(--chat-surface); border-left: 1px solid var(--chat-border);
          display: flex; flex-direction: column; overflow-y: auto;
        }
        .chat-right-panel::-webkit-scrollbar { width: 4px; }
        .chat-right-panel::-webkit-scrollbar-thumb { background: var(--chat-surface-3); border-radius: 4px; }
        .chat-rp-header { padding: 16px 16px 12px; border-bottom: 1px solid var(--chat-border); }
        .chat-rp-doc-name {
          font-family: var(--chat-font-display); font-size: 16px; font-style: italic;
          color: var(--chat-text); line-height: 1.3; margin-bottom: 6px;
        }
        .chat-rp-meta { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--chat-text-3); }
        .chat-rp-meta-sep { width: 3px; height: 3px; border-radius: 50%; background: var(--chat-text-3); }
        .chat-rp-body { padding: 16px; display: flex; flex-direction: column; gap: 20px; }
        .chat-rp-section-label {
          font-size: 10px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase;
          color: var(--chat-text-3); margin-bottom: 10px;
        }
        .chat-risk-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
        .chat-risk-card {
          border-radius: 10px; padding: 12px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
        }
        .chat-risk-card--high { background: rgba(248,113,113,0.08); border: 1px solid rgba(248,113,113,0.2); }
        .chat-risk-card--med { background: rgba(251,146,60,0.08); border: 1px solid rgba(251,146,60,0.2); }
        .chat-risk-card-num { font-size: 28px; font-weight: 600; line-height: 1; margin-bottom: 4px; }
        .chat-risk-card--high .chat-risk-card-num { color: var(--chat-danger); }
        .chat-risk-card--med .chat-risk-card-num { color: var(--chat-warning); }
        .chat-risk-card-label { font-size: 11px; font-weight: 500; }
        .chat-risk-card--high .chat-risk-card-label { color: var(--chat-danger); }
        .chat-risk-card--med .chat-risk-card-label { color: var(--chat-warning); }
        .chat-clause-tags { display: flex; flex-wrap: wrap; gap: 6px; }
        .chat-clause-tag {
          padding: 4px 10px; border-radius: 20px;
          background: var(--chat-surface-2); border: 1px solid var(--chat-border);
          font-size: 12px; color: var(--chat-text-2);
        }
        .chat-rp-actions { margin-top: auto; padding: 12px 16px; border-top: 1px solid var(--chat-border); display: flex; flex-direction: column; gap: 8px; }
        .chat-rp-btn {
          display: flex; align-items: center; justify-content: center; gap: 8px;
          padding: 9px 16px; border-radius: var(--chat-radius-sm);
          font-size: 13px; font-family: var(--chat-font-body); font-weight: 500;
          cursor: pointer; transition: var(--chat-transition); width: 100%;
        }
        .chat-rp-btn--primary {
          background: var(--chat-accent-dim); border: 1px solid var(--chat-accent-glow); color: var(--chat-accent);
        }
        .chat-rp-btn--primary:hover { background: rgba(108,142,255,0.18); }
        .chat-rp-btn--ghost {
          background: transparent; border: 1px solid var(--chat-border); color: var(--chat-text-2);
        }
        .chat-rp-btn--ghost:hover { border-color: var(--chat-border-hover); color: var(--chat-text); background: var(--chat-surface-2); }

        .chat-material-symbols-outlined {
          font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
          user-select: none;
        }

        /* Scrollbar base */
        .chat-container * {
          scrollbar-width: thin;
          scrollbar-color: var(--chat-surface-3) transparent;
        }
      `}</style>

      <div className="chat-chat-root">



        <div className="chat-main-area">

          {/* ── Sidebar ── */}
      

          {/* ── Chat column ── */}
          <section className="chat-chat-area">

            {/* Mode bar */}
            <div className="chat-mode-bar">
              {['general', 'single', 'compare'].map((m) => (
                <button
                  key={m}
                  className={`chat-mode-btn${activeMode === m ? ' active' : ''}`}
                  onClick={() => setActiveMode(m)}
                >
                  <Icon name={m === 'general' ? 'public' : m === 'single' ? 'description' : 'compare'} style={{ fontSize: 14 }} />
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div className="chat-messages-scroll">
              {messages.length === 1 ? (
                <div className="chat-empty-state">
                  <div className="chat-empty-icon">
                    <Icon name="auto_awesome" style={{ fontSize: 24, color: 'var(--chat-accent)' }} />
                  </div>
                  <p className="chat-empty-title">Start a conversation</p>
                  <p className="chat-empty-sub">
                    {activeMode === 'general'
                      ? 'Ask any legal question and get instant, structured answers.'
                      : activeMode === 'single'
                        ? 'Type @ to mention a document and ask questions about it.'
                        : 'Select two documents to compare and find key differences.'}
                  </p>
                  <div className="chat-empty-hint">
                    <kbd>@</kbd> to mention a document &nbsp;·&nbsp; <kbd>↵</kbd> to send
                  </div>
                </div>
              ) : (
                <div className="chat-messages-inner">
                  {messages.map((msg, i) => (
                    <MessageBubble
                      key={msg.id || msg._id || `${msg.role}-${i}`}
                      message={msg}
                      documents={documents}
                      onNavigate={navigate}
                    />
                  ))}
                  {isTyping && <TypingIndicator />}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input area */}
            <div className="chat-input-area">
              <div className="chat-input-area-inner">
                {/* Mentioned doc chips */}
                {mentionedDocs.length > 0 && (
                  <div className="chat-mentioned-chips">
                    {mentionedDocs.map((doc) => {
                      const did = doc._id || doc.id;
                      return (
                        <MentionChip
                          key={did}
                          name={doc.filename || doc.name}
                          onRemove={() => removeMentionedDoc(did)}
                        />
                      );
                    })}
                  </div>
                )}

                <div className="chat-input-box" ref={inputWrapRef}>
                  {/* @ Mention dropdown */}
                  {mentionActive && (
                    <MentionDropdown
                      items={documents}
                      query={mentionCtx?.query}
                      activeIndex={mentionIndex}
                      onSelect={insertMention}
                      anchorRef={inputWrapRef}
                    />
                  )}

                  <textarea
                    ref={textareaRef}
                    className="chat-chat-input"
                    value={inputMessage}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder={
                      activeMode === 'general'
                        ? 'Ask a legal question… (type @ to mention a document)'
                        : activeMode === 'single'
                          ? 'Ask about a document… type @ to attach one'
                          : 'Compare documents… type @ to attach them'
                    }
                    rows={1}
                  />

                  <div className="chat-input-actions">
                    <button
                      className="chat-send-btn"
                      onClick={handleSendMessage}
                      disabled={!hasInput || isTyping}
                      title="Send message"
                    >
                      <Icon name="arrow_upward" style={{ fontSize: 18 }} />
                    </button>
                  </div>
                </div>

                <div className="chat-input-footer">
                  <Icon name="info" style={{ fontSize: 12 }} />
                  AI can make mistakes — verify critical legal information.
                </div>
              </div>
            </div>
          </section>

          {/* ── Right panel ── */}
          {activeMode === 'single' && selectedDocument && (
            <aside className="chat-right-panel">
              <div className="chat-rp-header">
                <p className="chat-rp-doc-name">{selectedDocument.name}</p>
                <div className="chat-rp-meta">
                  <span>{selectedDocument.type}</span>
                  <span className="chat-rp-meta-sep" />
                  <span>{selectedDocument.size}</span>
                  <span className="chat-rp-meta-sep" />
                  <span>{selectedDocument.pages} pages</span>
                </div>
              </div>

              <div className="chat-rp-body">
                <div>
                  <p className="chat-rp-section-label">Risk summary</p>
                  <div className="chat-risk-grid">
                    <div className="chat-risk-card chat-risk-card--high">
                      <span className="chat-risk-card-num">{selectedDocument.riskHigh}</span>
                      <span className="chat-risk-card-label">High risk</span>
                    </div>
                    <div className="chat-risk-card chat-risk-card--med">
                      <span className="chat-risk-card-num">{selectedDocument.riskMedium}</span>
                      <span className="chat-risk-card-label">Medium risk</span>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="chat-rp-section-label">Detected clauses</p>
                  <div className="chat-clause-tags">
                    {['Termination', 'Liability', 'Force Majeure', 'Confidentiality', 'Governing Law', 'Indemnification'].map((c) => (
                      <span key={c} className="chat-clause-tag">{c}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="chat-rp-actions">
                <button className="chat-rp-btn chat-rp-btn--primary" onClick={() => navigate(`/document/${selectedDocument.id}`)}>
                  <Icon name="assignment_turned_in" style={{ fontSize: 16 }} />
                  View risk report
                </button>
                <button className="chat-rp-btn chat-rp-btn--ghost">
                  <Icon name="download" style={{ fontSize: 16 }} />
                  Download original
                </button>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;