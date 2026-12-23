import styles from './difficulty.module.css';

export function Difficulty({ value }: { value: number }) {
  return (
    <span className={styles.difficulty} title={`Difficulty ${value} of 10`}>
      <span>{value} of 10</span>
      <span className="sr"> difficulty</span>
      <span className={styles.bar} aria-hidden="true">
        <i style={{ width: `${value * 10}%` }} />
      </span>
    </span>
  );
}
