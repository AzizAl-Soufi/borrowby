import type { Metadata } from 'next';
import { TextPage } from '@/components/site/text-page';
import { LICENCE_FILES } from '@/lib/licences';

export const metadata: Metadata = { title: 'Licences' };

// Plain links, because these are text files and not pages of the app.
const base = process.env.BASE_PATH ?? '';

export default function Page() {
  return (
    <TextPage>
      <h1>Licences</h1>
      <p>Each part of this site has its own licence. The full texts are here.</p>
      <ul>
        {Object.entries(LICENCE_FILES).map(([file, { covers }]) => <li key={file}><a href={`${base}/licences/${file}`}>{covers}</a></li>)}
      </ul>
    </TextPage>
  );
}
