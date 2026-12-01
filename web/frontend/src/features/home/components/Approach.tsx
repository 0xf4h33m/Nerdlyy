import { homeFeatureAssets } from '../../../assets/generated/feature-assets/homeAssets.generated';
import styles from './Approach.module.css';

const steps = [
  {
    number: '01',
    illustration: homeFeatureAssets.assistantChat,
    title: 'Ask',
    body: 'Say what you are stuck on, in your own words. Teacher listens and replies in plain conversation.',
  },
  {
    number: '02',
    illustration: homeFeatureAssets.assistantExplaining,
    title: 'See',
    body: 'The board picks up the idea. Diagrams, steps and worked examples appear as Teacher talks.',
  },
  {
    number: '03',
    illustration: homeFeatureAssets.assistantStepByStep,
    title: 'Stay',
    body: 'If the idea has not landed, Teacher comes at it another way. Once it has, the lesson moves on.',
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
            A lesson is a conversation, not a playlist. Teacher follows the question wherever it goes.
          </p>
        </div>

        <ol className={styles.steps}>
          {steps.map((step) => (
            <li key={step.number} className={styles.step}>
              <span className={styles.number}>{step.number}</span>
              <img
                className={styles.stepIllustration}
                src={step.illustration}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
              />
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepBody}>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
