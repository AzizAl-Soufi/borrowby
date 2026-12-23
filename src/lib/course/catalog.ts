// The list of courses without lesson text. tools/catalog.mjs writes the JSON file from content/.
import data from '../../generated/catalog.json';
import { chaptersOf } from './select.ts';
import type { ChapterSummary, CourseSummary, LessonSummary } from './types.ts';

export const courses = data as CourseSummary[];
export const chapters = courses.flatMap(chaptersOf<ChapterSummary>);
export const lessons = chapters.flatMap(c => c.lessons);

const courseById = new Map(courses.map(c => [c.id, c]));
const chapterById = new Map(chapters.map(c => [c.id, c]));
const lessonByKey = new Map(lessons.map(l => [l.key, l]));

function found<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`Not in the course list: ${name}`);
  return value;
}

export const getCourse = (id: string): CourseSummary => found(courseById.get(id), id);
export const getChapter = (id: string): ChapterSummary => found(chapterById.get(id), id);
export const getLesson = (key: string): LessonSummary => found(lessonByKey.get(key), key);
export const findLesson = (key: string | null): LessonSummary | undefined => (key === null ? undefined : lessonByKey.get(key));

export const lessonsIn = (course: CourseSummary): LessonSummary[] => chaptersOf(course).flatMap(c => c.lessons);

/** The lesson `offset` places further in the same course. */
function neighbour(key: string, offset: number): LessonSummary | undefined {
  const inCourse = lessonsIn(getCourse(getLesson(key).course));
  return inCourse[inCourse.findIndex(l => l.key === key) + offset];
}
export const lessonBefore = (key: string) => neighbour(key, -1);
export const lessonAfter = (key: string) => neighbour(key, 1);

export const courseHref = (id: string) => `/learn/${id}/`;
export const lessonHref = ({ course, key }: Pick<LessonSummary, 'course' | 'key'>) => `/learn/${course}/${key}/`;
