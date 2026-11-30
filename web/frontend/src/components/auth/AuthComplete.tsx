'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { brandAssets, welcomeAssets } from '../../assets/assetRegistry';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { safeNextPath } from '../../lib/auth/redirect';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { cx } from '../../lib/cx';
import styles from './AuthComplete.module.css';

type Phase = 'in' | 'leaving';
type VerifyOutcome =
  | { status: 'user'; name: string; avatarUrl: string }
  | { status: 'anonymous'; code?: string }
  | { status: 'unknown' };

// Keep the signed-in moment on screen long enough for the full reveal to land.
// The portrait, confirmation mark and copy animate for ~1.3s; 2.6s gives the
// learner a calm beat to register success before the route transition begins.
const MIN_PLAY_MS = 2600;
const REDUCED_PLAY_MS = 420;
const EXIT_MS = 480;
const REDUCED_EXIT_MS = 100;
const VERIFY_TIMEOUT_MS = 8000;

function firstNameFrom(user: User): string {
  const metadata = user.user_metadata ?? {};
  const candidates = [metadata.full_name, metadata.name, metadata.display_name, metadata.given_name];
  const chosen = candidates.find(
    (value): value is string => typeof value === 'string' && value.trim().length > 0,
  );
  const source = chosen?.trim() || user.email?.split('@')[0] || '';
  const cleaned = source.replace(/[._-]+/g, ' ').trim();
  const first = cleaned.split(/\s+/)[0] ?? '';
  if (!first) return '';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function avatarFrom(user: User): string {
  const metadata = user.user_metadata ?? {};
  const candidate = metadata.avatar_url ?? metadata.picture;
  if (typeof candidate !== 'string') return '';
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function destinationCopy(path: string): string {
  if (path.startsWith('/profile')) return 'Opening your learner profile.';
  if (path.startsWith('/dashboard')) return 'Opening your learning space.';
  if (path.startsWith('/room')) return 'Stepping into the teaching studio.';
  return 'Taking you to the Nerdlyy home page.';
}

async function verifySession(hashMode: boolean): Promise<VerifyOutcome> {
  try {
    const supabase = createSupabaseBrowserClient();

    if (hashMode && typeof window !== 'undefined' && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const hashError = hashParams.get('error');
      const hashDesc = hashParams.get('error_description') ?? '';
      if (hashError) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if (hashError === 'access_denied') return { status: 'anonymous', code: 'oauth-denied' };
        if (hashDesc.toLowerCase().includes('expired')) {
          return { status: 'anonymous', code: 'email-link-expired' };
        }
        return { status: 'anonymous', code: 'oauth-callback-failed' };
      }

      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if (!error && data.user) {
          return { status: 'user', name: firstNameFrom(data.user), avatarUrl: avatarFrom(data.user) };
        }
        return { status: 'anonymous', code: 'oauth-callback-failed' };
      }
    }

    // Fast path: @supabase/ssr stores the verified session in cookies after the server callback.
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      return {
        status: 'user',
        name: firstNameFrom(sessionData.session.user),
        avatarUrl: avatarFrom(sessionData.session.user),
      };
    }

    let timeoutId: number | null = null;
    const timeout = new Promise<null>((resolve) => {
      timeoutId = window.setTimeout(() => resolve(null), VERIFY_TIMEOUT_MS);
    });

    const lookup = supabase.auth
      .getUser()
      .then(({ data, error }) => ({ user: data.user, error }))
      .catch(() => ({ user: null, error: new Error('network') }));

    const result = await Promise.race([lookup, timeout]);
    if (timeoutId !== null) window.clearTimeout(timeoutId);
    if (result === null) return { status: 'unknown' };
    if (result.user) {
      return { status: 'user', name: firstNameFrom(result.user), avatarUrl: avatarFrom(result.user) };
    }

    if (hashMode) {
      return { status: 'anonymous', code: 'oauth-callback-failed' };
    }

    const text = `${result.error?.name ?? ''} ${result.error?.message ?? ''}`.toLowerCase();
    if (
      text.includes('session missing') ||
      text.includes('not authenticated') ||
      text.includes('auth session')
    ) {
      return { status: 'anonymous', code: 'session-missing' };
    }

    return { status: 'unknown' };
  } catch {
    return { status: 'unknown' };
  }
}

