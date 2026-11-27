'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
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
import { studioAssets, uiAssets } from '../../assets/assetRegistry';
import { playSfx } from '../../lib/audio/sfx';
import { SoundToggle } from '../../components/layout/SoundToggle';
import { ModelViewer, type ModelViewerAnimationHost } from '../../components/3d/ModelViewer';
import { TeachingBoardCanvas } from './TeachingBoardCanvas';
import { createTeacherAnimationController, type TeacherAnimationController } from './teacherAnimationController';
import styles from './ImmersiveRoom.module.css';

type Session = { sessionId: string };
type RoomEvent = { event: string; data: unknown };
type RoomMode = 'text' | 'voice' | 'text-to-voice';
type PovId = 'front' | 'close' | 'wide' | 'left' | 'right' | 'cinematic' | 'teacher';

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

const ROOM_TARGET = '1.45m 2.55m -5m';
const ROOM_CAMERA_TARGET = { x: 1.45, y: 2.55, z: -5 };
const BOARD_CENTER = { x: 0, y: 2.595, z: -6.01 };
const BOARD_WIDTH_METERS = 7.6;

const ZOOM_MIN_RADIUS = 5.2;
const ZOOM_MAX_RADIUS = 12.2;
const ZOOM_SLIDER_MAX = 150;

function zoomToRadius(zoom: number) {
  const normalizedZoom = Math.min(ZOOM_SLIDER_MAX, Math.max(0, zoom)) / ZOOM_SLIDER_MAX;
  return ZOOM_MAX_RADIUS - normalizedZoom * (ZOOM_MAX_RADIUS - ZOOM_MIN_RADIUS);
}

