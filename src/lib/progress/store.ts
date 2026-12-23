import { cleanProgress, type Progress } from '../game/index.ts';
import { createStore, useStore } from '../store.ts';
import { STORAGE_KEY } from './storage-key.ts';

export const EXPORT_NAME = 'borrowby-progress.json';

const EMPTY = cleanProgress();

function read(): Progress {
  if (typeof window === 'undefined') return EMPTY;
  try {
    return cleanProgress(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return cleanProgress();
  }
}

function write(progress: Progress): void {
  // Storage can be full or blocked. The session then goes on without saving.
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {}
}

const store = createStore(read());

// Another tab saved progress. Take it over, so that this tab does not overwrite it later.
if (typeof window !== 'undefined') {
  addEventListener('storage', e => {
    if (e.key === STORAGE_KEY) store.set(read());
  });
}

export const getProgress = store.get;

/** The saved progress. The prerendered page shows the state of a new learner. */
export const useProgress = (): Progress => useStore(store, EMPTY);

/** Runs a change on a copy of the progress, saves it and returns what the change returned. */
export function updateProgress<T>(change: (draft: Progress) => T): T {
  const draft = structuredClone(store.get());
  const result = change(draft);
  write(draft);
  store.set(draft);
  return result;
}

/** Reads an export file. Returns null when it is not one. */
export function parseExport(text: string): Progress | null {
  try {
    const data: unknown = JSON.parse(text);
    const valid = data !== null && typeof data === 'object' && 'done' in data && data.done !== null && typeof data.done === 'object';
    return valid ? cleanProgress(data) : null;
  } catch {
    return null;
  }
}

export function replaceProgress(progress: Progress): void {
  write(progress);
  store.set(progress);
}
