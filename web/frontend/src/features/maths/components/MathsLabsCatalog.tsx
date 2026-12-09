'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { RichText } from '../../../components/ui/RichText';
import { NerdlyyGlyph } from '../../../components/ui/NerdlyyGlyph';
import { plainText } from '../../../components/ui/rich-text-utils';
import { MATHS_LAB_LIST, MATHS_MODULES } from '../mathsData';
import styles from './MathsLabsCatalog.module.css';

export function MathsLabsCatalog() {
  const [moduleId, setModuleId] = useState('all');
  const [query, setQuery] = useState('');
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MATHS_LAB_LIST.filter((lab) =>
      (moduleId === 'all' || lab.module === moduleId)
      && (!q || plainText(lab.name + ' ' + lab.short + ' ' + lab.summary).toLowerCase().includes(q)),
    );
  }, [moduleId, query]);

  return <div className={styles.page}><div className={styles.container}>
    <header className={styles.hero}>
      <div><p className={styles.eyebrow}>Maths · Laboratory</p><h1>Explore mathematics by doing.</h1>
        <p>Thirty interactive experiments across the full 14-chapter syllabus. Change parameters, run the browser maths engines and inspect the graphs, tables and algebraic results.</p>
        <div className={styles.stats}><strong>30 <span>experiments</span></strong><strong>14 <span>chapters</span></strong><strong>17 <span>maths engines</span></strong></div>
      </div><NerdlyyGlyph name="maths" size={62} strokeWidth={1.45}/>
    </header>
    <section className={styles.catalog}>
      <div className={styles.controls}>
        <label className={styles.search}><Search size={17}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search experiments"/></label>
        <select aria-label="Filter by chapter" value={moduleId} onChange={(e)=>setModuleId(e.target.value)}>
          <option value="all">All chapters</option>
          {MATHS_MODULES.map((module)=><option key={module.id} value={module.id}>{plainText(module.name)}</option>)}
        </select>
        <span>{visible.length} experiments</span>
      </div>
      <div className={styles.grid}>
        {visible.map((lab)=><Link className={styles.card} href={'/maths/labs/'+lab.id} key={lab.id}>
          <div className={styles.cardTop}><span>{lab.flagship?'Advanced simulation':<RichText value={lab.sims}/>}</span><small>{lab.status}</small></div>
          <h2><RichText value={lab.name}/></h2><p><RichText value={lab.short}/></p><div className={styles.cardFoot}><span><RichText value={lab.sims}/></span><ArrowRight size={16}/></div>
        </Link>)}
      </div>
      {!visible.length?<p className={styles.empty}>No experiments match that search.</p>:null}
    </section>
  </div></div>;
}
