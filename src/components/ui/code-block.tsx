import { highlight } from '@/lib/highlight';
import styles from './code-block.module.css';
import { cx } from './cx';

/** Rust code in colour, without a frame. */
export function Highlighted({ code }: { code: string }) {
  return highlight(code).map((token, i) =>
    typeof token === 'string' ? token : <span key={i} className={styles[token.kind]}>{token.text}</span>);
}

interface CodeBlockProps {
  children: string;
  /** Anything but rust is shown without colours. */
  lang?: string;
  className?: string;
}

/** Scrolls sideways when a line is too long, so it takes keyboard focus. */
export function CodeBlock({ children, lang = 'rust', className }: CodeBlockProps) {
  return (
    <pre tabIndex={0} data-lang={lang} className={cx(className)}>
      <code>{lang === 'rust' ? <Highlighted code={children} /> : children}</code>
    </pre>
  );
}
