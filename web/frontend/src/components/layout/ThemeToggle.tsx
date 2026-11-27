'use client';

import { useRef, useSyncExternalStore } from 'react';
import type { MouseEvent } from 'react';
import { uiAssets } from '../../assets/assetRegistry';
import { playSfx } from '../../lib/audio/sfx';
import styles from './ThemeToggle.module.css';

const THEME_STORAGE_KEY = 'nerdlyy-theme';
const THEME_EVENT = 'nerdlyy:theme-change';

function subscribe(onStoreChange: () => void) {
  window.addEventListener(THEME_EVENT, onStoreChange);
  return () => window.removeEventListener(THEME_EVENT, onStoreChange);
}

function getThemeSnapshot(): 'dark' | 'light' {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function getServerThemeSnapshot(): 'dark' | 'light' {
  return 'light';
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const theme = useSyncExternalStore(subscribe, getThemeSnapshot, getServerThemeSnapshot);
  const transitionTimer = useRef<number | null>(null);
  const dark = theme === 'dark';

  const toggleTheme = (event: MouseEvent<HTMLButtonElement>) => {
    const root = document.documentElement;
    const nextTheme = dark ? 'light' : 'dark';
    const bounds = event.currentTarget.getBoundingClientRect();
    playSfx(nextTheme === 'dark' ? 'toggleOn' : 'toggleOff');

    root.style.setProperty(
      '--theme-origin',
      `${bounds.left + bounds.width / 2}px ${bounds.top + bounds.height / 2}px`,
    );
    root.dataset.themeTransition = 'true';
    root.dataset.theme = nextTheme;
    root.style.colorScheme = nextTheme;

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // The theme still applies for this page view when storage is unavailable.
    }

    window.dispatchEvent(new Event(THEME_EVENT));

    if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current);
    transitionTimer.current = window.setTimeout(() => {
      delete root.dataset.themeTransition;
      transitionTimer.current = null;
    }, 520);
  };

  return (
    <button
      type="button"
      className={`${styles.toggle} ${compact ? styles.compact : ''}`}
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={dark}
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <span className={styles.iconStage} aria-hidden="true">
        <img src={dark ? uiAssets.icons.themeLight : uiAssets.icons.themeDark} alt="" />
      </span>
      <span>{dark ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
