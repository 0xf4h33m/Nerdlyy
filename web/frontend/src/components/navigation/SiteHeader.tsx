'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, LogOut, Menu, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { primaryNavigation } from '../../lib/navigation';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { ButtonLink } from '../ui/Button';
import { Logo } from '../ui/Logo';
import styles from './SiteHeader.module.css';

type Account = {
  name: string;
  email: string;
  initial: string;
  avatarUrl: string;
};

function safeAvatarUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function accountFrom(user: User, preferredName?: string): Account {
  const metadata = user.user_metadata ?? {};
  const candidates = [
    preferredName,
    metadata.display_name,
    metadata.full_name,
    metadata.name,
    metadata.given_name,
  ];
  const chosen = candidates.find(
    (value): value is string => typeof value === 'string' && value.trim().length > 0,
  );
  const source = chosen?.trim() || user.email?.split('@')[0] || 'Learner';
  const cleaned = source.replace(/[._-]+/g, ' ').trim();
  const first = cleaned.split(/\s+/).filter(Boolean)[0] ?? 'Learner';
  const name = first.charAt(0).toUpperCase() + first.slice(1);

  return {
    name,
    email: user.email ?? '',
    initial: name.charAt(0).toUpperCase(),
    avatarUrl: safeAvatarUrl(metadata.avatar_url ?? metadata.picture),
  };
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const currentUserRef = useRef<User | null>(null);

  useLockBodyScroll(open);

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;

    let active = true;
    let authEventSeen = false;

    const syncProfileName = async (user: User) => {
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const body = (await res.json()) as { profile?: { display_name?: string } };
        const savedName = body.profile?.display_name?.trim();
        if (savedName && active) {
          setAccount(accountFrom(user, savedName));
        }
      } catch {
        // Metadata fallback is already displayed.
      }
    };

    try {
      const supabase = createSupabaseBrowserClient();
      const apply = (user: User | null | undefined) => {
        if (!active) return;
        currentUserRef.current = user ?? null;
        setAvatarFailed(false);
        setAccount(user ? accountFrom(user) : null);
        if (user) void syncProfileName(user);
      };

      void supabase.auth.getSession().then(({ data }) => {
        if (!authEventSeen) apply(data.session?.user);
      });

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        authEventSeen = true;
        apply(session?.user);
      });

      const onProfileUpdated = (event: Event) => {
        const detail = (event as CustomEvent<{ displayName?: string }>).detail;
        const user = currentUserRef.current;
        if (user && active) {
          setAccount(accountFrom(user, detail?.displayName));
        }
      };
      window.addEventListener('nerdlyy:profile-updated', onProfileUpdated);

      return () => {
        active = false;
        subscription.unsubscribe();
        window.removeEventListener('nerdlyy:profile-updated', onProfileUpdated);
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
    if (!accountOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setAccountOpen(false);
      accountButtonRef.current?.focus();
    };

    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [accountOpen]);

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

  const navigation = account
    ? [...primaryNavigation, { label: 'Profile', to: '/profile' }]
    : primaryNavigation;

  const signOut = async () => {
    if (signingOut) return;
    setSigningOut(true);

    try {
      await createSupabaseBrowserClient().auth.signOut();
    } catch {
      // supabase-js clears the local session even when the network call fails.
    }

    setAccount(null);
    setAccountOpen(false);
    setOpen(false);
    setSigningOut(false);
    router.push('/');
    router.refresh();
  };

  const toggleMobileMenu = () => {
    setAccountOpen(false);
    setOpen((value) => !value);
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
          {account ? (
            <div className={styles.account} ref={accountRef}>
              <button
                ref={accountButtonRef}
                type="button"
                className={styles.accountButton}
                aria-expanded={accountOpen}
                aria-controls="account-menu"
                onClick={() => setAccountOpen((value) => !value)}
              >
                <span className={styles.avatar} aria-hidden="true">
                  {account.avatarUrl && !avatarFailed ? (
                    <img
                      className={styles.avatarImage}
                      src={account.avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                    />
                  ) : (
                    account.initial
                  )}
                </span>
                <span className={styles.accountName}>{account.name}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cx(styles.chevron, accountOpen && styles.chevronOpen)}
                />
              </button>

              {accountOpen && (
                <div id="account-menu" className={styles.accountMenu}>
                  <div className={styles.accountMeta}>
                    <strong>{account.name}</strong>
                    {account.email ? <span>{account.email}</span> : null}
                  </div>
                  <Link href="/classroom" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    Classroom
                  </Link>
                  <Link href="/dashboard" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    Dashboard
                  </Link>
                  <Link href="/profile" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    Profile
                  </Link>
                  <button
                    type="button"
                    className={cx(styles.menuItem, styles.menuSignOut)}
                    onClick={signOut}
                    disabled={signingOut}
                  >
                    <LogOut aria-hidden="true" />
                    {signingOut ? 'Signing out…' : 'Sign out'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/signin" className={styles.signIn}>
              Sign in
            </Link>
          )}

          <ButtonLink
            to="/classroom"
            size="md"
            icon={account ? <ArrowRight aria-hidden="true" /> : undefined}
          >
            {account ? 'Open classroom' : 'Start learning'}
          </ButtonLink>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className={styles.menuButton}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={toggleMobileMenu}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {open ? (
        <div id="mobile-navigation" className={styles.mobilePanel}>
          {account ? (
            <div className={styles.mobileAccount}>
              <span className={styles.mobileAvatar} aria-hidden="true">
                {account.avatarUrl && !avatarFailed ? (
                  <img
                    className={styles.avatarImage}
                    src={account.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  account.initial
                )}
              </span>
              <div className={styles.mobileIdentity}>
                <strong>{account.name}</strong>
                {account.email ? <span>{account.email}</span> : null}
              </div>
            </div>
          ) : null}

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
            {account ? (
              <button
                type="button"
                className={styles.mobileSignIn}
                onClick={signOut}
                disabled={signingOut}
              >
                {signingOut ? 'Signing out…' : 'Sign out'}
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
              {account ? 'Open classroom' : 'Start learning'}
            </ButtonLink>
          </div>

          <p className={styles.mobileNote}>NOVA is ready for your questions.</p>
        </div>
      ) : null}
    </header>
  );
}
