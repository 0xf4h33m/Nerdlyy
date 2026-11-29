'use client';

import sfxClickSoft from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-click-soft.ogg';
import sfxSessionStart from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-session-start.ogg';
import sfxAnswerReveal from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-answer-reveal.ogg';
import sfxAnswerCorrect from '../../assets/repo-assets/audio/wav/nerdlyy-sfx-answer-correct.wav';
import sfxAnswerIncorrect from '../../assets/repo-assets/audio/wav/nerdlyy-sfx-answer-incorrect.wav';
import sfxSuccessPing from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-notif-success-ping.ogg';
import sfxTaskSaved from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-task-saved.ogg';
import sfxDrawerOpen from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-transition-drawer-open.ogg';
import sfxButtonPress from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-button-press.ogg';
import sfxButtonHoverTick from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-button-hover-tick.ogg';
import sfxToggleOn from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-button-toggle-on.ogg';
import sfxToggleOff from '../../assets/repo-assets/audio/ogg/nerdlyy-sfx-button-toggle-off.ogg';

const SFX_STORAGE_KEY = 'nerdlyy-sound-effects';
const SFX_EVENT = 'nerdlyy:sound-change';

const audioSources = {
  clickSoft: sfxClickSoft,
  sessionStart: sfxSessionStart,
  answerReveal: sfxAnswerReveal,
  answerCorrect: sfxAnswerCorrect,
  answerIncorrect: sfxAnswerIncorrect,
  successPing: sfxSuccessPing,
  taskSaved: sfxTaskSaved,
  drawerOpen: sfxDrawerOpen,
  buttonPress: sfxButtonPress,
  buttonHoverTick: sfxButtonHoverTick,
  toggleOn: sfxToggleOn,
  toggleOff: sfxToggleOff,
} as const;

export type SfxKey = keyof typeof audioSources;

const audioPool = new Map<SfxKey, HTMLAudioElement>();

/** Sound is enabled by default, but every cue is played only in response to a user action. */
export function isSfxEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SFX_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSfxEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(SFX_STORAGE_KEY, enabled ? 'on' : 'off');
  } catch {
    // Keep the current-tab preference even when browser storage is unavailable.
  }
  window.dispatchEvent(new Event(SFX_EVENT));
}

export function subscribeSfx(onChange: () => void): () => void {
  window.addEventListener(SFX_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SFX_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Plays an original Nerdlyy OGG cue only from an explicit user interaction. */
export function playSfx(key: SfxKey, volume = 0.26): void {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || !isSfxEnabled()) return;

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
      // Browser autoplay policy may block playback; visual feedback remains available.
    });
  } catch {
    // Sound is progressive enhancement and never blocks an action.
  }
}
