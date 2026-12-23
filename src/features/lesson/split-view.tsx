'use client';

import { useEffect, useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { updateProgress, useProgress } from '@/lib/progress/store';
import styles from './split-view.module.css';

const MIN_READING = 280;
const MIN_WORK = 420;
const KEY_STEP = 24;

interface SplitViewProps {
  reading: ReactNode;
  /** Name of the working side for screen readers. */
  label: string;
  children: ReactNode;
}

/** The lesson text beside the editor or quiz, with a divider to drag. On a phone they stack. */
export function SplitView({ reading, label, children }: SplitViewProps) {
  const frame = useRef<HTMLDivElement>(null);
  const readingPane = useRef<HTMLElement>(null);
  const width = useRef<number | null>(null);
  const { pane } = useProgress();

  // The width is a CSS variable on the page, because it is also set before the first paint (early-settings.tsx).
  useEffect(() => {
    const root = document.documentElement.style;
    if (pane === null) root.removeProperty('--pane');
    else root.setProperty('--pane', `min(${pane}px, 60%)`);
  }, [pane]);

  function resize(px: number) {
    if (!frame.current) return;
    width.current = Math.round(Math.max(MIN_READING, Math.min(px, frame.current.clientWidth - MIN_WORK)));
    document.documentElement.style.setProperty('--pane', `${width.current}px`);
  }
  const save = () => {
    if (width.current !== null) updateProgress(s => { s.pane = width.current; });
  };

  function onPointerDown(e: PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (e.currentTarget.hasPointerCapture(e.pointerId) && readingPane.current) resize(e.clientX - readingPane.current.getBoundingClientRect().left);
  }
  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = { ArrowLeft: -KEY_STEP, ArrowRight: KEY_STEP }[e.key];
    if (!step || !readingPane.current) return;
    e.preventDefault();
    resize(readingPane.current.offsetWidth + step);
    save();
  }

  return (
    <div ref={frame} className={styles.frame}>
      <section ref={readingPane} className={styles.reading} aria-label="Reading">{reading}</section>
      <div className={styles.divider} role="separator" tabIndex={0} aria-orientation="vertical" aria-label="Resize panes"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onLostPointerCapture={save} onKeyDown={onKeyDown} />
      <section className={styles.work} aria-label={label}>{children}</section>
    </div>
  );
}
