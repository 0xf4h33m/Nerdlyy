import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import Link from 'next/link';
import { cx } from '../../lib/cx';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'inverse' | 'ghost';
type Size = 'md' | 'lg';

interface ButtonLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'className'> {
  to: string;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  className?: string;
}

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  style,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={to}
      className={cx(styles.button, styles[variant], styles[size], className)}
      style={style}
      {...rest}
    >
      <span>{children}</span>
      {icon ? <span className={styles.icon}>{icon}</span> : null}
    </Link>
  );
}

interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  block = false,
  className,
  style,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        styles[variant],
        styles[size],
        block && styles.block,
        className,
      )}
      style={style}
      {...rest}
    >
      <span>{children}</span>
      {icon ? <span className={styles.icon}>{icon}</span> : null}
    </button>
  );
}
