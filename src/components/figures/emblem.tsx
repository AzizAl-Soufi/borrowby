import { cx } from '../ui/cx';
import styles from './emblem.module.css';
import { SYMBOLS } from './symbols';

const HEXAGON = '48,3 87,25.5 87,70.5 48,93 9,70.5 9,25.5';

interface EmblemProps {
  /** Chapter id. */
  id: string;
  /** The finished part of the chapter, 0 to 1. */
  share: number;
  /** A draft chapter is never done, because more lessons are coming. */
  draft?: boolean;
  className?: string;
}

/** The hexagon of a chapter. Its border fills up in blue, and a finished chapter turns solid. */
export function Emblem({ id, share, draft = false, className }: EmblemProps) {
  const state = share === 1 && !draft ? 'done' : share > 0 ? 'started' : 'idle';
  return (
    <svg viewBox="0 0 96 96" className={cx(styles.emblem, styles[state], className)} data-state={state} aria-hidden="true">
      <polygon className={styles.hexagon} points={HEXAGON} />
      <g className={styles.symbol} transform="translate(48 48) scale(.82) translate(-48 -48)">
        {SYMBOLS[id]?.().map((shape, i) => <g key={i}>{shape}</g>)}
      </g>
      {state === 'started' && (
        <polygon className={styles.track} points={HEXAGON} pathLength={100} strokeDasharray={`${Math.max(2, Math.round(share * 100))} 100`} />
      )}
      {state === 'done' && (
        <>
          <circle className={styles.tickBack} cx="77" cy="75" r="15" />
          <path className={styles.tick} d="M70 75l5 5 9-10" />
        </>
      )}
    </svg>
  );
}
