export const TERMS_VERSION = '2026-12-01';
export const GOOGLE_TERMS_COOKIE = 'nerdlyy-terms-acceptance';
export const COOKIE_CONSENT_STORAGE_KEY = 'nerdlyy-cookie-consent-v1';

export type CookieConsentRecord = {
  version: 1;
  necessary: true;
  analytics: boolean;
  updatedAt: string;
};

export type CookieConsentState = 'pending' | 'none' | 'essential' | 'analytics';

export function getCookieConsentState(): CookieConsentState {
  if (typeof window === 'undefined') return 'pending';
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (!raw) return 'none';
    const value = JSON.parse(raw) as Partial<CookieConsentRecord>;
    if (value.version !== 1 || value.necessary !== true || typeof value.analytics !== 'boolean') return 'none';
    return value.analytics ? 'analytics' : 'essential';
  } catch {
    return 'none';
  }
}

export function getServerCookieConsentState(): CookieConsentState {
  // The server cannot read localStorage. Keep the initial render hidden until
  // the client resolves the saved choice, so returning visitors do not see
  // the consent panel flash on every hard navigation.
  return 'pending';
}

export function subscribeCookieConsent(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  window.addEventListener('nerdlyy:cookie-consent-changed', callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener('nerdlyy:cookie-consent-changed', callback);
  };
}
