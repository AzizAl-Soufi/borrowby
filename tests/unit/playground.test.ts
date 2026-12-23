import assert from 'node:assert/strict';
import test from 'node:test';
import { buildReport, trimNoise } from '../../src/lib/playground/report.ts';
import { withTests } from '../../src/lib/playground/with-tests.ts';

const lesson = {
  tests: '#[test]\nfn adds_up() {}\n\n#[test]\n#[should_panic]\nfn stops_early() {}',
  expected: 'hi',
};
const reply = (success: boolean, stdout: string, stderr = '') => ({ success, stdout, stderr });

test('every test that passed becomes a passed check', () => {
  const run = reply(true, 'test tests::adds_up ... ok\ntest tests::stops_early - should panic ... ok\n');
  const report = buildReport(lesson, run, reply(true, 'hi\n'));
  assert.equal(report.ok, true);
  assert.deepEqual(report.checks.map(c => [c.name, c.status]), [
    ['adds up', 'passed'], ['stops early', 'passed'], ['output of main matches', 'passed'],
  ]);
});

test('a failed test keeps its panic message', () => {
  const run = reply(false, 'test tests::adds_up ... FAILED\ntest tests::stops_early - should panic ... ok\n\nfailures:\n\n---- tests::adds_up stdout ----\nassertion failed\n\nfailures:\n    tests::adds_up\n');
  const report = buildReport(lesson, run, reply(true, 'other'));
  assert.equal(report.ok, false);
  assert.equal(report.compiled, true);
  assert.match(report.failureDetails, /assertion failed/);
  assert.equal(report.output, 'other');
});

test('code that does not compile runs no checks', () => {
  const report = buildReport(lesson, reply(false, '', '   Compiling playground v0.0.1\nerror[E0382]: borrow of moved value\nerror: could not compile `playground`'), reply(false, ''));
  assert.equal(report.compiled, false);
  assert.ok(report.checks.every(c => c.status === 'not run'));
  assert.equal(report.compilerMessages, 'error[E0382]: borrow of moved value');
});

test('Cargo progress lines are removed', () => {
  assert.equal(trimNoise('   Compiling a\n    Finished dev\nwarning: unused'), 'warning: unused');
});

test('tests are indented inside their module', () => {
  assert.match(withTests('fn main() {}\n', '#[test]\nfn a() {}'), /mod tests \{\n {4}use super::\*;\n\n {4}#\[test\]\n {4}fn a\(\) \{\}\n\}/);
});
