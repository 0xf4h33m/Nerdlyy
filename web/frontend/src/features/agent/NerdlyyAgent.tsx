'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUp, Bot, Check, ChevronRight, Compass, LoaderCircle, LogOut, Minimize2, Moon, Plus, Sparkles, Sun, X } from 'lucide-react';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import styles from './NerdlyyAgent.module.css';

type AgentAction =
  | { type: 'navigate'; path: string; label: string; reason: string }
  | { type: 'create_learning_path'; title: string; goal: string; category: string; reason: string }
  | { type: 'get_learning_progress'; reason: string }
  | { type: 'sign_out'; reason: string }
  | { type: 'toggle_theme'; theme: 'dark' | 'light'; reason: string };
type Message = { id: string; role: 'user' | 'assistant'; content: string; actions?: AgentAction[] };
type AgentResponse = { ok?: boolean; reply?: string; sessionId?: string; actions?: AgentAction[]; error?: string };

const suggestions = [
  'Take me to the Python IDE',
  'Find a physics lab for me',
  'Help me plan a learning path',
  'Show me my learning progress',
  'Create a Nerdlyy account',
  'Switch to dark mode',
];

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
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState<boolean | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [notice, setNotice] = useState('');
  const [creatingPath, setCreatingPath] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    void fetch('/api/ai-teacher', { cache: 'no-store' })
      .then((response) => response.json() as Promise<{ ok?: boolean }>)
      .then((body) => { if (active) setReady(body.ok === true); })
      .catch(() => { if (active) setReady(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, busy]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(frame);
  }, [messages, open, busy]);

  async function send(event?: FormEvent<HTMLFormElement>, suggested?: string) {
    event?.preventDefault();
    const content = (suggested ?? draft).trim();
    if (!content || busy) return;
    setDraft('');
    setNotice('');
    setBusy(true);
    const userMessage: Message = { id: crypto.randomUUID(), role: 'user', content };
    const nextMessages = [...messages, userMessage].slice(-12);
    setMessages((current) => [...current, userMessage]);
    try {
      let userToken = '';
      try {
        const { data } = await createSupabaseBrowserClient().auth.getSession();
        userToken = data.session?.access_token ?? '';
      } catch { /* guests can use the server's guest quota */ }
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'agent',
          messages: nextMessages.map(({ role, content: message }) => ({ role, content: message })),
          sessionId,
          userToken,
          context: { pathname, pageTitle: document.title, pageDescription: document.querySelector('main')?.getAttribute('data-site-surface') ?? 'general' },
        }),
      });
      const body = await response.json() as AgentResponse;
      if (!response.ok || body.ok !== true) throw new Error(body.error || 'Nerdlyy Agent could not complete that request.');
      if (body.sessionId) setSessionId(body.sessionId);
      const reply = body.reply?.trim() || 'I have a plan ready for you.';
      const actions = Array.isArray(body.actions) ? body.actions : [];
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: reply, actions }]);
      // Safe, read-only tools run automatically. Only account-changing actions
      // such as creating a learning path stay behind an explicit confirmation.
      const action = actions[0];
      if (action?.type === 'navigate') router.push(action.path);
      else if (action?.type === 'get_learning_progress') void loadLearningProgress();
      else if (action?.type === 'toggle_theme') applyTheme(action.theme);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nerdlyy Agent could not connect. Please try again.');
    } finally { setBusy(false); }
  }

  function runNavigation(action: Extract<AgentAction, { type: 'navigate' }>) {
    setOpen(false);
    router.push(action.path);
  }

  function applyTheme(theme: 'dark' | 'light') {
    applyNerdlyyTheme(theme);
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: `Switched Nerdlyy to ${theme} mode.` }]);
  }

  async function confirmSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setNotice('');
    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: 'You have been signed out of Nerdlyy.' }]);
      setOpen(false);
      router.replace('/');
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Nerdlyy Agent could not sign you out. Please use the account menu.');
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
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: summary }]);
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
      setMessages((current) => [...current, { id: crypto.randomUUID(), role: 'assistant', content: 'Your learning path "' + action.title + '" has been created. Opening it now.' }]);
      setOpen(false);
      router.push('/paths');
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'The learning path could not be created.');
    } finally { setCreatingPath(''); }
  }

  function clearConversation() {
    setMessages([]);
    setSessionId('');
    setNotice('');
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close Nerdlyy Agent' : 'Open Nerdlyy Agent'} aria-expanded={open} aria-controls="nerdlyy-agent-panel">
        {open ? <X size={20} /> : <span className={styles.launcherIcon}><Bot size={21} /></span>}
        {!open && <span className={styles.launcherCopy}><strong>Nerdlyy Agent</strong><small>Your website assistant</small></span>}
        {!open && <Sparkles size={16} className={styles.launcherSpark} />}
      </button>

      {open && (
        <section className={styles.panel} id="nerdlyy-agent-panel" role="dialog" aria-modal="false" aria-label="Nerdlyy Agent">
          <header className={styles.header}>
            <span className={styles.avatar}><Bot size={22} /></span>
            <div className={styles.headerCopy}><strong>Nerdlyy Agent</strong><span><i className={ready ? styles.online : ready === false ? styles.offline : styles.checking} />{ready ? 'Agent ready' : ready === false ? 'AI unavailable' : 'Connecting…'} · Nerdlyy assistant</span></div>
            <button type="button" className={styles.iconButton} onClick={clearConversation} title="New conversation" aria-label="New conversation"><Plus size={18} /></button>
            <button type="button" className={styles.iconButton} onClick={() => setOpen(false)} title="Minimize" aria-label="Minimize chat"><Minimize2 size={17} /></button>
          </header>

          <div className={styles.agentNote}><Compass size={15} /><span>Can navigate Nerdlyy and help you complete supported tasks. You approve changes before they happen.</span></div>

          <div className={styles.messages} ref={listRef} aria-live="polite" aria-relevant="additions text">
            {messages.length === 0 && (
              <div className={styles.welcome}>
                <span className={styles.welcomeIcon}><Bot size={30} /></span>
                <p className={styles.eyebrow}>YOUR WEBSITE ASSISTANT</p>
                <h2>What should I help you do?</h2>
                <p>I can find the right learning area, take you to tools, and help set up a learning path.</p>
                <div className={styles.suggestions}>{suggestions.map((item) => <button key={item} type="button" onClick={() => void send(undefined, item)} disabled={busy}>{item}<ChevronRight size={15} /></button>)}</div>
              </div>
            )}
            {messages.map((message) => (
              <article key={message.id} className={message.role === 'user' ? styles.userMessage : styles.assistantMessage}>
                <div className={styles.bubble}>{message.content}</div>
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
                    <span className={styles.actionIcon}><LogOut size={17} /></span><span><strong>Sign out of Nerdlyy?</strong><small>{action.reason || 'This will end your current account session on this device.'}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={signingOut} onClick={() => void confirmSignOut()}>{signingOut ? <LoaderCircle size={15} className={styles.spin} /> : 'Sign out'}</button>
                  </div>
                ) : action.type === 'toggle_theme' ? (
                  <button className={styles.actionCard} type="button" key={message.id + '-' + index} onClick={() => applyTheme(action.theme)}>
                    <span className={styles.actionIcon}>{action.theme === 'dark' ? <Moon size={17} /> : <Sun size={17} />}</span><span><strong>Switch to {action.theme} mode</strong><small>{action.reason || 'Apply your preferred Nerdlyy appearance'}</small></span><ChevronRight size={17} />
                  </button>
                ) : (
                  <div className={styles.actionCard} key={message.id + '-' + index}>
                    <span className={styles.actionIcon}><Check size={17} /></span><span><strong>Create "{action.title}"?</strong><small>{action.reason || action.goal}</small></span>
                    <button className={styles.confirmButton} type="button" disabled={Boolean(creatingPath)} onClick={() => void createLearningPath(action)}>{creatingPath === action.title ? <LoaderCircle size={15} className={styles.spin} /> : 'Create'}</button>
                  </div>
                ))}
              </article>
            ))}
            {busy && <div className={styles.thinking}><span /><span /><span /> Nerdlyy Agent is thinking…</div>}
            <div />
          </div>

          {notice && <p className={styles.notice} role="alert">{notice}</p>}
          <form className={styles.composer} onSubmit={(event) => void send(event)}>
            <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void send(); } }} rows={1} maxLength={5000} placeholder="Ask Nerdlyy Agent to do something…" aria-label="Message Nerdlyy Agent" disabled={busy || ready === false} />
            <button type="submit" disabled={busy || !draft.trim() || ready === false} aria-label="Send message">{busy ? <LoaderCircle size={18} className={styles.spin} /> : <ArrowUp size={19} />}</button>
          </form>
          <footer className={styles.footer}>Nerdlyy Agent can make mistakes. Review proposed actions before confirming.</footer>
        </section>
      )}
    </>
  );
}
