'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Cookie, Settings2, X } from 'lucide-react';
import {
  COOKIE_CONSENT_STORAGE_KEY,
  getCookieConsentState,
  getServerCookieConsentState,
  subscribeCookieConsent,
  type CookieConsentRecord,
} from '../../lib/legal';
import styles from './CookieConsent.module.css';

export function CookieConsent() {
  const consentState = useSyncExternalStore(
    subscribeCookieConsent,
    getCookieConsentState,
    getServerCookieConsentState,
  );
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [forcedOpen, setForcedOpen] = useState(false);
  const [sessionChoice, setSessionChoice] = useState(false);
  const visible = !sessionChoice && (consentState === 'none' || forcedOpen);

  useEffect(() => {
    const openSettings = () => {
      setAnalytics(getCookieConsentState() === 'analytics');
      setSessionChoice(false);
      setCustomizing(true);
      setForcedOpen(true);
    };
    window.addEventListener('nerdlyy:open-cookie-settings', openSettings);
    return () => window.removeEventListener('nerdlyy:open-cookie-settings', openSettings);
  }, []);

  const save = useCallback((allowAnalytics: boolean) => {
    const consent: CookieConsentRecord = {
      version: 1,
      necessary: true,
      analytics: allowAnalytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(consent));
    } catch {
      // Keep controls usable when browser storage is disabled; the choice lasts for this view.
    }
    window.dispatchEvent(new Event('nerdlyy:cookie-consent-changed'));
    setSessionChoice(true);
    setForcedOpen(false);
    setCustomizing(false);
  }, []);

  if (!visible) return null;

  return (
    <section className={styles.root} role="region" aria-label="Cookie preferences">
      <div className={styles.panel}>
        <div className={styles.copy}>
          <span className={styles.icon} aria-hidden="true"><Cookie /></span>
          <div className={styles.message}>
            <h2>{customizing ? 'Cookie preferences' : 'Your privacy matters'}</h2>
            <p>
              Nerdlyy uses essential storage for sign-in, session security and abuse prevention.
              Optional analytics cookies are not currently active. If introduced, they will stay
              off unless you choose to allow them.
            </p>
            <div className={styles.links}>
              <Link href="/cookies">Cookie policy</Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
        </div>

        {customizing && (
          <div className={styles.preferences}>
            <div className={styles.preferenceRow}>
              <div>
                <strong>Essential</strong>
                <span>Required for account sessions and site security.</span>
              </div>
              <span className={styles.alwaysOn}>Always on</span>
            </div>
            <label className={styles.preferenceRow}>
              <span>
                <strong>Optional analytics</strong>
                <span>Allow anonymous usage measurement if this category is enabled later.</span>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                aria-label="Allow optional analytics cookies"
              />
            </label>
          </div>
        )}

        <div className={styles.actions}>
          {customizing ? (
            <>
              <button type="button" className={styles.secondary} onClick={() => setCustomizing(false)}>
                Back
              </button>
              <button type="button" className={styles.primary} onClick={() => save(analytics)}>
                Save preferences
              </button>
            </>
          ) : (
            <>
              <button type="button" className={styles.textButton} onClick={() => save(false)}>
                Reject optional
              </button>
              <button type="button" className={styles.secondary} onClick={() => setCustomizing(true)}>
                <Settings2 aria-hidden="true" /> Customize
              </button>
              <button type="button" className={styles.primary} onClick={() => save(true)}>
                Accept all
              </button>
            </>
          )}
        </div>
        <button
          type="button"
          className={styles.close}
          aria-label="Close cookie preferences"
          onClick={() => save(false)}
        >
          <X aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
