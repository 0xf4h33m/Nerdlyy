'use client';

import { homeFeatureAssets } from '../../../assets/generated/feature-assets/homeAssets.generated';
import styles from './Approach.module.css';
import { useInViewReveal } from '../../../lib/useInViewReveal';

const steps = [
  {
    number: '01',
    illustration: homeFeatureAssets.assistantChat,
    title: 'Ask',
    body: 'Type your question, or use voice input in a supported browser.',
  },
  {
    number: '02',
    illustration: homeFeatureAssets.assistantExplaining,
    title: 'See',
    body: 'Follow a diagram or worked example on the board as Teacher explains.',
  },
  {
    number: '03',
    illustration: homeFeatureAssets.assistantStepByStep,
    title: 'Practice',
    body: 'Try a related lab or question, then review the lesson if you need another look.',
  },
];

export function Approach() {
  const { ref: revealRef, className: revealClassName } = useInViewReveal<HTMLElement>();

  return (
  <section id="approach" ref={revealRef} className={`${styles.section} ${revealClassName}`} aria-labelledby="approach-title">
      <div className={styles.inner}>
        <div className={styles.head}>
          <div>
            <p className={styles.kicker}>From question to practice</p>
            <h2 id="approach-title" className={styles.title}>
              Ask, follow the steps, then practice.
            </h2>
          </div>
          <p className={styles.intro}>
            Start with a question, follow a worked explanation, then use a linked activity to check what you learned.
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
