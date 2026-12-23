'use client';

import type { Ref } from 'react';
import { Button } from '@/components/ui/button';
import { cx } from '@/components/ui/cx';
import { Stat } from '@/components/ui/stat';
import type { ChapterSummary, LessonSummary } from '@/lib/course/types';
import { chapterQuest } from '@/lib/game';
import { useProgress } from '@/lib/progress/store';
import styles from './chapter-panel.module.css';
import { LessonList } from './lesson-list';

export const panelId = (chapter: string) => `lessons-${chapter}`;

interface ChapterPanelProps {
  chapter: ChapterSummary;
  next: LessonSummary | undefined;
  onClose: () => void;
  ref: Ref<HTMLDivElement>;
}

/** The lessons, challenges and quest of an open chapter. */
export function ChapterPanel({ chapter, next, onClose, ref }: ChapterPanelProps) {
  return (
    <div ref={ref} className={styles.panel} id={panelId(chapter.id)} role="region" aria-label={`${chapter.title} lessons`}>
      <div className={styles.head}>
        <h4>{chapter.title}</h4>
        <Button variant="ghost" size="small" onClick={onClose}>Close</Button>
      </div>
      <ChapterLessons chapter={chapter} next={next} />
    </div>
  );
}

/** The lists alone. A course with a single chapter shows them without a card to open. */
export function ChapterLessons({ chapter, next }: Pick<ChapterPanelProps, 'chapter' | 'next'>) {
  const steps = chapter.lessons.filter(l => l.kind === 'step');
  const challenges = chapter.lessons.filter(l => l.kind === 'challenge');
  return (
    <div>
      <LessonList lessons={steps} next={next} />
      {challenges.length > 0 && (
        <>
          <h4 className={styles.challenges}>Challenges</h4>
          <LessonList lessons={challenges} next={next} />
        </>
      )}
      {chapter.draft
        ? <p className={cx(styles.quest, 'small muted')}>More lessons are being written.</p>
        : <ChapterQuest chapter={chapter} />}
    </div>
  );
}

function ChapterQuest({ chapter }: { chapter: ChapterSummary }) {
  const quest = chapterQuest(useProgress(), chapter.lessons, chapter.id);
  return (
    <p className={cx(styles.quest, 'small')}>
      <span className={cx(quest.done && 'muted')}>Chapter quest: {quest.text.toLowerCase()}.</span>
      <span className="muted">{quest.done ? 'Done' : `${quest.have} of ${quest.goal}`}</span>
      <Stat icon="gem" value={quest.gems} label="gems" />
    </p>
  );
}
