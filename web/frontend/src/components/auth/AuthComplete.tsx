'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { brandAssets } from '../../assets/assetRegistry';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { safeNextPath } from '../../lib/auth/redirect';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import styles from './AuthComplete.module.css';

type VerifyOutcome =
  | { status: 'user' }
  | { status: 'anonymous'; code?: string }
  | { status: 'unknown' };

const VERIFY_TIMEOUT_MS = 8000;

async function verifySession(hashMode: boolean): Promise<VerifyOutcome> {
  try {
    const supabase = createSupabaseBrowserClient();

    if (hashMode && typeof window !== 'undefined' && window.location.hash) {
      // Flow-initiation proof: a genuine sign-in set this short-lived marker
      // cookie on the server start route. A crafted token link cannot set
      // cookies for this origin, so bare token hashes are refused.
      const initiatedHere = /(?:^|;\s*)nerdlyy-oauth-initiated=[^;]+/.test(document.cookie);
      if (!initiatedHere) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return { status: 'anonymous', code: 'oauth-callback-failed' };
      }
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
      // Provider-redirect proof: a genuine Supabase implicit callback always
      // carries token_type=bearer and expires_in alongside the token pair.
      // Accepting bare tokens from ANY URL let a crafted link inject sessions.
      // (A server-issued nonce on /api/auth/*/start is the complete fix.)
      const providerProof = hashParams.get('token_type') === 'bearer'
        && /^\d+$/.test(hashParams.get('expires_in') ?? '');
      if ((accessToken || refreshToken) && !providerProof) {
        // Scrub unrecognized token hashes too: a lone access_token used to be
        // left in browser history.
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return { status: 'anonymous', code: 'oauth-callback-failed' };
      }
      if (accessToken && refreshToken) {
        const { data, error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        if (!error && data.user) {
          // Consume the one-flow marker: a second hash callback cannot reuse it.
          document.cookie = 'nerdlyy-oauth-initiated=; Max-Age=0; path=/';
          return { status: 'user' };
        }
        return { status: 'anonymous', code: 'oauth-callback-failed' };
      }
    }

    // Fast path: @supabase/ssr stores the verified session in cookies after the server callback.
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user) {
      return { status: 'user' };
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
      return { status: 'user' };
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
  const router = useRouter();
  const [verified, setVerified] = useState(false);

  useLockBodyScroll(true);

  useEffect(() => {
    let active = true;
    let redirectTimer: number | null = null;
    const safeTarget = safeNextPath(nextPath, window.location.origin, '/');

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

      setVerified(true);
      redirectTimer = window.setTimeout(() => {
        if (!active) return;
        router.replace(safeTarget);
        router.refresh();
      }, 520);
    })();

    return () => {
      active = false;
      if (redirectTimer !== null) window.clearTimeout(redirectTimer);
    };
  }, [mode, nextPath, router]);

  return (
    <div className={styles.page} role="status" aria-live="polite" aria-busy="true">
      <div className={styles.stage}>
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
        <span className={verified ? styles.successMark : styles.progressMark} aria-hidden="true">
          {verified ? <Check /> : null}
        </span>
        <h1 className={styles.title}>{verified ? 'You’re signed in' : 'Signing you in'}</h1>
        <p className={styles.lede}>{verified ? 'Taking you to your learning space.' : 'Checking your session.'}</p>
      </div>
    </div>
  );
}
