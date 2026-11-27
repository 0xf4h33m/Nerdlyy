'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { PHYSICS_MODULES, PHYSICS_TOPIC_LIST } from '../physicsData';
import styles from './PhysicsFormulaReference.module.css';

export function PhysicsFormulaReference() {
  const [query,setQuery]=useState('');
  const rows=useMemo(()=>PHYSICS_TOPIC_LIST.flatMap(topic=>(topic.equations??[]).map(eq=>({...eq,topic}))).filter(row=>(row.what+' '+row.eq+' '+row.topic.name).toLowerCase().includes(query.toLowerCase())),[query]);
  return <div className={styles.page}><div className={styles.container}>
    <header className={styles.hero}><p className={styles.eyebrow}>Physics reference</p><h1>Formula library</h1><p>Quickly find equations by name, symbol or lesson. Every equation links back to its original topic in the complete syllabus.</p><div className={styles.search}><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search formulas, variables or topics"/></div><strong>{rows.length} equations</strong></header>
    {PHYSICS_MODULES.map(module=>{const items=rows.filter(row=>row.topic.module===module.id);if(!items.length)return null;return <section className={styles.section} key={module.id}><div className={styles.sectionTitle}><span>{String(module.num).padStart(2,'0')}</span><div><h2>{module.name}</h2><p>{items.length} equations</p></div></div><div className={styles.grid}>{items.map((row,i)=><article className={styles.card} key={row.topic.id+'-'+row.what+'-'+i}><span>{row.topic.num} · {row.topic.name}</span><h3>{row.what}</h3><strong dangerouslySetInnerHTML={{__html:row.eq}}/><Link href={'/physics/lessons/'+row.topic.id}>Open lesson <ArrowRight size={14}/></Link></article>)}</div></section>})}
    {!rows.length?<p className={styles.empty}>No equations match your search.</p>:null}
  </div></div>;
}