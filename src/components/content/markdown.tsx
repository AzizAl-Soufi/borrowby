import type { ReactNode } from 'react';
import { CodeBlock } from '../ui/code-block';
import { Figure } from '../figures/figure';
import { Inline } from './inline';
import styles from './markdown.module.css';

const FIGURE = /^!\[(.*)\]\(fig:([\w-]+)\)$/;
const FENCE = /^(~~~|```)/;
/** Lines that end a paragraph. */
const BLOCK_START = /^(~~~|```|#{1,3} |- |\d+\. |> |\||!\[)/;

/** Renders the subset of Markdown that lessons use. docs/writing-lessons.md describes it. */
export function Markdown({ children: source }: { children: string }): ReactNode[] {
  const lines = source.split('\n');
  const blocks: ReactNode[] = [];
  let at = 0;
  const takeWhile = (pattern: RegExp) => {
    const taken: string[] = [];
    while (at < lines.length && pattern.test(lines[at])) taken.push(lines[at++]);
    return taken;
  };

  while (at < lines.length) {
    const line = lines[at];
    const key = blocks.length;
    const figure = line.match(FIGURE);
    if (!line.trim()) {
      at++;
    } else if (figure) {
      blocks.push(<Figure key={key} name={figure[2]}><Inline>{figure[1]}</Inline></Figure>);
      at++;
    } else if (FENCE.test(line)) {
      const fence = line.slice(0, 3);
      const body: string[] = [];
      for (at++; at < lines.length && !lines[at].startsWith(fence); at++) body.push(lines[at]);
      at++;
      const lang = line.slice(3).trim() || 'rust';
      blocks.push(lang === 'predict'
        ? <Predict key={key} lines={body} />
        : <CodeBlock key={key} lang={lang}>{body.join('\n')}</CodeBlock>);
    } else if (line.startsWith('# ')) {
      blocks.push(<h1 key={key}><Inline>{line.slice(2)}</Inline></h1>);
      at++;
    } else if (line.startsWith('## ')) {
      blocks.push(<h2 key={key}><Inline>{line.slice(3)}</Inline></h2>);
      at++;
    } else if (line.startsWith('### ')) {
      blocks.push(<h3 key={key}><Inline>{line.slice(4)}</Inline></h3>);
      at++;
    } else if (line.startsWith('- ')) {
      blocks.push(<ul key={key}>{takeWhile(/^- /).map((item, i) => <li key={i}><Inline>{item.slice(2)}</Inline></li>)}</ul>);
    } else if (/^\d+\. /.test(line)) {
      blocks.push(<ol key={key}>{takeWhile(/^\d+\. /).map((item, i) => <li key={i}><Inline>{item.replace(/^\d+\. /, '')}</Inline></li>)}</ol>);
    } else if (line.startsWith('> ')) {
      blocks.push(<Quote key={key} text={takeWhile(/^> /).map(l => l.slice(2)).join(' ')} />);
    } else if (line.startsWith('|')) {
      blocks.push(<Table key={key} lines={takeWhile(/^\|/)} />);
    } else {
      const paragraph = [lines[at++]];
      while (at < lines.length && lines[at].trim() && !BLOCK_START.test(lines[at])) paragraph.push(lines[at++]);
      blocks.push(<p key={key}><Inline>{paragraph.join(' ')}</Inline></p>);
    }
  }
  return blocks;
}

const REMEMBER = 'Remember';

function Quote({ text }: { text: string }) {
  const remember = text.startsWith(REMEMBER);
  return (
    <blockquote className={styles.quote}>
      <p>
        {remember && <strong>{REMEMBER}</strong>}
        <Inline>{remember ? text.slice(REMEMBER.length) : text}</Inline>
      </p>
    </blockquote>
  );
}

function Table({ lines }: { lines: string[] }) {
  const [head, ...rows] = lines
    .filter(line => !/^\|[\s|:-]+$/.test(line))
    .map(line => line.slice(1, line.lastIndexOf('|')).split('|').map(cell => cell.trim()));
  return (
    <table className={styles.table}>
      <thead>
        <tr>{head.map((cell, i) => <th key={i}><Inline>{cell}</Inline></th>)}</tr>
      </thead>
      <tbody>
        {rows.map((row, n) => <tr key={n}>{row.map((cell, i) => <td key={i}><Inline>{cell}</Inline></td>)}</tr>)}
      </tbody>
    </table>
  );
}

/** A question, a line with ---, then the answer. The answer stays closed until asked for. */
function Predict({ lines }: { lines: string[] }) {
  const divider = lines.indexOf('---');
  return (
    <details className={styles.predict}>
      <summary>
        <strong>Predict the answer before you open this.</strong>
        <Markdown>{lines.slice(0, divider).join('\n')}</Markdown>
      </summary>
      <div>
        <Markdown>{lines.slice(divider + 1).join('\n')}</Markdown>
      </div>
    </details>
  );
}
