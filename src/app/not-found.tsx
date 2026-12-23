import type { Metadata } from 'next';
import { TextPage } from '@/components/site/text-page';
import { ButtonLink } from '@/components/ui/button';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <TextPage>
      <h1>This page does not exist</h1>
      <p>The address may have a typo, or the page has moved. Every course is listed on the landing page.</p>
      <ButtonLink variant="primary" href="/">All courses</ButtonLink>
    </TextPage>
  );
}
