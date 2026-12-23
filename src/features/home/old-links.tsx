'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { findLesson, lessonHref } from '@/lib/course/catalog';

/** Opens the lesson for addresses of the first version, such as #/ch01/first-error. */
export function OldLinks() {
  const router = useRouter();
  useEffect(() => {
    const follow = () => {
      const lesson = location.hash.startsWith('#/') ? findLesson(location.hash.slice(2)) : undefined;
      if (lesson) router.replace(lessonHref(lesson));
    };
    follow();
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, [router]);
  return null;
}
