'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Atom, Calculator, Code2, Sparkles } from 'lucide-react';
import { brandAssets } from '../../assets/assetRegistry';
import { playSfx } from '../../lib/audio/sfx';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { welcomeStorageKey } from '../../lib/welcome';
import { Button } from '../ui/Button';
import { SoundToggle } from '../layout/SoundToggle';
import { ThemeToggle } from '../layout/ThemeToggle';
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
          <ThemeToggle compact />
          <SoundToggle compact />
          <button type="button" className={styles.skip} onClick={dismiss}>
            Skip intro
          </button>
        </div>
      </header>

      <div className={styles.stage}>
        <div className={styles.content}>
          <div className={styles.copy}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} />
              YOUR LEARNING SPACE
            </div>
            <h1 id="welcome-title" className={styles.title}>
              Learn by asking.
              <span className={styles.titleAccent}> Understand by doing.</span>
            </h1>
            <p id="welcome-lede" className={styles.lede}>
              Explore physics, maths and computer science with Teacher. Ask questions, see ideas come to life in the 3D classroom, and practise what you learn.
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
              <span className={styles.readyNote}><span /> Your learning space is ready</span>
            </div>
            <div className={styles.highlights} aria-label="Explore the learning experience">
              <span><Atom aria-hidden="true" /> Physics</span>
              <span><Calculator aria-hidden="true" /> Mathematics</span>
              <span><Code2 aria-hidden="true" /> Computer science</span>
            </div>
          </div>

          <div className={styles.preview} aria-hidden="true">
            <div className={styles.previewGlow} />
            <div className={styles.previewOrbit} />
            <div className={styles.previewOrbitInner} />
            <div className={styles.previewCard}>
              <div className={styles.previewTop}>
                <div className={styles.teacherIdentity}>
                  <img src="/nerdlyy/branding/nerdlyy-symbol.png" alt="" width="40" height="40" />
                  <span><strong>Teacher</strong><small>INTERACTIVE CLASSROOM</small></span>
                </div>
                <span className={styles.statusPill}><i /> READY</span>
              </div>
              <div className={styles.previewBoard}>
                <div className={styles.boardGrid} />
                <span className={styles.boardLabel}>A QUESTION IN PHYSICS</span>
                <div className={styles.equation}>F <i>=</i> m <b>a</b></div>
                <div className={styles.boardCaption}>How does force change motion?</div>
                <div className={styles.boardGraphic}>
                  <span /><span /><span /><span /><span /><span /><span />
                </div>
              </div>
              <div className={styles.previewBottom}>
                <span><Sparkles aria-hidden="true" /> EXPLORE THE IDEA</span>
                <div className={styles.progressDots}><i /><i /><i /></div>
              </div>
            </div>
            <div className={cx(styles.subjectTag, styles.physicsTag)}><Atom /> PHYSICS</div>
            <div className={cx(styles.subjectTag, styles.mathsTag)}><Calculator /> MATHS</div>
            <div className={cx(styles.subjectTag, styles.codeTag)}><Code2 /> CODE</div>
          </div>
        </div>
      </div>
    </div>
  );
}
