'use client';

import sfxClickSoft from '../../../../../assets/audio/ogg/nerdlyy-sfx-click-soft.ogg';
import sfxSessionStart from '../../../../../assets/audio/ogg/nerdlyy-sfx-session-start.ogg';
import sfxAnswerReveal from '../../../../../assets/audio/ogg/nerdlyy-sfx-answer-reveal.ogg';
import sfxSuccessPing from '../../../../../assets/audio/ogg/nerdlyy-sfx-notif-success-ping.ogg';
import sfxTaskSaved from '../../../../../assets/audio/ogg/nerdlyy-sfx-task-saved.ogg';
import sfxDrawerOpen from '../../../../../assets/audio/ogg/nerdlyy-sfx-transition-drawer-open.ogg';
import sfxButtonPress from '../../../../../assets/audio/ogg/nerdlyy-sfx-button-press.ogg';
import sfxButtonHoverTick from '../../../../../assets/audio/ogg/nerdlyy-sfx-button-hover-tick.ogg';

const audioSources = {
  clickSoft: sfxClickSoft,
  sessionStart: sfxSessionStart,
  answerReveal: sfxAnswerReveal,
  successPing: sfxSuccessPing,
  taskSaved: sfxTaskSaved,
  drawerOpen: sfxDrawerOpen,
  buttonPress: sfxButtonPress,
  buttonHoverTick: sfxButtonHoverTick,
} as const;

export type SfxKey = keyof typeof audioSources;

const audioPool = new Map<SfxKey, HTMLAudioElement>();

/** Plays a short original Nerdlyy OGG cue only after an explicit user interaction. */
export function playSfx(key: SfxKey, volume = 0.32): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  try {
    let audio = audioPool.get(key);
    if (!audio) {
      audio = new Audio(audioSources[key]);
      audio.preload = 'none';
      audioPool.set(key, audio);
    }
    audio.volume = volume;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // Browser autoplay policy may block playback; visual feedback still works.
    });
  } catch {
    // Sound is a progressive enhancement and never blocks the action.
  }
}
