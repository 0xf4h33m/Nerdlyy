'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { brandAssets } from '../../assets/assetRegistry';
import { playSfx } from '../../lib/audio/sfx';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { welcomeStorageKey } from '../../lib/welcome';
import { Button } from '../ui/Button';
import { SoundToggle } from '../layout/SoundToggle';
import styles from './WelcomeScreen.module.css';

type Phase = 'checking' | 'open' | 'leaving' | 'closed';

const EXIT_MS = 420;
const REDUCED_EXIT_MS = 20;

// useLayoutEffect runs before paint, which keeps the welcome overlay from
// appearing one frame after the homepage on client-side navigation. The
// isomorphic fallback avoids React's server-render warning.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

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
      // The welcome still closes for this visit when storage is unavailable.
    }

    setPhase('leaving');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = window.setTimeout(() => {
      document.documentElement.setAttribute('data-welcome', 'seen');
      setPhase('closed');
      document.getElementById('main')?.focus({ preventScroll: true });
    }, reducedMotion ? REDUCED_EXIT_MS : EXIT_MS);
  }, []);

  useIsomorphicLayoutEffect(() => {
    dismissedRef.current = false;
    if (!onHome) {
      setPhase('closed');
      return;
    }

    if (hasSeenWelcome()) {
      document.documentElement.setAttribute('data-welcome', 'seen');
      setPhase('closed');
      return;
    }

    document.documentElement.setAttribute('data-welcome', 'pending');
    // Show the overlay in this commit, before the route underneath paints.
    // Deferring this to requestAnimationFrame caused a one-frame homepage
    // flash whenever the user navigated back to '/' from another route.
    setPhase('open');
    const frame = window.requestAnimationFrame(() => {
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
      className={cx(styles.overlay, (phase === 'checking' || phase === 'open') && styles.entering, phase === 'leaving' && styles.leaving)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      aria-describedby="welcome-lede"
      tabIndex={-1}
    >
      <div className={styles.ambient} aria-hidden="true">
        <span className={cx(styles.ambientGlow, styles.glowOne)} />
        <span className={cx(styles.ambientGlow, styles.glowTwo)} />
        <span className={styles.ambientGrid} />
      </div>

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
          <div className={styles.visualSpacer} aria-hidden="true">
            <div className={styles.orbitSystem}>
              <span className={cx(styles.orbit, styles.orbitOuter)} />
              <span className={cx(styles.orbit, styles.orbitMiddle)} />
              <span className={cx(styles.orbit, styles.orbitInner)} />
              <span className={cx(styles.orbitDot, styles.dotOne)} />
              <span className={cx(styles.orbitDot, styles.dotTwo)} />
              <span className={cx(styles.orbitDot, styles.dotThree)} />
              <span className={styles.coreAura} />
              <span className={styles.core}>
                <img className={styles.coreMark} src="/nerdlyy/branding/nerdlyy-symbol.png" alt="" width="96" height="96" decoding="async" />
                <span className={styles.coreShine} />
              </span>
              <span className={cx(styles.floatLabel, styles.labelPhysics)}><i />Physics</span>
              <span className={cx(styles.floatLabel, styles.labelMaths)}><i />Maths</span>
              <span className={cx(styles.floatLabel, styles.labelCode)}><i />Computer science</span>
              <span className={cx(styles.spark, styles.sparkOne)} />
              <span className={cx(styles.spark, styles.sparkTwo)} />
              <span className={cx(styles.spark, styles.sparkThree)} />
              <span className={cx(styles.spark, styles.sparkFour)} />
            </div>
          </div>
          <p className={styles.kicker}><span className={styles.kickerDot} /> A NEW WAY TO LEARN</p>
          <h1 id="welcome-title" className={styles.title}>
            <span className={styles.titleLine}>Make room for</span>
            <span className={styles.titleLine}><span className={styles.titleAccent}>curiosity.</span></span>
          </h1>
          <p id="welcome-lede" className={styles.lede}>
            Explore big ideas, build real understanding, and move at your own pace. Your next discovery starts here.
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
          <div className={styles.principles} aria-label="Explore, understand, create">
            <span>Explore</span>
            <i />
            <span>Understand</span>
            <i />
            <span>Create</span>
          </div>
        </div>
      </main>
      <div className={styles.bottomNote} aria-hidden="true">A little more curious. A lot more capable.</div>
    </div>
  );
}
