import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '../../../components/ui/Button';
import styles from './ClosingCta.module.css';

export function ClosingCta() {
  return (
    <section className={styles.section} aria-labelledby="cta-title">
      <div className={styles.inner}>
        <div className={styles.panel}>
          <div className={styles.copy}>
            <p className={styles.kicker}>Classroom access</p>
            <h2 id="cta-title" className={styles.title}>
              Bring a question. Leave with the answer.
            </h2>
            <p className={styles.body}>
              Teacher teaches in a full-screen 3D room with a wall-sized board. Your lessons and progress
              stay with your account.
            </p>
          </div>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Open the classroom
            </ButtonLink>
            <ButtonLink to="/about" variant="secondary" size="lg">
              About Nerdlyy
            </ButtonLink>
            <p className={styles.note}>Sign in first so your lessons are saved.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
