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
  const [contactMethod, setContactMethod] = useState('');
  const [contactValue, setContactValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    if (message.trim().length < 10) { setNotice({ ok: false, text: 'Please add a little more detail (at least 10 characters).' }); return; }
    setBusy(true); setNotice(null);
    try {
      const response = await fetch('/api/feedback', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, message: message.trim(), contactMethod, contactValue: contactValue.trim(), page: window.location.pathname }),
      });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not send your report.');
      setNotice({ ok: true, text: 'Thanks — your report is now in the Nerdlyy team inbox.' });
      setMessage(''); setContactMethod(''); setContactValue('');
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Could not send your report.' });
    } finally { setBusy(false); }
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => { setOpen(true); setNotice(null); }} aria-label="Share feedback or report a problem" title="Share feedback">
        <MessageSquareText size={18} aria-hidden="true" /><span>Share feedback</span>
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
            <label className={styles.label} htmlFor="feedback-contact-method">How can we reach you? <span>(optional)</span></label>
            <div className={styles.contactFields}>
              <select id="feedback-contact-method" className={styles.contactMethod} value={contactMethod} onChange={(event) => setContactMethod(event.target.value)}>
                <option value="">No reply needed</option>
                <option value="Email">Email</option>
                <option value="Phone / WhatsApp">Phone / WhatsApp</option>
                <option value="Instagram">Instagram</option>
                <option value="Discord">Discord</option>
                <option value="Other">Other</option>
              </select>
              <input id="feedback-contact-value" className={styles.contactValue} type="text" value={contactValue} onChange={(event) => setContactValue(event.target.value)} maxLength={254} placeholder={contactMethod === 'Email' ? 'you@example.com' : contactMethod === 'Phone / WhatsApp' ? '+1 234 567 890' : contactMethod === 'Instagram' ? '@username' : contactMethod === 'Discord' ? 'username or handle' : contactMethod === 'Other' ? 'Your contact detail' : 'Optional contact detail'} disabled={!contactMethod} autoComplete="off" />
            </div>
            {notice && <p className={notice.ok ? styles.success : styles.error} role="status">{notice.text}</p>}
            <footer className={styles.footer}><span>{message.length}/4000</span><button type="button" onClick={() => void submit()} disabled={busy || message.trim().length < 10 || (Boolean(contactMethod) && !contactValue.trim())}><Send size={15} />{busy ? 'Sending…' : 'Send feedback'}</button></footer>
          </section>
        </div>
      )}
    </>
  );
}
