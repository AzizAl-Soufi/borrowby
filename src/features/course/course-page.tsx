import { SiteFrame } from '@/components/site/site-frame';
import type { CourseSummary } from '@/lib/course/types';
import { CourseIntro } from './course-intro';
import { LevelSection } from './level-section';

export function CoursePage({ course }: { course: CourseSummary }) {
  return (
    <SiteFrame tabs={course.levels.map(({ id, name }) => ({ id, name }))} courseId={course.id}>
      <CourseIntro course={course} />
      {course.levels.map(level => <LevelSection key={level.id} courseId={course.id} levelId={level.id} />)}
    </SiteFrame>
  );
}
