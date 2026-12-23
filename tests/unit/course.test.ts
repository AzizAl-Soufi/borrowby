import assert from 'node:assert/strict';
import test from 'node:test';
import { courses } from '../../content/index.ts';
import { chaptersOf, summarize } from '../../src/lib/course/select.ts';

const chapters = courses.flatMap(chaptersOf);
const unique = (values: string[]) => new Set(values).size === values.length;

test('course and chapter ids are unique across all courses', () => {
  assert.ok(unique(courses.map(c => c.id)));
  assert.ok(unique(chapters.map(c => c.id)), 'saved progress uses the chapter id without the course');
});

test('the first course keeps the chapter ids of the saved progress', () => {
  assert.deepEqual(chaptersOf(courses[0]).filter(c => !c.optional).map(c => c.id), Array.from({ length: 20 }, (_, i) => `ch${String(i + 1).padStart(2, '0')}`));
});

test('a course builds only on published courses', () => {
  for (const course of courses) for (const id of course.after ?? []) assert.ok(courses.some(c => c.id === id), `${course.id} names ${id}`);
});

test('lesson keys are unique', () => {
  assert.ok(unique(courses.flatMap(c => chaptersOf(summarize(c)).flatMap(chapter => chapter.lessons.map(l => l.key)))));
});

test('the course list has no lesson text', () => {
  const [lesson] = chaptersOf(summarize(courses[0]))[0].lessons;
  assert.deepEqual(Object.keys(lesson).sort(), ['chapter', 'course', 'difficulty', 'draft', 'key', 'kind', 'optional', 'title', 'type']);
});
