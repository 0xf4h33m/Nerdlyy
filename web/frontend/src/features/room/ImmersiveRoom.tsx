'use client';

import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowUp,
  AudioLines,
  Camera,
  ChevronLeft,
  ChevronRight,
  Focus,
  LoaderCircle,
  Maximize2,
  Mic,
  Type,
  User,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
  type LucideIcon,
} from 'lucide-react';
import type { BrainResponse, LessonVisual } from '@nerdlyy/brain';
import { studioAssets } from '../../assets/assetRegistry';
import { roomFeatureAssets } from '../../assets/generated/feature-assets/roomAssets.generated';
import { ModelViewer } from '../../components/3d/ModelViewer';
import { TeachingBoardCanvas } from './TeachingBoardCanvas';
import styles from './ImmersiveRoom.module.css';

type Session = { sessionId: string };
type RoomEvent = { event: string; data: unknown };
type RoomMode = 'text' | 'voice' | 'text-to-voice';
type PovId = 'front' | 'close' | 'wide' | 'left' | 'right';

type ModeOption = {
  id: RoomMode;
  label: string;
  hint: string;
  io: string;
  icon: LucideIcon;
};

type PovPreset = {
  id: PovId;
  label: string;
  hint: string;
  theta: number;
  phi: number;
  zoom: number;
  fov: string;
  icon: LucideIcon;
};

type SpeechResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type SpeechResultEvent = { resultIndex: number; results: ArrayLike<SpeechResult> };
type SpeechErrorEvent = { error?: string };
type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

const MODES: ModeOption[] = [
  { id: 'text', label: 'Text', hint: 'Type & read', io: 'Text in · Text out', icon: Type },
  { id: 'voice', label: 'Voice', hint: 'Speak & listen', io: 'Voice in · Text + voice out', icon: Mic },
  { id: 'text-to-voice', label: 'Text to voice', hint: 'Type & listen', io: 'Text in · Text + voice out', icon: AudioLines },
];

const ROOM_TARGET = '2.25m 2.4m -4.25m';
const ROOM_CAMERA_TARGET = { x: 2.25, y: 2.4, z: -4.25 };
const BOARD_CENTER = { x: 0, y: 2.595, z: -6.01 };
const BOARD_WIDTH_METERS = 7.6;

const ZOOM_MIN_RADIUS = 8.8;
const ZOOM_MAX_RADIUS = 12.2;

function zoomToRadius(zoom: number) {
  return ZOOM_MAX_RADIUS - (zoom / 100) * (ZOOM_MAX_RADIUS - ZOOM_MIN_RADIUS);
}

