'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, ArrowRight, Check, Clock3, Link2, Search, Send, ShieldCheck, Swords, Users, X } from 'lucide-react';
import { LearnerAvatar } from '../../../components/ui/LearnerAvatar';
import { Button } from '../../../components/ui/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import styles from './FriendsPage.module.css';

type Profile = { user_id: string; display_name: string; avatar_url: string | null; community_username: string | null };
type FriendRequest = { id: string; requester_id: string; recipient_id: string; created_at: string; profile: Profile | null };
type Challenge = {
  id: string; creator_id: string; invitee_id: string; subject_slug: string; topic_id: string | null;
  status: string; deadline_at: string; winner_id: string | null; result: unknown; completed_at: string | null;
  counterpart: Profile | null; myRole: 'creator' | 'invitee';
};
type Achievement = { key: string; name: string; description: string; awardedAt: string };
type Channel = { id: string; slug: string; name: string; member_count?: number };
type Overview = { friends: Profile[]; incoming: FriendRequest[]; outgoing: FriendRequest[]; challenges: Challenge[] };
type LearningSummary = { achievements?: Achievement[] };

async function postAction(payload: Record<string, unknown>) {
  const response = await fetch('/api/learning/social', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const body = await response.json() as { error?: string; result?: unknown };
  if (!response.ok) throw new Error(body.error || 'The action could not be completed.');
  return body.result;
}

const SUBJECTS = [
  { slug: 'physics', label: 'Physics' },
  { slug: 'mathematics', label: 'Mathematics' },
  { slug: 'computer-science', label: 'Computer Science' },
];

export function FriendsPage() {
  const [overview, setOverview] = useState<Overview>({ friends: [], incoming: [], outgoing: [], challenges: [] });
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [channelId, setChannelId] = useState('');
  const [query, setQuery] = useState('');
  const [directory, setDirectory] = useState<Profile[]>([]);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [socialResponse, learningResponse, connectResponse] = await Promise.all([
      fetch('/api/learning/social', { cache: 'no-store' }),
      fetch('/api/learning/summary', { cache: 'no-store' }),
      fetch('/api/connect?resource=channels', { cache: 'no-store' }),
    ]);
    const [socialBody, learningBody, connectBody] = await Promise.all([
      socialResponse.json() as Promise<Overview & { error?: string }>,
      learningResponse.json() as Promise<{ summary?: LearningSummary }>,
      connectResponse.json() as Promise<{ channels?: Channel[]; memberships?: Array<{ channel_id: string }> }>,
    ]);
    if (!socialResponse.ok) throw new Error(socialBody.error || 'Friends could not be loaded.');
    setOverview(socialBody);
    setAchievements(learningResponse.ok ? learningBody.summary?.achievements ?? [] : []);
    if (connectResponse.ok) {
      const joined = new Set((connectBody.memberships ?? []).map((item) => item.channel_id));
      const available = (connectBody.channels ?? []).filter((item) => joined.has(item.id));
      setChannels(available);
      setChannelId((current) => current || available[0]?.id || '');
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      try { await refresh(); }
      catch (cause) { if (active) setError(cause instanceof Error ? cause.message : 'Friends could not be loaded.'); }
      finally { if (active) setLoading(false); }
    });
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) return;
    let active = true;
    const controller = new AbortController();
    const handle = window.setTimeout(() => {
      void fetch('/api/learning/social?resource=directory&q=' + encodeURIComponent(term), { cache: 'no-store', signal: controller.signal })
        .then(async (response) => {
          const body = await response.json() as { learners?: Profile[] };
          if (active && response.ok) { setDirectory(body.learners ?? []); setDirectoryQuery(term); }
        }).catch(() => undefined);
    }, 250);
    return () => { active = false; controller.abort(); window.clearTimeout(handle); };
  }, [query]);

  const perform = async (key: string, payload: Record<string, unknown>, success: string) => {
    setBusy(key); setError(''); setNotice('');
    try {
      await postAction(payload);
      setNotice(success);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The action could not be completed.');
    } finally { setBusy(''); }
  };

  const visibleDirectory = query.trim().length >= 2 && directoryQuery === query.trim() ? directory : [];
  const subjectLabel = (slug: string) => SUBJECTS.find((item) => item.slug === slug)?.label ?? slug;

  return (
    <section className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.hero}>
          <div className={styles.heroIcon}><Users size={22} /></div>
          <div><span>NERDLYY SOCIAL LEARNING</span><h1>Friends & Challenges</h1><p>Learn alongside accepted friends. Challenge results come from server-graded assessments, not self-reported scores.</p></div>
        </header>

        {error ? <p className={styles.error} role="alert">{error}</p> : null}
        {notice ? <p className={styles.notice} role="status">{notice}</p> : null}

        <div className={styles.grid}>
          <section className={styles.card}>
            <div className={styles.cardHead}><div><span>FIND YOUR PEOPLE</span><h2>Add a friend</h2></div><Search size={18} /></div>
            <label className={styles.search}><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search username or display name" /><span>2+ letters</span></label>
            <div className={styles.list}>
              {visibleDirectory.map((learner) => (
                <div className={styles.person} key={learner.user_id}>
                  <LearnerAvatar name={learner.display_name} src={learner.avatar_url} size={40} />
                  <div className={styles.personCopy}><strong>{learner.display_name}</strong><small>{learner.community_username ? '@' + learner.community_username : 'Nerdlyy learner'}</small></div>
                  <Button type="button" variant="secondary" icon={<Send size={14} />} disabled={busy === 'friend:' + learner.user_id} onClick={() => void perform('friend:' + learner.user_id, { action: 'friend-request', targetUserId: learner.user_id }, 'Friend request sent.')}>Add</Button>
                </div>
              ))}
              {query.trim().length >= 2 && visibleDirectory.length === 0 ? <p className={styles.empty}>No matching public learner profiles.</p> : null}
              {query.trim().length < 2 ? <p className={styles.empty}>Search by a Nerdlyy username or display name.</p> : null}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}><div><span>YOUR NETWORK</span><h2>Friends <small>{overview.friends.length}</small></h2></div><Users size={18} /></div>
            <div className={styles.list}>
              {overview.friends.map((friend) => (
                <div className={styles.friend} key={friend.user_id}>
                  <div className={styles.person}>
                    <LearnerAvatar name={friend.display_name} src={friend.avatar_url} size={40} />
                    <div className={styles.personCopy}><strong>{friend.display_name}</strong><small>{friend.community_username ? '@' + friend.community_username : 'Accepted friend'}</small></div>
                  </div>
                  <div className={styles.challengeActions}>
                    {SUBJECTS.map((subject) => <Button key={subject.slug} type="button" variant="secondary" icon={<Swords size={13} />} disabled={busy === 'challenge:' + friend.user_id} onClick={() => void perform('challenge:' + friend.user_id, { action: 'challenge-create', friendId: friend.user_id, subjectSlug: subject.slug }, subject.label + ' challenge invitation sent.')}>{subject.label}</Button>)}
                  </div>
                </div>
              ))}
              {!loading && overview.friends.length === 0 ? <p className={styles.empty}>Your accepted friends will appear here. Find a learner to get started.</p> : null}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}><div><span>INVITATIONS</span><h2>Friend requests</h2></div><Clock3 size={18} /></div>
            <div className={styles.list}>
              {overview.incoming.map((item) => (
                <div className={styles.person} key={item.id}>
                  <LearnerAvatar name={item.profile?.display_name ?? 'Learner'} src={item.profile?.avatar_url} size={40} />
                  <div className={styles.personCopy}><strong>{item.profile?.display_name ?? 'Learner'}</strong><small>Wants to connect</small></div>
                  <Button type="button" variant="primary" icon={<Check size={14} />} disabled={busy === item.id} onClick={() => void perform(item.id, { action: 'friend-respond', requestId: item.id, accept: true }, 'Friend request accepted.')}>Accept</Button>
                  <IconButton label="Decline friend request" variant="secondary" icon={<X size={14} />} isDisabled={busy === item.id} onClick={() => void perform(item.id, { action: 'friend-respond', requestId: item.id, accept: false }, 'Friend request declined.')} />
                </div>
              ))}
              {overview.outgoing.map((item) => <div className={styles.person} key={item.id}><LearnerAvatar name={item.profile?.display_name ?? 'Learner'} src={item.profile?.avatar_url} size={40} /><div className={styles.personCopy}><strong>{item.profile?.display_name ?? 'Learner'}</strong><small>Request pending</small></div><span className={styles.pending}>Pending</span></div>)}
              {!overview.incoming.length && !overview.outgoing.length ? <p className={styles.empty}>No pending friend requests.</p> : null}
            </div>
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}><div><span>HEAD-TO-HEAD LEARNING</span><h2>Friend challenges</h2></div><Swords size={18} /></div>
            <div className={styles.list}>
              {overview.challenges.map((challenge) => (
                <article className={styles.challenge} key={challenge.id}>
                  <div><strong>{subjectLabel(challenge.subject_slug)}</strong><small>with {challenge.counterpart?.display_name ?? 'Friend'} · due {new Date(challenge.deadline_at).toLocaleDateString()}</small></div>
                  <span className={styles.status} data-status={challenge.status}>{challenge.status}</span>
                  {challenge.status === 'pending' && challenge.myRole === 'invitee' ? (
                    <div className={styles.challengeActions}>
                      <Button type="button" variant="primary" icon={<Check size={14} />} disabled={busy === challenge.id} onClick={() => void perform(challenge.id, { action: 'challenge-respond', challengeId: challenge.id, accept: true }, 'Challenge accepted.')}>Accept</Button>
                      <Button type="button" variant="secondary" icon={<X size={14} />} disabled={busy === challenge.id} onClick={() => void perform(challenge.id, { action: 'challenge-respond', challengeId: challenge.id, accept: false }, 'Challenge declined.')}>Decline</Button>
                    </div>
                  ) : null}
                  {challenge.status === 'accepted' ? <Link className={styles.startChallenge} href={'/test-yourself?challenge=' + encodeURIComponent(challenge.id)}>Start verified test <ArrowRight size={14} /></Link> : null}
                  {challenge.status === 'completed' ? <small className={styles.result}>Winner: {challenge.winner_id === challenge.creator_id ? 'challenge creator' : challenge.winner_id === challenge.invitee_id ? 'invited friend' : 'draw'} · server-graded result</small> : null}
                </article>
              ))}
              {!overview.challenges.length ? <p className={styles.empty}>Challenge an accepted friend in Physics, Mathematics or Computer Science.</p> : null}
            </div>
          </section>

          <section className={styles.card} id="share-achievement">
            <div className={styles.cardHead}><div><span>CELEBRATE REAL PROGRESS</span><h2>Share an achievement</h2></div><ShieldCheck size={18} /></div>
            <p className={styles.muted}>Only achievements confirmed by Nerdlyy can be shared. The post contains the achievement name only—never private test answers or scores.</p>
            {channels.length ? <label className={styles.channelSelect}>Share to a joined Connect channel<select value={channelId} onChange={(event) => setChannelId(event.target.value)}>{channels.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}</select></label> : <p className={styles.empty}>Join a Nerdlyy Connect channel before sharing an achievement.</p>}
            <div className={styles.list}>
              {achievements.map((achievement) => (
                <div className={styles.person} key={achievement.key}>
                  <span className={styles.achievementIcon}><Award size={17} /></span>
                  <div className={styles.personCopy}><strong>{achievement.name}</strong><small>Verified {new Date(achievement.awardedAt).toLocaleDateString()}</small></div>
                  <Button type="button" variant="secondary" icon={<Link2 size={14} />} disabled={!channelId || busy === 'share:' + achievement.key} onClick={() => void perform('share:' + achievement.key, { action: 'achievement-share', achievementKey: achievement.key, channelId }, 'Achievement shared to Connect.')}>Share</Button>
                </div>
              ))}
              {!achievements.length ? <p className={styles.empty}>Unlock a verified achievement and it will appear here.</p> : null}
            </div>
          </section>
        </div>

        <p className={styles.securityNote}><ShieldCheck size={15} /> Friend relationships, invitations, challenge deadlines, results and achievement ownership are checked by the server. Test scores cannot be submitted through this page.</p>
      </div>
    </section>
  );
}
