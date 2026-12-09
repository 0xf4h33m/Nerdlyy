'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { LearnerAvatar } from '../../../components/ui/LearnerAvatar';
import { Card } from '@astryxdesign/core/Card';
import {
  Accessibility,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Brain,
  Camera,
  Code2,
  Monitor,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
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
type RoomPov = 'front' | 'close' | 'wide' | 'left' | 'right';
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

type AiMemoryItem = {
  observation_id: string;
  kind: string;
  value: unknown;
  category: string;
  scope_type: string;
  scope_id: string | null;
  status: string;
  updated_at: string;
};

function memoryScopeLabel(item: AiMemoryItem): string {
  if (item.value && typeof item.value === 'object' && !Array.isArray(item.value)) {
    const label = (item.value as Record<string, unknown>).scopeLabel;
    if (typeof label === 'string' && label.trim()) return label.trim();
  }
  return item.scope_type.replaceAll('_', ' ');
}

type SettingsPageProps = {
  email: string;
  memberSince: string;
  displayName: string;
  avatarUrl: string | null;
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
  // 'cinematic' and 'teacher' entries removed: no such POV presets exist in the
  // room (POV_PRESETS), so picking them silently degraded to 'front'.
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
  avatarUrl,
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
  const [aiMemoryPreferences, setAiMemoryPreferences] = useState<Record<string, unknown>>({ memoryEnabled: true, inferredMemoryEnabled: true });
  const [aiMemories, setAiMemories] = useState<AiMemoryItem[]>([]);
  const [aiMemoryDrafts, setAiMemoryDrafts] = useState<Record<string, string>>({});
  const [aiMemoryLoading, setAiMemoryLoading] = useState(true);
  const [aiMemoryBusy, setAiMemoryBusy] = useState(false);
  const [aiMemoryMessage, setAiMemoryMessage] = useState('');

  useEffect(() => {
    let active = true;
    void fetch('/api/ai-memory', { cache: 'no-store' }).then(async (response) => {
      const data: unknown = await response.json();
      if (!response.ok || !data || typeof data !== 'object') throw new Error('Could not load AI memory.');
      const payload = data as { preferences?: Record<string, unknown>; memories?: AiMemoryItem[] };
      if (!active) return;
      setAiMemoryPreferences({ memoryEnabled: true, inferredMemoryEnabled: true, ...(payload.preferences ?? {}) });
      const memories = Array.isArray(payload.memories) ? payload.memories : [];
      setAiMemories(memories);
      setAiMemoryDrafts(Object.fromEntries(memories.map((item) => {
        const value = item.value && typeof item.value === 'object' && 'summary' in item.value
          ? String((item.value as { summary?: unknown }).summary ?? '')
          : typeof item.value === 'string' ? item.value : JSON.stringify(item.value, null, 2);
        return [item.observation_id, value];
      })));
    }).catch((error: unknown) => {
      if (active) setAiMemoryMessage(error instanceof Error ? error.message : 'Could not load AI memory.');
    }).finally(() => { if (active) setAiMemoryLoading(false); });
    return () => { active = false; };
  }, []);

  const updatePreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    const saved = saveUserPreference(STORAGE_KEYS[key], value);
    if (key === 'textScale' || key === 'reducedMotion') {
      const next = { ...preferences, [key]: value } as Preferences;
      applyGlobalPreferences(next);
    }
    setSaveMessage(saved ? 'Saved on this device' : 'Storage is unavailable. This change may last only for this visit.');
  };

  const saveAiMemoryPreferences = async () => {
    setAiMemoryBusy(true);
    setAiMemoryMessage('Saving your AI preferences…');
    try {
      const response = await fetch('/api/ai-memory', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: aiMemoryPreferences }),
      });
      const data = await response.json() as { error?: string; preferences?: Record<string, unknown> };
      if (!response.ok) throw new Error(data.error || 'Could not save preferences.');
      setAiMemoryPreferences({ memoryEnabled: true, inferredMemoryEnabled: true, ...(data.preferences ?? {}) });
      setAiMemoryMessage('AI preferences saved to your Nerdlyy account.');
    } catch (error) {
      setAiMemoryMessage(error instanceof Error ? error.message : 'Could not save preferences.');
    } finally { setAiMemoryBusy(false); }
  };

  const saveAiMemoryItem = async (item: AiMemoryItem) => {
    const draft = aiMemoryDrafts[item.observation_id] ?? '';
    let value: unknown = draft;
    if (item.value && typeof item.value === 'object' && 'summary' in item.value) value = { ...(item.value as Record<string, unknown>), summary: draft };
    else if (typeof item.value !== 'string') {
      try { value = JSON.parse(draft) as unknown; } catch { setAiMemoryMessage('This memory needs valid JSON to save.'); return; }
    }
    setAiMemoryBusy(true);
    try {
      const response = await fetch('/api/ai-memory', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ observationId: item.observation_id, value }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not update memory.');
      setAiMemories((items) => items.map((current) => current.observation_id === item.observation_id ? { ...current, value } : current));
      setAiMemoryMessage('Memory updated.');
    } catch (error) { setAiMemoryMessage(error instanceof Error ? error.message : 'Could not update memory.'); }
    finally { setAiMemoryBusy(false); }
  };

  const deleteAiMemory = async (observationId: string) => {
    setAiMemoryBusy(true);
    try {
      const response = await fetch('/api/ai-memory', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ observationId }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not delete memory.');
      setAiMemories((items) => items.filter((item) => item.observation_id !== observationId));
      setAiMemoryMessage('Memory deleted.');
    } catch (error) { setAiMemoryMessage(error instanceof Error ? error.message : 'Could not delete memory.'); }
    finally { setAiMemoryBusy(false); }
  };

  const clearConversationMemories = async () => {
    setAiMemoryBusy(true);
    try {
      const response = await fetch('/api/ai-memory', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clearConversationMemories: true }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || 'Could not clear conversation memories.');
      setAiMemories((items) => items.filter((item) => item.category !== 'conversation'));
      setAiMemoryMessage('Conversation summaries cleared. Your preferences, project memories and learning evidence remain.');
    } catch (error) { setAiMemoryMessage(error instanceof Error ? error.message : 'Could not clear conversation memories.'); }
    finally { setAiMemoryBusy(false); }
  };

  const resetPreferences = () => {
    let currentTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    try {
      const savedTheme = window.localStorage.getItem('nerdlyy-theme');
      if (savedTheme === 'dark' || savedTheme === 'light') currentTheme = savedTheme;
    } catch { /* Preserve the theme currently applied to the document. */ }
    removeUserPreferences(Object.values(STORAGE_KEYS));
    applyGlobalPreferences(DEFAULT_PREFERENCES);
    // Colour scheme is an appearance choice; resetting other preferences must not change it.
    document.documentElement.dataset.theme = currentTheme;
    document.documentElement.style.colorScheme = currentTheme;
    try {
      window.localStorage.setItem('nerdlyy-theme', currentTheme);
    } catch {
      // Reset still applies for the current tab.
    }
    window.dispatchEvent(new Event('nerdlyy:theme-change'));
    notifyUserPreferencesChanged();
    setSfxEnabled(true);
    setSaveMessage('Settings restored to their defaults. Your files and learning history were not changed.');
  };

  return (
    <section className={styles.page}>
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
            <a href="#ai-memory"><Brain size={16} /> My AI Memory</a>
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

            <section id="ai-memory" className={styles.section}>
              <div className={styles.sectionHeading}>
                <span className={styles.sectionIcon}><Brain size={18} /></span>
                <div><h2>My AI Memory</h2><p>Control what Teacher and Nerdlyy Brain remember between conversations.</p></div>
              </div>
              <div className={styles.rows}>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Persistent memory</strong><span>Use saved preferences, learning context and relevant project summaries in new chats.</span></div>
                  <Switch checked={aiMemoryPreferences.memoryEnabled !== false} onChange={(value) => setAiMemoryPreferences((current) => ({ ...current, memoryEnabled: value }))} label="Enable persistent AI memory" />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Inferred conversation memory</strong><span>Allow the Brain to maintain concise summaries and inferred context. Explicit preferences remain separate.</span></div>
                  <Switch checked={aiMemoryPreferences.inferredMemoryEnabled !== false} onChange={(value) => setAiMemoryPreferences((current) => ({ ...current, inferredMemoryEnabled: value }))} label="Allow inferred AI memory" />
                </div>
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Preferred AI language</strong><span>Used across supported AI experiences unless you ask for another language.</span></div>
                  <label className={styles.controlLabel}><span className={styles.visuallyHidden}>Preferred AI language</span>
                    <select value={String(aiMemoryPreferences.language ?? preferredLanguage ?? 'English')} onChange={(event) => setAiMemoryPreferences((current) => ({ ...current, language: event.target.value }))}>
                      {['English', 'Urdu', 'Arabic', 'Hindi', 'Spanish', 'French', 'German', 'Chinese', 'Japanese'].map((language) => <option key={language} value={language}>{language}</option>)}
                    </select>
                  </label>
                </div>
                {([['tone', 'Communication tone', ['casual', 'balanced', 'formal']], ['responseLength', 'Response length', ['short', 'balanced', 'detailed']], ['explanationDepth', 'Explanation depth', ['simple', 'balanced', 'advanced']], ['technicalTerminology', 'Technical terminology', ['avoid', 'balanced', 'technical']], ['examples', 'Examples and analogies', ['frequent', 'when-useful', 'minimal']], ['formatting', 'Preferred formatting', ['structured', 'prose', 'bullets']]] as const).map(([key, label, values]) => (
                  <div className={styles.settingRow} key={key}>
                    <div className={styles.settingCopy}><strong>{label}</strong><span>Saved as an explicit preference for future AI conversations.</span></div>
                    <label className={styles.controlLabel}><span className={styles.visuallyHidden}>{label}</span>
                      <select value={String(aiMemoryPreferences[key] ?? 'balanced')} onChange={(event) => setAiMemoryPreferences((current) => ({ ...current, [key]: event.target.value }))}>
                        {values.map((value) => <option key={value} value={value}>{value.replaceAll('-', ' ')}</option>)}
                      </select>
                    </label>
                  </div>
                ))}
                <div className={styles.settingRow}>
                  <div className={styles.settingCopy}><strong>Step-by-step explanations</strong><span>Prefer guided steps when learning or solving a problem.</span></div>
                  <Switch checked={aiMemoryPreferences.stepByStep === true} onChange={(value) => setAiMemoryPreferences((current) => ({ ...current, stepByStep: value }))} label="Prefer step-by-step explanations" />
                </div>
                <div className={styles.memoryActions}>
                  <button type="button" className={styles.secondaryAction} disabled={aiMemoryBusy} onClick={() => void saveAiMemoryPreferences()}>Save AI preferences</button>
                  <span className={styles.note}>Latest instructions in a chat can override these preferences for that turn only.</span>
                </div>
              </div>
              <div className={styles.memoryListHeading}><strong>Saved memories</strong><span>{aiMemoryLoading ? 'Loading…' : `${aiMemories.length} items`}</span></div>
              {aiMemoryLoading ? <p className={styles.note}>Loading your private AI memory…</p> : aiMemories.length === 0 ? <p className={styles.note}>No saved conversation or project memories yet. As you use Nerdlyy, useful summaries may appear here when inferred memory is enabled.</p> : (
                <div className={styles.memoryList}>
                  {aiMemories.map((item) => (
                    <article className={styles.memoryItem} key={item.observation_id}>
                      <div className={styles.memoryItemMeta}><strong>{item.category.replaceAll('_', ' ')}</strong><span>{memoryScopeLabel(item)} · {item.status}</span></div>
                      <textarea aria-label="Edit saved memory" value={aiMemoryDrafts[item.observation_id] ?? ''} onChange={(event) => setAiMemoryDrafts((current) => ({ ...current, [item.observation_id]: event.target.value }))} rows={3} />
                      <div className={styles.memoryItemActions}>
                        <button type="button" className={styles.secondaryAction} disabled={aiMemoryBusy} aria-label={`Save ${item.category.replaceAll('_', ' ')} memory`} onClick={() => void saveAiMemoryItem(item)}>Save edit</button>
                        <button type="button" className={styles.memoryDelete} disabled={aiMemoryBusy} aria-label={`Delete ${item.category.replaceAll('_', ' ')} memory`} onClick={() => void deleteAiMemory(item.observation_id)}>Delete</button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
              <div className={styles.memoryActions}>
                <button type="button" className={styles.memoryDelete} disabled={aiMemoryBusy || !aiMemories.some((item) => item.category === 'conversation')} onClick={() => void clearConversationMemories()}>Clear conversation memories</button>
                <span className={styles.note}>Project memories and learning evidence are kept when conversation summaries are cleared.</span>
              </div>
              {aiMemoryMessage ? <p className={styles.memoryStatus} role="status">{aiMemoryMessage}</p> : null}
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
              <Card className={styles.accountCard} variant="transparent" padding={0} role="group" aria-label="Account details">
                <div className={styles.accountIdentity}>
                  <LearnerAvatar className={styles.accountAvatar} name={email || 'Nerdlyy learner'} src={avatarUrl} size={40} shape="rounded" />
                  <div><strong>{email}</strong><span>Signed in to Nerdlyy{memberSince ? ' · Member since ' + memberSince : ''}</span></div>
                </div>
                <div className={styles.accountActions}>
                  <Link href="/profile" className={styles.secondaryAction}>Manage profile <ArrowUpRight size={15} /></Link>
                  <Link href="/forgot-password" className={styles.secondaryAction}>Reset password <ArrowUpRight size={15} /></Link>
                </div>
              </Card>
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
    </section>
  );
}
