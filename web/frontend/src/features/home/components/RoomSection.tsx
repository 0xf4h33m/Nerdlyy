import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { ModelViewer } from '../../../components/3d/ModelViewer';
import { studioAssets } from '../../../assets/assetRegistry';
import styles from './RoomSection.module.css';

const specs = [
  { value: '14 × 12 m', label: 'Studio footprint' },
  { value: '7.6 m', label: 'Digital board' },
  { value: '1:1', label: 'Lesson format' },
];

export function RoomSection() {
  return (
    <section id="room" className={styles.section} aria-labelledby="room-title">
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.kicker}>The teaching room</p>
          <h2 id="room-title" className={styles.title}>
            A room built for attention.
          </h2>
          <p className={styles.body}>
            Teacher teaches from a studio, not a chat window. A wall-sized board, a hologram table, and
            a stage — everything in the room exists to keep one explanation in view.
          </p>

          <dl className={styles.specs}>
            {specs.map((spec) => (
              <div key={spec.label} className={styles.spec}>
                <dt className={styles.specLabel}>{spec.label}</dt>
                <dd className={styles.specValue}>{spec.value}</dd>
              </div>
            ))}
          </dl>
          <Link className={styles.enterRoom} href="/room">
            Enter the teaching room <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.planWrap}>
          <ModelViewer
            className={styles.roomViewer}
            src={studioAssets.roomModel}
            poster={studioAssets.roomPoster}
            alt="Interactive 3D view of the nerdlyy.tech teaching room, including its digital board, hologram table, and Teacher stage."
            cameraOrbit="15deg 72deg auto"
            extraModel={{
              src: studioAssets.teacherModel,
              offset: '4.75 0 -4.25',
              orientation: '0deg 0deg 0deg',
              scale: '1.45 1.45 1.45',
            }}
          />
          <span className={styles.modelCue}>DRAG TO EXPLORE THE STUDIO</span>
        </div>
      </div>
    </section>
  );
}
