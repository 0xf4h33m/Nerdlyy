'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Route, ArrowRight, Atom, BookOpen, ChevronDown, Code2, DoorOpen, House, Info, ListChecks, LayoutDashboard, LogOut, Medal, Menu, PanelLeftClose, PanelLeftOpen, Settings, ShieldCheck, Sigma, Swords, Trophy, UserRound, UsersRound, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { useLockBodyScroll } from '../../hooks/useLockBodyScroll';
import { cx } from '../../lib/cx';
import { primaryNavigation } from '../../lib/navigation';
import { createSupabaseBrowserClient } from '../../lib/supabase/browser';
import { ButtonLink } from '../ui/Button';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../layout/ThemeToggle';
import { SoundToggle } from '../layout/SoundToggle';
import { playSfx } from '../../lib/audio/sfx';
import { getSubjectForPath, getSubjectSwitchHref, subjectOptions, type SubjectId } from '../../lib/subjectSwitcher';
import styles from './SiteHeader.module.css';

const SIDEBAR_EVENT = 'nerdlyy:sidebar-change';
const SUBJECT_STORAGE_KEY = 'nerdlyy-subject';
const subjectIcons = { physics: Atom, maths: Sigma, computer: Code2 } satisfies Record<SubjectId, typeof Atom>;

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
    avatarUrl: safeAvatarUrl(preferredAvatarUrl !== undefined ? preferredAvatarUrl : (metadata.avatar_url ?? metadata.picture)),
  };
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const sidebarHidden = useSyncExternalStore(subscribeSidebar, getSidebarSnapshot, getServerSidebarSnapshot);
  const [scrolled, setScrolled] = useState(false);
  const [account, setAccount] = useState<Account | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const activeSubject = getSubjectForPath(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const currentUserRef = useRef<User | null>(null);

  useLockBodyScroll(open);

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
        currentUserRef.current = user ?? null;
        setAvatarFailed(false);
        setAccount(user ? accountFrom(user) : null);
        setIsAdmin(false);
        if (user) {
          void syncProfile(user);
          const userId = user.id;
          void fetch('/api/admin/access', { cache: 'no-store' })
            .then(async (response) => response.ok ? await response.json() as { isAdmin?: boolean } : { isAdmin: false })
            .then((result) => {
              if (active && currentUserRef.current?.id === userId) setIsAdmin(result.isAdmin === true);
            })
            .catch(() => {
              if (active && currentUserRef.current?.id === userId) setIsAdmin(false);
            });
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
          setAvatarFailed(false);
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

  // Profile actions live in the top-right account control, not in the sidebar list.
  const navigation = primaryNavigation;
  const navigationIcons = [House, BookOpen, Code2, Swords, Route, ListChecks, UsersRound, Trophy, LayoutDashboard, DoorOpen, Info];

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
          {navigation.map((item, index) => {
            const Icon = navigationIcons[index] ?? BookOpen;
            return (
              <Link
                key={item.to}
                href={item.to}
                className={cx(styles.navLink, isActive(item.to) && styles.navLinkActive)}
                aria-current={isActive(item.to) ? 'page' : undefined}
              >
                <Icon aria-hidden="true" className={styles.navIcon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.sidebarFoot}>
          <span>LEARN · BUILD · EXPLORE</span>
          <span className={styles.sidebarFootMark}>NERDLYY LEARNING SPACE</span>
        </div>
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
              const SubjectIcon = subjectIcons[subject.id];
              const isCurrent = subject.id === activeSubject;

              return isCurrent ? (
                <span
                  key={subject.id}
                  className={cx(styles.subjectOption, styles.subjectOptionActive)}
                  aria-current="page"
                  aria-label={`Current subject: ${subject.fullLabel}`}
                  title={`Current subject: ${subject.fullLabel}`}
                >
                  <SubjectIcon aria-hidden="true" />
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
                  <SubjectIcon aria-hidden="true" />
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
            icon={account ? <ArrowRight aria-hidden="true" /> : undefined}
          >
            {account ? 'Open classroom' : 'Start learning'}
          </ButtonLink>
          <SoundToggle compact />
          <ThemeToggle compact />

          {account ? (
            <div className={styles.account} ref={accountRef}>
              <div className={styles.accountIdentity}>
                <Link
                  href="/profile"
                  className={styles.accountAvatarLink}
                  aria-label="Open your profile"
                  title="Open profile"
                  onClick={() => setAccountOpen(false)}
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
                      <UserRound size={16} aria-hidden="true" />
                    )}
                  </span>
                </Link>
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
                <div id="account-menu" className={styles.accountMenu}>
                  <div className={styles.accountMeta}>
                    <strong>{account.name}</strong>
                    {account.email ? <span>{account.email}</span> : null}
                  </div>
                  <Link href="/achievements" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    <Medal aria-hidden="true" />
                    Achievements
                  </Link>
                  <Link href="/settings" className={styles.menuItem} onClick={() => setAccountOpen(false)}>
                    <Settings aria-hidden="true" />
                    Settings
                  </Link>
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
            <Link href="/signin" className={styles.signIn}>
              Sign in
            </Link>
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
        <div id="mobile-navigation" className={styles.mobilePanel}>
          {account ? (
            <div className={styles.mobileAccount}>
              <Link
                href="/profile"
                className={styles.mobileAvatar}
                aria-label="Open your profile"
                title="Open profile"
                onClick={() => setOpen(false)}
              >
                {account.avatarUrl && !avatarFailed ? (
                  <img
                    className={styles.avatarImage}
                    src={account.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <UserRound size={16} aria-hidden="true" />
                )}
              </Link>
              <div className={styles.mobileIdentity}>
                <strong>{account.name}</strong>
                {account.email ? <span>{account.email}</span> : null}
              </div>
            </div>
          ) : null}

          <nav className={styles.mobileNav} aria-label="Mobile">
            {navigation.map((item, index) => {
              const Icon = navigationIcons[index] ?? BookOpen;
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  ref={index === 0 ? firstLinkRef : undefined}
                  className={cx(styles.mobileLink, isActive(item.to) && styles.mobileLinkActive)}
                  aria-current={isActive(item.to) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <Icon aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className={styles.mobileActions}>
            <SoundToggle />
            <ThemeToggle />
            {account ? (
              <>
              <Link href="/achievements" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                <Medal aria-hidden="true" />
                Achievements
              </Link>
              <Link href="/settings" className={styles.mobileSignIn} onClick={() => setOpen(false)}>
                <Settings aria-hidden="true" />
                Settings
              </Link>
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
