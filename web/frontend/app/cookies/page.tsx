import { createSeoMetadata } from '../../src/lib/seo';
import Link from 'next/link';
import { CookieSettingsControl } from '../../src/components/legal/CookieSettingsControl';
import styles from '../legal.module.css';

export const metadata = createSeoMetadata({
  title: 'Cookie Policy',
  description: 'Learn how Nerdlyy uses essential session storage and manage your cookie preferences.',
  path: '/cookies',
});

export default function CookiePolicyPage() {
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>NERDLYY.TECH · PRIVACY</p>
        <h1>Cookie Policy</h1>
        <p className={styles.lede}>What browser storage nerdlyy.tech uses and how to manage your choices.</p>
        <p className={styles.updated}>Last updated: 1 December 2026</p>
      </header>
      <div className={styles.content}>
        <section><h2>1. What cookies are</h2><p>Cookies are small values that a website asks your browser to store and send back on later requests. Websites may also use browser storage such as localStorage for preferences. This policy covers both where relevant.</p></section>
        <section><h2>2. Essential session and security storage</h2><p>nerdlyy.tech and its service providers use essential session and security storage to authenticate accounts, maintain secure sessions, protect sign-in and account flows, and help prevent abuse. These functions are necessary for account and security features and cannot be switched off in the cookie controls without affecting those features.</p></section>
        <section><h2>3. Preferences and optional analytics</h2><p>Your theme, accessibility and interface preferences may be stored in your browser's localStorage; these are not advertising cookies. Optional analytics cookies are not currently active on nerdlyy.tech. If we introduce them, they will remain disabled unless you opt in through the cookie controls.</p></section>
        <section>
          <h2>4. Your choice</h2>
          <p>You can accept all categories, reject optional categories or customize your choice from the cookie notice. Your selection is stored in this browser. Clearing browser storage or using another browser or device may cause the notice to appear again. Essential session and security storage remains active.</p>
          <CookieSettingsControl />
        </section>
        <section><h2>5. Third-party services</h2><p>Authentication and abuse-prevention features may involve infrastructure providers that process technical information or set essential security/session values. Their handling of information is governed by their own terms and privacy notices as well as applicable law.</p></section>
        <section><h2>6. Contact</h2><p>For questions about privacy or cookies, use the site’s Share feedback or report a problem control. See also our <Link href="/privacy">Privacy Policy</Link> and <Link href="/terms">Terms of Service</Link>.</p></section>
      </div>
      <p className={styles.back}><Link href="/">← Back to nerdlyy.tech</Link></p>
    </article>
  );
}
