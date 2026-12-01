'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type CSSProperties,
} from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Copy,
  Download,
  Ellipsis,
  Expand,
  FilePlus,
  Package,
  Play,
  Search,
  Send,
  SlidersHorizontal,
  Shrink,
  RotateCcw,
  PanelBottom,
  PanelLeft,
  Square,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import type { EditorApi } from '../../engines/types';
import {
  cancelPythonStdin,
  ensurePythonReady,
  getPythonEngine,
  installPythonPackage,
  listPythonPackages,
  runPython,
  sendPythonStdin,
  stopPython,
  subscribePythonEngine,
  type PythonEngineState,
} from '../pythonEngine';
import {
  DEFAULT_MAIN_FILE,
  IDE_EXAMPLES,
  IDE_STORAGE_KEYS,
  type IDEFile,
  type IDEWorkspace,
} from '../ideData';
import { studioFeatureAssets as ideFeatureAssets } from '../../../assets/generated/feature-assets/studioAssets.generated';
import { CodeEditor } from './CodeEditor';
import styles from './NerdlyyIDE.module.css';

type TerminalTab = 'terminal' | 'input' | 'debug' | 'variables';
type OutputTone = 'stdout' | 'stderr' | 'meta' | 'ok' | 'error' | 'warn' | 'stdin';

interface DebugEvent {
  line: number;
  locals: Record<string, string>;
}

interface RunOptions {
  debug?: boolean;
  persistent?: boolean;
  fileName?: string;
  stdin?: string;
}

export interface IDEExternalRunResult {
  success: boolean;
  output: string;
  statusText?: string;
}

export interface IDEExternalRunOptions {
  timeoutMs: number;
}

export interface NerdlyyIDEProps {
  initialCode?: string;
  initialStdin?: string;
  initialWorkspace?: IDEWorkspace;
  sourceKey?: string;
  workspaceLabel?: string;
  runLabel?: string;
  submitLabel?: string;
  onCodeChange?: (code: string) => void;
  onWorkspaceChange?: (workspace: IDEWorkspace) => void;
  onRunCode?: (code: string, options: IDEExternalRunOptions) => Promise<IDEExternalRunResult>;
  onSubmitCode?: (code: string, options: IDEExternalRunOptions) => Promise<IDEExternalRunResult>;
  onResetCode?: () => void;
  singleFileMode?: boolean;
  arenaMode?: boolean;
}

const OUTPUT_CLASS: Record<OutputTone, string> = {
  stdout: '',
  stderr: styles.outStderr,
  meta: styles.outMeta,
  ok: styles.outOk,
  error: styles.outError,
  warn: styles.outWarn,
  stdin: styles.outStdin,
};

const TIMEOUT_OPTIONS = [5000, 8000, 12000, 15000, 30000, 60000];
const PACKAGE_SUGGESTIONS = ['numpy', 'pandas', 'matplotlib', 'requests', 'sympy', 'scipy', 'rich'];

function loadInitialFiles(): IDEFile[] {
  if (typeof window === 'undefined') return [DEFAULT_MAIN_FILE];
  try {
    const raw = window.localStorage.getItem(IDE_STORAGE_KEYS.files);
    if (!raw) return [DEFAULT_MAIN_FILE];
    const parsed = JSON.parse(raw) as IDEFile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_MAIN_FILE];
  } catch {
    return [DEFAULT_MAIN_FILE];
  }
}

function normaliseState(state: PythonEngineState): string {
  if (state === 'booting') return 'Booting Python…';
  if (state === 'ready') return 'Python ready';
  if (state === 'running') return 'Running…';
  if (state === 'crashed') return 'Engine crashed';
  return 'Engine idle';
}

function escapeForLog(value: string): string {
  return value.replace(/\r\n/g, '\n');
}

interface OutlineSymbol {
  name: string;
  kind: 'function' | 'class';
  line: number;
}

interface PaletteItem {
  id: string;
  title: string;
  detail: string;
}

function collectOutline(source: string): OutlineSymbol[] {
  const symbols: OutlineSymbol[] = [];
  source.split('\n').forEach((line, index) => {
    const match = line.match(/^\s*(?:(?:async\s+)?def|class)\s+([A-Za-z_][A-Za-z0-9_]*)/);
    if (!match) return;
    symbols.push({
      name: match[1],
      kind: /class\s+/.test(line) ? 'class' : 'function',
      line: index + 1,
    });
  });
  return symbols;
}


type IDETheme = {
  id: string;
  label: string;
  surface: string;
  toolbar: string;
  panel: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  accentSoft: string;
  line: string;
  comment: string;
  stringColor: string;
  keyword: string;
  number: string;
  builtin: string;
  functionColor: string;
  decorator: string;
  colorScheme: 'dark' | 'light';
};

const IDE_THEMES: IDETheme[] = [
  { id: 'nerdlyy', label: 'Nerdlyy Dark', surface: '#1e1e1e', toolbar: '#252526', panel: '#202124', fg: '#d4d4d4', muted: '#9da0a6', border: '#3c3c3c', accent: '#8db5f4', accentSoft: 'rgba(141,181,244,.18)', line: '#252526', comment: '#6a9955', stringColor: '#ce9178', keyword: '#c586c0', number: '#b5cea8', builtin: '#4fc1ff', functionColor: '#dcdcaa', decorator: '#d7ba7d', colorScheme: 'dark' },
  { id: 'catppuccin', label: 'Catppuccin Mocha', surface: '#1e1e2e', toolbar: '#181825', panel: '#24243a', fg: '#cdd6f4', muted: '#a6adc8', border: '#45475a', accent: '#cba6f7', accentSoft: 'rgba(203,166,247,.18)', line: '#313244', comment: '#6c7086', stringColor: '#a6e3a1', keyword: '#cba6f7', number: '#fab387', builtin: '#89dceb', functionColor: '#89b4fa', decorator: '#f9e2af', colorScheme: 'dark' },
  { id: 'gruvbox', label: 'Gruvbox Dark', surface: '#282828', toolbar: '#1d2021', panel: '#32302f', fg: '#ebdbb2', muted: '#a89984', border: '#504945', accent: '#fabd2f', accentSoft: 'rgba(250,189,47,.18)', line: '#3c3836', comment: '#928374', stringColor: '#b8bb26', keyword: '#fb4934', number: '#d3869b', builtin: '#83a598', functionColor: '#fabd2f', decorator: '#fe8019', colorScheme: 'dark' },
  { id: 'rose-pine', label: 'Rosé Pine', surface: '#191724', toolbar: '#1f1d2e', panel: '#26233a', fg: '#e0def4', muted: '#908caa', border: '#403d52', accent: '#c4a7e7', accentSoft: 'rgba(196,167,231,.18)', line: '#26233a', comment: '#6e6a86', stringColor: '#f6c177', keyword: '#eb6f92', number: '#c4a7e7', builtin: '#9ccfd8', functionColor: '#31748f', decorator: '#f6c177', colorScheme: 'dark' },
  { id: 'ayu', label: 'Ayu Dark', surface: '#0b0e14', toolbar: '#0d1017', panel: '#11151c', fg: '#b3b1ad', muted: '#737b87', border: '#2a2f3a', accent: '#e6b450', accentSoft: 'rgba(230,180,80,.18)', line: '#1a1f29', comment: '#5c6773', stringColor: '#aad94c', keyword: '#ff8f40', number: '#d2a6ff', builtin: '#59c2ff', functionColor: '#ffcc66', decorator: '#e6b450', colorScheme: 'dark' },
  { id: 'kanagawa', label: 'Kanagawa', surface: '#1f1f28', toolbar: '#16161d', panel: '#2a2a37', fg: '#dcd7ba', muted: '#727169', border: '#363646', accent: '#7e9cd8', accentSoft: 'rgba(126,156,216,.18)', line: '#2a2a37', comment: '#727169', stringColor: '#98bb6c', keyword: '#957fb8', number: '#d27e99', builtin: '#7fb4ca', functionColor: '#7e9cd8', decorator: '#e6c384', colorScheme: 'dark' },
  { id: 'everforest', label: 'Everforest', surface: '#2d353b', toolbar: '#232a2e', panel: '#343f44', fg: '#d3c6aa', muted: '#859289', border: '#475258', accent: '#a7c080', accentSoft: 'rgba(167,192,128,.18)', line: '#343f44', comment: '#859289', stringColor: '#a7c080', keyword: '#e67e80', number: '#d699b6', builtin: '#7fbbb3', functionColor: '#a7c080', decorator: '#dbbc7f', colorScheme: 'dark' },
  { id: 'monokai', label: 'Monokai', surface: '#272822', toolbar: '#1e1f1c', panel: '#30312b', fg: '#f8f8f2', muted: '#a59f85', border: '#49483e', accent: '#a6e22e', accentSoft: 'rgba(166,226,46,.18)', line: '#1e1f1c', comment: '#75715e', stringColor: '#e6db74', keyword: '#f92672', number: '#ae81ff', builtin: '#66d9ef', functionColor: '#a6e22e', decorator: '#fd971f', colorScheme: 'dark' },
  { id: 'dracula', label: 'Dracula', surface: '#282a36', toolbar: '#21222c', panel: '#303342', fg: '#f8f8f2', muted: '#a0a7c5', border: '#44475a', accent: '#bd93f9', accentSoft: 'rgba(189,147,249,.18)', line: '#21222c', comment: '#6272a4', stringColor: '#f1fa8c', keyword: '#ff79c6', number: '#bd93f9', builtin: '#8be9fd', functionColor: '#50fa7b', decorator: '#ffb86c', colorScheme: 'dark' },
  { id: 'nord', label: 'Nord', surface: '#2e3440', toolbar: '#272d38', panel: '#343c49', fg: '#d8dee9', muted: '#8b98ac', border: '#434c5e', accent: '#88c0d0', accentSoft: 'rgba(136,192,208,.18)', line: '#272d38', comment: '#616e88', stringColor: '#a3be8c', keyword: '#b48ead', number: '#b48ead', builtin: '#88c0d0', functionColor: '#8fbcbb', decorator: '#d08770', colorScheme: 'dark' },
  { id: 'one-dark', label: 'One Dark Pro', surface: '#282c34', toolbar: '#21252b', panel: '#2c313a', fg: '#abb2bf', muted: '#7f8794', border: '#3e4451', accent: '#61afef', accentSoft: 'rgba(97,175,239,.18)', line: '#21252b', comment: '#5c6370', stringColor: '#98c379', keyword: '#c678dd', number: '#d19a66', builtin: '#56b6c2', functionColor: '#61afef', decorator: '#e5c07b', colorScheme: 'dark' },
  { id: 'tokyo', label: 'Tokyo Night', surface: '#1a1b26', toolbar: '#16161e', panel: '#20212e', fg: '#c0caf5', muted: '#8b93b7', border: '#292e42', accent: '#7aa2f7', accentSoft: 'rgba(122,162,247,.18)', line: '#16161e', comment: '#565f89', stringColor: '#9ece6a', keyword: '#bb9af7', number: '#ff9e64', builtin: '#7dcfff', functionColor: '#7aa2f7', decorator: '#e0af68', colorScheme: 'dark' },
  { id: 'github-dark', label: 'GitHub Dark', surface: '#0d1117', toolbar: '#161b22', panel: '#111820', fg: '#e6edf3', muted: '#8b949e', border: '#30363d', accent: '#2f81f7', accentSoft: 'rgba(47,129,247,.18)', line: '#161b22', comment: '#8b949e', stringColor: '#a5d6ff', keyword: '#ff7b72', number: '#79c0ff', builtin: '#ffa657', functionColor: '#d2a8ff', decorator: '#ffa657', colorScheme: 'dark' },
  { id: 'solarized', label: 'Solarized Dark', surface: '#002b36', toolbar: '#073642', panel: '#073642', fg: '#839496', muted: '#93a1a1', border: '#29434a', accent: '#268bd2', accentSoft: 'rgba(38,139,210,.18)', line: '#073642', comment: '#586e75', stringColor: '#2aa198', keyword: '#859900', number: '#d33682', builtin: '#268bd2', functionColor: '#b58900', decorator: '#cb4b16', colorScheme: 'dark' },
  { id: 'high-contrast', label: 'High Contrast', surface: '#000000', toolbar: '#0a0a0a', panel: '#111111', fg: '#ffffff', muted: '#e6e6e6', border: '#f0f0f0', accent: '#ffea00', accentSoft: 'rgba(255,234,0,.18)', line: '#1a1a1a', comment: '#b5cea8', stringColor: '#ce9178', keyword: '#ffea00', number: '#b5cea8', builtin: '#4fc1ff', functionColor: '#ffffff', decorator: '#ffae00', colorScheme: 'dark' },
  { id: 'github', label: 'GitHub Light', surface: '#ffffff', toolbar: '#f6f8fa', panel: '#ffffff', fg: '#24292f', muted: '#6e7781', border: '#d0d7de', accent: '#0969da', accentSoft: 'rgba(9,105,218,.13)', line: '#f6f8fa', comment: '#6e7781', stringColor: '#0a3069', keyword: '#cf222e', number: '#0550ae', builtin: '#953800', functionColor: '#8250df', decorator: '#953800', colorScheme: 'light' },
  { id: 'solarized-light', label: 'Solarized Light', surface: '#fdf6e3', toolbar: '#eee8d5', panel: '#fdf6e3', fg: '#657b83', muted: '#93a1a1', border: '#d6cfb4', accent: '#268bd2', accentSoft: 'rgba(38,139,210,.13)', line: '#eee8d5', comment: '#93a1a1', stringColor: '#2aa198', keyword: '#859900', number: '#d33682', builtin: '#268bd2', functionColor: '#b58900', decorator: '#cb4b16', colorScheme: 'light' },
];

