import { ArrowRight } from 'lucide-react';
import { brandAssets, uiAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <img className={styles.dotCloud} src={uiAssets.backgrounds.dotCloud} alt="" aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>
            <span className={styles.dot} aria-hidden="true" />
            Meet NOVA — your teaching companion
          </p>

          <h1 id="hero-title" className={styles.title}>
            <span className={styles.line}>A classroom that</span>
            <span className={styles.line}>
              <span className={styles.accent}>answers</span> back.
            </span>
          </h1>

          <p className={styles.lede}>
            NOVA teaches through conversation — listening, explaining, and working through the
            idea on the board until it lands.
          </p>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Start learning
            </ButtonLink>
            <ButtonLink to="/about#nova" variant="secondary" size="lg">
              Meet NOVA
            </ButtonLink>
          </div>

          <ul className={styles.meta} aria-label="Teaching approach">
            <li>Voice-first</li>
            <li>Wall-sized board</li>
            <li>One-to-one</li>
          </ul>
        </div>

        <div className={styles.stage}>
          <div className={styles.wash} aria-hidden="true" />
          <img className={styles.brandHalo} src={uiAssets.vfx.glowHalo} alt="" aria-hidden="true" />
          <img className={styles.heroBurst} src={uiAssets.vfx.heroBurst} alt="" aria-hidden="true" />
          <img className={styles.floatingSparkle} src={uiAssets.animations.floatingSparkle} alt="" aria-hidden="true" />
          <img
            className={styles.nova}
            src={brandAssets.nova.src}
            alt={brandAssets.nova.alt}
            width={brandAssets.nova.width}
            height={brandAssets.nova.height}
            fetchPriority="high"
            decoding="async"
          />
          <p className={styles.nameplate}>
            <span className={styles.name}>NOVA</span>
            <span className={styles.role}>Teaching companion</span>
          </p>
        </div>
      </div>
    </section>
  );
}
