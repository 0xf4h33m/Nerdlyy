import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import styles from './PageHeader.module.css';

interface PageHeaderProps {
  kicker: string;
  title: ReactNode;
  intro?: ReactNode;
  className?: string;
}

export function PageHeader({ kicker, title, intro, className }: PageHeaderProps) {
  return (
    <header className={cx(styles.header, className)}>
      <p className={styles.kicker}>{kicker}</p>
      <h1 className={styles.title}>{title}</h1>
      {intro ? <p className={styles.intro}>{intro}</p> : null}
    </header>
  );
}
