import { STORAGE_KEY } from '@/lib/progress/storage-key';

// Runs before the first paint, so that the saved theme and pane width do not flash.
const SCRIPT = `try {
  const saved = JSON.parse(localStorage.getItem('${STORAGE_KEY}')) || {};
  const root = document.documentElement;
  if (saved.theme === 'light') root.dataset.theme = 'light';
  if (Number.isFinite(saved.pane)) root.style.setProperty('--pane', 'min(' + saved.pane + 'px, 60%)');
} catch {}`;

export const EarlySettings = () => <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
