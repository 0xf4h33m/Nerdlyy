import { ArrowRight } from 'lucide-react';
import { brandAssets, uiAssets } from '../../../assets/assetRegistry';
import { homeFeatureAssets } from '../../../assets/generated/feature-assets/homeAssets.generated';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <img className={styles.heroBackdrop} src={homeFeatureAssets.heroBackdrop} alt="" aria-hidden="true" />
      <img className={styles.dotCloud} src={uiAssets.backgrounds.dotCloud} alt="" aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            A different kind of learning space
          </p>

          <h1 id="hero-title" className={styles.title}>
            <span className={styles.line}>The moment it clicks,</span>
            <span className={styles.line}>
              <span className={styles.accent}>everything opens up.</span>
            </span>
          </h1>

          <p className={styles.lede}>
            Meet Teacher, then take the idea further: explore a concept, test it in a lab, build with code, and share what you discover.
          </p>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Start learning
            </ButtonLink>
            <ButtonLink to="/about#teacher" variant="secondary" size="lg">
              Meet Teacher
            </ButtonLink>
          </div>

          <ul className={styles.meta} aria-label="Teaching approach">
            <li>Learn by exploring</li>
            <li>Build by doing</li>
            <li>Grow together</li>
          </ul>
        </div>

        <div className={styles.stage}>
          <div className={styles.wash} aria-hidden="true" />
          <img className={styles.brandHalo} src={uiAssets.vfx.glowHalo} alt="" aria-hidden="true" />
          <img className={styles.heroBurst} src={uiAssets.vfx.heroBurst} alt="" aria-hidden="true" />
          <img className={styles.floatingSparkle} src={uiAssets.animations.floatingSparkle} alt="" aria-hidden="true" />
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
            <span className={styles.role}>Teaching companion</span>
          </p>
        </div>
      </div>
    </section>
  );
}
