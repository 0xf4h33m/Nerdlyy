import { ButtonLink } from '../../../components/ui/Button';
import styles from './NotFoundPage.module.css';

export default function NotFoundPage() {

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>That page is not in the room.</h1>
        <p className={styles.body}>
          The link may be out of date, or the page has not been built yet. The homepage is the best
          place to start.
        </p>
        <ButtonLink to="/" size="lg">
          Back to home
        </ButtonLink>
      </div>
    </div>
  );
}
