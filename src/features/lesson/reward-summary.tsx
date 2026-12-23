import { Emblem } from '@/components/figures/emblem';
import { Icon } from '@/components/ui/icon';
import { getChapter, getLesson } from '@/lib/course/catalog';
import type { Reward } from '@/lib/game';
import { plural } from '@/lib/text';
import styles from './reward-summary.module.css';

/** What a first pass earned: XP, gems, finished quests, and the chapter result after its last lesson. */
export function RewardSummary({ reward, lessonKey }: { reward: Reward; lessonKey: string }) {
  const chapter = getChapter(getLesson(lessonKey).chapter);
  const { chest } = reward;
  return (
    <div className={styles.reward}>
      <p className={styles.earned}>
        <strong className={styles.xp}>+{reward.xp} XP</strong>
        {reward.gems > 0 && <strong className={styles.gems}>+{plural(reward.gems, 'gem')}</strong>}
        {reward.first && <span className="muted">{reward.spree > 1 ? `${reward.spree} first tries in a row` : 'Passed on the first try'}</span>}
      </p>
      {reward.quests.map(quest => (
        <p key={quest.text} className={styles.quest}>
          <Icon name="check" />
          <span>Quest done: {quest.text.toLowerCase()}. It paid {quest.gems} gems.</span>
        </p>
      ))}
      {chest && (
        <div className={styles.chapter}>
          <Emblem id={chapter.id} share={1} className={styles.emblem} />
          <div>
            <h3>{chapter.title} is finished</h3>
            <dl>
              <div><dt>lessons</dt><dd>{chest.items}</dd></div>
              <div><dt>XP earned</dt><dd>{chest.xp}</dd></div>
              <div><dt>first tries</dt><dd>{chest.first}</dd></div>
              <div><dt>bonus gems</dt><dd>{chest.gems}</dd></div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
