import { addDays } from './days.ts';
import { FREEZE_COST, FREEZE_MAX } from './rules.ts';
import type { Day, Progress } from './types.ts';

/** Consecutive days up to today. A frozen day keeps the chain but adds nothing. Today may still be empty. */
export function streak(s: Progress, today: Day): number {
  const active = new Set(Object.values(s.done));
  const frozen = new Set(s.frozen);
  let day = active.has(today) ? today : addDays(today, -1);
  let days = 0;
  while (active.has(day) || frozen.has(day)) {
    if (active.has(day)) days++;
    day = addDays(day, -1);
  }
  return days;
}

/** Spends freezes on missed days, only when they are enough to save the whole chain. Returns how many it spent. */
export function settle(s: Progress, today: Day): number {
  const practised = Object.values(s.done);
  const lastCovered = [...practised, ...s.frozen].filter(d => d < today).sort().at(-1);
  if (!lastCovered || practised.includes(today)) return 0;
  const missed: Day[] = [];
  for (let d = addDays(lastCovered, 1); d < today && missed.length <= FREEZE_MAX; d = addDays(d, 1)) missed.push(d);
  if (missed.length > s.freezes) return 0;
  s.frozen.push(...missed);
  s.freezes -= missed.length;
  return missed.length;
}

export function buyFreeze(s: Progress): boolean {
  if (s.gems < FREEZE_COST || s.freezes >= FREEZE_MAX) return false;
  s.gems -= FREEZE_COST;
  s.freezes++;
  return true;
}
