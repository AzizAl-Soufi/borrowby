'use client';

import { lessonType } from '@/components/site/lesson-type';
import { cx } from '@/components/ui/cx';
import { Difficulty } from '@/components/ui/difficulty';
import { getLesson } from '@/lib/course/catalog';
import { worth } from '@/lib/game';
import { useProgress } from '@/lib/progress/store';
import styles from './lesson-meta.module.css';

export function LessonMeta({ lessonKey }: { lessonKey: string }) {
  const progress = useProgress();
  const lesson = getLesson(lessonKey);
  return (
    <p className={cx(styles.meta, 'small')}>
      <span>{lessonType(lesson).name}</span>
      <Difficulty value={lesson.difficulty} />
      <span>{progress.done[lessonKey] ? `${progress.earned[lessonKey]} XP earned` : `${worth(progress, lesson)} XP`}</span>
    </p>
  );
}