export function NerdlyyIDE({
  initialCode,
  initialStdin,
  initialWorkspace,
  sourceKey,
  runLabel = 'Run',
  submitLabel = 'Submit',
  onCodeChange,
  onWorkspaceChange,
  onRunCode,
  onSubmitCode,
  onResetCode,
  singleFileMode = false,
  arenaMode = false,
}: NerdlyyIDEProps = {}) {
  const embeddedMode = sourceKey !== undefined;
  const showFileNavigation = !singleFileMode;
  const externalRunEnabled = Boolean(onRunCode);
  const [files, setFiles] = useState<IDEFile[]>(() => (
    embeddedMode
      ? initialWorkspace?.files.length
        ? initialWorkspace.files
        : [{ ...DEFAULT_MAIN_FILE, content: initialCode ?? '', stdin: initialStdin ?? DEFAULT_MAIN_FILE.stdin }]
      : loadInitialFiles()
  ));
  const [activeId, setActiveId] = useState<string>(() => {
    if (embeddedMode || typeof window === 'undefined') return initialWorkspace?.activeFileId ?? DEFAULT_MAIN_FILE.id;
    return window.localStorage.getItem(IDE_STORAGE_KEYS.activeFileId) || DEFAULT_MAIN_FILE.id;
  });
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    if (embeddedMode || typeof window === 'undefined') return initialWorkspace?.openTabIds.length
      ? initialWorkspace.openTabIds
      : [DEFAULT_MAIN_FILE.id];
    try {
      const raw = window.localStorage.getItem(IDE_STORAGE_KEYS.openTabIds);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return parsed.length > 0 ? parsed : [DEFAULT_MAIN_FILE.id];
    } catch {
      return [DEFAULT_MAIN_FILE.id];
    }
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    if (typeof window === 'undefined') return 14;
    const saved = Number(window.localStorage.getItem(IDE_STORAGE_KEYS.fontSize));
    return saved >= 12 && saved <= 22 ? saved : 14;
  });
  const [ideTheme, setIdeTheme] = useState(() => {
    if (typeof window === 'undefined') return 'nerdlyy';
    const saved = window.localStorage.getItem('nerdlyy-ide-theme') || 'nerdlyy';
    return IDE_THEMES.some((theme) => theme.id === saved) ? saved : 'nerdlyy';
  });
  const [wordWrap, setWordWrap] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(IDE_STORAGE_KEYS.wordWrap) !== 'false';
  });
  const [timeoutMs, setTimeoutMs] = useState<number>(() => {
    if (typeof window === 'undefined') return 12000;
    const saved = Number(window.localStorage.getItem(IDE_STORAGE_KEYS.timeoutMs));
    return TIMEOUT_OPTIONS.includes(saved) ? saved : 12000;
  });
  const [newFileName, setNewFileName] = useState('');
  const [running, setRunning] = useState(false);
  const [isChallengeRun, setIsChallengeRun] = useState(false);
  const [hasConsoleOutput, setHasConsoleOutput] = useState(false);
  const [engineState, setEngineState] = useState<PythonEngineState>('idle');
  const [engineVersion, setEngineVersion] = useState('');
  const [interactive, setInteractive] = useState(false);
  const [caret, setCaret] = useState({ line: 1, col: 1 });
  const [terminalTab, setTerminalTab] = useState<TerminalTab>('terminal');
  const [terminalMeta, setTerminalMeta] = useState('python3 — ready');
  const [command, setCommand] = useState('');
  const [debugEvents, setDebugEvents] = useState<DebugEvent[]>([]);
  const [inputPrompt, setInputPrompt] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [inputHistory, setInputHistory] = useState<string[]>([]);
  const [inputHistoryIndex, setInputHistoryIndex] = useState(-1);
  const [inputDraft, setInputDraft] = useState('');
  const [packagesOpen, setPackagesOpen] = useState(false);
  const [packageQuery, setPackageQuery] = useState('');
  const [packageLog, setPackageLog] = useState('');
  const [installing, setInstalling] = useState(false);
  const [installedSpecs, setInstalledSpecs] = useState<string[]>([]);
  const [explorerOpen, setExplorerOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem('nerdlyy-ide-explorer-open') !== 'false';
  });
  const [terminalOpen, setTerminalOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem('nerdlyy-ide-terminal-open') !== 'false';
  });
  const [terminalHeight, setTerminalHeight] = useState<number>(() => {
    if (typeof window === 'undefined') return 260;
    const saved = Number(window.localStorage.getItem('nerdlyy-ide-terminal-height'));
    return Number.isFinite(saved) && saved >= 140 && saved <= 500 ? saved : 260;
  });
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [splitOpen, setSplitOpen] = useState(false);
  const [splitFileId, setSplitFileId] = useState<string | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteMode, setPaletteMode] = useState<'files' | 'commands'>('commands');
  const [paletteQuery, setPaletteQuery] = useState('');
  const [paletteIndex, setPaletteIndex] = useState(0);

  const consoleRef = useRef<HTMLDivElement | null>(null);
  const lastOutputRef = useRef<{ cls: string; node: Text } | null>(null);
  const editorRef = useRef<EditorApi | null>(null);
  const paletteInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const runningRef = useRef(false);
  const runTokenRef = useRef(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const terminalCommandRef = useRef<HTMLInputElement | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const fallbackFullscreenRef = useRef(false);
  const [shellElement, setShellElement] = useState<HTMLDivElement | null>(null);
  const setShellNode = useCallback((node: HTMLDivElement | null) => {
    shellRef.current = node;
    setShellElement(node);
  }, []);
  const terminalDockRef = useRef<HTMLElement | null>(null);
  const terminalResizeActiveRef = useRef(false);
  const terminalResizeStartRef = useRef<{ pointerY: number; height: number } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem('nerdlyy-ide-theme', ideTheme);
    } catch {
      // The theme remains active for this session if storage is unavailable.
    }
  }, [ideTheme]);

  const activeFile = useMemo(
    () => files.find((file) => file.id === activeId) ?? files[0] ?? DEFAULT_MAIN_FILE,
    [files, activeId],
  );
  const splitFile = useMemo(
    () => files.find((file) => file.id === splitFileId && file.id !== activeFile.id)
      ?? files.find((file) => file.id !== activeFile.id)
      ?? activeFile,
    [files, splitFileId, activeFile],
  );
  const codeOutline = useMemo(() => collectOutline(activeFile.content), [activeFile.content]);

  useEffect(() => {
    if (!embeddedMode || !onWorkspaceChange) return;
    onWorkspaceChange({ files, activeFileId: activeFile.id, openTabIds });
  }, [embeddedMode, onWorkspaceChange, files, activeFile.id, openTabIds]);

  useEffect(() => {
    if (embeddedMode) return;
    // Coalesce rapid editor updates so serializing a large workspace does not
    // synchronously block the typing path on every keystroke.
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(IDE_STORAGE_KEYS.files, JSON.stringify(files));
        window.localStorage.setItem(IDE_STORAGE_KEYS.activeFileId, activeFile.id);
        window.localStorage.setItem(IDE_STORAGE_KEYS.openTabIds, JSON.stringify(openTabIds));
        window.localStorage.setItem(IDE_STORAGE_KEYS.fontSize, String(fontSize));
        window.localStorage.setItem(IDE_STORAGE_KEYS.wordWrap, String(wordWrap));
        window.localStorage.setItem(IDE_STORAGE_KEYS.timeoutMs, String(timeoutMs));
        window.localStorage.setItem('nerdlyy-ide-explorer-open', String(explorerOpen));
        window.localStorage.setItem('nerdlyy-ide-terminal-open', String(terminalOpen));
      } catch {
        // Storage is optional; editing and downloads remain available.
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [files, activeFile.id, openTabIds, fontSize, wordWrap, timeoutMs, explorerOpen, terminalOpen, embeddedMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem('nerdlyy-ide-terminal-height', String(terminalHeight));
    } catch {
      // Terminal sizing remains active for this visit when storage is unavailable.
    }
  }, [terminalHeight]);

  useEffect(() => {
    const syncFullscreen = () => {
      const shell = shellRef.current;
      const nativeFullscreen = Boolean(shell && document.fullscreenElement === shell);
      setIsFullscreen(nativeFullscreen || (!document.fullscreenElement && fallbackFullscreenRef.current));
      // Let the browser commit its fullscreen viewport dimensions before the
      // editor measures its layers. This is a cheap layout sync, not a full
      // syntax-highlight/render pass.
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => editorRef.current?.layout());
      });
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => subscribePythonEngine(setEngineState), []);

  // SharedArrayBuffer (live terminal input) is only exposed to
  // cross-origin-isolated documents. A client-side navigation keeps the
  // original document headers, so reload once to pick up the IDE headers.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const key = 'nerdlyy-coi-reload';
    if (window.crossOriginIsolated) {
      try {
        window.sessionStorage.removeItem(key);
      } catch {
        // Storage may be disabled; isolation still works.
      }
      return;
    }
    try {
      if (window.sessionStorage.getItem(key) === '1') return;
      window.sessionStorage.setItem(key, '1');
      window.location.reload();
    } catch {
      // Without storage we cannot make the reload loop-safe.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void getPythonEngine()
      .then(async (engine) => {
        if (cancelled) return;
        setInteractive(engine.interactiveAvailable());
        setInstalledSpecs(engine.installedSpecs());
        // Import lightweight engine metadata on mount, but do not spawn the
        // Pyodide worker until the learner actually runs Python code.
        setEngineVersion(engine.version());
      })
      .catch(() => {
        // The status chip and the first Run action surface retryable boot errors.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (inputPrompt !== null) inputRef.current?.focus();
  }, [inputPrompt]);

  useEffect(() => {
    if (paletteOpen) paletteInputRef.current?.focus();
  }, [paletteOpen]);

  const writeConsole = useCallback((text: string, tone: OutputTone = 'stdout') => {
    const box = consoleRef.current;
    if (!box || !text) return;
    setHasConsoleOutput(true);
    const cls = OUTPUT_CLASS[tone];
    const stick = box.scrollTop + box.clientHeight >= box.scrollHeight - 48;
    const previous = lastOutputRef.current;
    if (previous && previous.cls === cls && previous.node.parentNode) {
      previous.node.appendData(text);
    } else {
      const span = document.createElement('span');
      if (cls) span.className = cls;
      const node = document.createTextNode(text);
      span.appendChild(node);
      box.appendChild(span);
      lastOutputRef.current = { cls, node };
    }
    if (stick) {
      window.requestAnimationFrame(() => {
        box.scrollTop = box.scrollHeight;
      });
    }
  }, []);

  const clearConsole = useCallback(() => {
    if (consoleRef.current) consoleRef.current.replaceChildren();
    lastOutputRef.current = null;
    setHasConsoleOutput(false);
    setTerminalMeta('python3 — ready');
  }, []);

  const refreshPackages = useCallback(async () => {
    try {
      const engine = await getPythonEngine();
      setInstalledSpecs(engine.installedSpecs());
    } catch {
      setInstalledSpecs([]);
    }
  }, []);

  const recoverPythonEngine = useCallback(async (): Promise<boolean> => {
    setTerminalMeta('restarting Python runtime…');
    writeConsole('Restarting the Python runtime…\\n', 'meta');
    try {
      const version = await ensurePythonReady();
      const engine = await getPythonEngine();
      setEngineVersion(version);
      setInteractive(engine.interactiveAvailable());
      setInstalledSpecs(engine.installedSpecs());
      writeConsole('✓ Python ' + version + ' is ready again. Your code is unchanged; run it again.\\n', 'ok');
      return true;
    } catch {
      writeConsole('The Python runtime could not restart. Your code is unchanged; try Run again.\\n', 'warn');
      return false;
    }
  }, [writeConsole]);

  const updateActiveContent = useCallback(
    (nextContent: string) => {
      setFiles((prev) =>
        prev.map((file) =>
          file.id === activeFile.id
            ? { ...file, content: nextContent, updatedAt: new Date().toISOString() }
            : file,
        ),
      );
      if (activeFile.id === DEFAULT_MAIN_FILE.id) onCodeChange?.(nextContent);
    },
    [activeFile.id, onCodeChange],
  );

  const updateFileContent = useCallback((fileId: string, nextContent: string) => {
    setFiles((prev) =>
      prev.map((file) =>
        file.id === fileId
          ? { ...file, content: nextContent, updatedAt: new Date().toISOString() }
          : file,
      ),
    );
    if (fileId === DEFAULT_MAIN_FILE.id) onCodeChange?.(nextContent);
  }, [onCodeChange]);

  const updateActiveStdin = useCallback(
    (nextStdin: string) => {
      setFiles((prev) =>
        prev.map((file) =>
          file.id === activeFile.id ? { ...file, stdin: nextStdin } : file,
        ),
      );
    },
    [activeFile.id],
  );

  const openFile = useCallback((fileId: string) => {
    setActiveId(fileId);
    setOpenTabIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]));
  }, []);

  const handleCreateFile = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const trimmed = newFileName.trim().replace(/[^a-zA-Z0-9._-]/g, '');
      if (!trimmed) return;
      const normalized = trimmed.endsWith('.py') ? trimmed : `${trimmed}.py`;
      if (files.some((file) => file.id === normalized)) {
        openFile(normalized);
        setNewFileName('');
        return;
      }
      const created: IDEFile = {
        id: normalized,
        name: normalized,
        content: `# ${normalized}\nprint("Running ${normalized}")\n`,
        stdin: '',
        updatedAt: new Date().toISOString(),
      };
      setFiles((prev) => [...prev, created]);
      setActiveId(normalized);
      setOpenTabIds((prev) => [...prev, normalized]);
      setNewFileName('');
    },
    [files, newFileName, openFile],
  );

  const handleDeleteFile = useCallback(
    (fileId: string) => {
      if (fileId === 'main.py' || files.length <= 1) return;
      const nextFiles = files.filter((file) => file.id !== fileId);
      setFiles(nextFiles);
      const nextTabs = openTabIds.filter((id) => id !== fileId);
      setOpenTabIds(nextTabs.length > 0 ? nextTabs : [nextFiles[0].id]);
      if (activeId === fileId) {
        setActiveId(nextTabs[0] ?? nextFiles[0].id);
      }
    },
    [activeId, files, openTabIds],
  );

  const handleCloseTab = useCallback((fileId: string) => {
    const remainingTabs = openTabIds.filter((id) => id !== fileId);
    const fallbackId = remainingTabs[remainingTabs.length - 1] ?? files[0]?.id ?? DEFAULT_MAIN_FILE.id;
    setOpenTabIds(remainingTabs.length ? remainingTabs : [fallbackId]);
    if (activeId === fileId) setActiveId(fallbackId);
  }, [activeId, files, openTabIds]);

  const handleImportFiles = useCallback(async (inputFiles: FileList | File[]) => {
    const incoming = Array.from(inputFiles);
    const knownNames = new Set(files.map((file) => file.id.toLowerCase()));
    const imported: IDEFile[] = [];

    for (const file of incoming) {
      if (!file.name.toLowerCase().endsWith('.py')) {
        writeConsole(`Skipped ${file.name}: only .py files can be imported.\n`, 'warn');
        continue;
      }
      if (file.size > 2 * 1024 * 1024) {
        writeConsole(`Skipped ${file.name}: files are limited to 2 MB.\n`, 'warn');
        continue;
      }

      const baseName = file.name.split(/[\\/]/).pop()?.replace(/[^a-zA-Z0-9._-]/g, '') || 'imported.py';
      const stem = baseName.replace(/\.py$/i, '') || 'imported';
      let name = baseName.toLowerCase().endsWith('.py') ? baseName : `${baseName}.py`;
      let suffix = 2;
      while (knownNames.has(name.toLowerCase())) {
        name = `${stem}-${suffix++}.py`;
      }
      knownNames.add(name.toLowerCase());
      imported.push({
        id: name,
        name,
        content: await file.text(),
        stdin: '',
        updatedAt: new Date().toISOString(),
      });
    }

    if (!imported.length) return;
    setFiles((prev) => [...prev, ...imported]);
    setActiveId(imported[0].id);
    setOpenTabIds((prev) => [...new Set([...prev, ...imported.map((file) => file.id)])]);
    writeConsole(`Imported: ${imported.map((file) => file.name).join(', ')}\n`, 'ok');
  }, [files, writeConsole]);

  const openPalette = useCallback((mode: 'files' | 'commands') => {
    setPaletteMode(mode);
    setPaletteQuery('');
    setPaletteIndex(0);
    setPaletteOpen(true);
  }, []);

  const handleToggleSplit = useCallback(() => {
    if (!splitOpen) {
      const secondFile = files.find((file) => file.id !== activeFile.id);
      if (!secondFile) {
        writeConsole('Create or import a second Python file before opening split view.\n', 'warn');
        return;
      }
      setSplitFileId(secondFile.id);
    }
    setSplitOpen((prev) => !prev);
  }, [activeFile.id, files, splitOpen, writeConsole]);

  const jumpToLine = useCallback((lineNumber: number, target: EditorApi | null = editorRef.current) => {
    const editor = target;
    if (!editor) return;
    const textarea = editor.textarea;
    const lines = textarea.value.split('\n');
    const safeLine = Math.min(Math.max(1, lineNumber), lines.length);
    const start = lines.slice(0, safeLine - 1).reduce((total, line) => total + line.length + 1, 0);
    const end = start + (lines[safeLine - 1]?.length ?? 0);
    textarea.focus();
    textarea.setSelectionRange(start, end);
    editor.refresh();
  }, []);

  const runCode = useCallback(
    async (codeOverride?: string, options: RunOptions = {}) => {
      if (runningRef.current) return;
      const challengeRun = Boolean(onRunCode && !options.debug && !options.persistent);
      const token = ++runTokenRef.current;
      runningRef.current = true;
      setRunning(true);
      setIsChallengeRun(challengeRun);
      setInputPrompt(null);
      setDebugEvents([]);
      const runCodeText = typeof codeOverride === 'string' ? codeOverride : activeFile.content;
      const stdin = options.stdin ?? activeFile.stdin;
      const fileName = options.fileName ?? activeFile.name;
      const debug = Boolean(options.debug);

      clearConsole();
      setTerminalTab(debug ? 'debug' : 'terminal');
      setTerminalMeta(debug ? 'debug trace — running…' : 'python3 — running…');
      writeConsole(
        `$ python ${fileName}${debug ? '  [trace]' : ''}\n`,
        'meta',
      );

      try {
        if (challengeRun && onRunCode) {
          const judged = await onRunCode(runCodeText, { timeoutMs });
          if (token !== runTokenRef.current) return;
          if (judged.output) {
            writeConsole(judged.output.endsWith('\n') ? judged.output : judged.output + '\n', judged.success ? 'stdout' : 'stderr');
          }
          writeConsole(judged.success ? '✓ All tests passed\n' : '✗ Some tests failed\n', judged.success ? 'ok' : 'warn');
          setTerminalMeta(judged.statusText ?? (judged.success ? 'challenge passed' : 'challenge needs changes'));
          return;
        }
        if (engineState !== 'ready') {
          writeConsole('Preparing the local Python runtime…\n', 'meta');
        }
        const result = await runPython(runCodeText, {
          stdin,
          timeoutMs,
          debug,
          persistent: Boolean(options.persistent),
          interactive: true,
          handlers: {
            onOutput: (text, stream) => {
              if (token !== runTokenRef.current) return;
              writeConsole(text, stream === 'stderr' ? 'stderr' : 'stdout');
            },
            onStdio: (text) => {
              if (token !== runTokenRef.current) return;
              writeConsole(text, 'stdin');
            },
            onDebug: (event) => {
              if (token !== runTokenRef.current) return;
              setDebugEvents((prev) => [
                ...prev.slice(-499),
                { line: Number(event.line) || 0, locals: event.locals ?? {} },
              ]);
            },
            onInputRequest: (prompt) => {
              if (token !== runTokenRef.current) return;
              setTerminalTab('terminal');
              setInputPrompt(prompt || '');
              setTerminalMeta('waiting for input — type below and press Enter');
            },
            onInputCancelled: () => {
              if (token !== runTokenRef.current) return;
              setInputPrompt(null);
              setTerminalMeta('input cancelled — the program sees EOF');
            },
          },
        });

        if (token !== runTokenRef.current) return;
        setInputPrompt(null);
        if (result.timedOut) {
          writeConsole(String(result.error) + '\\n', 'warn');
          writeConsole('■ Process killed after its time limit. Rebuilding the Python worker…\\n', 'meta');
          const recovered = await recoverPythonEngine();
          setTerminalMeta('killed after ' + (result.elapsedMs / 1000).toFixed(0) + ' s · ' + (recovered ? 'Python ready' : 'restart failed'));
        } else if (result.error) {
          if (!result.error.includes('Run cancelled')) {
            const engineFailure = /python runtime (?:stopped unexpectedly|returned a message)|could not communicate with the python runtime|worker is no longer available|python engine did not finish starting|could not load the python engine|engine failed to initialise|engine failed to initialize/i.test(result.error);
            if (engineFailure) {
              writeConsole('The Python worker stopped unexpectedly. Recovering it…\\n', 'warn');
              const recovered = await recoverPythonEngine();
              setTerminalMeta(recovered ? 'Python worker recovered · run again' : 'Python worker restart failed');
            } else {
              writeConsole(String(result.error) + '\\n', 'error');
              writeConsole('✗ Finished with an error (exit 1)\\n', 'error');
              setTerminalMeta('finished with an error in ' + (result.elapsedMs / 1000).toFixed(1) + ' s · exit 1');
              if (result.error.includes('EOFError') && !interactive) {
                setTerminalTab('input');
                writeConsole(
                  'This browser session does not expose live terminal input. Put the values in the Input tab (one per line), then Run again.\\n',
                  'warn',
                );
              }
            }
          }
        } else {
          writeConsole('✓ Finished (exit 0)\n', 'ok');
          setTerminalMeta(
            `${debug ? 'trace captured · ' : 'finished in '}${(result.elapsedMs / 1000).toFixed(1)} s${debug ? '' : ' · exit 0'}`,
          );
        }
      } catch (error) {
        if (token !== runTokenRef.current) return;
        const message = error instanceof Error ? error.message : String(error);
        const engineFailure = /python runtime|python engine|worker|could not load the python/i.test(message);
        if (engineFailure) {
          writeConsole('The Python runtime could not complete this run. Recovering it…\\n', 'warn');
          const recovered = await recoverPythonEngine();
          setTerminalMeta(recovered ? 'Python worker recovered · run again' : 'Python worker restart failed');
        } else {
          writeConsole(message + '\\n', 'error');
          setTerminalMeta('run failed');
        }
      } finally {
        if (token === runTokenRef.current) {
          runningRef.current = false;
          setRunning(false);
          setInputPrompt(null);
        }
      }
    },
    [activeFile.content, activeFile.name, activeFile.stdin, clearConsole, engineState, interactive, timeoutMs, onRunCode, recoverPythonEngine, writeConsole],
  );

  const handleSubmitCode = useCallback(async () => {
    if (!onSubmitCode || runningRef.current) return;
    const token = ++runTokenRef.current;
    runningRef.current = true;
    setRunning(true);
    setIsChallengeRun(true);
    setInputPrompt(null);
    setTerminalTab('terminal');
    clearConsole();
    setTerminalMeta('sending solution for judging…');
    writeConsole(`$ submit ${activeFile.name}\n`, 'meta');
    try {
      const result = await onSubmitCode(activeFile.content, { timeoutMs });
      if (token !== runTokenRef.current) return;
      if (result.output) {
        writeConsole(result.output.endsWith('\n') ? result.output : `${result.output}\n`, result.success ? 'stdout' : 'stderr');
      }
      writeConsole(result.success ? '✓ Submission accepted\n' : 'Submission evaluated — review the results above.\n', result.success ? 'ok' : 'warn');
      setTerminalMeta(result.statusText ?? (result.success ? 'submission accepted' : 'submission evaluated'));
    } catch (error) {
      if (token !== runTokenRef.current) return;
      const message = error instanceof Error ? error.message : String(error);
      writeConsole(`${message}\n`, 'error');
      setTerminalMeta('submission failed');
    } finally {
      if (token === runTokenRef.current) {
        runningRef.current = false;
        setRunning(false);
        setIsChallengeRun(false);
      }
    }
  }, [activeFile.content, activeFile.name, clearConsole, onSubmitCode, timeoutMs, writeConsole]);

  const handleStop = useCallback(() => {
    const wasRunning = runningRef.current || engineState === 'running';
    if (!wasRunning) {
      setTerminalMeta('nothing is running — engine kept, packages preserved');
      return;
    }
    ++runTokenRef.current;
    runningRef.current = false;
    setRunning(false);
    setIsChallengeRun(false);
    setInputPrompt(null);
    stopPython();
    setTerminalMeta('stopped by user · exit 130');
    writeConsole(
      '■ Stopped — engine killed. It reboots on your next run and remembered packages are restored automatically.\n',
      'meta',
    );
  }, [engineState, writeConsole]);

  const handleRunCell = useCallback(() => {
    const source = editorRef.current?.get() ?? activeFile.content;
    const lines = source.split('\n');
    const caretLine = Math.max(0, (editorRef.current?.caret().line ?? 1) - 1);
    const markers: number[] = [];
    lines.forEach((line, index) => {
      if (/^\s*#\s*%%/.test(line)) markers.push(index);
    });
    if (markers.length === 0) {
      void runCode(source, { fileName: activeFile.name, persistent: true });
      return;
    }
    let start = 0;
    let end = lines.length;
    markers.forEach((marker) => {
      if (marker <= caretLine) start = marker + 1;
      else if (end === lines.length) end = marker;
    });
    const cell = lines.slice(start, end).join('\n');
    if (!cell.trim()) {
      writeConsole('This cell is empty.\n', 'warn');
      return;
    }
    void runCode(cell, { fileName: `${activeFile.name} · cell`, persistent: true });
  }, [activeFile.content, activeFile.name, runCode, writeConsole]);

  const handleFormat = useCallback(() => {
    const result = editorRef.current?.format();
    if (!result) return;
    if (!result.ok) {
      writeConsole(
        result.reason === 'brackets'
          ? 'Format skipped — unbalanced brackets.\n'
          : 'Format skipped — unterminated string or triple-quote.\n',
        'warn',
      );
      return;
    }
    if (result.changed) writeConsole('Formatted with PEP 8 indentation.\n', 'meta');
    else writeConsole('Already formatted.\n', 'meta');
  }, [writeConsole]);

  const handleSave = useCallback(() => {
    if (embeddedMode) return;
    try {
      window.localStorage.setItem(IDE_STORAGE_KEYS.files, JSON.stringify(files));
      writeConsole('Saved locally.\\n', 'meta');
    } catch {
      writeConsole('Local storage is unavailable; download your files to keep a copy.\\n', 'warn');
    }
  }, [embeddedMode, files, writeConsole]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([activeFile.content], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    link.click();
    URL.revokeObjectURL(url);
  }, [activeFile.content, activeFile.name]);

  const applyExample = useCallback(
    (exampleId: string) => {
      const example = IDE_EXAMPLES.find((item) => item.id === exampleId);
      if (!example) return;
      updateActiveContent(example.code);
      if (typeof example.stdin === 'string') {
        updateActiveStdin(example.stdin);
      }
      setTerminalMeta(`Loaded "${example.name}" — press Run`);
    },
    [updateActiveContent, updateActiveStdin],
  );

  const runTerminalCommand = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      if (!trimmed) return;
      writeConsole(`$ ${trimmed}\n`, 'meta');
      const parts = trimmed.split(/\s+/);
      const verb = parts[0].toLowerCase();
      const arg = parts.slice(1).join(' ');

      if (verb === 'clear' || verb === 'cls') {
        clearConsole();
        return;
      }
      if (verb === 'help') {
        writeConsole(
          'Browser terminal commands:\n' +
            '  python [file.py]  run a Python file\n' +
            '  python --version  show interpreter version\n' +
            '  pip install NAME  install a package (persists across restarts)\n' +
            '  pip list          show installed packages\n' +
            '  ls                list project files\n' +
            '  cat FILE.py       print a file\n' +
            '  clear             clear output\n\n' +
            'This is a browser sandbox, not an operating-system shell. Catalog packages\n' +
            '(numpy, requests, pandas, sympy, cv2, …) also install automatically the\n' +
            'first time your code imports them.\n',
          'stdout',
        );
        return;
      }
      if (verb === 'ls' || verb === 'dir') {
        writeConsole(`${files.map((file) => file.name).join('\n')}\n`, 'stdout');
        return;
      }
      if (verb === 'cat') {
        const target = files.find((file) => file.name === arg);
        if (!target) {
          writeConsole(`File not found: ${arg}\n`, 'error');
          return;
        }
        writeConsole(`${escapeForLog(target.content)}\n`, 'stdout');
        return;
      }
      if ((verb === 'python' || verb === 'python3') && (arg === '--version' || arg === '-V')) {
        try {
          const version = await ensurePythonReady();
          writeConsole(`Python ${version || engineVersion}\n`, 'stdout');
        } catch (error) {
          writeConsole(`${error instanceof Error ? error.message : String(error)}\n`, 'error');
        }
        return;
      }
      if (verb === 'pip' && parts[1] === 'install') {
        const spec = parts.slice(2).join(' ');
        if (!spec || !/^[A-Za-z0-9][A-Za-z0-9._-]*(==[A-Za-z0-9._+-]+)?$/.test(spec)) {
          writeConsole('Usage: pip install package-name\n', 'error');
          return;
        }
        writeConsole(`Installing ${spec} through Pyodide…\n`, 'meta');
        setTerminalMeta(`installing ${spec}…`);
        const result = await installPythonPackage(spec);
        if (result.ok) {
          writeConsole(`✓ ${spec} installed — remembered across restarts and reloads\n`, 'ok');
        } else {
          writeConsole(`Install failed: ${result.error || 'unknown error'}\n`, 'error');
        }
        if (result.log) writeConsole(`${result.log}\n`, 'stdout');
        void refreshPackages();
        setTerminalMeta(`python3 — ready`);
        return;
      }
      if (verb === 'pip' && (parts[1] === 'list' || parts[1] === 'ls')) {
        writeConsole('Reading installed packages…\n', 'meta');
        const result = await listPythonPackages();
        writeConsole(`${result.log}\n`, result.ok ? 'stdout' : 'error');
        setInstalledSpecs(result.specs);
        setTerminalMeta('python3 — ready');
        return;
      }
      if (verb === 'pip' && parts[1] === 'uninstall') {
        writeConsole(
          'Uninstall is not supported in the browser sandbox — packages reset when this site’s storage is cleared.\n',
          'warn',
        );
        return;
      }
      if (verb === 'python' || verb === 'python3' || verb === 'run') {
        if (arg && arg !== activeFile.name) {
          const requested = files.find((file) => file.name === arg);
          if (!requested) {
            writeConsole(`File not found: ${arg}\n`, 'error');
            return;
          }
          openFile(requested.id);
          void runCode(requested.content, {
            fileName: requested.name,
            stdin: requested.stdin,
            persistent: externalRunEnabled,
          });
          return;
        }
        void runCode(undefined, { fileName: activeFile.name, persistent: externalRunEnabled });
        return;
      }
      writeConsole('Command not available in the browser sandbox. Type help for supported commands.\n', 'error');
    },
    [
      activeFile.name,
      clearConsole,
      engineVersion,
      externalRunEnabled,
      files,
      openFile,
      refreshPackages,
      runCode,
      writeConsole,
    ],
  );

  const handleTerminalSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      const value = command;
      setCommand('');
      void runTerminalCommand(value);
    },
    [command, runTerminalCommand],
  );

  const handleInputSubmit = useCallback(
    (event: FormEvent) => {
      event.preventDefault();
      if (inputPrompt === null) return;
      sendPythonStdin(inputValue);
      if (inputValue.trim()) {
        setInputHistory((prev) => prev[prev.length - 1] === inputValue ? prev : [...prev, inputValue].slice(-100));
      }
      setInputHistoryIndex(-1);
      setInputDraft('');
      setInputValue('');
      setInputPrompt(null);
      setTerminalMeta('python3 — running…');
      terminalCommandRef.current?.focus();
    },
    [inputPrompt, inputValue],
  );

  const handleInputCancel = useCallback(() => {
    cancelPythonStdin();
    setInputPrompt(null);
    setInputValue('');
    setTerminalMeta('input cancelled — the program sees EOF');
  }, []);

  const handleInstallPackages = useCallback(
    async (specs: string) => {
      const requested = specs
        .split(',')
        .map((spec) => spec.trim())
        .filter(Boolean);
      if (!requested.length) return;
      setInstalling(true);
      setPackageLog('');
      for (const spec of requested) {
        if (!/^[A-Za-z0-9][A-Za-z0-9._-]*(?:\[[a-zA-Z,]+\])?(?:===|==|>=|~=|<=|<|>)?[A-Za-z0-9._!+-]*$/.test(spec)) {
          setPackageLog((prev) => `${prev}✗ ${spec}: invalid package name.\n`);
          continue;
        }
        setPackageLog((prev) => `${prev}Installing ${spec}…\n`);
        try {
          const result = await installPythonPackage(spec);
          if (result.ok) {
            setPackageLog((prev) => `${prev}✓ ${spec} installed.\n${result.log ? `${result.log}\n` : ''}`);
            writeConsole(`✓ ${spec} installed.\n`, 'ok');
          } else {
            setPackageLog((prev) => `${prev}✗ ${spec}: ${result.error || 'install failed'}\n`);
            writeConsole(`Install failed: ${spec} — ${result.error || 'unknown error'}\n`, 'error');
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          setPackageLog((prev) => `${prev}✗ ${spec}: ${message}\n`);
        }
      }
      setInstalling(false);
      await refreshPackages();
    },
    [refreshPackages, writeConsole],
  );

  const openPackages = useCallback(() => {
    setPackagesOpen(true);
    setPackageLog('');
    void refreshPackages();
    void listPythonPackages()
      .then((result) => {
        if (result.ok) setInstalledSpecs(result.specs);
      })
      .catch(() => {
        // The installed-specs list from localStorage is still shown.
      });
  }, [refreshPackages]);

  const toggleFullscreen = useCallback(async () => {
    const shell = shellRef.current;
    if (!shell) return;

    // Prefer the browser Fullscreen API so the IDE genuinely occupies the
    // viewport. The fixed-position class is retained only as a fallback.
    if (document.fullscreenElement === shell) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsFullscreen(false);
      }
      return;
    }

    if (isFullscreen && !document.fullscreenElement) {
      fallbackFullscreenRef.current = false;
      setIsFullscreen(false);
      window.requestAnimationFrame(() => editorRef.current?.layout());
      return;
    }

    if (typeof shell.requestFullscreen === 'function') {
      try {
        fallbackFullscreenRef.current = false;
        await shell.requestFullscreen({ navigationUI: 'hide' });
        return;
      } catch {
        // Embedded browsers and restrictive contexts may reject fullscreen.
      }
    }
    fallbackFullscreenRef.current = true;
    setIsFullscreen(true);
  }, [isFullscreen]);

  const commandItems = useMemo<PaletteItem[]>(() => [
    { id: 'run', title: 'Run current file', detail: 'Ctrl / Cmd + Enter' },
    { id: 'run-cell', title: 'Run current cell', detail: 'Notebook cell · # %%' },
    { id: 'debug', title: 'Debug current file', detail: 'Trace executed lines' },
    { id: 'format', title: 'Format document', detail: 'Format Python indentation' },
    { id: 'save', title: 'Save all files', detail: 'Persist workspace locally' },
    ...(!showFileNavigation ? [] : [{ id: 'explorer', title: explorerOpen ? 'Hide Explorer' : 'Show Explorer', detail: 'Ctrl / Cmd + B' }]),
    { id: 'terminal', title: terminalOpen ? 'Hide Terminal' : 'Show Terminal', detail: 'Ctrl / Cmd + J' },
    ...(!showFileNavigation ? [] : [{ id: 'split', title: splitOpen ? 'Close Split Editor' : 'Open Split Editor', detail: 'Two files side by side' }]),
    { id: 'outline', title: outlineOpen ? 'Hide Code Outline' : 'Show Code Outline', detail: 'Jump to a function or class' },
    { id: 'packages', title: 'Manage Python packages', detail: 'Install and inspect packages' },
    { id: 'download', title: 'Download current file', detail: activeFile.name },
    { id: 'fullscreen', title: isFullscreen ? 'Exit fullscreen IDE' : 'Enter fullscreen IDE', detail: 'Expand or restore the IDE' },
    ...(!showFileNavigation ? [] : [{ id: 'new-file', title: 'Create a new Python file', detail: 'Add a file to the Explorer' }]),
    { id: 'stop', title: 'Stop running program', detail: 'Terminate the Python worker' },
  ], [explorerOpen, terminalOpen, splitOpen, outlineOpen, activeFile.name, isFullscreen, showFileNavigation]);
  const paletteItems = useMemo<PaletteItem[]>(() => {
    const source: PaletteItem[] = paletteMode === 'files'
      ? files.map((file) => ({
          id: file.id,
          title: file.name,
          detail: file.id === activeFile.id ? 'Currently active file' : 'Python file',
        }))
      : commandItems;
    const query = paletteQuery.trim().toLowerCase();
    return query
      ? source.filter((item) => (item.title + ' ' + item.detail).toLowerCase().includes(query))
      : source;
  }, [paletteMode, files, activeFile.id, commandItems, paletteQuery]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && paletteOpen) {
        event.preventDefault();
        setPaletteOpen(false);
        return;
      }
      if (event.key === 'Escape' && fallbackFullscreenRef.current) {
        fallbackFullscreenRef.current = false;
        setIsFullscreen(false);
        window.requestAnimationFrame(() => editorRef.current?.layout());
        return;
      }
      const modifier = event.metaKey || event.ctrlKey;
      if (!modifier) return;
      const key = event.key.toLowerCase();
      if (key === 'p') {
        event.preventDefault();
        openPalette(event.shiftKey || !showFileNavigation ? 'commands' : 'files');
      } else if (key === 'b') {
        event.preventDefault();
        setExplorerOpen((prev) => !prev);
      } else if (key === 'j') {
        event.preventDefault();
        setTerminalOpen((prev) => !prev);
      } else if (key === 'f') {
        event.preventDefault();
        editorRef.current?.openFind();
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [openPalette, paletteOpen, showFileNavigation]);

  const engineChip = normaliseState(engineState);
  const activeLineCount = activeFile.content.split('\n').length;
  const selectedIdeTheme = IDE_THEMES.find((theme) => theme.id === ideTheme) ?? IDE_THEMES[0]!;
  const ideThemeStyle = {
    '--color-surface-inverse': selectedIdeTheme.surface,
    '--color-surface-inverse-raised': selectedIdeTheme.toolbar,
    '--color-text-inverse': selectedIdeTheme.fg,
    '--color-text-inverse-muted': selectedIdeTheme.muted,
    '--color-border-inverse': selectedIdeTheme.border,
    '--color-white': selectedIdeTheme.panel,
    '--color-warm-white': selectedIdeTheme.panel,
    '--color-navy': selectedIdeTheme.fg,
    '--color-text-secondary': selectedIdeTheme.muted,
    '--color-text-muted': selectedIdeTheme.muted,
    '--color-border': selectedIdeTheme.border,
    '--color-border-strong': selectedIdeTheme.border,
    '--color-blue': selectedIdeTheme.accent,
    '--color-sky': selectedIdeTheme.accent,
    '--color-blue-pale': selectedIdeTheme.accentSoft,
    '--color-coral': selectedIdeTheme.accent,
    '--color-coral-deep': selectedIdeTheme.accent,
    '--ide-editor-bg': selectedIdeTheme.surface,
    '--ide-editor-line': selectedIdeTheme.line,
    '--ide-editor-fg': selectedIdeTheme.fg,
    '--ide-editor-com': selectedIdeTheme.comment,
    '--ide-editor-str': selectedIdeTheme.stringColor,
    '--ide-editor-kw': selectedIdeTheme.keyword,
    '--ide-editor-num': selectedIdeTheme.number,
    '--ide-editor-bi': selectedIdeTheme.builtin,
    '--ide-editor-fn': selectedIdeTheme.functionColor,
    '--ide-editor-deco': selectedIdeTheme.decorator,
    '--ide-editor-caret': selectedIdeTheme.accent,
  } as CSSProperties;

  return (
    <div className={`${styles.workbench} ${embeddedMode ? styles.workbenchEmbedded : ''}`}>
      <section className={styles.introBand}>
        <img className={styles.surfaceArt} src={ideFeatureAssets.codeBraces} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.introTop}>
            <div>
              <p className={styles.kicker}>Python IDE</p>
              <h1 className={styles.title}>Python development workspace</h1>
              <p className={styles.subtitle}>
                Write, run, debug and manage Python projects directly in your browser.
              </p>
            </div>
            <div className={styles.quickActions}>
              <Button
                variant="secondary"
                icon={<Download aria-hidden="true" />}
                onClick={handleDownload}
              >
                Download .py
              </Button>
            </div>
          </div>

          <div
            ref={setShellNode}
            className={`${styles.ideShell} ${arenaMode ? styles.ideShellArena : ''} ${isFullscreen ? styles.ideShellFullscreen : ''}`}
            data-studio-shell
            data-ide-theme={ideTheme}
            data-studio-theme={selectedIdeTheme.colorScheme === 'light' ? 'warm-light' : 'obsidian'}
            style={ideThemeStyle}
            onDragOver={(event) => {
              if (Array.from(event.dataTransfer.types).includes('Files')) event.preventDefault();
            }}
            onDrop={(event) => {
              if (event.dataTransfer.files.length) {
                event.preventDefault();
                void handleImportFiles(event.dataTransfer.files);
              }
            }}
          >
            <input
              ref={importInputRef}
              type="file"
              accept=".py,text/x-python"
              multiple
              hidden
              onChange={(event) => {
                if (event.target.files) void handleImportFiles(event.target.files);
                event.target.value = '';
              }}
            />
            <div className={styles.ideToolbar}>
              <div className={styles.toolbarGroup} aria-label="Execution controls">
                <Button
                  size="md"
                  icon={<Play aria-hidden="true" />}
                  onClick={() => void runCode()}
                  disabled={running}
                  title="Run code locally without submitting it (Ctrl/Cmd + Enter)"
                >
                  {runLabel}
                </Button>
                {onSubmitCode && (
                  <Button
                    size="md"
                    variant="secondary"
                    icon={<Send aria-hidden="true" />}
                    onClick={() => void handleSubmitCode()}
                    disabled={running}
                    title="Submit this solution for Arena judging"
                  >
                    {running && isChallengeRun ? 'Submitting…' : submitLabel}
                  </Button>
                )}
                {onResetCode && (
                  <Button
                    size="md"
                    variant="ghost"
                    icon={<RotateCcw aria-hidden="true" />}
                    className={styles.toolbarIconAction}
                    onClick={() => { onResetCode(); clearConsole(); }}
                    disabled={running}
                    title="Reset the current challenge to its starter code"
                    aria-label="Reset starter code"
                  >
                    Reset starter
                  </Button>
                )}
                {(running || engineState === 'running') && (
                  <Button
                    size="md"
                    variant="ghost"
                    icon={<Square aria-hidden="true" />}
                    className={styles.toolbarIconAction}
                    onClick={handleStop}
                    title="Stop execution"
                    aria-label="Stop execution"
                  >
                    Stop
                  </Button>
                )}
                <Button
                  size="md"
                  variant="ghost"
                  icon={<Ellipsis aria-hidden="true" />}
                  className={styles.toolbarIconAction}
                  onClick={() => openPalette('commands')}
                  title="All commands (Ctrl/Cmd + Shift + P)"
                  aria-label="More commands"
                >
                  More
                </Button>
              </div>

              <div className={styles.toolbarGroup} aria-label="Editor panels and preferences">
                {showFileNavigation && <Button
                  size="md"
                  variant="ghost"
                  icon={<PanelLeft aria-hidden="true" />}
                  className={`${styles.toolbarIconAction} ${explorerOpen ? styles.toolbarIconActive : ''}`}
                  onClick={() => setExplorerOpen((prev) => !prev)}
                  title={explorerOpen ? 'Hide Explorer (Ctrl/Cmd + B)' : 'Show Explorer (Ctrl/Cmd + B)'}
                  aria-label={explorerOpen ? 'Hide Explorer' : 'Show Explorer'}
                  aria-pressed={explorerOpen}
                >
                  Explorer
                </Button>}
                <Button
                  size="md"
                  variant="ghost"
                  icon={<PanelBottom aria-hidden="true" />}
                  className={`${styles.toolbarIconAction} ${terminalOpen ? styles.toolbarIconActive : ''}`}
                  onClick={() => setTerminalOpen((prev) => !prev)}
                  title={terminalOpen ? 'Hide Terminal (Ctrl/Cmd + J)' : 'Show Terminal (Ctrl/Cmd + J)'}
                  aria-label={terminalOpen ? 'Hide Terminal' : 'Show Terminal'}
                  aria-pressed={terminalOpen}
                >
                  Terminal
                </Button>
                <details className={styles.editorSettings}>
                  <summary className={styles.settingsTrigger} title="Editor preferences">
                    <SlidersHorizontal size={15} aria-hidden="true" />
                    <span>Editor</span>
                  </summary>
                  <div className={styles.settingsPopover}>
                    <label className={styles.settingsField} htmlFor="studio-theme-select">
                      <span>Color theme</span>
                      <select
                        id="studio-theme-select"
                        className={styles.controlSelect}
                        value={ideTheme}
                        onChange={(event) => setIdeTheme(event.target.value)}
                      >
                        {IDE_THEMES.map((theme) => (
                          <option key={theme.id} value={theme.id}>{theme.label}</option>
                        ))}
                      </select>
                    </label>
                    <label className={styles.settingsField} htmlFor="studio-font-select">
                      <span>Font size</span>
                      <select
                        id="studio-font-select"
                        className={styles.controlSelect}
                        value={fontSize}
                        onChange={(event) => setFontSize(Number(event.target.value))}
                      >
                        <option value={12}>12px</option>
                        <option value={14}>14px</option>
                        <option value={16}>16px</option>
                        <option value={18}>18px</option>
                        <option value={20}>20px</option>
                        <option value={22}>22px</option>
                      </select>
                    </label>
                    <button
                      type="button"
                      className={styles.settingsToggle}
                      onClick={() => setWordWrap((prev) => !prev)}
                      aria-pressed={wordWrap}
                    >
                      <span>Word wrap</span>
                      <span>{wordWrap ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </details>
                <Button
                  size="md"
                  variant="ghost"
                  icon={isFullscreen ? <Shrink aria-hidden="true" /> : <Expand aria-hidden="true" />}
                  className={`${styles.toolbarIconAction} ${isFullscreen ? styles.toolbarIconActive : ''}`}
                  onClick={() => void toggleFullscreen()}
                  title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  aria-label={isFullscreen ? 'Exit fullscreen IDE' : 'Enter fullscreen IDE'}
                  aria-pressed={isFullscreen}
                >
                  {isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                </Button>
              </div>
            </div>

            <div className={`${styles.workspaceGrid} ${!explorerOpen || !showFileNavigation ? styles.workspaceGridExplorerClosed : ''} ${!showFileNavigation ? styles.workspaceGridSingleFile : ''}`}>
              {showFileNavigation && <nav className={styles.activityBar} aria-label="IDE activity bar">
                <button type="button" aria-label="Explorer" aria-pressed={explorerOpen} title="Explorer (Ctrl/Cmd + B)" onClick={() => setExplorerOpen((prev) => !prev)}>
                  <PanelLeft size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Search files" title="Search and open files (Ctrl/Cmd + P)" onClick={() => openPalette('files')}>
                  <Search size={18} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Python packages" title="Python packages" onClick={openPackages}>
                  <Package size={18} aria-hidden="true" />
                </button>
              </nav>}
              {showFileNavigation && explorerOpen && <aside className={styles.explorerPane} aria-label="Project files">
                <div className={styles.paneHeader}>
                  <span>Files</span>
                  <span>{files.length}</span>
                </div>
                <ul className={styles.fileList}>
                  {files.map((file) => {
                    const isActive = file.id === activeFile.id;
                    return (
                      <li key={file.id}>
                        <button
                          type="button"
                          className={`${styles.fileItemBtn} ${isActive ? styles.fileItemBtnActive : ''}`}
                          onClick={() => openFile(file.id)}
                        >
                          <span>{file.name}</span>
                          {file.id !== 'main.py' && (
                            <span
                              role="button"
                              tabIndex={0}
                              aria-label={`Delete ${file.name}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                handleDeleteFile(file.id);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === 'Enter' || event.key === ' ') {
                                  event.preventDefault();
                                  event.stopPropagation();
                                  handleDeleteFile(file.id);
                                }
                              }}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <form className={styles.newFileRow} onSubmit={handleCreateFile}>
                  <input
                    type="text"
                    className={styles.newFileInput}
                    placeholder="new_file.py"
                    value={newFileName}
                    onChange={(event) => setNewFileName(event.target.value)}
                    aria-label="New Python filename"
                  />
                  <Button type="submit" size="md" variant="secondary" icon={<FilePlus aria-hidden="true" />}>
                    Add
                  </Button>
                </form>
              </aside>}

              <section className={styles.editorPane} aria-label="Code editor">
                {showFileNavigation && <div className={styles.tabStrip} role="tablist" aria-label="Open files">
                  {openTabIds.map((tabId) => {
                    const tabFile = files.find((file) => file.id === tabId);
                    if (!tabFile) return null;
                    const activeTab = tabFile.id === activeFile.id;
                    return (
                      <div className={styles.tabItem} key={tabFile.id}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={activeTab}
                          className={`${styles.tabBtn} ${activeTab ? styles.tabBtnActive : ''}`}
                          onClick={() => openFile(tabFile.id)}
                        >
                          {tabFile.name}
                        </button>
                        {openTabIds.length > 1 && (
                          <button
                            type="button"
                            className={styles.tabClose}
                            aria-label={`Close ${tabFile.name}`}
                            title={`Close ${tabFile.name}`}
                            onClick={() => handleCloseTab(tabFile.id)}
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                  <span className={styles.tabStripSpacer} />
                </div>}

                <div className={styles.breadcrumb} aria-hidden="true">
                  <span>project</span>
                  <span>/</span>
                  <strong>{activeFile.name}</strong>
                  <span className={styles.breadcrumbMeta}>{activeLineCount} lines</span>
                </div>

                {outlineOpen && (
                  <section className={styles.outlinePanel} aria-label="Python code outline">
                    <div className={styles.outlineHeader}>
                      <strong>Outline</strong>
                      <span>{codeOutline.length} symbols</span>
                    </div>
                    {codeOutline.length ? (
                      <ul className={styles.outlineList}>
                        {codeOutline.map((symbol) => (
                          <li key={`${symbol.kind}-${symbol.line}-${symbol.name}`}>
                            <button type="button" onClick={() => jumpToLine(symbol.line)}>
                              <span className={styles.outlineKind}>{symbol.kind === 'class' ? 'C' : 'ƒ'}</span>
                              <span>{symbol.name}</span>
                              <small>:{symbol.line}</small>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className={styles.outlineEmpty}>Add a function or class to see it here.</p>
                    )}
                  </section>
                )}

                <div className={`${styles.editorCanvas} ${splitOpen ? styles.editorCanvasSplit : ''}`}>
                  <CodeEditor
                    key={activeFile.id}
                    value={activeFile.content}
                    onChange={updateActiveContent}
                    onRun={() => void runCode()}
                    onSave={handleSave}
                    onCaret={setCaret}
                    onReady={(editor) => {
                      editorRef.current = editor;
                      const current = activeFile.content;
                      if (editor.get() !== current) editor.set(current);
                    }}
                    fontSize={fontSize}
                    wordWrap={wordWrap}
                    ariaLabel={`${activeFile.name} Python source code editor`}
                    className={styles.editorHost}
                  />
                  {splitOpen && (
                    <div className={styles.splitEditorPane}>
                      <div className={styles.splitEditorHeader}>
                        <span>Split editor</span>
                        <select
                          value={splitFile.id}
                          onChange={(event) => setSplitFileId(event.target.value)}
                          aria-label="File in split editor"
                        >
                          {files.map((file) => <option key={file.id} value={file.id}>{file.name}</option>)}
                        </select>
                        <button type="button" onClick={() => setSplitOpen(false)} aria-label="Close split editor" title="Close split editor"><X size={14} aria-hidden="true" /></button>
                      </div>
                      <CodeEditor
                        key={`split-${splitFile.id}`}
                        value={splitFile.content}
                        onChange={(next) => updateFileContent(splitFile.id, next)}
                        onRun={() => {
                          void runCode(splitFile.content, { fileName: splitFile.name, stdin: splitFile.stdin });
                        }}
                        onSave={handleSave}
                        fontSize={fontSize}
                        wordWrap={wordWrap}
                        ariaLabel={`${splitFile.name} Python source code in split editor`}
                        className={styles.editorHost}
                        onReady={(editor) => {
                          if (editor.get() !== splitFile.content) editor.set(splitFile.content);
                        }}
                      />
                    </div>
                  )}
                </div>
              </section>
            </div>

            {terminalOpen && <section ref={terminalDockRef} className={styles.terminalDock} aria-label="Terminal, input, and debug panels">
              <div
                className={styles.terminalDragHandle}
                role="separator"
                aria-label="Resize terminal panel"
                aria-orientation="horizontal"
                aria-valuemin={140}
                aria-valuemax={500}
                aria-valuenow={terminalHeight}
                tabIndex={0}
                onPointerDown={(event) => {
                  if (event.button !== 0) return;
                  terminalResizeActiveRef.current = true;
                  terminalResizeStartRef.current = { pointerY: event.clientY, height: terminalHeight };
                  event.currentTarget.setPointerCapture(event.pointerId);
                  event.preventDefault();
                }}
                onPointerMove={(event) => {
                  const start = terminalResizeStartRef.current;
                  if (!terminalResizeActiveRef.current || !start) return;
                  // Keep the resize gesture intuitive for this dock: dragging
                  // the separator down expands the terminal body downward.
                  const delta = event.clientY - start.pointerY;
                  setTerminalHeight(Math.max(140, Math.min(500, Math.round(start.height + delta))));
                }}
                onPointerUp={(event) => {
                  terminalResizeActiveRef.current = false;
                  terminalResizeStartRef.current = null;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                }}
                onPointerCancel={() => { terminalResizeActiveRef.current = false; terminalResizeStartRef.current = null; }}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
                  event.preventDefault();
                  setTerminalHeight((height) => Math.max(140, Math.min(500, height + (event.key === 'ArrowUp' ? 20 : -20))));
                }}
              />
              <div className={styles.terminalHeader}>
                <div className={styles.terminalTabs} role="tablist" aria-label="Output panels">
                  {(['terminal', 'input', 'debug', 'variables'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={terminalTab === tab}
                      className={`${styles.terminalTab} ${terminalTab === tab ? styles.terminalTabActive : ''}`}
                      onClick={() => setTerminalTab(tab)}
                    >
                      {tab === 'terminal'
                        ? 'Terminal'
                        : tab === 'input'
                          ? 'Input (stdin)'
                          : tab === 'debug'
                            ? `Debug (${debugEvents.length})`
                            : `Variables (${Object.keys(debugEvents.at(-1)?.locals ?? {}).length})`}
                    </button>
                  ))}
                </div>
                <div className={styles.terminalActions}>
                  <span className={styles.terminalMeta}>{terminalMeta}</span>
                  <button
                    type="button"
                    className={styles.terminalIconBtn}
                    onClick={() => {
                      const text = consoleRef.current?.innerText ?? '';
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(text);
                      }
                    }}
                    title="Copy terminal output"
                    aria-label="Copy terminal output"
                  >
                    <Copy size={13} aria-hidden="true" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    className={styles.terminalIconBtn}
                    onClick={clearConsole}
                    title="Clear terminal output"
                    aria-label="Clear terminal output"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              <div className={styles.terminalBody} data-tab={terminalTab} style={{ height: terminalHeight }}>
                {!hasConsoleOutput && terminalTab === 'terminal' && (
                  <div className={styles.consoleEmpty} role="status">
                    <img src={ideFeatureAssets.codeReview} alt="" aria-hidden="true" />
                    <strong>Terminal ready</strong>
                    <span>Run your Python file. Output, errors and input echoes will appear here.</span>
                  </div>
                )}
                <div
                  ref={consoleRef}
                  className={styles.consoleOutput}
                  role="log"
                  aria-live="polite"
                  aria-label="Python terminal output"
                />

                {terminalTab === 'input' && (
                  <div className={styles.stdinPanel}>
                    <label htmlFor="studio-stdin" className={styles.ioLabel}>
                      Standard input for {activeFile.name}
                    </label>
                    <textarea
                      id="studio-stdin"
                      className={styles.stdinBox}
                      value={activeFile.stdin}
                      onChange={(event) => updateActiveStdin(event.target.value)}
                      placeholder="One value per line. Interactive input also works live while a program is waiting."
                      spellCheck={false}
                    />
                    <p className={styles.panelHint}>
                      Pre-fed lines are consumed by <code>input()</code> before the live terminal prompt appears.
                    </p>
                  </div>
                )}

                {terminalTab === 'debug' && (
                  <div className={styles.debugPanel}>
                    {debugEvents.length === 0 ? (
                      <p className={styles.panelHint}>
                        Press Debug to trace executed lines and capture local variables. Click an event to jump to its line.
                      </p>
                    ) : (
                      <ul className={styles.debugList}>
                        {debugEvents.map((event, index) => {
                          const variables = Object.entries(event.locals)
                            .map(([name, value]) => `${name} = ${value}`)
                            .join('  ·  ');
                          return (
                            <li key={`${event.line}-${index}`}>
                              <button
                                type="button"
                                className={styles.debugEvent}
                                onClick={() => jumpToLine(event.line)}
                              >
                                <strong>Line {event.line}</strong>
                                <span>{variables || 'no local variables'}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                {terminalTab === 'variables' && (
                  <div className={styles.variablesPanel}>
                    <p className={styles.panelHint}>
                      Live local-variable snapshot from the most recent Debug run. Select a debug event to inspect a different execution step.
                    </p>
                    {Object.entries(debugEvents.at(-1)?.locals ?? {}).length > 0 ? (
                      <dl className={styles.variableList}>
                        {Object.entries(debugEvents.at(-1)?.locals ?? {}).map(([name, value]) => (
                          <div key={name}>
                            <dt><code>{name}</code></dt>
                            <dd><code>{value}</code></dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className={styles.panelHint}>No variables captured yet. Press Debug to trace a program and populate this panel.</p>
                    )}
                  </div>
                )}
              </div>

              {terminalTab === 'terminal' && inputPrompt !== null && (
                <form className={styles.liveInputRow} onSubmit={handleInputSubmit}>
                  <span className={styles.livePrompt}>{inputPrompt || 'input()'} ▍</span>
                  <input
                    ref={inputRef}
                    className={styles.liveInput}
                    value={inputValue}
                    onChange={(event) => {
                      setInputValue(event.target.value);
                      if (inputHistoryIndex !== -1) {
                        setInputHistoryIndex(-1);
                        setInputDraft('');
                      }
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'ArrowUp' && inputHistory.length) {
                        event.preventDefault();
                        if (inputHistoryIndex === -1) setInputDraft(inputValue);
                        const next = inputHistoryIndex === -1
                          ? inputHistory.length - 1
                          : Math.max(0, inputHistoryIndex - 1);
                        setInputHistoryIndex(next);
                        setInputValue(inputHistory[next]);
                      } else if (event.key === 'ArrowDown' && inputHistoryIndex !== -1) {
                        event.preventDefault();
                        if (inputHistoryIndex >= inputHistory.length - 1) {
                          setInputHistoryIndex(-1);
                          setInputValue(inputDraft);
                        } else {
                          const next = inputHistoryIndex + 1;
                          setInputHistoryIndex(next);
                          setInputValue(inputHistory[next]);
                        }
                      } else if (event.key === 'c' && (event.ctrlKey || event.metaKey)) {
                        event.preventDefault();
                        handleInputCancel();
                      }
                    }}
                    aria-label="Live program input"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button type="submit" size="md" icon={<Send aria-hidden="true" />}>Send</Button>
                  <Button type="button" size="md" variant="ghost" icon={<XCircle aria-hidden="true" />} onClick={handleInputCancel}>
                    Cancel
                  </Button>
                </form>
              )}

              {!arenaMode && terminalTab === 'terminal' && (
                <form className={styles.terminalForm} onSubmit={handleTerminalSubmit}>
                  <span className={styles.terminalPrompt} aria-hidden="true">$</span>
                  <input
                    ref={terminalCommandRef}
                    className={styles.terminalInput}
                    value={command}
                    onChange={(event) => setCommand(event.target.value)}
                    placeholder="Type help for browser terminal commands"
                    aria-label="Browser terminal command"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  <Button type="submit" size="md" variant="secondary" icon={<Play aria-hidden="true" />}>Execute</Button>
                </form>
              )}
            </section>}

            {!arenaMode && <div className={styles.statusBar} aria-label="IDE status">
              <span className={styles.statusItem}>
                <span className={styles.statusDot} data-state={isChallengeRun ? (running ? 'running' : 'ready') : engineState} aria-hidden="true" />
                {isChallengeRun ? (running ? 'Running tests' : 'Challenge ready') : engineChip}
                {engineVersion ? ` · ${engineVersion}` : ''}
              </span>
              <span className={styles.statusItem}>{isChallengeRun ? 'Automated test runner' : interactive ? 'Live input enabled' : 'stdin fallback'}</span>
              <span className={styles.statusItem}>Ln {caret.line}, Col {caret.col}</span>
              <span className={styles.statusItem}>
                <label htmlFor="studio-timeout-select">Time limit</label>
                <select
                  id="studio-timeout-select"
                  className={styles.statusSelect}
                  value={timeoutMs}
                  onChange={(event) => setTimeoutMs(Number(event.target.value))}
                >
                  {TIMEOUT_OPTIONS.map((value) => (
                    <option key={value} value={value}>{value / 1000}s</option>
                  ))}
                </select>
              </span>
              <span className={styles.statusItem}>{activeFile.name}</span>
              <span className={styles.statusItem}>{isChallengeRun ? 'Graded challenge' : 'Python 3 · Worker'}</span>
            </div>}

            {!arenaMode && <div className={styles.examplesBar}>
              <span className={styles.examplesLabel}>Examples:</span>
              {IDE_EXAMPLES.map((example) => (
                <button
                  key={example.id}
                  type="button"
                  className={styles.exampleChip}
                  onClick={() => applyExample(example.id)}
                  title={example.description}
                >
                  {example.name}
                </button>
              ))}
              <span className={styles.examplesSpacer} />
              <button
                type="button"
                className={styles.exampleChip}
                onClick={() => {
                  updateFileContent(activeFile.id, '# %% Cell 1\nprint("first cell")\n\n# %% Cell 2\nfor i in range(3):\n    print("cell 2:", i)\n');
                  setTerminalMeta('Notebook cells inserted — put the caret in a cell and press Run cell');
                }}
              >
                + # %% cell
              </button>
              <button
                type="button"
                className={styles.exampleChip}
                onClick={() => void runCode('# %% demo\nfor row in range(1, 4):\n    print("row", row)\n', { persistent: true })}
              >
                Demo cell
              </button>
            </div>}
          </div>
        </div>
      </section>

      {paletteOpen && shellElement && createPortal((
        <div className={styles.modalOverlay} role="presentation" onClick={() => setPaletteOpen(false)}>
          <section
            className={styles.paletteDialog}
            role="dialog"
            aria-modal="true"
            aria-label={paletteMode === 'files' ? 'Quick Open' : 'Command Palette'}
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.paletteTopline}>
              <span>{paletteMode === 'files' ? 'Quick Open' : 'Command Palette'}</span>
              <kbd>ESC</kbd>
            </div>
            <input
              ref={paletteInputRef}
              className={styles.paletteInput}
              value={paletteQuery}
              onChange={(event) => {
                setPaletteQuery(event.target.value);
                setPaletteIndex(0);
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setPaletteIndex((prev) => Math.min(prev + 1, Math.max(0, paletteItems.length - 1)));
                } else if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setPaletteIndex((prev) => Math.max(0, prev - 1));
                } else if (event.key === 'Enter') {
                  event.preventDefault();
                  const selected = paletteItems[paletteIndex] ?? paletteItems[0];
                  if (selected) {
                    if (paletteMode === 'files') {
                      openFile(selected.id);
                    } else {
                      switch (selected.id) {
                        case 'run': void runCode(); break;
                        case 'run-cell': handleRunCell(); break;
                        case 'debug': void runCode(undefined, { debug: true }); break;
                        case 'format': handleFormat(); break;
                        case 'save': handleSave(); break;
                        case 'explorer': setExplorerOpen((prev) => !prev); break;
                        case 'terminal': setTerminalOpen((prev) => !prev); break;
                        case 'split': handleToggleSplit(); break;
                        case 'outline': setOutlineOpen((prev) => !prev); break;
                        case 'packages': openPackages(); break;
                        case 'download': handleDownload(); break;
                        case 'fullscreen': void toggleFullscreen(); break;
                        case 'new-file': setExplorerOpen(true); setNewFileName('new_file.py'); break;
                        case 'stop': handleStop(); break;
                      }
                    }
                  }
                  setPaletteOpen(false);
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  setPaletteOpen(false);
                }
              }}
              placeholder={paletteMode === 'files' ? 'Search Python files…' : 'Type a command…'}
              aria-label={paletteMode === 'files' ? 'Search Python files' : 'Search IDE commands'}
            />
            <div className={styles.paletteResults}>
              {paletteItems.length ? paletteItems.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={index === paletteIndex ? styles.paletteItemActive : styles.paletteItem}
                  onMouseEnter={() => setPaletteIndex(index)}
                  onClick={() => {
                    if (paletteMode === 'files') {
                      openFile(item.id);
                    } else {
                      switch (item.id) {
                        case 'run': void runCode(); break;
                        case 'run-cell': handleRunCell(); break;
                        case 'debug': void runCode(undefined, { debug: true }); break;
                        case 'format': handleFormat(); break;
                        case 'save': handleSave(); break;
                        case 'explorer': setExplorerOpen((prev) => !prev); break;
                        case 'terminal': setTerminalOpen((prev) => !prev); break;
                        case 'split': handleToggleSplit(); break;
                        case 'outline': setOutlineOpen((prev) => !prev); break;
                        case 'packages': openPackages(); break;
                        case 'download': handleDownload(); break;
                        case 'fullscreen': void toggleFullscreen(); break;
                        case 'new-file': setExplorerOpen(true); setNewFileName('new_file.py'); break;
                        case 'stop': handleStop(); break;
                      }
                    }
                    setPaletteOpen(false);
                  }}
                >
                  <span>{item.title}</span>
                  <small>{item.detail}</small>
                </button>
              )) : (
                <p className={styles.paletteEmpty}>No matching {paletteMode === 'files' ? 'files' : 'commands'}.</p>
              )}
            </div>
            <div className={styles.paletteFooter}>
              <span>↑ ↓ to navigate</span><span>Enter to select</span><span>Esc to close</span>
            </div>
          </section>
        </div>
      ), shellElement)}

      {packagesOpen && shellElement && createPortal((
        <div className={styles.modalOverlay} role="presentation" onClick={() => setPackagesOpen(false)}>
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="studio-packages-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <div>
                <p className={styles.kicker}>Python packages</p>
                <h2 id="studio-packages-title" className={styles.modalTitle}>Manage the browser runtime</h2>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setPackagesOpen(false)}
                aria-label="Close package manager"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p className={styles.modalCopy}>
              Install libraries into the bundled Pyodide interpreter. Installed specs are remembered in
              this browser and restored after restarts or reloads.
            </p>

            <div className={styles.packageChips}>
              {PACKAGE_SUGGESTIONS.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  className={styles.exampleChip}
                  onClick={() => setPackageQuery((prev) => (prev ? `${prev}, ${spec}` : spec))}
                >
                  {spec}
                </button>
              ))}
            </div>

            <form
              className={styles.packageForm}
              onSubmit={(event) => {
                event.preventDefault();
                void handleInstallPackages(packageQuery);
              }}
            >
              <input
                className={styles.packageInput}
                value={packageQuery}
                onChange={(event) => setPackageQuery(event.target.value)}
                placeholder="rich, sympy==1.12"
                aria-label="Package names, comma separated"
              />
              <Button type="submit" icon={<Package aria-hidden="true" />} disabled={installing}>
                {installing ? 'Installing…' : 'Install list'}
              </Button>
            </form>

            <h3 className={styles.packageHeading}>Installed in this browser</h3>
            {installedSpecs.length === 0 ? (
              <p className={styles.panelHint}>No remembered packages yet.</p>
            ) : (
              <ul className={styles.packageList}>
                {installedSpecs.map((spec) => (
                  <li key={spec}>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            )}

            {packageLog && <pre className={styles.packageLog}>{packageLog}</pre>}

            <p className={styles.panelHint}>
              Scientific packages use version-matched Pyodide builds. Package downloads need internet access
              the first time. Browser Python cannot create OS-level virtual environments.
            </p>
          </div>
        </div>
      ), shellElement)}
    </div>
  );
}
