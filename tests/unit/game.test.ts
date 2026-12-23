import assert from 'node:assert/strict';
import test from 'node:test';
import * as G from '../../src/lib/game/index.ts';

const item = (n: number | string, more: Partial<G.Item> = {}): G.Item => ({ key: `c/${n}`, chapter: 'c', type: 'code', kind: 'step', difficulty: 3, ...more });
const items = [1, 2, 3, 4].map(n => item(n)).concat(item(5, { type: 'quiz' }),
  item('a', { kind: 'challenge', difficulty: 5 }), item('b', { kind: 'challenge', difficulty: 6 }));
const state = (more?: unknown) => G.cleanProgress(more);
const done = (...days: string[]) => Object.fromEntries(days.map((d, i) => [`x/${i}`, d]));

/** A first pass, which always earns something. */
function passed(s: G.Progress, list: G.Item[], i: G.Item, options?: { unchecked: boolean }): G.Reward {
  const reward = G.pass(s, list, i, '2026-05-01', options);
  assert.ok(reward);
  return reward;
}

test('old save keeps lessons and XP', () => {
  const old = { done: { 'ch03/moves': '2026-01-02', 'ch20/server': '2026-01-03' }, code: { 'ch03/moves': 'x' }, theme: 'light', last: 'ch03/moves' };
  const s = state(old);
  assert.deepEqual(s.done, old.done);
  assert.equal(G.totalXp(s), 100);
  assert.equal(s.theme, 'light');
  assert.deepEqual([s.gems, s.spree, s.freezes, s.quests], [0, 0, 0, null]);
  assert.equal(G.totalXp(state(s)), 100, 'loading twice changes nothing');
});

test('junk becomes a safe state', () => {
  for (const junk of [null, 5, [], { done: 4, gems: -3, frozen: 'x', freezes: 99 }]) assert.equal(state(junk).gems, 0);
  assert.equal(state({ freezes: 99 }).freezes, G.FREEZE_MAX);
});

test('days cross months, years and leap days', () => {
  assert.equal(G.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(G.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(G.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(G.dayKey(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('streak counts back from today or yesterday', () => {
  const s = state({ done: done('2026-05-01', '2026-05-02', '2026-05-03') });
  assert.equal(G.streak(s, '2026-05-03'), 3);
  assert.equal(G.streak(s, '2026-05-04'), 3);
  assert.equal(G.streak(s, '2026-05-05'), 0);
});

test('a freeze covers one missed day', () => {
  const s = state({ done: done('2026-05-01', '2026-05-02'), freezes: 1 });
  assert.equal(G.settle(s, '2026-05-03'), 0, 'nothing missed yet');
  assert.equal(G.settle(s, '2026-05-04'), 1);
  assert.deepEqual([s.freezes, s.frozen], [0, ['2026-05-03']]);
  assert.equal(G.streak(s, '2026-05-04'), 2);
  assert.equal(G.settle(s, '2026-05-04'), 0, 'settling twice spends nothing');
});

test('a freeze is kept when it cannot save the streak', () => {
  const s = state({ done: done('2026-05-01'), freezes: 1 });
  assert.equal(G.settle(s, '2026-05-04'), 0);
  assert.equal(s.freezes, 1);
  s.freezes = 2;
  assert.equal(G.settle(s, '2026-05-04'), 2);
  assert.equal(G.streak(s, '2026-05-04'), 1);
});

test('buying a freeze needs gems and room', () => {
  const s = state({ gems: 70 });
  assert.ok(G.buyFreeze(s) && G.buyFreeze(s));
  assert.deepEqual([s.gems, s.freezes], [10, 2]);
  assert.equal(G.buyFreeze(s), false);
});

test('spree counts first tries and a failure ends it', () => {
  const s = state();
  G.pass(s, items, items[0], '2026-05-01');
  G.pass(s, items, items[1], '2026-05-01');
  assert.equal(s.spree, 2);
  G.fail(s, 'c/3');
  assert.equal(s.spree, 0);
  assert.equal(passed(s, items, items[2]).first, false);
  assert.equal(s.best, 2);
  assert.equal(G.pass(s, items, items[2], '2026-05-02'), null, 'no second reward');
});

test('the solution halves the XP', () => {
  const s = state();
  G.peek(s, 'c/1');
  assert.equal(passed(s, items, items[0]).xp, 10);
  assert.equal(G.xpFor(items[0]), 20);
});

test('quests are stable for a day and skip what is not open', () => {
  const s = state();
  G.ensureQuests(s, items, '2026-05-01');
  assert.equal(s.quests?.list.length, 3);
  assert.ok(!s.quests?.list.includes('challenge'), 'no chapter started yet');
  const first = [...(s.quests?.list ?? [])];
  G.pass(s, items, items[0], '2026-05-01');
  G.ensureQuests(s, items, '2026-05-01');
  assert.deepEqual(s.quests?.list, first);
  const all = state({ done: Object.fromEntries(items.map(i => [i.key, '2026-04-01'])) });
  G.ensureQuests(all, items, '2026-05-01');
  assert.deepEqual(all.quests?.list, []);
});

test('quests, chapter quest and chest pay once', () => {
  const s = state();
  let gems = 0;
  let chest: G.ChapterResult | null = null;
  for (const i of items) {
    const got = passed(s, items, i);
    gems += got.gems;
    chest ??= got.chest;
  }
  assert.equal(gems, s.gems);
  assert.equal(s.gems, 3 * G.DAILY_GEMS + G.CHAPTER_GEMS + G.CHEST_GEMS + 11);
  assert.equal(chest?.items, 7);
  assert.ok(G.dailyQuests(s, items).every(q => q.done));
});

test('an unchecked pass is not a first try and gives no challenge gems', () => {
  const s = state();
  const got = passed(s, items, items[5], { unchecked: true });
  assert.equal(got.first, false);
  assert.equal(s.spree, 0);
});

test('an unfinished project pays XP but no chapter gems', () => {
  const draft = [item(1, { draft: true }), item(2, { draft: true })], s = state();
  for (const i of draft) assert.equal(passed(s, draft, i).chest, null);
  assert.deepEqual([Object.keys(s.done).length, s.claimed], [2, {}]);
});
