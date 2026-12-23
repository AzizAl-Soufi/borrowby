import type { LessonSummary } from '../course/types.ts';

/** A lesson as the game rules see it. */
export type Item = Pick<LessonSummary, 'key' | 'chapter' | 'type' | 'kind' | 'difficulty'> & {
  /** Its chapter still gets new lessons, so it cannot be finished yet and pays no chapter gems. */
  draft?: boolean;
};

/** A calendar day in local time, such as 2026-05-01. */
export type Day = string;

export interface QuestDay {
  day: Day;
  list: string[];
  got: Record<string, boolean>;
}

/** Everything the app saves in the browser. The field names are part of the export format. */
export interface Progress {
  /** The day each lesson was finished, by lesson key. */
  done: Record<string, Day>;
  /** Code the learner changed, by lesson key. */
  code: Record<string, string>;
  /** Hash of the starter that the saved code was written for. */
  codeFor: Record<string, string>;
  /** Width of the reading pane in pixels. */
  pane: number | null;
  theme: 'light' | 'dark';
  side: boolean;
  last: string | null;
  earned: Record<string, number>;
  fails: Record<string, number>;
  peeked: Record<string, boolean>;
  first: Record<string, boolean>;
  claimed: Record<string, boolean>;
  spree: number;
  best: number;
  gems: number;
  freezes: number;
  frozen: Day[];
  quests: QuestDay | null;
}

export interface QuestStatus {
  text: string;
  goal: number;
  have: number;
  done: boolean;
  gems: number;
}

export interface DailyQuest extends QuestStatus {
  id: string;
}

export interface ChapterResult {
  items: number;
  xp: number;
  first: number;
  gems: number;
}

/** What a first pass of a lesson earned. */
export interface Reward {
  xp: number;
  gems: number;
  first: boolean;
  /** First tries in a row, this one included. */
  spree: number;
  quests: QuestStatus[];
  chest: ChapterResult | null;
}
