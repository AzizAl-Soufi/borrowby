import type { ReactNode, Ref } from 'react';
import { Emblem } from '@/components/figures/emblem';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/icon';
import { Meter } from '@/components/ui/meter';
import { NextTag } from './next-tag';
import styles from './progress-card.module.css';

export type CardSize = 'quarter' | 'third' | 'half';

interface ProgressCardProps {
  title: string;
  summary: string;
  emblem: string;
  finished: number;
  total: number;
  /** More lessons are coming, so the card is never done. */
  draft?: boolean;
  size: CardSize;
  /** The next lesson is in here. */
  current: boolean;
  /** Set on a card that opens a panel. */
  open?: boolean;
  /** The button or link with the title. It covers the whole card. */
  children: ReactNode;
  ref?: Ref<HTMLElement>;
}

/** A course or a chapter with its emblem and how much of it is done. */
export function ProgressCard({ title, summary, emblem, finished, total, draft, size, current, open, children, ref }: ProgressCardProps) {
  return (
    <article ref={ref} className={cx(styles.card, styles[size], open && styles.open, current && styles.current)}>
      <div className={styles.cover}>
        <Emblem id={emblem} share={finished / total} draft={draft} />
      </div>
      <div className={styles.text}>
        <h3>{children}</h3>
        <p className="muted small">{summary}</p>
        <div className={styles.foot}>
          <span className="muted">{finished} of {total} lessons done</span>
          {current && <NextTag />}
          {open !== undefined && <Icon name="chevron" />}
        </div>
        <Meter value={finished} max={total} label={`${title} progress`} />
      </div>
    </article>
  );
}
