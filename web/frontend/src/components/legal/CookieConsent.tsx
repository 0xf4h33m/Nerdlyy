'use client';

import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Cookie, Settings2 } from 'lucide-react';
import {
  COOKIE_CONSENT_STORAGE_KEY,
  getCookieConsentState,
  getServerCookieConsentState,
  subscribeCookieConsent,
  type CookieConsentRecord,
} from '../../lib/legal';
import { Button } from '../ui/Button';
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
    document.documentElement.dataset.cookieConsent = visible ? 'needed' : 'saved';
    return () => { delete document.documentElement.dataset.cookieConsent; };
  }, [visible]);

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
      // Keep the choice for this view when storage is unavailable; never block the site.
    }
    window.dispatchEvent(new Event('nerdlyy:cookie-consent-changed'));
    setSessionChoice(true);
    setForcedOpen(false);
    setCustomizing(false);
  }, []);

  if (!visible) return null;

  return (
    <section
      className={styles.root}
      role="region"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
    >
      <div className={styles.panel}>
        <div className={styles.copy}>
          <span className={styles.icon} aria-hidden="true"><Cookie /></span>
          <div className={styles.message}>
            <p className={styles.eyebrow}>Privacy controls</p>
            <h2 id="cookie-consent-title">{customizing ? 'Choose your cookie preferences' : 'Your privacy matters'}</h2>
            <p id="cookie-consent-description">
              Essential storage keeps sign-in, sessions and security working. Optional analytics
              stay off unless you choose to allow them.
            </p>
            <div className={styles.links}>
              <Link href="/privacy">Privacy policy</Link>
              <span aria-hidden="true">·</span>
              <Link href="/cookies">Cookie policy</Link>
              <span aria-hidden="true">·</span>
              <Link href="/terms">Terms of Service</Link>
            </div>
          </div>
        </div>

        {customizing && (
          <div className={styles.preferences}>
            <div className={styles.preferenceRow}>
              <div className={styles.preferenceCopy}>
                <strong>Essential</strong>
                <span>Required for account sessions and site security.</span>
              </div>
              <span className={styles.alwaysOn}>Always on</span>
            </div>
            <label className={styles.preferenceRow}>
              <span className={styles.preferenceCopy}>
                <strong>Optional analytics</strong>
                <span>Allow anonymous usage measurement if this category is introduced.</span>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                aria-label="Allow optional analytics cookies"
              />
            </label>
            <p className={styles.preferenceNote}>You can change this choice later from Cookie settings.</p>
          </div>
        )}

        <div className={styles.actions}>
          {customizing ? (
            <>
              <Button type="button" variant="secondary" className={styles.secondary} onClick={() => setCustomizing(false)}>
                Back
              </Button>
              <Button type="button" variant="primary" className={styles.primary} onClick={() => save(analytics)}>
                Save preferences
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="ghost" className={styles.textButton} onClick={() => save(false)}>
                Reject optional
              </Button>
              <Button
                type="button"
                variant="secondary"
                className={styles.secondary}
                onClick={() => setCustomizing(true)}
                aria-expanded={customizing}
                icon={<Settings2 aria-hidden="true" />}
              >
                Customize
              </Button>
              <Button type="button" variant="primary" className={styles.primary} onClick={() => save(true)}>
                Accept all
              </Button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
