'use client';

import { LearnerAvatar } from '../../src/components/ui/LearnerAvatar';
import { useEffect, useMemo, useState } from 'react';
import { Crown, Medal, RefreshCw, ShieldCheck, Trophy } from 'lucide-react';
import { Button } from '../../src/components/ui/Button';
import styles from './LeaderboardPage.module.css';

interface Leader {
  rank: number;
  physicsRank?: number;
  mathRank?: number;
  csRank?: number;
  name: string;
  avatar?: string | null;
  physicsTests: number;
  mathTests: number;
  csTests: number;
  totalTests: number;
  physicsScore: number;
  mathScore: number;
  csScore: number;
  score: number;
  averageScore: number;
  xp: number;
  isMe: boolean;
  currentStreak?: number;
  bestStreak?: number;
}

interface LeaderboardData {
  ok: boolean;
  signedIn: boolean;
  myOptIn: boolean;
  optinSupported: boolean;
  xpActive: boolean;
  totalActive: number;
  leaders: Leader[];
  physicsLeaders: Leader[];
  mathLeaders: Leader[];
  csLeaders: Leader[];
  xpLeaders: Leader[];
  xpMe: Leader | null;
  xpTotalActive: number;
  me: Leader | null;
  error?: string;
}

type BoardTab = 'overall' | 'physics' | 'mathematics' | 'computer' | 'xp';

const EMPTY: LeaderboardData = {
  ok: false, signedIn: false, myOptIn: false, optinSupported: false, xpActive: false,
  totalActive: 0, leaders: [], physicsLeaders: [], mathLeaders: [], csLeaders: [], xpLeaders: [], xpMe: null, xpTotalActive: 0, me: null,
};

