'use client';

import { useState } from 'react';
import { CodeBlock } from '@/components/ui/code-block';
import styles from './sample-ticket.module.css';

const program = (receipt: string) => `fn main() {
    let parcel = String::from("Berlin");
    let receipt = ${receipt};
    println!("Parcel: {parcel}");
    println!("Receipt: {receipt}");
}`;

// The output was copied from rustc 1.100.1.
const TRIES = [
  {
    label: 'First try',
    code: program('parcel'),
    passes: false,
    verdict: 'The compiler stops the build.',
    output: `error[E0382]: borrow of moved value: \`parcel\`
 --> src/main.rs:4:24
  |
2 |     let parcel = String::from("Berlin");
  |         ------ move occurs because \`parcel\` has type \`String\`, which does not implement the \`Copy\` trait
3 |     let receipt = parcel;
  |                   ------ value moved here
4 |     println!("Parcel: {parcel}");
  |                        ^^^^^^ value borrowed here after move`,
    why: 'The assignment moved the city out of parcel, so line 4 has nothing left to read.',
  },
  {
    label: 'After the fix',
    code: program('&parcel'),
    passes: true,
    verdict: 'It compiles and prints both lines.',
    output: 'Parcel: Berlin\nReceipt: Berlin',
    why: 'The & borrows the city, so parcel keeps its value and both lines can read it.',
  },
];

/** One small ticket on the landing page: a program that fails, and its fix. */
export function SampleTicket() {
  const [shown, setShown] = useState(0);
  const attempt = TRIES[shown];
  return (
    <div className={styles.sample}>
      <p className={styles.ticket}><strong>Mara at the depot asks</strong> for the city on the parcel and again on the receipt.</p>
      <div className={styles.switch} role="group" aria-label="Sample solution">
        {TRIES.map(({ label }, i) => <button key={label} type="button" aria-pressed={i === shown} onClick={() => setShown(i)}>{label}</button>)}
      </div>
      <CodeBlock>{attempt.code}</CodeBlock>
      <div className={styles.output}>
        <p className={`small ${attempt.passes ? 'pass' : 'fail'}`}>{attempt.verdict}</p>
        <CodeBlock lang="text">{attempt.output}</CodeBlock>
        <p className="muted small">{attempt.why}</p>
      </div>
    </div>
  );
}
