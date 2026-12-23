import { chapterQuest, dailyQuests, ensureQuests } from './quests.ts';
import { CHEST_GEMS, worth } from './rules.ts';
import type { Day, Item, Progress, Reward } from './types.ts';

export function fail(s: Progress, key: string): void {
  if (s.done[key]) return;
  s.fails[key] = (s.fails[key] ?? 0) + 1;
  s.spree = 0;
}

/** The learner opened the solution. */
export function peek(s: Progress, key: string): void {
  if (s.done[key]) return;
  s.peeked[key] = true;
  s.spree = 0;
}

/**
 * Records a first pass and returns what it earned, or null when the lesson was already done.
 * `unchecked` marks a pass the app could not test: it earns XP but is not a first try.
 */
export function pass(s: Progress, items: Item[], item: Item, today: Day, { unchecked = false } = {}): Reward | null {
  if (s.done[item.key]) return null;
  ensureQuests(s, items, today);
  const first = !unchecked && !s.fails[item.key] && !s.peeked[item.key];
  const reward: Reward = { xp: worth(s, item), gems: 0, first, spree: 0, quests: [], chest: null };
  s.done[item.key] = today;
  s.earned[item.key] = reward.xp;
  if (first) {
    s.first[item.key] = true;
    s.spree++;
    s.best = Math.max(s.best, s.spree);
  }
  reward.spree = s.spree;
  if (item.kind === 'challenge' && !unchecked) reward.gems += item.difficulty;
  payDailyQuests(s, items, reward);
  if (!item.draft) payChapter(s, items, item.chapter, reward);
  s.gems += reward.gems;
  return reward;
}

function payDailyQuests(s: Progress, items: Item[], reward: Reward): void {
  for (const quest of dailyQuests(s, items)) {
    if (!quest.done || !s.quests || s.quests.got[quest.id]) continue;
    s.quests.got[quest.id] = true;
    reward.gems += quest.gems;
    reward.quests.push(quest);
  }
}

function payChapter(s: Progress, items: Item[], chapter: string, reward: Reward): void {
  const quest = chapterQuest(s, items, chapter);
  if (quest.done && !s.claimed[`quest:${chapter}`]) {
    s.claimed[`quest:${chapter}`] = true;
    reward.gems += quest.gems;
    reward.quests.push(quest);
  }
  const inside = items.filter(i => i.chapter === chapter);
  if (inside.every(i => s.done[i.key]) && !s.claimed[`chest:${chapter}`]) {
    s.claimed[`chest:${chapter}`] = true;
    reward.gems += CHEST_GEMS;
    reward.chest = {
      items: inside.length,
      xp: inside.reduce((n, i) => n + (s.earned[i.key] ?? 0), 0),
      first: inside.filter(i => s.first[i.key]).length,
      gems: CHEST_GEMS,
    };
  }
}
