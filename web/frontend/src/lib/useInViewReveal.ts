'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Scroll entrance for long-page sections: one quiet rise per section, played
 * once when the section first enters the viewport. The hidden state only
 * applies after hydration (the class list arrives with the hook), so the page
 * still renders fully without JavaScript. Motion itself is gated in CSS by the
 * site motion toggle and prefers-reduced-motion.
 */
export function useInViewReveal<T extends HTMLElement>(rootMargin = '0px 0px -10% 0px') {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      const frame = window.requestAnimationFrame(() => setInView(true));
      return () => window.cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin, threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin]);

  return { ref, className: inView ? 'u-reveal u-reveal-visible' : 'u-reveal' };
}
