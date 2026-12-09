'use client';

import { useEffect, useRef } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Keeps keyboard focus inside an active modal and restores the opening control on close. */
export function useFocusTrap<T extends HTMLElement = HTMLElement>(active: boolean) {
  const rootRef = useRef<T | null>(null);

  useEffect(() => {
    if (!active) return;
    const root = rootRef.current;
    if (!root) return;

    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const addedTabIndex = !root.hasAttribute('tabindex');
    if (addedTabIndex) root.setAttribute('tabindex', '-1');

    const getFocusable = () => Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((element) => (
      !element.hasAttribute('disabled')
      && element.getAttribute('aria-hidden') !== 'true'
      && element.getAttribute('aria-disabled') !== 'true'
      && element.getClientRects().length > 0
    ));

    const initialFrame = window.requestAnimationFrame(() => {
      const items = getFocusable();
      (items[0] ?? root).focus({ preventScroll: true });
    });

    const trapTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const items = getFocusable();
      if (!items.length) {
        event.preventDefault();
        root.focus({ preventScroll: true });
        return;
      }
      const first = items[0]!;
      const last = items[items.length - 1]!;
      const focused = document.activeElement;
      if (event.shiftKey && (focused === first || !root.contains(focused))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (focused === last || !root.contains(focused))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', trapTab, true);
    return () => {
      window.cancelAnimationFrame(initialFrame);
      document.removeEventListener('keydown', trapTab, true);
      if (addedTabIndex) root.removeAttribute('tabindex');
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, [active]);

  return rootRef;
}
