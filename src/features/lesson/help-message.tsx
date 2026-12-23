import { useEffect, useRef } from 'react';
import { Inline } from '@/components/content/inline';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { getLesson } from '@/lib/course/catalog';
import { xpFor } from '@/lib/game';
import type { Exercise } from './code-exercise';

export type Help =
  | { kind: 'hint' }
  | { kind: 'hint-locked' }
  | { kind: 'solution-price' }
  | { kind: 'solution' }
  | { kind: 'copy'; command: string };

interface HelpMessageProps {
  help: Help;
  exercise: Exercise;
  onShowSolution: () => void;
}

export function HelpMessage({ help, exercise, onShowSolution }: HelpMessageProps) {
  switch (help.kind) {
    case 'hint':
      return <p><strong>Hint: </strong><Inline>{exercise.hint}</Inline></p>;
    case 'hint-locked':
      return <p>The hint opens after two failed tries.</p>;
    case 'solution-price': {
      const xp = xpFor(getLesson(exercise.key));
      return (
        <div>
          <p>If you open the solution now, this task gives half XP: {Math.floor(xp / 2)} instead of {xp}.</p>
          <Button size="small" onClick={onShowSolution}>Show the solution</Button>
        </div>
      );
    }
    case 'solution':
      return (
        <div>
          <p className="small muted">This is one possible solution. Your code is not changed.</p>
          <CodeBlock>{exercise.solution}</CodeBlock>
        </div>
      );
    case 'copy':
      return <CopyByHand command={help.command} />;
  }
}

function CopyByHand({ command }: { command: string }) {
  const text = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (text.current) getSelection()?.selectAllChildren(text.current);
  }, [command]);
  return (
    <div>
      <p>The browser blocked copying. Press Cmd/Ctrl+C to copy the selected command.</p>
      <pre ref={text} tabIndex={0}>{command}</pre>
    </div>
  );
}
