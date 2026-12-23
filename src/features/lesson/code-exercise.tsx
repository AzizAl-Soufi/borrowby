'use client';

import { useEffect, useRef, useState } from 'react';
import { Button, ButtonLink } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/icon';
import { notify } from '@/components/ui/notice';
import { getLesson } from '@/lib/course/catalog';
import type { CodeLesson, Edition } from '@/lib/course/types';
import { fail, peek } from '@/lib/game';
import { savedCode } from '@/lib/progress/code';
import { updateProgress, useProgress } from '@/lib/progress/store';
import { execute, PLAYGROUND_HOST } from '@/lib/playground/client';
import { buildReport } from '@/lib/playground/report';
import { withTests } from '@/lib/playground/with-tests';
import { WORKSPACE } from '@/lib/site';
import { CodeEditor, type CaretPosition } from './code-editor';
import styles from './code-exercise.module.css';
import { completeLesson } from './complete';
import { HelpMessage, type Help } from './help-message';
import { NextLessonLink } from './next-lesson-link';
import { ResultMessage, type Result } from './result-message';
import { useDraft } from './use-draft';
import pane from './work-pane.module.css';

export interface Exercise extends Pick<CodeLesson, 'bin' | 'starter' | 'tests' | 'solution' | 'hint' | 'expected'> {
  /** Lesson key. */
  key: string;
  /** Cargo package that holds the exercise file. */
  folder: string;
  edition: Edition;
}

/** Failed tries before a challenge gives its hint. */
const TRIES_BEFORE_HINT = 2;

/** An editor link to the exercise file. The published site has no exercise files, so it gets none. */
const editorLink = ({ folder, bin }: Exercise) =>
  WORKSPACE && `vscode://file${encodeURI(`${WORKSPACE}/${folder}/src/bin/${bin}.rs`).replaceAll('#', '%23').replaceAll('?', '%3F')}`;

export function CodeExercise({ exercise }: { exercise: Exercise }) {
  const { key, starter, edition, tests, expected } = exercise;
  const progress = useProgress();
  const done = key in progress.done;
  const [code, setCode] = useDraft(key, starter, savedCode(progress, key, starter));
  /** The learner changed the code after passing, so Submit comes back. */
  const [reopened, setReopened] = useState(false);
  const [caret, setCaret] = useState<CaretPosition>({ line: 1, column: 1 });
  const [help, setHelp] = useState<Help | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const output = useRef<HTMLDivElement>(null);
  const resultArea = useRef<HTMLDivElement>(null);
  const request = useRef<AbortController | null>(null);

  const busy = result?.kind === 'busy';
  const command = `cargo test --bin ${exercise.bin}`;
  const vscode = editorLink(exercise);

  useEffect(() => () => request.current?.abort(), []);

  // New help shows from the top, a new result from its first line. A phone also scrolls to the output.
  const reveal = () => {
    if (matchMedia('(max-width: 860px)').matches) output.current?.scrollIntoView({ block: 'nearest' });
  };
  useEffect(() => {
    if (!help) return;
    output.current?.scrollTo({ top: 0 });
    reveal();
  }, [help]);
  useEffect(() => {
    if (!result || !output.current || !resultArea.current) return;
    output.current.scrollTo({ top: resultArea.current.offsetTop - output.current.offsetTop - 16 });
    reveal();
  }, [result]);

  const change = (value: string) => {
    setCode(value);
    setReopened(true);
  };

  async function send(action: 'run' | 'submit') {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setResult({ kind: 'busy', action });
    try {
      if (action === 'run') {
        const reply = await execute(code, { edition, signal });
        if (!signal.aborted) setResult({ kind: 'run', reply });
        return;
      }
      const main = expected === undefined ? null : await execute(code, { edition, signal });
      const run = await execute(withTests(code, tests), { edition, tests: true, signal });
      if (signal.aborted) return;
      const report = buildReport({ tests, expected }, run, main);
      if (report.ok) setReopened(false);
      else updateProgress(s => fail(s, key));
      setResult({ kind: 'tested', report, reward: report.ok ? completeLesson(key) : null });
    } catch {
      if (!signal.aborted) setResult({ kind: 'offline' });
    }
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(command);
      notify('The command was copied.');
    } catch {
      setHelp({ kind: 'copy', command });
    }
  }

  function openHint() {
    const locked = getLesson(key).kind === 'challenge' && !done && (progress.fails[key] ?? 0) < TRIES_BEFORE_HINT;
    setHelp(locked ? { kind: 'hint-locked' } : { kind: 'hint' });
  }

  function showSolution() {
    updateProgress(s => peek(s, key));
    setHelp({ kind: 'solution' });
  }

  function reset() {
    change(starter);
    setHelp(null);
    setResult(null);
  }

  return (
    <div className={pane.pane}>
      <div className={pane.top}>
        <span className={styles.file}><Icon name="code" />main.rs</span>
        <span className={pane.spacer} />
        {vscode && <ButtonLink size="small" href={vscode} prefetch={false}>Open in VS Code</ButtonLink>}
      </div>
      <CodeEditor value={code} onChange={change} onRun={() => send('run')} onCaret={setCaret} />
      <div className={cx(styles.status, 'micro')}>
        <span>Line {caret.line}, column {caret.column}</span>
        <span className={styles.indent}>Spaces: 4</span>
        <span className={pane.spacer} />
        <Button variant="ghost" size="small" title={`Tests this task in VS Code. Run it in the ${exercise.folder} folder.`} onClick={copyCommand}>Copy test command</Button>
      </div>
      <div ref={output} className={styles.output} role="region" aria-label="Output" aria-live="polite" tabIndex={0}>
        {help && <HelpMessage help={help} exercise={exercise} onShowSolution={showSolution} />}
        {result && (
          <div ref={resultArea}>
            <ResultMessage
              result={result}
              exercise={exercise}
              onMarkComplete={() => {
                setReopened(false);
                return completeLesson(key, { unchecked: true });
              }}
            />
          </div>
        )}
      </div>
      <p className={cx(styles.note, 'muted micro')} title="Cmd/Ctrl+Enter runs. Press Escape, then Tab, to leave the editor.">Run and Submit send your code to {PLAYGROUND_HOST}.</p>
      <div className={pane.bar}>
        {done && !reopened
          ? <NextLessonLink lessonKey={key} />
          : <Button variant="primary" disabled={busy} onClick={() => send('submit')}>Submit</Button>}
        <Button disabled={busy} title="Cmd/Ctrl+Enter also runs" onClick={() => send('run')}>Run</Button>
        <ConfirmDialog trigger="Reset" title="Discard your code?" confirm="Yes, reset" onConfirm={reset}>
          The editor goes back to the starter code. You cannot undo this.
        </ConfirmDialog>
        <span className={pane.spacer} />
        <Button variant="ghost" onClick={openHint}>Hint</Button>
        <Button variant="ghost" onClick={() => setHelp(done || progress.peeked[key] ? { kind: 'solution' } : { kind: 'solution-price' })}>Solution</Button>
      </div>
    </div>
  );
}
