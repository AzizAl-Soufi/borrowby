import type { Course } from '../../src/lib/course/types.ts';
import http01 from './http01.ts';

export default {
  id: 'http',
  kind: 'course',
  title: 'HTTP From the Socket Up',
  summary: 'Write an HTTP/1.1 server on plain TCP, with nothing but the standard library.',
  emblem: 'http01',
  after: ['rust'],
  folder: 'projects/http',
  edition: '2024',
  levels: [
    {
      id: 'connection',
      name: 'The connection',
      goal: 'Read and write HTTP on a TCP connection. This is the first of eight planned chapters.',
      chapters: [http01],
    },
  ],
} satisfies Course;
