import type { ReactNode } from 'react';
import styles from './container.module.css';
import { cx } from './cx';

/** Centres page content and keeps the side margins equal. */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx(styles.container, className)}>{children}</div>;
}
