import { AudioLines, Gauge, Presentation } from 'lucide-react';
import styles from './Principles.module.css';

const principles = [
  {
    icon: AudioLines,
    title: 'Spoken first',
    body: 'Ask out loud. Teacher replies in conversation, not a wall of text.',
  },
  {
    icon: Presentation,
    title: 'The board does the drawing',
    body: 'Diagrams and worked steps appear on the board beside the explanation as it happens.',
  },
  {
    icon: Gauge,
    title: 'Your pace, kept',
    body: 'Teacher revisits an idea when it has not landed, and moves on once it has.',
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
              How Teacher teaches.
            </h2>
          </div>
          <p className={styles.intro}>
            Lessons are spoken, drawn on the board, and paced to the question — not to a fixed
            schedule.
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
