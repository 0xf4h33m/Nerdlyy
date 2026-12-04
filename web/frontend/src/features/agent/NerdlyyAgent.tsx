'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUp, Bookmark, Check, ChevronRight, Compass, Copy, History, LoaderCircle, LogOut, Minimize2, Moon, Pencil, Plus, RotateCcw, Search, Sun, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { ChatMessage, ChatMessageBubble, ChatSendButton } from '@astryxdesign/core/Chat';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import styles from './NerdlyyAgent.module.css';

type AgentAction =
  | { type: 'navigate'; path: string; label: string; reason: string }
  | { type: 'create_learning_path'; title: string; goal: string; category: string; reason: string }
  | { type: 'get_learning_progress'; reason: string }
  | { type: 'sign_out'; reason: string }
  | { type: 'toggle_theme'; theme: 'dark' | 'light'; reason: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; actions?: AgentAction[]; reaction?: 'up' | 'down'; bookmarked?: boolean };
type AgentConversation = { id: string; title: string; sessionId: string; messages: Message[]; updatedAt: number };
type AgentResponse = { ok?: boolean; reply?: string; sessionId?: string; actions?: AgentAction[]; error?: string };

function sanitizeStoredConversation(value: unknown): AgentConversation | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.id !== 'string' || row.id.length > 80 || typeof row.title !== 'string' || !Array.isArray(row.messages)) return null;
  const messages: Message[] = row.messages.slice(-40).flatMap((item): Message[] => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const message = item as Record<string, unknown>;
    if (typeof message.id !== 'string' || (message.role !== 'user' && message.role !== 'assistant') || typeof message.content !== 'string') return [];
    return [{
      id: message.id.slice(0, 80), role: message.role, content: message.content.slice(0, 5_000),
      ...(message.reaction === 'up' || message.reaction === 'down' ? { reaction: message.reaction } : {}),
      ...(message.bookmarked === true ? { bookmarked: true } : {}),
    }];
  });
  return {
    id: row.id,
    title: row.title.slice(0, 60) || 'New conversation',
    sessionId: typeof row.sessionId === 'string' && row.sessionId.length <= 128 ? row.sessionId : '',
    messages,
    updatedAt: typeof row.updatedAt === 'number' && Number.isFinite(row.updatedAt) ? row.updatedAt : 0,
  };
}

function getAgentDisabledReason(pathname: string | null): string | null {
  if (!pathname) return null;
  if (pathname === '/arena' || pathname.startsWith('/arena/') || pathname.startsWith('/computer/arena/')) {
    return 'Disabled during live Arena matches to keep competition fair and focused.';
  }
  if (pathname.includes('/labs') || pathname === '/labs' || pathname.includes('/practice')) {
    return 'Disabled while you work through a lab or practice task so your attempt stays independent.';
  }
  if (pathname === '/challenges' || pathname.startsWith('/challenges/') || pathname === '/test-yourself' || pathname.startsWith('/test-yourself/')) {
    return 'Disabled while a challenge or assessment is in progress to protect independent work.';
  }
  return null;
}

