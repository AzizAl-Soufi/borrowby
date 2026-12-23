import fs from 'node:fs';
import path from 'node:path';

/** Licence texts that the published site must contain, by the name they are served under. */
export const LICENCE_FILES: Record<string, { source: string; covers: string }> = {
  'LICENSE.txt': { source: 'LICENSE', covers: 'The code of this course, and the Rust code inside the lessons (MIT)' },
  'LESSONS.txt': { source: 'content/LICENSE.txt', covers: 'The lessons (CC BY-SA 4.0)' },
  'GEIST.txt': { source: 'fonts/LICENSE-geist.txt', covers: 'The Geist font (OFL)' },
  'GEIST-MONO.txt': { source: 'fonts/LICENSE-geist-mono.txt', covers: 'The Geist Mono font (OFL)' },
  'LUCIDE.txt': { source: 'fonts/LICENSE-lucide.txt', covers: 'The Lucide icons (ISC, part MIT)' },
  'THIRD-PARTY-NOTICES.txt': { source: 'THIRD-PARTY-NOTICES.txt', covers: 'The npm packages in the pages you load' },
};

export const readLicence = (name: string) => fs.readFileSync(path.join(process.cwd(), LICENCE_FILES[name].source), 'utf8');
