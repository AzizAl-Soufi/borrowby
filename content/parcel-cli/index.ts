import type { Course } from '../../src/lib/course/types.ts';
import cli from './cli.ts';

export default {
  id: 'parcel-cli',
  kind: 'project',
  title: 'Build a parcel tracking CLI',
  summary: 'A command-line tool that keeps parcels in a JSON file, built with the crates used at work.',
  emblem: 'cli',
  after: ['rust'],
  folder: 'projects/parcel-cli',
  edition: '2024',
  levels: [
    {
      id: 'lessons',
      name: 'Lessons',
      goal: 'Each lesson adds one part of the tool.',
      chapters: [cli],
    },
  ],
} satisfies Course;
