import type { Progress } from '../game/index.ts';
import { courses, findLesson, getCourse, lessonsIn } from './catalog';
import type { CourseSummary, LessonSummary } from './types';

/**
 * Where the learner carries on: the last open lesson, else the next one after it that is not done.
 * Without a course, it stays in the course of the last open lesson as long as that has lessons left.
 * An optional chapter is left out once the learner has finished a lesson after it, unless they are reading it now.
 * Undefined when nothing is left.
 */
export function nextLesson(s: Progress, course?: CourseSummary): LessonSummary | undefined {
  const last = findLesson(s.last);
  const open = (l: LessonSummary) => !s.done[l.key];
  const order = course ? [course] : last ? [getCourse(last.course), ...courses] : courses;
  for (const candidate of order) {
    const all = lessonsIn(candidate);
    const skipOptional = !last?.optional && all.some(l => !l.optional && s.done[l.key]);
    const inside = skipOptional ? all.filter(l => !l.optional) : all;
    const from = last?.course === candidate.id ? inside.findIndex(l => l.key === last.key) : 0;
    const next = inside.slice(from).find(open) ?? inside.find(open);
    if (next) return next;
  }
  return undefined;
}
