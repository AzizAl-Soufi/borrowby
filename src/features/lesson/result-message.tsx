import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { cx } from '@/components/ui/cx';
import { Icon, type IconName } from '@/components/ui/icon';
import { BusyMeter } from '@/components/ui/meter';
import type { Reward } from '@/lib/game';
import type { PlaygroundReply } from '@/lib/playground/client';
import { trimNoise, type Check, type CheckStatus, type TestReport } from '@/lib/playground/report';
import { SITE, WORKSPACE } from '@/lib/site';
import type { Exercise } from './code-exercise';
import styles from './result-message.module.css';
import { RewardSummary } from './reward-summary';

export type Result =
  | { kind: 'busy'; action: 'run' | 'submit' }
  | { kind: 'run'; reply: PlaygroundReply }
  | { kind: 'tested'; report: TestReport; reward: Reward | null }
  | { kind: 'offline' };

interface ResultMessageProps {
  result: Result;
  exercise: Exercise;
  onMarkComplete: () => Reward | null;
}

export function ResultMessage({ result, exercise, onMarkComplete }: ResultMessageProps) {
  switch (result.kind) {
    case 'busy':
      return (
        <>
          <BusyMeter label="Waiting for the Rust Playground" />
          <p className="muted">{result.action === 'submit' ? 'Testing your code now.' : 'Running your code now.'}</p>
        </>
      );
    case 'run':
      return (
        <>
          <p className={result.reply.success ? 'muted' : 'fail'}>{result.reply.success ? 'The program has finished.' : 'The program did not run successfully.'}</p>
          <Output title="Compiler and runtime messages">{trimNoise(result.reply.stderr)}</Output>
          <Output title="Program output">{result.reply.stdout}</Output>
        </>
      );
    case 'tested':
      return <TestedMessage report={result.report} reward={result.reward} lessonKey={exercise.key} />;
    case 'offline':
      return <OfflineMessage exercise={exercise} onMarkComplete={onMarkComplete} />;
  }
}

function TestedMessage({ report, reward, lessonKey }: { report: TestReport; reward: Reward | null; lessonKey: string }) {
  const verdict = report.ok ? 'All checks passed.' : report.compiled ? 'Some checks are not passing yet.' : 'It did not compile. Start with the first error.';
  return (
    <>
      <p className={report.ok ? 'pass' : 'fail'}>{verdict}</p>
      {reward && <RewardSummary reward={reward} lessonKey={lessonKey} />}
      <ul className={styles.checks}>{report.checks.map(check => <CheckRow key={check.name} check={check} />)}</ul>
      <Output title="Compiler messages">{report.compilerMessages}</Output>
      <Output title="Failure details">{report.failureDetails}</Output>
      <Output title="Your output">{report.output}</Output>
    </>
  );
}

const CHECK_LOOK: Record<CheckStatus, { icon: IconName; tone: string }> = {
  passed: { icon: 'check', tone: 'pass' },
  failed: { icon: 'cross', tone: 'fail' },
  'not run': { icon: 'dash', tone: 'muted' },
};

function CheckRow({ check }: { check: Check }) {
  const { icon, tone } = CHECK_LOOK[check.status];
  return <li className={tone}><Icon name={icon} /><span>{check.name}</span><span className="sr">, {check.status}</span></li>;
}

/** A titled block of plain text. Nothing when the text is empty. */
function Output({ title, children }: { title: string; children: string }) {
  if (!children) return null;
  return (
    <>
      <p className="muted micro">{title}</p>
      <pre tabIndex={0}>{children}</pre>
    </>
  );
}

/** The Playground did not answer. The learner can test on their own computer and say so. */
function OfflineMessage({ exercise, onMarkComplete }: { exercise: Exercise; onMarkComplete: () => Reward | null }) {
  const [marked, setMarked] = useState<{ reward: Reward | null } | null>(null);
  return (
    <>
      <p className="fail">
        Could not reach the Rust Playground. Check your network, or run the exercise on your computer
        {!WORKSPACE && <> from a copy of the <a href={SITE.repository}>course repository</a></>}:
      </p>
      <pre tabIndex={0}>{`cd ${exercise.folder}\ncargo test --bin ${exercise.bin}`}</pre>
      {exercise.expected !== undefined && (
        <p className="small">Also compare the output of <code>cargo run --bin {exercise.bin}</code> with the expected output.</p>
      )}
      <Button onClick={() => setMarked({ reward: onMarkComplete() })}>I passed it in VS Code: mark complete</Button>
      <div className={cx(styles.marked, 'pass')} role="status">
        {marked && (
          <>
            <p>This lesson is marked complete.</p>
            {marked.reward && <RewardSummary reward={marked.reward} lessonKey={exercise.key} />}
          </>
        )}
      </div>
    </>
  );
}
