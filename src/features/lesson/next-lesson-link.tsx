import { ButtonLink } from '@/components/ui/button';
import { courseHref, getLesson, lessonAfter, lessonHref } from '@/lib/course/catalog';

/** Takes the place of the primary button once the lesson is passed. */
export function NextLessonLink({ lessonKey }: { lessonKey: string }) {
  const next = lessonAfter(lessonKey);
  return <ButtonLink variant="primary" href={next ? lessonHref(next) : courseHref(getLesson(lessonKey).course)}>{next ? 'Next lesson' : 'Back to the course'}</ButtonLink>;
}
