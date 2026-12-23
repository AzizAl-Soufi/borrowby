'use client';

import { cx } from '@/components/ui/cx';
import { Meter } from '@/components/ui/meter';
import { Stat } from '@/components/ui/stat';
import { lessons } from '@/lib/course/catalog';
import { dailyQuests } from '@/lib/game';
import { useProgress } from '@/lib/progress/store';
import styles from './daily-quests.module.css';

export function DailyQuests() {
  const progress = useProgress();
  // The quests of the day are picked in the browser, so the prerendered page has none yet.
  if (!progress.quests) return null;
  const quests = dailyQuests(progress, lessons);
  if (!quests.length) return <p className="muted">You have finished everything, so there is nothing to ask for.</p>;
  return (
    <ul className={styles.quests}>
      {quests.map(quest => (
        <li key={quest.id}>
          <span className={cx(quest.done && 'muted')}>{quest.text}</span>
          <Meter className={styles.meter} value={quest.done ? quest.goal : quest.have} max={quest.goal} label={quest.text} tone={quest.done ? 'done' : 'progress'} />
          <span className={cx(styles.tally, 'muted small')}>{quest.done ? 'Done' : `${quest.have} of ${quest.goal}`}</span>
          <Stat icon="gem" value={quest.gems} label="gems" />
        </li>
      ))}
    </ul>
  );
}
