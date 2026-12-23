'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ButtonLink } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Logo } from '@/components/ui/logo';
import { getCourse, lessonHref, lessons, lessonsIn } from '@/lib/course/catalog';
import { nextLesson } from '@/lib/course/next-lesson';
import { useProgress } from '@/lib/progress/store';
import { SITE } from '@/lib/site';
import styles from './site-header.module.css';
import { START_ID } from './start-link';
import { ThemeToggle } from './theme-toggle';

export interface Tab {
  /** Id of the section. */
  id: string;
  name: string;
}

/** The section in the middle of the screen, and whether the start button of the page is out of sight. */
function useScrollPosition(tabs: Tab[]) {
  const [current, setCurrent] = useState<string | null>(null);
  const [pastStart, setPastStart] = useState(false);
  useEffect(() => {
    const spy = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        setCurrent(now => (isIntersecting ? target.id : now === target.id ? null : now));
      }
    }, { rootMargin: '-50% 0px -50% 0px' });
    for (const tab of tabs) {
      const section = document.getElementById(tab.id);
      if (section) spy.observe(section);
    }
    const start = new IntersectionObserver(([entry]) => setPastStart(!entry.isIntersecting));
    const button = document.getElementById(START_ID);
    if (button) start.observe(button);
    return () => {
      spy.disconnect();
      start.disconnect();
    };
  }, [tabs]);
  return { current, pastStart };
}

export function SiteHeader({ tabs, courseId }: { tabs: Tab[]; courseId?: string }) {
  const course = courseId ? getCourse(courseId) : undefined;
  const progress = useProgress();
  const { current, pastStart } = useScrollPosition(tabs);
  const inside = course ? lessonsIn(course) : lessons;
  const next = nextLesson(progress, course) ?? inside[0];
  const started = inside.some(l => progress.done[l.key]);
  return (
    <header className={styles.header}>
      <Container className={styles.inner}>
        <Link className={styles.brand} href="/"><Logo />{SITE.name}</Link>
        <nav className={styles.tabs} aria-label="Sections">
          {tabs.map(tab => (
            <a key={tab.id} href={`#${tab.id}`} aria-current={current === tab.id ? 'true' : undefined}>{tab.name}</a>
          ))}
        </nav>
        {pastStart && <ButtonLink variant="primary" size="small" className={styles.resume} href={lessonHref(next)}>{started ? 'Continue' : 'Start'}</ButtonLink>}
        <ThemeToggle className={styles.theme} />
      </Container>
    </header>
  );
}
