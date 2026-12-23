import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import { Markdown } from '@/components/content/markdown';
import { TextPage } from '@/components/site/text-page';

export const metadata: Metadata = { title: 'Privacy' };

export default function Page() {
  // PRIVACY.md in the repository is the only copy of the text.
  const text = fs.readFileSync(path.join(process.cwd(), 'PRIVACY.md'), 'utf8');
  return <TextPage><Markdown>{text}</Markdown></TextPage>;
}
