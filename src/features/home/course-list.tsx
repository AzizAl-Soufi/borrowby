'use client';

import Link from 'next/link';
import { CardGrid } from '@/components/site/card-grid';
import { PageSection } from '@/components/site/page-section';
import { ProgressCard } from '@/components/site/progress-card';
import { courseHref, courses, lessonsIn } from '@/lib/course/catalog';
import { nextLesson } from '@/lib/course/next-lesson';
import { chaptersOf } from '@/lib/course/select';
import { useProgress } from '@/lib/progress/store';

/** Up to four courses fill rows of two. More go in rows of three. */
const SIZE = courses.length > 4 ? 'third' : 'half';

export function CourseList() {
  const progress = useProgress();
  const next = nextLesson(progress);
  return (
    <PageSection centred id="courses" title="Courses" description="Each one starts with small steps. XP, gems and your streak count across all of them.">
      <CardGrid>
        {courses.map(course => {
          const lessons = lessonsIn(course);
          return (
            <ProgressCard
              key={course.id}
              title={course.title}
              summary={course.summary}
              emblem={course.emblem}
              finished={lessons.filter(l => progress.done[l.key]).length}
              total={lessons.length}
              draft={chaptersOf(course).some(c => c.draft)}
              size={SIZE}
              current={next?.course === course.id}
            >
              <Link href={courseHref(course.id)}>{course.title}</Link>
            </ProgressCard>
          );
        })}
      </CardGrid>
    </PageSection>
  );
}
