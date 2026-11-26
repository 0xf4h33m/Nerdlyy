'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, FilePlus, Play, RotateCcw, Terminal, Trash2 } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { runPythonCode } from '../pythonRunner';
import {
  DEFAULT_MAIN_FILE,
  STUDIO_EXAMPLES,
  STUDIO_STORAGE_KEYS,
  STUDIO_THEMES,
  type StudioFile,
  type StudioThemeId,
} from '../studioData';
import { studioFeatureAssets } from '../../../assets/generated/feature-assets/studioAssets.generated';
import styles from './CodeStudio.module.css';

function loadInitialFiles(): StudioFile[] {
  if (typeof window === 'undefined') return [DEFAULT_MAIN_FILE];
  try {
    const raw = window.localStorage.getItem(STUDIO_STORAGE_KEYS.files);
    if (!raw) return [DEFAULT_MAIN_FILE];
    const parsed = JSON.parse(raw) as StudioFile[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_MAIN_FILE];
  } catch {
    return [DEFAULT_MAIN_FILE];
  }
}

export function CodeStudio() {
  const [files, setFiles] = useState<StudioFile[]>(loadInitialFiles);
  const [activeId, setActiveId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_MAIN_FILE.id;
    return window.localStorage.getItem(STUDIO_STORAGE_KEYS.activeFileId) || DEFAULT_MAIN_FILE.id;
  });
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [DEFAULT_MAIN_FILE.id];
    try {
      const raw = window.localStorage.getItem(STUDIO_STORAGE_KEYS.openTabIds);
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      return parsed.length > 0 ? parsed : [DEFAULT_MAIN_FILE.id];
    } catch {
      return [DEFAULT_MAIN_FILE.id];
    }
  });
  const [theme, setTheme] = useState<StudioThemeId>(() => {
    if (typeof window === 'undefined') return 'nerdlyy';
    const saved = window.localStorage.getItem(STUDIO_STORAGE_KEYS.theme) as StudioThemeId | null;
    return saved && STUDIO_THEMES.some((t) => t.id === saved) ? saved : 'nerdlyy';
  });
  const [fontSize, setFontSize] = useState<number>(() => {
    if (typeof window === 'undefined') return 14;
    const saved = Number(window.localStorage.getItem(STUDIO_STORAGE_KEYS.fontSize));
    return saved >= 12 && saved <= 22 ? saved : 14;
  });
  const [wordWrap, setWordWrap] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.localStorage.getItem(STUDIO_STORAGE_KEYS.wordWrap) !== 'false';
  });
  const [newFileName, setNewFileName] = useState('');
  const [running, setRunning] = useState(false);
  const [statusText, setStatusText] = useState('CPython ready');
  const [stdoutText, setStdoutText] = useState('');
  const [stderrText, setStderrText] = useState('');

  const activeFile = useMemo(
    () => files.find((f) => f.id === activeId) ?? files[0] ?? DEFAULT_MAIN_FILE,
    [files, activeId],
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.files, JSON.stringify(files));
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.activeFileId, activeFile.id);
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.openTabIds, JSON.stringify(openTabIds));
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.theme, theme);
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.fontSize, String(fontSize));
      window.localStorage.setItem(STUDIO_STORAGE_KEYS.wordWrap, String(wordWrap));
    } catch {
      // Ignore storage quota errors.
    }
  }, [files, activeFile.id, openTabIds, theme, fontSize, wordWrap]);

  const updateActiveContent = useCallback(
    (nextContent: string) => {
      setFiles((prev) =>
        prev.map((file) =>
          file.id === activeFile.id
            ? { ...file, content: nextContent, updatedAt: new Date().toISOString() }
            : file,
        ),
      );
    },
    [activeFile.id],
  );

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
      if (files.some((f) => f.id === normalized)) {
        openFile(normalized);
        setNewFileName('');
        return;
      }
      const created: StudioFile = {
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
      const nextFiles = files.filter((f) => f.id !== fileId);
      setFiles(nextFiles);
      const nextTabs = openTabIds.filter((id) => id !== fileId);
      setOpenTabIds(nextTabs.length > 0 ? nextTabs : [nextFiles[0].id]);
      if (activeId === fileId) {
        setActiveId(nextTabs[0] ?? nextFiles[0].id);
      }
    },
    [activeId, files, openTabIds],
  );

  const handleRun = useCallback(async () => {
    if (running) return;
    setRunning(true);
    setStatusText('Running in browser...');
    setStdoutText('');
    setStderrText('');

    const result = await runPythonCode(activeFile.content, {
      stdin: activeFile.stdin,
      timeoutMs: 8000,
    });

    setStdoutText(result.output);
    setStderrText(result.error);
    setRunning(false);
    setStatusText(
      result.timedOut
        ? `Timed out (${result.elapsedMs}ms)`
        : result.ok
          ? `Exited 0 · ${result.elapsedMs}ms`
          : `Error · ${result.elapsedMs}ms`,
    );
  }, [activeFile.content, activeFile.stdin, running]);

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
      const example = STUDIO_EXAMPLES.find((item) => item.id === exampleId);
      if (!example) return;
      updateActiveContent(example.code);
      if (typeof example.stdin === 'string') {
        updateActiveStdin(example.stdin);
      }
      setStatusText(`Loaded "${example.name}"`);
    },
    [updateActiveContent, updateActiveStdin],
  );

  return (
    <div className={styles.workbench}>
      <section className={styles.introBand}>
        <img className={styles.surfaceArt} src={studioFeatureAssets.codeBraces} alt="" aria-hidden="true" />
        <div className={styles.container}>
          <div className={styles.introTop}>
            <div>
              <p className={styles.kicker}>Code Studio</p>
              <h1 className={styles.title}>Python workspace in the browser.</h1>
              <p className={styles.subtitle}>
                Edit multi-file Python scripts, supply line input via stdin, and run code locally
                with Pyodide inside the Nerdlyy design system.
              </p>
            </div>
            <div className={styles.quickActions}>
              <Button
                icon={<Play aria-hidden="true" />}
                onClick={() => void handleRun()}
                disabled={running}
              >
                {running ? 'Running…' : 'Run script'}
              </Button>
              <Button
                variant="secondary"
                icon={<Download aria-hidden="true" />}
                onClick={handleDownload}
              >
                Download .py
              </Button>
            </div>
          </div>

          <div className={styles.ideShell} data-studio-theme={theme}>
            <div className={styles.ideToolbar}>
              <div className={styles.toolbarGroup}>
                <Button
                  size="md"
                  icon={<Play aria-hidden="true" />}
                  onClick={() => void handleRun()}
                  disabled={running}
                >
                  Run
                </Button>
                <Button
                  size="md"
                  variant="secondary"
                  icon={<RotateCcw aria-hidden="true" />}
                  onClick={() => {
                    setStdoutText('');
                    setStderrText('');
                    setStatusText('Console cleared');
                  }}
                >
                  Clear
                </Button>
                <span className={styles.statusPill}>
                  <Terminal size={14} aria-hidden="true" />
                  {running && <img className={styles.runningAnimation} src={studioFeatureAssets.blinkingCursor} alt="" aria-hidden="true" />}
                  <span>{statusText}</span>
                </span>
              </div>

              <div className={styles.toolbarGroup}>
                <label htmlFor="studio-theme-select" className="sr-only">
                  Editor surface theme
                </label>
                <select
                  id="studio-theme-select"
                  className={styles.controlSelect}
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as StudioThemeId)}
                >
                  {STUDIO_THEMES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>

                <label htmlFor="studio-font-select" className="sr-only">
                  Editor font size
                </label>
                <select
                  id="studio-font-select"
                  className={styles.controlSelect}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                >
                  <option value={13}>13px</option>
                  <option value={14}>14px</option>
                  <option value={16}>16px</option>
                  <option value={18}>18px</option>
                </select>

                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => setWordWrap((prev) => !prev)}
                >
                  {wordWrap ? 'Wrap: On' : 'Wrap: Off'}
                </Button>
              </div>
            </div>

            <div className={styles.workspaceGrid}>
              <aside className={styles.explorerPane} aria-label="Project files">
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
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteFile(file.id);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  e.stopPropagation();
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
                    onChange={(e) => setNewFileName(e.target.value)}
                    aria-label="New Python filename"
                  />
                  <Button type="submit" size="md" variant="secondary" icon={<FilePlus aria-hidden="true" />}>
                    Add
                  </Button>
                </form>
              </aside>

              <section className={styles.editorPane} aria-label="Code editor">
                <div className={styles.tabStrip} role="tablist">
                  {openTabIds.map((tabId) => {
                    const tabFile = files.find((f) => f.id === tabId);
                    if (!tabFile) return null;
                    const activeTab = tabFile.id === activeFile.id;
                    return (
                      <button
                        key={tabFile.id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab}
                        className={`${styles.tabBtn} ${activeTab ? styles.tabBtnActive : ''}`}
                        onClick={() => openFile(tabFile.id)}
                      >
                        {tabFile.name}
                      </button>
                    );
                  })}
                </div>

                <textarea
                  className={styles.codeArea}
                  style={{
                    fontSize: `${fontSize}px`,
                    whiteSpace: wordWrap ? 'pre-wrap' : 'pre',
                  }}
                  value={activeFile.content}
                  onChange={(e) => updateActiveContent(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                      e.preventDefault();
                      void handleRun();
                    }
                  }}
                  spellCheck={false}
                  aria-label="Python source code editor"
                />
              </section>

              <aside className={styles.ioPane} aria-label="Standard input and output">
                <div className={styles.ioSection}>
                  <label htmlFor="studio-stdin" className={styles.ioLabel}>
                    Standard Input (stdin)
                  </label>
                  <textarea
                    id="studio-stdin"
                    className={styles.stdinBox}
                    value={activeFile.stdin}
                    onChange={(e) => updateActiveStdin(e.target.value)}
                    placeholder="Provide one input per line for input() calls"
                    spellCheck={false}
                  />
                </div>

                <div className={styles.paneHeader}>
                  <span>Console Output</span>
                  <span>{activeFile.name}</span>
                </div>

                <pre className={styles.consoleOutput} aria-live="polite">
                  {stdoutText || (!stderrText ? 'Output appears here when you run your code.' : '')}
                  {stderrText ? (
                    <span className={styles.errorText}>
                      {stdoutText ? '\n' : ''}
                      {stderrText}
                    </span>
                  ) : null}
                </pre>
              </aside>
            </div>

            <div className={styles.examplesBar}>
              <span className={styles.ioLabel} style={{ margin: 0, marginRight: '0.35rem' }}>
                Examples:
              </span>
              {STUDIO_EXAMPLES.map((example) => (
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
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
