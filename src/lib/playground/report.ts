import type { PlaygroundReply } from './client.ts';

export type CheckStatus = 'passed' | 'failed' | 'not run';

export interface Check {
  name: string;
  status: CheckStatus;
}

export interface TestReport {
  ok: boolean;
  /** False when the compiler stopped before any test ran. */
  compiled: boolean;
  checks: Check[];
  compilerMessages: string;
  failureDetails: string;
  /** What main printed, when a check failed and the task compares it. */
  output: string;
}

/** Drops the lines Cargo prints about its own work. */
export const trimNoise = (text: string) =>
  text
    .split('\n')
    .filter(line => !/^\s*(Compiling|Finished|Running|Blocking|Doc-tests)\b|^error: (could not compile|test failed)|RUST_BACKTRACE|^warning: build failed/.test(line))
    .join('\n')
    .trim();

export const testNames = (tests: string): string[] =>
  [...tests.matchAll(/#\[test\][\s\S]*?fn (\w+)/g)].map(m => m[1]);

/**
 * Turns the replies of the Playground into one check for each test.
 * `main` is the reply of a normal run, sent only when the task has expected output.
 */
export function buildReport(lesson: { tests: string; expected?: string }, run: PlaygroundReply, main: PlaygroundReply | null): TestReport {
  const results = new Map<string, CheckStatus>();
  for (const [, name, result] of run.stdout.matchAll(/^test (?:\S*::)?(\w+)(?: - should panic)? \.\.\. (ok|FAILED)/gm)) {
    results.set(name, result === 'ok' ? 'passed' : 'failed');
  }
  const checks: Check[] = testNames(lesson.tests).map(name => ({
    name: name.replaceAll('_', ' '),
    status: results.get(name) ?? 'not run',
  }));
  if (main && lesson.expected !== undefined) {
    const same = main.stdout.trimEnd() === lesson.expected.trimEnd();
    checks.push({ name: 'output of main matches', status: !main.success ? 'not run' : same ? 'passed' : 'failed' });
  }
  const ok = run.success && checks.every(c => c.status === 'passed');
  const panics = run.stdout.match(/^---- [\s\S]*?(?=^failures:$)/m);
  return {
    ok,
    compiled: results.size > 0,
    checks,
    compilerMessages: ok ? '' : trimNoise(run.stderr),
    failureDetails: panics ? trimNoise(panics[0]) : '',
    output: !ok && main?.success ? main.stdout : '',
  };
}
