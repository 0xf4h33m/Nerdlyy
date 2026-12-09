export interface TestSessionTiming {
  expires_at?: string;
  expiresAt?: string;
  started_at?: string;
  startedAt?: string;
  duration_seconds?: number;
  durationSeconds?: number;
}

/** Uses the server expiry first, with a start+duration fallback for older sessions. */
export function getTestSessionDeadline(session: TestSessionTiming): number | null {
  for (const value of [session.expires_at, session.expiresAt]) {
    if (typeof value !== 'string' || !value.trim()) continue;
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  const startedAt = Date.parse(session.started_at ?? session.startedAt ?? '');
  const duration = Number(session.duration_seconds ?? session.durationSeconds);
  if (!Number.isFinite(startedAt) || !Number.isFinite(duration) || duration <= 0) return null;
  const deadline = startedAt + duration * 1000;
  return Number.isFinite(deadline) ? deadline : null;
}

export function getTestSessionRemainingSeconds(session: TestSessionTiming, now = Date.now()): number | null {
  const deadline = getTestSessionDeadline(session);
  return deadline === null ? null : Math.max(0, Math.floor((deadline - now) / 1000));
}
