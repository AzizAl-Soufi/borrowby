import { LICENCE_FILES, readLicence } from '@/lib/licences';

export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => Object.keys(LICENCE_FILES).map(file => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return new Response(readLicence(file), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
