import { SiteFrame } from '@/components/site/site-frame';
import { Backup } from './backup';
import { CourseList } from './course-list';
import { Hero } from './hero';
import { OldLinks } from './old-links';
import { ProgressSection } from './progress-section';

const TABS = [{ id: 'courses', name: 'Courses' }, { id: 'progress', name: 'Your progress' }];

export function HomePage() {
  return (
    <SiteFrame tabs={TABS} footer={<Backup />}>
      <OldLinks />
      <Hero />
      <CourseList />
      <ProgressSection />
    </SiteFrame>
  );
}
