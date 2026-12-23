import type { ReactNode } from 'react';
import { Container } from '@/components/ui/container';
import { SITE } from '@/lib/site';
import { LegalLinks } from './legal-links';
import styles from './site-footer.module.css';

export function SiteFooter({ children }: { children?: ReactNode }) {
  return (
    <footer>
      <Container>
        {children}
        <div className={styles.legal}>
          <p className="muted small">
            Borrowby is an independent project. It is not affiliated with or endorsed by the Rust Foundation or the Rust Project.
            The code and lessons are open source on <a href={SITE.repository}>GitHub</a>.
          </p>
          <LegalLinks />
        </div>
      </Container>
    </footer>
  );
}
