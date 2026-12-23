import Link from 'next/link';
import type { ReactNode } from 'react';
import { Container } from '../ui/container';
import { Logo } from '../ui/logo';
import { SITE } from '@/lib/site';
import { LegalLinks } from './legal-links';
import styles from './text-page.module.css';
import { ThemeToggle } from './theme-toggle';

/** The frame of every page that is neither the landing page nor a lesson. */
export function TextPage({ children }: { children: ReactNode }) {
  return (
    <Container className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}><Logo />{SITE.name}</Link>
        <ThemeToggle />
      </header>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}><LegalLinks /></footer>
    </Container>
  );
}
