'use client';

import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react';
import Link from 'next/link';
import { PHYSICS_LABS } from '../physicsData';
import { FocusQuickAdd } from '../../focus/FocusQuickAdd';
import styles from './PhysicsLabPage.module.css';

const LEGACY_ROOT = '/physics-legacy';

export function PhysicsLabPage({ labId }: { labId: string }) {
  const lab = PHYSICS_LABS[labId];
  const [frameHeight, setFrameHeight] = useState(1400);
  const [frameLoaded, setFrameLoaded] = useState(false);
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const resizeObserver = useRef<ResizeObserver | null>(null);
  const themeObserver = useRef<MutationObserver | null>(null);

  const handleFrameLoad = useCallback((event: SyntheticEvent<HTMLIFrameElement>) => {
    const frame = event.currentTarget;

    try {
      const document = frame.contentDocument;
      if (!document) throw new Error('The experiment document is unavailable.');

      // The current Next.js shell owns global navigation and footer.
      document.querySelector('#site-header')?.setAttribute('hidden', '');
      document.querySelector('#site-footer')?.setAttribute('hidden', '');

      // The legacy experiment engines remain intact, but their standalone
      // presentation is bridged to nerdlyy.tech's current design system.
      const themeStylesheet = '/physics-legacy/css/nerdlyy-theme.css';
      if (!document.querySelector('link[data-nerdlyy-theme]')) {
        const themeLink = document.createElement('link');
        themeLink.rel = 'stylesheet';
        themeLink.href = themeStylesheet;
        themeLink.dataset.nerdlyyTheme = 'true';
        document.head.appendChild(themeLink);
      }

      const syncTheme = () => {
        const theme = window.document.documentElement.getAttribute('data-theme');
        if (theme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
        else document.documentElement.removeAttribute('data-theme');
      };
      themeObserver.current?.disconnect();
      syncTheme();
      if (typeof MutationObserver !== 'undefined') {
        themeObserver.current = new MutationObserver(syncTheme);
        themeObserver.current.observe(window.document.documentElement, {
          attributes: true,
          attributeFilter: ['data-theme'],
        });
      }

      // Keep navigation between the old static Physics shell and the current
      // application. Links from one lab to another stay inside the lab runtime.
      document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((anchor) => {
        const rawHref = anchor.getAttribute('href') ?? '';
        let destination: string | null = null;

        try {
          const parsed = new URL(rawHref, document.baseURI);
          const pathname = parsed.pathname;

          if (pathname === LEGACY_ROOT + '/labs.html') destination = '/physics/labs';
          else if (pathname === LEGACY_ROOT + '/index.html') destination = '/';
          else if (pathname === LEGACY_ROOT + '/physics.html') destination = '/physics';
          else if (pathname === LEGACY_ROOT + '/curriculum.html') destination = '/physics/curriculum';
          else if (pathname === '/' || pathname === '/physics' || pathname.startsWith('/physics/')) {
            destination = parsed.pathname + parsed.search + parsed.hash;
          } else {
            const topicPrefix = LEGACY_ROOT + '/topics/';
            if (pathname.startsWith(topicPrefix) && pathname.endsWith('.html')) {
              const slug = pathname.slice(topicPrefix.length, -5);
              destination = '/physics/lessons/' + slug;
            }
          }
        } catch {
          // External or malformed links are left untouched.
        }

        if (destination) {
          anchor.href = destination;
          anchor.target = '_top';
        }
      });

      const measure = () => {
        const bodyHeight = document.body?.scrollHeight ?? 0;
        const documentHeight = document.documentElement?.scrollHeight ?? 0;
        const nextHeight = Math.max(1000, Math.min(14000, Math.ceil(Math.max(bodyHeight, documentHeight) + 24)));
        setFrameHeight((previous) => Math.abs(previous - nextHeight) > 8 ? nextHeight : previous);
      };

      resizeObserver.current?.disconnect();
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver.current = new ResizeObserver(measure);
        if (document.documentElement) resizeObserver.current.observe(document.documentElement);
        if (document.body) resizeObserver.current.observe(document.body);
      }

      frame.contentWindow?.addEventListener('resize', measure);
      frame.contentWindow?.requestAnimationFrame(measure);
      window.setTimeout(measure, 250);
      window.setTimeout(measure, 1000);
      setFrameLoaded(true);
    } catch {
      setFrameHeight(2400);
      setFrameLoaded(true);
    }
  }, []);

  useEffect(() => {
    // A fast local HTML asset can finish before React hydrates and attaches
    // onLoad. A native listener plus the readyState check covers both sides
    // of that race, so the theme bridge and height observer always initialize.
    const frame = frameRef.current;
    if (!frame) return;
    const initializeFrame = () => handleFrameLoad({ currentTarget: frame } as SyntheticEvent<HTMLIFrameElement>);
    frame.addEventListener('load', initializeFrame);
    if (frame.contentDocument?.readyState === 'complete') initializeFrame();
    return () => frame.removeEventListener('load', initializeFrame);
  }, [handleFrameLoad]);

  useEffect(() => () => { resizeObserver.current?.disconnect(); themeObserver.current?.disconnect(); }, []);

  if (!lab) {
    return (
      <div className={styles.missing}>
        <h1>Experiment not found</h1>
        <p>This experiment is not part of the Physics laboratory catalogue.</p>
        <Link href="/physics/labs">Back to Physics labs</Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}>
          <Link href="/physics">Physics</Link><span>/</span>
          <Link href="/physics/labs">Laboratories</Link><span>/</span>
          <span>{lab.name}</span>
        </div>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Physics · Interactive laboratory</p>
            <h1>{lab.name}</h1>
            <p>{lab.short}</p>
          </div>
          <div className={styles.tags}>
            <span>Original experiment engine</span>
            <span>Runs locally in your browser</span>
          </div>
        </header>
        {lab.examStatus === 'excluded' ? (
          <aside className={styles.examNotice} data-status="excluded" aria-label="2027 practical examination status">
            <strong>Practical assessment · excluded from the 2027 examination</strong>
            <p>{lab.examNote}</p>
            {lab.sourceSection ? <small>{lab.sourceSection}</small> : null}
          </aside>
        ) : null}
        <FocusQuickAdd title={lab.name} subject='physics' resourceType='lab' resourceId={labId} resourceUrl={'/physics/labs/' + labId} />

        <section className={styles.legacyStage} aria-label={lab.name + ' experiment'}>
          {!frameLoaded ? <div className={styles.frameLoading}>Loading the interactive experiment…</div> : null}
          <iframe
            ref={frameRef}
            className={styles.legacyFrame}
            style={{ height: frameHeight }}
            src={LEGACY_ROOT + '/labs/' + encodeURIComponent(labId) + '.html'}
            title={lab.name + ' — interactive Physics experiment'}
            onLoad={handleFrameLoad}
            loading="eager"
            allow="fullscreen"
          />
        </section>
      </div>
    </div>
  );
}
