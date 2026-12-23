import { getLesson, lessons } from '@/lib/course/catalog';
import { dayKey, pass, type Reward } from '@/lib/game';
import { updateProgress } from '@/lib/progress/store';

/** Records a pass. Returns what it earned, or null when the lesson was done before. */
export const completeLesson = (key: string, options?: { unchecked: boolean }): Reward | null =>
  updateProgress(s => pass(s, lessons, getLesson(key), dayKey(), options));
