import styles from './logo.module.css';

/** A block whose corner has moved out, like a value changing owner. src/app/icon.svg uses the same shapes. */
export function Logo() {
  return (
    <svg viewBox="0 0 24 24" className={styles.logo} aria-hidden="true">
      <path d="M4.5 7h3A2.5 2.5 0 0 1 10 9.5v3a1.5 1.5 0 0 0 1.5 1.5h3a2.5 2.5 0 0 1 2.5 2.5v3a2.5 2.5 0 0 1-2.5 2.5h-10A2.5 2.5 0 0 1 2 19.5v-10A2.5 2.5 0 0 1 4.5 7z" />
      <rect x="13.25" y="2.25" width="7.5" height="7.5" rx="2" transform="rotate(14 17 6)" />
    </svg>
  );
}
