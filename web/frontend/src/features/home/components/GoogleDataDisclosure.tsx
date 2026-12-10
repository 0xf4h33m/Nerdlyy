import Link from 'next/link';
import styles from './GoogleDataDisclosure.module.css';

export function GoogleDataDisclosure() {
  return (
    <section className={styles.section} aria-labelledby="google-data-title">
      <div className={styles.inner}>
        <div className={styles.heading}>
          <p className={styles.kicker}>Privacy and responsible AI</p>
          <h2 id="google-data-title" className={styles.title}>Clear about sign-in and AI.</h2>
          <p className={styles.intro}>
            Nerdlyy is an independently developed learning platform for Physics, Mathematics,
            Computer Science and Python. It provides structured lessons, an AI-assisted teaching
            classroom, interactive labs, coding tools and optional learning communities.
          </p>
        </div>

        <div className={styles.details}>
          <article className={styles.detail}>
            <h3>Google sign-in</h3>
            <p>
              If you choose Continue with Google, Nerdlyy requests only the OpenID Connect
              <code>openid</code>, <code>email</code> and <code>profile</code> scopes. Supabase Auth
              uses the Google account identifier, email address, name and profile picture
              (where available) to create or sign in to your Nerdlyy account and show your
              account identity. This sign-in does not give Nerdlyy access to Gmail, Drive,
              Calendar, Contacts or YouTube.
            </p>
          </article>

          <article className={styles.detail}>
            <h3>Google Gemini for learning</h3>
            <p>
              When an AI feature uses Google Gemini, the question or other content you submit and
              the relevant learning context are sent to Gemini to generate the educational
              response. Optional live voice sends audio during the session after you start it
              and grant microphone permission. Your Google sign-in profile is not added to AI
              prompts just because you signed in.
            </p>
          </article>

          <article className={styles.detail}>
            <h3>No AI-generated non-consensual intimate imagery</h3>
            <p>
              Nerdlyy does not provide image-generation, nudification or intimate-image editing
              features. We do not use Google APIs to create, alter or distribute AI-generated
              non-consensual intimate imagery (NCII). Our Terms prohibit requesting, creating,
              manipulating or sharing intimate imagery of an identifiable person without
              their explicit consent.
            </p>
          </article>
        </div>

        <nav className={styles.links} aria-label="Privacy and legal information">
          <Link href="/privacy">Read the Privacy Policy</Link>
          <Link href="/terms">Read the Terms of Service</Link>
        </nav>
      </div>
    </section>
  );
}
