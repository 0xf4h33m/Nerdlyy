import { createSeoMetadata } from '../../src/lib/seo';
import Link from 'next/link';
import styles from '../legal.module.css';

export const metadata = createSeoMetadata({
  title: 'Terms of Service',
  description: 'The terms that govern use of the Nerdlyy interactive learning platform.',
  path: '/terms',
});

export default function TermsPage() {
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Nerdlyy · LEGAL</p>
        <h1>Terms of Service</h1>
        <p className={styles.lede}>The ground rules for using Nerdlyy, its learning tools and community features.</p>
        <p className={styles.updated}>Effective date: 10 December 2026 · Version 2026-12-10</p>
      </header>
      <div className={styles.content}>
        <section><h2>1. Agreement to these terms</h2><p>By accessing or using Nerdlyy, you agree to these Terms of Service. If you create an account, you must confirm that you have read and agree to them. If you do not agree, do not create an account or use account-only features.</p></section>
        <section><h2>2. Who may use Nerdlyy</h2><p>You must be legally able to agree to these terms where you live. If you are under the age at which you can provide consent to online services in your jurisdiction, use Nerdlyy only with the involvement and permission of a parent or legal guardian where required. Do not provide information that you are not authorised to share.</p></section>
        <section><h2>3. Your account</h2><ul><li>Provide accurate account information and keep your sign-in credentials secure.</li><li>You are responsible for activity carried out through your account, except where applicable law says otherwise.</li><li>Do not impersonate another person, share accounts in a way that compromises security, or attempt to access another user's account.</li><li>Tell us promptly if you believe your account has been compromised.</li></ul></section>
        <section><h2>4. Acceptable use</h2><p>Use Nerdlyy for lawful learning and collaboration. You must not:</p><ul><li>Break the law, infringe intellectual-property or privacy rights, harass others, or distribute harmful or abusive content.</li><li>Request, create, alter, upload, post or distribute private nude, sexually explicit or intimate imagery of a person without that person's explicit consent, including AI-generated or manipulated non-consensual intimate imagery (NCII) or intimate deepfakes. Do not use Nerdlyy, Google APIs or any connected AI service for that purpose.</li><li>Attempt to bypass authentication, moderation, rate limits, security checks, competition rules or access controls.</li><li>Exploit vulnerabilities, disrupt the service, overload systems, scrape private information or interfere with other learners.</li><li>Use the IDE, playground or code tools to create, distribute or execute malware or to attack systems without authorisation.</li><li>Manipulate scores, rankings, challenge results, identities or other competitive records.</li></ul></section>
        <section><h2>5. Learning content and AI-generated assistance</h2><p>Nerdlyy provides educational material, interactive activities and AI-assisted explanations. AI output can be incomplete, inaccurate or out of date. Treat it as learning assistance, verify important information and do not rely on it as professional, legal, medical, financial or other specialist advice. You remain responsible for how you use generated suggestions and code.</p><p>Nerdlyy does not offer image-generation, nudification or intimate-image editing features. Google APIs used by Nerdlyy are not used to create, alter or distribute AI-generated non-consensual intimate imagery. Requests or attempts to use the service for that purpose are prohibited and may be removed or reported where appropriate.</p></section>
        <section><h2>6. Your content</h2><p>You retain rights you hold in content you submit, subject to rights already granted to others. You give Nerdlyy permission to host, process, display and transmit that content only as reasonably needed to operate, secure and improve the features you choose to use. Do not upload material you do not have permission to share or sensitive information that is not needed for learning.</p></section>
        <section><h2>7. Nerdlyy materials</h2><p>The Nerdlyy name, branding, interface, software and platform materials are protected by applicable intellectual-property laws. These terms do not transfer ownership to you. You may use the service for its intended educational purpose, but may not copy, resell, redistribute or commercially exploit platform materials except where we have expressly permitted it or the law allows it.</p></section>
        <section><h2>8. Community, challenges and moderation</h2><p>Community spaces and competitions may have additional guidelines or rules shown within those features. Follow them as well as these terms. We may remove content, restrict feature access, suspend or terminate accounts when reasonably necessary to protect learners, enforce these terms, respond to abuse or comply with law. Where practical, we will provide an explanation and an appropriate way to contact us.</p></section>
        <section><h2>9. Availability and changes</h2><p>We may update, suspend or discontinue parts of Nerdlyy, including experimental or beta features. We aim to keep the service available and secure, but do not promise uninterrupted or error-free operation. We may update these terms; material changes will be reflected on this page with a revised effective date or version. Where required, we will ask you to accept the updated terms before continued account use.</p></section>
        <section><h2>10. Privacy and cookies</h2><p>Our use of account and learning information is described in the <Link href="/privacy">Privacy Policy</Link>. Browser storage and cookie choices are described in the <Link href="/cookies">Cookie Policy</Link>. Essential session and security storage is needed to provide account features. Optional analytics are not currently active. You can review or change your cookie preferences using the cookie controls on the site.</p></section>
        <section><h2>11. Disclaimers and liability</h2><p>To the extent permitted by applicable law, Nerdlyy is provided on an “as available” basis and we do not guarantee that every lesson, AI response, simulation or result will be accurate or uninterrupted. Nothing in these terms excludes rights or remedies that cannot legally be excluded, or limits liability where doing so would be unlawful.</p></section>
        <section><h2>12. Contact</h2><p>For questions about these terms, use the <Link href="/about">contact and feedback options on Nerdlyy</Link>. Please do not send passwords, authentication codes or other secrets in a support message.</p></section>
      </div>
      <p className={styles.back}><Link href="/">← Back to Nerdlyy</Link></p>
    </article>
  );
}
