import type { ReactNode } from 'react';
import { Container } from '@/components/ui/container';
import { cx } from '@/components/ui/cx';
import styles from './page-section.module.css';

interface PageSectionProps {
  id: string;
  title: string;
  description: string;
  /** A short note at the end of the heading row. */
  aside?: ReactNode;
  /** Keeps the height of the content and centres it, for a section with little in it. */
  centred?: boolean;
  children: ReactNode;
}

/** A section that fills at least one screen: a heading row, then the content. */
export function PageSection({ id, title, description, aside, centred, children }: PageSectionProps) {
  return (
    <section className={cx(styles.section, centred && styles.centred)} id={id}>
      <Container className={styles.inner}>
        <div className={styles.head}>
          <div>
            <h2>{title}</h2>
            <p className="muted">{description}</p>
          </div>
          {aside && <p className={cx(styles.aside, 'muted small')}>{aside}</p>}
        </div>
        {children}
      </Container>
    </section>
  );
}
