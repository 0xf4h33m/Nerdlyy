'use client';

import { useSyncExternalStore } from 'react';
import {
  getCookieConsentState,
  getServerCookieConsentState,
  subscribeCookieConsent,
} from '../../lib/legal';
import styles from '../../../app/legal.module.css';

export function CookieSettingsControl() {
  const consentState = useSyncExternalStore(
    subscribeCookieConsent,
    getCookieConsentState,
    getServerCookieConsentState,
  );
  const currentChoice = consentState === 'analytics'
    ? 'Optional analytics allowed'
    : consentState === 'essential'
      ? 'Optional analytics rejected'
      : 'No choice saved yet';

  const openSettings = () => {
    window.dispatchEvent(new Event('nerdlyy:open-cookie-settings'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className={styles.choice}>
      <p><strong>Current browser choice:</strong> {currentChoice}</p>
      <button type="button" onClick={openSettings}>Open cookie settings</button>
    </div>
  );
}
