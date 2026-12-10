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
import { ThemeToggle } from '../layout/ThemeToggle';
import styles from './WelcomeScreen.module.css';

type Phase = 'checking' | 'open' | 'leaving' | 'closed';

const EXIT_MS = 560;
const REDUCED_EXIT_MS = 20;
const INTRO_SCENE_MS = 1600;

const INTRO_SCENES = [
  {
    kicker: '01 / ASK',
    title: 'Start with a question.',
    body: "Bring the part you don't understand. That is a good place to begin.",
    visualLabel: 'A QUESTION TO EXPLORE',
    visualTitle: 'Why does a moving ball slow down?',
    visualNote: 'Start with what you want to understand.',
  },
  {
    kicker: '02 / SEE',
    title: 'See the idea clearly.',
    body: 'Teacher turns difficult topics into clear explanations inside the interactive classroom.',
    visualLabel: 'THE IDEA ON THE BOARD',
    visualTitle: 'F = m × a',
    visualNote: 'Force connects mass and acceleration.',
  },
  {
    kicker: '03 / TRY',
    title: 'Understand it by doing.',
    body: 'Explore physics, mathematics and computer science, then practise at your own pace.',
    visualLabel: 'MAKE IT YOURS',
    visualTitle: 'Learn a little. Try it. Build on it.',
    visualNote: 'Physics  /  Mathematics  /  Computer science',
  },
] as const;

// useLayoutEffect runs before paint, which keeps the welcome overlay from
// appearing one frame after the homepage on client-side navigation.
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
  const [introStep, setIntroStep] = useState(0);
  const [introComplete, setIntroComplete] = useState(false);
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
      document.documentElement.setAttribute('data-welcome', 'seen');
      setPhase('closed');
      return;
    }

    if (hasSeenWelcome()) {
      document.documentElement.setAttribute('data-welcome', 'seen');
      setPhase('closed');
      return;
    }

    setIntroStep(0);
    setIntroComplete(false);
    document.documentElement.setAttribute('data-welcome', 'pending');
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

  // Three deliberate scenes take 4.8 seconds in total. Reduced-motion users
  // are taken straight to the entry action instead of being made to wait.
  useEffect(() => {
    if (phase !== 'open' || introComplete) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const timer = window.setTimeout(() => setIntroComplete(true), 0);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(() => {
      if (introStep < INTRO_SCENES.length - 1) {
        setIntroStep((current) => current + 1);
      } else {
        setIntroComplete(true);
      }
    }, INTRO_SCENE_MS);

    return () => window.clearTimeout(timer);
  }, [phase, introStep, introComplete]);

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
  }, [dismiss, phase, introComplete]);

  if (phase === 'closed' || !onHome) return null;

  const scene = INTRO_SCENES[introStep];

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

      <main className={styles.stage}>
        <div className={styles.content}>
          <section className={styles.copy} aria-live="polite" aria-atomic="true">
            <div className={styles.sceneCopy} key={`copy-${introStep}`}>
              <p className={styles.kicker}>{scene.kicker}</p>
              <h1 id="welcome-title" className={styles.title}>{scene.title}</h1>
              <p id="welcome-lede" className={styles.lede}>{scene.body}</p>
            </div>

            <div className={styles.sequenceFooter}>
              <span>{introComplete ? 'Ready when you are' : `Introduction 0${introStep + 1} / 03`}</span>
              <div className={styles.progress} aria-hidden="true">
                {INTRO_SCENES.map((item, index) => (
                  <span
                    key={item.kicker}
                    className={cx(styles.progressSegment, index <= introStep && styles.progressSegmentActive)}
                  />
                ))}
              </div>
            </div>

            {introComplete && (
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
            )}
          </section>

          <section className={styles.visual} aria-hidden="true">
            <div className={styles.sceneVisual} key={`visual-${introStep}`}>
              <p className={styles.visualLabel}>{scene.visualLabel}</p>
              {introStep === 1 ? (
                <p className={cx(styles.visualTitle, styles.equation)}>{scene.visualTitle}</p>
              ) : introStep === 2 ? (
                <div className={styles.subjectList}>
                  <span>Physics</span>
                  <span>Mathematics</span>
                  <span>Computer science</span>
                </div>
              ) : (
                <p className={styles.visualTitle}>{scene.visualTitle}</p>
              )}
              <p className={styles.visualNote}>{scene.visualNote}</p>
              <div className={styles.visualRule} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
