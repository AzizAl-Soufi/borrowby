import Link from 'next/link';
import { cx } from '../ui/cx';
import styles from './legal-links.module.css';

/** Every page needs these two links within reach. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <p className={cx(styles.links, 'small', className)}>
      <Link href="/impressum/" prefetch={false}>Impressum</Link>
      <Link href="/privacy/" prefetch={false}>Privacy</Link>
      <Link href="/licences/" prefetch={false}>Licences</Link>
    </p>
  );
}
