import { useEffect, useLayoutEffect } from 'react';

// Locking in a layout effect keeps the scrollbar from flashing for one frame
// when a full-screen surface (welcome overlay, menu) opens on navigation.
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Prevents background scrolling while a full-height menu is open. */
export function useLockBodyScroll(locked: boolean): void {
  useIsomorphicLayoutEffect(() => {
    if (!locked) return;

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}
