'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowRight, ChevronDown, LogOut, Medal, Menu, PanelLeftClose, PanelLeftOpen, Presentation, Settings, ShieldCheck, UserRound, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { primaryNavigation } from '../../lib/navigation';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { ButtonLink } from '../ui/Button';
import { LearnerAvatar } from '../ui/LearnerAvatar';
import { Logo } from '../ui/Logo';
import { NerdlyyGlyph, type NerdlyyGlyphName } from '../ui/NerdlyyGlyph';
import { ThemeToggle } from '../layout/ThemeToggle';
import { SoundToggle } from '../layout/SoundToggle';
import { playSfx } from '../../lib/audio/sfx';
import { getSubjectForPath, getSubjectSwitchHref, subjectOptions, type SubjectId } from '../../lib/subjectSwitcher';
import styles from './SiteHeader.module.css';

const SIDEBAR_EVENT = 'nerdlyy:sidebar-change';
const SUBJECT_STORAGE_KEY = 'nerdlyy-subject';
const subjectGlyphs: Record<SubjectId, NerdlyyGlyphName> = { physics: 'physics', maths: 'maths', computer: 'computer' };

function subscribeSidebar(onChange: () => void) {
  window.addEventListener(SIDEBAR_EVENT, onChange);
  return () => window.removeEventListener(SIDEBAR_EVENT, onChange);
}

function getSidebarSnapshot(): boolean {
  return document.documentElement.dataset.sidebarHidden === 'true';
}

function getServerSidebarSnapshot(): boolean {
  return false;
}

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

