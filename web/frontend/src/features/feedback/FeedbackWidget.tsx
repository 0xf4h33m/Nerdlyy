'use client';

import { useState } from 'react';
import { Dialog } from '@astryxdesign/core/Dialog';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Bug, Lightbulb, MessageCircle, MessageSquareText, Send, X, type LucideIcon } from 'lucide-react';
import styles from './FeedbackWidget.module.css';

type Kind = 'bug' | 'idea' | 'other';
const kinds: Array<{ id: Kind; label: string; hint: string; icon: LucideIcon }> = [
  { id: 'bug', label: 'Report a bug', hint: 'Something is broken', icon: Bug },
  { id: 'idea', label: 'Share an idea', hint: 'Suggest an improvement', icon: Lightbulb },
  { id: 'other', label: 'Something else', hint: 'Tell us what you think', icon: MessageCircle },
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
      setNotice({ ok: true, text: 'Thanks — your report is now in the nerdlyy.tech team inbox.' });
      setMessage(''); setContactMethod(''); setContactValue('');
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Could not send your report.' });
    } finally { setBusy(false); }
  }

  return (
    <>
      <button className={styles.launcher} type="button" onClick={() => { setOpen(true); setNotice(null); }} aria-label="Share feedback or report a problem" title="Share feedback">
        <span className={styles.launcherIcon}><MessageSquareText size={16} aria-hidden="true" /></span><span>Feedback</span>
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
              <span className={styles.icon}><Lightbulb size={19} aria-hidden="true" /></span>
              <div className={styles.headerCopy}>
                <p className={styles.eyebrow}>NERDLYY.TECH · FEEDBACK</p>
                <h2 id="feedback-title">Help shape nerdlyy.tech</h2>
                <p>Your feedback goes directly to the team. We read every submission.</p>
              </div>
              <AstryxButton className={styles.close} type="button" variant="ghost" size="sm" label="Close feedback" isIconOnly icon={<X size={18} />} onClick={() => setOpen(false)} />
            </header>
            <div className={styles.content}>
              <div className={styles.kindSection}>
                <p className={styles.sectionLabel}>What would you like to share?</p>
                <div className={styles.kinds} aria-label="Feedback type">
                  {kinds.map((item) => {
                    const Icon = item.icon;
                    const active = kind === item.id;
                    return (
                      <button key={item.id} type="button" className={active ? styles.kindActive : styles.kind} onClick={() => setKind(item.id)} aria-pressed={active}>
                        <span className={styles.kindIcon}><Icon size={17} aria-hidden="true" /></span>
                        <span className={styles.kindCopy}><strong>{item.label}</strong><small>{item.hint}</small></span>
                      </button>
                    );
                  })}
                </div>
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
              <div className={styles.contactSection}>
                <label className={styles.label} htmlFor="feedback-contact-method">How can we reach you? <span>Optional</span></label>
                <div className={contactMethod ? styles.contactFields : `${styles.contactFields} ${styles.contactFieldsSingle}`}>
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
                    placeholder={contactMethod === 'Email' ? 'you@example.com' : contactMethod === 'Phone / WhatsApp' ? '+1 234 567 890' : contactMethod === 'Instagram' ? '@username' : contactMethod === 'Discord' ? 'username or handle' : 'Your contact detail'}
                    isDisabled={!contactMethod}
                    width="100%"
                    controlClassName={styles.contactValue}
                    autoComplete="off"
                  />}
                </div>
                {!contactMethod && <p className={styles.contactHint}>No reply needed — you can send feedback without sharing contact details.</p>}
              </div>
              {notice && <p className={notice.ok ? styles.success : styles.error} role="status">{notice.text}</p>}
              <footer className={styles.footer}>
                <span className={styles.counter}>{message.length}<span> / 4000</span></span>
                <AstryxButton type="button" variant="primary" size="md" label={busy ? 'Sending feedback' : 'Send feedback'} icon={<Send size={15} />} isLoading={busy} isDisabled={busy || message.trim().length < 10} onClick={() => void submit()}>{busy ? 'Sending…' : 'Send feedback'}</AstryxButton>
              </footer>
            </div>
      </Dialog>
    </>
  );
}
