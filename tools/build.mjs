// Generate src/bin/*.rs in exercises/ and in the folder of each other course. Existing files are kept unless --force.
// Files of lessons that no longer exist are removed.
import fs from 'node:fs';
import path from 'node:path';
import { root, loadLessons, withTests } from './load.mjs';

const force = process.argv.includes('--force');
const dirOf = l => path.join(root, l.folder, 'src', 'bin');
const code = loadLessons().filter(l => l.type === 'code');
const wanted = new Set(code.map(l => `${l.bin}.rs`));
// Files with another prefix are the learner's own and stay.
const ownPrefixes = new Set(code.map(l => l.chapter));
let written = 0, kept = 0, removed = 0;
for (const dir of new Set(code.map(dirOf))) {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir))
    if (f.endsWith('.rs') && ownPrefixes.has(f.split('_')[0]) && !wanted.has(f)) { fs.rmSync(path.join(dir, f)); removed++; }
}
for (const l of code) {
  try {
    fs.writeFileSync(path.join(dirOf(l), `${l.bin}.rs`), withTests(l.starter, l.tests), { flag: force ? 'w' : 'wx' });
    written++;
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    kept++;
  }
}
console.log(`written ${written}, kept ${kept}, removed ${removed}`);
