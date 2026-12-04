import type { MouseEventHandler } from 'react';
import Link from 'next/link';
import brandLogo from '../../assets/repo-assets/branding/nerdlyy/logos/primary/nerdlyy-logo-primary.png';
import brandLogoDark from '../../assets/repo-assets/branding/nerdlyy/logos/dark-mode/nerdlyy-logo-dark.png';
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
      aria-label="Nerdlyy home"
      onClick={onClick}
    >
      <img
        className={styles.logoLight}
        src={brandLogo.src}
        alt=""
        width={brandLogo.width}
        height={brandLogo.height}
        decoding="async"
      />
      <img
        className={styles.logoDark}
        src={brandLogoDark.src}
        alt=""
        width={brandLogoDark.width}
        height={brandLogoDark.height}
        decoding="async"
      />
    </Link>
  );
}
