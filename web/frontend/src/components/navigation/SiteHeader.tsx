'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { primaryNavigation } from '../../lib/navigation';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { ButtonLink } from '../ui/Button';
import { Logo } from '../ui/Logo';
import styles from './SiteHeader.module.css';

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useLockBodyScroll(open);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;

    let active = true;
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setSignedIn(Boolean(data.session?.user));
      });
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setSignedIn(Boolean(session?.user));
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      return;
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onPopState = () => setOpen(false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const onResize = () => {
      if (window.innerWidth >= 920) setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const isActive = (to: string) => {
    if (to === '/') return pathname === '/';
    if (to.startsWith('/#')) return pathname === '/';
    return pathname === to;
  };

  const navigation = signedIn
    ? [...primaryNavigation, { label: 'Profile', to: '/profile' }]
    : primaryNavigation;

  const signOut = async () => {
    try {
      await createSupabaseBrowserClient().auth.signOut();
    } catch {
      return;
    }
    setOpen(false);
    router.push('/');
    router.refresh();
  };

  return (
    <header className={cx(styles.header, scrolled && styles.scrolled)}>
      <div className={styles.inner}>
        <Logo onClick={() => setOpen(false)} />

        <nav className={styles.desktopNav} aria-label="Primary">
          {navigation.map((item) => (
            <Link
              key={item.to}
              href={item.to}
              className={cx(styles.navLink, isActive(item.to) && styles.navLinkActive)}
              aria-current={isActive(item.to) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className={styles.actions}>
          {signedIn ? (
            <button type="button" className={styles.signIn} onClick={signOut}>
              Sign out
            </button>
          ) : (
            <Link href="/signin" className={styles.signIn}>
              Sign in
            </Link>
          )}
          <ButtonLink to="/classroom" size="md">
            Start learning
          </ButtonLink>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {open ? (
        <div id="mobile-navigation" className={styles.mobilePanel}>
          <nav className={styles.mobileNav} aria-label="Mobile">
            {navigation.map((item, index) => (
              <Link
                key={item.to}
                href={item.to}
                ref={index === 0 ? firstLinkRef : undefined}
                className={cx(styles.mobileLink, isActive(item.to) && styles.mobileLinkActive)}
                aria-current={isActive(item.to) ? 'page' : undefined}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className={styles.mobileActions}>
            {signedIn ? (
              <button type="button" className={styles.mobileSignIn} onClick={signOut}>
                Sign out
              </button>
            ) : (
              <Link href="/signin" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                Sign in
              </Link>
            )}
            <ButtonLink
              to="/classroom"
              size="lg"
              icon={<ArrowRight aria-hidden="true" />}
              onClick={() => setOpen(false)}
            >
              Start learning
            </ButtonLink>
          </div>

          <p className={styles.mobileNote}>NOVA is ready for your questions.</p>
        </div>
      ) : null}
    </header>
  );
}
