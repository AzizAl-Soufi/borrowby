import type { Item, Progress } from './types.ts';

export const FREEZE_COST = 30;
export const FREEZE_MAX = 2;
export const DAILY_GEMS = 5;
export const CHAPTER_GEMS = 20;
export const CHEST_GEMS = 15;
export const LEVEL_XP = 100;

export function xpFor(item: Item): number {
  if (item.kind === 'challenge') return 20 + 10 * item.difficulty;
  return item.type === 'quiz' ? 5 + 2 * item.difficulty : 5 + 5 * item.difficulty;
}

/** XP the learner can still earn. Opening the solution halves it. */
export const worth = (s: Progress, item: Item) => (s.peeked[item.key] ? Math.floor(xpFor(item) / 2) : xpFor(item));

export const totalXp = (s: Progress) => Object.values(s.earned).reduce((a, b) => a + b, 0);
export const levelOf = (xp: number) => 1 + Math.floor(xp / LEVEL_XP);
