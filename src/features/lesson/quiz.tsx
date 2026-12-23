'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Inline } from '@/components/content/inline';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { cx } from '@/components/ui/cx';
import { Icon } from '@/components/ui/icon';
import type { Question } from '@/lib/course/types';
import { fail, type Reward } from '@/lib/game';
import { updateProgress, useProgress } from '@/lib/progress/store';
import { completeLesson } from './complete';
import { NextLessonLink } from './next-lesson-link';
import styles from './quiz.module.css';
import { RewardSummary } from './reward-summary';
import pane from './work-pane.module.css';

const LETTERS = 'ABCD';

export function Quiz({ lessonKey, questions }: { lessonKey: string; questions: Question[] }) {
  const progress = useProgress();
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  /** The picked option was checked. */
  const [checked, setChecked] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const legend = useRef<HTMLLegendElement>(null);
  const feedback = useRef<HTMLDivElement>(null);

  const question = questions[at];
  const last = at === questions.length - 1;
  const right = checked && picked === question.answer;
  const wrong = checked && !right;
  const whyWrong = wrong && picked !== null ? question.why?.[picked] : null;
  const finished = (right && last) || (picked === null && lessonKey in progress.done);

  const pick = (option: number) => {
    setPicked(option);
    setChecked(false);
  };
  const advance = () => {
    setAt(at + 1);
    setPicked(null);
    setChecked(false);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (picked === null || right) return;
    setChecked(true);
    if (picked !== question.answer) updateProgress(s => fail(s, lessonKey));
    else if (last) setReward(completeLesson(lessonKey));
  };

  useEffect(() => {
    if (at > 0) legend.current?.focus();
  }, [at]);
  useEffect(() => {
    if (checked) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [checked]);

  // A to D or 1 to 4 pick an option from anywhere on the page. Enter checks it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || target.matches('textarea, select, input:not([type=radio])')) return;
      const option = e.key.length === 1 ? Math.max('abcd'.indexOf(e.key.toLowerCase()), '1234'.indexOf(e.key)) : -1;
      if (option >= 0 && option < question.options.length && !(right && !last)) {
        e.preventDefault();
        pick(option);
        form.current?.querySelectorAll<HTMLInputElement>('input[type=radio]')[option]?.focus();
      } else if (e.key === 'Enter' && !target.closest('a, button, summary') && picked !== null && !right) {
        e.preventDefault();
        form.current?.requestSubmit();
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [question, picked, right, last]);

  return (
    <form ref={form} className={pane.pane} onSubmit={submit}>
      <div className={pane.top}>
        {questions.length > 1 && <span className="muted small">Question {at + 1} of {questions.length}</span>}
        <span className={pane.spacer} />
        <span className={cx(styles.keys, 'muted small')}>Press A to D, then Enter.</span>
      </div>
      <div className={styles.content}>
        <fieldset key={at}>
          <legend ref={legend} tabIndex={-1}><Inline>{question.question}</Inline></legend>
          {question.code && <CodeBlock>{question.code}</CodeBlock>}
          {question.options.map((option, i) => (
            <label key={i} className={cx(styles.option, i === picked && right && styles.right, i === picked && wrong && styles.wrong)}>
              <input type="radio" name="answer" className="sr" value={i} checked={i === picked} onChange={() => pick(i)} />
              <kbd aria-hidden="true">{LETTERS[i]}</kbd>
              <span className={styles.text}><Inline>{option}</Inline></span>
              {i === picked && checked && (
                <span className={styles.verdict}>
                  <Icon name={right ? 'check' : 'cross'} />
                  <span className="sr">{right ? ', correct' : ', not correct'}</span>
                </span>
              )}
            </label>
          ))}
        </fieldset>
        <div ref={feedback} className={styles.feedback} role="status">
          {right && (
            <>
              <p className="pass">That is the right answer.</p>
              <p><Inline>{question.explain}</Inline></p>
              {last && reward && <RewardSummary reward={reward} lessonKey={lessonKey} />}
            </>
          )}
          {wrong && (
            <>
              <p className="fail">That is not the answer yet. Think it through and pick another.</p>
              {whyWrong && <p><Inline>{whyWrong}</Inline></p>}
            </>
          )}
        </div>
      </div>
      <div className={pane.bar}>
        {finished ? <NextLessonLink lessonKey={lessonKey} />
          : right ? <Button key="next" variant="primary" autoFocus onClick={advance}>Next question</Button>
          : <Button key="check" type="submit" variant="primary" disabled={picked === null}>Check answer</Button>}
      </div>
    </form>
  );
}
