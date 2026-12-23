import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { courses } from '../content/index.ts';
import { chaptersOf, lessonsOf } from '../src/lib/course/select.ts';

export { withTests } from '../src/lib/playground/with-tests.ts';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// Every lesson of every course: the steps of a chapter, then its challenges.
export const loadLessons = () => courses.flatMap(course => chaptersOf(course).flatMap(c => lessonsOf(c).map((l, i) => ({
  ...l, course: course.id, folder: course.folder, edition: course.edition, chapter: c.id, draft: !!c.draft, optional: !!c.optional,
  challenge: i >= c.lessons.length,
}))));
