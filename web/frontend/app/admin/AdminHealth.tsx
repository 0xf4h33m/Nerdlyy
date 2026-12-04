'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, RefreshCw, Server } from 'lucide-react';
import styles from './health.module.css';

type HealthCheck = {
  key: string;
  label: string;
  status: 'healthy' | 'degraded';
  detail: string;
};

type HealthResponse = {
  ok?: boolean;
  checks?: HealthCheck[];
  checkedAt?: string;
  error?: string;
};

export function AdminHealth() {
  const [checks, setChecks] = useState<HealthCheck[]>([]);
  const [checkedAt, setCheckedAt] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/admin/health', { cache: 'no-store' });
      const data = await response.json() as HealthResponse;
      if (!response.ok) throw new Error(data.error || 'System health could not be checked.');
      setChecks(data.checks ?? []);
      setCheckedAt(data.checkedAt ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'System health could not be checked.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const healthy = checks.filter((check) => check.status === 'healthy').length;
  const degraded = checks.length - healthy;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>OPERATIONS</span>
          <h1>System health</h1>
          <p>Live checks for the database, feedback protection, notifications and AI configuration</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={16} className={loading ? styles.spinning : undefined} />
          Refresh checks
        </button>
      </header>

      <div className={styles.summary}>
        <div><Activity size={18} /><strong>{healthy}</strong><span>Healthy services</span></div>
        <div><AlertTriangle size={18} /><strong>{degraded}</strong><span>Needs attention</span></div>
        <div><Server size={18} /><strong>{checks.length}</strong><span>Checks performed</span></div>
      </div>

      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      {loading && checks.length === 0 ? <p className={styles.empty}>Checking nerdlyy.tech services…</p> : null}
      <div className={styles.grid}>
        {checks.map((check) => (
          <article className={styles.card} key={check.key}>
            <div className={styles.cardTop}>
              <h2>{check.label}</h2>
              <span className={check.status === 'healthy' ? styles.healthy : styles.degraded}>
                {check.status === 'healthy' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                {check.status === 'healthy' ? 'Healthy' : 'Needs attention'}
              </span>
            </div>
            <p>{check.detail}</p>
          </article>
        ))}
      </div>
      {checkedAt ? <p className={styles.timestamp}>Last checked: {new Date(checkedAt).toLocaleString()}</p> : null}
    </section>
  );
}
