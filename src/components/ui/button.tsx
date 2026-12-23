import Link from 'next/link';
import type { ComponentProps } from 'react';
import styles from './button.module.css';
import { cx } from './cx';

interface Look {
  /** One primary button on a screen: the next thing to do. */
  variant?: 'primary' | 'secondary' | 'ghost';
  /** 32, 40 or 48 pixels high. */
  size?: 'small' | 'medium' | 'large';
  /** Holds one icon and no text. Give it an aria-label. */
  square?: boolean;
}

const look = ({ variant = 'secondary', size = 'medium', square }: Look, className?: string) =>
  cx(styles.button, styles[variant], size !== 'medium' && styles[size], square && styles.square, className);

export function Button({ variant, size, square, className, ...props }: Look & ComponentProps<'button'>) {
  return <button type="button" {...props} className={look({ variant, size, square }, className)} />;
}

export function ButtonLink({ variant, size, square, className, ...props }: Look & ComponentProps<typeof Link>) {
  return <Link {...props} className={look({ variant, size, square }, className)} />;
}
