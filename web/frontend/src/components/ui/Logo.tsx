import type { MouseEventHandler } from 'react';
import Link from 'next/link';
import brandMark from '../../assets/repo-assets/branding/nerdlyy/logos/primary/nerdlyy-mark-primary.png';
import brandMarkDark from '../../assets/repo-assets/branding/nerdlyy/logos/dark-mode/nerdlyy-mark-dark.png';
import { cx } from '../../lib/cx';
import styles from './Logo.module.css';

interface LogoProps {
  className?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export function Logo({ className, onClick }: LogoProps) {
  return (
    <Link
      href="/"
      className={cx(styles.logo, className)}
      aria-label="nerdlyy.tech home"
      onClick={onClick}
    >
      <img
        className={styles.logoLight}
        src={brandMark.src}
        alt=""
        width={brandMark.width}
        height={brandMark.height}
        decoding="async"
      />
      <img
        className={styles.logoDark}
        src={brandMarkDark.src}
        alt=""
        width={brandMarkDark.width}
        height={brandMarkDark.height}
        decoding="async"
      />
      <span className={styles.wordmark}>nerdlyy.tech</span>
    </Link>
  );
}
