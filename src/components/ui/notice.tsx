'use client';

import { useEffect } from 'react';
import { createStore, useStore } from '@/lib/store';
import styles from './notice.module.css';

const SHOWN_MS = 4000;
const notice = createStore({ text: '' });

/** Shows a short message at the bottom of the screen. */
export const notify = (text: string) => notice.set({ text });

const NONE = { text: '' };

/** Renders the messages of notify(). The root layout holds the only one. */
export function NoticeRegion() {
  const current = useStore(notice, NONE);
  useEffect(() => {
    if (!current.text) return;
    const timer = setTimeout(() => notify(''), SHOWN_MS);
    return () => clearTimeout(timer);
  }, [current]);
  return <div className={styles.notice} role="status">{current.text}</div>;
}
