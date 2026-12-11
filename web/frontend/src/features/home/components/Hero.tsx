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
          <p className={styles.eyebrow}>Physics · Mathematics · Computer Science · Python</p>

          <h1 id="hero-title" className={styles.title}>
            Ask Teacher. See ideas take shape.
          </h1>

          <p className={styles.lede}>
            Explore Physics, Mathematics, Computer Science and Python through visual explanations,
            worked examples, interactive labs and hands-on coding—all in one learning space.
          </p>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Open the classroom
            </ButtonLink>
            <ButtonLink to="/signup" variant="secondary" size="lg">
              Create account
            </ButtonLink>
            <ButtonLink to="/about#teacher" variant="ghost" size="lg">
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
