// Write src/generated/catalog.json: the list of courses without lesson text, for the browser.
import fs from 'node:fs';
import path from 'node:path';
import { courses } from '../content/index.ts';
import { summarize } from '../src/lib/course/select.ts';
import { root } from './load.mjs';

const file = path.join(root, 'src', 'generated', 'catalog.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(courses.map(summarize)));
