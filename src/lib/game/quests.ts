import { hashNumber } from '../hash.ts';
import { CHAPTER_GEMS, DAILY_GEMS } from './rules.ts';
import type { DailyQuest, Day, Item, Progress, QuestStatus } from './types.ts';

interface Quest {
  text: string;
  goal: number;
  /** Open lessons that must exist before the quest is offered. Defaults to the goal. */
  needs?: number;
  /** Whether finishing this open lesson could count. `started` holds the chapters in progress. */
  fits: (item: Item, started: Set<string>) => boolean;
  /** How much a lesson finished today adds. */
  counts: (item: Item, s: Progress) => number;
}

const isCode = (i: Item) => i.type === 'code';
const isQuiz = (i: Item) => i.type === 'quiz';

const QUESTS: Record<string, Quest> = {
  steps3: { text: 'Finish 3 steps', goal: 3, fits: i => i.kind === 'step', counts: i => Number(i.kind === 'step') },
  code2: { text: 'Pass 2 code tasks', goal: 2, fits: isCode, counts: i => Number(isCode(i)) },
  first1: { text: 'Pass a code task on the first try', goal: 1, fits: isCode, counts: (i, s) => (isCode(i) && s.first[i.key] ? 1 : 0) },
  first3: { text: 'Pass 3 lessons on the first try', goal: 3, fits: () => true, counts: (i, s) => (s.first[i.key] ? 1 : 0) },
  quiz1: { text: 'Answer a quiz on the first try', goal: 1, fits: isQuiz, counts: (i, s) => (isQuiz(i) && s.first[i.key] ? 1 : 0) },
  xp60: { text: 'Earn 60 XP', goal: 60, needs: 3, fits: () => true, counts: (i, s) => s.earned[i.key] ?? 0 },
  // Only offered when an unsolved challenge sits in a chapter the learner has worked in.
  challenge: {
    text: 'Finish a challenge',
    goal: 1,
    fits: (i, started) => i.kind === 'challenge' && started.has(i.chapter),
    counts: i => Number(i.kind === 'challenge'),
  },
};
const QUESTS_PER_DAY = 3;
/** Finished lessons that make a chapter count as started. */
const STARTED_AT = 3;

/** Picks the quests once per day and keeps them until midnight. */
export function ensureQuests(s: Progress, items: Item[], today: Day): void {
  if (s.quests?.day === today) return;
  const open = items.filter(i => !s.done[i.key]);
  const finished: Record<string, number> = {};
  for (const i of items) if (s.done[i.key]) finished[i.chapter] = (finished[i.chapter] ?? 0) + 1;
  const started = new Set(Object.keys(finished).filter(chapter => finished[chapter] >= STARTED_AT));
  const list = Object.entries(QUESTS)
    .filter(([, q]) => open.filter(i => q.fits(i, started)).length >= (q.needs ?? q.goal))
    .map(([id]) => ({ id, order: hashNumber(today + id) }))
    .sort((a, b) => a.order - b.order)
    .slice(0, QUESTS_PER_DAY)
    .map(q => q.id);
  s.quests = { day: today, list, got: {} };
}

export function dailyQuests(s: Progress, items: Item[]): DailyQuest[] {
  if (!s.quests) return [];
  const { day, list, got } = s.quests;
  const finished = items.filter(i => s.done[i.key] === day);
  return list.filter(id => id in QUESTS).map(id => {
    const { text, goal, counts } = QUESTS[id];
    const have = finished.reduce((n, i) => n + counts(i, s), 0);
    return { id, text, goal, have: Math.min(have, goal), done: Boolean(got[id]) || have >= goal, gems: DAILY_GEMS };
  });
}

/** One quest for each chapter: its challenges, or all of it when it has none yet. */
export function chapterQuest(s: Progress, items: Item[], chapter: string): QuestStatus {
  const inside = items.filter(i => i.chapter === chapter);
  const challenges = inside.filter(i => i.kind === 'challenge');
  const target = challenges.length ? challenges : inside;
  const have = target.filter(i => s.done[i.key]).length;
  return {
    text: challenges.length ? 'Finish both challenges' : 'Finish every lesson',
    goal: target.length,
    have,
    done: have === target.length,
    gems: CHAPTER_GEMS,
  };
}
