import { LEGACY_XP } from './legacy.ts';
import { FREEZE_MAX } from './rules.ts';
import type { Progress, QuestDay } from './types.ts';

const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const isText = (v: unknown): v is string => typeof v === 'string';
const isNumber = (v: unknown): v is number => Number.isFinite(v);
const isSet = (v: unknown): v is true => Boolean(v);
const count = (v: unknown) => (isNumber(v) && v > 0 ? Math.floor(v) : 0);

function pick<T>(v: unknown, ok: (x: unknown) => x is T): Record<string, T> {
  return Object.fromEntries(Object.entries(record(v)).filter((entry): entry is [string, T] => ok(entry[1])));
}

function cleanQuests(v: unknown): QuestDay | null {
  const quests = record(v);
  if (!isText(quests.day) || !Array.isArray(quests.list)) return null;
  return { day: quests.day, list: quests.list.filter(isText), got: pick(quests.got, isSet) };
}

/** Turns anything parsed from storage or an export into a complete state. Older saves lack the newer fields. */
export function cleanProgress(input?: unknown): Progress {
  const d = record(input);
  const s: Progress = {
    done: pick(d.done, isText),
    code: pick(d.code, isText),
    codeFor: pick(d.codeFor, isText),
    pane: isNumber(d.pane) ? d.pane : null,
    theme: d.theme === 'light' ? 'light' : 'dark',
    side: d.side !== false,
    last: isText(d.last) ? d.last : null,
    earned: pick(d.earned, isNumber),
    fails: pick(d.fails, isNumber),
    peeked: pick(d.peeked, isSet),
    first: pick(d.first, isSet),
    claimed: pick(d.claimed, isSet),
    spree: count(d.spree),
    best: count(d.best),
    gems: count(d.gems),
    freezes: Math.min(count(d.freezes), FREEZE_MAX),
    frozen: Array.isArray(d.frozen) ? d.frozen.filter(isText) : [],
    quests: cleanQuests(d.quests),
  };
  for (const key in s.done) s.earned[key] ??= LEGACY_XP[key] ?? 10;
  return s;
}
