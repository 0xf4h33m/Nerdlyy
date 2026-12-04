import Link from 'next/link';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import styles from '../../../src/features/connect/ConnectPage.module.css';
import { createSeoMetadata } from '../../../src/lib/seo';

export const metadata = createSeoMetadata({
  title: 'Community Guidelines',
  description: 'Read Nerdlyy Connect community guidelines for respectful learning, privacy, safe collaboration, and responsible reporting.',
  path: '/connect/guidelines',
});

export default function ConnectGuidelinesPage() {
  return (
    <section className={styles.page}>
      <Link href="/connect" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#4779b4', fontSize: 13, fontWeight: 700 }}>
        <ArrowLeft size={16} /> Back to nerdlyy.tech Connect
      </Link>
      <section style={{ maxWidth: 820, margin: '32px auto', padding: 'clamp(24px,4vw,48px)', border: '1px solid #dce4ed', borderRadius: 20, background: 'var(--surface-raised,#fff)' }}>
        <ShieldCheck size={30} color="#477fbd" />
        <p style={{ margin: '18px 0 8px', color: '#6f8299', fontSize: 11, fontWeight: 800, letterSpacing: '.13em' }}>NERDLYY.TECH CONNECT</p>
        <h1 style={{ margin: 0, color: 'var(--color-navy,#172b45)', fontSize: 'clamp(28px,4vw,42px)', letterSpacing: '-.045em' }}>Community Guidelines</h1>
        <p style={{ color: '#718197', lineHeight: 1.7 }}>nerdlyy.tech Connect is a learning community. Help make it welcoming, safe and useful for every learner.</p>
        <div style={{ display: 'grid', gap: 22, marginTop: 32, color: 'var(--color-text-secondary,#53657b)', lineHeight: 1.7 }}>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>Be respectful</h2><p>Do not post profanity directed at others, personal insults, slurs, hate, discrimination, threats, sexual harassment, targeted harassment or vulgar abuse. This applies in every language, script and transliteration.</p></section>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>Keep learning constructive</h2><p>Ask clear questions, explain your reasoning, give useful feedback and disagree with ideas rather than attacking people. Sensitive words may be discussed neutrally in a genuine academic context.</p></section>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>Protect privacy</h2><p>Do not share another person's private information, credentials, personal contact details or private conversations without permission.</p></section>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>No spam or harmful files</h2><p>Avoid flooding, repetitive promotions, malicious links and files that are unsafe or unrelated to learning. Uploads remain unavailable until required security and content scanning is operational.</p></section>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>Report concerns</h2><p>Use the report control on a message if you believe it violates these guidelines. Do not abuse the reporting system. Authorized moderators review reports and may restrict accounts for repeated or serious violations.</p></section>
          <section><h2 style={{ color: 'var(--color-navy,#172b45)', fontSize: 19 }}>Moderation limitations</h2><p>Automated moderation is designed to reject abusive content before publication and to fail closed when its service is unavailable or uncertain. Automated systems are not perfect; language coverage and accuracy are evaluated and updated over time.</p></section>
        </div>
      </section>
    </section>
  );
}
