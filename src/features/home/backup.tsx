'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { notify } from '@/components/ui/notice';
import { lessons } from '@/lib/course/catalog';
import { dayKey, ensureQuests, settle } from '@/lib/game';
import { EXPORT_NAME, getProgress, parseExport, replaceProgress } from '@/lib/progress/store';
import { SITE } from '@/lib/site';
import styles from './backup.module.css';

function exportProgress() {
  const file = new Blob([JSON.stringify(getProgress(), null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = EXPORT_NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function Backup() {
  const input = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);

  async function importProgress(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const progress = parseExport(await file.text());
    // Lets the same file be picked again.
    if (input.current) input.current.value = '';
    setFailed(!progress);
    if (!progress) return;
    settle(progress, dayKey());
    ensureQuests(progress, lessons, dayKey());
    replaceProgress(progress);
    notify('Your progress was imported.');
  }

  return (
    <div className={styles.backup}>
      <div>
        <h2 className={styles.title}>Back up your progress</h2>
        <p className="muted">Your progress is stored in this browser only. Export it to a file to keep a copy or move to another computer. An import replaces the progress in this browser.</p>
        <p className="fail" role="status">{failed && `That file is not a ${SITE.name} export.`}</p>
      </div>
      <div className={styles.actions}>
        <Button onClick={exportProgress}>Export progress</Button>
        <Button onClick={() => input.current?.click()}>Import progress</Button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={importProgress} />
      </div>
    </div>
  );
}
