'use client';

import { ButtonLink } from '@/components/ui/button';
import { getCourse, lessonHref, lessons, lessonsIn } from '@/lib/course/catalog';
import { nextLesson } from '@/lib/course/next-lesson';
import { useProgress } from '@/lib/progress/store';

/** Id of the start button. The site header watches it. */
export const START_ID = 'start';

/** The primary button of a page. It opens the next lesson of the course, or of any course when none is given. */
export function StartLink({ courseId }: { courseId?: string }) {
  const course = courseId ? getCourse(courseId) : undefined;
  const progress = useProgress();
  const next = nextLesson(progress, course);
  const inside = course ? lessonsIn(course) : lessons;
  const started = inside.some(l => progress.done[l.key]);
  const what = course ? `the ${course.kind}` : 'learning';
  return (
    <>
      <ButtonLink id={START_ID} variant="primary" size="large" href={lessonHref(next ?? inside[0])}>
        {!next ? 'Review the lessons' : started ? `Continue ${what}` : `Start ${what}`}
      </ButtonLink>
      <p className="muted small">{next ? `Up next is ${next.title}.` : 'You have finished every lesson.'}</p>
    </>
  );
}
