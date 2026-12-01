import styles from './RouteFallback.module.css';
import { motionFeatureAssets } from '../assets/generated/feature-assets/motionAssets.generated';
import { MotionAsset } from '../components/motion/MotionAsset';

export function RouteFallback() {
  return (
    <div className={styles.fallback} role="status" aria-live="polite">
      <MotionAsset className={styles.mark} src={motionFeatureAssets.routeLoadingRing} width={52} height={52} />
      <span className="visually-hidden">Loading page</span>
    </div>
  );
}
