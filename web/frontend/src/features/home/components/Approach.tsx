import styles from './Approach.module.css';

const steps = [
  {
    number: '01',
    title: 'Ask',
    body: 'Say what you are stuck on, in your own words. NOVA listens and replies in plain conversation.',
  },
  {
    number: '02',
    title: 'See',
    body: 'The board picks up the idea. Diagrams, steps, and worked examples appear as NOVA talks.',
  },
  {
    number: '03',
    title: 'Stay',
    body: 'If it has not landed, NOVA comes at it another way. When it has, the lesson moves on.',
  },
];

export function Approach() {
  return (
    <section id="approach" className={styles.section} aria-labelledby="approach-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>How a lesson works</p>
            <h2 id="approach-title" className={styles.title}>
              Talk. Watch. Understand.
            </h2>
          </div>
          <p className={styles.intro}>
            A lesson is a conversation, not a playlist. NOVA follows the question wherever it goes.
          </p>
        </div>

        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step.number} className={styles.step}>
              <span className={styles.number}>{step.number}</span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepBody}>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
