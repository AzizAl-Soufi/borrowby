import assert from 'node:assert/strict';
import test from 'node:test';
import { cleanProgress } from '../../src/lib/game/index.ts';
import { hashText } from '../../src/lib/hash.ts';
import { savedCode, saveCode } from '../../src/lib/progress/code.ts';
import { highlight } from '../../src/lib/highlight.ts';

test('the starter hash never changes', () => {
  // Taken from the first version of the app. A different result would hide everyone's saved code.
  assert.equal(hashText('fn main() {}\n'), '206e3j');
});

test('saved code is shown only for the starter it was written for', () => {
  const s = cleanProgress();
  saveCode(s, 'ch01/a', 'old', 'mine');
  assert.equal(savedCode(s, 'ch01/a', 'old'), 'mine');
  assert.equal(savedCode(s, 'ch01/a', 'new'), 'new');
  assert.equal(s.code['ch01/a'], 'mine', 'the code stays in storage');
});

test('going back to the starter removes the saved code', () => {
  const s = cleanProgress();
  saveCode(s, 'ch01/a', 'old', 'mine');
  saveCode(s, 'ch01/a', 'old', 'old');
  assert.deepEqual([s.code, s.codeFor], [{}, {}]);
});

test('highlighting keeps every character', () => {
  const source = 'fn main() { let s = "a\\"b"; // note\n  println!("{}", 1_000u32); }\n';
  assert.equal(highlight(source).map(t => (typeof t === 'string' ? t : t.text)).join(''), source);
});
