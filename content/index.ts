import type { Course } from '../src/lib/course/types.ts';
import http from './http/index.ts';
import parcelCli from './parcel-cli/index.ts';
import rust from './rust/index.ts';

// Every published course, in the order of the landing page. Add a course once it has finished lessons.
// Chapter ids must be unique across all courses, because saved progress uses them without the course.
export const courses: Course[] = [rust, parcelCli, http];