function AgentMark({ size = 28 }: { size?: number }) {
  return (
    <svg className={styles.agentMark} width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M24 5.5v5.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24" cy="5.5" r="3" fill="#FF6B50" />
      <rect x="7.5" y="12" width="33" height="27" rx="9" fill="currentColor" opacity=".12" />
      <rect x="8.5" y="11.5" width="31" height="27" rx="8.5" stroke="currentColor" strokeWidth="2.6" />
      <path d="M5 21v8M43 21v8" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
      <rect x="14" y="18" width="20" height="10" rx="5" fill="#8DB5F4" />
      <circle cx="19" cy="23" r="1.5" fill="#17304E" />
      <circle cx="29" cy="23" r="1.5" fill="#17304E" />
      <path d="M19 33h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const CONVERSATIONS_KEY = 'nerdlyy-agent-conversations-v1';
const MAX_CONVERSATIONS = 20;
const suggestions = [
  'Explain a difficult topic step by step',
  'Help me choose what to learn next',
  'Show me my learning progress',
  'Take me to the Python IDE',
];

function partialAgentReply(raw: string): string | null {
  const marker = /"reply"\s*:\s*"/.exec(raw);
  if (!marker) return null;
  const start = marker.index + marker[0].length;
  let value = '';
  for (let index = start; index < raw.length; index += 1) {
    const char = raw[index];
    if (char === '"') break;
    if (char !== '\\') { value += char; continue; }
    index += 1;
    const escaped = raw[index];
    if (escaped === undefined) break;
    if (escaped === 'n') value += '\n';
    else if (escaped === 'r') value += '\r';
    else if (escaped === 't') value += '\t';
    else if (escaped === 'b') value += '\b';
    else if (escaped === 'f') value += '\f';
    else if (escaped === 'u') {
      const digits = raw.slice(index + 1, index + 5);
      if (!/^[0-9a-f]{4}$/i.test(digits)) break;
      value += String.fromCharCode(Number.parseInt(digits, 16)); index += 4;
    } else value += escaped;
  }
  return value;
}

async function readAgentEventStream(response: Response, onReply: (reply: string) => void): Promise<AgentResponse> {
  if (!response.body) throw new Error('The Agent stream was unavailable. Please retry.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let modelOutput = '';
  let completed: AgentResponse | null = null;
  const consumeFrame = (frame: string) => {
    let event = 'message';
    let data = '';
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) return;
    let payload: Record<string, unknown>;
    try { payload = JSON.parse(data) as Record<string, unknown>; } catch { return; }
    if (event === 'reset') { modelOutput = ''; onReply(''); }
    else if (event === 'delta' && typeof payload.text === 'string') {
      modelOutput += payload.text;
      const partial = partialAgentReply(modelOutput);
      if (partial !== null) onReply(partial);
    } else if (event === 'done' && payload.body && typeof payload.body === 'object') {
      completed = payload.body as AgentResponse;
    }
  };
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });
    let boundary = pending.indexOf('\n\n');
    while (boundary >= 0) {
      consumeFrame(pending.slice(0, boundary));
      pending = pending.slice(boundary + 2);
      boundary = pending.indexOf('\n\n');
    }
  }
  pending += decoder.decode();
  if (pending.trim()) consumeFrame(pending);
  if (!completed) throw new Error('The Agent stream ended before the answer was complete. Please retry.');
  return completed;
}

function applyNerdlyyTheme(theme: 'dark' | 'light') {
  const root = document.documentElement;
  root.dataset.themeTransition = 'true';
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  try { window.localStorage.setItem('nerdlyy-theme', theme); } catch { /* Theme remains active for this page view. */ }
  window.dispatchEvent(new Event('nerdlyy:theme-change'));
  window.setTimeout(() => { delete root.dataset.themeTransition; }, 520);
}

