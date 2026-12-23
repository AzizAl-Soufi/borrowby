import { StartLink } from '@/components/site/start-link';
import { Container } from '@/components/ui/container';
import { cx } from '@/components/ui/cx';
import styles from './hero.module.css';
import { SampleTicket } from './sample-ticket';

export function Hero() {
  return (
    <section className={styles.hero}>
      <Container className={styles.inner}>
        <div className={styles.frame}>
          {(['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] as const).map(corner =>
            <i key={corner} className={cx(styles.plus, styles[corner])} aria-hidden="true" />)}
          <div className={styles.pitch}>
            <h1>Learn Rust by shipping it</h1>
            <p className={styles.lead}>You have just joined Crateline, a small parcel delivery company. Move its backend to Rust, one ticket at a time.</p>
            <StartLink />
          </div>
          <SampleTicket />
        </div>
      </Container>
    </section>
  );
}
