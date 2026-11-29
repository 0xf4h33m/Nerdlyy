'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Accessibility,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Camera,
  Code2,
  Monitor,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import { ThemeToggle } from '../../../components/layout/ThemeToggle';
import { SoundToggle } from '../../../components/layout/SoundToggle';
import { setSfxEnabled } from '../../../lib/audio/sfx';
import {
  getIdeExplorerPreference,
  getIdeFontSizePreference,
  getIdeTerminalPreference,
  getIdeThemePreference,
  getIdeTimeoutPreference,
  getIdeWordWrapPreference,
  getReducedMotionPreference,
  getRoomDefaultPovPreference,
  getTextScalePreference,
  notifyUserPreferencesChanged,
  removeUserPreferences,
  saveUserPreference,
  subscribeUserPreferences,
} from '../../../lib/userPreferences';
import { IDE_STORAGE_KEYS } from '../../ide/ideData';
import styles from './SettingsPage.module.css';

type TextScale = 'normal' | 'large' | 'largest';
type RoomPov = 'front' | 'close' | 'wide' | 'left' | 'right' | 'cinematic' | 'teacher';
type IdeTheme =
  | 'nerdlyy' | 'catppuccin' | 'gruvbox' | 'rose-pine' | 'ayu' | 'kanagawa'
  | 'everforest' | 'monokai' | 'dracula' | 'nord' | 'one-dark' | 'tokyo'
  | 'github-dark' | 'solarized' | 'high-contrast' | 'github' | 'solarized-light';

type Preferences = {
  textScale: TextScale;
  reducedMotion: boolean;
  ideTheme: IdeTheme;
  ideFontSize: number;
  ideWordWrap: boolean;
  ideTimeoutMs: number;
  ideExplorerOpen: boolean;
  ideTerminalOpen: boolean;
  roomDefaultPov: RoomPov;
};

type SettingsPageProps = {
  email: string;
  memberSince: string;
  displayName: string;
  gradeLevel: string;
  preferredLanguage: string;
};

const STORAGE_KEYS: Record<keyof Preferences, string> = {
  textScale: 'nerdlyy-text-scale',
  reducedMotion: 'nerdlyy-reduced-motion',
  ideTheme: 'nerdlyy-ide-theme',
  ideFontSize: IDE_STORAGE_KEYS.fontSize,
  ideWordWrap: IDE_STORAGE_KEYS.wordWrap,
  ideTimeoutMs: IDE_STORAGE_KEYS.timeoutMs,
  ideExplorerOpen: 'nerdlyy-ide-explorer-open',
  ideTerminalOpen: 'nerdlyy-ide-terminal-open',
  roomDefaultPov: 'nerdlyy-room-default-pov',
};

const DEFAULT_PREFERENCES: Preferences = {
  textScale: 'normal',
  reducedMotion: false,
  ideTheme: 'nerdlyy',
  ideFontSize: 14,
  ideWordWrap: true,
  ideTimeoutMs: 12000,
  ideExplorerOpen: true,
  ideTerminalOpen: true,
  roomDefaultPov: 'front',
};

const IDE_THEMES: { value: IdeTheme; label: string }[] = [
  { value: 'nerdlyy', label: 'Nerdlyy Dark' },
  { value: 'catppuccin', label: 'Catppuccin Mocha' },
  { value: 'gruvbox', label: 'Gruvbox Dark' },
  { value: 'rose-pine', label: 'Rosé Pine' },
  { value: 'ayu', label: 'Ayu Dark' },
  { value: 'kanagawa', label: 'Kanagawa' },
  { value: 'everforest', label: 'Everforest' },
  { value: 'monokai', label: 'Monokai' },
  { value: 'dracula', label: 'Dracula' },
  { value: 'nord', label: 'Nord' },
  { value: 'one-dark', label: 'One Dark Pro' },
  { value: 'tokyo', label: 'Tokyo Night' },
  { value: 'github-dark', label: 'GitHub Dark' },
  { value: 'solarized', label: 'Solarized Dark' },
  { value: 'high-contrast', label: 'High Contrast' },
  { value: 'github', label: 'GitHub Light' },
  { value: 'solarized-light', label: 'Solarized Light' },
];

