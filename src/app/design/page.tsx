import type { Metadata } from 'next';
import { TextPage } from '@/components/site/text-page';
import { Emblem } from '@/components/figures/emblem';
import { Button } from '@/components/ui/button';
import { CodeBlock } from '@/components/ui/code-block';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Difficulty } from '@/components/ui/difficulty';
import { Icon, ICON_NAMES } from '@/components/ui/icon';
import { Meter } from '@/components/ui/meter';
import { Stat } from '@/components/ui/stat';
import styles from './page.module.css';

export const metadata: Metadata = { title: 'Design system', robots: { index: false } };

const COLOURS = ['bg', 'surface', 'surface-hover', 'track', 'line', 'line-strong', 'subtle', 'muted', 'fg', 'blue', 'blue-text', 'green', 'green-text', 'red', 'red-text', 'amber-text'];
const SPACES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];

/** The parts of the interface on one page, to compare a change in both themes. Not linked from the course. */
export default function Page() {
  return (
    <TextPage>
      <h1>Design system</h1>
      <p>Values come from <code>src/styles/tokens.css</code> and parts from <code>src/components/ui</code>. Switch the theme to check both.</p>

      <h2>Colour</h2>
      <p>The interface is black and white. Blue marks links, focus, progress and the current position. Green, red and amber mark a result or a reward.</p>
      <ul className={styles.colours}>
        {COLOURS.map(name => <li key={name}><i style={{ background: `var(--${name})` }} /><code>--{name}</code></li>)}
      </ul>

      <h2>Space</h2>
      <p>The number counts steps of 4 pixels.</p>
      <ul className={styles.spaces}>
        {SPACES.map(n => <li key={n}><code>--space-{n}</code><i style={{ width: `var(--space-${n})` }} /></li>)}
      </ul>

      <h2>Type</h2>
      <h1>Heading of a page</h1>
      <h3>Heading inside a lesson</h3>
      <p>Body text is 16 pixels Geist. Code such as <code>let x = 5;</code> is Geist Mono.</p>
      <p className="small muted">Small text carries notes.</p>

      <h2>Buttons</h2>
      <p>A screen has one primary button. Buttons carry no arrows.</p>
      <div className={styles.row}><Button variant="primary">Primary</Button><Button>Secondary</Button><Button variant="ghost">Ghost</Button><Button disabled>Disabled</Button></div>
      <div className={styles.row}><Button size="small">Small</Button><Button>Medium</Button><Button size="large">Large</Button></div>
      <div className={styles.row}><ConfirmDialog trigger="Open a dialog" title="Discard your code?" confirm="Yes, reset">The dialog says what will happen.</ConfirmDialog></div>

      <h2>Progress</h2>
      <Meter value={6} max={10} label="Example progress" />
      <div className={styles.row}><Difficulty value={4} /><Stat icon="gem" value={12} label="gems" /><Stat icon="flame" value={3} label="first tries in a row" /></div>
      <div className={styles.emblems}><Emblem id="ch03" share={0} /><Emblem id="ch03" share={0.4} /><Emblem id="ch03" share={1} /></div>

      <h2>Icons</h2>
      <ul className={styles.icons}>{ICON_NAMES.map(name => <li key={name}><Icon name={name} /><code>{name}</code></li>)}</ul>

      <h2>Code</h2>
      <CodeBlock>{'fn main() {\n    let parcel = String::from("Berlin"); // owned\n    println!("{parcel}");\n}'}</CodeBlock>
    </TextPage>
  );
}
