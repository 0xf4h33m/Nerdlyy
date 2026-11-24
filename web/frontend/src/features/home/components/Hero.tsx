import { ArrowRight } from 'lucide-react';
import { brandAssets, studioAssets } from '../../../assets/assetRegistry';
import { ModelViewer } from '../../../components/3d/ModelViewer';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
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
          <ModelViewer
            className={styles.nova}
            src={studioAssets.novaModel}
            poster={brandAssets.nova.src}
            alt="NOVA, the Nerdlyy robotic teacher. Drag to rotate the 3D model."
            posterFit="contain"
            cameraOrbit="15deg 75deg auto"
            autoRotate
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
