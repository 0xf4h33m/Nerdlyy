'use client';

import { useState } from 'react';
import { Lightbulb, MessageSquareText, Send, X } from 'lucide-react';
import styles from './FeedbackWidget.module.css';

type Kind = 'bug' | 'idea' | 'other';
const kinds: Array<{ id: Kind; label: string; hint: string }> = [
  { id: 'bug', label: 'Bug', hint: 'Something is broken or not working' },
  { id: 'idea', label: 'Idea', hint: 'Suggest a feature or improvement' },
  { id: 'other', label: 'Other', hint: 'Share anything else with the team' },
];

export function FeedbackWidget() {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind>('idea');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    if (message.trim().length < 10) { setNotice({ ok: false, text: 'Please add a little more detail (at least 10 characters).' }); return; }
    setBusy(true); setNotice(null);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, message: message.trim(), email: email.trim(), page: window.location.pathname }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not send your report.');
      setNotice({ ok: true, text: 'Thanks — your report is now in the Nerdlyy team inbox.' });
      setMessage(''); setEmail('');
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Could not send your report.' });
    } finally { setBusy(false); }
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => { setOpen(true); setNotice(null); }} aria-label="Share an idea or report a bug" title="Feedback">
        <MessageSquareText size={19} aria-hidden="true" /><span>Feedback</span>
      </button>
      {open && (
        <div className={styles.backdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setOpen(false); }}>
          <section className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="feedback-title">
            <header className={styles.header}>
              <span className={styles.icon}><Lightbulb size={19} /></span>
              <div><h2 id="feedback-title">Help shape Nerdlyy</h2><p>Ideas, bugs and feedback go directly to the team inbox.</p></div>
              <button className={styles.close} type="button" onClick={() => setOpen(false)} aria-label="Close feedback"><X size={18} /></button>
            </header>
            <div className={styles.kinds} aria-label="Feedback type">
              {kinds.map((item) => <button key={item.id} type="button" className={kind === item.id ? styles.kindActive : styles.kind} onClick={() => setKind(item.id)} aria-pressed={kind === item.id}><strong>{item.label}</strong><small>{item.hint}</small></button>)}
            </div>
            <label className={styles.label} htmlFor="feedback-message">Your message</label>
            <textarea id="feedback-message" className={styles.message} value={message} onChange={(event) => setMessage(event.target.value)} maxLength={4000} placeholder="Tell us what happened or what you'd love to see…" />
            <label className={styles.label} htmlFor="feedback-email">Email for a reply <span>(optional)</span></label>
            <input id="feedback-email" className={styles.email} type="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} placeholder="you@example.com" />
            {notice && <p className={notice.ok ? styles.success : styles.error} role="status">{notice.text}</p>}
            <footer className={styles.footer}><span>{message.length}/4000</span><button type="button" onClick={() => void submit()} disabled={busy || message.trim().length < 10}><Send size={15} />{busy ? 'Sending…' : 'Send feedback'}</button></footer>
          </section>
        </div>
      )}
    </>
  );
}
