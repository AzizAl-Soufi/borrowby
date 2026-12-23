import type { Day } from './types.ts';

const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar days are local. */
export const dayKey = (d = new Date()): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Noon keeps the arithmetic clear of daylight saving changes. */
export function addDays(key: Day, n: number): Day {
  const [year, month, day] = key.split('-').map(Number);
  return dayKey(new Date(year, month - 1, day + n, 12));
}
