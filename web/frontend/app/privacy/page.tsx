import { createSeoMetadata } from '../../src/lib/seo';
import Link from 'next/link';
import styles from '../legal.module.css';

export const metadata = createSeoMetadata({
  title: 'Privacy Policy',
  description: 'Read how Nerdlyy collects, uses, stores, protects and shares account, Google sign-in, learning and AI interaction data.',
  path: '/privacy',
});

export default function PrivacyPolicyPage() {
  return (
    <article className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Nerdlyy · PRIVACY</p>
        <h1>Privacy Policy</h1>
        <p className={styles.lede}>
          This Privacy Policy describes how Nerdlyy handles personal information when you visit
          Nerdlyy, create an account, sign in with a third-party provider, learn with AI,
          use coding tools, or participate in community features.
        </p>
        <p className={styles.updated}>Last updated: 10 December 2026</p>
      </header>

      <div className={styles.content}>
        <section aria-labelledby="google-data-summary">
          <h2 id="google-data-summary">Google data at a glance</h2>
          <p>
            Google sign-in is optional. When you choose it, Nerdlyy requests only the OpenID
            Connect <code>openid</code>, <code>email</code> and <code>profile</code> scopes.
            Supabase Auth receives the Google account identifier and, where available, your
            email address, email-verification status, name and profile-picture URL. It uses
            those details to create or authenticate your Nerdlyy account, link the sign-in to
            the correct account and display your account name or avatar.
          </p>
          <p>
            Nerdlyy does not use this sign-in permission to read Gmail, Drive, Calendar,
            Contacts, Photos or YouTube. Google sign-in profile data is not automatically
            added to AI prompts, is not sold or used for advertising, and is not used to train
            generalized AI/ML models. Supabase Auth stores the identity with your Nerdlyy
            account; the retention and deletion process is described below.
          </p>
          <p>
            Separately, when an AI feature routes your request to Google Gemini, the question,
            content and relevant lesson context you submit are sent to Gemini to produce the
            educational response. During an optional live voice session, audio is also sent
            to Gemini after you start the session and grant microphone permission. This is
            learner-submitted feature content, not Google sign-in profile data.
          </p>
          <p>
            Nerdlyy does not provide image-generation, nudification or intimate-image editing
            features, and does not use Google APIs to create, alter or distribute AI-generated
            non-consensual intimate imagery (NCII). Our <Link href="/terms">Terms of Service</Link>
            prohibit that misuse.
          </p>
          <p>
            For access, correction or deletion requests, contact
            <a href="mailto:0xf4h33m@gmail.com?subject=Nerdlyy%20Google%20data%20request"> 0xf4h33m@gmail.com</a>.
            The full disclosures about data collection, use, storage, sharing, safeguards and
            retention are set out in the sections below.
          </p>
        </section>

        <section>
          <h2>1. Who we are and how to contact us</h2>
          <p>
            Nerdlyy is an independently developed educational web application operated by Faheem
            (“we”, “us” or “Nerdlyy”). Nerdlyy provides interactive learning content, an AI teaching
            experience, coding and Python tools, assessments, learning progress, and optional
            community and competition features. This policy applies to the Nerdlyy website and
            services at <strong>https://nerdlyy.tech</strong>.
          </p>
          <p>
            For privacy questions, access requests, corrections or deletion requests, email
            <a href="mailto:0xf4h33m@gmail.com"> 0xf4h33m@gmail.com</a>. Include “Nerdlyy privacy
            request” in the subject and tell us which account or information your request concerns.
            Do not send your password, authentication codes or other secrets.
          </p>
        </section>

        <section>
          <h2>2. Information we collect or receive</h2>
          <p>Depending on the features you use, Nerdlyy may process the following categories:</p>
          <ul>
            <li>
              <strong>Account and identity data:</strong> email address, internal account ID,
              display name, account creation and sign-in status, authentication provider, and
              profile image or avatar. If you use email/password sign-in, Supabase Auth handles
              the authentication credentials; Nerdlyy does not receive your Google password.
            </li>
            <li>
              <strong>Google account data:</strong> when you choose “Continue with Google”, Google
              provides basic OpenID Connect profile information used to authenticate you and
              associate the sign-in with your Nerdlyy account. This can include your Google
              account's stable subject identifier, name, email address, email-verification status
              and profile-picture URL, where supplied by Google. We use this information to
              identify the account, create or sign you in, and display your name, email or avatar
              in account-related parts of Nerdlyy. We do not request access to Gmail, Google Drive,
              Google Calendar, Google Contacts, YouTube or other Google content through this
              sign-in flow.
            </li>
            <li>
              <strong>Other sign-in provider data:</strong> if you choose GitHub, Facebook or
              Discord, the selected provider may return the basic identity information needed for
              sign-in, such as a provider account ID, email address, display name and avatar,
              subject to that provider's permissions and response.
            </li>
            <li>
              <strong>Profile information:</strong> information you choose to add, such as a
              biography, grade or learning level, language, interests, profile image and learning
              preferences.
            </li>
            <li>
              <strong>Learning and activity data:</strong> lessons and learning paths you open,
              lesson messages and session context, saved progress, assessment answers and results,
              quiz attempts, preferences, and activity required to provide classroom, coding,
              Python, Arena, leaderboard and community features.
            </li>
            <li>
              <strong>Content you submit:</strong> questions, prompts, voice-session content,
              code and inputs entered into learning tools, messages posted in shared spaces,
              uploaded images, feedback, support requests and reports.
            </li>
            <li>
              <strong>Security and technical data:</strong> IP address and connection information
              processed by hosting, authentication and security providers; browser and device
              characteristics; request timestamps; session and cookie identifiers; and signals
              used for fraud, abuse, rate-limit and CAPTCHA checks. For guest AI quota accounting,
              Nerdlyy uses a keyed pseudonymous value derived from the request address rather than
              putting the raw address in that quota record. Infrastructure providers may still
              process IP addresses in their own service and security logs.
            </li>
            <li>
              <strong>Consent and legal records:</strong> your acceptance of the Terms of Service,
              the terms version and timestamp, cookie preferences, and records needed to honor
              privacy or support requests.
            </li>
          </ul>
          <p>
            We receive information directly from you, from the sign-in provider you select, and
            automatically from the browser and infrastructure involved in delivering the service.
            You can choose not to provide optional profile details, but some account or feature
            information is necessary for the service to work.
          </p>
        </section>

        <section>
          <h2>3. How we use information</h2>
          <ul>
            <li>To create, authenticate and maintain your account and secure your sessions.</li>
            <li>To display your account name and profile image and apply your saved preferences.</li>
            <li>To provide lessons, AI explanations, voice interaction, coding tools and educational content you request.</li>
            <li>To save learning progress, lesson history, assessment attempts and results when those features are used.</li>
            <li>To operate community messages, Arena rooms, challenges and leaderboards according to their visibility settings.</li>
            <li>To respond to feedback, support requests, privacy requests and reports.</li>
            <li>To detect abuse, protect accounts, enforce platform rules, debug errors and maintain service reliability.</li>
            <li>To comply with legal obligations and protect the rights, safety and security of learners and Nerdlyy.</li>
          </ul>
          <p>
            We do not sell personal information. We do not use Google user data for advertising,
            targeted advertising, credit decisions, data-broker activity, or to build advertising
            profiles. We do not use Google user data to train or improve generalized artificial
            intelligence or machine-learning models.
          </p>
        </section>

        <section>
          <h2>4. Google user data: access, use and limitations</h2>
          <p>
            Google sign-in is an optional authentication method. Nerdlyy requests only the OpenID
            Connect <code>openid</code>, <code>email</code> and <code>profile</code> scopes. When you
            select it, Google returns the basic identity information covered by those scopes: a
            stable Google account identifier and, where available, your name, email address, email
            verification status and profile-picture URL. Nerdlyy uses these details to authenticate
            you, link the provider identity to your Nerdlyy account, prevent duplicate or mistaken
            account associations, and show your account identity inside the service.
          </p>
          <p>
            Supabase Auth processes the OAuth sign-in and stores the provider identity and basic
            profile attributes associated with your Nerdlyy account in its authentication records.
            Nerdlyy does not use the Google sign-in authorization to call other Google APIs, and
            does not request permission to read Gmail, Drive files, Calendar events, Contacts,
            photos or other Google-service content. The sign-in flow is limited to authentication
            and basic account identity.
          </p>
          <p>
            Nerdlyy does not read or access the contents of your Gmail messages, Drive files,
            Calendar events, Contacts, photos or other Google services through the Google sign-in
            feature. We do not ask for those permissions. We do not sell, rent, license or disclose
            Google user data to advertisers, data brokers or information resellers. We do not use
            Google user data to personalize advertisements, target advertising, create unrelated
            profiles, or train generalized AI/ML models.
          </p>
          <p>
            Google identity information is not automatically inserted into AI prompts. AI features
            receive the question, code, voice content or other material you actively submit, plus
            the relevant learning context needed to answer. If you choose to type personal or
            Google-account information into an AI prompt or shared message yourself, that content
            is handled as user-submitted content under the relevant sections of this policy.
          </p>
        </section>

        <section>
          <h2>5. Detailed Google sign-in data lifecycle</h2>
          <p>
            This section explains exactly what happens to Google information when a learner
            chooses Google sign-in on Nerdlyy. Google sign-in is optional. If you do not choose
            Google, this Google-specific processing does not take place.
          </p>
          <h3>What Nerdlyy requests and receives</h3>
          <p>
            The authorization request asks for only these OpenID Connect scopes:
            <code>openid</code>, <code>email</code> and <code>profile</code>. From the Google
            identity response, Supabase Auth can receive the Google account's unique subject
            identifier, email address, email-verification status, name and profile-picture URL,
            where Google provides them. The profile scope can return additional basic profile
            claims; Nerdlyy uses the name and picture for account presentation and does not use
            unrelated profile attributes to build a separate profile about you. Nerdlyy does not
            request Gmail, Drive, Calendar, Contacts, Photos, YouTube or other Google API scopes.
          </p>
          <h3>Why each item is used</h3>
          <ul>
            <li><strong>Google subject identifier:</strong> lets Supabase Auth identify the same Google account on later sign-ins and associate it with the correct Nerdlyy account.</li>
            <li><strong>Email address and verification status:</strong> identify the account, support account creation and sign-in, and help prevent mistaken account associations.</li>
            <li><strong>Name:</strong> pre-fills or supplies the account display name where a learner has not chosen a different Nerdlyy name.</li>
            <li><strong>Profile-picture URL:</strong> supplies an account avatar where a learner has not uploaded or selected a different Nerdlyy image.</li>
          </ul>
          <h3>Where Google sign-in data is stored</h3>
          <p>
            Supabase Auth is Nerdlyy's authentication service. It stores the provider identity
            and the profile information returned during sign-in in the Supabase Auth user and
            linked identity records for the Nerdlyy account. The email address is kept with the
            authentication account; provider profile attributes are kept as authentication
            metadata. Supabase Auth also manages the authorization and session information
            needed to complete and maintain sign-in. Nerdlyy does not create a separate Google
            data warehouse or copy the Google account's Gmail, Drive or other Google content.
          </p>
          <p>
            For the Connect directory, a database trigger copies only the selected display name
            and HTTPS profile-picture URL into the separate
            <code>nerdlyy_connect_profile_cards</code> record. It does not copy the Google email
            address or Google subject identifier into that public-facing card. If you later
            change your Nerdlyy profile name or avatar, the card uses the applicable Nerdlyy
            profile values.
          </p>
          <h3>Who receives Google sign-in data</h3>
          <ul>
            <li><strong>Supabase:</strong> receives and processes the Google authorization response as Nerdlyy's authentication provider, stores the account identity described above, and manages the sign-in session.</li>
            <li><strong>Nerdlyy's hosting provider, Vercel:</strong> serves the sign-in and callback routes and processes the requests and session cookies required to complete authentication. Nerdlyy does not send the Google profile to Vercel for advertising.</li>
            <li><strong>Other signed-in Nerdlyy learners:</strong> can see the display name and avatar placed on a Connect profile card when using the signed-in Connect directory. The email address and Google subject identifier are not shown on that card. Your name or avatar may also appear in a room, leaderboard or other feature when that feature displays your Nerdlyy profile.</li>
          </ul>
          <p>
            Google receives the authorization request and processes the sign-in under Google's
            own privacy terms. Apart from the service providers described above and the limited
            profile fields displayed in Nerdlyy's signed-in social features, Nerdlyy does not
            sell, rent, license or disclose Google sign-in data to advertisers, data brokers or
            information resellers. We do not use Google sign-in data for targeted advertising,
            advertising profiles or generalized AI/ML model training. Nerdlyy's use and transfer
            of information received from Google through sign-in is limited to the purposes
            described here and follows the Google API Services User Data Policy, including its
            Limited Use requirements. Read the
            <a href="https://developers.google.com/terms">Google APIs Terms of Service</a> and
            the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>.
          </p>
          <h3>How Google sign-in data is protected</h3>
          <p>
            The sign-in and callback use HTTPS. Authentication is handled by Supabase Auth rather
            than by collecting your Google password. Nerdlyy's database permissions restrict
            access to authentication records; the Connect directory exposes a separate,
            deliberately limited profile-card record to signed-in learners, not the underlying
            authentication record. Server credentials are kept in server-side configuration and
            are not included in the public website bundle. Access to account data is limited by
            the authentication, authorization and database access controls used by Nerdlyy and
            its providers. No internet service can promise absolute security.
          </p>
          <h3>How long Google sign-in data is kept and how to delete it</h3>
          <p>
            Google identity data remains in the Supabase Auth account and linked identity record
            while the Nerdlyy account is active and needed for sign-in. The Connect profile card
            remains while the account and related profile are active. When we complete a
            verified account-deletion request, we delete the Nerdlyy authentication account;
            the linked provider identity is removed with that account, and the Connect profile
            card is configured to be deleted with its account record. Limited security, abuse
            prevention, legal or backup records may remain for the periods described in the
            retention section of this policy.
          </p>
          <p>
            To request access to, correction of, or deletion of your Google-derived account
            information, email
            <a href="mailto:0xf4h33m@gmail.com?subject=Nerdlyy%20Google%20data%20request"> 0xf4h33m@gmail.com</a>
            with the subject “Nerdlyy Google data request”. We will verify that you control the
            account before disclosing or deleting account information. Removing Nerdlyy from
            your Google Account's third-party connections stops future authorization through
            that connection; it does not itself delete the Nerdlyy account or the identity
            record already held by Supabase Auth.
          </p>
        </section>

        <section>
          <h2>6. AI, classroom and voice processing</h2>
          <h3>Google Gemini educational AI requests</h3>
          <p>
            Nerdlyy's classroom and other educational AI features may route a question to the
            Google Gemini API through Google's Generative Language service. When Gemini is
            selected, the request can include the text you submit, code or other content you
            attach, and the conversation or lesson context needed to answer. Gemini processes
            that material to generate the educational response, which is returned to the
            Nerdlyy feature you are using. If a configured fallback provider is used because
            Gemini is unavailable, that provider receives the request content needed to produce
            the response instead.
          </p>
          <p>
            This is separate from Google Sign-In. Your Google account identifier, email address,
            name and profile-picture URL received during sign-in are not automatically inserted
            into Gemini prompts. Gemini receives the question and other learning content you
            actively submit, together with the relevant lesson context.
          </p>
          <h3>How Google handles Gemini API prompts and responses</h3>
          <p>
            Google's Gemini API Additional Terms distinguish between Paid Services and Unpaid
            Services. For Paid Services, Google says prompts and responses are not used to improve
            Google products, but may be logged for a limited period to detect and prevent policy
            violations, maintain service safety and security, or meet legal or regulatory
            requirements. For Unpaid Services, Google says submitted content and generated
            responses may be used to provide, improve and develop Google products and machine
            learning technologies, and human reviewers may read, annotate and process API inputs
            and outputs for quality and product improvement. The terms that apply depend on the
            billing status and configuration of the Google Cloud project used for the request.
            Do not submit sensitive, confidential or personal information to an Unpaid Gemini API
            service. See Google's
            <a href="https://ai.google.dev/gemini-api/terms">Gemini API Additional Terms</a>
            for the current conditions.
          </p>
          <p>
            Google may also retain or log Gemini API prompts and responses for the limited
            purposes described in the terms that apply to the service. Google's API logging
            documentation describes separate controls for supported logs; the exact settings
            depend on the Google Cloud project configuration. Nerdlyy's own retention of saved
            lesson questions, responses and related messages is described in the Data Retention
            section below. See
            <a href="https://ai.google.dev/gemini-api/docs/logs-policy">Gemini API data logging documentation</a>.
          </p>
          <h3>Live voice</h3>
          <p>
            Live voice is optional and starts only after you choose to start the feature and grant
            microphone permission. During an active live voice session, audio and the conversation
            content needed for the session are sent to Google Gemini Live for speech understanding
            and response generation. Text transcriptions and related lesson messages may be saved
            with the lesson session so that the feature can display or continue the conversation.
            You can stop the live voice session and revoke microphone permission through your
            browser. Gemini Live is a Google generative AI service and the applicable Gemini API
            terms and data-handling conditions described above also apply.
          </p>
          <h3>Image generation and non-consensual intimate imagery</h3>
          <p>
            Nerdlyy provides educational text, voice, coding and interactive-learning features.
            It does not provide image-generation, nudification or intimate-image editing tools,
            and does not use Google APIs or Gemini to create, alter or distribute non-consensual
            intimate imagery (NCII), including AI-generated intimate deepfakes. Requests to
            create, alter, upload or share intimate imagery of a person without that person's
            consent are prohibited by our <Link href="/terms">Terms of Service</Link>. Google's
            <a href="https://policies.google.com/terms/generative-ai/use-policy">Generative AI Prohibited Use Policy</a>
            also prohibits using its generative AI services to facilitate NCII.
          </p>
          <h3>Other AI providers and response handling</h3>
          <p>
            Depending on the feature and deployment configuration, other AI providers may include
            Groq or OpenAI. The provider selected for a request processes the submitted material
            to generate the requested response and may process associated technical request
            information under its own applicable terms and privacy notices. When a feature saves
            a lesson, the question, response, related lesson messages and (where applicable) text
            transcription may be stored with that lesson session so it can be displayed or
            continued later.
          </p>
          <p>
            Do not submit passwords, authentication codes, payment information, confidential
            documents or other sensitive information that is not needed for learning. AI
            responses can be inaccurate. Review generated explanations and code before relying
            on or running them.
          </p>
        </section>

        <section>
          <h2>7. When and with whom information is shared</h2>
          <p>
            We share information only as reasonably necessary to provide, secure and support the
            features you use, to follow your instructions, or to meet legal requirements. The
            categories of recipients include:
          </p>
          <ul>
            <li>
              <strong>Supabase:</strong> authentication, account identity, database records,
              profile and uploaded content storage, and realtime features. Supabase processes
              Google sign-in identity data as part of the authentication flow and account
              management.
            </li>
            <li>
              <strong>Vercel:</strong> website hosting, server-side application routes, delivery
              and infrastructure security. Requests to Nerdlyy may be processed through Vercel's
              hosting infrastructure.
            </li>
            <li>
              <strong>Google:</strong> Google provides the sign-in service when you choose Google
              and may process educational AI requests or live voice content through Gemini when
              those features are configured to use Gemini and you actively submit a request.
            </li>
            <li>
              <strong>AI model providers:</strong> the configured provider receives the prompt,
              code, voice-derived content or relevant lesson context needed to generate the
              response requested by you.
            </li>
            <li>
              <strong>Cloudflare:</strong> Turnstile may process browser, device and request
              signals to verify that sign-in or other protected requests are not automated abuse.
            </li>
            <li>
              <strong>Other users:</strong> information is visible to other learners when you
              choose to post it in a shared community space, join an Arena room, or participate
              in a leaderboard or competition. The display name, avatar, messages and results
              shown depend on the feature and your settings.
            </li>
          </ul>
          <p>
            Service providers process information on our behalf or as part of the service they
            provide, under their own applicable terms and privacy notices. We do not authorize
            providers to use Google user data for advertising or to train generalized AI/ML
            models. We may also disclose limited information if required by law or if reasonably
            necessary to protect users, the service or legal rights. We do not otherwise disclose
            Google user data to third parties.
          </p>
        </section>

        <section>
          <h2>8. Community, Arena and public visibility</h2>
          <p>
            Nerdlyy includes features where some information is intentionally shared. Messages
            you post in Nerdlyy Connect spaces can be read by members who have access to those
            spaces. Arena participants may see your display name, avatar and activity needed to
            participate in a room. Leaderboards may show your selected display name, avatar and
            qualifying scores or results. Information shared in these spaces may be copied,
            screenshotted or otherwise retained by people who can view it. Do not post information
            you want to keep private.
          </p>
        </section>

        <section>
          <h2>9. Cookies and local browser storage</h2>
          <p>
            Nerdlyy and its authentication or security providers use essential cookies and browser
            storage to maintain sign-in sessions, protect account flows and provide requested
            account features. Nerdlyy may also store your theme, accessibility and interface
            preferences and your cookie choice in local browser storage. Optional analytics are
            currently inactive. More detail and the available preference controls are provided in
            our <Link href="/cookies">Cookie Policy</Link>.
          </p>
        </section>

        <section>
          <h2>10. Data retention</h2>
          <p>
            We keep account identity information for as long as your Nerdlyy account remains
            active and as needed to provide sign-in and account features. Learning history,
            messages, profile details, uploaded content and assessment records are retained while
            they are needed for the feature, while your account remains active, or until they are
            deleted through available controls or following a verified request. Security records,
            abuse-prevention records and technical logs are kept only for the period reasonably
            needed for security, troubleshooting, dispute handling and legal compliance.
          </p>
          <p>
            When information is no longer needed, we delete it or remove its direct association
            with your account where appropriate. Some copies may remain temporarily in encrypted
            or access-restricted backups and provider-managed logs until those systems rotate or
            delete them under their retention schedules. Information may be retained longer when
            required by law or needed to establish, exercise or defend legal claims.
          </p>
        </section>

        <section>
          <h2>11. Access, correction, deletion and account choices</h2>
          <p>
            You may request a copy of personal information associated with your account, ask us
            to correct inaccurate details, or request deletion of your account and associated
            personal information. Email
            <a href="mailto:0xf4h33m@gmail.com?subject=Nerdlyy%20privacy%20request"> 0xf4h33m@gmail.com</a>
            with “Nerdlyy privacy request” in the subject. Tell us the account email address and
            whether you are requesting access, correction or deletion. We may ask for reasonable
            verification before acting so that another person cannot access or delete your
            information. We will respond within the time required by applicable law.
          </p>
          <p>
            You can also update profile details and available preferences in Nerdlyy settings.
            You can stop using an optional feature at any time. To stop Google sign-in, remove
            Nerdlyy from your Google Account's third-party connections; this stops future use of
            that Google authorization but does not by itself delete your Nerdlyy account or
            information already stored in it. Send us a separate account deletion request if you
            want that information deleted.
          </p>
        </section>

        <section>
          <h2>12. Security safeguards</h2>
          <p>
            We use safeguards intended to protect information, including HTTPS for data in
            transit, managed authentication, secure session cookies, access controls, server-side
            handling of private credentials, and database permissions intended to restrict access
            to account data. We limit access to information to what is needed to operate and
            maintain Nerdlyy. Our service providers also maintain security controls for the
            infrastructure they operate. No website, transmission or storage system can be
            guaranteed completely secure.
          </p>
        </section>

        <section>
          <h2>13. International processing</h2>
          <p>
            Nerdlyy and its service providers may process or store information in countries other
            than the country where you live. Those countries may have different data-protection
            laws. Where required, we take steps intended to ensure that international processing
            is subject to appropriate safeguards.
          </p>
        </section>

        <section>
          <h2>14. Children and learners</h2>
          <p>
            Nerdlyy is an educational service and may be used by school-age learners. If you are
            below the age at which you may consent to online services in your location, use
            Nerdlyy with parent or legal-guardian involvement and permission where required by
            law. A parent or guardian who believes a child has provided personal information
            without required permission can contact us at
            <a href="mailto:0xf4h33m@gmail.com"> 0xf4h33m@gmail.com</a> and request review or
            deletion. We will take reasonable steps to verify and address the request.
          </p>
        </section>

        <section>
          <h2>15. Changes to this policy</h2>
          <p>
            We may update this policy when Nerdlyy's features, providers or data practices
            change. The “Last updated” date at the top identifies the current version. If a
            material change affects how personal information or Google user data is handled, we
            will provide an appropriate notice in the service and obtain consent where required
            by law.
          </p>
        </section>

        <section>
          <h2>16. Related policies</h2>
          <p>
            Read our <Link href="/cookies">Cookie Policy</Link> for browser storage and cookie
            preferences and our <Link href="/terms">Terms of Service</Link> for the rules that
            govern use of Nerdlyy.
          </p>
        </section>
      </div>

      <p className={styles.back}><Link href="/">← Back to Nerdlyy</Link></p>
    </article>
  );
}
