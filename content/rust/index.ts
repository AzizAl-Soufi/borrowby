import type { Course } from '../../src/lib/course/types.ts';
import ch01 from './ch01.ts';
import ch02 from './ch02.ts';
import ch03 from './ch03.ts';
import ch04 from './ch04.ts';
import ch05 from './ch05.ts';
import ch06 from './ch06.ts';
import ch07 from './ch07.ts';
import ch08 from './ch08.ts';
import ch09 from './ch09.ts';
import ch10 from './ch10.ts';
import ch11 from './ch11.ts';
import ch12 from './ch12.ts';
import ch13 from './ch13.ts';
import ch14 from './ch14.ts';
import ch15 from './ch15.ts';
import ch16 from './ch16.ts';
import ch17 from './ch17.ts';
import ch18 from './ch18.ts';
import ch19 from './ch19.ts';
import ch20 from './ch20.ts';
import intro from './intro.ts';

export default {
  id: 'rust',
  kind: 'course',
  title: 'Learn Rust',
  summary: 'From a first program to macros, async and a concurrent data store.',
  emblem: 'ch05',
  folder: 'exercises',
  edition: '2021',
  levels: [
    {
      id: 'intro',
      name: 'Intro',
      goal: 'Optional. Try the editor, see what Rust is good at and set up your computer.',
      chapters: [intro],
    },
    {
      id: 'beginner',
      name: 'Beginner',
      goal: 'Write small programs with structs, and explain ownership and borrowing.',
      chapters: [ch01, ch02, ch03, ch04, ch05],
    },
    {
      id: 'intermediate',
      name: 'Intermediate',
      goal: 'Build a tested program with enums, errors, traits, collections and threads.',
      chapters: [ch06, ch07, ch08, ch09, ch10, ch11, ch12],
    },
    {
      id: 'advanced',
      name: 'Advanced',
      goal: 'Design library APIs, write sound unsafe code and build concurrent and async systems.',
      chapters: [ch13, ch14, ch15, ch16, ch17, ch18, ch19, ch20],
    },
  ],
} satisfies Course;
