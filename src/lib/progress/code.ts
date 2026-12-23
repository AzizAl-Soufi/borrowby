import type { Progress } from '../game/index.ts';
import { hashText } from '../hash.ts';

// Saved code belongs to one version of the starter. After a task is rewritten, the old code stays in storage but is not shown.

export function savedCode(s: Progress, key: string, starter: string): string {
  return s.codeFor[key] === hashText(starter) ? (s.code[key] ?? starter) : starter;
}

export function saveCode(s: Progress, key: string, starter: string, code: string): void {
  if (code === starter) {
    delete s.code[key];
    delete s.codeFor[key];
  } else {
    s.code[key] = code;
    s.codeFor[key] = hashText(starter);
  }
}
