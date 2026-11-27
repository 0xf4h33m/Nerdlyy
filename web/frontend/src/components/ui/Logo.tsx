import type { MouseEventHandler } from 'react';
import Link from 'next/link';
import { brandAssets } from '../../assets/assetRegistry';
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
        src={brandAssets.logo.src}
        alt=""
        width={brandAssets.logo.width}
        height={brandAssets.logo.height}
        decoding="async"
      />
      <img
        className={styles.logoDark}
        src={brandAssets.logoDark.src}
        alt=""
        width={brandAssets.logoDark.width}
        height={brandAssets.logoDark.height}
        decoding="async"
      />
    </Link>
  );
}
