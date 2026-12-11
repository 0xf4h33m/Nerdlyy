'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile';
import { Card } from '@astryxdesign/core/Card';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { GoogleIdentityButton } from '../../features/auth/components/GoogleIdentityButton';
import { ThemeToggle } from '../layout/ThemeToggle';
import { getSupabasePublicEnv } from '../../lib/supabase/env';
import { playSfx } from '../../lib/audio/sfx';
import {
  forgetAuthNext,
  rememberAuthNext,
  safeNextPath,
} from '../../lib/auth/redirect';
import { cx } from '../../lib/cx';
import { TERMS_VERSION } from '../../lib/legal';
import styles from '../../features/auth/pages/SignInPage.module.css';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'set-password';
type ResetSessionState = 'idle' | 'checking' | 'ready' | 'missing';
type OAuthProvider = 'github' | 'facebook' | 'discord';
type BusyProvider = OAuthProvider | 'google' | 'email' | null;
type TurnstileState = 'loading' | 'enabled' | 'disabled' | 'misconfigured' | 'unavailable';

type AuthErrorLike = {
  code?: string;
  message?: string;
  status?: number;
};

function friendlyAuthError(error: unknown): string {
  if (!error || typeof error !== 'object') {
    return 'Something went wrong. Please try again.';
  }

  const { code, message } = error as AuthErrorLike;
  const text = `${code ?? ''} ${message ?? ''}`.toLowerCase();

  if (text.includes('invalid login credentials') || code === 'invalid_credentials') {
    return 'Account not found, or the password is incorrect. Check your email and password, or create an account.';
  }
  if (text.includes('email not confirmed') || code === 'email_not_confirmed') {
    return 'This account still needs email confirmation. Check your inbox and spam folder; if no message arrived, request a new confirmation email below.';
  }
  if (
    text.includes('could not send email') ||
    text.includes('error sending confirmation email') ||
    text.includes('domain is not verified') ||
    text.includes('email address not authorized')
  ) {
    return 'Nerdlyy could not deliver the confirmation email because the email sender is not ready. Please try again later.';
  }
  if (text.includes('captcha') || text.includes('turnstile')) {
    return 'The security check expired or could not be verified. Please try again.';
  }
  if (text.includes('user already registered') || code === 'user_already_exists') {
    return 'If this address is already registered, sign in instead. Otherwise, try creating your account again.';
  }
  if (text.includes('password should be at least') || code === 'weak_password') {
    return 'Choose a stronger password with at least 8 characters.';
  }
  if (text.includes('same password') || code === 'same_password') {
    return 'Choose a password you have not used before.';
  }
  if (
    text.includes('rate limit') ||
    text.includes('too many') ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit'
  ) {
    return 'Too many attempts. Wait a minute, then try again.';
  }
  if (text.includes('provider is not enabled') || text.includes('provider_not_enabled')) {
    return 'This sign-in provider is not enabled for the project yet. Use another sign-in method.';
  }
  if (text.includes('auth session missing') || text.includes('session_not_found')) {
    return 'Your session expired. Sign in again to continue.';
  }
  if (text.includes('failed to fetch') || text.includes('networkerror')) {
    return 'We could not reach the account service. Check your connection and try again.';
  }

  if (message && message.length <= 160) return message;
  return 'We could not complete that request. Please try again.';
}

