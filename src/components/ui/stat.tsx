import { cx } from './cx';
import { Icon, type IconName } from './icon';
import styles from './stat.module.css';

interface StatProps {
  icon: IconName;
  value: number;
  /** Shown as a tooltip and read by screen readers. */
  label: string;
}

export function Stat({ icon, value, label }: StatProps) {
  return (
    <span className={cx(styles.stat, styles[icon])} title={label}>
      <Icon name={icon} />
      <span>{value}</span>
      <span className="sr"> {label}</span>
    </span>
  );
}
