import Link from 'next/link';
import { StartLink } from '@/components/site/start-link';
import { Container } from '@/components/ui/container';
import { courseHref, getCourse, lessonsIn } from '@/lib/course/catalog';
import { chaptersOf } from '@/lib/course/select';
import type { CourseSummary } from '@/lib/course/types';
import styles from './course-intro.module.css';

function factsOf(course: CourseSummary) {
  const lessons = lessonsIn(course);
  const count = (matches: (l: (typeof lessons)[number]) => boolean) => lessons.filter(matches).length;
  return [
    { label: 'chapters', value: chaptersOf(course).length },
    { label: 'steps', value: count(l => l.kind === 'step') },
    { label: 'coding tasks', value: count(l => l.type === 'code') },
    { label: 'quizzes', value: count(l => l.type === 'quiz') },
    { label: 'challenges', value: count(l => l.kind === 'challenge') },
  ];
}

/** The top of a course page: what it teaches, where to start, and its size once it has several chapters. */
export function CourseIntro({ course }: { course: CourseSummary }) {
  return (
    <section className={styles.intro}>
      <Container>
        <h1>{course.title}</h1>
        <p className={styles.summary}>{course.summary}</p>
        {course.after && (
          <p className="muted">
            Take {course.after.map((id, i) => <span key={id}>{i > 0 && ' and '}<Link href={courseHref(id)}>{getCourse(id).title}</Link></span>)} first.
          </p>
        )}
        <StartLink courseId={course.id} />
        {chaptersOf(course).length > 1 && (
          <dl className={styles.facts}>
            {factsOf(course).map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        )}
      </Container>
    </section>
  );
}
