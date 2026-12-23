'use client';

import { useRef, useState, type KeyboardEvent } from 'react';
import { Highlighted } from '@/components/ui/code-block';
import styles from './code-editor.module.css';

const INDENT = '    ';

export interface CaretPosition {
  line: number;
  column: number;
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  /** Cmd or Ctrl with Enter. */
  onRun: () => void;
  onCaret: (position: CaretPosition) => void;
}

/** Types text the way the keyboard does, which keeps the undo history of the browser. */
function insert(field: HTMLTextAreaElement, text: string) {
  if (document.execCommand('insertText', false, text)) return;
  field.setRangeText(text, field.selectionStart, field.selectionEnd, 'end');
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

function removeIndent(field: HTMLTextAreaElement, lineStart: number) {
  const width = field.value.slice(lineStart).match(/^ {0,4}/)?.[0].length ?? 0;
  if (!width) return;
  const caret = Math.max(lineStart, field.selectionStart - width);
  field.setSelectionRange(lineStart, lineStart + width);
  document.execCommand('delete');
  field.setSelectionRange(caret, caret);
}

/** A transparent text field over the coloured code. */
export function CodeEditor({ value, onChange, onRun, onCaret }: CodeEditorProps) {
  const [line, setLine] = useState(1);
  // Escape lets the next Tab leave the editor.
  const escaped = useRef(false);

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    const field = e.currentTarget;
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape') {
      escaped.current = true;
      return;
    }
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onRun();
      return;
    }
    const start = field.selectionStart;
    const lineStart = field.value.lastIndexOf('\n', start - 1) + 1;
    if (e.key === 'Tab') {
      if (escaped.current) {
        escaped.current = false;
        return;
      }
      e.preventDefault();
      if (e.shiftKey) removeIndent(field, lineStart);
      else insert(field, INDENT);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const before = field.value.slice(lineStart, start);
      const indent = before.match(/^ */)?.[0] ?? '';
      insert(field, `\n${indent}${/[{([]\s*$/.test(before) ? INDENT : ''}`);
    }
    if (e.key !== 'Shift') escaped.current = false;
  }

  function onSelect(field: HTMLTextAreaElement) {
    const before = field.value.slice(0, field.selectionStart).split('\n');
    setLine(before.length);
    onCaret({ line: before.length, column: before[before.length - 1].length + 1 });
  }

  return (
    <div className={styles.editor}>
      <div className={styles.sheet}>
        <div className={styles.gutter} aria-hidden="true">{value.split('\n').map((_, i) => i + 1).join('\n')}</div>
        <div className={styles.layer}>
          <div className={styles.activeLine} style={{ top: `calc(var(--space-3) + ${line - 1} * var(--code-line))` }} aria-hidden="true" />
          <pre aria-hidden="true"><code><Highlighted code={value} />{'\n '}</code></pre>
          <textarea
            value={value}
            onChange={e => {
              onChange(e.target.value);
              onSelect(e.target);
            }}
            onSelect={e => onSelect(e.currentTarget)}
            onKeyDown={onKeyDown}
            onBlur={() => { escaped.current = false; }}
            aria-label="Rust code editor. Press Escape, then Tab, to leave."
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            wrap="off"
          />
        </div>
      </div>
    </div>
  );
}
