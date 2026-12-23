import type { ReactNode } from 'react';
import styles from './card-grid.module.css';

/** Twelve columns on a desktop, two on a tablet and one on a phone. */
export const CardGrid = ({ children }: { children: ReactNode }) => <div className={styles.grid}>{children}</div>;
