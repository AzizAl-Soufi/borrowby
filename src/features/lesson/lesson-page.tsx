import { Inline } from '@/components/content/inline';
import { Markdown } from '@/components/content/markdown';
import { LegalLinks } from '@/components/site/legal-links';
import type { Chapter, Course, Lesson } from '@/lib/course/types';
import { lessonKey } from '@/lib/course/select';
import { CodeExercise } from './code-exercise';
import { LessonHeader } from './lesson-header';
import { LessonMeta } from './lesson-meta';
import styles from './lesson-page.module.css';
import { Quiz } from './quiz';
import { SplitView } from './split-view';
import { TaskBrief } from './task-brief';
import { Visit } from './visit';

export function LessonPage({ course, chapter, lesson }: { course: Course; chapter: Chapter; lesson: Lesson }) {
  const key = lessonKey(chapter.id, lesson.id);
  const reading = (
    <article className={styles.reading}>
      <h1>{lesson.title}</h1>
      <LessonMeta lessonKey={key} />
      <Markdown>{lesson.body}</Markdown>
      {lesson.tip && <p className={styles.tip}><strong>Tip</strong><span><Inline>{lesson.tip}</Inline></span></p>}
      {lesson.type === 'code' && <TaskBrief lesson={lesson} />}
      <LegalLinks className={styles.legal} />
    </article>
  );
  return (
    <main className={styles.page}>
      <Visit lessonKey={key} />
      <LessonHeader lessonKey={key} />
      <SplitView reading={reading} label={lesson.type === 'code' ? 'Editor' : 'Quiz'}>
        {lesson.type === 'code' ? (
          <CodeExercise
            key={key}
            exercise={{
              key,
              bin: lesson.bin,
              folder: course.folder,
              edition: course.edition,
              starter: lesson.starter,
              tests: lesson.tests,
              solution: lesson.solution,
              hint: lesson.hint,
              expected: lesson.expected,
            }}
          />
        ) : (
          <Quiz
            key={key}
            lessonKey={key}
            questions={[lesson, ...(lesson.more ?? [])].map(({ question, options, answer, explain, why, code }) => ({ question, options, answer, explain, why, code }))}
          />
        )}
      </SplitView>
    </main>
  );
}
