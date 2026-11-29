export type TextScale = 'normal' | 'large' | 'largest';
export type RoomPovId = 'front' | 'close' | 'wide' | 'left' | 'right' | 'cinematic' | 'teacher';

const PREFERENCES_EVENT = 'nerdlyy:preferences-change';

const IDE_THEMES = [
  'nerdlyy', 'catppuccin', 'gruvbox', 'rose-pine', 'ayu', 'kanagawa',
  'everforest', 'monokai', 'dracula', 'nord', 'one-dark', 'tokyo',
  'github-dark', 'solarized', 'high-contrast', 'github', 'solarized-light',
] as const;

const TIMEOUT_OPTIONS = [5000, 8000, 12000, 15000, 30000, 60000];
const ROOM_VIEWS: RoomPovId[] = ['front', 'close', 'wide', 'left', 'right', 'cinematic', 'teacher'];

function readValue(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function subscribeUserPreferences(onChange: () => void): () => void {
  window.addEventListener(PREFERENCES_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(PREFERENCES_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function notifyUserPreferencesChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(PREFERENCES_EVENT));
}

export function saveUserPreference(key: string, value: string | boolean | number): boolean {
  let saved = true;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    saved = false;
  }
  notifyUserPreferencesChanged();
  return saved;
}

export function removeUserPreferences(keys: string[]): boolean {
  let saved = true;
  try {
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    saved = false;
  }
  notifyUserPreferencesChanged();
  return saved;
}

export function getTextScalePreference(): TextScale {
  const value = readValue('nerdlyy-text-scale');
  return value === 'large' || value === 'largest' ? value : 'normal';
}

export function getReducedMotionPreference(): boolean {
  return readValue('nerdlyy-reduced-motion') === 'on';
}

export function getIdeThemePreference(): (typeof IDE_THEMES)[number] {
  const value = readValue('nerdlyy-ide-theme');
  return IDE_THEMES.find((theme) => theme === value) ?? 'nerdlyy';
}

export function getIdeFontSizePreference(): number {
  const value = Number(readValue('nerdlyy-studio-font-size-v1'));
  return [12, 14, 16, 18, 20, 22].includes(value) ? value : 14;
}

export function getIdeWordWrapPreference(): boolean {
  return readValue('nerdlyy-studio-word-wrap-v1') !== 'false';
}

export function getIdeTimeoutPreference(): number {
  const value = Number(readValue('nerdlyy-studio-timeout-ms-v1'));
  return TIMEOUT_OPTIONS.includes(value) ? value : 12000;
}

export function getIdeExplorerPreference(): boolean {
  return readValue('nerdlyy-ide-explorer-open') !== 'false';
}

export function getIdeTerminalPreference(): boolean {
  return readValue('nerdlyy-ide-terminal-open') !== 'false';
}

export function getRoomDefaultPovPreference(): RoomPovId {
  const value = readValue('nerdlyy-room-default-pov');
  return ROOM_VIEWS.find((view) => view === value) ?? 'front';
}
