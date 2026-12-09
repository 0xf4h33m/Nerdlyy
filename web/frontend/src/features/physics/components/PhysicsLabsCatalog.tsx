'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { PHYSICS_LAB_LIST, PHYSICS_MODULES } from '../physicsData';
import { NerdlyyGlyph } from '../../../components/ui/NerdlyyGlyph';
import { useStudyProgress } from '../../progress/studyProgress';
import styles from './PhysicsLabsCatalog.module.css';

type LabKind = 'all' | '3d';

const THREE_D_LAB_IDS = new Set([
  'efield-3d',
  'lens-rays-3d',
  'gas-piston-3d',
  'standing-waves-3d',
  'projectile-motion',
  'lorentz-3d',
  'orbit-3d',
  'gyro-3d',
  'force-bil-3d',
  'flux-3d',
]);

function isThreeDimensional(lab: (typeof PHYSICS_LAB_LIST)[number]): boolean {
  return THREE_D_LAB_IDS.has(lab.id);
}

export function PhysicsLabsCatalog() {
  const [moduleId, setModuleId] = useState('all');
  const [kind, setKind] = useState<LabKind>('all');
  const [query, setQuery] = useState('');
  const progress = useStudyProgress();
  const threeDLabs = useMemo(() => PHYSICS_LAB_LIST.filter(isThreeDimensional), []);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PHYSICS_LAB_LIST.filter((lab) =>
      (moduleId === 'all' || lab.module === moduleId)
      && (kind === 'all' || isThreeDimensional(lab))
      && (!q || (lab.name + ' ' + lab.short + ' ' + lab.summary + ' ' + lab.sims).toLowerCase().includes(q)),
    );
  }, [moduleId, kind, query]);

  return <div className={styles.page}><div className={styles.container}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Physics · Laboratory</p><h1>Explore physics by doing.</h1>
        <p>The complete catalogue is restored: 139 experiments across the full 12-chapter syllabus. Adjust parameters, run the underlying physics models and inspect the measurements.</p>
        <div className={styles.stats}><strong>139 <span>experiments</span></strong><strong>12 <span>chapters</span></strong><strong>117 <span>physics engines</span></strong><strong>{threeDLabs.length} <span>3D labs</span></strong></div>
      </div><NerdlyyGlyph name="labs" size={62} strokeWidth={1.45}/>
    </header>
    <section className={styles.catalog}>
      <div className={styles.typeFilters} role="group" aria-label="Experiment type">
        <button type="button" className={kind === 'all' ? styles.filterActive : styles.filterButton} aria-pressed={kind === 'all'} onClick={() => setKind('all')}>All experiments <span>139</span></button>
        <button type="button" className={kind === '3d' ? styles.filterActive : styles.filterButton} aria-pressed={kind === '3d'} onClick={() => setKind('3d')}>3D experiments <span>{threeDLabs.length}</span></button>
      </div>
      <div className={styles.controls}>
        <label className={styles.search}><Search size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search experiments"/></label>
        <select aria-label="Filter by chapter" value={moduleId} onChange={(e)=>setModuleId(e.target.value)}>
          <option value="all">All chapters</option>
          {PHYSICS_MODULES.map((module)=><option key={module.id} value={module.id}>{module.name}</option>)}
        </select>
        <span>{visible.length} experiments</span>
      </div>
      <div className={styles.grid}>
        {visible.map((lab)=>{
          const completed = Boolean(progress.labsCompleted?.[lab.id]);
          const threeD = isThreeDimensional(lab);
          return <Link className={styles.card} href={'/physics/labs/'+lab.id} key={lab.id}>
            <div className={styles.cardTop}>
              <span className={threeD ? styles.threeDTag : styles.experimentTag}>{threeD ? '3D laboratory' : lab.flagship ? 'Advanced simulation' : 'Interactive experiment'}</span>
              <small className={completed ? styles.completedStatus : styles.pendingStatus}>{completed ? 'Completed' : 'Not completed'}</small>
            </div>
            <h2>{lab.name}</h2>
            {lab.examStatus === 'excluded' ? <span className={styles.examExcluded} title={lab.examNote}>Not in 2027 practical exam</span> : null}
            <p>{lab.short}</p><div className={styles.cardFoot}><span>{lab.sims}</span><ArrowRight size={16}/></div>
          </Link>;
        })}
      </div>
      {!visible.length?<p className={styles.empty}>No experiments match that search.</p>:null}
    </section>
  </div></div>;
}
