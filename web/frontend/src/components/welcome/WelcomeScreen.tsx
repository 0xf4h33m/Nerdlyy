'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { brandAssets, uiAssets } from '../../assets/assetRegistry';
import { playSfx } from '../../lib/audio/sfx';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { welcomeStorageKey } from '../../lib/welcome';
import { Button } from '../ui/Button';
import { SoundToggle } from '../layout/SoundToggle';
import styles from './WelcomeScreen.module.css';

type Phase = 'checking' | 'open' | 'leaving' | 'closed';

const EXIT_MS = 320;
const REDUCED_EXIT_MS = 20;

const welcomeThemeBackgrounds = {
  '--welcome-bg-light': `url("${uiAssets.backgrounds.paperDots}")`,
  '--welcome-bg-dark': `url("${uiAssets.backgrounds.navyGrid}")`,
} as CSSProperties;

function hasSeenWelcome(): boolean {
  try {
    return window.localStorage.getItem(welcomeStorageKey) !== null;
  } catch {
    return true;
  }
}

export function WelcomeScreen() {
  const pathname = usePathname();
  const onHome = pathname === '/';
  const [phase, setPhase] = useState<Phase>('checking');
  const dialogRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);

  useLockBodyScroll(phase === 'open' || phase === 'leaving');

  const dismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    playSfx('buttonPress', 0.2);

    try {
      window.localStorage.setItem(welcomeStorageKey, 'seen');
    } catch {
      // The intro still closes for this visit when storage is unavailable.
    }

    setPhase('leaving');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = window.setTimeout(() => {
      document.documentElement.removeAttribute('data-welcome');
      setPhase('closed');
      document.getElementById('main')?.focus({ preventScroll: true });
    }, reducedMotion ? REDUCED_EXIT_MS : EXIT_MS);
  }, []);

  useEffect(() => {
    if (!onHome || hasSeenWelcome()) {
      document.documentElement.removeAttribute('data-welcome');
      const frame = window.requestAnimationFrame(() => setPhase('closed'));
      return () => window.cancelAnimationFrame(frame);
    }

    document.documentElement.setAttribute('data-welcome', 'pending');
    const frame = window.requestAnimationFrame(() => {
      setPhase('open');
      dialogRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [onHome]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  useEffect(() => {
    if (phase !== 'open') return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
        return;
      }

      if (event.key !== 'Tab') return;
      const root = dialogRef.current;
      if (!root) return;

      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'),
      );
      if (focusable.length === 0) {
        event.preventDefault();
        root.focus();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === root)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [dismiss, phase]);

  if (phase === 'closed' || !onHome) return null;

  return (
    <div
      ref={dialogRef}
      className={cx(styles.overlay, phase === 'leaving' && styles.leaving)}
      style={welcomeThemeBackgrounds}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      aria-describedby="welcome-lede"
      tabIndex={-1}
    >
      <header className={styles.topbar}>
        <div className={styles.logo} aria-label="Nerdlyy">
          <img
            className={styles.logoLight}
            src={brandAssets.logo.src}
            alt=""
            width={brandAssets.logo.width}
            height={brandAssets.logo.height}
            decoding="async"
          />
          <img
            className={styles.logoDark}
            src={brandAssets.logoDark.src}
            alt=""
            width={brandAssets.logoDark.width}
            height={brandAssets.logoDark.height}
            decoding="async"
          />
        </div>
        <div className={styles.topbarActions}>
          <SoundToggle compact />
          <button type="button" className={styles.skip} onClick={dismiss}>
            Skip intro
          </button>
        </div>
      </header>

      <main className={styles.stage}>
        <div className={styles.content}>
          <div className={styles.companion} aria-hidden="true">
            <img
              className={styles.teacherPortrait}
              src={brandAssets.teacherCutout.src}
              alt=""
              width={brandAssets.teacherCutout.width}
              height={brandAssets.teacherCutout.height}
              decoding="async"
            />
            <img
              className={styles.companionSparkle}
              src={uiAssets.animations.floatingSparkle}
              alt=""
              width={64}
              height={64}
              decoding="async"
            />
          </div>
          <p className={styles.kicker}>WELCOME TO NERDLYY</p>
          <h1 id="welcome-title" className={styles.title}>
            A classroom that <span className={styles.accent}>answers back.</span>
          </h1>
          <p id="welcome-lede" className={styles.lede}>
            Meet Teacher, your AI teacher. Ask questions, explore ideas, and learn at your own pace.
          </p>
          <div className={styles.actions}>
            <Button
              size="lg"
              icon={<ArrowRight aria-hidden="true" />}
              onClick={dismiss}
              className={styles.enter}
            >
              Enter Nerdlyy
            </Button>
          </div>
          <p className={styles.note}>Visual lessons · Interactive learning · Your own pace</p>
        </div>
      </main>
    </div>
  );
}
