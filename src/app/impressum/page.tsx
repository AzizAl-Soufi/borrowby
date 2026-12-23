import type { Metadata } from 'next';
import { TextPage } from '@/components/site/text-page';
import { operator } from '@/config/operator';

export const metadata: Metadata = { title: 'Impressum' };

export default function Page() {
  const { name, address, email } = operator;
  return (
    <TextPage>
      <h1>Impressum</h1>
      {name && address.length > 0 ? (
        <>
          <p>Responsible for this website:</p>
          <address style={{ fontStyle: 'normal', whiteSpace: 'pre-line' }}>{[name, ...address].join('\n')}</address>
        </>
      ) : <p className="fail">The name and address of the operator are not filled in yet. Add them in src/config/operator.ts.</p>}
      {email && <p style={{ marginTop: 'var(--space-4)' }}>Email: <a href={`mailto:${email}`}>{email}</a></p>}
    </TextPage>
  );
}
