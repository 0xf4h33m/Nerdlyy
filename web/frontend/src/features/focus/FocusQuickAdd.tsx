'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, LoaderCircle, Plus, Target } from 'lucide-react';
import styles from './FocusQuickAdd.module.css';

type GoalOption = { id: string; title: string; status: string };
type Props = {
  title: string;
  subject: 'physics'|'mathematics'|'computer_science';
  resourceType: 'lesson'|'lab'|'assessment';
  resourceId: string;
  resourceUrl: string;
  description?: string;
};

export function FocusQuickAdd({ title, subject, resourceType, resourceId, resourceUrl, description }: Props) {
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [goals, setGoals] = useState<GoalOption[]>([]);
  const [goalId, setGoalId] = useState('');

  useEffect(() => {
    let active = true;
    void fetch('/api/focus', { cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return [];
        const result = await response.json() as { goals?: GoalOption[] };
        return Array.isArray(result.goals) ? result.goals.filter((goal) => goal.status === 'active') : [];
      })
      .then((items) => { if (active) setGoals(items); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const add = async () => {
    setBusy(true);
    setError('');
    setNeedsSignIn(false);
    try {
      const response = await fetch('/api/focus', {
        method: 'POST',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operation: 'task',
          goalId: goalId || null,
          title: 'Study: ' + title,
          description: description || 'Continue this Nerdlyy learning resource, then summarise the key idea in your own words.',
          subject,
          priority: 'medium',
          estimatedMinutes: resourceType === 'lab' ? 25 : 35,
          resourceType,
          resourceId,
          resourceUrl,
        }),
      });
      const body = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        if (response.status === 401) setNeedsSignIn(true);
        throw new Error(body.error || 'This resource could not be added to Focus.');
      }
      setAdded(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This resource could not be added.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      <label className={styles.goalSelect}>Add to goal
        <select value={goalId} onChange={(event) => setGoalId(event.target.value)} aria-label="Choose a goal for this learning resource">
          <option value="">Independent task</option>
          {goals.map((goal) => <option key={goal.id} value={goal.id}>{goal.title}</option>)}
        </select>
      </label>
      <button type="button" className={added ? styles.added : styles.button} onClick={() => void add()} disabled={busy || added}>
        {busy ? <LoaderCircle size={15} className={styles.spin}/> : added ? <Check size={15}/> : <Target size={15}/>}
        {busy ? 'Adding…' : added ? 'Added to Focus' : 'Add to Focus'}
        {!busy && !added && <Plus size={13}/>}
      </button>
      {error && <div className={styles.feedback} role="status">{error}{needsSignIn && <> <Link href={'/signin?next='+encodeURIComponent('/focus')}>Sign in</Link></>}</div>}
    </div>
  );
}
