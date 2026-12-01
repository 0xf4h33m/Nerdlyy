import { ArrowRight } from 'lucide-react';
import { brandAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>Physics · Mathematics · Computer science</p>

          <h1 id="hero-title" className={styles.title}>
            Ask a question. Teacher draws the answer.
          </h1>

          <p className={styles.lede}>
            Teacher is Nerdlyy’s robotic teacher. Ask in the 3D classroom and Teacher explains the idea on a
            wall-sized board, then points you to a lab, a practice set, or a coding challenge.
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
            <li>Live visual board</li>
            <li>Saved lessons</li>
          </ul>
        </div>

        <div className={styles.stage}>
          <img
            className={styles.teacher}
            src={brandAssets.teacherCutout.src}
            alt={brandAssets.teacherCutout.alt}
            width={brandAssets.teacherCutout.width}
            height={brandAssets.teacherCutout.height}
            fetchPriority="high"
            decoding="async"
          />
          <p className={styles.nameplate}>
            <span className={styles.name}>Teacher</span>
            <span className={styles.role}>Robotic teacher</span>
          </p>
        </div>
      </div>
    </section>
  );
}
