import type { ReactElement, ReactNode } from 'react';
import { advanced } from './advanced';
import styles from './figure.module.css';
import { foundations } from './foundations';

const FIGURES: Record<string, () => ReactElement> = { ...foundations, ...advanced };

/** A lesson diagram with its caption. `name` is the key after `fig:` in the lesson text. */
export function Figure({ name, children }: { name: string; children: ReactNode }) {
  const draw = FIGURES[name];
  if (!draw) throw new Error(`Unknown figure: ${name}`);
  return (
    <figure className={styles.figure}>
      {draw()}
      <figcaption>{children}</figcaption>
    </figure>
  );
}