const TIMEOUT_OPTIONS = [
  { value: 5000, label: '5 seconds' },
  { value: 8000, label: '8 seconds' },
  { value: 12000, label: '12 seconds (recommended)' },
  { value: 15000, label: '15 seconds' },
  { value: 30000, label: '30 seconds' },
  { value: 60000, label: '60 seconds' },
];

const ROOM_VIEWS: { value: RoomPov; label: string; description: string }[] = [
  { value: 'front', label: 'Front', description: 'Teacher and board together' },
  { value: 'wide', label: 'Wide', description: 'The full teaching studio' },
  { value: 'close', label: 'Close', description: 'A closer teacher view' },
  { value: 'cinematic', label: 'Cinema', description: 'A tighter cinematic frame' },
  { value: 'teacher', label: 'Teacher portrait', description: 'A portrait view of Teacher' },
  { value: 'left', label: 'Left angle', description: 'View the room from the left' },
  { value: 'right', label: 'Right angle', description: 'View the room from the right' },
];

function applyGlobalPreferences(preferences: Preferences) {
  const root = document.documentElement;
  if (preferences.textScale === 'normal') delete root.dataset.textScale;
  else root.dataset.textScale = preferences.textScale;
  if (preferences.reducedMotion) root.dataset.motion = 'reduced';
  else delete root.dataset.motion;
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={styles.switch}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.switchThumb} />
    </button>
  );
}

