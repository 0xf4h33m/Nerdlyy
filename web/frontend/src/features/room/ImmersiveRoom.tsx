'use client';

import { useState, type FormEvent } from 'react';
import { ArrowUp, LoaderCircle, Mic, Volume2 } from 'lucide-react';
import type { BrainResponse } from '@nerdlyy/brain';
import { studioAssets } from '../../assets/assetRegistry';
import { ModelViewer } from '../../components/3d/ModelViewer';
import styles from './ImmersiveRoom.module.css';

type Session = { sessionId: string };
type RoomEvent = { event: string; data: unknown };

function parseEvent(frame: string): RoomEvent | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of frame.split(/\r?\n/u)) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) data.push(line.slice(5).trim());
  }
  if (!data.length) return null;
  try { return { event, data: JSON.parse(data.join('\n')) as unknown }; } catch { return null; }
}

export function ImmersiveRoom() {
  const [sessionId, setSessionId] = useState('');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [streamText, setStreamText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const askNova = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = question.trim();
    if (!message || busy) return;
    setQuestion('');
    setBusy(true);
    setError('');
    setAnswer('');
    setStreamText('');

    try {
      let activeSession = sessionId;
      if (!activeSession) {
        const sessionsResponse = await fetch('/api/sessions', { cache: 'no-store' });
        const sessionsBody = await sessionsResponse.json() as { sessions?: Array<{ session_id: string; status: string }>; error?: string };
        if (!sessionsResponse.ok) throw new Error(sessionsBody.error || 'Sign in to start a lesson with NOVA.');
        activeSession = sessionsBody.sessions?.find((item) => item.status === 'active')?.session_id ?? '';
        if (!activeSession) {
          const created = await fetch('/api/sessions', { method: 'POST' });
          const createdBody = await created.json() as { session?: Session; error?: string };
          if (!created.ok || !createdBody.session) throw new Error(createdBody.error || 'A lesson could not be started.');
          activeSession = createdBody.session.sessionId;
        }
        setSessionId(activeSession);
      }

      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          version: '1',
          requestId: `req_${crypto.randomUUID()}`,
          turnId: `turn_${crypto.randomUUID()}`,
          sessionId: activeSession,
          message,
          locale: navigator.language,
        }),
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || 'NOVA could not answer right now.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completed: BrainResponse | null = null;
      const handleFrame = (frame: string) => {
        const parsed = parseEvent(frame);
        if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return;
        if (parsed.event === 'content.text.delta') {
          const delta = (parsed.data as { data?: { text?: string } }).data?.text;
          if (delta) setStreamText((current) => current + delta);
        } else if (parsed.event === 'content.text.reset') {
          setStreamText('');
        } else if (parsed.event === 'lesson.completed') {
          completed = parsed.data as BrainResponse;
        } else if (parsed.event === 'lesson.error') {
          throw new Error((parsed.data as { message?: string }).message || 'NOVA could not finish the lesson.');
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
      if (!completed) throw new Error('The lesson ended before NOVA completed her explanation.');
      setAnswer(completed.response.text);
      setStreamText('');
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(new SpeechSynthesisUtterance(completed.response.text));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'The lesson could not be started.');
      setStreamText('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.room}>
      <ModelViewer
        className={styles.scene}
        src={studioAssets.roomModel}
        poster={studioAssets.roomPoster}
        alt="NOVA stands inside the Nerdlyy teaching studio, facing the learner with the digital board behind her."
        cameraControls={false}
        cameraTarget="4.75m 1.1m -4.25m"
        cameraOrbit="0deg 90deg 5m"
        fieldOfView="55deg"
        minCameraOrbit="auto auto 1m"
        maxFieldOfView="75deg"
        extraModel={{
          src: studioAssets.novaRoomModel,
          offset: '4.75 0 -4.25',
          orientation: '0deg 0deg 0deg',
          scale: '1.45 1.45 1.45',
        }}
      />
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.identity}><span className={styles.liveDot} /> NERDLLYY TEACHING STUDIO <span className={styles.divider}>/</span> NOVA
      </div>

      <section className={styles.board} aria-label="NOVA's teaching board" aria-live="polite">
        <div className={styles.boardTop}><span>THE DIGITAL BOARD</span><span className={styles.boardLight}>● LIVE</span></div>
        {answer || streamText ? (
          <div className={styles.explanation}>
            <h1>{busy ? 'NOVA IS EXPLAINING' : 'LET’S WORK THROUGH IT'}</h1>
            <p>{streamText || answer}</p>
          </div>
        ) : (
          <div className={styles.boardWelcome}>
            <span>READY WHEN YOU ARE</span>
            <h1>What are you curious about?</h1>
            <p>Ask NOVA a question. Your explanation will appear here on the board.</p>
          </div>
        )}
      </section>

      <div className={styles.teacherCue}>
        <span className={styles.teacherSpark} aria-hidden="true">✳</span>
        <div><strong>NOVA</strong><span>Your teaching companion</span></div>
        {busy && <LoaderCircle className={styles.spinner} size={17} aria-label="NOVA is preparing an explanation" />}
      </div>

      <section className={styles.lesson} aria-label="Ask NOVA">
        <div className={styles.lessonHeader}><span>YOUR LESSON</span><span>Private · One to one</span></div>
        {error && <div className={styles.error} role="alert">{error}{error.toLowerCase().includes('sign in') && <a href="/signin?next=%2Froom">Sign in</a>}</div>}
        <form className={styles.composer} onSubmit={askNova}>
          <textarea value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask NOVA anything you’re learning…" maxLength={12000} rows={1} disabled={busy} aria-label="Your question for NOVA" />
          <div className={styles.composerActions}>
            <span><Volume2 size={15} aria-hidden="true" /> NOVA will speak her explanation</span>
            <button type="submit" aria-label="Ask NOVA" disabled={busy || !question.trim()}>{busy ? <LoaderCircle size={19} className={styles.spinner} /> : <ArrowUp size={19} />}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