const POV_PRESETS: PovPreset[] = [
  { id: 'front', label: 'Front', hint: 'Teacher and the board', theta: 0, phi: 84, zoom: 75, fov: '55deg', icon: User },
  { id: 'close', label: 'Close', hint: 'Closer to Teacher', theta: 0, phi: 83, zoom: 125, fov: '52deg', icon: Focus },
  { id: 'wide', label: 'Wide', hint: 'The whole studio', theta: 0, phi: 86, zoom: 25, fov: '58deg', icon: Maximize2 },
  { id: 'left', label: 'Left', hint: 'From the left side', theta: -7, phi: 84, zoom: 75, fov: '55deg', icon: ChevronLeft },
  { id: 'right', label: 'Right', hint: 'From the right side', theta: 7, phi: 84, zoom: 75, fov: '55deg', icon: ChevronRight },
  { id: 'cinematic', label: 'Cinema', hint: 'Compressed cinematic framing', theta: -5, phi: 79, zoom: 100, fov: '42deg', icon: Focus },
  { id: 'teacher', label: 'Teacher', hint: 'Portrait framing of Teacher', theta: 4, phi: 82, zoom: 125, fov: '38deg', icon: User },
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
  const [teacherAnimationStatus, setTeacherAnimationStatus] = useState('Teacher is loading');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [roomSize, setRoomSize] = useState({ width: 0, height: 0 });

  const roomElement = useRef<HTMLDivElement>(null);
  const teacherAnimationControllerRef = useRef<TeacherAnimationController | null>(null);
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

  const handleTeacherViewerReady = useCallback((viewer: ModelViewerAnimationHost) => {
    teacherAnimationControllerRef.current?.dispose();
    const controller = createTeacherAnimationController(viewer, setTeacherAnimationStatus);
    teacherAnimationControllerRef.current = controller;
    // Greet the learner once, then the one-shot finished event returns the body to
    // its idle loop while the independent face idle loop continues.
    controller.playGreeting();
  }, []);

  useEffect(() => () => {
    teacherAnimationControllerRef.current?.dispose();
    teacherAnimationControllerRef.current = null;
  }, []);

  const stopSpeaking = () => {
    speechTokenRef.current += 1;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    if (!busyRef.current) teacherAnimationControllerRef.current?.playIdle();
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      // Keep Teacher animated even where browser speech synthesis is unavailable.
      teacherAnimationControllerRef.current?.playExplaining();
      return;
    }
    const token = speechTokenRef.current + 1;
    speechTokenRef.current = token;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = navigator.language || 'en-US';
    utterance.rate = 0.98;
    utterance.onstart = () => {
      if (speechTokenRef.current !== token) return;
      // Start the body/face speaking lanes on the browser's actual audio start,
      // rather than when the utterance is merely queued.
      teacherAnimationControllerRef.current?.playSpeaking();
      setSpeaking(true);
    };
    utterance.onend = () => {
      if (speechTokenRef.current !== token) return;
      setSpeaking(false);
      teacherAnimationControllerRef.current?.playIdle();
    };
    utterance.onerror = () => {
      if (speechTokenRef.current !== token) return;
      setSpeaking(false);
      teacherAnimationControllerRef.current?.playIdle();
    };
    setSpeaking(false);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeaking(false);
      teacherAnimationControllerRef.current?.playIdle();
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

  const askTeacher = async (message: string) => {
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
    teacherAnimationControllerRef.current?.playThinking();
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const isCurrent = () => lessonTokenRef.current === token && !abort.signal.aborted;

    try {
      let activeSession = sessionIdRef.current;
      if (!activeSession) {
        const sessionsResponse = await fetch('/api/sessions', { cache: 'no-store', signal: abort.signal });
        const sessionsBody = await sessionsResponse.json() as { sessions?: Array<{ session_id: string; status: string }>; error?: string };
        if (!sessionsResponse.ok) throw new Error(sessionsBody.error || 'Sign in to start a lesson with Teacher.');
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
        throw new Error(body.error || 'Teacher could not answer right now.');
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
          streamError = (parsed.data as { message?: string }).message || 'Teacher could not finish the lesson.';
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
      if (!completedResponse) throw new Error('The lesson ended before Teacher completed her explanation.');

      const finalText = completedResponse.response?.text ?? '';
      const finalVisuals = completedResponse.response?.presentation?.visuals ?? [];
      setAnswer(finalText);
      setVisuals(Array.isArray(finalVisuals) ? finalVisuals : []);
      setStreamText('');
      if (finalText && modeRef.current !== 'text') {
        speak(finalText);
      } else if (finalText) {
        teacherAnimationControllerRef.current?.playExplaining();
      } else {
        teacherAnimationControllerRef.current?.playIdle();
      }
    } catch (reason) {
      if (abort.signal.aborted || !isCurrent()) return;
      const message = reason instanceof Error ? reason.message : 'The lesson could not be started.';
      if (message.toLowerCase().includes('abort')) return;
      setError(message);
      setStreamText('');
      teacherAnimationControllerRef.current?.playIdle();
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
    if (!busyRef.current) teacherAnimationControllerRef.current?.playIdle();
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
      void askTeacher(message);
    };
    instance.onend = () => {
      if (recognitionRef.current === instance) recognitionRef.current = null;
      setListening(false);
      if (!busyRef.current) teacherAnimationControllerRef.current?.playIdle();
    };
    instance.onerror = (event) => {
      if (recognitionRef.current === instance) recognitionRef.current = null;
      setListening(false);
      if (!busyRef.current) teacherAnimationControllerRef.current?.playIdle();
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
      teacherAnimationControllerRef.current?.playListening();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      teacherAnimationControllerRef.current?.playIdle();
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
    void askTeacher(message);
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
    ? mobileFitRadius - (Math.min(ZOOM_SLIDER_MAX, zoom) / ZOOM_SLIDER_MAX) *
      (mobileFitRadius - ZOOM_MIN_RADIUS)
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
        alt="Teacher stands inside the Nerdlyy teaching studio, facing the learner with the digital board behind her."
        cameraTarget={cameraTarget}
        cameraOrbit={cameraOrbit}
        fieldOfView={pov.fov}
        cameraControls={false}
        environmentImage="/nerdlyy/studio/spruit-sunrise-1k.hdr"
        exposure={1.22}
        toneMapping="aces"
        shadowIntensity={1}
        shadowSoftness={1}
        minCameraOrbit={`-9deg 80deg ${ZOOM_MIN_RADIUS.toFixed(1)}m`}
        maxCameraOrbit={`9deg 90deg ${maxCameraRadius.toFixed(2)}m`}
        maxFieldOfView="62deg"
        extraModel={{
          src: studioAssets.teacherRoomModel,
          offset: '4.75 0 -4.25',
          scale: '1.45 1.45 1.45',
        }}
        onViewerReady={handleTeacherViewerReady}
        loadingOverlay={(
          <div
            className={styles.studioLoader}
            role="status"
            aria-live="polite"
            aria-label="Loading the Nerdlyy classroom"
          >
            <img
              className={styles.loaderLogo}
              src="/nerdlyy/branding/nerdlyy-logo-monochrome.png"
              alt="Nerdlyy"
              width={2172}
              height={724}
              decoding="async"
            />
            <img
              className={styles.loaderWave}
              src={uiAssets.animations.pulseBarsWave}
              alt=""
              width={76}
              height={76}
              decoding="async"
            />
            <span className={styles.loaderStatic} aria-hidden="true">
              <LoaderCircle size={42} />
            </span>
            <div className={styles.loaderCopy}>
              <strong>Preparing your classroom</strong>
              <span>Loading Teacher and the teaching studio…</span>
            </div>
          </div>
        )}
        // Not an overlay: this renders the lesson onto the room model's board mesh (see TeachingBoardCanvas).
        hotspot={<TeachingBoardCanvas text={streamText || answer} busy={busy} visuals={visuals} />}
      />
      <div className={styles.atmosphere} aria-hidden="true" />
      <div className={styles.identity}>
        <Link href="/" className={styles.backButton}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Go back</span>
        </Link>
        <img
          className={styles.identityLogo}
          src="/nerdlyy/branding/nerdlyy-logo-monochrome.png"
          alt=""
          width={108}
          height={36}
          decoding="async"
        />
        <span className={styles.liveDot} aria-hidden="true" />
        <span className={styles.srOnly} role="status" aria-live="polite">{teacherAnimationStatus}</span>
        NERDLYY TEACHING STUDIO
        <span className={styles.divider} aria-hidden="true">/</span>
        Teacher
        <SoundToggle compact />
        {busy ? <span className={styles.srOnly} role="status">Teacher is preparing a lesson</span> : null}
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
                  playSfx('buttonPress', 0.16);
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
            max={ZOOM_SLIDER_MAX}
            step={1}
            value={zoom}
            aria-label="Camera zoom"
            aria-valuetext={`${zoom} of ${ZOOM_SLIDER_MAX} zoom level`}
            style={{ '--zoom-fill': `${(zoom / ZOOM_SLIDER_MAX) * 100}%` } as CSSProperties}
            onChange={(event) => setZoom(Number(event.target.value))}
          />
          <ZoomIn className={styles.zoomIcon} size={14} aria-hidden="true" />
          <span className={styles.zoomValue} aria-hidden="true">{Math.round((zoom / ZOOM_SLIDER_MAX) * 100)}%</span>
        </div>
      </div>

      <div className={styles.teacherCue}>
        <span className={styles.teacherSpark} aria-hidden="true">✳</span>
        <div><strong>Teacher</strong><span>Your teaching companion</span></div>
      </div>

      <section className={styles.lesson} aria-label="Ask Teacher">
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
              <span>Teacher</span>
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
            <p className={styles.answerText} tabIndex={0} aria-live="polite">{streamText || answer || 'Teacher is preparing her explanation…'}</p>
          </div>
        )}

        {error && <div className={styles.error} role="alert">{error}{error.toLowerCase().includes('sign in') && <a href="/signin?next=%2Froom">Sign in</a>}</div>}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            value={question}
            onChange={(event) => handleQuestionChange(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder={mode === 'voice' ? 'Speak your question, or type it here…' : 'Ask Teacher anything you’re learning…'}
            maxLength={12000}
            rows={1}
            disabled={busy}
            aria-label="Your question for Teacher"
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
              aria-label="Ask Teacher"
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
