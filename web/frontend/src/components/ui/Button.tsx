'use client';

import type { ComponentProps, ComponentPropsWithoutRef, ReactNode } from 'react';
import Link from 'next/link';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { cx } from '../../lib/cx';
import styles from './Button.module.css';

// Astryx intentionally uses aria-disabled for most buttons to preserve its
// focus model. A few form controls (notably CAPTCHA-gated submits) also need
// the native disabled attribute so assistive technology and browser form
// behaviour agree with the visual state.
type AstryxButtonWithNativeDisabledProps = ComponentProps<typeof AstryxButton> & { disabled?: boolean };
const AstryxButtonWithNativeDisabled = AstryxButton as unknown as (
  props: AstryxButtonWithNativeDisabledProps,
) => ReactNode;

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
    <AstryxButtonWithNativeDisabled
      {...(rest as unknown as Omit<
        ComponentProps<typeof AstryxButton>,
        'label' | 'variant' | 'size' | 'icon' | 'href' | 'as' | 'onClick' | 'title' | 'target' | 'rel' | 'children' | 'className' | 'style'
      >)}
      href={to}
      as={Link as unknown as ComponentProps<typeof AstryxButton>['as']}
      label={accessibleLabel(children) || title || 'Link'}
      variant={astryxVariant(variant)}
      size={astryxSize(size)}
      icon={icon}
      className={cx(styles.button, styles[variant], styles[size], className)}
      style={style}
      onClick={onClick as unknown as ComponentProps<typeof AstryxButton>['onClick']}
      tooltip={title}
      target={target}
      rel={rel}
    >
      {children}
    </AstryxButtonWithNativeDisabled>
  );
}

interface ButtonProps extends Omit<ComponentPropsWithoutRef<'button'>, 'className' | 'children'> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
  className?: string;
  /** Also emit the native disabled attribute for form/assistive-technology semantics. */
  nativeDisabled?: boolean;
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
  nativeDisabled = false,
  title,
  ...rest
}: ButtonProps) {
  const label = rest['aria-label'] || accessibleLabel(children) || title || 'Action';
  return (
    <AstryxButtonWithNativeDisabled
      type={type}
      label={label}
      variant={astryxVariant(variant)}
      size={astryxSize(size)}
      icon={icon}
      width={block ? '100%' : undefined}
      isDisabled={disabled}
      disabled={nativeDisabled ? disabled : undefined}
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
    </AstryxButtonWithNativeDisabled>
  );
}
