'use client';

import { Button } from '@/components/ui/button';
import { Container } from '@/components/ui/container';
import { Icon } from '@/components/ui/icon';
import { Meter } from '@/components/ui/meter';
import { notify } from '@/components/ui/notice';
import { chapters, lessons } from '@/lib/course/catalog';
import { buyFreeze, dayKey, FREEZE_COST, FREEZE_MAX, LEVEL_XP, levelOf, streak, totalXp } from '@/lib/game';
import { updateProgress, useProgress } from '@/lib/progress/store';
import { plural } from '@/lib/text';
import { DailyQuests } from './daily-quests';
import styles from './progress-section.module.css';

export function ProgressSection() {
  const progress = useProgress();
  const xp = totalXp(progress);
  const level = levelOf(xp);
  const days = streak(progress, dayKey());
  const finishedChapters = chapters.filter(c => !c.draft && c.lessons.every(l => progress.done[l.key])).length;
  const finishedLessons = lessons.filter(l => progress.done[l.key]).length;
  return (
    <section className={styles.section} id="progress">
      <Container className={styles.split}>
        <div className={styles.rank}>
          <h2>You are on level {level}</h2>
          <Meter className={styles.meter} value={xp % LEVEL_XP} max={LEVEL_XP} label={`Experience toward level ${level + 1}`} />
          <p className="muted small">{xp % LEVEL_XP} of {LEVEL_XP} XP to level {level + 1}</p>
          <p className={styles.summary}>
            You have finished {plural(finishedChapters, 'chapter')} and {plural(finishedLessons, 'lesson')}.{' '}
            {days ? `You have practised ${plural(days, 'day')} in a row.` : 'Finish a step to start your streak.'}
          </p>
          <div className={styles.purse}>
            <span className={styles.gems}><Icon name="gem" />{plural(progress.gems, 'gem')}</span>
            <span className={styles.spree}><Icon name="flame" />{progress.spree === 1 ? '1 first try in a row' : `${progress.spree} first tries in a row`}</span>
          </div>
          <Freezes held={progress.freezes} gems={progress.gems} />
        </div>
        <div>
          <h2>Today’s quests</h2>
          <p className="muted">New quests arrive at midnight. Each pays gems.</p>
          <DailyQuests />
        </div>
      </Container>
    </section>
  );
}

function Freezes({ held, gems }: { held: number; gems: number }) {
  if (held >= FREEZE_MAX) return <p className="muted small">You hold {held} streak freezes.</p>;
  const buy = () => {
    if (updateProgress(buyFreeze)) notify('You bought a streak freeze.');
  };
  return (
    <>
      <Button disabled={gems < FREEZE_COST} onClick={buy}>Buy a freeze for {FREEZE_COST} gems</Button>
      <p className="muted small">{held ? `You hold ${plural(held, 'freeze')}. It covers one missed day.` : 'A freeze covers one missed day.'}</p>
    </>
  );
}
