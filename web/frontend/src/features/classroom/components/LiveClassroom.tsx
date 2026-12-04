'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUp, AudioLines, BookOpen, LoaderCircle, LogOut, Mic, MicOff, Plus, Square, Target } from 'lucide-react';
import { ClassroomLiveVoice, type LiveVoiceState } from '../voice/ClassroomLiveVoice';
import type { BrainResponse } from '@nerdlyy/brain';
import { createSupabaseBrowserClient } from '../../../lib/supabase/browser';
import { brandAssets, studioAssets } from '../../../assets/assetRegistry';
import { ModelViewer } from '../../../components/3d/ModelViewer';
import studioStyles from '../../../components/3d/TeachingStudioStage.module.css';
import styles from './LiveClassroom.module.css';

type ChatMessage = { id: string; role: 'user'; content: string };
type SessionRow = { session_id: string; status: 'active' | 'closed'; updated_at: string };
type StreamEvent = { event: string; data: unknown };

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
  const [busy, setBusy] = useState(false);
  const [voiceState, setVoiceState] = useState<LiveVoiceState | 'idle'>('idle');
  const [teacherTranscript, setTeacherTranscript] = useState('');
  const [pageError, setPageError] = useState(initialNotice);
  const boardHost = useRef<HTMLDivElement>(null);
  const liveVoice = useRef<ClassroomLiveVoice | null>(null);
  const threadEnd = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef(sessionId);
  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);
  const activeLessonRequest = useRef<AbortController | null>(null);
  const activeVoiceRequest = useRef<AbortController | null>(null);
  const sessionNavigationSequence = useRef(0);
  const voiceTurnSequence = useRef(0);
  const shouldAutoScroll = useRef(true);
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
      if (mounted) setPageError(error instanceof Error ? error.message : 'Teacher could not connect to the classroom.');
    });
    return () => {
      mounted = false;
      activeLessonRequest.current?.abort();
      activeLessonRequest.current = null;
      activeVoiceRequest.current?.abort();
      activeVoiceRequest.current = null;
      voiceTurnSequence.current += 1;
      liveVoice.current?.close();
      liveVoice.current = null;
    };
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
        setMessages((body.messages ?? []).filter((item) => item.role === 'user').map((item) => ({ id: item.message_id, role: 'user' as const, content: item.content })));
        setAnswer(body.turns?.at(-1)?.response ?? null);
        setPageError('');
      })
      .catch((error: unknown) => { if (mounted) setPageError(error instanceof Error ? error.message : 'Lesson history could not be loaded.'); });
    return () => { mounted = false; };
  }, [sessionId]);

  useEffect(() => {
    if (shouldAutoScroll.current) {
      threadEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, busy]);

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
      if (cancelled) return;
      setPageError(error instanceof Error ? 'The lesson was saved, but its board could not be displayed.' : 'The board could not be displayed.');
    });
    return () => { cancelled = true; dispose?.(); };
  }, [answer]);

  const startNewLesson = async () => {
    const navigationSequence = ++sessionNavigationSequence.current;
    activeLessonRequest.current?.abort();
    activeLessonRequest.current = null;
    activeVoiceRequest.current?.abort();
    activeVoiceRequest.current = null;
    setBusy(false);
    voiceTurnSequence.current += 1;
    liveVoice.current?.close();
    liveVoice.current = null;
    setVoiceState('idle');
    setTeacherTranscript('');
    setPageError('');
    try {
      const response = await fetch('/api/sessions', { method: 'POST' });
      const body = await response.json() as { session?: { sessionId: string }; error?: string };
      if (!response.ok || !body.session) throw new Error(body.error || 'A new lesson could not be started.');
      if (navigationSequence !== sessionNavigationSequence.current) return;
      setSessions((items) => [{ session_id: body.session!.sessionId, status: 'active', updated_at: new Date().toISOString() }, ...items]);
      setSessionId(body.session.sessionId);
      setMessages([]);
      setAnswer(null);
      shouldAutoScroll.current = true;
    } catch (error) {
      if (navigationSequence !== sessionNavigationSequence.current) return;
      setPageError(error instanceof Error ? error.message : 'A new lesson could not be started.');
    }
  };

  const sendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || busy || !sessionId) return;
    const requestSessionId = sessionId;
    const controller = new AbortController();
    // A newer typed turn supersedes any in-flight voice transcript response.
    activeVoiceRequest.current?.abort();
    activeVoiceRequest.current = null;
    voiceTurnSequence.current += 1;
    activeLessonRequest.current?.abort();
    activeLessonRequest.current = controller;
    setDraft('');
    setBusy(true);
    setPageError('');
    const userMessage: ChatMessage = { id: `local-user-${crypto.randomUUID()}`, role: 'user', content: message };
    // Teacher explanations are rendered on the teaching board, never duplicated in chat.
    setMessages((items) => [...items, userMessage]);
    liveVoice.current?.sendText(message);
    try {
      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ version: '1', requestId: `req_${crypto.randomUUID()}`, turnId: `turn_${crypto.randomUUID()}`, sessionId: requestSessionId, message, locale: navigator.language }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string; retryAfterSeconds?: number; quota?: boolean };
        const retryAfter = Number(body.retryAfterSeconds);
        const message = body.error || (response.status === 429
          ? 'Teacher is receiving too many requests. Please wait briefly and try again.'
          : 'Teacher could not answer right now.');
        throw new Error(body.quota && retryAfter > 0 ? `${message} You can try again in ${retryAfter} seconds.` : message);
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      const finalResponse: { current: BrainResponse | null } = { current: null };
      const handleFrame = (frame: string) => {
        const parsed = receiveEvent(frame);
        if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return;
        if (parsed.event === 'lesson.completed') {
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
      if (controller.signal.aborted || sessionIdRef.current !== requestSessionId) return;
      if (!completed) throw new Error('The lesson stream ended before Teacher completed a response.');
      setAnswer(completed);
      void fetchSessions().then((snapshot) => {
        setSessions(snapshot.sessions);
        setLessonReady(snapshot.lessonReady);
      }).catch(() => {});
    } catch (error) {
      if (controller.signal.aborted || sessionIdRef.current !== requestSessionId) return;
      const messageText = error instanceof Error ? error.message : '';
      setPageError(messageText.toLowerCase().includes('sign in')
        ? 'Please sign in to continue your lesson.'
        : messageText || 'Teacher could not complete that lesson. Please try again in a moment.');
    } finally {
      if (activeLessonRequest.current === controller) {
        activeLessonRequest.current = null;
        setBusy(false);
      }
    }
  };

  const syncVoiceTurnToBoard = async (message: string, requestSessionId: string) => {
    const cleanMessage = message.trim();
    if (!cleanMessage || !requestSessionId || sessionIdRef.current !== requestSessionId) return;
    const turnSequence = ++voiceTurnSequence.current;
    activeVoiceRequest.current?.abort();
    const controller = new AbortController();
    activeVoiceRequest.current = controller;
    setMessages((items) => [...items, { id: `voice-user-${crypto.randomUUID()}`, role: 'user', content: cleanMessage }]);
    try {
      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ version: '1', requestId: `voice_req_${crypto.randomUUID()}`, turnId: `voice_turn_${crypto.randomUUID()}`, sessionId: requestSessionId, message: cleanMessage, locale: navigator.language }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || 'The spoken question was heard, but lesson notes could not be updated.');
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completed: BrainResponse | null = null;
      const handleFrame = (frame: string) => {
        const parsed = receiveEvent(frame);
        if (parsed?.event === 'lesson.completed') completed = parsed.data as BrainResponse;
        if (parsed?.event === 'lesson.error') throw new Error((parsed.data as { message?: string }).message || 'Lesson notes could not be updated.');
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
      if (controller.signal.aborted || sessionIdRef.current !== requestSessionId || turnSequence !== voiceTurnSequence.current) return;
      if (completed) setAnswer(completed);
      else throw new Error('The spoken lesson notes did not finish rendering.');
    } catch (error) {
      if (controller.signal.aborted || sessionIdRef.current !== requestSessionId || turnSequence !== voiceTurnSequence.current) return;
      setPageError(error instanceof Error ? error.message : 'The spoken question could not be added to lesson notes.');
    } finally {
      if (activeVoiceRequest.current === controller) activeVoiceRequest.current = null;
    }
  };

  const startLiveVoice = async () => {
    if (!sessionId || liveVoice.current) return;
    setPageError('');
    setTeacherTranscript('');
    const voiceSessionId = sessionId;
    const instance = new ClassroomLiveVoice({
      onState: (state) => {
        setVoiceState(state);
        if (state === 'listening' || state === 'interrupted') setTeacherTranscript('');
      },
      onUserTurn: (text) => {
        if (sessionIdRef.current === voiceSessionId) void syncVoiceTurnToBoard(text, voiceSessionId);
      },
      onTeacherTranscript: setTeacherTranscript,
      onError: setPageError,
    }, [
      messages.slice(-8).map((item) => `Learner: ${item.content}`).join('\n'),
      answer?.response.text ? `Latest lesson explanation: ${answer.response.text}` : 'No previous lesson notes yet.',
    ].join('\n\n'));
    liveVoice.current = instance;
    try {
      await instance.start();
    } catch (error) {
      // Ending a session while it is still connecting is an intentional cancel,
      // not a connection failure. Ignore late errors from replaced sessions too.
      if (liveVoice.current !== instance || instance.isClosed) return;
      instance.close();
      liveVoice.current = null;
      setVoiceState('failed');
      setPageError(error instanceof Error ? error.message : 'Live voice could not start.');
    }
  };

  const stopLiveVoice = () => {
    liveVoice.current?.close();
    liveVoice.current = null;
    setTeacherTranscript('');
    setVoiceState('idle');
  };

  const interruptTeacher = () => liveVoice.current?.interrupt();

  const signOut = async () => {
    await createSupabaseBrowserClient().auth.signOut();
    router.replace('/');
    router.refresh();
  };

  return (
    <div className={styles.page}>
      <aside className={styles.sidebar}>
        <Link className={styles.brand} href="/">nerdlyy.tech <span>LEARNING STUDIO</span></Link>
        <div className={styles.teacherCard}>
          <div className={styles.portrait}><img src={brandAssets.teacher.src} alt={brandAssets.teacher.alt} /></div>
          <div className={styles.teacherInfo}><span className={`${styles.onlineDot} ${!lessonReady ? styles.offlineDot : ''}`} /> <span>{lessonReady ? 'Teacher is ready' : 'Classroom setup needed'}</span></div>
          <p>Ask a question, work through an idea, or request an example. We’ll put it on the board together.</p>
        </div>
        <div className={styles.sessionHeading}><span>Recent lessons</span><button type="button" onClick={startNewLesson} aria-label="Start a new lesson"><Plus size={17} /></button></div>
        <div className={styles.sessionList}>
          {sessions.map((session, index) => <button key={session.session_id} type="button" className={`${styles.sessionButton} ${session.session_id === sessionId ? styles.sessionActive : ''}`} onClick={() => {
            sessionNavigationSequence.current += 1;
            activeLessonRequest.current?.abort();
            activeLessonRequest.current = null;
            activeVoiceRequest.current?.abort();
            activeVoiceRequest.current = null;
            setBusy(false);
            voiceTurnSequence.current += 1;
            liveVoice.current?.close();
            liveVoice.current = null;
            setVoiceState('idle');
            setTeacherTranscript('');
            setMessages([]);
            setAnswer(null);
            setPageError('');
            shouldAutoScroll.current = true;
            setSessionId(session.session_id);
          }}>
            <BookOpen size={16} aria-hidden="true" /><span>Lesson {sessions.length - index}</span>
          </button>)}
        </div>
        <div className={styles.sidebarFooter}><button onClick={signOut} type="button"><LogOut size={16} /> Sign out</button></div>
      </aside>
      <section className={styles.workroom}>
        <header className={styles.topbar}><div><span className={styles.eyebrow}>Teacher · PERSONAL CLASSROOM</span><h1>Let’s learn something.</h1></div><Link href="/dashboard" className={styles.progressLink}>Learning progress <ArrowUp size={14} /></Link></header>
        <section className={studioStyles.stage} aria-label="nerdlyy.tech 3D teaching room">
          <ModelViewer
            className={studioStyles.room}
            src={studioAssets.roomModel}
            poster={studioAssets.roomPoster}
            alt="nerdlyy.tech's 3D teaching room with the digital board, hologram table, and Teacher stage. Drag to explore."
            cameraOrbit="15deg 72deg auto"
            extraModel={classroomTeacherModel}
          />
          <span className={studioStyles.label}>THE NERDLLYY TEACHING STUDIO · DRAG TO EXPLORE</span>
        </section>
        <div className={styles.lessonArea}>
          <section className={styles.conversation} aria-label="Lesson conversation">
            {messages.length === 0 && <div className={styles.welcome}><div className={styles.welcomeIcon}><BookOpen size={24} /></div><h2>What would you like to understand?</h2><p>Try asking for an explanation, a worked example, or a step-by-step lesson.</p><div className={styles.suggestions}>{['Explain a tricky idea simply', 'Help me solve a problem', 'Show me an example'].map((item) => <button type="button" key={item} onClick={() => setDraft(item)}>{item}</button>)}</div></div>}
            <div className={styles.messageList} onScroll={(event) => {
              const element = event.currentTarget;
              shouldAutoScroll.current = element.scrollHeight - element.scrollTop - element.clientHeight < 120;
            }}>
              {messages.map((message) => <article key={message.id} className={`${styles.message} ${styles.userMessage}`}>
                <div className={styles.bubble}><span className={styles.messageRole}>You</span><p>{message.content}</p></div>
              </article>)}
              {busy && <div className={styles.activity}><LoaderCircle size={16} className={styles.spin} /> Teacher is preparing the lesson…</div>}
              <div ref={threadEnd} />
            </div>
            {pageError && <p className={styles.errorNotice} role="alert">{pageError}</p>}
            <form className={styles.composer} onSubmit={sendMessage}>
              <textarea value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Teacher anything you’re learning…" maxLength={12000} rows={2} disabled={busy || !sessionId} aria-label="Your question for Teacher" />
              <div className={styles.composerActions}><div>
                {voiceState === 'idle' || voiceState === 'failed' || voiceState === 'closed'
                  ? <button type="button" className={styles.toolButton} onClick={() => void startLiveVoice()} disabled={!sessionId || busy} aria-label="Start live voice conversation"><Mic size={17} />Start live voice</button>
                  : <button type="button" className={`${styles.toolButton} ${styles.listening}`} onClick={stopLiveVoice} aria-label="End live voice conversation"><MicOff size={17} />End voice</button>}
                {voiceState !== 'idle' && voiceState !== 'failed' && voiceState !== 'closed' && <span className={styles.voiceToggle}><AudioLines size={14} />{voiceState === 'connecting' ? 'Connecting…' : voiceState === 'thinking' ? 'Teacher is thinking · you can interrupt' : voiceState === 'speaking' ? 'Teacher speaking · you can interrupt' : voiceState === 'interrupted' ? 'Interrupted · listening' : 'Listening continuously'}</span>}
                {(voiceState === 'thinking' || voiceState === 'speaking') && <button type="button" className={styles.toolButton} onClick={interruptTeacher} aria-label="Interrupt Teacher"><Square size={14} />Interrupt</button>}
                {draft.trim().length >= 8 && <Link href={'/focus?goal=' + encodeURIComponent(draft.trim().slice(0, 240)) + '&source=teacher'} className={styles.toolButton}><Target size={14} />Plan in Focus</Link>}
              </div><button type="submit" className={styles.sendButton} disabled={busy || !draft.trim() || !sessionId} aria-label="Send message"><ArrowUp size={19} /></button></div>
              {teacherTranscript && voiceState !== 'idle' && <p className={styles.voiceTranscript} aria-live="polite">Teacher: {teacherTranscript}</p>}
            </form>
            <p className={styles.disclaimer}>Teacher can make mistakes. Ask follow-up questions and check important facts.</p>
          </section>
          <aside className={styles.boardPanel} aria-label="Lesson board"><div className={styles.boardHeader}><span>THE BOARD</span><span>Lesson notes</span></div>
            {answer ? <div ref={boardHost} className={styles.boardHost} /> : <div className={styles.boardEmpty}><div className={styles.boardGrid} aria-hidden="true" /><div className={styles.boardEmptyText}><span>IDEAS TAKE SHAPE HERE</span><p>Your lesson notes, examples, and visuals will appear on the board.</p></div></div>}
            <div className={styles.roomNote}><span className={styles.roomLight} /> SESSION SAVES AS YOU LEARN</div>
          </aside>
        </div>
      </section>
    </div>
  );
}
