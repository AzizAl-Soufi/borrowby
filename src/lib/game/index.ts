// Game rules: XP, gems, first tries in a row, day streak, freezes and quests.
// Functions over the saved state with no browser access, so node can test them (tests/unit/game.test.ts).
// Those that record something change the state they are given. The store hands them a copy.
export * from './attempts.ts';
export * from './days.ts';
export * from './progress.ts';
export * from './quests.ts';
export * from './rules.ts';
export * from './streak.ts';
export type * from './types.ts';
