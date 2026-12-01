import styles from './MotionAsset.module.css';

interface MotionAssetProps {
  src: string;
  className?: string;
  width?: number;
  height?: number;
}

/** Lightweight, manifest-backed animated SVG. Static fallback is shown for reduced-motion users. */
export function MotionAsset({ src, className, width = 48, height = 48 }: MotionAssetProps) {
  return (
    <span
      className={[styles.root, className].filter(Boolean).join(' ')}
      style={{ width, height }}
      aria-hidden="true"
    >
      <img src={src} width={width} height={height} alt="" decoding="async" />
      <span className={styles.staticFallback} />
    </span>
  );
}