export function AuthComplete({ nextPath, mode }: { nextPath: string; mode?: string }) {
  const [phase, setPhase] = useState<Phase>('in');
  const [name, setName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [statusText, setStatusText] = useState('Checking your session');
  const resolvedTarget = useMemo(
    () => safeNextPath(nextPath, undefined, '/'),
    [nextPath],
  );
  const router = useRouter();
  const destination = useRef('/');
  const leaving = useRef(false);
  const playTimer = useRef<number | null>(null);
  const exitTimer = useRef<number | null>(null);

  useLockBodyScroll(true);

  const leave = useCallback(
    (delay: number) => {
      if (leaving.current) return;
      leaving.current = true;
      setPhase('leaving');
      exitTimer.current = window.setTimeout(() => {
        router.replace(destination.current);
        router.refresh();
      }, delay);
    },
    [router],
  );

  useEffect(() => {
    let active = true;
    const safeTarget = safeNextPath(nextPath, window.location.origin, '/');
    destination.current = safeTarget;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const minimumPlay = reducedMotion ? REDUCED_PLAY_MS : MIN_PLAY_MS;
    const exitDelay = reducedMotion ? REDUCED_EXIT_MS : EXIT_MS;
    const startedAt = performance.now();

    void (async () => {
      const outcome = await verifySession(mode === 'hash');
      if (!active) return;

      if (outcome.status !== 'user') {
        // Never send an unverified/unknown session into a protected destination.
        const errorCode = outcome.status === 'anonymous'
          ? outcome.code ?? 'session-missing'
          : 'session-missing';
        const nextQuery =
          safeTarget !== '/' ? `&next=${encodeURIComponent(safeTarget)}` : '';
        router.replace(`/signin?message=${encodeURIComponent(errorCode)}${nextQuery}`);
        return;
      }

      if (outcome.status === 'user') {
        setName(outcome.name);
        setAvatarUrl(outcome.avatarUrl);
        setStatusText('Preparing your learning space');
      } else {
        setStatusText('Finishing sign-in');
      }

      const remaining = Math.max(0, minimumPlay - (performance.now() - startedAt));
      playTimer.current = window.setTimeout(() => {
        if (active) leave(exitDelay);
      }, remaining);
    })();

    return () => {
      active = false;
      if (playTimer.current !== null) window.clearTimeout(playTimer.current);
      if (exitTimer.current !== null) window.clearTimeout(exitTimer.current);
    };
  }, [leave, mode, nextPath, router]);

  const skip = () => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    leave(reducedMotion ? REDUCED_EXIT_MS : EXIT_MS);
  };

  return (
    <div
      className={cx(styles.page, phase === 'leaving' && styles.leaving)}
      aria-label="Signing you in"
      aria-busy={phase === 'in'}
    >
      <div
        className={styles.backdrop}
        style={{ backgroundImage: `url(${welcomeAssets.backdrop.src})` }}
        aria-hidden="true"
      />
      <span className={styles.orbCoral} aria-hidden="true" />
      <span className={styles.orbSky} aria-hidden="true" />

      <section className={styles.stage}>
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

        <div className={styles.portrait}>
          <img
            className={styles.halo}
            src={welcomeAssets.halo.src}
            alt=""
            width={welcomeAssets.halo.width}
            height={welcomeAssets.halo.height}
            decoding="async"
          />
          <span className={styles.ring} aria-hidden="true" />
          <span className={styles.avatar} aria-hidden="true">
            {avatarUrl && !avatarFailed ? (
              <img
                className={styles.avatarImage}
                src={avatarUrl}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
              />
            ) : name ? (
              <span className={styles.initial}>{name.charAt(0)}</span>
            ) : (
              <span className={styles.avatarDot} />
            )}
          </span>
          <span className={styles.check} aria-hidden="true">
            <Check />
          </span>
        </div>

        <p className={styles.kicker}>{name ? 'Welcome back' : 'You’re in'}</p>
        <h1 className={styles.title}>
          {name ? (
            <>
              Hi, <span className={styles.accent}>{name}</span>.
            </>
          ) : (
            <>
              You’re <span className={styles.accent}>all set</span>.
            </>
          )}
        </h1>
        <p className={styles.lede}>{destinationCopy(resolvedTarget)}</p>

        <div className={styles.progress}>
          <span className={styles.bar} aria-hidden="true" />
          <span className={styles.status} role="status" aria-live="polite">
            {statusText}
          </span>
        </div>

        <button type="button" className={styles.skip} onClick={skip}>
          Continue now
        </button>
      </section>
    </div>
  );
}
