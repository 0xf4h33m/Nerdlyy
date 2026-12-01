'use client';

import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import Link from 'next/link';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { cx } from '../../lib/cx';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'inverse' | 'ghost';
type Size = 'md' | 'lg';

function accessibleLabel(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node).trim();
  if (Array.isArray(node)) return node.map(accessibleLabel).filter(Boolean).join(' ');
  return '';
}

function astryxVariant(variant: Variant) {
  return variant === 'primary' ? 'primary' : variant === 'ghost' ? 'ghost' : 'secondary';
}

function astryxSize(size: Size) {
  return size === 'lg' ? 'lg' : 'md';
}

interface ButtonLinkProps extends Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'className' | 'children' | 'type'> {
  to: string;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  icon,
  className,
  style,
  children,
  onClick,
  title,
  target,
  rel,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link
      href={to}
      className={cx(styles.button, styles[variant], styles[size], className)}
      style={style}
      onClick={onClick}
      title={title}
      target={target}
      rel={rel}
      {...rest}
    >
      {icon ? <span className={styles.icon}>{icon}</span> : null}
      <span>{children}</span>
    </Link>
  );
}

interface ButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'className' | 'children'> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
  className?: string;
  children: ReactNode;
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
  disabled,
  title,
  ...rest
}: ButtonProps) {
  const label = rest['aria-label'] || accessibleLabel(children) || title || 'Action';
  return (
    <AstryxButton
      type={type}
      label={label}
      variant={astryxVariant(variant)}
      size={astryxSize(size)}
      icon={icon}
      width={block ? '100%' : undefined}
      isDisabled={disabled}
      tooltip={title}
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
      {children}
    </AstryxButton>
  );
}
