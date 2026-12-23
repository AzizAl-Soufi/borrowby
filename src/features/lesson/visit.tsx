'use client';

import { useEffect } from 'react';
import { setOpenChapter } from '@/features/course/open-chapter';
import { getLesson } from '@/lib/course/catalog';
import { updateProgress } from '@/lib/progress/store';

/** Remembers the open lesson, so that the landing page offers it again. */
export function Visit({ lessonKey }: { lessonKey: string }) {
  useEffect(() => {
    updateProgress(s => { s.last = lessonKey; });
    setOpenChapter(getLesson(lessonKey).chapter);
  }, [lessonKey]);
  return null;
}
