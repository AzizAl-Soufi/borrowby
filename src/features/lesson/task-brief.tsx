import { Inline } from '@/components/content/inline';
import { CodeBlock } from '@/components/ui/code-block';
import type { CodeLesson } from '@/lib/course/types';
import styles from './task-brief.module.css';

/** What to do, what main must print, and the tests. A challenge has its spec in the lesson text and no task list. */
export function TaskBrief({ lesson }: { lesson: CodeLesson }) {
  return (
    <div className={styles.brief}>
      {lesson.task && <><h2>Task</h2><InlineList items={lesson.task} /></>}
      {lesson.expected !== undefined && (
        <>
          <p>The main function should print this:</p>
          <CodeBlock lang="text">{lesson.expected}</CodeBlock>
        </>
      )}
      <details>
        <summary>Tests your code must pass</summary>
        <CodeBlock>{lesson.tests}</CodeBlock>
      </details>
      {lesson.extra && <><h2>Go further</h2><InlineList items={lesson.extra} /></>}
    </div>
  );
}

const InlineList = ({ items }: { items: string[] }) => <ul>{items.map(item => <li key={item}><Inline>{item}</Inline></li>)}</ul>;
