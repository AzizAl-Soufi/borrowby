import type { Chapter, Course, CourseSummary, Lesson } from './types.ts';

/** Steps, then challenges: the order in which the learner meets them. */
export const lessonsOf = (chapter: Chapter): Lesson[] => [...chapter.lessons, ...chapter.challenges];

export const chaptersOf = <C>(course: { levels: { chapters: C[] }[] }): C[] => course.levels.flatMap(level => level.chapters);

/** The key of the saved progress. It leaves out the course, because the first saves had only one. */
export const lessonKey = (chapter: string, lesson: string) => `${chapter}/${lesson}`;

/** Drops the lesson text, so that the browser can hold the list of all courses. */
export const summarize = ({ id, kind, title, summary, emblem, after, levels }: Course): CourseSummary => ({
  id,
  kind,
  title,
  summary,
  emblem,
  after,
  levels: levels.map(level => ({
    ...level,
    chapters: level.chapters.map(chapter => ({
      id: chapter.id,
      title: chapter.title,
      summary: chapter.summary,
      draft: chapter.draft ?? false,
      lessons: lessonsOf(chapter).map(lesson => ({
        key: lessonKey(chapter.id, lesson.id),
        course: id,
        chapter: chapter.id,
        title: lesson.title,
        type: lesson.type,
        kind: lesson.kind,
        difficulty: lesson.difficulty,
        draft: chapter.draft ?? false,
        optional: chapter.optional ?? false,
      })),
    })),
  })),
});
