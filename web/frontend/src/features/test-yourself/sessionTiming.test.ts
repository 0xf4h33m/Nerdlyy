import { describe, expect, it } from 'vitest';
import { getTestSessionDeadline, getTestSessionRemainingSeconds } from './sessionTiming';

describe('Test Yourself session timer parsing', () => {
  it('prefers a valid server expiry timestamp', () => {
    expect(getTestSessionDeadline({ expires_at: '2026-12-09T12:00:00.000Z', started_at: 'bad', duration_seconds: 60 }))
      .toBe(Date.parse('2026-12-09T12:00:00.000Z'));
  });

  it('falls back to start plus duration for older session responses', () => {
    expect(getTestSessionDeadline({ started_at: '2026-12-09T12:00:00.000Z', duration_seconds: 900 }))
      .toBe(Date.parse('2026-12-09T12:15:00.000Z'));
  });

  it('returns null rather than NaN for corrupt or incomplete timer data', () => {
    expect(getTestSessionRemainingSeconds({ expires_at: 'not-a-date' }, 0)).toBeNull();
    expect(getTestSessionRemainingSeconds({ started_at: '2026-12-09T12:00:00.000Z' }, 0)).toBeNull();
  });

  it('never returns a negative remaining time', () => {
    expect(getTestSessionRemainingSeconds({ expiresAt: '2026-12-09T12:00:00.000Z' }, Date.parse('2026-12-09T12:01:00Z'))).toBe(0);
  });
});