function accountFrom(user: User, preferredName?: string, preferredAvatarUrl?: string | null): Account {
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
    avatarUrl: safeAvatarUrl(preferredAvatarUrl || metadata.avatar_url || metadata.picture),
  };
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const sidebarHidden = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, getServerSidebarSnapshot);
  const [scrolled, setScrolled] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const activeSubject = getSubjectForPath(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const mobilePanelRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const currentUserRef = useRef<User | null>(null);
  const adminProbeUserRef = useRef<string>('');

  useLockBodyScroll(open);

  // The landing page collapses the nav rail by default so it does not compete
  // with the hero and course cards; a stored preference always wins.
  useEffect(() => {
    let stored: string | null;
    try {
      stored = window.localStorage.getItem('nerdlyy-sidebar-hidden');
    } catch {
      stored = null;
    }
    if (stored !== null) return;
    const root = document.documentElement;
    if (pathname === '/') root.dataset.sidebarHidden = 'true';
    else delete root.dataset.sidebarHidden;
  }, [pathname]);

  const toggleSidebar = () => {
    const next = !sidebarHidden;
    const root = document.documentElement;
    if (next) root.dataset.sidebarHidden = 'true';
    else delete root.dataset.sidebarHidden;
    try {
      window.localStorage.setItem('nerdlyy-sidebar-hidden', next ? 'true' : 'false');
    } catch {
      // The current-tab layout still updates if storage is unavailable.
    }
    playSfx('buttonPress', 0.14);
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  };

  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;

    let active = true;
    let authEventSeen = false;

    const syncProfile = async (user: User) => {
      try {
        const res = await fetch('/api/profile', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const body = (await res.json()) as { profile?: { display_name?: string; avatar_url?: string | null } };
        const savedName = body.profile?.display_name?.trim();
        if (active && body.profile) {
          setAccount(accountFrom(user, savedName || undefined, body.profile.avatar_url));
        }
      } catch {
        // Metadata fallback is already displayed.
      }
    };

    try {
      const supabase = createSupabaseBrowserClient();
      const apply = (user: User | null | undefined) => {
        if (!active) return;
        const previousUserId = currentUserRef.current?.id ?? '';
        currentUserRef.current = user ?? null;
        setAccount(user ? accountFrom(user) : null);
        if (user) {
          if (previousUserId !== user.id) void syncProfile(user);
          const userId = user.id;
          if (adminProbeUserRef.current !== userId) {
            adminProbeUserRef.current = userId;
            setIsAdmin(false);
            void fetch('/api/admin/access', { cache: 'no-store' })
            .then(async (response) => response.ok ? await response.json() as { isAdmin?: boolean } : { isAdmin: false })
            .then((result) => {
              if (active && currentUserRef.current?.id === userId) setIsAdmin(result.isAdmin === true);
            })
            .catch(() => {
              if (active && currentUserRef.current?.id === userId) setIsAdmin(false);
            });
          }
        } else {
          adminProbeUserRef.current = '';
          setIsAdmin(false);
        }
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
        const detail = (event as CustomEvent<{ displayName?: string; avatarUrl?: string | null }>).detail;
        const user = currentUserRef.current;
        if (user && active) {
          setAccount(accountFrom(user, detail?.displayName, detail?.avatarUrl));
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
    if (!activeSubject) return;
    try {
      window.localStorage.setItem(SUBJECT_STORAGE_KEY, activeSubject);
    } catch {
      // Subject switching still works when storage is unavailable.
    }
  }, [activeSubject]);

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
        event.preventDefault();
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key !== 'Tab') return;
      const panel = mobilePanelRef.current;
      if (!panel) return;

      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable.item(0);
      const last = focusable.item(focusable.length - 1);
      if (!first || !last) return;

      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (mobilePanelRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onResize = () => {
      if (window.innerWidth >= 920) setOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('resize', onResize);
    };
  }, [open]);

  const isActive = (to: string) => {
    if (to === '/') return pathname === '/';
    if (to.startsWith('/#')) return pathname === '/';
    return pathname === to;
  };

  // Profile actions live in the top-right account control, not in the sidebar list.
  const navigation = primaryNavigation;
  const navigationGlyphs: NerdlyyGlyphName[] = ['home', 'subjects', 'ide', 'arena', 'paths', 'focus', 'practice', 'connect', 'leaderboard', 'dashboard', 'classroom', 'about'];
  const navigationGroups = [
    { label: 'LEARN', indexes: [0, 1, 2] },
    { label: 'NERDLYY SPECIALS', indexes: [4, 5, 7] },
    { label: 'PRACTICE', indexes: [3, 6] },
    { label: 'COMMUNITY', indexes: [8] },
    { label: 'MORE', indexes: [9, 10, 11] },
  ];

  const switchSubject = (target: SubjectId) => {
    const destination = getSubjectSwitchHref(pathname, target);
    if (!destination) return;

    try {
      window.localStorage.setItem(SUBJECT_STORAGE_KEY, target);
    } catch {
      // Navigation does not depend on local storage.
    }

    setOpen(false);
    setAccountOpen(false);
    router.push(destination);
  };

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
      <aside
        className={styles.sidebar}
        aria-label="Nerdlyy navigation"
        aria-hidden={sidebarHidden}
        inert={sidebarHidden}
      >
        <Logo className={styles.sidebarLogo} onClick={() => setOpen(false)} />

        <nav className={styles.desktopNav} aria-label="Primary">
          {navigationGroups.map((group) => (
            <div className={styles.navGroup} key={group.label}>
              <span className={styles.navGroupLabel}>{group.label}</span>
              {group.indexes.map((index) => {
                const item = navigation[index];
                if (!item) return null;
                const glyph = navigationGlyphs[index] ?? 'subjects';
                const active = isActive(item.to);
                return (
                  <Link
                    key={item.to}
                    href={item.to}
                    className={cx(styles.navLink, active && styles.navLinkActive)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <NerdlyyGlyph name={glyph} className={styles.navIcon} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

      </aside>

      <div className={styles.topbar}>
        <button
          type="button"
          className={styles.sidebarToggle}
          onClick={toggleSidebar}
          aria-label={sidebarHidden ? 'Show navigation sidebar' : 'Hide navigation sidebar'}
          aria-pressed={sidebarHidden}
          title={sidebarHidden ? 'Show navigation' : 'Hide navigation'}
        >
          {sidebarHidden ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
        </button>
        <Logo className={styles.mobileBrand} onClick={() => setOpen(false)} />

        {activeSubject ? (
          <div className={styles.subjectSwitcher} role="group" aria-label="Switch subject">
            {subjectOptions.map((subject) => {
              const subjectGlyph = subjectGlyphs[subject.id];
              const isCurrent = subject.id === activeSubject;

              return isCurrent ? (
                <span
                  key={subject.id}
                  className={cx(styles.subjectOption, styles.subjectOptionActive)}
                  aria-current="page"
                  aria-label={`Current subject: ${subject.fullLabel}`}
                  title={`Current subject: ${subject.fullLabel}`}
                >
                  <NerdlyyGlyph name={subjectGlyph} />
                  <span className={styles.subjectOptionLabel}>{subject.label}</span>
                  <span className={styles.subjectOptionShort}>{subject.shortLabel}</span>
                </span>
              ) : (
                <button
                  key={subject.id}
                  type="button"
                  className={styles.subjectOption}
                  onClick={() => switchSubject(subject.id)}
                  aria-label={`Switch to ${subject.fullLabel}`}
                  title={`Switch to ${subject.fullLabel}`}
                >
                  <NerdlyyGlyph name={subjectGlyph} />
                  <span className={styles.subjectOptionLabel}>{subject.label}</span>
                  <span className={styles.subjectOptionShort}>{subject.shortLabel}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div className={styles.actions}>
          <ButtonLink
            to="/classroom"
            size="md"
            variant="secondary"
            icon={account ? <ArrowRight aria-hidden="true" /> : undefined}
          >
            {account ? 'Open classroom' : 'Start learning'}
          </ButtonLink>
          <SoundToggle compact />
          <ThemeToggle compact />

          {account ? (
            <div className={styles.account} ref={accountRef}>
              <div className={styles.accountIdentity}>
                <div className={styles.accountAvatar} aria-hidden="true">
                  <LearnerAvatar className={styles.avatar} name={account.name} src={account.avatarUrl} size={36} />
                </div>
                <button
                  ref={accountButtonRef}
                  type="button"
                  className={styles.accountButton}
                  aria-expanded={accountOpen}
                  aria-controls="account-menu"
                  onClick={() => setAccountOpen((value) => !value)}
                >
                  <span className={styles.accountName}>{account.name}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cx(styles.chevron, accountOpen && styles.chevronOpen)}
                  />
                </button>
              </div>

              {accountOpen && (
                <div id="account-menu" className={cx(styles.accountMenu, 'nerdlyy-motion-dropdown-fade-slide-down')}>
                  <div className={styles.accountMeta}>
                    <strong>{account.name}</strong>
                    {account.email ? <span>{account.email}</span> : null}
                  </div>
                  <Link href="/profile" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    <UserRound aria-hidden="true" />
                    Profile
                  </Link>
                  <Link href="/achievements" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    <Medal aria-hidden="true" />
                    Achievements
                  </Link>
                  <Link href="/settings" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    <Settings aria-hidden="true" />
                    Settings
                  </Link>
                  {isAdmin ? (
                    <Link href="/presentation" className={cx(styles.menuItem, styles.menuPresentation)} onClick={() => setAccountOpen(false)}>
                      <Presentation aria-hidden="true" />
                      Presentation
                      <span className={styles.menuBadge}>Deck</span>
                    </Link>
                  ) : null}
                  {isAdmin ? (
                    <Link href="/admin" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                      <ShieldCheck aria-hidden="true" />
                      Admin dashboard
                    </Link>
                  ) : null}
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
            <div className={styles.authActions}>
              <Link href="/signin" className={styles.signIn}>
                Sign in
              </Link>
              <Link href="/signup" className={styles.signUp}>
                Create account
              </Link>
            </div>
          )}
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
        <div
          id="mobile-navigation"
          ref={mobilePanelRef}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          className={cx(styles.mobilePanel, 'nerdlyy-motion-dropdown-fade-slide-down')}
        >
          {account ? (
            <div className={styles.mobileAccount}>
              <div className={styles.mobileAvatar} aria-hidden="true">
                <LearnerAvatar name={account.name} src={account.avatarUrl} size={40} />
              </div>
              <div className={styles.mobileIdentity}>
                <strong>{account.name}</strong>
                {account.email ? <span>{account.email}</span> : null}
              </div>
            </div>
          ) : null}

          <nav className={styles.mobileNav} aria-label="Mobile">
            {navigationGroups.map((group) => (
              <div className={styles.navGroup} key={group.label}>
                <span className={styles.navGroupLabel}>{group.label}</span>
                {group.indexes.map((index) => {
                  const item = navigation[index];
                  if (!item) return null;
                  const glyph = navigationGlyphs[index] ?? 'subjects';
                  const active = isActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      ref={index === 0 ? firstLinkRef : undefined}
                      className={cx(styles.mobileLink, active && styles.mobileLinkActive)}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <NerdlyyGlyph name={glyph} className={styles.navIcon} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className={styles.mobileActions}>
            <SoundToggle />
            <ThemeToggle />
            {account ? (
              <>
              <Link href="/profile" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                <UserRound aria-hidden="true" />
                Profile
              </Link>
              <Link href="/achievements" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                <Medal aria-hidden="true" />
                Achievements
              </Link>
              <Link href="/settings" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                <Settings aria-hidden="true" />
                Settings
              </Link>
              {isAdmin ? (
                <Link href="/presentation" className={cx(styles.mobileSignIn, styles.mobilePresentation)} onClick={() => setOpen(false)}>
                  <Presentation aria-hidden="true" />
                  Presentation
                </Link>
              ) : null}
              {isAdmin ? (
                <Link href="/admin" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                  <ShieldCheck aria-hidden="true" />
                  Admin dashboard
                </Link>
              ) : null}
              <button
                type="button"
                className={styles.mobileSignIn}
                onClick={signOut}
                disabled={signingOut}
              >
                {signingOut ? 'Signing out…' : 'Sign out'}
              </button>
              </>
            ) : (
              <>
                <Link href="/signin" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                  Sign in
                </Link>
                <Link href="/signup" className={cx(styles.mobileSignIn, styles.mobileSignUp)} onClick={() => setOpen(false)}>
                  Create account
                </Link>
              </>
            )}
            <ButtonLink
              to="/classroom"
              size="lg"
              variant="secondary"
              icon={<ArrowRight aria-hidden="true" />}
              onClick={() => setOpen(false)}
            >
              {account ? 'Open classroom' : 'Start learning'}
            </ButtonLink>
          </div>

          <p className={styles.mobileNote}>Teacher is ready for your questions.</p>
        </div>
      ) : null}
    </header>
  );
}
