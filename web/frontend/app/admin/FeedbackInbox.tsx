'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Bug, Check, Lightbulb, RefreshCw, MessageSquareText, Search, Trash2 } from 'lucide-react';
import styles from './FeedbackInbox.module.css';

type Report = { id: string; user_id: string | null; kind: 'bug' | 'idea' | 'other'; message: string; page: string; email: string; contact_method: string; contact_value: string; status: 'open' | 'closed'; created_at: string };

export function FeedbackInbox() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');
  const loadSequence = useRef(0);
  const mutationRevision = useRef(0);
  const mutationInFlight = useRef(0);
  const load = useCallback(async (silent = false) => {
    if ((silent && document.visibilityState !== 'visible') || mutationInFlight.current > 0) return;
    const sequence = ++loadSequence.current;
    const revision = mutationRevision.current;
    if (!silent) setLoading(true);
    try {
      const response = await fetch('/api/admin/feedback', { cache: 'no-store' });
      const data = await response.json() as { reports?: Report[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not load feedback.');
      if (sequence !== loadSequence.current || revision !== mutationRevision.current) return;
      setError('');
      setReports(Array.isArray(data.reports) ? data.reports : []);
    } catch (cause) { if (sequence === loadSequence.current) setError(cause instanceof Error ? cause.message : 'Could not load feedback.'); }
    finally { if (sequence === loadSequence.current) setLoading(false); }
  }, []);
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === 'visible') void load(true); };
    const initialRefreshId = window.setTimeout(refresh, 0);
    // Poll only while visible; background tabs should not issue permanent admin traffic.
    const refreshId = window.setInterval(refresh, 30_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(initialRefreshId);
      window.clearInterval(refreshId);
      document.removeEventListener('visibilitychange', refresh);
      loadSequence.current += 1;
    };
  }, [load]);
  async function toggle(report: Report) {
    mutationInFlight.current += 1;
    mutationRevision.current += 1;
    loadSequence.current += 1;
    setBusyId(report.id); setError('');
    try {
      const response = await fetch('/api/admin/feedback', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: report.id, status: report.status === 'open' ? 'closed' : 'open' }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not update report.');
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, status: report.status === 'open' ? 'closed' : 'open' } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update report.'); }
    finally {
      mutationInFlight.current = Math.max(0, mutationInFlight.current - 1);
      mutationRevision.current += 1;
      setBusyId('');
      if (mutationInFlight.current === 0) void load(true);
    }
  }
  const openCount = reports.filter((report) => report.status === 'open').length;
  async function remove(report: Report) {
    if (!window.confirm('Permanently delete this feedback message? This cannot be undone.')) return;
    mutationInFlight.current += 1;
    mutationRevision.current += 1;
    loadSequence.current += 1;
    setBusyId(report.id); setError('');
    try {
      const response = await fetch('/api/admin/feedback', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: report.id }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not delete message.');
      setReports((current) => current.filter((item) => item.id !== report.id));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not delete message.'); }
    finally {
      mutationInFlight.current = Math.max(0, mutationInFlight.current - 1);
      mutationRevision.current += 1;
      setBusyId('');
      if (mutationInFlight.current === 0) void load(true);
    }
  }
  const visibleReports = reports.filter((report) => (filter === 'all' || report.status === filter)
    && (!query.trim() || [report.message, report.email, report.contact_value, report.page].join(' ').toLowerCase().includes(query.trim().toLowerCase())));

  return (
    <section className={styles.section} id="student-feedback">
      <header className={styles.header}><div><span>STUDENT VOICE</span><h2>Ideas, bugs & messages</h2><p>Reports submitted through the Feedback button across Nerdlyy.</p></div><button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> Refresh</button></header>
      <div className={styles.stats}><div><strong>{reports.length}</strong><span>Latest reports</span></div><div><strong>{openCount}</strong><span>Open</span></div><div><strong>{reports.filter((r) => r.kind === 'bug').length}</strong><span>Bugs</span></div><div><strong>{reports.filter((r) => r.kind === 'idea').length}</strong><span>Ideas</span></div></div>
      <div className={styles.tools}><label><Search size={15}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search messages, contact or page" /></label><select value={filter} onChange={(event) => setFilter(event.target.value as 'all' | 'open' | 'closed')} aria-label="Filter message status"><option value="all">All messages</option><option value="open">Open</option><option value="closed">Resolved</option></select></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p className={styles.empty}>Loading messages…</p> : visibleReports.length === 0 ? <p className={styles.empty}><MessageSquareText size={20} /> No messages match this view.</p> : (
        <div className={styles.list}>{visibleReports.map((report) => <article className={styles.report} key={report.id}>
          <div className={styles.reportTop}><span className={`${styles.kind} ${report.kind === 'bug' ? styles.bug : report.kind === 'idea' ? styles.idea : ''}`}>{report.kind === 'bug' ? <Bug size={13} /> : report.kind === 'idea' ? <Lightbulb size={13} /> : <MessageSquareText size={13} />}{report.kind}</span><span className={report.status === 'open' ? styles.open : styles.closed}>{report.status}</span><time>{Number.isFinite(Date.parse(report.created_at)) ? new Date(report.created_at).toLocaleString() : 'Date unavailable'}</time></div>
          <p>{report.message}</p><div className={styles.meta}><span>{report.contact_method && report.contact_value ? `${report.contact_method}: ${report.contact_value}` : report.email || (report.user_id ? `Signed-in · ${report.user_id.slice(0, 8)}…` : 'Anonymous')}</span><span>{report.page || 'Unknown page'}</span></div>
          <div className={styles.actions}><button type="button" onClick={() => void toggle(report)} disabled={busyId === report.id}>{report.status === 'open' ? <><Check size={14} /> Mark resolved</> : 'Reopen'}</button><button type="button" onClick={() => void remove(report)} disabled={busyId === report.id} aria-label="Delete message"><Trash2 size={14}/> Delete</button></div>
        </article>)}</div>
      )}
    </section>
  );
}
