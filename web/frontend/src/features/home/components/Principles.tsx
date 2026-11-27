import { AudioLines, Gauge, Presentation } from 'lucide-react';
import styles from './Principles.module.css';

const principles = [
  {
    icon: AudioLines,
    title: 'Spoken first',
    body: 'Ask out loud. Teacher answers in conversation, with the timing of a person rather than a page of text.',
  },
  {
    icon: Presentation,
    title: 'The board does the drawing',
    body: 'Diagrams and worked steps appear where you can see them, beside the explanation as it happens.',
  },
  {
    icon: Gauge,
    title: 'Your pace, kept',
    body: 'Teacher notices when an idea needs another pass and stays with it before moving on.',
  },
];

export function Principles() {
  return (
    <section className={styles.section} aria-labelledby="principles-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>The experience</p>
            <h2 id="principles-title" className={styles.title}>
              Built around the explanation.
            </h2>
          </div>
          <p className={styles.intro}>
            Three decisions shape every lesson — what Teacher sounds like, what you can see, and how
            long an idea is allowed to take.
          </p>
        </div>

        <ul className={styles.grid}>
          {principles.map((principle) => {
            const Icon = principle.icon;
            return (
              <li key={principle.title} className={styles.item}>
                <span className={styles.iconWrap} aria-hidden="true">
                  <Icon />
                </span>
                <h3 className={styles.itemTitle}>{principle.title}</h3>
                <p className={styles.itemBody}>{principle.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
