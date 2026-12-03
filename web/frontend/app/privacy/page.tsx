import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '../legal.module.css';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Nerdlyy collects, uses, stores and shares information when you use the learning platform.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>NERDLYY · PRIVACY</p>
        <h1>Privacy Policy</h1>
        <p className={styles.lede}>
          This policy explains what information Nerdlyy handles when you learn, sign in, use AI features,
          or take part in the community.
        </p>
        <p className={styles.updated}>Last updated: 3 December 2026</p>
      </header>

      <div className={styles.content}>
        <section>
          <h2>1. Who operates Nerdlyy</h2>
          <p>
            Nerdlyy is an interactive learning platform built and maintained by Faheem. In this policy,
            “Nerdlyy” means the platform and the person operating it.
          </p>
        </section>

        <section>
          <h2>2. Information we handle</h2>
          <ul>
            <li>
              <strong>Account and sign-in information:</strong> your email address, account identifier,
              display name and, if you choose, a profile image. A sign-in provider such as Google may
              return your name, email address and profile picture. Email sign-in credentials are handled
              by Supabase Auth; Nerdlyy does not receive your Google password.
            </li>
            <li>
              <strong>Profile and learning information:</strong> details you add to your profile, such as
              grade level, preferred language, biography and interests; lesson sessions and messages;
              learning paths and progress; assessment attempts and scores; and activity needed to run
              classroom, arena and community features.
            </li>
            <li>
              <strong>Information you send us:</strong> feedback or reports, the page they refer to, and
              any contact details you choose to include. Contact details in the feedback form are
              optional.
            </li>
            <li>
              <strong>Device and security information:</strong> technical request details, browser
              storage, and information used to detect abuse and protect sign-in. Infrastructure providers
              may process connection information such as IP addresses in their normal service logs. For
              guest AI limits, Nerdlyy uses a keyed, pseudonymous fingerprint derived from the request
              address in its quota record rather than storing the raw address in that record.
            </li>
          </ul>
        </section>

        <section>
          <h2>3. How we use information</h2>
          <p>
            We use information to create and secure accounts, provide lessons and AI assistance, save
            learning activity you choose to keep, operate community and competition features, respond to
            feedback, prevent abuse, and maintain the service. We do not currently run third-party
            advertising or optional analytics; see the <Link href="/cookies">Cookie Policy</Link> for
            browser-storage details.
          </p>
        </section>

        <section>
          <h2>4. AI and voice features</h2>
          <p>
            When you use an AI Teacher feature, the question or other content you submit, together with
            relevant lesson context, is sent to the AI model provider configured for that feature so it
            can generate a response. Nerdlyy can use providers such as Groq, Google Gemini, OpenAI, or a
            compatible model service depending on the feature and deployment configuration. Signed-in
            classroom messages and related session records may be saved in Nerdlyy so you can continue a
            lesson or review its history.
          </p>
          <p>
            Live voice starts only when you choose to start it and grant microphone access. While a live
            voice lesson is active, audio is streamed to Google Gemini for speech understanding and
            responses. Text transcriptions and lesson messages may be saved with the session. Do not
            include passwords, authentication codes, or information you do not want processed by the
            selected AI provider.
          </p>
        </section>

        <section>
          <h2>5. Service providers</h2>
          <p>
            Nerdlyy uses service providers to operate its features. Supabase provides authentication,
            database, storage and realtime services; Vercel hosts the website and its server routes;
            Google provides Google sign-in and Gemini live voice; and configured AI model providers
            process the prompts needed to answer AI requests. Cloudflare Turnstile may process browser
            and request signals for anti-abuse checks when that protection is enabled. These providers
            handle information under their own service terms and privacy notices.
          </p>
          <p>
            We do not publish private account details as part of ordinary sign-in. Information is shared
            with other learners only when a feature makes it visible, as described below, or when you
            choose to share it.
          </p>
        </section>

        <section>
          <h2>6. Community, arena and leaderboard visibility</h2>
          <p>
            Messages and profile details you add to shared Nerdlyy Connect spaces can be seen by other
            members of those spaces. Arena rooms show the display name and activity needed for the room.
            If you opt in to a leaderboard, your selected display name, avatar and qualifying results
            may be shown publicly on that leaderboard. You can change your profile or leaderboard choice
            in the available settings.
          </p>
        </section>

        <section>
          <h2>7. Cookies and browser storage</h2>
          <p>
            Essential session and security storage keeps sign-in and account features working. Nerdlyy
            also stores interface preferences and your cookie choice in your browser. Optional analytics
            are currently inactive. Details and controls are on the <Link href="/cookies">Cookie Policy</Link> page.
          </p>
        </section>

        <section>
          <h2>8. Retention and your requests</h2>
          <p>
            We keep information while it is needed to provide the features you use, maintain security,
            resolve disputes, and meet applicable legal requirements. You may ask us to access, correct,
            or delete information associated with your account. Some records may remain in protected
            backups or security logs for a limited period or where retention is required.
          </p>
          <p>
            To make a privacy request, use the site’s <strong>Share feedback or report a problem</strong>
            control and identify your message as a privacy request. Do not include your password or
            authentication codes. We may need to verify that a request relates to your account before
            acting on it.
          </p>
        </section>

        <section>
          <h2>9. International processing and security</h2>
          <p>
            Nerdlyy and its service providers may process information in countries other than the one
            where you live. We use technical and organizational safeguards intended to protect
            information, but no internet service can guarantee absolute security.
          </p>
        </section>

        <section>
          <h2>10. Learners under the age of consent</h2>
          <p>
            Nerdlyy is a learning service. If you are below the age at which you can consent to online
            services where you live, use Nerdlyy with a parent or legal guardian where required by law
            and by our <Link href="/terms">Terms of Service</Link>. A parent or guardian who believes a
            child provided information without required permission may contact us through the privacy
            request method above.
          </p>
        </section>

        <section>
          <h2>11. Changes to this policy</h2>
          <p>
            We will update this page when our information practices change. The date at the top shows
            when this version was last revised. If a change is material, we will provide an appropriate
            notice through Nerdlyy or ask for consent where required.
          </p>
        </section>
      </div>

      <p className={styles.back}><Link href="/">← Back to Nerdlyy</Link></p>
    </article>
  );
}
