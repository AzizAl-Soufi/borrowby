import type { LessonSummary } from '@/lib/course/types';
import type { IconName } from '../ui/icon';

/** The icon and the word for a kind of lesson. */
export function lessonType({ kind, type }: Pick<LessonSummary, 'kind' | 'type'>): { icon: IconName; name: string } {
  if (kind === 'challenge') return { icon: 'target', name: 'Challenge' };
  return type === 'quiz' ? { icon: 'quiz', name: 'Quiz' } : { icon: 'code', name: 'Code task' };
}
