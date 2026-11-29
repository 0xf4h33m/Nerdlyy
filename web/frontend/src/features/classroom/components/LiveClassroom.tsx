'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUp, BookOpen, LoaderCircle, LogOut, Mic, Plus, Volume2 } from 'lucide-react';
import type { BrainResponse } from '@nerdlyy/brain';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';
import { brandAssets, studioAssets } from '../../../assets/assetRegistry';
import { ModelViewer } from '../../../components/3d/ModelViewer';
import studioStyles from '../../../components/3d/TeachingStudioStage.module.css';
import styles from './LiveClassroom.module.css';

type ChatMessage = { id: string; role: 'user' | 'assistant'; content: string; pending?: boolean };
type SessionRow = { session_id: string; status: 'active' | 'closed'; updated_at: string };
type StreamEvent = { event: string; data: unknown };

type Recognition = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
};

function receiveEvent(frame: string): StreamEvent | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of frame.split(/\r?\n/u)) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).trim());
  }
  if (!data.length) return null;
  try { return { event, data: JSON.parse(data.join('\n')) as unknown }; } catch { return null; }
}

export function LiveClassroom({ initialNotice = '', requestedSessionId = '' }: { initialNotice?: string; requestedSessionId?: string }) {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [lessonReady, setLessonReady] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answer, setAnswer] = useState<BrainResponse | null>(null);
  const [draft, setDraft] = useState('');
  const [streamText, setStreamText] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [pageError, setPageError] = useState(initialNotice);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const boardHost = useRef<HTMLDivElement>(null);
  const recognition = useRef<Recognition | null>(null);
  const threadEnd = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const classroomTeacherModel = useMemo(() => ({
    src: studioAssets.teacherModel,
    offset: '4.75 0 -4.25',
    orientation: '0deg 0deg 0deg',
    scale: '1.45 1.45 1.45',
  }), []);

  const fetchSessions = useCallback(async () => {
    const response = await fetch('/api/sessions', { cache: 'no-store' });
    const body = await response.json() as { sessions?: SessionRow[]; lessonReady?: boolean; error?: string };
    if (!response.ok) throw new Error(body.error || 'Your lesson list could not be loaded.');

    const available = body.sessions ?? [];
    const requested = available.find((item) => item.session_id === requestedSessionId);
    const active = available.find((item) => item.status === 'active');
    let selectedSessionId = requested?.session_id ?? active?.session_id ?? '';
    let nextSessions = available;

    if (!selectedSessionId) {
      const created = await fetch('/api/sessions', { method: 'POST' });
      const result = await created.json() as { session?: { sessionId: string }; error?: string };
      if (!created.ok || !result.session) throw new Error(result.error || 'A lesson could not be started.');
      selectedSessionId = result.session.sessionId;
      nextSessions = [{
        session_id: selectedSessionId,
        status: 'active',
        updated_at: new Date().toISOString(),
      }];
    }

    return {
      sessions: nextSessions,
      lessonReady: body.lessonReady ?? false,
      sessionId: selectedSessionId,
    };
  }, [requestedSessionId]);

  useEffect(() => {
    if (initialNotice) return;
    let mounted = true;
    void fetchSessions().then((snapshot) => {
      if (!mounted) return;
      setSessions(snapshot.sessions);
      setLessonReady(snapshot.lessonReady);
      setSessionId(snapshot.sessionId);
    }).catch((error: unknown) => {
      if (mounted) setPageError(error instanceof Error ? error.message : 'Teacher could not connect to your classroom.');
    });
    return () => { mounted = false; recognition.current?.stop(); };
  }, [initialNotice, fetchSessions]);

  useEffect(() => {
    if (!sessionId) return;
    let mounted = true;
    void fetch(`/api/sessions/${encodeURIComponent(sessionId)}`, { cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json() as {
          messages?: Array<{ message_id: string; role: 'user' | 'assistant'; content: string }>;
          turns?: Array<{ response: BrainResponse }>;
          error?: string;
        };
        if (!response.ok) throw new Error(body.error || 'Lesson history could not be loaded.');
        if (!mounted) return;
        setMessages((body.messages ?? []).map((item) => ({ id: item.message_id, role: item.role, content: item.content })));
        setAnswer(body.turns?.at(-1)?.response ?? null);
        setPageError('');
      })
      .catch((error: unknown) => { if (mounted) setPageError(error instanceof Error ? error.message : 'Lesson history could not be loaded.'); });
    return () => { mounted = false; };
  }, [sessionId]);

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, streamText, busy]);

  useEffect(() => {
    if (!answer || !boardHost.current) return;
    let dispose: (() => void) | undefined;
    let cancelled = false;
    void Promise.all([
      import('@nerdlyy/board'),
      import('@nerdlyy/renderer'),
    ]).then(([boardModule, rendererModule]) => {
      if (cancelled || !boardHost.current) return;
      const presentation = boardModule.presentationFromBrainResponse(answer, {
        id: `lesson-${answer.turnId.replace(/[^a-zA-Z0-9._:-]/gu, '-')}`,
        title: 'On the board',
        subtitle: answer.teaching.strategy.replaceAll('-', ' '),
        layout: 'split',
      });
      const instance = new boardModule.TeachingBoard(boardHost.current, presentation, {
        visualAdapters: {
          'nerdlyy-renderer-v1': {
            mount(target, scene) {
              const markup = rendererModule.renderSceneToSvg(scene);
              const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
              target.replaceChildren(document.importNode(parsed.documentElement, true));
              return () => target.replaceChildren();
            },
          },
        },
      });
      dispose = () => instance.destroy();
    }).catch((error: unknown) => {
      setPageError(error instanceof Error ? 'The lesson was saved, but its board could not be displayed.' : 'The board could not be displayed.');
    });
    return () => { cancelled = true; dispose?.(); };
  }, [answer]);

  const startNewLesson = async () => {
    setPageError('');
    try {
      const response = await fetch('/api/sessions', { method: 'POST' });
      const body = await response.json() as { session?: { sessionId: string }; error?: string };
      if (!response.ok || !body.session) throw new Error(body.error || 'A new lesson could not be started.');
      setSessions((items) => [{ session_id: body.session!.sessionId, status: 'active', updated_at: new Date().toISOString() }, ...items]);
      setSessionId(body.session.sessionId);
      setMessages([]);
      setAnswer(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'A new lesson could not be started.');
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy || !sessionId) return;
    setDraft('');
    setBusy(true);
    setStreamText('');
    setPageError('');
    const userMessage: ChatMessage = { id: `local-user-${crypto.randomUUID()}`, role: 'user', content: message };
    const assistantId = `local-assistant-${crypto.randomUUID()}`;
    setMessages((items) => [...items, userMessage, { id: assistantId, role: 'assistant', content: '', pending: true }]);
    try {
      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ version: '1', requestId: `req_${crypto.randomUUID()}`, turnId: `turn_${crypto.randomUUID()}`, sessionId, message, locale: navigator.language }),
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || 'Teacher could not answer right now.');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const finalResponse: { current: BrainResponse | null } = { current: null };
      const handleFrame = (frame: string) => {
        const parsed = receiveEvent(frame);
        if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return;
        if (parsed.event === 'content.text.delta') {
          const delta = (parsed.data as { data?: { text?: string } }).data?.text;
          if (delta) setStreamText((current) => current + delta);
        } else if (parsed.event === 'content.text.reset') {
          setStreamText('');
        } else if (parsed.event === 'lesson.completed') {
          finalResponse.current = parsed.data as BrainResponse;
        } else if (parsed.event === 'lesson.error') {
          throw new Error((parsed.data as { message?: string }).message || 'Teacher could not finish the lesson.');
        }
      };
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/u);
        buffer = frames.pop() ?? '';
        for (const frame of frames) handleFrame(frame);
        if (done) break;
      }
      if (buffer.trim()) handleFrame(buffer);
      const completed = finalResponse.current;
      if (!completed) throw new Error('The lesson stream ended before Teacher completed a response.');
      setAnswer(completed);
      setMessages((items) => items.map((item) => item.id === assistantId
        ? { ...item, content: completed.response.text, pending: false }
        : item));
      if (voiceEnabled && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(completed.response.text));
      }
      setStreamText('');
      void fetchSessions().then((snapshot) => {
        setSessions(snapshot.sessions);
        setLessonReady(snapshot.lessonReady);
      }).catch(() => {});
    } catch (error) {
      setMessages((items) => items.filter((item) => item.id !== assistantId));
      const internalMessage = error instanceof Error ? error.message : '';
      setPageError(internalMessage.toLowerCase().includes('sign in')
        ? 'Please sign in to continue your lesson.'
        : 'I’m having a little trouble preparing your lesson right now. Please try again in a moment.');
    } finally {
      setBusy(false);
      setStreamText('');
    }
  };

  const toggleMicrophone = () => {
    if (listening) { recognition.current?.stop(); setListening(false); return; }
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => Recognition;
      webkitSpeechRecognition?: new () => Recognition;
    };
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognition) { setPageError('Speech input is not available in this browser. You can still type your question.'); return; }
    const instance = new SpeechRecognition();
    instance.lang = navigator.language;
    instance.interimResults = false;
    instance.onresult = (result) => {
      const phrase = Array.from(result.results).map((item) => item[0]?.transcript ?? '').join(' ').trim();
      if (phrase) setDraft((current) => `${current}${current ? ' ' : ''}${phrase}`);
    };
    instance.onend = () => setListening(false);
    instance.onerror = () => { setListening(false); setPageError('Microphone input stopped. Check your browser’s microphone permission and try again.'); };
    recognition.current = instance;
    try { instance.start(); setListening(true); } catch { setPageError('Microphone input could not start.'); }
  };

  const signOut = async () => {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace('/');
    router.refresh();
  };

  return (
    <div className={styles.page}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/">Nerdlyy <span>LEARNING STUDIO</span></Link>
        <div className={styles.teacherCard}>
          <div className={styles.portrait}><img src={brandAssets.teacher.src} alt={brandAssets.teacher.alt} /></div>
          <div className={styles.teacherInfo}><span className={`${styles.onlineDot} ${!lessonReady ? styles.offlineDot : ''}`} /> <span>{lessonReady ? 'Teacher is ready' : 'Classroom setup needed'}</span></div>
          <p>Ask a question, work through an idea, or request an example. We’ll put it on the board together.</p>
        </div>
        <div className={styles.sessionHeading}><span>Recent lessons</span><button type="button" onClick={startNewLesson} aria-label="Start a new lesson"><Plus size={17} /></button></div>
        <div className={styles.sessionList}>
          {sessions.map((session, index) => <button key={session.session_id} type="button" className={`${styles.sessionButton} ${session.session_id === sessionId ? styles.sessionActive : ''}`} onClick={() => setSessionId(session.session_id)}>
            <BookOpen size={16} aria-hidden="true" /><span>Lesson {sessions.length - index}</span>
          </button>)}
        </div>
        <div className={styles.sidebarFooter}><button onClick={signOut} type="button"><LogOut size={16} /> Sign out</button></div>
      </aside>
      <main className={styles.workroom}>
        <header className={styles.topbar}><div><span className={styles.eyebrow}>Teacher · PERSONAL CLASSROOM</span><h1>Let’s learn something.</h1></div><Link href="/dashboard" className={styles.progressLink}>Learning progress <ArrowUp size={14} /></Link></header>
        <section className={studioStyles.stage} aria-label="Nerdlyy 3D teaching room">
          <ModelViewer
            className={studioStyles.room}
            src={studioAssets.roomModel}
            poster={studioAssets.roomPoster}
            alt="Nerdlyy's 3D teaching room with the digital board, hologram table, and Teacher stage. Drag to explore."
            cameraOrbit="15deg 72deg auto"
            extraModel={classroomTeacherModel}
          />
          <span className={studioStyles.label}>THE NERDLLYY TEACHING STUDIO · DRAG TO EXPLORE</span>
        </section>
        <div className={styles.lessonArea}>
          <section className={styles.conversation} aria-label="Lesson conversation">
            {messages.length === 0 && <div className={styles.welcome}><div className={styles.welcomeIcon}><BookOpen size={24} /></div><h2>What would you like to understand?</h2><p>Try asking for an explanation, a worked example, or a step-by-step lesson.</p><div className={styles.suggestions}>{['Explain a tricky idea simply', 'Help me solve a problem', 'Show me an example'].map((item) => <button type="button" key={item} onClick={() => setDraft(item)}>{item}</button>)}</div></div>}
            <div className={styles.messageList}>
              {messages.map((message) => <article key={message.id} className={`${styles.message} ${message.role === 'user' ? styles.userMessage : styles.assistantMessage}`}>
                {message.role === 'assistant' && <img className={styles.messageAvatar} src={brandAssets.teacher.src} alt="" />}
                <div className={styles.bubble}><span className={styles.messageRole}>{message.role === 'user' ? 'You' : 'Teacher'}</span>
                  <p>{message.pending ? (streamText || 'Thinking through this with you…') : message.content}</p>
                  {message.role === 'assistant' && message.content && <button className={styles.speakButton} type="button" onClick={() => { if ('speechSynthesis' in window) window.speechSynthesis.speak(new SpeechSynthesisUtterance(message.content)); }}><Volume2 size={15} /> Listen</button>}
                </div>
              </article>)}
              {busy && !messages.some((message) => message.pending) && <div className={styles.activity}><LoaderCircle size={16} className={styles.spin} /> Teacher is preparing the lesson…</div>}
              <div ref={threadEnd} />
            </div>
            {pageError && <p className={styles.errorNotice} role="alert">{pageError}</p>}
            <form className={styles.composer} onSubmit={sendMessage}>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Teacher anything you’re learning…" maxLength={12000} rows={2} disabled={busy || !sessionId} aria-label="Your question for Teacher" />
              <div className={styles.composerActions}><div><button type="button" className={`${styles.toolButton} ${listening ? styles.listening : ''}`} onClick={toggleMicrophone} aria-label={listening ? 'Stop voice input' : 'Use voice input'}><Mic size={17} />{listening ? 'Listening' : 'Speak'}</button><label className={styles.voiceToggle}><input type="checkbox" checked={voiceEnabled} onChange={(event) => setVoiceEnabled(event.target.checked)} /> Read answers aloud</label></div><button type="submit" className={styles.sendButton} disabled={busy || !draft.trim() || !sessionId} aria-label="Send message"><ArrowUp size={19} /></button></div>
            </form>
            <p className={styles.disclaimer}>Teacher can make mistakes. Ask follow-up questions and check important facts.</p>
          </section>
          <aside className={styles.boardPanel} aria-label="Lesson board"><div className={styles.boardHeader}><span>THE BOARD</span><span>Lesson notes</span></div>
            {answer ? <div ref={boardHost} className={styles.boardHost} /> : <div className={styles.boardEmpty}><div className={styles.boardGrid} aria-hidden="true" /><div className={styles.boardEmptyText}><span>IDEAS TAKE SHAPE HERE</span><p>Your lesson notes, examples, and visuals will appear on the board.</p></div></div>}
            <div className={styles.roomNote}><span className={styles.roomLight} /> SESSION SAVES AS YOU LEARN</div>
          </aside>
        </div>
      </main>
    </div>
  );
}
