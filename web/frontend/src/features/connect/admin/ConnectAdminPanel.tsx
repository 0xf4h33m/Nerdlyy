'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Check, CircleAlert, LoaderCircle, Plus, Shield, ShieldCheck, X } from 'lucide-react';
import styles from './ConnectAdmin.module.css';

type Report = {
  id: string; reporter_id: string; reported_user_id: string | null; message_id: string | null;
  channel_id: string | null; reason: string; details: string; status: string; created_at: string;
};
type Event = {
  id: number; user_id: string | null; channel_id: string | null; decision: string;
  language: string | null; language_confidence: number | null; categories: string[]; created_at: string;
};
type Channel = { id: string; slug: string; name: string; description: string; is_announcement: boolean; is_archived: boolean };
type Data = { reports: Report[]; events: Event[]; channels: Channel[]; moderationConfigured: boolean };

async function request(method: 'GET' | 'POST', body?: unknown) {
  const response = await fetch(method === 'GET' ? '/api/connect?resource=admin' : '/api/connect', {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined, cache: 'no-store',
  });
  const data = await response.json() as Data & { error?: string };
  if (!response.ok) throw new Error(data.error || 'Community administration request failed.');
  return data;
}

export function ConnectAdminPanel() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('community');
  const [announcement, setAnnouncement] = useState(false);
  const [targetUserId, setTargetUserId] = useState('');
  const [targetChannelId, setTargetChannelId] = useState('');

  const refresh = async () => {
    setLoading(true);
    try { setData(await request('GET')); setError(''); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not load moderation data.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { void Promise.resolve().then(() => refresh()); }, []);

  const act = async (key: string, body: Record<string, unknown>, success: string) => {
    setBusy(key); setError(''); setNotice('');
    try { await request('POST', body); setNotice(success); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Action failed.'); }
    finally { setBusy(''); }
  };

  const createChannel = async (event: React.FormEvent) => {
    event.preventDefault();
    await act('create', { action: 'admin-create-channel', name, slug, description, categorySlug, isAnnouncement: announcement }, 'Channel created.');
    setName(''); setSlug(''); setDescription(''); setAnnouncement(false);
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headingIcon}><ShieldCheck size={22} /></div>
        <div><span className={styles.eyebrow}>NERDLYY · ADMIN · CONNECT</span><h1>Community safety console</h1><p>Review reports, inspect moderation decisions and manage channel access.</p></div>
        <button className={styles.refresh} onClick={() => void refresh()} disabled={loading}><LoaderCircle size={15} className={loading ? styles.spin : ''} /> Refresh</button>
      </header>

      {error && <div className={styles.error} role="alert"><AlertTriangle size={16} />{error}<button onClick={() => setError('')}><X size={14} /></button></div>}
      {notice && <div className={styles.notice} role="status"><Check size={16} />{notice}<button onClick={() => setNotice('')}><X size={14} /></button></div>}

      <section className={styles.providerStatus}>
        <div><Shield size={18} /><div><strong>Message moderation provider</strong><p>Every message is evaluated before it is written or broadcast. Unknown or uncertain results fail closed.</p></div></div>
        <span className={data?.moderationConfigured ? styles.statusReady : styles.statusMissing}>{data?.moderationConfigured ? 'Provider secret detected' : 'Provider secret missing'}</span>
      </section>
      {!data?.moderationConfigured && <p className={styles.warning}>The Edge Function needs the GROQ_API_KEY secret before any message can be approved. Do not open community messaging until this is configured and tested.</p>}

      <div className={styles.stats}>
        <article><span>Open reports</span><strong>{data?.reports.filter((report) => report.status === 'open').length ?? '—'}</strong></article>
        <article><span>Moderation events</span><strong>{data?.events.length ?? '—'}</strong></article>
        <article><span>Active channels</span><strong>{data?.channels.filter((channel) => !channel.is_archived).length ?? '—'}</strong></article>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}><div><span className={styles.eyebrow}>TRUST & SAFETY</span><h2>Reported content</h2></div><span className={styles.count}>{data?.reports.length ?? 0} recent</span></div>
        {loading && !data ? <p className={styles.empty}><LoaderCircle className={styles.spin} /> Loading reports…</p> : (
          <div className={styles.reportList}>
            {(data?.reports ?? []).map((report) => <article className={styles.report} key={report.id}>
              <div className={styles.reportTop}><strong>{report.reason.replaceAll('_',' ')}</strong><span className={styles.reportStatus}>{report.status}</span><time>{new Date(report.created_at).toLocaleString()}</time></div>
              <p>{report.details || 'No additional details were supplied.'}</p>
              <small>Reporter: {report.reporter_id} · Reported user: {report.reported_user_id ?? 'Unavailable'} · Message: {report.message_id ?? 'Removed'}</small>
              <div className={styles.actions}>
                {report.status === 'open' && <button onClick={() => void act(report.id, { action: 'admin-review-report', reportId: report.id, status: 'reviewing' }, 'Report marked as reviewing.')} disabled={busy === report.id}>Review</button>}
                {report.status !== 'resolved' && <button onClick={() => void act(report.id, { action: 'admin-review-report', reportId: report.id, status: 'resolved' }, 'Report resolved.')} disabled={busy === report.id}>Resolve</button>}
                {report.status !== 'dismissed' && <button className={styles.secondary} onClick={() => void act(report.id, { action: 'admin-review-report', reportId: report.id, status: 'dismissed' }, 'Report dismissed.')} disabled={busy === report.id}>Dismiss</button>}
                {report.reported_user_id && <button className={styles.danger} onClick={() => {
                  if (window.confirm('Permanently ban this learner from Connect?')) void act(report.id, { action: 'admin-restrict-user', targetUserId: report.reported_user_id, chatUntil: null, chatBanned: true, reason: 'Community guideline violation' }, 'Community access permanently restricted.');
                }} disabled={busy === report.id}>Ban from Connect</button>}
              </div>
            </article>)}
            {!data?.reports.length && <p className={styles.empty}>No reports have been submitted.</p>}
          </div>
        )}
      </section>

      <div className={styles.grid}>
        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><span className={styles.eyebrow}>COMMUNITY STRUCTURE</span><h2>Create a channel</h2></div><Plus size={18} /></div>
          <form className={styles.form} onSubmit={createChannel}>
            <label>Channel name<input value={name} onChange={(event) => { setName(event.target.value); if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9]+/g,'-')) setSlug(event.target.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')); }} required maxLength={60} /></label>
            <label>Channel slug<input value={slug} onChange={(event) => setSlug(event.target.value.toLowerCase())} pattern="[a-z0-9-]{2,60}" required maxLength={60} /></label>
            <label>Description<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={300} rows={3} /></label>
            <label>Category<select value={categorySlug} onChange={(event) => setCategorySlug(event.target.value)}><option value="community">Community</option><option value="subjects">Subjects</option><option value="building">Build & Collaborate</option></select></label>
            <label className={styles.check}><input type="checkbox" checked={announcement} onChange={(event) => setAnnouncement(event.target.checked)} /> Official announcement channel (read-only for members)</label>
            <button className={styles.primary} type="submit" disabled={Boolean(busy) || !name.trim() || !slug.trim()}>Create channel</button>
          </form>
        </section>

        <section className={styles.panel}>
          <div className={styles.panelHeader}><div><span className={styles.eyebrow}>PRIVILEGED ACCESS</span><h2>Assign a moderator</h2></div><Shield size={18} /></div>
          <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void act('moderator', { action: 'admin-assign-moderator', channelId: targetChannelId, targetUserId, enabled: true }, 'Moderator assigned.'); setTargetUserId(''); }}>
            <label>Channel<select value={targetChannelId} onChange={(event) => setTargetChannelId(event.target.value)} required><option value="">Select channel</option>{(data?.channels ?? []).map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}</select></label>
            <label>Supabase user ID<input value={targetUserId} onChange={(event) => setTargetUserId(event.target.value)} placeholder="UUID" required pattern="[0-9a-fA-F-]{36}" /></label>
            <button className={styles.primary} type="submit" disabled={Boolean(busy) || !targetChannelId || !targetUserId}>Assign moderator</button>
            <p className={styles.helper}>Only use a verified account UUID. Moderator rights are enforced by the Edge Function, not by this form.</p>
          </form>
        </section>
      </div>

      <section className={styles.panel}>
        <div className={styles.panelHeader}><div><span className={styles.eyebrow}>AUTOMATED ENFORCEMENT</span><h2>Recent moderation decisions</h2></div><CircleAlert size={18} /></div>
        <p className={styles.helper}>Only hashes and classification metadata are stored for rejected messages; rejected message bodies are not persisted.</p>
        <div className={styles.eventList}>
          {(data?.events ?? []).slice(0, 60).map((event) => <div className={styles.event} key={event.id}>
            <span className={event.decision === 'approved' ? styles.approved : styles.rejected}>{event.decision}</span>
            <span>{event.language || 'Language unknown'}{event.language_confidence !== null ? ' · ' + Math.round(event.language_confidence * 100) + '%' : ''}</span>
            <span>{event.categories.join(', ') || 'No category'}</span>
            <time>{new Date(event.created_at).toLocaleString()}</time>
          </div>)}
          {!data?.events.length && <p className={styles.empty}>No moderation events recorded.</p>}
        </div>
      </section>
      <p className={styles.footerNote}>Supported moderation languages currently targeted: English, Urdu, Roman Urdu, Hindi and Arabic. Other languages or ambiguous content are rejected when confidence is insufficient. This is not a guarantee of perfect detection.</p>
    </main>
  );
}
