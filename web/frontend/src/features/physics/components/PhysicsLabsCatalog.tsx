'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical, Search } from 'lucide-react';
import { PHYSICS_LAB_LIST, PHYSICS_MODULES } from '../physicsData';
import styles from './PhysicsLabsCatalog.module.css';

export function PhysicsLabsCatalog() {
  const [moduleId, setModuleId] = useState('all');
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PHYSICS_LAB_LIST.filter((lab) =>
      (moduleId === 'all' || lab.module === moduleId)
      && (!q || (lab.name + ' ' + lab.short + ' ' + lab.summary).toLowerCase().includes(q)),
    );
  }, [moduleId, query]);

  return <div className={styles.page}><div className={styles.container}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Physics · Laboratory</p><h1>Explore physics by doing.</h1>
        <p>The complete catalogue is restored: 139 experiments across the full 12-chapter syllabus. Adjust parameters, run the underlying physics models and inspect the measurements.</p>
        <div className={styles.stats}><strong>139 <span>experiments</span></strong><strong>12 <span>chapters</span></strong><strong>117 <span>physics engines</span></strong></div>
      </div><FlaskConical size={62} strokeWidth={1.15}/>
    </header>
    <section className={styles.catalog}>
      <div className={styles.controls}>
        <label className={styles.search}><Search size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search experiments"/></label>
        <select aria-label="Filter by chapter" value={moduleId} onChange={(e)=>setModuleId(e.target.value)}>
          <option value="all">All chapters</option>
          {PHYSICS_MODULES.map((module)=><option key={module.id} value={module.id}>{module.name}</option>)}
        </select>
        <span>{visible.length} experiments</span>
      </div>
      <div className={styles.grid}>
        {visible.map((lab)=><Link className={styles.card} href={'/physics/labs/'+lab.id} key={lab.id}>
          <div className={styles.cardTop}><span>{lab.flagship?'Advanced simulation':lab.sims}</span><small>{lab.status}</small></div>
          <h2>{lab.name}</h2><p>{lab.short}</p><div className={styles.cardFoot}><span>{lab.sims}</span><ArrowRight size={16}/></div>
        </Link>)}
      </div>
      {!visible.length?<p className={styles.empty}>No experiments match that search.</p>:null}
    </section>
  </div></div>;
}