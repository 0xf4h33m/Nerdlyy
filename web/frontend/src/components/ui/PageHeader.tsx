import type { ReactNode } from 'react';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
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
      <Text as="p" type="label" className={styles.kicker}>{kicker}</Text>
      <Heading level={1} className={styles.title}>{title}</Heading>
      {intro ? <Text as="p" type="body" className={styles.intro}>{intro}</Text> : null}
    </header>
  );
}
