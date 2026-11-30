'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
};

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

export function AdminManagement({ currentAdminEmail, currentUserId }: {
  currentAdminEmail: string;
  currentUserId: string;
}) {
  const [data, setData] = useState<ConsoleData | null>(null);
  const [queryInput, setQueryInput] = useState('');
  const [query, setQuery] = useState('');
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

  const load = useCallback(async (nextOffset = offset, nextQuery = query) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q: nextQuery, limit: String(PAGE_SIZE), offset: String(nextOffset) });
      const response = await fetch('/api/admin/console?' + params.toString(), { cache: 'no-store' });
      const body = await response.json() as { console?: ConsoleData; error?: string };
      if (!response.ok || !body.console) throw new Error(body.error || 'Could not load administrator data.');
      setData(body.console);
      if (body.console.guestAiPolicy) {
        setGuestAiEnabled(body.console.guestAiPolicy.enabled);
        setGuestAiPerMinute(body.console.guestAiPolicy.requestsPerMinute);
        setGuestAiPerDay(body.console.guestAiPolicy.requestsPerDay);
      }
    } catch (error) {
      setNotice({ kind: 'error', text: error instanceof Error ? error.message : 'Could not load administrator data.' });
    } finally {
      setLoading(false);
    }
  }, [offset, query]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(0, ''); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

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
      ['display_name', 'email', 'user_id', 'phone', 'auth_providers', 'grade_level', 'preferred_language', 'avatar_url', 'created_at', 'last_sign_in_at', 'email_confirmed_at', 'phone_confirmed_at', 'banned_until', 'is_admin', 'ai_requests_24h'],
      data.users.map((user) => [
        user.displayName, user.email, user.id, user.phone, user.authProviders.join('|'),
        user.gradeLevel, user.preferredLanguage, user.avatarUrl, user.createdAt,
        user.lastSignInAt, user.emailConfirmedAt, user.phoneConfirmedAt,
        user.bannedUntil, user.isAdmin, user.aiRequests24h,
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
    void load(0, next);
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
          <h2>Management console</h2>
          <p>Account controls, administrator access, Arena moderation and an immutable action trail.</p>
        </div>
        <div className={styles.managementHeaderActions}>
          <button className={styles.refreshButton} type="button" onClick={exportUsers} disabled={!data?.users.length || loading || busy}>
            <Download size={15} /> Export page
          </button>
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

      <section className={styles.consoleSection} id="user-directory">
        <div className={styles.consoleSectionHeader}>
          <div><span className={styles.eyebrow}>IDENTITY & ACCESS</span><h3>User directory</h3></div>
          <span className={styles.totalPill}><Users size={14} /> {data?.totalUsers ?? '—'} accounts</span>
        </div>
        <form className={styles.searchForm} onSubmit={submitSearch}>
          <label className={styles.searchBox}>
            <Search size={17} />
            <input value={queryInput} onChange={(event) => setQueryInput(event.target.value)} placeholder="Search by email or user ID" maxLength={100} />
          </label>
          <button className={styles.primaryAction} type="submit" disabled={loading || busy}>Search users</button>
          {query && <button className={styles.secondaryAction} type="button" onClick={() => { setQueryInput(''); setQuery(''); setOffset(0); void load(0, ''); }}>Clear</button>}
        </form>

        <div className={styles.tableWrap}>
          <table className={styles.userTable}>
            <thead><tr><th>Account</th><th>Status</th><th>AI · 24h</th><th>Last sign-in</th><th>Actions</th></tr></thead>
            <tbody>
              {data?.users.map((user) => (
                <tr key={user.id}>
                  <td>
                    <div className={styles.userIdentity}>
                      <div className={styles.userAvatar} aria-hidden="true">
                        <span>{(user.displayName || user.email || 'U').trim().charAt(0).toUpperCase()}</span>
                        {user.avatarUrl && <img src={user.avatarUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
                      </div>
                      <div className={styles.userIdentityCopy}>
                        <strong className={styles.userDisplayName}>{user.displayName || 'Learner'}</strong>
                        <span className={styles.userEmail}>{user.email || 'No email'}</span>
                        <span className={styles.userMeta}>{user.id.slice(0, 8)}… · joined {when(user.createdAt)}</span>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className={styles.statusStack}>
                      <span className={user.banned ? styles.statusSuspended : styles.statusActive}>{user.banned ? 'Suspended' : 'Active'}</span>
                      {user.isAdmin && <span className={styles.adminStatus}><Crown size={12} /> Admin</span>}
                    </div>
                  </td>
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
              {loading && <tr><td colSpan={5} className={styles.emptyState}><LoaderCircle size={18} className={styles.spin} /> Loading users…</td></tr>}
              {!loading && data?.users.length === 0 && <tr><td colSpan={5} className={styles.emptyState}>No matching accounts.</td></tr>}
            </tbody>
          </table>
        </div>
        {selectedUser && (
          <section className={styles.userDetailPanel} aria-label={'Account details for ' + (selectedUser.email || selectedUser.id)}>
            <div className={styles.userDetailHeader}>
              <div className={styles.userIdentity}>
                <div className={styles.userAvatar + ' ' + styles.userAvatarLarge} aria-hidden="true">
                  <span>{(selectedUser.displayName || selectedUser.email || 'U').trim().charAt(0).toUpperCase()}</span>
                  {selectedUser.avatarUrl && <img src={selectedUser.avatarUrl} alt="" loading="lazy" referrerPolicy="no-referrer" onError={(event) => { event.currentTarget.style.display = 'none'; }} />}
                </div>
                <div className={styles.userIdentityCopy}>
                  <strong className={styles.userDisplayName}>{selectedUser.displayName || 'Learner'}</strong>
                  <span className={styles.userEmail}>{selectedUser.email || 'No email'}</span>
                  <span className={styles.userMeta}>{selectedUser.isAdmin ? 'Administrator account' : 'Learner account'} · {selectedUser.banned ? 'Suspended' : 'Active'}</span>
                </div>
              </div>
              <button type="button" className={styles.secondaryAction} onClick={() => setSelectedUserId(null)}><XCircle size={14} /> Close details</button>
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
              <div className={styles.userDetailItem}><span>Suspension</span><strong>{selectedUser.banned ? 'Until ' + when(selectedUser.bannedUntil) : 'No active suspension'}</strong></div>
              <div className={styles.userDetailItem}><span>AI usage · 24h</span><strong>{selectedUser.aiRequests24h} requests</strong></div>
            </div>
            {dossierLoading ? <p className={styles.emptyState}><LoaderCircle size={16} className={styles.spin} /> Loading complete user dossier…</p> : null}
            {dossierError ? <p className={styles.errorNotice} role="alert">{dossierError}</p> : null}
            {userDossier && userDossier.id === selectedUser.id ? (
              <>
                <div className={styles.dossierSectionTitle}>Complete account & profile information</div>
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
            <button type="button" aria-label="Previous page" onClick={() => { const next = Math.max(0, offset - PAGE_SIZE); setOffset(next); void load(next); }} disabled={offset === 0 || loading}><ChevronLeft size={16} /></button>
            <span>Page {currentPage} / {totalPages}</span>
            <button type="button" aria-label="Next page" onClick={() => { const next = offset + PAGE_SIZE; setOffset(next); void load(next); }} disabled={loading || currentPage >= totalPages}><ChevronRight size={16} /></button>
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

      <div className={styles.managementGrid}>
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
      </div>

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
    </section>
  );
}

function ShieldCheckIcon() {
  return <Shield size={13} />;
}
