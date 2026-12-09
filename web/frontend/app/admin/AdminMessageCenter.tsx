'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, LoaderCircle, Send, Trash2, RefreshCw } from 'lucide-react';
import styles from './AdminMessageCenter.module.css';

type Announcement = { id: string; title: string; body: string; created_at: string; recipients: number };
export function AdminMessageCenter() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'all' | 'one'>('all');
  const [userId, setUserId] = useState('');
  const [messages, setMessages] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/admin/notifications', { cache: 'no-store' });
      const data = await response.json() as { messages?: Announcement[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not load notifications.');
      setMessages(data.messages ?? []); setError('');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load notifications.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { const timer = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(timer); }, [load]);
  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice(''); setError('');
    try {
      const broadcast = audience === 'all';
      if (broadcast && !window.confirm('Send this notification to every registered account? This will create a notification for each account.')) return;
      const response = await fetch('/api/admin/notifications', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, body, broadcast, ...(broadcast ? {} : { userId: userId.trim() }) }) });
      const data = await response.json() as { error?: string; sent?: number };
      if (!response.ok) throw new Error(data.error || 'Notification could not be sent.');
      setNotice(`Notification sent to ${data.sent ?? 0} account${data.sent === 1 ? '' : 's'}.`); setTitle(''); setBody(''); setUserId(''); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Notification could not be sent.'); }
    finally { setBusy(false); }
  }
  async function remove(item: Announcement) {
    if (!window.confirm('Delete this announcement from every recipient inbox?')) return;
    setBusy(true); setError('');
    try {
      const response = await fetch('/api/admin/notifications', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not delete announcement.');
      setMessages((current) => current.filter((entry) => entry.id !== item.id));
      setNotice('Announcement removed from recipient inboxes.');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete announcement.'); }
    finally { setBusy(false); }
  }
  return <section className={styles.section}>
    <header className={styles.header}><div><span>ADMIN BROADCASTS</span><h2>Send a Nerdlyy notification</h2><p>Messages appear in the recipient’s Connect notification panel.</p></div><Bell size={20}/></header>
    <form className={styles.form} onSubmit={(event) => void send(event)}>
      <label>Title<input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={120} required placeholder="Platform update" /></label>
      <label>Message<textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={240} required rows={3} placeholder="Write a short notification…" /></label>
      <div className={styles.audience}><strong>Recipients</strong><label><input type="radio" checked={audience === 'all'} onChange={() => setAudience('all')} /> All accounts</label><label><input type="radio" checked={audience === 'one'} onChange={() => setAudience('one')} /> One learner</label></div>
      {audience === 'one' && <label>Learner user ID<input value={userId} onChange={(event) => setUserId(event.target.value)} required maxLength={36} placeholder="UUID from the user directory" /></label>}
      <div className={styles.actions}><span>{body.length}/240</span><button type="submit" disabled={busy || title.trim().length < 3 || !body.trim() || (audience === 'one' && !userId.trim())}>{busy ? <LoaderCircle className={styles.spin} size={15}/> : <Send size={15}/>} Send notification</button></div>
    </form>
    {notice && <p className={styles.success} role="status">{notice}</p>}{error && <p className={styles.error} role="alert">{error}</p>}
    <div className={styles.listHeader}><h3>Recent announcements</h3><button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
    {loading ? <p className={styles.empty}>Loading announcements…</p> : messages.length === 0 ? <p className={styles.empty}>No announcements sent yet.</p> : <div className={styles.list}>{messages.map((item) => <article key={item.id}><div><strong>{item.title}</strong><p>{item.body}</p><small>{Number.isFinite(Date.parse(item.created_at)) ? new Date(item.created_at).toLocaleString() : 'Date unavailable'} · {item.recipients} recipient{item.recipients === 1 ? '' : 's'}</small></div><button type="button" onClick={() => void remove(item)} disabled={busy} aria-label="Delete announcement"><Trash2 size={15}/></button></article>)}</div>}
  </section>;
}
