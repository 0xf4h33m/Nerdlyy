'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, X } from 'lucide-react';
import { brandAssets, welcomeAssets } from '../../assets/assetRegistry';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { welcomeStorageKey } from '../../lib/welcome';
import { Button } from '../ui/Button';
import styles from './WelcomeScreen.module.css';

type Phase = 'checking' | 'open' | 'leaving' | 'closed';

const EXIT_MS = 760;
const REDUCED_EXIT_MS = 20;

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

    try {
      window.localStorage.setItem(welcomeStorageKey, 'seen');
    } catch {
      /* Storage can be unavailable; the intro still closes for this visit. */
    }

    setPhase('leaving');

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = window.setTimeout(
      () => {
        document.documentElement.removeAttribute('data-welcome');
        setPhase('closed');
        const main = document.getElementById('main');
        main?.focus({ preventScroll: true });
      },
      reducedMotion ? REDUCED_EXIT_MS : EXIT_MS,
    );
  }, []);

  useEffect(() => {
    if (!onHome) {
      document.documentElement.removeAttribute('data-welcome');
      const frame = window.requestAnimationFrame(() => setPhase('closed'));
      return () => window.cancelAnimationFrame(frame);
    }
    if (hasSeenWelcome()) {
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
        root.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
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
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
      aria-describedby="welcome-lede"
      tabIndex={-1}
    >
      <div
        className={styles.backdrop}
        style={{ backgroundImage: `url(${welcomeAssets.backdrop.src})` }}
        aria-hidden="true"
      >
        <span className={styles.glowCoral} />
        <span className={styles.glowSky} />
        <span className={styles.vignette} />
      </div>

      <header className={styles.topbar}>
        <img
          className={styles.logo}
          src={brandAssets.logo.src}
          alt="Nerdlyy"
          width={brandAssets.logo.width}
          height={brandAssets.logo.height}
          decoding="async"
        />
        <button
          type="button"
          className={styles.skip}
          onClick={dismiss}
          aria-label="Skip intro"
        >
          <span>Skip intro</span>
          <X aria-hidden="true" />
        </button>
      </header>

      <div className={styles.stage}>
        <div className={styles.content}>
          <div className={styles.portraitScene} aria-hidden="true">
            <img
              className={styles.halo}
              src={welcomeAssets.halo.src}
              alt=""
              width={welcomeAssets.halo.width}
              height={welcomeAssets.halo.height}
              loading="lazy"
              decoding="async"
            />
            <div className={styles.portraitEntrance}>
              <div className={styles.portraitFloat}>
                <div className={styles.portraitRing}>
                  <div className={styles.portraitFrame}>
                    <img
                      className={styles.nova}
                      src={brandAssets.nova.src}
                      alt=""
                      width={brandAssets.nova.width}
                      height={brandAssets.nova.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                </div>
                <span className={styles.status}>
                  <span className={styles.statusDot} />
                  NOVA · ready
                </span>
              </div>
            </div>
            <img
              className={styles.sparkle}
              src={welcomeAssets.sparkle.src}
              alt=""
              width={welcomeAssets.sparkle.width}
              height={welcomeAssets.sparkle.height}
              loading="lazy"
              decoding="async"
            />
          </div>

          <p className={styles.kicker}>Welcome to Nerdlyy</p>
          <h1 id="welcome-title" className={styles.title}>
            A classroom that <span className={styles.accent}>answers back.</span>
          </h1>
          <p id="welcome-lede" className={styles.lede}>
            Meet NOVA, your robotic AI teacher. Ask anything, see it explained, and learn at
            your own pace.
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

          <p className={styles.note}>
            <span className={styles.noteItem}>Conversational lessons</span>
            <span className={styles.noteItem}>Visual explanations</span>
            <span className={styles.noteItem}>Your own pace</span>
          </p>
        </div>
      </div>

      <p className={styles.signature} aria-hidden="true">
        <span>Nerdlyy</span>
        <span className={styles.signatureRule} />
        <span>Learn with NOVA</span>
      </p>
    </div>
  );
}
