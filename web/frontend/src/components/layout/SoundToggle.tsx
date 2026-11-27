'use client';

import { useSyncExternalStore } from 'react';
import { uiAssets } from '../../assets/assetRegistry';
import { isSfxEnabled, playSfx, setSfxEnabled, subscribeSfx } from '../../lib/audio/sfx';
import styles from './SoundToggle.module.css';

export function SoundToggle({ compact = false }: { compact?: boolean }) {
  const enabled = useSyncExternalStore(subscribeSfx, isSfxEnabled, () => true);

  const toggleSound = () => {
    if (enabled) {
      playSfx('toggleOff');
      setSfxEnabled(false);
      return;
    }

    setSfxEnabled(true);
    playSfx('toggleOn');
  };

  return (
    <button
      type="button"
      className={`${styles.toggle} ${compact ? styles.compact : ''}`}
      onClick={toggleSound}
      aria-label={enabled ? 'Turn sound effects off' : 'Turn sound effects on'}
      aria-pressed={enabled}
      title={enabled ? 'Sound effects on' : 'Sound effects off'}
    >
      <span className={styles.iconStage} aria-hidden="true">
        <img src={enabled ? uiAssets.icons.speaker : uiAssets.icons.volumeMute} alt="" />
      </span>
      <span>{enabled ? 'Sound on' : 'Sound off'}</span>
    </button>
  );
}
