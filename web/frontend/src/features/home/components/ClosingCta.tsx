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
              Ask a question in the 3D classroom.
            </h2>
            <p className={styles.body}>
              Teacher explains on the board and links you to related lessons, labs, and practice.
            </p>
          </div>

          <div className={styles.actions}>
            <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              Open the classroom
            </ButtonLink>
            <ButtonLink to="/about" variant="secondary" size="lg">
              About nerdlyy.tech
            </ButtonLink>
            <p className={styles.note}>Sign in to ask questions and save your lessons.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
