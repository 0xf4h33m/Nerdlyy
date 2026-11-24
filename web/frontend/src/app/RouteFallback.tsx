import styles from './RouteFallback.module.css';

export function RouteFallback() {
  return (
    <div className={styles.fallback} role="status" aria-live="polite">
      <span className={styles.mark} aria-hidden="true" />
      <span className="visually-hidden">Loading page</span>
    </div>
  );
}
