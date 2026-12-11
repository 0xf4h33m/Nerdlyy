'use client';

import { useEffect, useRef, useState } from 'react';
import styles from '../pages/SignInPage.module.css';

type CredentialResponse = { credential?: string };
type GoogleIdentityApi = {
  initialize: (options: {
    client_id: string;
    nonce: string;
    ux_mode: 'popup';
    auto_select: false;
    callback: (response: CredentialResponse) => void;
  }) => void;
  renderButton: (parent: HTMLElement, options: {
    type: 'standard';
    theme: 'outline' | 'outline_dark';
    size: 'large';
    text: 'continue_with';
    shape: 'rectangular';
    logo_alignment: 'left';
    width: number;
  }) => void;
};

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentityApi } };
  }
}

const GOOGLE_IDENTITY_SCRIPT = 'https://accounts.google.com/gsi/client';
let googleScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityServices(): Promise<void> {
  if (window.google?.accounts.id) return Promise.resolve();
  if (googleScriptPromise) return googleScriptPromise;

  googleScriptPromise = new Promise<void>((resolve, reject) => {
    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_IDENTITY_SCRIPT}"]`,
    );
    const loaded = () => window.google?.accounts.id
      ? resolve()
      : reject(new Error('Google Identity Services did not initialize.'));
    const failed = () => reject(new Error('Google Identity Services could not be loaded.'));

    if (!script) {
      script = document.createElement('script');
      script.src = GOOGLE_IDENTITY_SCRIPT;
      script.async = true;
      script.defer = true;
    }
    script.addEventListener('load', loaded, { once: true });
    script.addEventListener('error', failed, { once: true });
    if (!script.isConnected) document.head.append(script);
  }).catch((error: unknown) => {
    googleScriptPromise = null;
    throw error;
  });

  return googleScriptPromise;
}

function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashNonce(nonce: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function GoogleIdentityButton({
  clientId,
  disabled,
  className,
  onCredential,
  onError,
}: {
  clientId: string;
  disabled: boolean;
  className?: string;
  onCredential: (credential: string, nonce: string) => Promise<void>;
  onError: (message: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onCredential, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !clientId) return;

    let cancelled = false;
    let cleanupObservers = () => {};
    container.replaceChildren();

    const mountButton = async () => {
      await loadGoogleIdentityServices();
      const nonce = createNonce();
      const hashedNonce = await hashNonce(nonce);
      if (cancelled || !containerRef.current || !window.google?.accounts.id) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        nonce: hashedNonce,
        ux_mode: 'popup',
        auto_select: false,
        callback: (response) => {
          if (!response.credential) {
            onErrorRef.current('Google did not return a sign-in credential. Please try again.');
            return;
          }
          void onCredentialRef.current(response.credential, nonce);
        },
      });

      let renderedTheme: 'light' | 'dark' | null = null;
      let renderedWidth = 0;

      const renderForCurrentAppearance = () => {
        if (cancelled || !window.google?.accounts.id) return;
        const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
        const measuredWidth = Math.floor(container.getBoundingClientRect().width || 240);
        const width = Math.max(120, Math.min(400, measuredWidth));
        if (theme === renderedTheme && width === renderedWidth) return;

        renderedTheme = theme;
        renderedWidth = width;
        container.replaceChildren();
        window.google.accounts.id.renderButton(container, {
          type: 'standard',
          theme: theme === 'dark' ? 'outline_dark' : 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width,
        });
        setStatus('ready');
      };

      renderForCurrentAppearance();

      const themeObserver = new MutationObserver(renderForCurrentAppearance);
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
      });

      const resizeObserver = typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(renderForCurrentAppearance);
      resizeObserver?.observe(container);

      cleanupObservers = () => {
        themeObserver.disconnect();
        resizeObserver?.disconnect();
      };
    };

    void mountButton().catch(() => {
      if (!cancelled) {
        setStatus('error');
        onErrorRef.current('Google sign-in could not load. Check your connection and retry.');
      }
    });

    return () => {
      cancelled = true;
      cleanupObservers();
      container.replaceChildren();
    };
  }, [clientId]);

  return (
    <div
      className={className}
      aria-disabled={disabled}
      data-disabled={disabled ? 'true' : 'false'}
      data-status={status}
      inert={disabled}
    >
      <div ref={containerRef} className={styles.googleIdentityMount} />
      {status !== 'ready' ? (
        <div className={styles.googleIdentityFallback} role="status" aria-live="polite">
          {status === 'loading' ? 'Loading Google sign-in…' : 'Google sign-in unavailable'}
        </div>
      ) : null}
    </div>
  );
}
