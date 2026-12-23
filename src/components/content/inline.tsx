import Link from 'next/link';
import type { ReactNode } from 'react';
import styles from './markdown.module.css';

// Inline code is `x` or ~x~, because lesson files live inside template literals.
const PARTS = /(`[^`]+`|~[^~]+~|\*\*[^*]+\*\*|\[[^\]]+\]\((?:https?:\/|\/)[^)\s]*\))/;
const LINK = /^\[(.+)\]\((.+)\)$/;
/** Code shorter than this stays on one line. */
const SHORT_CODE = 26;

export function Inline({ children: text }: { children: string }): ReactNode[] {
  return text.split(PARTS).filter(Boolean).map((part, i) => {
    if (/^[`~]/.test(part) && part.length > 2) {
      return <code key={i} className={part.length < SHORT_CODE ? styles.unbroken : undefined}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('**') && part.length > 4) return <strong key={i}><Inline>{part.slice(2, -2)}</Inline></strong>;
    const link = part.match(LINK);
    if (link) {
      const [, label, href] = link;
      return href.startsWith('/') ? <Link key={i} href={href}>{label}</Link> : <a key={i} href={href}>{label}</a>;
    }
    return part;
  });
}