export function AuthPanel({
  mode,
  nextPath = '/',
  initialMessage = '',
}: {
  mode: AuthMode;
  nextPath?: string;
  initialMessage?: string;
}) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [customMessage, setCustomMessage] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [busyProvider, setBusyProvider] = useState<BusyProvider>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaState, setCaptchaState] = useState<TurnstileState>(
    mode === 'signin' || mode === 'signup' || mode === 'forgot' ? 'loading' : 'disabled',
  );
  const [captchaMessage, setCaptchaMessage] = useState('');
  const [captchaWidgetError, setCaptchaWidgetError] = useState(false);
  const [captchaCheckAttempt, setCaptchaCheckAttempt] = useState(0);
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const turnstileRef = useRef<TurnstileInstance | null>(null);
  const [resetSession, setResetSession] = useState<ResetSessionState>(
    mode === 'set-password' ? 'checking' : 'idle',
  );
  const router = useRouter();
  const configured = Boolean(getSupabasePublicEnv());
  const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
  const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? '';
  // Email auth hands the token to Supabase Auth; all social OAuth starts are verified by our server.
  // Keep the widget available from the public site key even if the OAuth secret is missing.
  const captchaEnabled = Boolean(turnstileSiteKey);
  // Keep Turnstile options referentially stable. Changing size after hydration can
  // recreate the iframe and make the user solve the challenge a second time.
  const turnstileOptions = useMemo(() => ({
    theme: 'auto' as const,
    size: 'normal' as const,
    appearance: 'always' as const,
    action: mode === 'set-password' ? 'auth-password-update' : `auth-${mode}`,
    retry: 'auto' as const,
    refreshExpired: 'auto' as const,
  }), [mode]);
  const captchaBlocked = captchaState === 'misconfigured' || captchaState === 'unavailable';
  const captchaLoading = captchaState === 'loading';
  const resolvedNext = safeNextPath(nextPath, undefined, '/');
  const nextQuery = resolvedNext === '/' ? '' : `?next=${encodeURIComponent(resolvedNext)}`;
  const busy = busyProvider !== null;
  const message = customMessage ?? initialMessage;
  const nameInvalid = error.startsWith('Enter your name.');
  const emailInvalid = error.startsWith('Enter a valid email address.');
  const passwordInvalid = error.startsWith('Enter your password.') || error.startsWith('Use a password with');
  const termsInvalid = mode === 'signup' && error.startsWith('Please accept the Terms');

  useEffect(() => {
    if (mode !== 'signin' && mode !== 'signup' && mode !== 'forgot') return;
    let active = true;
    void fetch('/api/auth/turnstile/status', {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(8_000),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('Security configuration could not be checked.');
        return response.json() as Promise<{ enabled?: boolean; misconfigured?: boolean }>;
      })
      .then((result) => {
        if (!active) return;
        setCaptchaState(
          result.misconfigured || (result.enabled && !turnstileSiteKey)
            ? 'misconfigured'
            : result.enabled
              ? 'enabled'
              : 'disabled',
        );
      })
      .catch(() => {
        if (active) setCaptchaState('unavailable');
      });
    return () => { active = false; };
  }, [mode, captchaCheckAttempt, turnstileSiteKey]);

  useEffect(() => {
    const resetFromHistory = (event: PageTransitionEvent) => {
      if (event.persisted) {
        setBusyProvider(null);
        forgetAuthNext();
      }
    };
    // Focus must not clear an in-flight provider's busy state: doing so let
    // users fire duplicate submissions while the first request still ran.
    window.addEventListener('pageshow', resetFromHistory);
    return () => {
      window.removeEventListener('pageshow', resetFromHistory);
    };
  }, []);

  useEffect(() => {
    if (mode !== 'set-password') return;

    let active = true;

    void (async () => {
      try {
        const supabase = createSupabaseBrowserClient();
        const { data } = await supabase.auth.getSession();
        if (active) setResetSession(data.session ? 'ready' : 'missing');
      } catch {
        if (active) setResetSession('missing');
      }
    })();

    return () => {
      active = false;
    };
  }, [mode]);

  const destinationFor = (candidate: string): string => {
    if (typeof window === 'undefined') return '/';
    return safeNextPath(candidate, window.location.origin, '/');
  };

  const showTransition = (destination: string) => {
    router.replace(`/auth/complete?next=${encodeURIComponent(destination)}`);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCustomMessage('');
    setError('');
    setCanResendConfirmation(false);

    if (mode === 'signup' && (!displayName.trim() || displayName.trim().length > 80 || Array.from(displayName).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127))) {
      setError('Enter your name. Use 1–80 characters without control characters.');
      return;
    }
    if (
      mode !== 'set-password' &&
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())
    ) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup' && !termsAccepted) {
      setError('Please accept the Terms of Service before creating your account.');
      return;
    }
    if (mode === 'signin' && !password) {
      setError('Enter your password.');
      return;
    }
    if ((mode === 'signup' || mode === 'set-password') && password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (mode === 'set-password' && resetSession !== 'ready') {
      setError('This password reset link is no longer valid. Request a new one.');
      return;
    }
    if (captchaLoading || captchaBlocked) {
      setError('Security verification is temporarily unavailable. Retry the security check before continuing.');
      return;
    }
    if (captchaEnabled && !captchaToken) {
      setError('Complete the security check before continuing.');
      return;
    }

    setBusyProvider('email');
    let transitioning = false;

    try {
      const supabase = createSupabaseBrowserClient();

      if (mode === 'signin') {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          ...(captchaToken ? { options: { captchaToken } } : {}),
        });
        if (authError) throw authError;
        playSfx('successPing');
        transitioning = true;
        showTransition(destinationFor(nextPath));
      } else if (mode === 'signup') {
        const destination = destinationFor(nextPath);
        rememberAuthNext(destination);

        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: displayName.trim(),
              name: displayName.trim(),
              preferred_name: displayName.trim(),
              terms_accepted: true,
              terms_version: TERMS_VERSION,
              terms_accepted_at: new Date().toISOString(),
            },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
            ...(captchaToken ? { captchaToken } : {}),
          },
        });
        if (authError) throw authError;

        if (data.session) {
          forgetAuthNext();
          playSfx('successPing');
          transitioning = true;
          showTransition(destination);
        } else {
          // Supabase deliberately returns an obfuscated success for some existing
          // addresses. Never claim that an email was sent or an account was created.
          setCustomMessage(data.user?.identities?.length === 0
            ? 'An account with this email already exists. Sign in instead.'
            : 'Your account was created. Confirm your email before signing in.');
        }
      } else if (mode === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback/reset`,
          ...(captchaToken ? { captchaToken } : {}),
        });
        if (authError) throw authError;
        setCustomMessage('If an account matches that email, a password reset link is on its way.');
      } else {
        // Supabase JS updateUser does not expose a captchaToken option. Verify
        // the reset-screen Turnstile token on our same-origin server route before
        // invoking updateUser with the authenticated recovery session.
        const response = await fetch('/api/auth/password/update', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ password, ...(captchaToken ? { captchaToken } : {}) }),
        });
        const result = await response.json().catch(() => null) as { error?: unknown } | null;
        if (!response.ok) throw new Error(typeof result?.error === 'string' ? result.error : 'Your password could not be updated.');
        playSfx('successPing');
        setCustomMessage('Password updated. Returning to Nerdlyy…');
        transitioning = true;
        showTransition('/');
      }
    } catch (caught) {
      forgetAuthNext();
      const authFailure = caught as AuthErrorLike;
      const failureText = `${authFailure?.code ?? ''} ${authFailure?.message ?? ''}`.toLowerCase();
      const confirmationNotSent = [
        'could not send email',
        'error sending confirmation email',
        'domain is not verified',
        'email address not authorized',
      ].some((part) => failureText.includes(part));
      setCanResendConfirmation(
        authFailure?.code === 'email_not_confirmed'
        || failureText.includes('email not confirmed')
        || (mode === 'signup' && confirmationNotSent),
      );
      setError(friendlyAuthError(caught));
    } finally {
      if (captchaEnabled) {
        setCaptchaToken(null);
        setCaptchaMessage('Complete the security check again to continue.');
        turnstileRef.current?.reset();
      }
      if (!transitioning) setBusyProvider(null);
    }
  };

  const resendConfirmation = async () => {
    if (!email.trim() || (captchaEnabled && !captchaToken) || resendingConfirmation) return;
    setResendingConfirmation(true);
    setCustomMessage('');
    setError('');
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          ...(captchaToken ? { captchaToken } : {}),
        },
      });
      if (resendError) throw resendError;
      setCanResendConfirmation(false);
      setCustomMessage('Your confirmation request was accepted. Check your inbox and spam folder; delivery can take a few minutes.');
    } catch (caught) {
      setError(friendlyAuthError(caught));
    } finally {
      setResendingConfirmation(false);
      if (captchaEnabled) {
        setCaptchaToken(null);
        setCaptchaMessage('Complete the security check again before another request.');
        turnstileRef.current?.reset();
      }
    }
  };

  const signInWithGoogleCredential = async (credential: string, nonce: string) => {
    if (busy || captchaLoading || captchaBlocked || (captchaEnabled && !captchaToken)) return;
    if (mode === 'signup' && !termsAccepted) {
      setError('Please accept the Terms of Service before creating an account.');
      return;
    }

    setCustomMessage('');
    setError('');
    setBusyProvider('google');
    playSfx('clickSoft');
    let transitioning = false;

    try {
      const safeNext = destinationFor(nextPath);
      rememberAuthNext(safeNext);
      const supabase = createSupabaseBrowserClient();
      const { error: authError } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: credential,
        nonce,
        ...(captchaToken ? { options: { captchaToken } } : {}),
      });
      if (authError) throw authError;

      if (mode === 'signup') {
        const completion = await fetch('/api/auth/google/complete', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify({ mode: 'signup', termsAccepted: true }),
        });
        if (!completion.ok) {
          // The Supabase session is already valid. As with the OAuth callback,
          // fail soft on legal metadata and let the app re-confirm if necessary.
          console.error('auth.google.terms_completion_failed', { status: completion.status });
        }
      }

      playSfx('successPing');
      transitioning = true;
      showTransition(safeNext);
    } catch (caught) {
      forgetAuthNext();
      setError(friendlyAuthError(caught));
    } finally {
      if (captchaEnabled) {
        setCaptchaToken(null);
        setCaptchaMessage('Complete the security check again to continue.');
        turnstileRef.current?.reset();
      }
      if (!transitioning) setBusyProvider(null);
    }
  };

  const signInWithProvider = async (provider: OAuthProvider) => {
    setCustomMessage('');
    setError('');

    if (mode === 'signup' && !termsAccepted) {
      setError('Please accept the Terms of Service before creating your account.');
      return;
    }
    if (captchaLoading || captchaBlocked) {
      setError('Security verification is unavailable. Please try again later.');
      return;
    }
    if (captchaEnabled && !captchaToken) {
      setError(`Complete the security check before continuing with ${provider === 'discord' ? 'Discord' : provider === 'facebook' ? 'Facebook' : provider === 'github' ? 'GitHub' : 'Google'}.`);
      return;
    }

    setBusyProvider(provider);
    playSfx('clickSoft');
    let transitioning = false;

    try {
      const safeNext = destinationFor(nextPath);
      rememberAuthNext(safeNext);
      const response = await fetch(`/api/auth/${provider}/start`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify({ captchaToken, mode, termsAccepted }),
      });
      const result = await response.json().catch(() => null) as { url?: unknown; error?: unknown } | null;
      if (!response.ok || typeof result?.url !== 'string') {
        throw new Error(typeof result?.error === 'string' ? result.error : `${provider} sign-in could not be started. Please try again.`);
      }
      transitioning = true;
      window.location.assign(result.url);
    } catch (caught) {
      forgetAuthNext();
      setError(friendlyAuthError(caught));
    } finally {
      if (captchaEnabled) {
        setCaptchaToken(null);
        setCaptchaMessage('Complete the security check again to continue.');
        turnstileRef.current?.reset();
      }
      if (!transitioning) setBusyProvider(null);
    }
  };

  const titles: Record<AuthMode, string> = {
    signin: 'Sign in',
    signup: 'Create your account',
    forgot: 'Reset your password',
    'set-password': 'Choose a new password',
  };
  const descriptions: Record<AuthMode, string> = {
    signin: 'Pick up where you left off and keep learning.',
    signup: 'Create a learner account to save lessons and build your progress over time.',
    forgot: 'We’ll send a secure reset link if an account matches your email.',
    'set-password': 'Choose a new password for your Nerdlyy account.',
  };
  const buttonText: Record<AuthMode, string> = {
    signin: 'Sign in',
    signup: 'Create account',
    forgot: 'Send reset link',
    'set-password': 'Update password',
  };
  const busyText: Record<AuthMode, string> = {
    signin: 'Signing in…',
    signup: 'Creating account…',
    forgot: 'Sending link…',
    'set-password': 'Updating password…',
  };

  const formVisible = mode !== 'set-password' || resetSession === 'ready';
  const fieldsDisabled = busy || (mode === 'set-password' && resetSession !== 'ready');
  const submitDisabled = fieldsDisabled || captchaLoading || captchaBlocked || (captchaEnabled && !captchaToken) || (mode === 'signup' && !termsAccepted);

  return (
    <div className={styles.page} data-auth-mode={mode}>
      <div className={styles.inner}>
        <aside className={styles.copy} aria-label="Nerdlyy learning space">
          <Link href="/" className={styles.brandLockup} aria-label="Nerdlyy home">
            <Image
              src="/nerdlyy/branding/nerdlyy-logo-monochrome.png"
              alt="Nerdlyy"
              width={2172}
              height={724}
              priority
              className={styles.brandLogo}
            />
          </Link>

          <div className={styles.welcomeContent}>
            <p className={styles.kicker}>YOUR LEARNING SPACE</p>
            <h1 className={styles.title}>
              Make room for <span>understanding.</span>
            </h1>
            <p className={styles.lede}>
              Explore ideas, build skills, and practice with a little more clarity.
            </p>
          </div>

          <div className={styles.subjects} aria-label="Nerdlyy subjects">
            <span>Physics</span>
            <span>Mathematics</span>
            <span>Computer science</span>
          </div>

          <Link href="/" className={styles.back}>
            <span aria-hidden="true">←</span> Back to home
          </Link>
        </aside>

        <section className={styles.formPanel} aria-label="Account access">
          {(mode === 'signin' || mode === 'signup') && (
            <nav
              className={styles.authModeSwitch}
              data-active={mode}
              aria-label="Choose account action"
            >
              <span aria-hidden="true" className={styles.authModeIndicator} />
              <Link
                href={`/signin${nextQuery}`}
                className={cx(styles.authModeTab, mode === 'signin' && styles.authModeTabActive)}
                aria-current={mode === 'signin' ? 'page' : undefined}
              >
                Sign in
              </Link>
              <Link
                href={`/signup${nextQuery}`}
                className={cx(styles.authModeTab, mode === 'signup' && styles.authModeTabActive)}
                aria-current={mode === 'signup' ? 'page' : undefined}
              >
                Sign up
              </Link>
            </nav>
          )}
          <div className={styles.formPanelHeader}>
            <ThemeToggle compact />
            {mode === 'signin' ? <span>ACCOUNT ACCESS</span> : mode === 'signup' ? null : <span>ACCOUNT RECOVERY</span>}
          </div>
          <Card className={styles.card} variant="transparent" padding={0}>
            <div className={styles.cardIntro}>
              <span>{mode === 'signin' ? 'WELCOME BACK' : mode === 'signup' ? 'Sign up' : 'ACCOUNT RECOVERY'}</span>
              <h2 className={styles.cardTitle}>{mode === 'signin' ? 'Sign in to Nerdlyy' : titles[mode]}</h2>
              <small>{mode === 'signin' ? 'Use your email or a connected account to continue.' : descriptions[mode]}</small>
            </div>
          {!configured && (
            <p className={styles.previewNote}>
              Account services are being configured. Add the Supabase project URL and anon key to
              enable sign-in.
            </p>
          )}


          {mode === 'set-password' && resetSession === 'checking' && (
            <p className={styles.status} role="status">
              Checking your reset link…
            </p>
          )}

          {mode === 'set-password' && resetSession === 'missing' && (
            <div className={styles.errorBox} role="alert">
              This password reset link is invalid or has expired.{' '}
              <Link href="/forgot-password">Request a new one</Link>.
            </div>
          )}



          {formVisible && (
            <form
              className={styles.form}
              onSubmit={submit}
              method="post"
              aria-busy={busy}
              noValidate
            >
              {mode === 'signup' && (
                <div className={styles.field}>
                  <label htmlFor="display-name" className={styles.label}>Your name</label>
                  <input
                    id="display-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    autoCapitalize="words"
                    spellCheck={false}
                    required
                    maxLength={80}
                    className={styles.input}
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    disabled={fieldsDisabled}
                    aria-describedby={nameInvalid ? 'auth-error' : 'display-name-hint'}
                    aria-invalid={nameInvalid || undefined}
                  />
                  <p id="display-name-hint" className={styles.hint}>This is how your name appears across Nerdlyy.</p>
                </div>
              )}

              {mode !== 'set-password' && (
                <div className={styles.field}>
                  <label htmlFor="email" className={styles.label}>
                    Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    required
                    className={styles.input}
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); if (canResendConfirmation) setError(''); setCanResendConfirmation(false); }}
                    disabled={fieldsDisabled}
                    aria-describedby={error ? 'auth-error' : undefined}
                    aria-invalid={emailInvalid || undefined}
                  />
                </div>
              )}

              {mode !== 'forgot' && (
                <div className={styles.field}>
                  <div className={styles.labelRow}>
                    <label htmlFor="password" className={styles.label}>
                      {mode === 'set-password' ? 'New password' : 'Password'}
                    </label>
                    {mode === 'signin' && (
                      <Link href="/forgot-password" className={styles.forgotLink}>
                        Forgot password?
                      </Link>
                    )}
                  </div>
                  <div className={styles.inputWrap}>
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'signup' || mode === 'set-password'
                          ? 'new-password'
                          : 'current-password'
                      }
                      required
                      minLength={mode === 'signup' || mode === 'set-password' ? 8 : undefined}
                      className={cx(styles.input, styles.inputWithAction)}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      disabled={fieldsDisabled}
                      aria-describedby={error ? 'auth-error' : undefined}
                      aria-invalid={passwordInvalid || undefined}
                    />
                    <button
                      type="button"
                      className={styles.reveal}
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      disabled={fieldsDisabled}
                    >
                      {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </button>
                  </div>
                  {(mode === 'signup' || mode === 'set-password') && (
                    <p className={styles.hint}>At least 8 characters.</p>
                  )}
                </div>
              )}

              {mode === 'signup' && (
                <label className={styles.termsConsent}>
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(event) => {
                      setTermsAccepted(event.target.checked);
                      setError('');
                    }}
                    disabled={busy}
                    required
                    aria-invalid={termsInvalid || undefined}
                    aria-describedby={termsInvalid ? 'auth-error' : undefined}
                  />
                  <span>I have read and agree to Nerdlyy&apos;s <Link href="/terms" target="_blank" rel="noreferrer">Terms of Service</Link>.</span>
                </label>
              )}

              {captchaLoading && (mode === 'signin' || mode === 'signup' || mode === 'forgot') && (
                <p className={styles.captchaConfigStatus} role="status">Checking security protection…</p>
              )}
              {captchaEnabled && !captchaBlocked && (
                <div className={styles.captchaField}>
                  <Turnstile
                    ref={turnstileRef}
                    siteKey={turnstileSiteKey}
                    options={turnstileOptions}
                    onSuccess={(token) => {
                      setCaptchaWidgetError(false);
                      setCaptchaToken(token);
                      setCaptchaMessage('Security check complete.');
                      // Keep account errors and their recovery actions visible while
                      // refreshing CAPTCHA; only clear an earlier CAPTCHA-specific error.
                      setError((current) => {
                        const lower = current.toLowerCase();
                        return lower.includes('security check') || lower.includes('captcha') || lower.includes('cloudflare') ? '' : current;
                      });
                    }}
                    onExpire={() => {
                      setCaptchaToken(null);
                      setCaptchaMessage('Your security check expired. Complete it again.');
                    }}
                    onError={() => {
                      setCaptchaToken(null);
                      setCaptchaWidgetError(true);
                      setCaptchaMessage('Cloudflare could not load the security check. Check your connection, then retry.');
                    }}
                    onTimeout={() => {
                      setCaptchaToken(null);
                      setCaptchaWidgetError(true);
                      setCaptchaMessage('The security check timed out. Please retry.');
                    }}
                  />
                  {!captchaToken && (
                    <p className={styles.captchaStatus} aria-live="polite">
                      {captchaMessage || 'Please verify to continue'}
                    </p>
                  )}
                  {captchaWidgetError && (
                    <button
                      type="button"
                      className={styles.captchaRetry}
                      onClick={() => {
                        setCaptchaWidgetError(false);
                        setCaptchaToken(null);
                        setCaptchaMessage('Reloading security check…');
                        turnstileRef.current?.reset();
                      }}
                    >
                      Retry security check
                    </button>
                  )}
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                block
                icon={
                  busyProvider === 'email' ? (
                    <LoaderCircle aria-hidden="true" className={styles.spinner} />
                  ) : (
                    <ArrowRight aria-hidden="true" />
                  )
                }
                disabled={submitDisabled}
                nativeDisabled
              >
                {busyProvider === 'email' ? busyText[mode] : buttonText[mode]}
              </Button>
            </form>
          )}

          {captchaBlocked && mode !== 'set-password' && (
            <div className={styles.captchaNotice} role="alert">
              <p>Security verification is temporarily unavailable. Account requests are paused until the security service can be checked.</p>
              <button
                type="button"
                className={styles.captchaRetry}
                onClick={() => { setCaptchaState('loading'); setCaptchaCheckAttempt((value) => value + 1); }}
              >
                Retry security connection
              </button>
            </div>
          )}

          {(mode === 'signin' || mode === 'signup') && (
            <>
              <div className={styles.oauthDivider}>
                <span>or continue with</span>
              </div>
              <div className={styles.oauthProviders}>
                {googleClientId ? (
                  <GoogleIdentityButton
                    key={captchaToken || (busy ? 'busy' : 'ready')}
                    clientId={googleClientId}
                    className={styles.googleIdentityButton}
                    disabled={busy || !configured || captchaLoading || captchaBlocked || (captchaEnabled && !captchaToken) || (mode === 'signup' && !termsAccepted)}
                    onCredential={signInWithGoogleCredential}
                    onError={setError}
                  />
                ) : (
                  <button type="button" className={styles.googleButton} disabled>
                    Google sign-in unavailable
                  </button>
                )}
                {(['facebook', 'github', 'discord'] as const).map((provider) => {
                  const labels: Record<OAuthProvider, string> = {
                    github: 'GitHub', facebook: 'Facebook', discord: 'Discord',
                  };
                  const label = labels[provider];
                  const active = busyProvider === provider;
                  return (
                    <button
                      key={provider}
                      type="button"
                      className={styles.googleButton}
                      onClick={() => void signInWithProvider(provider)}
                      aria-label={'Continue with ' + label}
                      disabled={busy || !configured || captchaLoading || captchaBlocked || (captchaEnabled && !captchaToken) || (mode === 'signup' && !termsAccepted)}
                      aria-busy={active}
                    >
                      {active ? (
                        <LoaderCircle aria-hidden="true" className={cx(styles.googleIcon, styles.spinner)} />
                      ) : provider === 'github' ? (
                        <svg aria-hidden="true" className={styles.googleIcon} viewBox="0 0 24 24" fill="currentColor"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.08c-3.1.67-3.76-1.32-3.76-1.32-.51-1.3-1.24-1.65-1.24-1.65-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.12-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.67.11 2.95.72.78 1.15 1.77 1.15 2.99 0 4.29-2.61 5.23-5.1 5.51.4.35.75 1.03.75 2.08v3.07c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z"/></svg>
                      ) : provider === 'facebook' ? (
                        <svg aria-hidden="true" className={styles.googleIcon} viewBox="0 0 24 24"><path fill="#1877F2" d="M24 12a12 12 0 1 0-13.875 11.85v-8.38H7.08V12h3.045V9.35c0-3.005 1.79-4.665 4.53-4.665 1.312 0 2.685.234 2.685.234v2.95h-1.512c-1.49 0-1.953.925-1.953 1.874V12h3.323l-.531 3.47h-2.792v8.38A12.003 12.003 0 0 0 24 12Z"/></svg>
                      ) : (
                        <svg aria-hidden="true" className={styles.googleIcon} viewBox="0 0 24 24" fill="#5865F2"><path d="M19.73 5.1A18.3 18.3 0 0 0 15.2 3.7l-.56 1.14a16.9 16.9 0 0 0-5.28 0L8.8 3.7a18.2 18.2 0 0 0-4.53 1.4C1.4 9.32.62 13.43 1.01 17.48a18.3 18.3 0 0 0 5.55 2.8l1.2-1.95a11.9 11.9 0 0 1-1.9-.92l.47-.36a13 13 0 0 0 11.34 0l.48.36a12 12 0 0 1-1.91.92l1.2 1.95a18.2 18.2 0 0 0 5.55-2.8c.47-4.7-.8-8.77-3.26-12.38ZM8.8 14.9c-1.08 0-1.97-.98-1.97-2.18s.87-2.18 1.97-2.18 1.98.99 1.97 2.18c0 1.2-.87 2.18-1.97 2.18Zm6.4 0c-1.08 0-1.97-.98-1.97-2.18s.87-2.18 1.97-2.18 1.98.99 1.97 2.18c0 1.2-.87 2.18-1.97 2.18Z"/></svg>
                      )}
                      {active ? 'Connecting…' : `Continue with ${label}`}
                    </button>
                  );
                })}
              </div>
            </>
          )}


          {error && (
            <div className={styles.errorBox} role="alert">
              <p id="auth-error">{error}</p>
              {(mode === 'signin' || mode === 'signup') && canResendConfirmation && (
                <button
                  type="button"
                  className={styles.captchaRetry}
                  onClick={() => void resendConfirmation()}
                  disabled={resendingConfirmation || (captchaEnabled && !captchaToken)}
                >
                  {resendingConfirmation
                    ? 'Requesting email…'
                    : mode === 'signup' ? 'Retry confirmation email' : 'Resend confirmation email'}
                </button>
              )}
              {(mode === 'signin' || mode === 'signup') && canResendConfirmation && captchaEnabled && !captchaToken && (
                <span>Complete the security check again to request another email.</span>
              )}
            </div>
          )}
          {message && (
            <p className={styles.status} role="status">
              {message}
            </p>
          )}

          {mode === 'forgot' && (
            <p className={styles.authLink}>
              <Link href="/signin">Back to sign in</Link>
            </p>
          )}
          </Card>
        </section>
      </div>
    </div>
  );
}