export default function LeaderboardPage() {
  const [data, setData] = useState<LeaderboardData>(EMPTY);
  const [tab, setTab] = useState<BoardTab>('overall');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const leaders = useMemo(() => {
    if (tab === 'physics') return data.physicsLeaders ?? [];
    if (tab === 'mathematics') return data.mathLeaders ?? [];
    if (tab === 'computer') return data.csLeaders ?? [];
    if (tab === 'xp') return data.xpLeaders ?? [];
    return data.leaders ?? [];
  }, [data, tab]);

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/leaderboard', { cache: 'no-store' });
      const body = await response.json() as LeaderboardData;
      setData({ ...EMPTY, ...body });
      if (!response.ok) setMessage(body.error || 'Leaderboard is temporarily unavailable.');
      else setMessage('');
    } catch {
      setMessage('Could not connect to the leaderboard. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    void fetch('/api/leaderboard', { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json() as LeaderboardData;
        if (!active) return;
        setData({ ...EMPTY, ...body });
        setMessage(response.ok ? '' : (body.error || 'Leaderboard is temporarily unavailable.'));
      })
      .catch(() => {
        if (active) setMessage('Could not connect to the leaderboard. Please try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const toggleOptIn = async () => {
    if (!data.signedIn || saving) return;
    setSaving(true);
    setMessage('');
    try {
      const response = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optIn: !data.myOptIn }),
      });
      const body = await response.json() as { optIn?: boolean; error?: string };
      if (!response.ok) throw new Error(body.error || 'Your preference could not be saved.');
      setData((prev) => ({ ...prev, myOptIn: Boolean(body.optIn) }));
      setMessage(body.optIn ? 'You are now listed on the public leaderboard.' : 'Your profile is hidden from public rankings.');
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>nerdlyy.tech community</p>
            <h1>Leaderboard</h1>
            <p>Rankings include students who opt in and are based on submitted, server-graded assessments. Browser progress does not count; unjudged Arena submissions do not count.</p>
            <div className={styles.metrics}>
              <div><strong>{data.ok ? (tab === 'xp' ? data.xpTotalActive : data.totalActive) : '—'}</strong><span>{tab === 'xp' ? 'XP-ranked learners' : 'Ranked learners'}</span></div>
              <div><strong>{(tab === 'xp' ? data.xpMe?.rank : data.me?.rank) ? '#' + (tab === 'xp' ? data.xpMe?.rank : data.me?.rank) : '—'}</strong><span>{tab === 'xp' ? 'Your XP rank' : 'Your overall rank'}</span></div>
              <div><strong>{tab === 'xp' ? (data.xpMe ? `${data.xpMe.xp ?? 0} XP` : '—') : (data.me ? `${data.me.averageScore}%` : '—')}</strong><span>{tab === 'xp' ? 'Your verified XP' : 'Your average'}</span></div>
            </div>
          </div>
        </header>

        <section className={styles.board}>
          <div className={styles.boardTop}>
            <div className={styles.tabs} role="tablist" aria-label="Leaderboard category">
              <button type="button" role="tab" aria-selected={tab === 'overall'} className={tab === 'overall' ? styles.tabActive : styles.tab} onClick={() => setTab('overall')}>Overall</button>
              <button type="button" role="tab" aria-selected={tab === 'physics'} className={tab === 'physics' ? styles.tabActive : styles.tab} onClick={() => setTab('physics')}>Physics</button>
              <button type="button" role="tab" aria-selected={tab === 'mathematics'} className={tab === 'mathematics' ? styles.tabActive : styles.tab} onClick={() => setTab('mathematics')}>Mathematics</button>
              <button type="button" role="tab" aria-selected={tab === 'computer'} className={tab === 'computer' ? styles.tabActive : styles.tab} onClick={() => setTab('computer')}>Computer Science</button>
              <button type="button" role="tab" aria-selected={tab === 'xp'} className={tab === 'xp' ? styles.tabActive : styles.tab} onClick={() => setTab('xp')}>Learning XP</button>
            </div>
            <Button variant="secondary" size="md" icon={<RefreshCw size={15} />} onClick={() => void load()} disabled={loading}>Refresh</Button>
          </div>

          {data.signedIn && data.optinSupported ? (
            <div className={styles.privacy}>
              <div><ShieldCheck size={18} /><div><strong>Leaderboard visibility</strong><p>{data.myOptIn ? 'Your profile is publicly ranked.' : 'Your profile is private and does not appear in public rankings.'}</p></div></div>
              <Button size="md" variant={data.myOptIn ? 'secondary' : 'primary'} onClick={() => void toggleOptIn()} disabled={saving}>{saving ? 'Saving…' : data.myOptIn ? 'Opt out' : 'Opt in'}</Button>
            </div>
          ) : !data.signedIn ? (
            <div className={styles.privacy}><div><ShieldCheck size={18} /><div><strong>Privacy by default</strong><p>Sign in and opt in to appear on the public leaderboard.</p></div></div></div>
          ) : null}

          {message ? <p className={styles.message} role="status">{message}</p> : null}
          {loading ? <div className={styles.loading}>Loading leaderboard…</div> : (
            <div className={styles.tableWrap}>
              {leaders.length ? (
                <table>
                  <thead><tr><th>Rank</th><th>Student</th>{tab === 'xp' ? <><th>Verified XP</th><th>Best streak</th></> : <><th>Verified tests</th><th>Average score</th></>}</tr></thead>
                  <tbody>
                    {leaders.map((leader, index) => (
                      <tr key={leader.name + '-' + leader.rank} className={leader.isMe ? styles.meRow : ''}>
                        <td><span className={styles.rank}>{tab === 'physics' ? leader.physicsRank ?? index + 1 : tab === 'mathematics' ? leader.mathRank ?? index + 1 : tab === 'computer' ? leader.csRank ?? index + 1 : leader.rank ?? index + 1}</span></td>
                        <td><div className={styles.student}><LearnerAvatar className={styles.studentAvatar} name={leader.name} src={leader.avatar} size={32} />{index < 3 ? <span className={styles.medal}>{index === 0 ? <Crown size={15} /> : <Medal size={15} />}</span> : null}<strong>{leader.name}{leader.isMe ? ' · You' : ''}</strong></div></td>
                        {tab === 'xp' ? <><td><strong className={styles.score}>{Number(leader.xp ?? 0).toLocaleString()} XP</strong></td><td>{leader.bestStreak ?? 0} days</td></> : <><td>{tab === 'physics' ? leader.physicsTests : tab === 'mathematics' ? leader.mathTests : tab === 'computer' ? leader.csTests : leader.totalTests}</td>
                        <td><strong className={styles.score}>{tab === 'physics' ? leader.physicsScore : tab === 'mathematics' ? leader.mathScore : tab === 'computer' ? leader.csScore : leader.averageScore}%</strong></td></>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={styles.empty}>
                  <Trophy size={28} />
                  <h2>{tab === 'xp' ? 'No verified XP rankings yet' : 'No public rankings yet'}</h2>
                  <p>{tab === 'xp' ? 'XP rankings use one-time server-calculated rewards from verified learning events. Opt in to appear publicly.' : 'Verified assessment results appear here when students complete a Physics, Mathematics or Computer Science test and opt in to share their ranking.'}</p>
                </div>
              )}
            </div>
          )}
          <p className={styles.footnote}>{tab === 'xp' ? 'XP rankings are separate from assessment-score rankings. Only server-verified, idempotent rewards count; browser-only XP and unjudged lab claims are excluded. Unjudged Arena submissions do not count. Public visibility follows the same learner opt-in setting.' : 'Only opted-in learners with at least one submitted, server-graded assessment are ranked. Subject scores are weighted averages across verified test points. XP and browser-only lesson/lab claims are excluded. Unjudged Arena submissions do not count.'}</p>
        </section>
      </div>
    </div>
  );
}
