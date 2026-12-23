import { useCallback, useEffect, useRef, useState } from 'react';
import { saveCode } from '@/lib/progress/code';
import { updateProgress } from '@/lib/progress/store';

const SAVE_DELAY_MS = 300;

/** The code in the editor. Saves it shortly after the last key, and at once when the learner leaves. */
export function useDraft(key: string, starter: string, saved: string) {
  const [draft, setDraft] = useState<string | null>(null);
  const unsaved = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const flush = useCallback(() => {
    clearTimeout(timer.current);
    const code = unsaved.current;
    if (code === null) return;
    unsaved.current = null;
    updateProgress(s => saveCode(s, key, starter, code));
  }, [key, starter]);

  useEffect(() => {
    addEventListener('pagehide', flush);
    return () => {
      removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  const change = (code: string) => {
    setDraft(code);
    unsaved.current = code;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, SAVE_DELAY_MS);
  };
  // Until the first key the editor follows the saved progress, which arrives after the prerendered page.
  return [draft ?? saved, change] as const;
}
