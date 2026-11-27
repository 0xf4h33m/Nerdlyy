import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '../../../components/ui/Button';
import { PageHeader } from '../../../components/ui/PageHeader';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { RoomPlan } from '../../home/components/RoomPlan';
import styles from './ClassroomPage.module.css';

const states = [
  { label: 'Ready', tone: 'ready', title: 'Teacher character', body: 'Modelled, rigged, and animated.' },
  {
    label: 'Ready',
    tone: 'ready',
    title: 'Teaching room',
    body: 'Board, hologram table, lighting, and stage.',
  },
  {
    label: 'Ready',
    tone: 'ready',
    title: 'Lesson engines',
    body: 'Brain, voice, board, and animation packages.',
  },
  {
    label: 'In progress',
    tone: 'progress',
    title: 'Live session',
    body: 'Connecting the engines into one lesson.',
  },
  {
    label: 'Not yet',
    tone: 'pending',
    title: 'Accounts',
    body: 'Sign-in opens with the classroom.',
  },
];

export default function ClassroomPage() {
  useDocumentTitle('Classroom — Nerdlyy');

  return (
    <>
      <div className={styles.introWrap}>
        <div className={styles.container}>
          <PageHeader
            kicker="Classroom access"
            title="The room is built. The lesson is next."
            intro="Teacher, the teaching room, and the lesson engines exist as working components. The live classroom opens when they are connected end to end."
          />
        </div>
      </div>

      <section className={styles.statusSection} aria-labelledby="status-title">
        <div className={styles.container}>
          <div className={styles.panel}>
            <div className={styles.panelCopy}>
              <p className={styles.panelKicker}>Current status</p>
              <h2 id="status-title" className={styles.panelTitle}>
                Opening in stages.
              </h2>

              <ul className={styles.stateList}>
                {states.map((state) => (
                  <li key={state.title} className={styles.state}>
                    <span className={styles[state.tone]}>{state.label}</span>
                    <div>
                      <h3 className={styles.stateTitle}>{state.title}</h3>
                      <p className={styles.stateBody}>{state.body}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.planWrap}>
              <RoomPlan />
            </div>
          </div>
        </div>
      </section>

      <section className={styles.next} aria-labelledby="next-title">
        <div className={`${styles.container} ${styles.nextInner}`}>
          <div>
            <h2 id="next-title" className={styles.nextTitle}>
              Until then, look around.
            </h2>
            <p className={styles.nextBody}>
              The frontend, character, room, and engine packages are documented. Live access is the
              only missing piece.
            </p>
          </div>
          <div className={styles.nextActions}>
            <ButtonLink to="/about" size="lg" icon={<ArrowRight aria-hidden="true" />}>
              About the build
            </ButtonLink>
            <ButtonLink to="/" variant="secondary" size="lg">
              Back home
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
