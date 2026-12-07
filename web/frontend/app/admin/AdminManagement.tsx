'use client';

import { LearnerAvatar } from '../../src/components/ui/LearnerAvatar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, Ban, CheckCircle2, ChevronLeft, ChevronRight, Crown, Download,
  Eye, KeyRound, LoaderCircle, RefreshCw, Search, Shield, ShieldOff,
  Users, XCircle,
} from 'lucide-react';
import styles from './admin.module.css';

type AdminUser = {
  id: string;
  email: string | null;
  displayName: string;
  avatarUrl: string | null;
  gradeLevel: string | null;
  preferredLanguage: string | null;
  profileUpdatedAt: string | null;
  phone: string | null;
  phoneConfirmedAt: string | null;
  authProviders: string[];
  createdAt: string;
  lastSignInAt: string | null;
  emailConfirmedAt: string | null;
  bannedUntil: string | null;
  banned: boolean;
  isAdmin: boolean;
  aiRequests24h: number;
  learningSessions?: number;
  testsSubmitted?: number;
  averageTestScore?: number | null;
  connectMessages?: number;
  profileBio?: string | null;
};

type UserDossier = {
  id: string; email: string | null; phone: string | null; createdAt: string; updatedAt: string | null;
  lastSignInAt: string | null; emailConfirmedAt: string | null; phoneConfirmedAt: string | null;
  confirmedAt: string | null; bannedUntil: string | null; isBanned: boolean; isAdmin: boolean;
  authProviders: string[]; profile: Record<string, unknown>; publicMetadata: Record<string, unknown>;
  activity: Record<string, number | string | null>;
  adminAudit: Array<{ id: number; actorEmail: string | null; action: string; metadata: Record<string, unknown>; createdAt: string }>;
  asOf: string;
};

type AuditRow = {
  id: number;
  actorEmail: string | null;
  targetEmail: string | null;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

type GuestAiPolicy = {
  enabled: boolean;
  requestsPerMinute: number;
  requestsPerDay: number;
  updatedAt?: string | null;
};

type ConsoleData = {
  users: AdminUser[];
  totalUsers: number;
  limit: number;
  offset: number;
  admins: string[];
  auditLog: AuditRow[];
  guestAiPolicy: GuestAiPolicy | null;
  asOf: string;
  stats?: { total: number; active7d: number; suspended: number; verified: number; unverified: number; new7d: number; profilesComplete: number };
};

type DirectoryFilters = { status: 'all' | 'active' | 'suspended'; role: 'all' | 'admin' | 'learner'; verification: 'all' | 'verified' | 'unverified'; provider: 'all' | 'google' | 'email' | 'github' | 'apple'; sort: 'newest' | 'oldest' | 'recent' | 'ai' };

const PAGE_SIZE = 25;
const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function when(value: string | null) {
  if (!value) return 'Never';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : dateFormat.format(date);
}

function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value);
  if (/^\s*[=+\-@]/u.test(text)) text = "'" + text;
  return '"' + text.replace(/"/gu, '""') + '"';
}

