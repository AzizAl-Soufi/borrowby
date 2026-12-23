import type { Course } from '../../src/lib/course/types.ts';
import http01 from './http01.ts';
import http02 from './http02.ts';
import http03 from './http03.ts';
import http04 from './http04.ts';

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
      id: 'messages',
      name: 'Requests and answers',
      goal: 'Read requests from a connection and answer them. Four of eight planned chapters are ready.',
      chapters: [http01, http02, http03, http04],
    },
  ],
} satisfies Course;
