import type { Metadata } from 'next';
import { CoursePage } from '@/features/course/course-page';
import { courses, getCourse } from '@/lib/course/catalog';

interface Props {
  params: Promise<{ course: string }>;
}

export const dynamicParams = false;

export const generateStaticParams = () => courses.map(({ id }) => ({ course: id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title, summary } = getCourse((await params).course);
  return { title, description: summary };
}

export default async function Page({ params }: Props) {
  return <CoursePage course={getCourse((await params).course)} />;
}