function downloadCsv(filename: string, headers: string[], rows: unknown[][]) {
  const contents = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF', contents], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function actionLabel(value: string) {
  return value.replace(/[._]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function AdminManagement({ currentAdminEmail, currentUserId, view }: {
  currentAdminEmail: string;
  currentUserId: string;
  view: 'users' | 'ai' | 'access' | 'arena' | 'audit';
}) {
  const [data, setData] = useState<ConsoleData | null>(null);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<DirectoryFilters>({ status: 'all', role: 'all', verification: 'all', provider: 'all', sort: 'newest' });
  const [offset, setOffset] = useState(0);
  const [adminEmail, setAdminEmail] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [banDuration, setBanDuration] = useState('168');
  const [guestAiEnabled, setGuestAiEnabled] = useState(true);
  const [guestAiPerMinute, setGuestAiPerMinute] = useState(6);
  const [guestAiPerDay, setGuestAiPerDay] = useState(30);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDossier, setUserDossier] = useState<UserDossier | null>(null);
  const [dossierLoading, setDossierLoading] = useState(false);
  const [dossierError, setDossierError] = useState<string | null>(null);
  const loadSequenceRef = useRef(0);
  const dossierPanelRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async (nextOffset = offset, nextQuery = query) => {
    // Request sequencing: a slow response for an older filter used to resolve
    // after a newer one and overwrite the fresh directory with stale rows.
    const requestId = ++loadSequenceRef.current;
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: nextQuery, limit: String(PAGE_SIZE), offset: String(nextOffset) });
      if (view === 'users') {
        Object.entries(filters).forEach(([key, value]) => params.set(key, value));
        const response = await fetch('/api/admin/users?' + params.toString(), { cache: 'no-store' });
        const body = await response.json() as { directory?: ConsoleData; error?: string };
        if (!response.ok || !body.directory) throw new Error(body.error || 'Could not load the user directory.');
        if (requestId !== loadSequenceRef.current) return;
        setData({ ...body.directory, admins: [], auditLog: [], guestAiPolicy: null });
      } else {
        const response = await fetch('/api/admin/console?' + params.toString(), { cache: 'no-store' });
        const body = await response.json() as { console?: ConsoleData; error?: string };
        if (!response.ok || !body.console) throw new Error(body.error || 'Could not load administrator data.');
        if (requestId !== loadSequenceRef.current) return;
        setData(body.console);
        if (body.console.guestAiPolicy) {
          setGuestAiEnabled(body.console.guestAiPolicy.enabled);
          setGuestAiPerMinute(body.console.guestAiPolicy.requestsPerMinute);
          setGuestAiPerDay(body.console.guestAiPolicy.requestsPerDay);
        }
      }
      if (requestId !== loadSequenceRef.current) return;
      setNotice((current) => current?.kind === 'error' ? null : current);
    } catch (error) {
      if (requestId === loadSequenceRef.current) {
        setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not load administrator data.' });
      }
    } finally {
      if (requestId === loadSequenceRef.current) setLoading(false);
    }
  }, [offset, query, filters, view]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(offset, query); }, 0);
    return () => window.clearTimeout(timer);
  }, [load, offset, query]);

  const runAction = useCallback(async (
    action: string,
    payload: Record<string, string | number | boolean>,
    success: string,
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const response = await fetch('/api/admin/console', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || 'Administrator action failed.');
      setNotice({ kind: 'success', text: success });
      await load(offset, query);
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Administrator action failed.' });
    } finally {
      setBusy(false);
    }
  }, [load, offset, query]);

  const exportUsers = () => {
    if (!data?.users.length) return;
    downloadCsv('nerdlyy-users-page-' + currentPage + '.csv',
      ['display_name', 'email', 'user_id', 'phone', 'auth_providers', 'grade_level', 'preferred_language', 'avatar_url', 'created_at', 'last_sign_in_at', 'email_confirmed_at', 'phone_confirmed_at', 'banned_until', 'is_admin', 'ai_requests_24h', 'learning_sessions', 'tests_submitted', 'average_test_score', 'connect_messages'],
      data.users.map((user) => [
        user.displayName, user.email, user.id, user.phone, user.authProviders.join('|'),
        user.gradeLevel, user.preferredLanguage, user.avatarUrl, user.createdAt,
        user.lastSignInAt, user.emailConfirmedAt, user.phoneConfirmedAt,
        user.bannedUntil, user.isAdmin, user.aiRequests24h, user.learningSessions ?? '', user.testsSubmitted ?? '', user.averageTestScore ?? '', user.connectMessages ?? '',
      ]));
  };

  const exportAudit = () => {
    if (!data?.auditLog.length) return;
    downloadCsv('nerdlyy-admin-audit-latest-30.csv',
      ['created_at', 'actor_email', 'target_email', 'action', 'metadata'],
      data.auditLog.map((row) => [
        row.createdAt, row.actorEmail, row.targetEmail, row.action, JSON.stringify(row.metadata),
      ]));
  };

  const saveGuestAiPolicy = () => {
    if (!Number.isInteger(guestAiPerMinute) || !Number.isInteger(guestAiPerDay)
      || guestAiPerMinute < 1 || guestAiPerMinute > 60
      || guestAiPerDay < 1 || guestAiPerDay > 1000
      || guestAiPerMinute > guestAiPerDay) {
      setNotice({ kind: 'error', text: 'Use 1–60 requests per minute and 1–1,000 per day; the minute limit cannot exceed the daily limit.' });
      return;
    }
    if (!guestAiEnabled && !window.confirm('Disable AI for every guest visitor? Signed-in learners will not be affected.')) return;
    void runAction('update-guest-ai-policy', {
      enabled: guestAiEnabled,
      requestsPerMinute: guestAiPerMinute,
      requestsPerDay: guestAiPerDay,
    }, 'Guest AI policy updated.');
  };

  const selectedUser = useMemo(
    () => data?.users.find((user) => user.id === selectedUserId) ?? null,
    [data?.users, selectedUserId],
  );

  // Dossier dialog: move focus into the panel on open and keep Tab cycling
  // inside it (the old modal left keyboard focus behind the overlay).
  useEffect(() => {
    if (!selectedUser) return;
    const panel = dossierPanelRef.current;
    if (!panel) return;
    panel.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusables = panel.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
      if (!focusables.length) return;
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedUser]);

  useEffect(() => {
    if (!selectedUserId) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelectedUserId(null);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedUserId]);
  const totalPages = Math.max(1, Math.ceil((data?.totalUsers ?? 0) / PAGE_SIZE));
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;
  const pageRange = useMemo(() => {
    if (!data || data.totalUsers === 0) return '0 users';
    return (offset + 1) + '–' + Math.min(offset + PAGE_SIZE, data.totalUsers) + ' of ' + data.totalUsers;
  }, [data, offset]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = queryInput.trim().slice(0, 100);
    setQuery(next);
    setOffset(0);
  }

  function suspend(user: AdminUser) {
    if (!window.confirm('Suspend sign-in for ' + (user.email || user.id) + '?')) return;
    void runAction('suspend', { userId: user.id, hours: Number(banDuration) }, 'Account suspended.');
  }

  function reinstate(user: AdminUser) {
    if (!window.confirm('Reinstate ' + (user.email || user.id) + '?')) return;
    void runAction('reinstate', { userId: user.id }, 'Account reinstated.');
  }

  function resetQuota(user: AdminUser) {
    if (!window.confirm('Reset AI usage history for ' + (user.email || user.id) + '?')) return;
    void runAction('reset-ai-quota', { userId: user.id }, 'AI quota history reset.');
  }

  async function toggleUserDetails(user: AdminUser) {
    if (selectedUserId === user.id) {
      setSelectedUserId(null);
      setUserDossier(null);
      setDossierError(null);
      return;
    }
    setSelectedUserId(user.id);
    setUserDossier(null);
    setDossierError(null);
    setDossierLoading(true);
    try {
      const response = await fetch('/api/admin/users/' + encodeURIComponent(user.id), { cache: 'no-store' });
      const body = await response.json() as { user?: UserDossier; error?: string };
      if (!response.ok || !body.user) throw new Error(body.error || 'Could not load this user dossier.');
      setUserDossier(body.user);
    } catch (error) {
      setDossierError(error instanceof Error ? error.message : 'Could not load this user dossier.');
    } finally {
      setDossierLoading(false);
    }
  }

  function exportUserDossier() {
    if (!userDossier) return;
    const contents = JSON.stringify({
      account: {
        id: userDossier.id, email: userDossier.email, phone: userDossier.phone,
        createdAt: userDossier.createdAt, updatedAt: userDossier.updatedAt,
        lastSignInAt: userDossier.lastSignInAt, emailConfirmedAt: userDossier.emailConfirmedAt,
        phoneConfirmedAt: userDossier.phoneConfirmedAt, bannedUntil: userDossier.bannedUntil,
        isBanned: userDossier.isBanned, isAdmin: userDossier.isAdmin,
        authProviders: userDossier.authProviders,
      },
      profile: userDossier.publicMetadata,
      activity: userDossier.activity,
      adminAudit: userDossier.adminAudit,
      generatedAt: userDossier.asOf,
    }, null, 2);
    const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'nerdlyy-user-' + userDossier.id.slice(0, 8) + '-dossier.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function deleteUser(user: AdminUser) {
    if (!user.email) return;
    const confirmation = window.prompt('Permanently delete this account and its learner data? Type the exact email to confirm:\n\n' + user.email);
    if (confirmation !== user.email) return;
    void runAction('delete-user', { userId: user.id, confirmEmail: confirmation }, 'Account and linked learner data permanently deleted.');
  }

  return (
    <section className={styles.management} aria-label="Administrator management console">
      <div className={styles.managementHeader}>
        <div>
          <span className={styles.eyebrow}>CONTROL CENTER</span>
          <h2>{({ users: 'User management', ai: 'AI abuse controls', access: 'Administrator access', arena: 'Arena moderation', audit: 'Administrator audit log' })[view]}</h2>
          <p>{({ users: 'Search learner accounts, inspect activity and manage account access.', ai: 'Control guest AI access and usage limits.', access: 'Manage the protected administrator allowlist.', arena: 'Moderate live Arena rooms with server-authorized actions.', audit: 'Review and export the administrator action trail.' })[view]}</p>
        </div>
        <div className={styles.managementHeaderActions}>
          {view === 'users' && <button className={styles.refreshButton} type="button" onClick={exportUsers} disabled={!data?.users.length || loading || busy}>
            <Download size={15} /> Export page
          </button>}
          <button className={styles.refreshButton} type="button" onClick={() => void load()} disabled={loading || busy}>
            {loading ? <LoaderCircle size={15} className={styles.spin} /> : <RefreshCw size={15} />}
            Refresh
          </button>
        </div>
      </div>

      {notice && (
        <div className={notice.kind === 'success' ? styles.successNotice : styles.errorNotice} role="status">
          {notice.kind === 'success' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          <span>{notice.text}</span>
          <button type="button" aria-label="Dismiss notification" onClick={() => setNotice(null)}><XCircle size={15} /></button>
        </div>
      )}

      {view === 'users' && (
      <section className={styles.consoleSection} id="user-directory">
        <div className={styles.consoleSectionHeader}>
          <div><span className={styles.eyebrow}>IDENTITY & ACCESS</span><h3>User directory</h3></div>
          <span className={styles.totalPill}><Users size={14} /> {data?.totalUsers ?? '—'} accounts</span>
        </div>
        {data?.stats && <div className={styles.directoryStats}><div><span>Total accounts</span><strong>{data.stats.total.toLocaleString()}</strong></div><div><span>Active · 7 days</span><strong>{data.stats.active7d.toLocaleString()}</strong></div><div><span>Verified email</span><strong>{data.stats.verified.toLocaleString()}</strong></div><div><span>Unverified</span><strong>{data.stats.unverified.toLocaleString()}</strong></div><div><span>Suspended</span><strong>{data.stats.suspended.toLocaleString()}</strong></div><div><span>Complete profiles</span><strong>{data.stats.profilesComplete.toLocaleString()}</strong></div><div><span>New · 7 days</span><strong>{data.stats.new7d.toLocaleString()}</strong></div></div>}
        <form className={styles.searchForm} onSubmit={submitSearch}>
          <label className={styles.searchBox}>
            <Search size={17} />
            <input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Search by name, email, user ID or grade" maxLength={100} />
          </label>
          <button className={styles.primaryAction} type="submit" disabled={loading || busy}>Search users</button>
          {query && <button className={styles.secondaryAction} type="button" onClick={() => { setQueryInput(''); setQuery(''); setOffset(0); }}>Clear search</button>}
        </form>
        <div className={styles.directoryFilters}>
          <label>Status<select value={filters.status} onChange={(event) => { setFilters((f) => ({ ...f, status: event.target.value as DirectoryFilters['status'] })); setOffset(0); }}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label>
          <label>Account type<select value={filters.role} onChange={(event) => { setFilters((f) => ({ ...f, role: event.target.value as DirectoryFilters['role'] })); setOffset(0); }}><option value="all">All accounts</option><option value="learner">Learners</option><option value="admin">Administrators</option></select></label>
          <label>Email verification<select value={filters.verification} onChange={(event) => { setFilters((f) => ({ ...f, verification: event.target.value as DirectoryFilters['verification'] })); setOffset(0); }}><option value="all">Any verification</option><option value="verified">Verified</option><option value="unverified">Unverified</option></select></label>
          <label>Provider<select value={filters.provider} onChange={(event) => { setFilters((f) => ({ ...f, provider: event.target.value as DirectoryFilters['provider'] })); setOffset(0); }}><option value="all">Any provider</option><option value="google">Google</option><option value="email">Email</option><option value="github">GitHub</option><option value="apple">Apple</option></select></label>
          <label>Sort by<select value={filters.sort} onChange={(event) => { setFilters((f) => ({ ...f, sort: event.target.value as DirectoryFilters['sort'] })); setOffset(0); }}><option value="newest">Newest joined</option><option value="oldest">Oldest joined</option><option value="recent">Recently active</option><option value="ai">Most AI usage</option></select></label>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.userTable}>
            <thead><tr><th>Account</th><th>Profile</th><th>Status</th><th>Learning</th><th>AI · 24h</th><th>Last sign-in</th><th>Actions</th></tr></thead>
            <tbody>
              {data?.users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className={styles.userIdentity}>
                      <LearnerAvatar className={styles.userAvatar} name={user.displayName || user.email || 'Nerdlyy learner'} src={user.avatarUrl} size={40} />
                      <div className={styles.userIdentityCopy}>
                        <strong className={styles.userDisplayName}>{user.displayName || 'Learner'}</strong>
                        <span className={styles.userEmail}>{user.email || 'No email'}</span>
                        <span className={styles.userMeta}>{user.id.slice(0, 8)}… · joined {when(user.createdAt)}</span>
                      </div>
                    </div>
                  </td>
                  <td><div className={styles.profileCell}><strong>{user.gradeLevel || 'Level not set'}</strong><span>{user.preferredLanguage || 'Language not set'}</span><small>{user.emailConfirmedAt ? 'Email verified' : 'Email unverified'}</small></div></td>
                  <td>
                    <div className={styles.statusStack}>
                      <span className={user.banned ? styles.statusSuspended : styles.statusActive}>{user.banned ? 'Suspended' : 'Active'}</span>
                      {user.isAdmin && <span className={styles.adminStatus}><Crown size={12} /> Admin</span>}
                    </div>
                  </td>
                  <td><div className={styles.profileCell}><strong>{user.learningSessions ?? 0} sessions</strong><span>{user.testsSubmitted ?? 0} tests submitted</span><small>{user.averageTestScore == null ? 'No test score' : 'Average ' + user.averageTestScore + '%'}</small></div></td>
                  <td><strong className={styles.quotaNumber}>{user.aiRequests24h}</strong><span className={styles.userMeta}>requests</span></td>
                  <td><span className={styles.lastSeen}>{when(user.lastSignInAt)}</span></td>
                  <td>
                    <div className={styles.userActions}>
                      {!user.isAdmin && user.id !== currentUserId && (
                        user.banned
                          ? <button type="button" className={styles.actionButton} onClick={() => reinstate(user)} disabled={busy}><ShieldCheckIcon /> Reinstate</button>
                          : <button type="button" className={styles.dangerAction} onClick={() => suspend(user)} disabled={busy}><Ban size={13} /> Suspend</button>
                      )}
                      <button type="button" className={styles.actionButton} onClick={() => resetQuota(user)} disabled={busy}><RefreshCw size={13} /> Reset AI</button>
                      <button type="button" className={styles.actionButton} onClick={() => void toggleUserDetails(user)} aria-expanded={selectedUserId === user.id}>
                        <Eye size={13} /> {selectedUserId === user.id ? 'Hide' : 'Details'}
                      </button>
                      {!user.isAdmin && user.id !== currentUserId && user.email && <button type="button" className={styles.dangerAction} onClick={() => deleteUser(user)} disabled={busy}>Delete</button>}
                    </div>
                  </td>
                </tr>
              ))}
              {loading && <tr><td colSpan={7} className={styles.emptyState}><LoaderCircle size={18} className={styles.spin} /> Loading users…</td></tr>}
              {!loading && data?.users.length === 0 && <tr><td colSpan={7} className={styles.emptyState}>No matching accounts.</td></tr>}
            </tbody>
          </table>
        </div>
        {selectedUser && (
          <section ref={dossierPanelRef} className={styles.userDetailPanel} role="dialog" aria-modal="true" aria-label={'Account details for ' + (selectedUser.email || selectedUser.id)} tabIndex={-1}>
            <div className={styles.userDetailHeader}>
              <div className={styles.userIdentity}>
                <LearnerAvatar className={styles.userAvatar + ' ' + styles.userAvatarLarge} name={selectedUser.displayName || selectedUser.email || 'Nerdlyy learner'} src={selectedUser.avatarUrl} size={60} />
                <div className={styles.userIdentityCopy}>
                  <strong className={styles.userDisplayName}>{selectedUser.displayName || 'Learner'}</strong>
                  <span className={styles.userEmail}>{selectedUser.email || 'No email'}</span>
                  <span className={styles.userMeta}>{selectedUser.isAdmin ? 'Administrator account' : 'Learner account'} · {selectedUser.banned ? 'Suspended' : 'Active'}</span>
                </div>
              </div>
              <div className={styles.detailActions}><button type="button" className={styles.secondaryAction} onClick={() => { void navigator.clipboard.writeText(selectedUser.id).then(() => setNotice({ kind: 'success', text: 'User ID copied.' })).catch(() => setNotice({ kind: 'error', text: 'Could not copy user ID.' })); }}><KeyRound size={14} /> Copy user ID</button>{userDossier?.id === selectedUser.id && <button type="button" className={styles.secondaryAction} onClick={exportUserDossier}><Download size={14} /> Export dossier</button>}<button type="button" className={styles.secondaryAction} onClick={() => setSelectedUserId(null)}><XCircle size={14} /> Close details</button></div>
            </div>
            <div className={styles.userDetailGrid}>
              <div className={styles.userDetailItem}><span>User ID</span><strong className={styles.monoValue}>{selectedUser.id}</strong></div>
              <div className={styles.userDetailItem}><span>Phone</span><strong>{selectedUser.phone || 'Not provided'}</strong></div>
              <div className={styles.userDetailItem}><span>Sign-in provider</span><strong>{selectedUser.authProviders?.length ? selectedUser.authProviders.map(actionLabel).join(', ') : 'Email / password'}</strong></div>
              <div className={styles.userDetailItem}><span>Learning level</span><strong>{selectedUser.gradeLevel || 'Not set'}</strong></div>
              <div className={styles.userDetailItem}><span>Preferred language</span><strong>{selectedUser.preferredLanguage || 'Not set'}</strong></div>
              <div className={styles.userDetailItem}><span>Registered</span><strong>{when(selectedUser.createdAt)}</strong></div>
              <div className={styles.userDetailItem}><span>Last sign-in</span><strong>{when(selectedUser.lastSignInAt)}</strong></div>
              <div className={styles.userDetailItem}><span>Email verification</span><strong>{selectedUser.emailConfirmedAt ? 'Verified · ' + when(selectedUser.emailConfirmedAt) : 'Not verified'}</strong></div>
              <div className={styles.userDetailItem}><span>Phone verification</span><strong>{selectedUser.phoneConfirmedAt ? 'Verified · ' + when(selectedUser.phoneConfirmedAt) : 'Not verified'}</strong></div>
              <div className={styles.userDetailItem}><span>Profile last updated</span><strong>{when(selectedUser.profileUpdatedAt)}</strong></div>
              <div className={styles.userDetailItem}><span>Learning sessions</span><strong>{selectedUser.learningSessions ?? 'Not available'}</strong></div>
              <div className={styles.userDetailItem}><span>Tests submitted</span><strong>{selectedUser.testsSubmitted ?? 'Not available'}</strong></div>
              <div className={styles.userDetailItem}><span>Average test score</span><strong>{selectedUser.averageTestScore == null ? 'No submitted tests' : selectedUser.averageTestScore + '%'}</strong></div>
              <div className={styles.userDetailItem}><span>Connect messages</span><strong>{selectedUser.connectMessages ?? 'Not available'}</strong></div>
              <div className={styles.userDetailItem}><span>Suspension</span><strong>{selectedUser.banned ? 'Until ' + when(selectedUser.bannedUntil) : 'No active suspension'}</strong></div>
              <div className={styles.userDetailItem}><span>AI usage · 24h</span><strong>{selectedUser.aiRequests24h} requests</strong></div>
            </div>
            {dossierLoading ? <p className={styles.emptyState}><LoaderCircle size={16} className={styles.spin} /> Loading complete user dossier…</p> : null}
            {dossierError ? <p className={styles.errorNotice} role="alert">{dossierError}</p> : null}
            {userDossier && userDossier.id === selectedUser.id ? (
              <>
                <div className={styles.dossierSectionTitle}>Complete account & profile information</div>
                <div className={styles.userDetailGrid}><div className={styles.userDetailItem}><span>Profile picture</span><strong>{userDossier.publicMetadata.avatarUrl ? 'Uploaded' : 'Not set'}</strong></div><div className={styles.userDetailItem}><span>Profile record</span><strong>{Object.keys(userDossier.profile || {}).length ? 'Present' : 'Not created'}</strong></div><div className={styles.userDetailItem}><span>Account age</span><strong>{Math.max(0, Math.floor((new Date(userDossier.asOf).getTime() - new Date(userDossier.createdAt).getTime()) / 86400000))} days</strong></div></div>
                <div className={styles.userDetailGrid}>
                  <div className={styles.userDetailItem}><span>Account updated</span><strong>{when(userDossier.updatedAt)}</strong></div>
                  <div className={styles.userDetailItem}><span>Confirmation state</span><strong>{userDossier.confirmedAt ? 'Confirmed · ' + when(userDossier.confirmedAt) : 'Not confirmed'}</strong></div>
                  <div className={styles.userDetailItem}><span>Authentication providers</span><strong>{userDossier.authProviders?.map(actionLabel).join(', ') || 'Email'}</strong></div>
                  <div className={styles.userDetailItem}><span>Profile bio</span><strong>{String(userDossier.publicMetadata.bio || 'Not provided')}</strong></div>
                  <div className={styles.userDetailItem}><span>Interests</span><strong>{Array.isArray(userDossier.publicMetadata.interests) ? (userDossier.publicMetadata.interests as string[]).join(', ') : 'Not provided'}</strong></div>
                  <div className={styles.userDetailItem}><span>Profile appearance</span><strong>{[userDossier.publicMetadata.accentColor, userDossier.publicMetadata.profileStyle, userDossier.publicMetadata.avatarShape].filter(Boolean).join(' · ') || 'Default'}</strong></div>
                  <div className={styles.userDetailItem}><span>Username</span><strong>{String(userDossier.publicMetadata.username || 'Not set')}</strong></div>
                  <div className={styles.userDetailItem}><span>Profile display name</span><strong>{String(userDossier.publicMetadata.displayName || 'Not set')}</strong></div>
                  <div className={styles.userDetailItem}><span>Admin access</span><strong>{userDossier.isAdmin ? 'Administrator' : 'Learner'}</strong></div>
                  <div className={styles.userDetailItem}><span>Last dossier refresh</span><strong>{when(userDossier.asOf)}</strong></div>
                </div>
                <div className={styles.dossierSectionTitle}>Learning, AI & community activity</div>
                <div className={styles.userDetailGrid}>
                  {([
                    ['Learning sessions', 'learningSessions'], ['Teaching turns', 'learningTurns'], ['Learning messages', 'learningMessages'],
                    ['Learner observations', 'learnerObservations'], ['Test sessions', 'testSessions'], ['Tests submitted', 'testsSubmitted'],
                    ['Average test score', 'averageTestScore'], ['Arena rooms joined', 'arenaRoomsJoined'], ['Arena events sent', 'arenaEventsSent'],
                    ['Connect messages', 'connectMessages'], ['Connect channels', 'connectChannels'], ['AI requests · 24h', 'aiRequests24h'],
                    ['AI requests · 7d', 'aiRequests7d'], ['AI requests · all time', 'aiRequestsAllTime'],
                    ['Last AI request', 'aiLastRequestAt'], ['Subject progress updated', 'subjectProgressUpdatedAt'],
                  ] as const).map(([label, key]) => {
                    const value = userDossier.activity[key];
                    const display = key.endsWith('At') ? when(typeof value === 'string' ? value : null) : value === null || value === undefined ? 'No data' : String(value) + (key === 'averageTestScore' ? '%' : '');
                    return <div className={styles.userDetailItem} key={key}><span>{label}</span><strong>{display}</strong></div>;
                  })}
                </div>
                <div className={styles.dossierSectionTitle}>Recent administrator actions for this user</div>
                <div className={styles.dossierAuditList}>
                  {userDossier.adminAudit.map((entry) => <div key={entry.id}><strong>{actionLabel(entry.action)}</strong><span>{entry.actorEmail || 'System'} · {when(entry.createdAt)}</span></div>)}
                  {userDossier.adminAudit.length === 0 ? <span>No recorded admin actions for this account.</span> : null}
                </div>
              </>
            ) : null}
            <p className={styles.userDetailFootnote}>This dossier contains account, profile and product activity data only. Passwords, access tokens, refresh tokens, MFA secrets, and private authentication credentials are never exposed.</p>
          </section>
        )}
        <div className={styles.pagination}>
          <span>{pageRange}</span>
          <div>
            <button type="button" aria-label="Previous page" onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))} disabled={offset === 0 || loading}><ChevronLeft size={16} /></button>
            <span>Page {currentPage} / {totalPages}</span>
            <button type="button" aria-label="Next page" onClick={() => setOffset(offset + PAGE_SIZE)} disabled={loading || currentPage >= totalPages}><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className={styles.suspensionTools}>
          <label htmlFor="ban-duration">Suspension duration for the next action</label>
          <select id="ban-duration" value={banDuration} onChange={(event) => setBanDuration(event.target.value)}>
            <option value="24">24 hours</option>
            <option value="168">7 days</option>
            <option value="720">30 days</option>
            <option value="876000">Permanent (100 years)</option>
          </select>
        </div>
      </section>
      )}
      {view === 'ai' && (
      <section className={styles.consoleSection} id="guest-ai-policy">
        <div className={styles.consoleSectionHeader}>
          <div><span className={styles.eyebrow}>AI CAPACITY & ABUSE CONTROL</span><h3>Guest AI policy</h3></div>
          <span className={styles.totalPill}>{data?.guestAiPolicy ? (data.guestAiPolicy.enabled ? 'Guest AI enabled' : 'Guest AI paused') : 'Migration required'}</span>
        </div>
        {data?.guestAiPolicy ? (
          <>
            <div className={styles.policyGrid}>
              <label className={styles.policyToggle}>
                <input type="checkbox" checked={guestAiEnabled} onChange={(event) => setGuestAiEnabled(event.target.checked)} disabled={busy} />
                <span><strong>Allow guest AI requests</strong><small>Signed-in learners are not affected by this switch.</small></span>
              </label>
              <label className={styles.policyField}>
                <span>Requests per minute</span>
                <input type="number" min={1} max={60} step={1} value={guestAiPerMinute} onChange={(event) => setGuestAiPerMinute(Number(event.target.value))} disabled={busy} />
              </label>
              <label className={styles.policyField}>
                <span>Requests per rolling 24 hours</span>
                <input type="number" min={1} max={1000} step={1} value={guestAiPerDay} onChange={(event) => setGuestAiPerDay(Number(event.target.value))} disabled={busy} />
              </label>
            </div>
            <div className={styles.policyActions}>
              <p className={styles.helperText}>Limits are enforced in the database with a per-fingerprint advisory lock. Every policy change is audited.</p>
              <button type="button" className={styles.primaryAction} onClick={saveGuestAiPolicy} disabled={busy || loading}>Save guest AI policy</button>
            </div>
          </>
        ) : (
          <p className={styles.helperText}>Guest AI policy controls are unavailable until the profile/admin policy migration is applied. Existing 6/minute and 30/day limits remain unchanged.</p>
        )}
      </section>

      )}
      {view === 'access' && (
      <section className={styles.consoleSection} id="admin-access">
          <div className={styles.consoleSectionHeader}>
            <div><span className={styles.eyebrow}>PRIVILEGED ACCESS</span><h3>Admin allowlist</h3></div>
            <span className={styles.totalPill}><Shield size={14} /> {data?.admins.length ?? '—'} admins</span>
          </div>
          <form className={styles.adminGrantForm} onSubmit={(event) => {
            event.preventDefault();
            const email = adminEmail.trim();
            if (!email) return;
            void runAction('grant-admin', { email }, 'Administrator access granted to ' + email + '.');
            setAdminEmail('');
          }}>
            <input type="email" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} placeholder="new-admin@example.com" required maxLength={254} />
            <button type="submit" className={styles.primaryAction} disabled={busy || !adminEmail.trim()}><Crown size={14} /> Grant admin</button>
          </form>
          <ul className={styles.adminAccessList}>
            {(data?.admins ?? []).map((email) => {
              const isSelf = email.toLowerCase() === currentAdminEmail.toLowerCase();
              return <li key={email}>
                <span><span className={styles.adminDot} />{email}{isSelf && <em>You</em>}</span>
                {!isSelf && <button type="button" className={styles.dangerAction} onClick={() => {
                  if (window.confirm('Revoke administrator access for ' + email + '?')) void runAction('revoke-admin', { email }, 'Administrator access revoked.');
                }} disabled={busy}><ShieldOff size={13} /> Revoke</button>}
              </li>;
            })}
            {!data?.admins.length && <li className={styles.emptyState}>No administrator emails returned.</li>}
          </ul>
          <p className={styles.helperText}>Admins are controlled by a database allowlist. Admin accounts cannot be suspended through the user directory, and you cannot revoke your own access.</p>
      </section>
      )}
      {view === 'arena' && (
        <section className={styles.consoleSection} id="arena-moderation">
          <div className={styles.consoleSectionHeader}>
            <div><span className={styles.eyebrow}>LIVE MODERATION</span><h3>Arena rooms</h3></div>
            <span className={styles.totalPill}><Activity size={14} /> Operations</span>
          </div>
          <form className={styles.adminGrantForm} onSubmit={(event) => {
            event.preventDefault();
            const code = roomCode.trim().toUpperCase();
            if (!/^[A-Z0-9]{6}$/.test(code)) {
              setNotice({ kind: 'error', text: 'Enter a six-character room code.' });
              return;
            }
            if (window.confirm('Close Arena room ' + code + ' for every participant?')) {
              void runAction('close-arena-room', { code }, 'Arena room ' + code + ' closed.');
              setRoomCode('');
            }
          }}>
            <input value={roomCode} onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))} placeholder="ROOM ID" maxLength={6} aria-label="Arena room code" />
            <button type="submit" className={styles.dangerAction} disabled={busy || roomCode.length !== 6}><XCircle size={14} /> Close room</button>
          </form>
          <p className={styles.helperText}>Emergency room closure is server-authorized and recorded in the audit log. It does not delete player accounts or their learning data.</p>
        </section>
      )}
      {view === 'audit' && (
      <section className={styles.consoleSection} id="admin-audit-log">
        <div className={styles.consoleSectionHeader}>
          <div><span className={styles.eyebrow}>ACCOUNTABILITY</span><h3>Administrator audit log</h3></div>
          <div className={styles.managementHeaderActions}>
            <span className={styles.totalPill}><KeyRound size={14} /> Latest 30 actions</span>
            <button className={styles.refreshButton} type="button" onClick={exportAudit} disabled={!data?.auditLog.length}><Download size={14} /> Export log</button>
          </div>
        </div>
        <div className={styles.auditList}>
          {(data?.auditLog ?? []).map((row) => (
            <article className={styles.auditRow} key={row.id}>
              <div><strong>{actionLabel(row.action)}</strong><span>{row.actorEmail || 'System'}{row.targetEmail ? ' → ' + row.targetEmail : ''}</span></div>
              <time dateTime={row.createdAt}>{when(row.createdAt)}</time>
            </article>
          ))}
          {!data?.auditLog.length && <p className={styles.emptyState}>No administrator actions have been recorded yet.</p>}
        </div>
        <p className={styles.helperText}>Changes made from this console are written to the protected database audit table. User and authentication secrets are never included.</p>
      </section>
      )}
    </section>
  );
}

function ShieldCheckIcon() {
  return <Shield size={13} />;
}
