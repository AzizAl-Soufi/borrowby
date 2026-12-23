'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import { lessons } from '@/lib/course/catalog';
import { dayKey, ensureQuests, settle } from '@/lib/game';
import { updateProgress, useProgress } from '@/lib/progress/store';
import { notify } from '../ui/notice';

/** Keeps the saved progress and the page in step. Renders nothing. The root layout holds the only one. */
export function Session() {
  const pathname = usePathname();
  const { theme } = useProgress();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // A page change may be the first of a new day: spend a freeze on a missed day and pick the quests.
  useEffect(() => {
    const used = updateProgress(s => {
      const spent = settle(s, dayKey());
      ensureQuests(s, lessons, dayKey());
      return spent;
    });
    if (used === 1) notify('A streak freeze covered the day you missed.');
    if (used > 1) notify(`Streak freezes covered the ${used} days you missed.`);
  }, [pathname]);

  return null;
}
