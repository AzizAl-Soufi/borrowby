'use client';

import type { Ref } from 'react';
import { ProgressCard, type CardSize } from '@/components/site/progress-card';
import type { ChapterSummary } from '@/lib/course/types';
import { useProgress } from '@/lib/progress/store';
import { panelId } from './chapter-panel';

interface ChapterCardProps {
  chapter: ChapterSummary;
  size: CardSize;
  open: boolean;
  /** The next lesson is in this chapter. */
  current: boolean;
  onToggle: () => void;
  ref: Ref<HTMLElement>;
}

export function ChapterCard({ chapter, size, open, current, onToggle, ref }: ChapterCardProps) {
  const { done } = useProgress();
  return (
    <ProgressCard
      ref={ref}
      title={chapter.title}
      summary={chapter.summary}
      emblem={chapter.id}
      finished={chapter.lessons.filter(l => done[l.key]).length}
      total={chapter.lessons.length}
      draft={chapter.draft}
      size={size}
      current={current}
      open={open}
    >
      <button type="button" aria-expanded={open} aria-controls={open ? panelId(chapter.id) : undefined} onClick={onToggle}>{chapter.title}</button>
    </ProgressCard>
  );
}