export function NerdlyyAgent() {
  const pathname = usePathname();
  const router = useRouter();
  const disabledReason = getAgentDisabledReason(pathname);
  const [open, setOpen] = useState(false);
  const [openPath, setOpenPath] = useState<string | null>(null);
  const isOpen = open && openPath === pathname;
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<AgentConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [editingMessageId, setEditingMessageId] = useState('');
  const [editingDraft, setEditingDraft] = useState('');
  const [copiedMessageId, setCopiedMessageId] = useState('');
  const [storageReady, setStorageReady] = useState(false);
  const [conversationStorageKey, setConversationStorageKey] = useState('');
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeConversationIdRef = useRef('');
  const [notice, setNotice] = useState('');
  const [creatingPath, setCreatingPath] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    void (async () => {
      let owner = 'guest';
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        if (data.session?.user.id) owner = data.session.user.id;
      } catch { /* Keep guest conversations isolated from signed-in profiles. */ }
      const key = CONVERSATIONS_KEY + ':' + owner;
      try {
        const raw = window.localStorage.getItem(key);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        const restored = Array.isArray(parsed) ? parsed.map(sanitizeStoredConversation).filter((item): item is AgentConversation => item !== null).slice(0, MAX_CONVERSATIONS) : [];
        const selected = restored[0] ?? { id: crypto.randomUUID(), title: 'New conversation', sessionId: '', messages: [], updatedAt: Date.now() };
        if (!active) return;
        setConversationStorageKey(key);
        setConversations(restored.length ? restored : [selected]);
        activeConversationIdRef.current = selected.id;
        setActiveConversationId(selected.id);
        setMessages(selected.messages.slice(-40));
        setSessionId(selected.sessionId || '');
      } catch {
        if (!active) return;
        const fresh = { id: crypto.randomUUID(), title: 'New conversation', sessionId: '', messages: [], updatedAt: Date.now() };
        setConversationStorageKey(key); setConversations([fresh]); activeConversationIdRef.current = fresh.id; setActiveConversationId(fresh.id);
      } finally { if (active) setStorageReady(true); }
    })();
    return () => { active = false; };
  }, []);

  function commitMessages(nextMessages: Message[], nextSessionId = sessionId) {
    if (activeConversationIdRef.current === activeConversationId) setMessages(nextMessages);
    if (!activeConversationId) return;
    setConversations((current) => {
      const existing = current.find((item) => item.id === activeConversationId);
      if (!existing) return current;
      const firstPrompt = nextMessages.find((item) => item.role === 'user')?.content || '';
      const updated: AgentConversation = {
        id: activeConversationId,
        title: existing?.title === 'New conversation' && firstPrompt ? firstPrompt.slice(0, 44) + (firstPrompt.length > 44 ? '…' : '') : existing?.title || 'New conversation',
        sessionId: nextSessionId, messages: nextMessages.slice(-40).map((message) => ({ id: message.id, role: message.role, content: message.content, ...(message.reaction ? { reaction: message.reaction } : {}), ...(message.bookmarked ? { bookmarked: true } : {}) })), updatedAt: Date.now(),
      };
      return [updated, ...current.filter((item) => item.id !== activeConversationId)].slice(0, MAX_CONVERSATIONS);
    });
  }

  function commitSessionId(nextSessionId: string) {
    if (activeConversationIdRef.current === activeConversationId) setSessionId(nextSessionId);
    if (!activeConversationId) return;
    setConversations((current) => current.map((item) => item.id === activeConversationId ? { ...item, sessionId: nextSessionId, updatedAt: Date.now() } : item));
  }

  useEffect(() => {
    if (!storageReady || !conversationStorageKey) return;
    try { window.localStorage.setItem(conversationStorageKey, JSON.stringify(conversations.slice(0, MAX_CONVERSATIONS))); }
    catch { /* Keep the chat functional if browser storage is unavailable. */ }
  }, [conversations, storageReady, conversationStorageKey]);


  useEffect(() => {
    // Do not make private AI API requests while the site is merely rendering.
    // Googlebot and other crawlers should be able to render public pages without
    // triggering a robots-blocked, authenticated/limited Agent status request.
    // Check availability only after a visitor explicitly opens the Agent.
    if (!isOpen || disabledReason) return;
    let active = true;
    void fetch('/api/ai-teacher', { cache: 'no-store' })
      .then((response) => response.json() as Promise<{ ok?: boolean }>)
      .then((body) => { if (active) setReady(body.ok === true); })
      .catch(() => { if (active) setReady(false); });
    return () => { active = false; };
  }, [isOpen, disabledReason]);

  useEffect(() => {
    if (!isOpen || disabledReason) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, busy, disabledReason]);

  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, isOpen, busy]);

  async function send(event?: FormEvent<HTMLFormElement>, suggested?: string, historyOverride?: Message[]) {
    event?.preventDefault();
    const content = (suggested ?? draft).trim();
    if (!content || busy || ready !== true || !storageReady || !activeConversationId) return;
    setDraft('');
    setNotice('');
    setBusy(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', content };
    const baseMessages = historyOverride ?? messages;
    if (historyOverride) commitSessionId('');
    const nextMessages = [...baseMessages, userMessage].slice(-12);
    commitMessages([...baseMessages, userMessage]);
    let partialReply = '';
    try {
      let userToken = '';
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        userToken = data.session?.access_token ?? '';
      } catch { /* guests can use the server's guest quota */ }
      const response = await fetch('/api/agent', {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          mode: 'agent',
          messages: nextMessages.map(({ role, content: message }) => ({ role, content: message })),
          sessionId: historyOverride ? '' : sessionId,
          userToken,
          context: { pathname, pageTitle: document.title, pageDescription: document.querySelector('main')?.getAttribute('data-site-surface') ?? 'general' },
        }),
      });
      const streamedMessageId = crypto.randomUUID();
      const body = await readAgentEventStream(response, (partial) => {
        partialReply = partial;
        if (activeConversationIdRef.current === activeConversationId) setMessages([...baseMessages, userMessage, { id: streamedMessageId, role: 'assistant', content: partial }]);
      });
      if (body.ok !== true) throw new Error(body.error || 'nerdlyy.tech Agent could not complete that request.');
      if (body.sessionId) commitSessionId(body.sessionId);
      const reply = body.reply?.trim() || 'I have a plan ready for you.';
      const actions = Array.isArray(body.actions) ? body.actions : [];
      commitMessages([...baseMessages, userMessage, { id: streamedMessageId, role: 'assistant', content: reply, actions }], body.sessionId || sessionId);
      if (activeConversationIdRef.current !== activeConversationId) return;
      // Safe, read-only tools run automatically. Only account-changing actions
      // such as creating a learning path stay behind an explicit confirmation.
      const action = actions[0];
      if (action?.type === 'navigate') router.push(action.path);
      else if (action?.type === 'get_learning_progress') void loadLearningProgress();
      else if (action?.type === 'toggle_theme') applyTheme(action.theme);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (partialReply) commitMessages([...baseMessages, userMessage, { id: crypto.randomUUID(), role: 'assistant', content: partialReply }]);
      } else setNotice(error instanceof Error ? error.message : 'nerdlyy.tech Agent could not connect. Please try again.');
    } finally { abortControllerRef.current = null; setBusy(false); }
  }

  function runNavigation(action: Extract<AgentAction, { type: 'navigate' }>) {
    setOpen(false);
    router.push(action.path);
  }

  function applyTheme(theme: 'dark' | 'light') {
    applyNerdlyyTheme(theme);
    commitMessages([...messages, { id: crypto.randomUUID(), role: 'assistant', content: `Switched nerdlyy.tech to ${theme} mode.` }]);
  }

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setNotice('');
    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      commitMessages([...messages, { id: crypto.randomUUID(), role: 'assistant', content: 'You have been signed out of nerdlyy.tech.' }]);
      setOpen(false);
      router.replace('/');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'nerdlyy.tech Agent could not sign you out. Please use the account menu.');
    } finally { setSigningOut(false); }
  }

  async function loadLearningProgress() {
    setNotice('');
    try {
      const response = await fetch('/api/learning/progress', { cache: 'no-store' });
      const body = await response.json() as { progress?: Array<{ feature: string; item_id: string; status: string; best_score: number | null }>; error?: string };
      if (!response.ok) throw new Error(body.error || 'Sign in to view your learning progress.');
      const rows = body.progress ?? [];
      const completed = rows.filter((item) => item.status === 'completed').length;
      const started = rows.filter((item) => item.status === 'started').length;
      const details = rows.slice(0, 5).map((item) => (item.status === 'completed' ? '✓ ' : '• ') + item.item_id.replaceAll('-', ' '));
      const summary = rows.length
        ? 'Your synced learning progress: ' + completed + ' completed, ' + started + ' in progress, across ' + rows.length + ' recorded activities.' + (details.length ? '\nRecent activity: ' + details.join(' · ') : '')
        : 'You do not have any synced learning activity yet. Start a lesson or practice challenge and I can check again.';
      commitMessages([...messages, { id: crypto.randomUUID(), role: 'assistant', content: summary }]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Your learning progress could not be loaded.');
    }
  }

  async function createLearningPath(action: Extract<AgentAction, { type: 'create_learning_path' }>) {
    setCreatingPath(action.title);
    setNotice('');
    try {
      const response = await fetch('/api/paths', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: action.title, goal: action.goal, category: action.category, currentLevel: 'unknown', targetLevel: 'proficient', weeklyMinutes: 300, pace: 'steady' }),
      });
      const body = await response.json() as { path?: { id: string }; error?: string };
      if (!response.ok || !body.path) throw new Error(body.error || 'The learning path could not be created.');
      commitMessages([...messages, { id: crypto.randomUUID(), role: 'assistant', content: 'Your learning path "' + action.title + '" has been created. Opening it now.' }]);
      setOpen(false);
      router.push('/paths');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The learning path could not be created.');
    } finally { setCreatingPath(''); }
  }

  function stopGeneration() { abortControllerRef.current?.abort(); }

  function newConversation() {
    if (!storageReady) return;
    if (busy) stopGeneration();
    const fresh: AgentConversation = { id: crypto.randomUUID(), title: 'New conversation', sessionId: '', messages: [], updatedAt: 0 };
    setConversations((current) => [fresh, ...current].slice(0, MAX_CONVERSATIONS));
    activeConversationIdRef.current = fresh.id;
    setActiveConversationId(fresh.id); setMessages([]); setSessionId(''); setDraft(''); setNotice(''); setHistoryOpen(false);
  }

  function openConversation(conversation: AgentConversation) {
    if (busy) stopGeneration();
    activeConversationIdRef.current = conversation.id;
    setActiveConversationId(conversation.id); setMessages(conversation.messages); setSessionId(conversation.sessionId || ''); setDraft(''); setNotice(''); setHistoryOpen(false); setEditingMessageId('');
  }

  function deleteConversation(id: string) {
    if (busy && activeConversationId === id) stopGeneration();
    const remaining = conversations.filter((item) => item.id !== id);
    if (!remaining.length) {
      const fresh: AgentConversation = { id: crypto.randomUUID(), title: 'New conversation', sessionId: '', messages: [], updatedAt: 0 };
      setConversations([fresh]); activeConversationIdRef.current = fresh.id; setActiveConversationId(fresh.id); setMessages([]); setSessionId(''); setHistoryOpen(false); return;
    }
    setConversations(remaining);
    if (activeConversationId === id) openConversation(remaining[0]);
  }

  function renameConversation(conversation: AgentConversation) {
    const title = window.prompt('Rename conversation', conversation.title)?.trim();
    if (!title) return;
    setConversations((current) => current.map((item) => item.id === conversation.id ? { ...item, title: title.slice(0, 60), updatedAt: Date.now() } : item));
  }

  function updateMessage(id: string, patch: Partial<Message>) {
    commitMessages(messages.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  async function copyMessage(message: Message) {
    try { await navigator.clipboard.writeText(message.content); setCopiedMessageId(message.id); window.setTimeout(() => setCopiedMessageId(''), 1500); }
    catch { setNotice('Clipboard access is unavailable in this browser.'); }
  }

  function regenerateFrom(index: number) {
    const previousUser = [...messages.slice(0, index + 1)].reverse().findIndex((item) => item.role === 'user');
    if (previousUser < 0) return;
    const userIndex = index - previousUser;
    const userMessage = messages[userIndex];
    if (!userMessage) return;
    void send(undefined, userMessage.content, messages.slice(0, userIndex));
  }

  function saveEditedMessage(index: number) {
    const content = editingDraft.trim();
    if (!content) return;
    const history = messages.slice(0, index);
    setEditingMessageId(''); setEditingDraft('');
    void send(undefined, content, history);
  }

  if (disabledReason) {
    return (
      <div className={styles.disabledLauncher} role="status" aria-label={`nerdlyy.tech Agent disabled: ${disabledReason}`} title={disabledReason}>
        <span className={styles.disabledIcon}><AgentMark size={25} /></span>
        <span className={styles.disabledCopy}><strong>nerdlyy.tech Agent · Disabled</strong><small>{disabledReason}</small></span>
      </div>
    );
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => { if (isOpen) setOpen(false); else { setOpenPath(pathname); setOpen(true); } }} aria-label={isOpen ? 'Close nerdlyy.tech Agent' : 'Open nerdlyy.tech Agent'} title={isOpen ? 'Close chat' : 'Ask nerdlyy.tech'} aria-expanded={isOpen} aria-controls="nerdlyy-agent-panel">
        {isOpen ? <X size={19} /> : <span className={styles.launcherIcon}><AgentMark size={30} /></span>}
        {!isOpen && <span className={styles.launcherCopy}><strong>Ask nerdlyy.tech</strong><small>Your learning companion</small></span>}
        {!isOpen && <span className={styles.launcherStatus} aria-hidden="true" />}
      </button>

      {isOpen && (
        <Card className={styles.panel} variant="transparent" padding={0} id="nerdlyy-agent-panel" role="dialog" aria-modal="false" aria-label="nerdlyy.tech Agent">
          <header className={styles.header}>
            <span className={styles.avatar}><AgentMark size={34} /></span>
            <div className={styles.headerCopy}><strong>nerdlyy.tech Agent</strong><span>Your learning companion</span></div>
            <div className={styles.headerStatus}>
              <Badge label={ready ? 'Ready' : ready === false ? 'Unavailable' : 'Connecting'} variant={ready ? 'success' : ready === false ? 'error' : 'neutral'} />
            </div>
            <button type="button" className={styles.iconButton} onClick={() => setHistoryOpen((value) => !value)} title="Conversation history" aria-label="Conversation history" aria-expanded={historyOpen} disabled={!storageReady}><History size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={newConversation} title="New conversation" aria-label="New conversation" disabled={!storageReady}><Plus size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={() => setOpen(false)} title="Minimize" aria-label="Minimize chat"><Minimize2 size={17} /></button>
          </header>

          <div className={styles.agentNote}><Compass size={15} /><span>Adaptive help that adjusts to your question. You stay in control of every action.</span></div>

          {historyOpen && <section className={styles.historyPanel} aria-label="Conversation history">
            <div className={styles.historyHeading}><strong>Your conversations</strong><button type="button" className={styles.iconButton} onClick={() => setHistoryOpen(false)} aria-label="Close history"><X size={16}/></button></div>
            <label className={styles.historySearch}><Search size={15}/><input value={historySearch} onChange={(event) => setHistorySearch(event.target.value)} placeholder="Search conversations…" aria-label="Search conversations"/></label>
            <div className={styles.historyList}>{conversations.filter((item) => item.title.toLowerCase().includes(historySearch.toLowerCase())).map((item) => <div className={item.id === activeConversationId ? styles.historyItemActive : styles.historyItem} key={item.id}>
              <button type="button" className={styles.historyOpen} onClick={() => openConversation(item)}><strong>{item.title}</strong><small>{item.messages.length} messages · {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : 'Just created'}</small></button>
              <button type="button" className={styles.historyAction} onClick={() => renameConversation(item)} aria-label={`Rename ${item.title}`} title="Rename"><Pencil size={14}/></button>
              <button type="button" className={styles.historyAction} onClick={() => deleteConversation(item.id)} aria-label={`Delete ${item.title}`} title="Delete"><Trash2 size={14}/></button>
            </div>)}{!conversations.length && <p className={styles.historyEmpty}>Your saved conversations will appear here.</p>}</div>
          </section>}

          <div className={styles.messages} ref={listRef} aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className={styles.welcome}>
                <span className={styles.welcomeIcon}><AgentMark size={48} /></span>
                <p className={styles.eyebrow}>YOUR ADAPTIVE LEARNING COMPANION</p>
                <h2>What should I help you do?</h2>
                <p>Ask questions, understand difficult topics step by step, and find the right tools across nerdlyy.tech.</p>
                <div className={styles.suggestions}>{suggestions.map((item) => <button key={item} type="button" onClick={() => void send(undefined, item)} disabled={busy || ready !== true || !storageReady}>{item}<ChevronRight size={15} /></button>)}</div>
              </div>
            )}
            {messages.map((message, messageIndex) => (
              <article key={message.id} className={message.role === 'user' ? styles.userMessage : styles.assistantMessage}>
                {editingMessageId === message.id ? <div className={styles.editMessage}><textarea value={editingDraft} onChange={(event) => setEditingDraft(event.target.value)} aria-label="Edit message"/><div><button type="button" onClick={() => saveEditedMessage(messageIndex)}>Save & resend</button><button type="button" onClick={() => setEditingMessageId('')}>Cancel</button></div></div> : <ChatMessage sender={message.role} density="compact" className={styles.astryxMessage}><ChatMessageBubble>{message.content}</ChatMessageBubble></ChatMessage>}
                {message.role === 'assistant' && <div className={styles.messageTools}>
                  <button type="button" onClick={() => void copyMessage(message)} aria-label="Copy answer" title="Copy answer"><Copy size={14}/>{copiedMessageId === message.id ? 'Copied' : ''}</button>
                  <button type="button" className={message.reaction === 'up' ? styles.toolSelected : ''} onClick={() => updateMessage(message.id, { reaction: message.reaction === 'up' ? undefined : 'up' })} aria-label="Helpful answer" title="Helpful"><ThumbsUp size={14}/></button>
                  <button type="button" className={message.reaction === 'down' ? styles.toolSelected : ''} onClick={() => updateMessage(message.id, { reaction: message.reaction === 'down' ? undefined : 'down' })} aria-label="Not helpful" title="Not helpful"><ThumbsDown size={14}/></button>
                  <button type="button" className={message.bookmarked ? styles.toolSelected : ''} onClick={() => updateMessage(message.id, { bookmarked: !message.bookmarked })} aria-label={message.bookmarked ? 'Remove bookmark' : 'Bookmark answer'} title="Save answer"><Bookmark size={14}/></button>
                  {messageIndex === messages.length - 1 && <button type="button" onClick={() => regenerateFrom(messageIndex)} aria-label="Regenerate answer" title="Regenerate"><RotateCcw size={14}/></button>}
                </div>}
                {message.role === 'user' && !editingMessageId && <div className={styles.messageTools}><button type="button" onClick={() => { setEditingMessageId(message.id); setEditingDraft(message.content); }} aria-label="Edit and resend message" title="Edit and resend"><Pencil size={14}/>Edit</button></div>}
                {message.actions?.map((action, index) => action.type === 'navigate' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => runNavigation(action)}>
                    <span className={styles.actionIcon}><Compass size={17} /></span><span><strong>{action.label}</strong><small>{action.reason || action.path}</small></span><ChevronRight size={17} />
                  </button>
                ) : action.type === 'get_learning_progress' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => void loadLearningProgress()}>
                    <span className={styles.actionIcon}><Check size={17} /></span><span><strong>Show my learning progress</strong><small>{action.reason || 'Read your own synced learning activity'}</small></span><ChevronRight size={17} />
                  </button>
                ) : action.type === 'sign_out' ? (
                  <div className={styles.actionCard} key={message.id + '-' + index}>
                    <span className={styles.actionIcon}><LogOut size={17} /></span><span><strong>Sign out of nerdlyy.tech?</strong><small>{action.reason || 'This will end your current account session on this device.'}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={signingOut} onClick={() => void confirmSignOut()}>{signingOut ? <LoaderCircle size={15} className={styles.spin} /> : 'Sign out'}</button>
                  </div>
                ) : action.type === 'toggle_theme' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => applyTheme(action.theme)}>
                    <span className={styles.actionIcon}>{action.theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}</span><span><strong>Switch to {action.theme} mode</strong><small>{action.reason || 'Apply your preferred nerdlyy.tech appearance'}</small></span><ChevronRight size={17} />
                  </button>
                ) : (
                  <div className={styles.actionCard} key={message.id + '-' + index}>
                    <span className={styles.actionIcon}><Check size={17} /></span><span><strong>Create "{action.title}"?</strong><small>{action.reason || action.goal}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={Boolean(creatingPath)} onClick={() => void createLearningPath(action)}>{creatingPath === action.title ? <LoaderCircle size={15} className={styles.spin} /> : 'Create'}</button>
                  </div>
                ))}
              </article>
            ))}
            {busy && <div className={styles.thinking}><span /><span /><span /> nerdlyy.tech Agent is thinking…</div>}
            <div />
          </div>

          {notice && <p className={styles.notice} role="alert">{notice}</p>}
          <form className={styles.composer} onSubmit={(event) => void send(event)}>
            <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} rows={1} maxLength={5000} placeholder="Ask nerdlyy.tech anything…" aria-label="Message nerdlyy.tech Agent" disabled={busy || ready !== true || !storageReady} />
            <ChatSendButton className={styles.sendButton} isStopShown={busy} isDisabled={!busy && (!storageReady || !draft.trim() || ready !== true)} onSend={() => void send()} onStop={stopGeneration} sendIcon={<ArrowUp size={18} />} stopIcon={<X size={17} />} />
          </form>
          <footer className={styles.footer}>Chats save on this device · nerdlyy.tech Agent can make mistakes. Review proposed actions before confirming.</footer>
        </Card>
      )}
    </>
  );
}
