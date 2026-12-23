import type { Edition } from '../course/types.ts';

export const PLAYGROUND_HOST = 'play.rust-lang.org';
const TIMEOUT_MS = 20_000;

export interface PlaygroundReply {
  success: boolean;
  stdout: string;
  stderr: string;
}

interface ExecuteOptions {
  edition: Edition;
  tests?: boolean;
  signal?: AbortSignal;
}

/** Runs code on the public Rust Playground. Throws when it cannot be reached or answers with something else. */
export async function execute(code: string, { edition, tests = false, signal }: ExecuteOptions): Promise<PlaygroundReply> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const response = await fetch(`https://${PLAYGROUND_HOST}/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: JSON.stringify({ channel: 'stable', mode: 'debug', edition, crateType: 'bin', tests, code, backtrace: false }),
  });
  if (!response.ok) throw new Error(`The Playground answered with HTTP ${response.status}`);
  const data = await response.json();
  if (typeof data?.success !== 'boolean') throw new Error('The Playground sent an unexpected reply');
  return { success: data.success, stdout: data.stdout ?? '', stderr: data.stderr ?? '' };
}
