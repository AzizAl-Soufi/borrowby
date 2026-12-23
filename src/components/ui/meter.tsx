import { cx } from './cx';
import styles from './meter.module.css';

interface MeterProps {
  value: number;
  max: number;
  label: string;
  tone?: 'progress' | 'done';
  className?: string;
}

export function Meter({ value, max, label, tone = 'progress', className }: MeterProps) {
  return (
    <div className={cx(styles.meter, styles[tone], className)} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <i style={{ width: `${max ? (100 * value) / max : 0}%` }} />
    </div>
  );
}

/** For work of unknown length. */
export function BusyMeter({ label }: { label: string }) {
  return (
    <div className={cx(styles.meter, styles.busy)} role="progressbar" aria-label={label}>
      <i />
    </div>
  );
}
