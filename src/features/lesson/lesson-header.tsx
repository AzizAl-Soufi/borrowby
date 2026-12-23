'use client';

import { ThemeToggle } from '@/components/site/theme-toggle';
import { Button, ButtonLink } from '@/components/ui/button';
import { cx } from '@/components/ui/cx';
import { Logo } from '@/components/ui/logo';
import { Stat } from '@/components/ui/stat';
import { courseHref, getChapter, getCourse, getLesson, lessonAfter, lessonBefore, lessonHref } from '@/lib/course/catalog';
import type { LessonSummary } from '@/lib/course/types';
import { totalXp } from '@/lib/game';
import { useProgress } from '@/lib/progress/store';
import { ChapterProgress } from './chapter-progress';
import styles from './lesson-header.module.css';

export function LessonHeader({ lessonKey }: { lessonKey: string }) {
  const progress = useProgress();
  const lesson = getLesson(lessonKey);
  const chapter = getChapter(lesson.chapter);
  const back = `Back to ${getCourse(lesson.course).title}`;
  return (
    <header className={styles.header}>
      <ButtonLink variant="ghost" square className={styles.home} href={courseHref(lesson.course)} aria-label={back} title={back}><Logo /></ButtonLink>
      <span className={styles.chapter}>{chapter.title}</span>
      <ChapterProgress className={styles.segments} chapter={chapter} current={lessonKey} />
      <Neighbour lesson={lessonBefore(lessonKey)} className={styles.previous}>Previous</Neighbour>
      <Neighbour lesson={lessonAfter(lessonKey)} className={styles.next}>Next</Neighbour>
      <span className={styles.stats}>
        <span className={cx(styles.xp, 'micro')}>{totalXp(progress)} XP</span>
        <Stat icon="gem" value={progress.gems} label="gems" />
        <Stat icon="flame" value={progress.spree} label="first tries in a row" />
      </span>
      <ThemeToggle className={styles.theme} />
    </header>
  );
}

function Neighbour({ lesson, className, children }: { lesson: LessonSummary | undefined; className: string; children: string }) {
  return lesson
    ? <ButtonLink size="small" className={className} href={lessonHref(lesson)}>{children}</ButtonLink>
    : <Button size="small" className={className} disabled>{children}</Button>;
}
