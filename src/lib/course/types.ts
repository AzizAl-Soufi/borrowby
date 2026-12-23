// The shape of the lesson files in content/. The writing rules are in docs/writing-lessons.md.

/** A program that tools/verify.mjs compiles to prove a claim made in the lesson. */
export interface Snippet {
  code: string;
  compiles: boolean;
  errorCode?: string;
  stdout?: string;
  stderr?: string;
  warning?: string;
  panics?: string;
  release?: boolean;
  test?: boolean;
}

export interface Question {
  question: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  explain: string;
  /** Why each option is wrong, with null for the right one. */
  why?: (string | null)[];
  code?: string;
}

interface LessonBase {
  /** Part of the saved progress key. Never change it. */
  id: string;
  /** Name of the exercise file in exercises/src/bin, without .rs. */
  bin: string;
  title: string;
  kind: LessonKind;
  /** 1 to 10. XP is computed from it. */
  difficulty: number;
  /** Markdown, see src/components/content/markdown.tsx. */
  body: string;
  tip?: string;
  snippets?: Snippet[];
}

export type LessonKind = 'step' | 'challenge';

export interface CodeLesson extends LessonBase {
  type: 'code';
  task?: string[];
  starter: string;
  tests: string;
  solution: string;
  hint: string;
  /** What main must print. */
  expected?: string;
  extra?: string[];
  /** The compiler error that the starter must fail with. */
  starterError?: string;
  /** [from, to] edits of the solution that the tests must reject. */
  wrong?: [string, string][];
}

export interface QuizLesson extends LessonBase, Question {
  type: 'quiz';
  more?: Question[];
}

export type Lesson = CodeLesson | QuizLesson;
export type LessonType = Lesson['type'];

export type Edition = '2021' | '2024';

export interface Chapter {
  /** Part of the saved progress key, so it must be unique across all courses. Never change it. */
  id: string;
  title: string;
  summary: string;
  lessons: Lesson[];
  challenges: CodeLesson[];
  /** The learner may skip it. It needs no challenges, and someone who is already past it is not sent back. */
  optional?: boolean;
  /** More lessons are being written, so the chapter cannot be finished yet. */
  draft?: boolean;
}

/** A part of a course with its own heading. */
export interface Level<C = Chapter> {
  id: string;
  name: string;
  /** What the learner can do at the end. */
  goal: string;
  chapters: C[];
}

interface CourseInfo<C> {
  /** Part of the address, /learn/<id>/. The title can change, the id should not. */
  id: string;
  /** A course teaches a subject. A project builds one tool from start to end. */
  kind: 'course' | 'project';
  title: string;
  summary: string;
  /** A drawing of src/components/figures/symbols.ts. */
  emblem: string;
  /** Ids of the courses to take before this one. */
  after?: string[];
  levels: Level<C>[];
}

export interface Course extends CourseInfo<Chapter> {
  /** Cargo package that holds the exercise files. */
  folder: string;
  edition: Edition;
}

/** What the browser needs to know about a lesson that is not open. */
export interface LessonSummary {
  /** `chapter/lesson`, the key of the saved progress. */
  key: string;
  course: string;
  chapter: string;
  title: string;
  type: LessonType;
  kind: LessonKind;
  difficulty: number;
  draft: boolean;
  /** Its chapter may be skipped. */
  optional: boolean;
}

export interface ChapterSummary {
  id: string;
  title: string;
  summary: string;
  draft: boolean;
  lessons: LessonSummary[];
}

export type CourseSummary = CourseInfo<ChapterSummary>;
