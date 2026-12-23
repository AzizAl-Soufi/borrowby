'use client';

import Link from 'next/link';
import { lessonType } from '@/components/site/lesson-type';
import { NextTag } from '@/components/site/next-tag';
import { cx } from '@/components/ui/cx';
import { Difficulty } from '@/components/ui/difficulty';
import { Icon } from '@/components/ui/icon';
import { lessonHref } from '@/lib/course/catalog';
import type { LessonSummary } from '@/lib/course/types';
import { worth } from '@/lib/game';
import { useProgress } from '@/lib/progress/store';
import styles from './lesson-list.module.css';

export function LessonList({ lessons, next }: { lessons: LessonSummary[]; next: LessonSummary | undefined }) {
  const progress = useProgress();
  return (
    <ul className={styles.list}>
      {lessons.map(lesson => {
        const { icon, name } = lessonType(lesson);
        const done = lesson.key in progress.done;
        const current = lesson.key === next?.key;
        return (
          <li key={lesson.key}>
            <Link href={lessonHref(lesson)} prefetch={false} className={cx(styles.row, current && styles.current)}>
              <Icon name={icon} />
              <span className="sr">{name}: </span>
              <span className={styles.title}>{lesson.title}{current && <NextTag />}</span>
              <Difficulty value={lesson.difficulty} />
              <span className={styles.xp}>{done ? progress.earned[lesson.key] : worth(progress, lesson)} XP</span>
              <span className={styles.check}>{done && <><Icon name="check" /><span className="sr">done</span></>}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
