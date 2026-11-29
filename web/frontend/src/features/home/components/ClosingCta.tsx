import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '../../../components/ui/Button';
import { homeFeatureAssets } from '../../../assets/generated/feature-assets/homeAssets.generated';
import styles from './ClosingCta.module.css';

export function ClosingCta() {
  return (
    <section className={styles.section} aria-labelledby="cta-title">
      <div className={styles.inner}>
        <div className={styles.panel}>
          <img className={styles.panelArt} src={homeFeatureAssets.ctaBackdrop} alt="" aria-hidden="true" />
          <div className={styles.ring} aria-hidden="true" />
          <div className={styles.ringSmall} aria-hidden="true" />

          <div className={styles.copy}>
            <p className={styles.kicker}>Classroom access</p>
            <h2 id="cta-title" className={styles.title}>
              Bring a question. Leave with the idea.
            </h2>
            <p className={styles.body}>
              Step into Teacher’s full-screen teaching room, ask a question, and keep your lessons in
              your learning space.
            </p>
          </div>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Start learning
            </ButtonLink>
            <ButtonLink to="/about" variant="secondary" size="lg">
              About Nerdlyy
            </ButtonLink>
            <p className={styles.note}>No account is needed to look around.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
