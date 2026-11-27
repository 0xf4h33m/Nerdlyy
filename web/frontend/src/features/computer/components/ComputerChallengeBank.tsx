'use client';
import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Code2, Play, RotateCcw, Search, Terminal, XCircle } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { judgeChallenge } from '../../ide/pythonEngine';
import type { Challenge, EngineTestResult } from '../../engines/types';
import rawChallengeBank from '../../arena/data/cs-challenges.json';
import { COMPUTER_MODULES } from '../computerData';
import styles from './ComputerChallengeBank.module.css';

const challenges = (rawChallengeBank as unknown as { challenges: Challenge[] }).challenges;
const difficulties = ['all', 'starter', 'easy', 'medium', 'hard', 'extreme', 'brutal'];

export function ComputerChallengeBank({ initialChallengeId }: { initialChallengeId?: string } = {}) {
  const [difficulty, setDifficulty] = useState('all');
  const [chapter, setChapter] = useState('all');
  const [query, setQuery] = useState('');
  const initialChallenge = challenges.find((item) => item.id === initialChallengeId) ?? challenges[0];
  const [selectedId, setSelectedId] = useState(initialChallenge?.id ?? '');
  const [codeByChallenge, setCodeByChallenge] = useState<Record<string, string>>(() => ({
    ...(initialChallenge ? { [initialChallenge.id]: initialChallenge.starter ?? '' } : {}),
  }));
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<EngineTestResult[]>([]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((item) =>
      (difficulty === 'all' || item.difficulty === difficulty)
      && (chapter === 'all' || item.chapter === chapter)
      && (!q || (item.title + ' ' + item.brief + ' ' + item.id).toLowerCase().includes(q)),
    );
  }, [difficulty, chapter, query]);
  const selected = challenges.find((item) => item.id === selectedId && visible.some((visibleItem) => visibleItem.id === item.id))
    ?? visible[0]
    ?? challenges[0];
  const currentCode = selected ? (codeByChallenge[selected.id] ?? selected.starter ?? '') : '';

  const choose = (item: Challenge) => {
    setSelectedId(item.id); setResults([]);
    setHintOpen(false); setSolutionOpen(false);
  };
  const run = async () => {
    if (!selected || running) return;
    setRunning(true); setResults([]);
    try {
      setResults(await judgeChallenge(selected, currentCode));
    } catch (error) {
      setResults([{
        name: 'Python runtime', pass: false, got: '', expected: 'Successful execution',
        error: error instanceof Error ? error.message : String(error), timedOut: false,
      }]);
    } finally { setRunning(false); }
  };
  const reset = () => { if (selected) setCodeByChallenge((prev) => ({ ...prev, [selected.id]: selected.starter ?? '' })); setResults([]); setSolutionOpen(false); };

  return (
    <div className={styles.page}><div className={styles.container}>
      <header className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>Computer Science · Practice</p>
          <h1>Programming challenge bank</h1>
          <p>All 219 Python challenges are restored with starter code, hints, reference solutions and visible/hidden tests. Run each solution in the browser Python engine.</p>
          <div className={styles.metrics}><strong>219 <span>challenges</span></strong><strong>6 <span>difficulty tiers</span></strong><strong>Pyodide <span>local execution</span></strong></div>
        </div>
        <ButtonLink to="/ide" variant="secondary" icon={<Code2 size={16} />}>Open full IDE</ButtonLink>
      </header>
      <section className={styles.browser}>
        <aside className={styles.library}>
          <div className={styles.libraryTitle}><div><BookOpen size={17}/><strong>Challenge library</strong></div><span>{visible.length} / {challenges.length}</span></div>
          <label className={styles.search}><Search size={16}/><input value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search challenges"/></label>
          <div className={styles.filters}>
            <label>Difficulty<select value={difficulty} onChange={(e)=>setDifficulty(e.target.value)}>{difficulties.map((v)=><option key={v} value={v}>{v==='all'?'All levels':v[0].toUpperCase()+v.slice(1)}</option>)}</select></label>
            <label>Chapter<select value={chapter} onChange={(e)=>setChapter(e.target.value)}><option value="all">All chapters</option>{COMPUTER_MODULES.map((v)=><option value={v.id} key={v.id}>{v.name}</option>)}</select></label>
          </div>
          <div className={styles.challengeList}>
            {visible.map((item)=><button className={item.id===selected?.id?styles.challengeActive:styles.challenge} key={item.id} type="button" onClick={()=>choose(item)}>
              <span className={styles.challengeNumber}>{String(item.num??'').padStart(3,'0')}</span>
              <span className={styles.challengeText}><strong>{item.title}</strong><small>{item.difficulty} · {item.xp??0} XP</small></span>
            </button>)}
            {!visible.length?<p className={styles.empty}>No challenges match those filters.</p>:null}
          </div>
        </aside>
        {selected?<main className={styles.workspace}>
          <div className={styles.workspaceHead}><div><p className={styles.eyebrow}>{selected.chapter} · {selected.difficulty} · {selected.xp??0} XP</p><h2>{selected.title}</h2></div><span>{selected.tests?.length??0} tests</span></div>
          <p className={styles.brief}>{selected.brief}</p>
          <div className={styles.guidance}><button type="button" onClick={()=>setHintOpen(v=>!v)}>{hintOpen?'Hide hint':'Show hint'}</button>{hintOpen?<p>{selected.hint||'Break the task into input, processing and output before writing code.'}</p>:null}</div>
          <label className={styles.editorLabel}>Your Python solution</label>
          <textarea className={styles.editor} spellCheck={false} value={currentCode} onChange={(e)=>selected && setCodeByChallenge((prev)=>({...prev,[selected.id]:e.target.value}))} aria-label="Python challenge code"/>
          <div className={styles.actions}>
            <Button onClick={()=>void run()} disabled={running} icon={<Play size={15}/ >}>{running?'Running tests…':'Run against tests'}</Button>
            <Button variant="secondary" onClick={reset} icon={<RotateCcw size={15}/>}>Reset</Button>
            <button type="button" className={styles.solutionToggle} onClick={()=>setSolutionOpen(v=>!v)}>{solutionOpen?'Hide reference solution':'Reveal reference solution'}</button>
          </div>
          {solutionOpen&&selected.solution?<pre className={styles.solution}>{selected.solution}</pre>:null}
          {results.length?<div className={styles.results} aria-live="polite">
            <div className={styles.resultsHead}><Terminal size={16}/><strong>{results.filter(r=>r.pass).length} / {results.length} tests passed</strong></div>
            {results.map((result,index)=><article className={result.pass?styles.testPass:styles.testFail} key={result.name+index}>
              <div>{result.pass?<CheckCircle2 size={16}/>:<XCircle size={16}/>}<strong>{result.name}</strong><span>{result.hidden?'Hidden test':result.pass?'Passed':'Failed'}</span></div>
              {!result.pass?<pre>{[result.error,'Expected: '+result.expected,'Got: '+(result.got||'(empty)')].filter(Boolean).join('\n')}</pre>:null}
            </article>)}
          </div>:null}
        </main>:<main className={styles.workspace}><p className={styles.empty}>Choose a challenge from the library.</p></main>}
      </section>
    </div></div>
  );
}
