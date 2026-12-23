'use client';

import { updateProgress, useProgress } from '@/lib/progress/store';
import { Button } from '../ui/button';
import { Icon } from '../ui/icon';

export function ThemeToggle({ className }: { className?: string }) {
  const { theme } = useProgress();
  const other = theme === 'dark' ? 'light' : 'dark';
  const label = other === 'light' ? 'Light theme' : 'Dark theme';
  return (
    <Button variant="ghost" square className={className} aria-label={label} title={label} onClick={() => updateProgress(s => { s.theme = other; })}>
      <Icon name={other} />
    </Button>
  );
}