export function SettingsPage({
  email,
  memberSince,
  displayName,
  gradeLevel,
  preferredLanguage,
}: SettingsPageProps) {
  const textScale = useSyncExternalStore(subscribeUserPreferences, getTextScalePreference, () => DEFAULT_PREFERENCES.textScale);
  const reducedMotion = useSyncExternalStore(subscribeUserPreferences, getReducedMotionPreference, () => DEFAULT_PREFERENCES.reducedMotion);
  const ideTheme = useSyncExternalStore(subscribeUserPreferences, getIdeThemePreference, () => DEFAULT_PREFERENCES.ideTheme);
  const ideFontSize = useSyncExternalStore(subscribeUserPreferences, getIdeFontSizePreference, () => DEFAULT_PREFERENCES.ideFontSize);
  const ideWordWrap = useSyncExternalStore(subscribeUserPreferences, getIdeWordWrapPreference, () => DEFAULT_PREFERENCES.ideWordWrap);
  const ideTimeoutMs = useSyncExternalStore(subscribeUserPreferences, getIdeTimeoutPreference, () => DEFAULT_PREFERENCES.ideTimeoutMs);
  const ideExplorerOpen = useSyncExternalStore(subscribeUserPreferences, getIdeExplorerPreference, () => DEFAULT_PREFERENCES.ideExplorerOpen);
  const ideTerminalOpen = useSyncExternalStore(subscribeUserPreferences, getIdeTerminalPreference, () => DEFAULT_PREFERENCES.ideTerminalOpen);
  const roomDefaultPov = useSyncExternalStore(subscribeUserPreferences, getRoomDefaultPovPreference, () => DEFAULT_PREFERENCES.roomDefaultPov);
  const preferences: Preferences = {
    textScale, reducedMotion, ideTheme, ideFontSize, ideWordWrap,
    ideTimeoutMs, ideExplorerOpen, ideTerminalOpen, roomDefaultPov,
  };
  const [saveMessage, setSaveMessage] = useState('');

  const updatePreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    const saved = saveUserPreference(STORAGE_KEYS[key], value);
    if (key === 'textScale' || key === 'reducedMotion') {
      const next = { ...preferences, [key]: value } as Preferences;
      applyGlobalPreferences(next);
    }
    setSaveMessage(saved ? 'Saved on this device' : 'Storage is unavailable. This change may last only for this visit.');
  };

  const resetPreferences = () => {
    removeUserPreferences(Object.values(STORAGE_KEYS));
    applyGlobalPreferences(DEFAULT_PREFERENCES);
    document.documentElement.dataset.theme = 'light';
    document.documentElement.style.colorScheme = 'light';
    try {
      window.localStorage.setItem('nerdlyy-theme', 'light');
    } catch {
      // Reset still applies for the current tab.
    }
    window.dispatchEvent(new Event('nerdlyy:theme-change'));
    notifyUserPreferencesChanged();
    setSfxEnabled(true);
    setSaveMessage('Settings restored to their defaults. Your files and learning history were not changed.');
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          <Link href="/dashboard" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to dashboard
          </Link>
          <div className={styles.headingRow}>
            <div>
              <p className={styles.kicker}>YOUR NERDLLYY</p>
              <h1>Settings</h1>
              <p className={styles.lede}>Shape your learning space, tools, and classroom experience.</p>
            </div>
            <div className={styles.headerMark} aria-hidden="true"><SlidersHorizontal size={25} /></div>
          </div>
          <div className={styles.saveLine} role="status" aria-live="polite">
            <span className={styles.saveDot} />
            {saveMessage || 'Preferences are stored in this browser'}
          </div>
        </header>

        <div className={styles.layout}>
          <nav className={styles.sectionNav} aria-label="Settings sections">
            <a href="#appearance"><Monitor size={16} /> Appearance</a>
            <a href="#accessibility"><Accessibility size={16} /> Accessibility</a>
            <a href="#learning"><BookOpen size={16} /> Learning</a>
            <a href="#python-ide"><Code2 size={16} /> Python IDE</a>
            <a href="#classroom"><Camera size={16} /> Classroom</a>
            <a href="#account"><ShieldCheck size={16} /> Account & security</a>
          </nav>

          <div className={styles.content}>
            <section id="appearance" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><Monitor size={18} /></span>
                <div><h2>Appearance</h2><p>Make Nerdlyy comfortable to use throughout the day.</p></div>
              </div>
              <div className={styles.rows}>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Site theme</strong><span>Choose a light or dark interface. This applies across Nerdlyy.</span></div>
                  <ThemeToggle />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Interface text size</strong><span>Scale the overall interface without changing your browser zoom.</span></div>
                  <label className={styles.controlLabel}>
                    <span className={styles.visuallyHidden}>Interface text size</span>
                    <select value={preferences.textScale} onChange={(event) => updatePreference('textScale', event.target.value as TextScale)}>
                      <option value="normal">Default</option>
                      <option value="large">Large</option>
                      <option value="largest">Extra large</option>
                    </select>
                  </label>
                </div>
              </div>
            </section>

            <section id="accessibility" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><Accessibility size={18} /></span>
                <div><h2>Accessibility & sound</h2><p>Control animation and interface feedback.</p></div>
              </div>
              <div className={styles.rows}>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Sound effects</strong><span>Button clicks, confirmations, and other Nerdlyy interface sounds.</span></div>
                  <SoundToggle />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Reduce motion</strong><span>Limit interface transitions and animations. Your operating-system accessibility setting is also respected.</span></div>
                  <Switch checked={preferences.reducedMotion} onChange={(value) => updatePreference('reducedMotion', value)} label="Reduce interface motion" />
                </div>
              </div>
            </section>

            <section id="learning" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><BookOpen size={18} /></span>
                <div><h2>Learning profile</h2><p>These details help personalize lessons and explanations.</p></div>
              </div>
              <div className={styles.profileSummary}>
                <div className={styles.profileLine}><span>Display name</span><strong>{displayName || 'Not set'}</strong></div>
                <div className={styles.profileLine}><span>Learning level</span><strong>{gradeLevel || 'Not set'}</strong></div>
                <div className={styles.profileLine}><span>Preferred lesson language</span><strong>{preferredLanguage || 'Follow browser language'}</strong></div>
                <Link href="/profile" className={styles.inlineLink}>Edit learning profile <ArrowUpRight size={15} /></Link>
              </div>
            </section>

            <section id="python-ide" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><Code2 size={18} /></span>
                <div><h2>Python IDE</h2><p>Set the defaults used when you open the standalone Python workspace.</p></div>
              </div>
              <div className={styles.rows}>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Editor colour theme</strong><span>Choose from the themes available in the Python IDE.</span></div>
                  <label className={styles.controlLabel}>
                    <span className={styles.visuallyHidden}>Editor colour theme</span>
                    <select value={preferences.ideTheme} onChange={(event) => updatePreference('ideTheme', event.target.value as IdeTheme)}>
                      {IDE_THEMES.map((theme) => <option key={theme.value} value={theme.value}>{theme.label}</option>)}
                    </select>
                  </label>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Editor font size</strong><span>Default text size for code in the IDE.</span></div>
                  <label className={styles.controlLabel}>
                    <span className={styles.visuallyHidden}>Editor font size</span>
                    <select value={preferences.ideFontSize} onChange={(event) => updatePreference('ideFontSize', Number(event.target.value))}>
                      {[12, 14, 16, 18, 20, 22].map((size) => <option key={size} value={size}>{size}px</option>)}
                    </select>
                  </label>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Word wrap</strong><span>Wrap long lines instead of scrolling horizontally.</span></div>
                  <Switch checked={preferences.ideWordWrap} onChange={(value) => updatePreference('ideWordWrap', value)} label="Enable Python IDE word wrap" />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Execution timeout</strong><span>How long a Python run may continue before the IDE stops it.</span></div>
                  <label className={styles.controlLabel}>
                    <span className={styles.visuallyHidden}>Python execution timeout</span>
                    <select value={preferences.ideTimeoutMs} onChange={(event) => updatePreference('ideTimeoutMs', Number(event.target.value))}>
                      {TIMEOUT_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                    </select>
                  </label>
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Open file explorer by default</strong><span>Start the IDE with the project/file panel visible.</span></div>
                  <Switch checked={preferences.ideExplorerOpen} onChange={(value) => updatePreference('ideExplorerOpen', value)} label="Open Python IDE file explorer by default" />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Open terminal by default</strong><span>Show the Python output and input panel when the IDE opens.</span></div>
                  <Switch checked={preferences.ideTerminalOpen} onChange={(value) => updatePreference('ideTerminalOpen', value)} label="Open Python IDE terminal by default" />
                </div>
                <p className={styles.note}>These settings change the standalone Python IDE defaults. An embedded challenge editor may use its own layout.</p>
              </div>
            </section>

            <section id="classroom" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><Camera size={18} /></span>
                <div><h2>Teaching classroom</h2><p>Choose the camera view used when you enter the immersive teaching room.</p></div>
              </div>
              <div className={styles.settingRow}>
                <div className={styles.settingCopy}><strong>Default camera view</strong><span>{ROOM_VIEWS.find((view) => view.value === preferences.roomDefaultPov)?.description}</span></div>
                <label className={styles.controlLabel}>
                  <span className={styles.visuallyHidden}>Default classroom camera view</span>
                  <select value={preferences.roomDefaultPov} onChange={(event) => updatePreference('roomDefaultPov', event.target.value as RoomPov)}>
                    {ROOM_VIEWS.map((view) => <option key={view.value} value={view.value}>{view.label}</option>)}
                  </select>
                </label>
              </div>
              <p className={styles.note}>You can still change the camera angle and zoom at any time inside the classroom.</p>
            </section>

            <section id="account" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><ShieldCheck size={18} /></span>
                <div><h2>Account & security</h2><p>Review your account details and account-access options.</p></div>
              </div>
              <div className={styles.accountCard}>
                <div className={styles.accountIdentity}>
                  <span className={styles.accountAvatar}><UserRound size={20} /></span>
                  <div><strong>{email}</strong><span>Signed in to Nerdlyy{memberSince ? ' · Member since ' + memberSince : ''}</span></div>
                </div>
                <div className={styles.accountActions}>
                  <Link href="/profile" className={styles.secondaryAction}>Manage profile <ArrowUpRight size={15} /></Link>
                  <Link href="/forgot-password" className={styles.secondaryAction}>Reset password <ArrowUpRight size={15} /></Link>
                </div>
              </div>
              <div className={styles.privacyNote}>
                <ShieldCheck size={17} aria-hidden="true" />
                <p><strong>About local preferences</strong><span>Appearance, sound, editor defaults, and classroom view preferences are saved in this browser on this device. They are not synced to another device. Your learning profile is saved to your Nerdlyy account.</span></p>
              </div>
            </section>

            <section className={styles.resetSection}>
              <div><strong>Restore default settings</strong><p>Reset appearance, accessibility, IDE defaults, and classroom view. Your code files, profile, and learning history will not be deleted.</p></div>
              <button type="button" className={styles.resetButton} onClick={resetPreferences}><RotateCcw size={15} /> Reset preferences</button>
            </section>

            <footer className={styles.footer}>
              <Link href="/dashboard">Dashboard</Link>
              <span>•</span>
              <Link href="/profile">Profile</Link>
              <span>•</span>
              <span>Nerdlyy Settings</span>
            </footer>
          </div>
        </div>
      </div>
    </main>
  );
}
