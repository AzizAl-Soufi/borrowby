import type { ReactNode } from 'react';
import { SiteFooter } from './site-footer';
import styles from './site-frame.module.css';
import { SiteHeader, type Tab } from './site-header';

interface SiteFrameProps {
  /** The sections that the header links to. */
  tabs: Tab[];
  /** Keeps the start button in the header to one course. */
  courseId?: string;
  /** Goes above the legal lines. */
  footer?: ReactNode;
  children: ReactNode;
}

/** The frame of the landing page and the course pages: a header with section tabs, and the footer. */
export function SiteFrame({ tabs, courseId, footer, children }: SiteFrameProps) {
  return (
    <div className={styles.frame}>
      <SiteHeader tabs={tabs} courseId={courseId} />
      <main>{children}</main>
      <SiteFooter>{footer}</SiteFooter>
    </div>
  );
}