const POV_PRESETS: PovPreset[] = [
  { id: 'front', label: 'Front', hint: 'NOVA and the board', theta: 0, phi: 84, zoom: 50, fov: '55deg', icon: User },
  { id: 'close', label: 'Close', hint: 'Closer to NOVA', theta: 0, phi: 83, zoom: 100, fov: '52deg', icon: Focus },
  { id: 'wide', label: 'Wide', hint: 'The whole studio', theta: 0, phi: 86, zoom: 0, fov: '58deg', icon: Maximize2 },
  { id: 'left', label: 'Left', hint: 'From the left side', theta: -7, phi: 84, zoom: 50, fov: '55deg', icon: ChevronLeft },
  { id: 'right', label: 'Right', hint: 'From the right side', theta: 7, phi: 84, zoom: 50, fov: '55deg', icon: ChevronRight },
];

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
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [streamText, setStreamText] = useState('');
  const [visuals, setVisuals] = useState<LessonVisual[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<RoomMode>('text');
  const [povId, setPovId] = useState<PovId>('front');
  const [zoom, setZoom] = useState(POV_PRESETS[0].zoom);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [roomSize, setRoomSize] = useState({ width: 0, height: 0 });

  const roomElement = useRef<HTMLDivElement>(null);
  const sessionIdRef = useRef('');
  const questionRef = useRef('');
  const busyRef = useRef(false);
  const modeRef = useRef<RoomMode>('text');
  const voiceBaseRef = useRef('');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const speechTokenRef = useRef(0);
  const lessonAbortRef = useRef<AbortController | null>(null);
  const lessonTokenRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const element = roomElement.current;
    if (!element) return;

    const measure = () => setRoomSize({
      width: element.clientWidth,
      height: element.clientHeight,
    });
    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const stopSpeaking = () => {
    speechTokenRef.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) return;
    const token = speechTokenRef.current + 1;
    speechTokenRef.current = token;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = navigator.language || 'en-US';
    utterance.rate = 0.98;
    utterance.onend = () => { if (speechTokenRef.current === token) setSpeaking(false); };
    utterance.onerror = () => { if (speechTokenRef.current === token) setSpeaking(false); };
    setSpeaking(true);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
    }
  };

  const updateQuestion = (value: string) => {
    questionRef.current = value;
    setQuestion(value);
  };

  const resizeComposer = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  };

  const askNova = async (message: string) => {
    const prompt = message.trim();
    if (!prompt) return;

    // Cancel any in-flight lesson so rapid submits cannot interleave state.
    lessonAbortRef.current?.abort();
    const abort = new AbortController();
    lessonAbortRef.current = abort;
    const token = lessonTokenRef.current + 1;
    lessonTokenRef.current = token;

    busyRef.current = true;
    setBusy(true);
    updateQuestion('');
    setError('');
    setVoiceNotice('');
    setAnswer('');
    setStreamText('');
    setVisuals([]);
    stopSpeaking();
    stopListening();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const isCurrent = () => lessonTokenRef.current === token && !abort.signal.aborted;

    try {
      let activeSession = sessionIdRef.current;
      if (!activeSession) {
        const sessionsResponse = await fetch('/api/sessions', { cache: 'no-store', signal: abort.signal });
        const sessionsBody = await sessionsResponse.json() as { sessions?: Array<{ session_id: string; status: string }>; error?: string };
        if (!sessionsResponse.ok) throw new Error(sessionsBody.error || 'Sign in to start a lesson with NOVA.');
        activeSession = sessionsBody.sessions?.find((item) => item.status === 'active')?.session_id ?? '';
        if (!activeSession) {
          const created = await fetch('/api/sessions', { method: 'POST', signal: abort.signal });
          const createdBody = await created.json() as { session?: Session; error?: string };
          if (!created.ok || !createdBody.session) throw new Error(createdBody.error || 'A lesson could not be started.');
          activeSession = createdBody.session.sessionId;
        }
        if (!isCurrent()) return;
        sessionIdRef.current = activeSession;
      }

      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          version: '1',
          requestId: `req_${crypto.randomUUID()}`,
          turnId: `turn_${crypto.randomUUID()}`,
          sessionId: activeSession,
          message: prompt,
          locale: navigator.language,
        }),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error || 'NOVA could not answer right now.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completed: BrainResponse | null = null;
      let streamError: string | null = null;

      const handleFrame = (frame: string) => {
        const parsed = parseEvent(frame);
        if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return;
        if (parsed.event === 'content.text.delta') {
          const delta = (parsed.data as { data?: { text?: string } }).data?.text;
          if (delta && isCurrent()) setStreamText((current) => current + delta);
        } else if (parsed.event === 'content.text.reset') {
          if (isCurrent()) setStreamText('');
        } else if (parsed.event === 'lesson.completed') {
          completed = parsed.data as BrainResponse;
        } else if (parsed.event === 'lesson.error') {
          streamError = (parsed.data as { message?: string }).message || 'NOVA could not finish the lesson.';
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/u);
        buffer = frames.pop() ?? '';
        for (const frame of frames) handleFrame(frame);
        if (streamError) throw new Error(streamError);
        if (done) break;
      }
      if (buffer.trim()) handleFrame(buffer);
      if (streamError) throw new Error(streamError);
      if (!isCurrent()) return;
      // The stream callback assigns this value asynchronously; the cast preserves
      // the runtime guard while avoiding TypeScript's closure-mutation false negative.
      const completedResponse = completed as BrainResponse | null;
      if (!completedResponse) throw new Error('The lesson ended before NOVA completed her explanation.');

      const finalText = completedResponse.response?.text ?? '';
      const finalVisuals = completedResponse.response?.presentation?.visuals ?? [];
      setAnswer(finalText);
      setVisuals(Array.isArray(finalVisuals) ? finalVisuals : []);
      setStreamText('');
      if (modeRef.current !== 'text' && finalText) speak(finalText);
    } catch (reason) {
      if (abort.signal.aborted || !isCurrent()) return;
      const message = reason instanceof Error ? reason.message : 'The lesson could not be started.';
      if (message.toLowerCase().includes('abort')) return;
      setError(message);
      setStreamText('');
    } finally {
      if (lessonTokenRef.current === token) {
        busyRef.current = false;
        setBusy(false);
        if (lessonAbortRef.current === abort) lessonAbortRef.current = null;
      }
    }
  };

  const stopListening = () => {
    const instance = recognitionRef.current;
    recognitionRef.current = null;
    if (instance) {
      instance.onresult = null;
      instance.onend = null;
      instance.onerror = null;
      try { instance.abort(); } catch { /* The browser may already have stopped it. */ }
    }
    setListening(false);
  };

  const startListening = () => {
    if (busyRef.current) return;
    setVoiceNotice('');
    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceNotice('Voice input is not available in this browser. You can still type your question.');
      return;
    }

    stopSpeaking();
    stopListening();
    const instance = new Recognition();
    voiceBaseRef.current = questionRef.current.trim();
    instance.lang = navigator.language || 'en-US';
    instance.continuous = false;
    instance.interimResults = true;
    instance.maxAlternatives = 1;

    instance.onresult = (event) => {
      let interim = '';
      let finalText = '';
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? '';
        if (result?.isFinal) finalText += `${transcript} `;
        else interim += transcript;
      }
      if (interim.trim()) {
        const base = voiceBaseRef.current;
        updateQuestion(base ? `${base} ${interim.trim()}` : interim.trim());
      }
      const phrase = finalText.trim();
      if (!phrase) return;
      const base = voiceBaseRef.current;
      const message = base ? `${base} ${phrase}` : phrase;
      updateQuestion(message);
      recognitionRef.current = null;
      setListening(false);
      try { instance.stop(); } catch { /* The browser may already have stopped it. */ }
      void askNova(message);
    };
    instance.onend = () => {
      if (recognitionRef.current === instance) recognitionRef.current = null;
      setListening(false);
    };
    instance.onerror = (event) => {
      if (recognitionRef.current === instance) recognitionRef.current = null;
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceNotice('Microphone access was blocked. Allow microphone access or type your question instead.');
      } else if (event.error === 'no-speech') {
        setVoiceNotice('I did not catch that. Try speaking again.');
      } else if (event.error !== 'aborted') {
        setVoiceNotice('Voice input stopped. Check your microphone and try again.');
      }
    };

    recognitionRef.current = instance;
    try {
      instance.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      setVoiceNotice('Voice input could not start. Check your microphone and try again.');
    }
  };

  const selectMode = (nextMode: RoomMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    setVoiceNotice('');
    if (nextMode !== 'voice') stopListening();
    if (nextMode === 'text') stopSpeaking();
  };

  const handleQuestionChange = (value: string) => {
    updateQuestion(value);
    // Defer resize so the controlled value is painted first.
    requestAnimationFrame(resizeComposer);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const message = question.trim();
    if (!message) return;
    stopListening();
    void askNova(message);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  useEffect(() => () => {
    lessonAbortRef.current?.abort();
    lessonTokenRef.current += 1;
    const instance = recognitionRef.current;
    if (instance) {
      instance.onresult = null;
      instance.onend = null;
      instance.onerror = null;
      try { instance.abort(); } catch { /* The browser may already have stopped it. */ }
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const modeOption = MODES.find((item) => item.id === mode) ?? MODES[0];
  const pov = POV_PRESETS.find((item) => item.id === povId) ?? POV_PRESETS[0];
  const compactViewport = roomSize.width > 0 && roomSize.width < 720;
  const roomCameraTarget = compactViewport
    ? { x: 0.3, y: ROOM_CAMERA_TARGET.y, z: ROOM_CAMERA_TARGET.z }
    : ROOM_CAMERA_TARGET;
  const cameraTarget = compactViewport
    ? `${roomCameraTarget.x}m ${roomCameraTarget.y}m ${roomCameraTarget.z}m`
    : ROOM_TARGET;
  const thetaRadians = (pov.theta * Math.PI) / 180;
  const phiRadians = (pov.phi * Math.PI) / 180;
  const cameraDirection = {
    x: Math.sin(phiRadians) * Math.sin(thetaRadians),
    y: Math.cos(phiRadians),
    z: Math.sin(phiRadians) * Math.cos(thetaRadians),
  };
  const targetToBoardDot =
    (BOARD_CENTER.x - roomCameraTarget.x) * cameraDirection.x +
    (BOARD_CENTER.y - roomCameraTarget.y) * cameraDirection.y +
    (BOARD_CENTER.z - roomCameraTarget.z) * cameraDirection.z;
  const verticalFovRadians = (Number.parseFloat(pov.fov) * Math.PI) / 180;
  const boardHorizontalFactor = Math.sqrt(1 - cameraDirection.x ** 2);
  const targetBoardWidth = Math.max(1, roomSize.width * 0.88);
  const requiredBoardDepth = roomSize.height > 0
    ? (roomSize.height * BOARD_WIDTH_METERS * boardHorizontalFactor) /
      (2 * targetBoardWidth * Math.tan(verticalFovRadians / 2))
    : 0;
  const mobileFitRadius = Math.max(
    ZOOM_MAX_RADIUS,
    requiredBoardDepth + targetToBoardDot,
  );
  const cameraRadius = compactViewport
    ? mobileFitRadius + (1 - zoom / 100) * 3.2
    : zoomToRadius(zoom);
  const cameraOrbit = `${pov.theta}deg ${pov.phi}deg ${cameraRadius.toFixed(2)}m`;
  const maxCameraRadius = Math.max(ZOOM_MAX_RADIUS, cameraRadius + 0.5);

  return (
    <div ref={roomElement} className={styles.room}>
      <ModelViewer
        className={styles.scene}
        loading="eager"
        src={studioAssets.roomModel}
        poster={studioAssets.roomPoster}
        alt="NOVA stands inside the Nerdlyy teaching studio, facing the learner with the digital board behind her."
        cameraTarget={cameraTarget}
        cameraOrbit={cameraOrbit}
        fieldOfView={pov.fov}
        cameraControls={false}
        minCameraOrbit={`-9deg 80deg ${ZOOM_MIN_RADIUS.toFixed(1)}m`}
        maxCameraOrbit={`9deg 90deg ${maxCameraRadius.toFixed(2)}m`}
        maxFieldOfView="62deg"
        extraModel={{
          src: studioAssets.novaRoomModel,
          offset: '4.75 0 -4.25',
          scale: '1.45 1.45 1.45',
        }}
        // Not an overlay: this renders the lesson onto the room model's board mesh (see TeachingBoardCanvas).
        hotspot={<TeachingBoardCanvas text={streamText || answer} busy={busy} visuals={visuals} />}
      />
      <img className={styles.roomTexture} src={roomFeatureAssets.navyRadial} alt="" aria-hidden="true" />
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.identity}>
        <span className={styles.liveDot} aria-hidden="true" />
        NERDLYY TEACHING STUDIO
        <span className={styles.divider} aria-hidden="true">/</span>
        NOVA
        {busy ? <span className={styles.srOnly} role="status">NOVA is preparing a lesson</span> : null}
      </div>

      <div className={styles.povStack}>
        <div className={styles.povBar} role="group" aria-label="Camera angle">
          <span className={styles.povLabel}><Camera size={14} aria-hidden="true" /><span>POV</span></span>
          {POV_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const active = preset.id === povId;
            return (
              <button
                key={preset.id}
                type="button"
                className={`${styles.povButton} ${active ? styles.povActive : ''}`}
                aria-pressed={active}
                aria-label={`${preset.label} view — ${preset.hint}`}
                title={`${preset.label} — ${preset.hint}`}
                onClick={() => {
                  setPovId(preset.id);
                  setZoom(preset.zoom);
                }}
              >
                <Icon size={15} aria-hidden="true" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        <div className={styles.zoomBar}>
          <span className={styles.zoomLabel} aria-hidden="true">Zoom</span>
          <ZoomOut className={styles.zoomIcon} size={14} aria-hidden="true" />
          <input
            className={styles.zoomSlider}
            type="range"
            min={0}
            max={100}
            step={1}
            value={zoom}
            aria-label="Camera zoom"
            aria-valuetext={`${zoom}% zoomed in`}
            style={{ '--zoom-fill': `${zoom}%` } as CSSProperties}
            onChange={(event) => setZoom(Number(event.target.value))}
          />
          <ZoomIn className={styles.zoomIcon} size={14} aria-hidden="true" />
          <span className={styles.zoomValue} aria-hidden="true">{zoom}%</span>
        </div>
      </div>

      <div className={styles.teacherCue}>
        <span className={styles.teacherSpark} aria-hidden="true">✳</span>
        <div><strong>NOVA</strong><span>Your teaching companion</span></div>
        {busy && <img className={styles.activityWave} src={roomFeatureAssets.activityWave} alt="" aria-hidden="true" />}
      </div>

      <section className={styles.lesson} aria-label="Ask NOVA">
        <div className={styles.lessonHeader}><span>YOUR LESSON</span><span>Private · One to one</span></div>

        <div className={styles.modeBar} role="group" aria-label="Classroom mode">
          {MODES.map((item) => {
            const Icon = item.icon;
            const active = item.id === mode;
            return (
              <button
                key={item.id}
                type="button"
                className={`${styles.modeButton} ${active ? styles.modeActive : ''}`}
                aria-pressed={active}
                title={`${item.label} — ${item.io}`}
                onClick={() => selectMode(item.id)}
              >
                <span className={styles.modeIcon}><Icon size={17} aria-hidden="true" /></span>
                <span className={styles.modeCopy}><strong>{item.label}</strong><small>{item.hint}</small></span>
              </button>
            );
          })}
        </div>

        {(streamText || answer || busy) && (
          <div className={styles.answer}>
            <div className={styles.answerHead}>
              <span>NOVA</span>
              {busy ? (
                <span className={styles.answerStatus} role="status"><LoaderCircle size={13} className={styles.spinner} aria-hidden="true" /> Preparing</span>
              ) : speaking ? (
                <button type="button" className={styles.stopVoice} onClick={stopSpeaking}><VolumeX size={13} aria-hidden="true" /> Stop voice</button>
              ) : answer && mode !== 'text' ? (
                <button type="button" className={styles.stopVoice} onClick={() => { stopListening(); speak(answer); }}><Volume2 size={13} aria-hidden="true" /> Replay voice</button>
              ) : (
                <span className={styles.answerStatus}>{mode === 'text' ? 'Text answer' : 'Text + voice'}</span>
              )}
            </div>
            <p className={styles.answerText} tabIndex={0} aria-live="polite">{streamText || answer || 'NOVA is preparing her explanation…'}</p>
          </div>
        )}

        {error && <div className={styles.error} role="alert">{error}{error.toLowerCase().includes('sign in') && <a href="/signin?next=%2Froom">Sign in</a>}</div>}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            value={question}
            onChange={(event) => handleQuestionChange(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder={mode === 'voice' ? 'Speak your question, or type it here…' : 'Ask NOVA anything you’re learning…'}
            maxLength={12000}
            rows={1}
            disabled={busy}
            aria-label="Your question for NOVA"
            autoComplete="off"
            spellCheck
          />
          <div className={styles.composerActions}>
            <div className={styles.composerTools}>
              {mode === 'voice' && (
                <button
                  type="button"
                  className={`${styles.micButton} ${listening ? styles.micListening : ''}`}
                  onClick={listening ? stopListening : startListening}
                  disabled={busy}
                  aria-pressed={listening}
                  aria-label={listening ? 'Stop voice input' : 'Start voice input'}
                >
                  {listening ? <AudioLines size={15} aria-hidden="true" /> : <Mic size={15} aria-hidden="true" />}
                  <span>{listening ? 'Listening…' : 'Speak'}</span>
                </button>
              )}
              <span className={styles.modeHint}>{modeOption.io}</span>
            </div>
            <button
              type="submit"
              className={styles.sendButton}
              aria-label="Ask NOVA"
              disabled={busy || !question.trim()}
            >
              {busy ? <LoaderCircle size={19} className={styles.spinner} aria-hidden="true" /> : <ArrowUp size={19} aria-hidden="true" />}
            </button>
          </div>
        </form>
        {voiceNotice && <p className={styles.voiceNotice} role="status">{voiceNotice}</p>}
      </section>
    </div>
  );
}
