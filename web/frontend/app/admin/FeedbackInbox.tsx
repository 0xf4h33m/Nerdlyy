'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bug, Check, Lightbulb, RefreshCw, MessageSquareText } from 'lucide-react';
import styles from './FeedbackInbox.module.css';

type Report = { id: string; user_id: string | null; kind: 'bug' | 'idea' | 'other'; message: string; page: string; email: string; status: 'open' | 'closed'; created_at: string };

export function FeedbackInbox() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch('/api/admin/feedback', { cache: 'no-store' });
      const data = await response.json() as { reports?: Report[]; error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not load feedback.');
      setReports(Array.isArray(data.reports) ? data.reports : []);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load feedback.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    void fetch('/api/admin/feedback', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json() as { reports?: Report[]; error?: string };
        if (!response.ok) throw new Error(data.error || 'Could not load feedback.');
        if (active) setReports(Array.isArray(data.reports) ? data.reports : []);
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load feedback.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function toggle(report: Report) {
    setBusyId(report.id); setError('');
    try {
      const response = await fetch('/api/admin/feedback', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: report.id, status: report.status === 'open' ? 'closed' : 'open' }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not update report.');
      setReports((current) => current.map((item) => item.id === report.id ? { ...item, status: report.status === 'open' ? 'closed' : 'open' } : item));
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not update report.'); }
    finally { setBusyId(''); }
  }
  const openCount = reports.filter((report) => report.status === 'open').length;
  return (
    <section className={styles.section} id="student-feedback">
      <header className={styles.header}><div><span>STUDENT VOICE</span><h2>Ideas, bugs & messages</h2><p>Reports submitted through the Feedback button across Nerdlyy.</p></div><button type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={15} /> Refresh</button></header>
      <div className={styles.stats}><div><strong>{reports.length}</strong><span>Latest reports</span></div><div><strong>{openCount}</strong><span>Open</span></div><div><strong>{reports.filter((r) => r.kind === 'bug').length}</strong><span>Bugs</span></div><div><strong>{reports.filter((r) => r.kind === 'idea').length}</strong><span>Ideas</span></div></div>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p className={styles.empty}>Loading messages…</p> : reports.length === 0 ? <p className={styles.empty}><MessageSquareText size={20} /> No feedback messages yet.</p> : (
        <div className={styles.list}>{reports.map((report) => <article className={styles.report} key={report.id}>
          <div className={styles.reportTop}><span className={`${styles.kind} ${report.kind === 'bug' ? styles.bug : report.kind === 'idea' ? styles.idea : ''}`}>{report.kind === 'bug' ? <Bug size={13} /> : report.kind === 'idea' ? <Lightbulb size={13} /> : <MessageSquareText size={13} />}{report.kind}</span><span className={report.status === 'open' ? styles.open : styles.closed}>{report.status}</span><time>{new Date(report.created_at).toLocaleString()}</time></div>
          <p>{report.message}</p><div className={styles.meta}><span>{report.email || (report.user_id ? `Signed-in · ${report.user_id.slice(0, 8)}…` : 'Anonymous')}</span><span>{report.page || 'Unknown page'}</span></div>
          <div className={styles.actions}><button type="button" onClick={() => void toggle(report)} disabled={busyId === report.id}>{report.status === 'open' ? <><Check size={14} /> Mark resolved</> : 'Reopen'}</button></div>
        </article>)}</div>
      )}
    </section>
  );
}
