'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react';
import Link from 'next/link';
import styles from './TestYourselfAdmin.module.css';

type Row = Record<string, unknown>;
type Catalog = { subjects: Row[]; chapters: Row[]; topics: Row[]; questions: Row[] };

export function TestYourselfAdmin() {
  const [data, setData] = useState<Catalog>({ subjects: [], chapters: [], topics: [], questions: [] });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [kind, setKind] = useState('subject');
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [prompt, setPrompt] = useState('');
  const [questionType, setQuestionType] = useState('mcq');
  const [options, setOptions] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [explanation, setExplanation] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [editingId, setEditingId] = useState('');
  const [topicParentId, setTopicParentId] = useState('');
  const [marks, setMarks] = useState('1');
  const [negativeMarks, setNegativeMarks] = useState('0');

  const load = async () => {
    const response = await fetch('/api/test-yourself/admin', { cache: 'no-store' });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || 'Admin data unavailable.');
    setData(body);
  };
  useEffect(() => { const timer = window.setTimeout(() => { void load().catch((error) => setMessage(error.message)); }, 0); return () => window.clearTimeout(timer); }, []);

  const act = async (path: string, method: string, body: Row) => {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Action failed.');
      await load(); setMessage('Saved successfully.');
      return true;
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Action failed.'); return false; }
    finally { setBusy(false); }
  };

  const createCatalog = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: Row = { kind, name };
    if (kind === 'chapter') payload.parentId = parentId;
    if (kind === 'topic') { payload.parentId = parentId; payload.topicParentId = topicParentId || null; }
    if (await act('/api/test-yourself/admin', 'POST', payload)) setName('');
  };
  const createQuestion = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload: Row = {
      kind: 'question', subjectId, chapterId: chapterId || null, topicId: topicId || null, prompt,
      questionType, options: options.split('\n').map((x) => x.trim()).filter(Boolean),
      correctAnswer, explanation, difficulty,
      acceptedAnswers: questionType === 'short_answer' ? [correctAnswer] : [],
      rubric: questionType === 'short_answer' ? { criteria: ['Key concept accuracy', 'Clarity'] } : {},
      marks: Number(marks), negativeMarks: Number(negativeMarks),
    };
    const saved = editingId
      ? await act('/api/test-yourself/admin', 'PATCH', { ...payload, id: editingId, action: 'edit' })
      : await act('/api/test-yourself/admin', 'POST', payload);
    if (saved) { setPrompt(''); setOptions(''); setCorrectAnswer(''); setExplanation(''); setEditingId(''); }
  };

  return <section className={styles.page}><div className={styles.content}>
    <Link href="/admin" className={styles.back}><ArrowLeft size={16} /> Admin overview</Link>
    <header><span><ShieldCheck size={20} /> NERDLYY.TECH · CONTENT ADMINISTRATION</span><h1>Test Yourself question bank</h1><p>Manage the expandable subject catalog and review questions before students can use them.</p></header>
    {message ? <p className={styles.message}>{message}</p> : null}
    <section className={styles.panel}><h2>Subject and topic catalog</h2><form onSubmit={createCatalog} className={styles.form}>
      <select value={kind} onChange={(e) => setKind(e.target.value)}><option value="subject">Add subject</option><option value="chapter">Add chapter</option><option value="topic">Add topic / subtopic</option></select>
      {kind !== 'subject' ? <select value={parentId} onChange={(e) => setParentId(e.target.value)} required><option value="">Choose {kind === 'chapter' ? 'subject' : 'chapter'}</option>{(kind === 'chapter' ? data.subjects : data.chapters).map((row) => <option key={String(row.id)} value={String(row.id)}>{String(row.name)}</option>)}</select> : null}
      {kind === 'topic' ? <select value={topicParentId} onChange={(e) => setTopicParentId(e.target.value)}><option value="">Root topic (no parent)</option>{data.topics.filter((row) => row.chapter_id === parentId && !row.parent_id).map((row) => <option key={String(row.id)} value={String(row.id)}>Subtopic of {String(row.name)}</option>)}</select> : null}
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'subject' ? 'Subject name' : kind === 'chapter' ? 'Chapter name' : 'Topic or subtopic name'} required />
      <button disabled={busy}><Plus size={15} /> Add</button>
    </form><div className={styles.catalog}><span>{data.subjects.length} subjects</span><span>{data.chapters.length} chapters</span><span>{data.topics.length} topics / subtopics</span></div>
    <div className={styles.catalogList}>
      {data.subjects.map((row) => <div key={String(row.id)}><span>Subject · {String(row.name)}</span><button onClick={() => { const value = window.prompt('Rename subject', String(row.name)); if (value?.trim()) void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'subject', id: row.id, name: value.trim(), isActive: row.is_active !== false }); }}>Rename</button><button onClick={() => void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'subject', id: row.id, isActive: row.is_active === false })}>{row.is_active === false ? 'Activate' : 'Deactivate'}</button></div>)}
      {data.chapters.map((row) => <div key={String(row.id)}><span>Chapter · {String(row.name)}</span><button onClick={() => { const value = window.prompt('Rename chapter', String(row.name)); if (value?.trim()) void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'chapter', id: row.id, name: value.trim(), isActive: row.is_active !== false }); }}>Rename</button><button onClick={() => void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'chapter', id: row.id, isActive: row.is_active === false })}>{row.is_active === false ? 'Activate' : 'Deactivate'}</button></div>)}
      {data.topics.map((row) => <div key={String(row.id)}><span>{row.parent_id ? 'Subtopic' : 'Topic'} · {String(row.name)}</span><button onClick={() => { const value = window.prompt('Rename topic', String(row.name)); if (value?.trim()) void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'topic', id: row.id, name: value.trim(), isActive: row.is_active !== false }); }}>Rename</button><button onClick={() => void act('/api/test-yourself/admin', 'PATCH', { kind: 'catalog', catalogType: 'topic', id: row.id, isActive: row.is_active === false })}>{row.is_active === false ? 'Activate' : 'Deactivate'}</button></div>)}
    </div></section>
    <section className={styles.panel}><h2>{editingId ? 'Edit question' : 'Create a question'}</h2><p className={styles.hint}>New questions enter Pending review. Only approved questions appear in Verified Tests.</p>
      <form onSubmit={createQuestion} className={styles.questionForm}>
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} required><option value="">Select subject</option>{data.subjects.map((row) => <option key={String(row.id)} value={String(row.id)}>{String(row.name)}</option>)}</select>
        <select value={chapterId} onChange={(e) => { setChapterId(e.target.value); setTopicId(''); }}><option value="">No chapter</option>{data.chapters.filter((row) => row.subject_id === subjectId).map((row) => <option key={String(row.id)} value={String(row.id)}>{String(row.name)}</option>)}</select>
        <select value={topicId} onChange={(e) => setTopicId(e.target.value)}><option value="">No topic</option>{data.topics.filter((row) => row.chapter_id === chapterId).map((row) => <option key={String(row.id)} value={String(row.id)}>{String(row.name)}</option>)}</select>
        <select value={questionType} onChange={(e) => setQuestionType(e.target.value)}><option value="mcq">MCQ</option><option value="true_false">True / False</option><option value="multiple_select">Multiple-select</option><option value="short_answer">Short answer</option><option value="numerical">Numerical</option></select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select>
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Question prompt" required />
        {['mcq','multiple_select'].includes(questionType) ? <textarea value={options} onChange={(e) => setOptions(e.target.value)} placeholder="One answer option per line" required /> : null}
        <input value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} placeholder={questionType === 'multiple_select' ? 'Correct options separated with |' : 'Correct answer'} required />
        <input type="number" min="0.25" max="100" step="0.25" value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="Marks" required />
        <input type="number" min="0" max="100" step="0.25" value={negativeMarks} onChange={(e) => setNegativeMarks(e.target.value)} placeholder="Negative marks" required />
        <textarea value={explanation} onChange={(e) => setExplanation(e.target.value)} placeholder="Explanation shown after submission" required />
        <button disabled={busy || !subjectId}><Plus size={15} /> {editingId ? 'Update question' : 'Save for review'}</button>{editingId ? <button type="button" onClick={() => setEditingId('')}>Cancel edit</button> : null}
      </form>
    </section>
    <section className={styles.panel}><div className={styles.panelTitle}><h2>Question review</h2><button className={styles.refresh} onClick={() => void load()}><RefreshCw size={15} /> Refresh</button></div>
      <div className={styles.questions}>{data.questions.map((row) => <article key={String(row.id)}>
        <div><span className={styles.status} data-status={String(row.status)}>{String(row.status)}</span><span>{String(row.difficulty)} · {String(row.question_type)}</span><strong>{String(row.prompt)}</strong><small>{String(row.explanation)}</small></div>
        <div className={styles.actions}><button onClick={() => { setEditingId(String(row.id)); setSubjectId(String(row.subject_id)); setChapterId(String(row.chapter_id ?? '')); setTopicId(String(row.topic_id ?? '')); setQuestionType(String(row.question_type)); setPrompt(String(row.prompt)); setOptions(Array.isArray(row.options) ? row.options.join('\n') : ''); setCorrectAnswer(Array.isArray(row.correct_answer) ? row.correct_answer.join('|') : String(row.correct_answer)); setExplanation(String(row.explanation)); setDifficulty(String(row.difficulty)); setMarks(String(row.marks)); setNegativeMarks(String(row.negative_marks)); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Edit</button>{row.status !== 'approved' ? <button onClick={() => void act('/api/test-yourself/admin', 'PATCH', { id: row.id, status: 'approved' })}><Check size={14} /> Approve</button> : <button onClick={() => void act('/api/test-yourself/admin', 'PATCH', { id: row.id, status: 'rejected' })}>Unpublish</button>}<button className={styles.delete} onClick={() => { if (window.confirm('Permanently remove this question?')) void act('/api/test-yourself/admin', 'DELETE', { id: row.id }); }}><Trash2 size={14} /></button></div>
      </article>)}</div>
      {!data.questions.length ? <p className={styles.empty}>No questions yet. Add a question above to begin building the verified bank.</p> : null}
    </section>
  </div></section>;
}
