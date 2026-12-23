'use client';

import { PageSection } from '@/components/site/page-section';
import { nextLesson } from '@/lib/course/next-lesson';
import { getCourse } from '@/lib/course/catalog';
import { useProgress } from '@/lib/progress/store';
import { plural } from '@/lib/text';
import { ChapterGrid } from './chapter-grid';
import { ChapterLessons } from './chapter-panel';

/** One level of a course, with a card for each chapter. A single chapter shows its lessons at once. */
export function LevelSection({ courseId, levelId }: { courseId: string; levelId: string }) {
  const progress = useProgress();
  const course = getCourse(courseId);
  const level = course.levels.find(l => l.id === levelId)!;
  const lessons = level.chapters.flatMap(c => c.lessons);
  const single = level.chapters.length === 1;
  return (
    <PageSection id={level.id} title={level.name} description={level.goal}
      aside={`${lessons.filter(l => progress.done[l.key]).length} of ${plural(lessons.length, 'lesson')} done`}>
      {single
        ? <ChapterLessons chapter={level.chapters[0]} next={nextLesson(progress, course)} />
        : <ChapterGrid course={course} chapters={level.chapters} />}
    </PageSection>
  );
}
