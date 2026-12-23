'use client';

import Link from 'next/link';
import { cx } from '@/components/ui/cx';
import { lessonHref } from '@/lib/course/catalog';
import type { ChapterSummary } from '@/lib/course/types';
import { useProgress } from '@/lib/progress/store';
import styles from './chapter-progress.module.css';

interface ChapterProgressProps {
  chapter: ChapterSummary;
  /** Key of the open lesson. */
  current: string;
  className?: string;
}

/** One segment for each lesson of the chapter. Challenges are boxes. */
export function ChapterProgress({ chapter, current, className }: ChapterProgressProps) {
  const { done } = useProgress();
  return (
    <nav className={cx(styles.segments, className)} aria-label="Chapter progress">
      {chapter.lessons.map(lesson => {
        const finished = lesson.key in done;
        return (
          <Link
            key={lesson.key}
            href={lessonHref(lesson)}
            prefetch={false}
            className={cx(styles[lesson.kind], finished && styles.done)}
            aria-current={lesson.key === current ? 'page' : undefined}
            aria-label={finished ? `${lesson.title}, done` : lesson.title}
            title={lesson.title}
          >
            <i />
          </Link>
        );
      })}
    </nav>
  );
}
