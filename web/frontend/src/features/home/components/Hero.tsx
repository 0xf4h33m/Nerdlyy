import { ArrowRight } from 'lucide-react';
import { brandAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.brandName}>Nerdlyy</p>
          <p className={styles.eyebrow}>Physics · Mathematics · Computer science · Python</p>

          <h1 id="hero-title" className={styles.title}>
            Ask a question. Teacher draws the answer.
          </h1>

          <p className={styles.lede}>
            Nerdlyy is an interactive learning platform for Physics, Mathematics, Computer Science and Python.
            Explore structured lessons, ask questions in the AI-assisted 3D classroom, run interactive labs,
            practise with assessments, and build with coding tools and challenges.
          </p>
          <p className={styles.publicNote}>
            This product overview is available without signing in. An account is used for personal progress,
            saved learning activity and other account-based features.
          </p>
          <p className={styles.safetyNote}>
            Google APIs are not used to create, alter or distribute AI-generated non-consensual intimate imagery (NCII).
          </p>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Open the classroom
            </ButtonLink>
            <ButtonLink to="/about#teacher" variant="secondary" size="lg">
              About Teacher
            </ButtonLink>
          </div>

          <ul className={styles.meta} aria-label="What the classroom includes">
            <li>3D teaching room</li>
            <li>Worked examples on the board</li>
            <li>Saved lessons when you sign in</li>
          </ul>
        </div>

        <div className={styles.stage}>
          <img
            className={styles.teacher}
            src={brandAssets.teacherCutout.src}
            alt="Teacher, Nerdlyy's AI classroom tutor"
            width={brandAssets.teacherCutout.width}
            height={brandAssets.teacherCutout.height}
            fetchPriority="high"
            decoding="async"
          />
          <p className={styles.nameplate}>
            <span className={styles.name}>Teacher</span>
            <span className={styles.role}>3D classroom tutor</span>
          </p>
        </div>
      </div>
    </section>
  );
}
