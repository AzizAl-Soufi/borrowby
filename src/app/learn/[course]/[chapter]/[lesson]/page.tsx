import { courses } from '@content';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LessonPage } from '@/features/lesson/lesson-page';
import { chaptersOf, lessonsOf } from '@/lib/course/select';

interface Props {
  params: Promise<{ course: string; chapter: string; lesson: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () =>
  courses.flatMap(course => chaptersOf(course).flatMap(chapter =>
    lessonsOf(chapter).map(lesson => ({ course: course.id, chapter: chapter.id, lesson: lesson.id }))));

async function find({ params }: Props) {
  const ids = await params;
  const course = courses.find(c => c.id === ids.course);
  const chapter = course && chaptersOf(course).find(c => c.id === ids.chapter);
  const lesson = chapter && lessonsOf(chapter).find(l => l.id === ids.lesson);
  if (!course || !chapter || !lesson) notFound();
  return { course, chapter, lesson };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { course, chapter, lesson } = await find(props);
  return { title: lesson.title, description: `${lesson.title}. A lesson of ${course.title}, in the chapter ${chapter.title}.` };
}

export default async function Page(props: Props) {
  return <LessonPage {...await find(props)} />;
}
