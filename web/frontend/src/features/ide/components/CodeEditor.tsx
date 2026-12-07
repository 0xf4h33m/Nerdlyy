'use client';

import { useEffect, useRef } from 'react';
import type { EditorApi } from '../../engines/types';
import styles from './CodeEditor.module.css';

export interface CodeEditorCaret {
  line: number;
  col: number;
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  onSave?: () => void;
  onCaret?: (caret: CodeEditorCaret) => void;
  fontSize?: number;
  wordWrap?: boolean;
  ariaLabel?: string;
  className?: string;
  onReady?: (editor: EditorApi) => void;
}

/**
 * React host for the classic Nerdlyy Python editor component. The editor is
 * mounted imperatively because it owns a textarea + highlight overlay, but all
 * visual styling is the current Nerdlyy theme.
 */
export function CodeEditor({
  value,
  onChange,
  onRun,
  onSave,
  onCaret,
  fontSize = 14,
  wordWrap = true,
  ariaLabel = 'Python code editor',
  className,
  onReady,
}: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<EditorApi | null>(null);
  const syncingValueRef = useRef(false);
  const valueRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const onRunRef = useRef(onRun);
  const onSaveRef = useRef(onSave);
  const onCaretRef = useRef(onCaret);
  const onReadyRef = useRef(onReady);

  useEffect(() => {
    valueRef.current = value;
    onChangeRef.current = onChange;
    onRunRef.current = onRun;
    onSaveRef.current = onSave;
    onCaretRef.current = onCaret;
    onReadyRef.current = onReady;
  });

  useEffect(() => {
    let disposed = false;
    const host = hostRef.current;
    if (!host) return;

    void import('../engine/editor.js')
      .then((module) => {
        if (disposed) return;
        const textarea = document.createElement('textarea');
        textarea.setAttribute('aria-label', ariaLabel);
        textarea.value = valueRef.current;
        host.replaceChildren(textarea);

        const editor = module.default.create(textarea, {
          onChange: (next) => {
            // Programmatic prop-to-editor sync is not a learner edit. Without
            // this guard editor.set() feeds its own value back into React,
            // causing duplicate parent updates/draft writes on reset/restore.
            if (!syncingValueRef.current) onChangeRef.current(next);
          },
          onRun: () => onRunRef.current?.(),
          onSave: () => onSaveRef.current?.(),
          onCaret: (caret) => onCaretRef.current?.(caret),
        });
        editorRef.current = editor;
        editor.setFont(fontSize);
        editor.wrap.classList.toggle('word-wrap', wordWrap);
        editor.refresh();
        onReadyRef.current?.(editor);
      })
      .catch(() => {
        // Keep the host empty; the studio shows its engine error state.
      });

    return () => {
      disposed = true;
      // Release window-level listeners; the resize handler used to leak and
      // re-sync dead layers on every editor remount.
      try { editorRef.current?.destroy?.(); } catch { /* Already torn down. */ }
      editorRef.current = null;
      host.replaceChildren();
    };
    // The editor is created once per mounted file; external changes are synced
    // by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ariaLabel]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let frame = 0;
    let previousWidth = -1;
    let previousHeight = -1;
    const scheduleLayout = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const { width, height } = host.getBoundingClientRect();
        if (Math.abs(width - previousWidth) < 0.5 && Math.abs(height - previousHeight) < 0.5) return;
        previousWidth = width;
        previousHeight = height;
        editorRef.current?.layout();
      });
    };
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleLayout) : null;
    observer?.observe(host);
    if (!observer) window.addEventListener('resize', scheduleLayout);
    return () => {
      observer?.disconnect();
      if (!observer) window.removeEventListener('resize', scheduleLayout);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || editor.get() === value) return;
    syncingValueRef.current = true;
    try {
      editor.set(value);
    } finally {
      syncingValueRef.current = false;
    }
  }, [value]);

  useEffect(() => {
    editorRef.current?.setFont(fontSize);
  }, [fontSize]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.wrap.classList.toggle('word-wrap', wordWrap);
    editor.refresh();
  }, [wordWrap]);

  return <div ref={hostRef} className={[styles.host, className].filter(Boolean).join(' ')} />;
}
