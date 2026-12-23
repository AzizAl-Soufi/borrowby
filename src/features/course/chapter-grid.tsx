'use client';

import { Fragment, useRef } from 'react';
import { flushSync } from 'react-dom';
import { CardGrid } from '@/components/site/card-grid';
import type { CardSize } from '@/components/site/progress-card';
import { nextLesson } from '@/lib/course/next-lesson';
import type { ChapterSummary, CourseSummary } from '@/lib/course/types';
import { useProgress } from '@/lib/progress/store';
import { ChapterCard } from './chapter-card';
import { ChapterPanel } from './chapter-panel';
import { setOpenChapter, useOpenChapter } from './open-chapter';

/** Space a new panel needs above the lower edge of the screen to count as visible. */
const PANEL_PEEK = 240;

/** Five and seven chapters fill two rows when the first row holds fewer, wider cards. */
function sizeOf(index: number, count: number): CardSize {
  if (count === 1) return 'half';
  if (count === 5) return index < 2 ? 'half' : 'third';
  if (count === 7 && index < 3) return 'third';
  return 'quarter';
}

/** A card for each chapter. Opening one shows its lessons in a full-width panel under that row of cards. */
export function ChapterGrid({ course, chapters }: { course: CourseSummary; chapters: ChapterSummary[] }) {
  const progress = useProgress();
  const next = nextLesson(progress, course);
  const open = useOpenChapter();
  const cards = useRef(new Map<string, HTMLElement>());
  const panels = useRef(new Map<string, HTMLElement>());

  function toggle(id: string) {
    const card = cards.current.get(id);
    if (!card) return;
    const before = card.getBoundingClientRect().top;
    flushSync(() => setOpenChapter(open === id ? null : id));
    // Keep the card in place when a panel above it closes, then bring a new panel into view.
    scrollBy({ top: card.getBoundingClientRect().top - before, behavior: 'instant' });
    const panel = panels.current.get(id);
    if (panel && panel.getBoundingClientRect().top > innerHeight - PANEL_PEEK) card.scrollIntoView();
  }

  const keep = (map: Map<string, HTMLElement>, id: string) => (element: HTMLElement | null) => {
    if (element) map.set(id, element);
    else map.delete(id);
  };

  return (
    <CardGrid>
      {chapters.map((chapter, i) => (
        <Fragment key={chapter.id}>
          <ChapterCard
            ref={element => keep(cards.current, chapter.id)(element)}
            chapter={chapter}
            size={sizeOf(i, chapters.length)}
            open={open === chapter.id}
            current={next?.chapter === chapter.id}
            onToggle={() => toggle(chapter.id)}
          />
          {open === chapter.id && (
            <ChapterPanel
              ref={element => keep(panels.current, chapter.id)(element)}
              chapter={chapter}
              next={next}
              onClose={() => {
                toggle(chapter.id);
                cards.current.get(chapter.id)?.querySelector('button')?.focus();
              }}
            />
          )}
        </Fragment>
      ))}
    </CardGrid>
  );
}
