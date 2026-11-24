'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { Button } from '../ui/Button';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import styles from '../../features/auth/pages/SignInPage.module.css';

type AuthMode = 'signin' | 'signup' | 'forgot' | 'set-password';

export function AuthPanel({ mode, nextPath = '/classroom' }: { mode: AuthMode; nextPath?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    if (mode !== 'set-password' && mode !== 'forgot' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    if (mode === 'set-password' && password.length < 8) {
      setError('Use a password with at least 8 characters.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === 'signin') {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        let destination = '/classroom';
        try {
          const candidate = new URL(nextPath, window.location.origin);
          if (candidate.origin === window.location.origin) destination = `${candidate.pathname}${candidate.search}${candidate.hash}`;
        } catch { /* Use the classroom fallback for an invalid redirect. */ }
        router.replace(destination);
        router.refresh();
      } else if (mode === 'signup') {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/classroom` },
        });
        if (authError) throw authError;
        if (data.session) {
          router.replace('/classroom');
          router.refresh();
        } else {
          setMessage('Check your email to confirm your account, then sign in to start a lesson.');
        }
      } else if (mode === 'forgot') {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (authError) throw authError;
        setMessage('If an account matches that email, a password reset link is on its way.');
      } else {
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) throw authError;
        setMessage('Password updated. You can return to your classroom.');
        router.replace('/classroom');
        router.refresh();
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Your request could not be completed.');
    } finally {
      setBusy(false);
    }
  };

  const signInWithGoogle = async () => {
    setMessage('');
    setError('');
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirect = new URL('/auth/callback', window.location.origin);
      redirect.searchParams.set('next', nextPath);
      const { error: authError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirect.toString() },
      });
      if (authError) throw authError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Google sign-in could not be started.');
      setBusy(false);
    }
  };

  const titles: Record<AuthMode, string> = {
    signin: 'Sign in.', signup: 'Create your account.', forgot: 'Reset your password.', 'set-password': 'Choose a new password.',
  };
  const descriptions: Record<AuthMode, string> = {
    signin: 'Pick up where you left off and continue learning with NOVA.',
    signup: 'Create a learner account to save lessons and build your progress over time.',
    forgot: 'We’ll send a secure reset link if an account matches your email.',
    'set-password': 'Choose a new password for your Nerdlyy account.',
  };
  const buttonText: Record<AuthMode, string> = {
    signin: 'Sign in', signup: 'Create account', forgot: 'Send reset link', 'set-password': 'Update password',
  };

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.kicker}>Your learning space</p>
          <h1 className={styles.title}>{titles[mode]}</h1>
          <p className={styles.lede}>{descriptions[mode]}</p>
          <Link href="/" className={styles.back}>Back to home</Link>
        </div>
        <div className={styles.card}>
          {(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) && <p className={styles.previewNote}>Account services are being configured. Add the Supabase project URL and anon key to enable sign-in.</p>}
          {(mode === 'signin' || mode === 'signup') && <>
            <button type="button" className={styles.googleButton} onClick={signInWithGoogle} disabled={busy}>
              <svg className={styles.googleIcon} viewBox="0 0 48 48" aria-hidden="true">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 4)" />
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94a11.06 11.06 0 0 1-4.8 7.27l7.74 6C44.39 38.18 47 31.95 47 24.55Z" />
                <path fill="#FBBC05" d="M10.53 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.2a23.9 23.9 0 0 0 0 21.58l7.98-6.2Z" transform="translate(0 4)" />
                <path fill="#34A853" d="M24 47c6.48 0 11.93-2.13 15.9-5.77l-7.75-6c-2.15 1.45-4.9 2.32-8.15 2.32-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -4)" />
              </svg>
              Continue with Google
            </button>
            <div className={styles.oauthDivider}><span>or use your email</span></div>
          </>}
          <form className={styles.form} onSubmit={submit}>
            {mode !== 'set-password' && <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>Email</label>
              <input id="email" name="email" type="email" autoComplete="email" required className={styles.input}
                value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>}
            {mode !== 'forgot' && <div className={styles.field}>
              <label htmlFor="password" className={styles.label}>{mode === 'set-password' ? 'New password' : 'Password'}</label>
              <input id="password" name="password" type="password" autoComplete={mode === 'signup' || mode === 'set-password' ? 'new-password' : 'current-password'}
                required minLength={mode === 'signup' || mode === 'set-password' ? 8 : undefined} className={styles.input}
                value={password} onChange={(event) => setPassword(event.target.value)} />
              {(mode === 'signup' || mode === 'set-password') && <p className={styles.hint}>At least 8 characters.</p>}
            </div>}
            <Button type="submit" size="lg" block icon={busy ? <LoaderCircle aria-hidden="true" className={styles.spinner} /> : <ArrowRight aria-hidden="true" />} disabled={busy}>
              {busy ? 'Please wait' : buttonText[mode]}
            </Button>
          </form>
          {mode === 'signin' && <p className={styles.authLink}><Link href="/forgot-password">Forgot password?</Link></p>}
          {mode === 'signin' && <p className={styles.authLink}>New to Nerdlyy? <Link href="/signup">Create an account</Link></p>}
          {mode === 'signup' && <p className={styles.authLink}>Already have an account? <Link href="/signin">Sign in</Link></p>}
          {mode === 'forgot' && <p className={styles.authLink}><Link href="/signin">Back to sign in</Link></p>}
          {error && <p className={styles.errorBox} role="alert">{error}</p>}
          {message && <p className={styles.status} role="status">{message}</p>}
        </div>
      </div>
    </div>
  );
}
