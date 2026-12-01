'use client';

import { useState } from 'react';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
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
    if (message.trim().length < 10) {
      setNotice({ ok: false, text: 'Please add a little more detail (at least 10 characters).' });
      return;
    }
    if (contactMethod && !contactValue.trim()) {
      setNotice({ ok: false, text: 'Add your contact detail, or choose “No reply needed”.' });
      return;
    }
    if (contactMethod === 'Email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactValue.trim())) {
      setNotice({ ok: false, text: 'Enter a valid email address.' });
      return;
    }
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
      <Dialog
        isOpen={open}
        onOpenChange={(nextOpen) => { if (!busy) setOpen(nextOpen); }}
        purpose="info"
        width={550}
        maxHeight="min(90dvh, 770px)"
        padding={0}
        className={styles.dialog}
        aria-labelledby="feedback-title"
      >
            <header className={styles.header}>
              <span className={styles.icon}><Lightbulb size={19} /></span>
              <div><h2 id="feedback-title">Help shape Nerdlyy</h2><p>Ideas, bugs and feedback go directly to the team inbox.</p></div>
              <AstryxButton className={styles.close} type="button" variant="ghost" size="sm" label="Close feedback" isIconOnly icon={<X size={18} />} onClick={() => setOpen(false)} />
            </header>
            <div className={styles.kinds} aria-label="Feedback type">
              {kinds.map((item) => <button key={item.id} type="button" className={kind === item.id ? styles.kindActive : styles.kind} onClick={() => setKind(item.id)} aria-pressed={kind === item.id}><strong>{item.label}</strong><small>{item.hint}</small></button>)}
            </div>
            <TextArea
              id="feedback-message"
              label="Your message"
              value={message}
              onChange={(value) => setMessage(value)}
              htmlMaxLength={4000}
              rows={5}
              width="100%"
              controlClassName={styles.message}
              placeholder="Tell us what happened or what you'd love to see…"
              isRequired
            />
            <label className={styles.label} htmlFor="feedback-contact-method">How can we reach you? <span>(optional)</span></label>
            <div className={styles.contactFields}>
              <Selector
                id="feedback-contact-method"
                label="Contact method"
                isLabelHidden
                options={['No reply needed', 'Email', 'Phone / WhatsApp', 'Instagram', 'Discord', 'Other']}
                value={contactMethod || 'No reply needed'}
                onChange={(value) => {
                  const nextMethod = value === 'No reply needed' ? '' : value;
                  setContactMethod(nextMethod);
                  if (!nextMethod) setContactValue('');
                }}
                width="100%"
                controlClassName={styles.contactMethod}
                placement="below"
                presentation="popover"
                size="md"
              />
              {contactMethod && <TextInput
                id="feedback-contact-value"
                label="Contact detail"
                isLabelHidden
                type="text"
                value={contactValue}
                onChange={(value) => setContactValue(value)}
                placeholder={contactMethod === 'Email' ? 'you@example.com' : contactMethod === 'Phone / WhatsApp' ? '+1 234 567 890' : contactMethod === 'Instagram' ? '@username' : contactMethod === 'Discord' ? 'username or handle' : contactMethod === 'Other' ? 'Your contact detail' : 'Optional contact detail'}
                isDisabled={!contactMethod}
                width="100%"
                controlClassName={styles.contactValue}
                autoComplete="off"
              />}
            </div>
            {!contactMethod && <p className={styles.contactHint}>No reply needed — you can send feedback without sharing contact details.</p>}
            {notice && <p className={notice.ok ? styles.success : styles.error} role="status">{notice.text}</p>}
            <footer className={styles.footer}><span>{message.length}/4000</span><AstryxButton type="button" variant="primary" size="md" label={busy ? 'Sending feedback' : 'Send feedback'} icon={<Send size={15} />} isLoading={busy} isDisabled={busy || message.trim().length < 10} onClick={() => void submit()}>{busy ? 'Sending…' : 'Send feedback'}</AstryxButton></footer>
      </Dialog>
    </>
  );
}
