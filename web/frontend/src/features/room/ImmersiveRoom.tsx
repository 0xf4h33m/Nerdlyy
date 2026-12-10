'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useMemo, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent, type WheelEvent, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  FlaskConical,
  BookOpenCheck,
  ChevronLeft,
  ChevronRight,
  Focus,
  GripHorizontal,
  LoaderCircle,
  Maximize2,
  Mic,
  MicOff,
  Monitor,
  Type,
  User,
  ZoomIn,
  ZoomOut,
  Square,
  Settings2,
  type LucideIcon,
} from 'lucide-react';
import type { BrainResponse, LessonVisual } from '@nerdlyy/brain';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { studioAssets } from '../../assets/assetRegistry';
import brandLogo from '../../assets/repo-assets/branding/nerdlyy/logos/primary/nerdlyy-logo-primary.png';
import brandLogoDark from '../../assets/repo-assets/branding/nerdlyy/logos/dark-mode/nerdlyy-logo-dark.png';
import { getRoomDefaultPovPreference, subscribeUserPreferences } from '../../lib/userPreferences';
import { createClientId } from '../../lib/clientId';
import { ModelViewer, type ModelViewerAnimationHost } from '../../components/3d/ModelViewer';
import { TeachingBoardCanvas, paginateTeachingBoardContent, layoutTeachingBoardPageLines } from './TeachingBoardCanvas';
import { ClassroomSettingsPage } from './settings/ClassroomSettingsPage';
import { ClassroomLiveVoice, type LiveVoiceState } from '../classroom/voice/ClassroomLiveVoice';
import { createTeacherAnimationController, type TeacherAnimationController } from './teacherAnimationController';
import { createTeacherAnimationCommander, type TeacherAnimationCommander } from './teacherAnimationCommander';
import {
  clearClassroomActiveQualityTier,
  getClassroomBoardRevealPreference,
  getClassroomRoomPreference,
  type ClassroomRoomPreference,
  getClassroomQualityPreference,
  getClassroomReducedMotionPreference,
  getClassroomBoardThemePreference,
  getClassroomSharpCameraPreference,
  getClassroomCameraSmoothnessPreference,
  getClassroomCameraSensitivityPreference,
  setClassroomActiveQualityTier,
  type ClassroomBoardTheme,
} from './classroomPreferences';
import {
  createClassroomPerformanceProfile,
  detectClassroomHardware,
  tierAt,
  tierIndex,
  type ClassroomPerformanceProfile,
} from './classroomPerformance';
import { recordStudyEvent } from '../progress/studyProgress';
import { getPresentationFallbackForFailure } from './presentation-fallback';
import styles from './ImmersiveRoom.module.css';

type Session = { sessionId: string };
type RoomEvent = { event: string; data: unknown };
type RoomMode = 'text' | 'voice' | 'text-to-voice';
type PovId = 'front' | 'wide' | 'close' | 'left' | 'right';
type PovSelection = PovId | 'custom';
type FutureRoomPreset = { theta: number; phi: number; radius: number; target: { x: number; y: number; z: number }; fov: number };
type FutureRoomBridge = {
  ready?: boolean;
  setCameraState: (position: number[], target: number[], fieldOfView: number) => boolean;
  setQualityPreference: (value: string) => void;
  setBoardTheme: (value: ClassroomBoardTheme) => void;
  setLiveBoardText: (value: string) => void;
  appendLiveBoardText: (chunk: string) => void;
  clearLiveBoardText: () => void;
};
type FutureRoomFrameWindow = Window & { __NERDLLY_ROOM_TEST__?: FutureRoomBridge };
// The Future iframe owns camera input (RC-1): pointer/wheel/pinch land on its
// canvas, and it reports camera changes back over postMessage instead of the
// parent proxying gestures through the hidden model-viewer.
type FutureRoomCameraMessage = {
  source: 'nerdlly-future-room';
  type: 'camera' | 'camera-gesture-end';
  position?: number[];
  target?: number[];
  fieldOfView?: number;
};

// A frame blocked by CSP can still dispatch a load event, but its WindowProxy
// becomes cross-origin and reading the bridge throws SecurityError. Treat that
// as an unavailable room, never as a classroom-ready state.
function getFutureRoomBridge(frame: HTMLIFrameElement | null): FutureRoomBridge | null {
  try {
    const frameWindow = frame?.contentWindow as FutureRoomFrameWindow | null;
    return frameWindow?.__NERDLLY_ROOM_TEST__ ?? null;
  } catch {
    return null;
  }
}
type FutureRoomCameraState = { position: number[]; target: number[]; fieldOfView: number };
type LearningRecommendation = { id: string; kind: 'lab' | 'topic'; label: string; title: string; description: string; href: string };

// Camera states can differ by the orbit-string round trip (radius prints with
// two decimals), so echoes are dropped with a centimetre-scale tolerance.
function vectorsClose(a: number[], b: number[], epsilon = 0.012): boolean {
  return a.length === b.length && a.every((value, index) => Math.abs(value - b[index]!) <= epsilon);
}
function futureCameraStatesClose(a: FutureRoomCameraState, b: FutureRoomCameraState): boolean {
  return vectorsClose(a.position, b.position) && vectorsClose(a.target, b.target) && Math.abs(a.fieldOfView - b.fieldOfView) <= 0.05;
}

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

const MODES: ModeOption[] = [
  { id: 'text', label: 'Text', hint: 'Type & read', io: 'Text in · Text out', icon: Type },
  { id: 'voice', label: 'Live voice', hint: 'Talk naturally', io: 'Live audio · Interrupt anytime', icon: Mic },
  { id: 'text-to-voice', label: 'Text to voice', hint: 'Type & listen', io: 'Text in · Text + voice out', icon: AudioLines },
];

const ROOM_TARGET = '1.45m 2.55m -5m';
const ROOM_CAMERA_TARGET = { x: 1.45, y: 2.55, z: -5 };
const BOARD_CENTER = { x: 0, y: 2.595, z: -6.01 };
const BOARD_WIDTH_METERS = 8.208;

const ZOOM_MIN_RADIUS = 5.2;
const ZOOM_MAX_RADIUS = 12.2;
const ZOOM_SLIDER_MAX = 150;

function zoomToRadius(zoom: number) {
  const normalizedZoom = Math.min(ZOOM_SLIDER_MAX, Math.max(0, zoom)) / ZOOM_SLIDER_MAX;
  return ZOOM_MAX_RADIUS - normalizedZoom * (ZOOM_MAX_RADIUS - ZOOM_MIN_RADIUS);
}

const POV_PRESETS: PovPreset[] = [
  { id: 'front', label: 'Front', hint: 'Teacher and the board', theta: 0, phi: 85, zoom: 100, fov: '55deg', icon: User },
  { id: 'wide', label: 'Wide', hint: 'The whole studio', theta: 0, phi: 86, zoom: 25, fov: '58deg', icon: Maximize2 },
  { id: 'close', label: 'Close', hint: 'Closer to Teacher', theta: 0, phi: 83, zoom: 125, fov: '50deg', icon: Focus },
  { id: 'left', label: 'Left', hint: 'View from the left', theta: -14, phi: 84, zoom: 60, fov: '55deg', icon: ChevronLeft },
  { id: 'right', label: 'Right', hint: 'View from the right', theta: 14, phi: 84, zoom: 60, fov: '55deg', icon: ChevronRight },
];

const FUTURE_ROOM_PRESETS: Record<PovId, FutureRoomPreset> = {
  front: { theta: 0, phi: 84, radius: 9.2, target: { x: 0, y: 2.75, z: -5 }, fov: 55 },
  wide: { theta: 0, phi: 82, radius: 17.4, target: { x: 0, y: 3, z: -0.25 }, fov: 55 },
  close: { theta: 0, phi: 90, radius: 5.6, target: { x: 0, y: 2.595, z: -5.8 }, fov: 55 },
  left: { theta: -18, phi: 84, radius: 10.5, target: { x: 1.45, y: 2.55, z: -5 }, fov: 55 },
  right: { theta: 18, phi: 84, radius: 10.5, target: { x: 1.45, y: 2.55, z: -5 }, fov: 55 },
};
const FUTURE_ROOM_MIN_RADIUS = 5.2;
const FUTURE_ROOM_MAX_RADIUS = 23;

function radiusToZoom(radius: number, minRadius: number, maxRadius: number) {
  const range = maxRadius - minRadius;
  if (!Number.isFinite(radius) || !Number.isFinite(range) || range <= 0) return 0;
  const zoom = ((maxRadius - radius) / range) * ZOOM_SLIDER_MAX;
  return Math.max(0, Math.min(ZOOM_SLIDER_MAX, Math.round(zoom)));
}

function futureRoomZoomForPreset(id: PovId) {
  return radiusToZoom(FUTURE_ROOM_PRESETS[id].radius, FUTURE_ROOM_MIN_RADIUS, FUTURE_ROOM_MAX_RADIUS);
}

function futureRoomRadiusFromZoom(zoom: number) {
  const normalized = Math.min(ZOOM_SLIDER_MAX, Math.max(0, zoom)) / ZOOM_SLIDER_MAX;
  return FUTURE_ROOM_MAX_RADIUS - normalized * (FUTURE_ROOM_MAX_RADIUS - FUTURE_ROOM_MIN_RADIUS);
}

function getRoomPresetZoom(room: ClassroomRoomPreference, id: PovId) {
  return room === 'future-learning-studio'
    ? futureRoomZoomForPreset(id)
    : POV_PRESETS.find((item) => item.id === id)?.zoom ?? 60;
}

// Chrome silently truncates long SpeechSynthesis utterances (a long-standing
// Chromium limitation): full lessons stop mid-sentence after roughly fifteen
// seconds. Queue the answer as sentence-bounded chunks instead — the same
// browser voice, rate, and sequencing behavior, without the cut-off.
const SPEECH_CHUNK_TARGET = 210;
function splitSpeechChunks(text: string): string[] {
  const sentences = text.replace(/\s+/gu, ' ').match(/[^.!?…]+[.!?…]+["')\]]*|[^.!?…]+$/gu) ?? [];
  const chunks: string[] = [];
  let current = '';
  const flush = () => {
    if (current.trim()) chunks.push(current.trim());
    current = '';
  };
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > 280) {
      // One run-on sentence: split at word boundaries so no chunk is oversized.
      flush();
      let line = '';
      for (const word of sentence.split(' ')) {
        const candidate = line ? line + ' ' + word : word;
        if (candidate.length > SPEECH_CHUNK_TARGET && line) {
          chunks.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) chunks.push(line);
      continue;
    }
    if (current && (current + ' ' + sentence).length > SPEECH_CHUNK_TARGET) flush();
    current = current ? current + ' ' + sentence : sentence;
  }
  flush();
  return chunks.length ? chunks : [text];
}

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
  const pathname = usePathname();
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [streamText, setStreamText] = useState('');
  const [visuals, setVisuals] = useState<LessonVisual[]>([]);
  const [recommendations, setRecommendations] = useState<LearningRecommendation[]>([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<RoomMode>('text');
  const defaultPovId = useSyncExternalStore(subscribeUserPreferences, getRoomDefaultPovPreference, () => 'front' as PovId);
  const classroomRoom = useSyncExternalStore(subscribeUserPreferences, getClassroomRoomPreference, () => 'classic' as ClassroomRoomPreference);
  const isFutureLearningStudio = classroomRoom === 'future-learning-studio';
  const [speaking, setSpeaking] = useState(false);
  const [teacherAnimationStatus, setTeacherAnimationStatus] = useState('Teacher is loading');
  const [voiceNotice, setVoiceNotice] = useState('');
  const [liveVoiceState, setLiveVoiceState] = useState<LiveVoiceState | 'idle'>('idle');
  const [teacherTranscript, setTeacherTranscript] = useState('');
  const [roomSize, setRoomSize] = useState({ width: 0, height: 0 });
  const [boardPage, setBoardPage] = useState(0);
  const [boardPageCount, setBoardPageCount] = useState(1);
  const [boardRevealPageIndex, setBoardRevealPageIndex] = useState(0);
  const [showClassroomSettings, setShowClassroomSettings] = useState(false);
  const [hardwareAssessment] = useState(() => detectClassroomHardware());
  const qualityPreference = useSyncExternalStore(subscribeUserPreferences, getClassroomQualityPreference, () => 'auto' as const);
  const classroomReducedMotion = useSyncExternalStore(subscribeUserPreferences, getClassroomReducedMotionPreference, () => false);
  const classroomBoardReveal = useSyncExternalStore(subscribeUserPreferences, getClassroomBoardRevealPreference, () => true);
  const classroomBoardTheme = useSyncExternalStore(subscribeUserPreferences, getClassroomBoardThemePreference, () => 'midnight' as ClassroomBoardTheme);
  const keepCameraSharp = useSyncExternalStore(subscribeUserPreferences, getClassroomSharpCameraPreference, () => false);
  const cameraSmoothness = useSyncExternalStore(subscribeUserPreferences, getClassroomCameraSmoothnessPreference, () => 150);
  const cameraSensitivity = useSyncExternalStore(subscribeUserPreferences, getClassroomCameraSensitivityPreference, () => 0.82);
  const selectedQuality = qualityPreference === 'auto' ? hardwareAssessment.tier : qualityPreference;
  const profileKey = [selectedQuality, classroomReducedMotion, classroomBoardReveal].join('|');
  const basePerformanceProfile = useMemo(() => {
    const profile = createClassroomPerformanceProfile(selectedQuality, hardwareAssessment);
    return classroomReducedMotion
      ? { ...profile, prefersReducedMotion: true, ambientIdleAnimation: false, boardRevealGraphemesPerSecond: Number.POSITIVE_INFINITY }
      : !classroomBoardReveal
        ? { ...profile, boardRevealGraphemesPerSecond: Number.POSITIVE_INFINITY }
        : profile;
  }, [selectedQuality, hardwareAssessment, classroomReducedMotion, classroomBoardReveal]);
  const [adaptiveProfileState, setAdaptiveProfileState] = useState<{
    key: string;
    profile: ClassroomPerformanceProfile;
  } | null>(null);
  const performanceProfile = adaptiveProfileState?.key === profileKey
    ? adaptiveProfileState.profile
    : basePerformanceProfile;
  const setPerformanceProfile = useCallback((profile: ClassroomPerformanceProfile) => {
    setAdaptiveProfileState({ key: profileKey, profile });
  }, [profileKey]);
  const [classroomReady, setClassroomReady] = useState(false);
  const [cameraHintVisible, setCameraHintVisible] = useState(false);
  const [povOverride, setPovOverride] = useState<{ defaultId: PovId; selection: PovSelection } | null>(null);
  const activePov: PovSelection = povOverride?.defaultId === defaultPovId
    ? povOverride.selection
    : defaultPovId as PovId;
  const [lastPresetOverride, setLastPresetOverride] = useState<{ defaultId: PovId; selection: PovId } | null>(null);
  const lastPreset = lastPresetOverride?.defaultId === defaultPovId ? lastPresetOverride.selection : defaultPovId as PovId;
  const [zoomOverride, setZoomOverride] = useState<{ room: ClassroomRoomPreference; defaultId: PovId; value: number } | null>(null);
  const cameraZoom = zoomOverride?.room === classroomRoom && zoomOverride.defaultId === defaultPovId
    ? zoomOverride.value
    : getRoomPresetZoom(classroomRoom, defaultPovId as PovId);
  const [sharedCameraState, setSharedCameraState] = useState<FutureRoomCameraState | null>(null);
  const [futureRoomReady, setFutureRoomReady] = useState(false);
  // Increment for every iframe load, including room switches. A boolean alone
  // is insufficient because a second iframe can load while `ready` is already true.
  const [futureRoomFrameVersion, setFutureRoomFrameVersion] = useState(0);
  // Reveal the classroom controls only after a room is ready; fall back after a
  // bounded wait so a slow or unavailable 3D asset cannot trap the learner.
  const [chromeFallbackReady, setChromeFallbackReady] = useState(false);
  const [lessonPosition, setLessonPosition] = useState<{ x: number; y: number } | null>(null);

  const roomElement = useRef<HTMLDivElement>(null);
  const futureRoomFrameRef = useRef<HTMLIFrameElement | null>(null);
  const teacherViewerRef = useRef<ModelViewerAnimationHost | null>(null);
  const boardLeftAnchorRef = useRef<HTMLSpanElement>(null);
  const boardRightAnchorRef = useRef<HTMLSpanElement>(null);
  const boardPagerRef = useRef<HTMLDivElement>(null);
  const boardPagerMeasureFrameRef = useRef<number | null>(null);
  const boardScreenWidthRef = useRef(0);
  const futureRoomCameraRef = useRef<FutureRoomCameraState | null>(null);
  // The hidden model-viewer may emit its auto-fit camera before its controlled
  // camera props settle. Do not let that stale camera overwrite the Future
  // Studio's selected preset during startup.
  const futureRoomCameraInitializedRef = useRef(false);
  const cameraGestureActiveRef = useRef(false);
  const futureBoardTextRef = useRef('');
  // The last camera state this parent pushed into the Future iframe. Reports
  // from the iframe that mirror it are echoes of our own push (the iframe
  // emits camera-change for programmatic moves too) and must be dropped,
  // otherwise parent -> iframe -> parent loops forever.
  const lastPushedFutureCameraRef = useRef<FutureRoomCameraState | null>(null);
  const boardPageRef = useRef(0);
  const boardPageCountRef = useRef(1);
  const boardRevealPageRef = useRef(0);
  const followLatestBoardPageRef = useRef(true);
  const previousClassroomRoomRef = useRef(classroomRoom);
  const lessonElement = useRef<HTMLElement>(null);
  const lessonDragRef = useRef<{ pointerId: number; offsetX: number; offsetY: number } | null>(null);
  const teacherAnimationControllerRef = useRef<TeacherAnimationController | null>(null);
  const teacherAnimationCommanderRef = useRef<TeacherAnimationCommander | null>(null);
  const teacherVoiceAnimationEventRef = useRef(0);
  const pendingStreamTextRef = useRef('');
  const streamFlushTimerRef = useRef<number | null>(null);
  const pendingTeacherTranscriptRef = useRef('');
  const teacherTranscriptFlushTimerRef = useRef<number | null>(null);
  const performanceProfileRef = useRef(performanceProfile);
  const sessionIdRef = useRef('');
  const classroomConversationRef = useRef<Array<{ role: 'user' | 'assistant'; content: string }>>([]);
  const questionRef = useRef('');
  const busyRef = useRef(false);
  const modeRef = useRef<RoomMode>('text');
  const liveVoiceRef = useRef<ClassroomLiveVoice | null>(null);
  const speechTokenRef = useRef(0);
  const speechTimeoutRef = useRef<number | null>(null);
  const lessonAbortRef = useRef<AbortController | null>(null);
  const lessonTokenRef = useRef(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // The pager is anchored to the physical board. Its size follows the projected
  // board width, not the viewport, so camera zoom and angle changes stay in sync.
  const scheduleBoardPagerMeasure = useCallback(() => {
    if (typeof window === 'undefined' || boardPagerMeasureFrameRef.current !== null) return;
    boardPagerMeasureFrameRef.current = window.requestAnimationFrame(() => {
      boardPagerMeasureFrameRef.current = null;
      const left = boardLeftAnchorRef.current?.getBoundingClientRect();
      const right = boardRightAnchorRef.current?.getBoundingClientRect();
      const pager = boardPagerRef.current;
      if (!left || !right || !pager) return;

      const projectedWidth = Math.abs(right.left - left.left);
      if (!Number.isFinite(projectedWidth) || projectedWidth < 32) return;
      if (
        pager.style.getPropertyValue('--board-screen-width')
        && Math.abs(projectedWidth - boardScreenWidthRef.current) < 1
      ) return;

      boardScreenWidthRef.current = projectedWidth;
      pager.style.setProperty('--board-screen-width', `${projectedWidth.toFixed(1)}px`);
    });
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('nerdlyy-classroom-lesson-position');
      if (!saved) return;
      const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
      if (typeof parsed.x === 'number' && Number.isFinite(parsed.x) && typeof parsed.y === 'number' && Number.isFinite(parsed.y)) {
        const panel = lessonElement.current;
        const width = panel?.offsetWidth ?? 420;
        const height = panel?.offsetHeight ?? 220;
        setLessonPosition({
          x: Math.max(8, Math.min(parsed.x, window.innerWidth - width - 8)),
          y: Math.max(8, Math.min(parsed.y, window.innerHeight - height - 8)),
        });
      }
    } catch {
      // Ignore unavailable storage or an invalid saved position.
    }
  }, []);

  useEffect(() => {
    if (!lessonPosition) return;
    try {
      window.localStorage.setItem('nerdlyy-classroom-lesson-position', JSON.stringify(lessonPosition));
    } catch {
      // Position remains movable for this session when storage is unavailable.
    }
  }, [lessonPosition]);

  useEffect(() => {
    const clampPosition = () => {
      setLessonPosition((current) => {
        if (!current) return current;
        const panel = lessonElement.current;
        const width = panel?.offsetWidth ?? 420;
        const height = panel?.offsetHeight ?? 220;
        return {
          x: Math.max(8, Math.min(current.x, window.innerWidth - width - 8)),
          y: Math.max(8, Math.min(current.y, window.innerHeight - height - 8)),
        };
      });
    };
    window.addEventListener('resize', clampPosition);
    return () => window.removeEventListener('resize', clampPosition);
  }, []);

  const handleLessonDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const panel = lessonElement.current;
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    lessonDragRef.current = {
      pointerId: event.pointerId,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setLessonPosition({ x: rect.left, y: rect.top });
    event.preventDefault();
  };

  const handleLessonDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = lessonDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const panel = lessonElement.current;
    const width = panel?.offsetWidth ?? 420;
    const height = panel?.offsetHeight ?? 220;
    setLessonPosition({
      x: Math.max(8, Math.min(event.clientX - drag.offsetX, window.innerWidth - width - 8)),
      y: Math.max(8, Math.min(event.clientY - drag.offsetY, window.innerHeight - height - 8)),
    });
  };

  const handleLessonDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lessonDragRef.current?.pointerId !== event.pointerId) return;
    lessonDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  useEffect(() => {
    const element = roomElement.current;
    if (!element) return;

    const measure = () => {
      setRoomSize({ width: element.clientWidth, height: element.clientHeight });
      scheduleBoardPagerMeasure();
    };
    measure();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [scheduleBoardPagerMeasure]);

  useEffect(() => {
    if (boardPageCount > 1 && !isFutureLearningStudio) scheduleBoardPagerMeasure();
    return () => {
      if (boardPagerMeasureFrameRef.current !== null) {
        window.cancelAnimationFrame(boardPagerMeasureFrameRef.current);
        boardPagerMeasureFrameRef.current = null;
      }
    };
  }, [boardPageCount, isFutureLearningStudio, scheduleBoardPagerMeasure]);

  const syncFutureRoomCamera = useCallback((camera: { orbit: { theta: number; phi: number; radius: number }; target: { x: number; y: number; z: number }; fieldOfView: number }) => {
    // Primary room only: model-viewer camera-change feeds the custom-POV commit.
    // In the Future Studio the iframe owns camera input (RC-1): the hidden
    // model-viewer is a driven follower whose camera-change events (including
    // the ones our own prop updates cause) must never write camera state or
    // flow back into the iframe — that proxy was the desync root cause.
    if (isFutureLearningStudio) return;
    scheduleBoardPagerMeasure();
    const { theta, phi, radius } = camera.orbit;
    const position = [
      camera.target.x + radius * Math.sin(phi) * Math.sin(theta),
      camera.target.y + radius * Math.cos(phi),
      camera.target.z + radius * Math.sin(phi) * Math.cos(theta),
    ];
    futureRoomCameraRef.current = { position, target: [camera.target.x, camera.target.y, camera.target.z], fieldOfView: camera.fieldOfView };
  }, [isFutureLearningStudio, scheduleBoardPagerMeasure]);

  const syncFutureRoomCameraFromViewer = useCallback(() => {
    const viewer = teacherViewerRef.current as (ModelViewerAnimationHost & {
      getCameraOrbit?: () => { theta: number; phi: number; radius: number };
      getCameraTarget?: () => { x: number; y: number; z: number };
      getFieldOfView?: () => number;
    }) | null;
    if (!viewer?.getCameraOrbit || !viewer.getCameraTarget || !viewer.getFieldOfView) return;
    syncFutureRoomCamera({ orbit: viewer.getCameraOrbit(), target: viewer.getCameraTarget(), fieldOfView: viewer.getFieldOfView() });
  }, [syncFutureRoomCamera]);

  const handleFutureRoomFrameLoad = useCallback(() => {
    futureBoardTextRef.current = '';
    futureRoomCameraInitializedRef.current = false;
    futureRoomCameraRef.current = null;
    setFutureRoomFrameVersion((version) => version + 1);
    setFutureRoomReady(false);
  }, []);

  // The iframe's load event can run just before its Three.js entrypoint publishes
  // the bridge. Poll briefly instead of taking a one-shot snapshot and leaving
  // the parent camera controls disconnected from the default Wide iframe camera.
  useEffect(() => {
    if (!isFutureLearningStudio) {
      const resetFrame = window.requestAnimationFrame(() => setFutureRoomReady(false));
      return () => window.cancelAnimationFrame(resetFrame);
    }
    let cancelled = false;
    let timeout: number | null = null;
    let attempts = 0;
    const checkBridge = () => {
      if (cancelled) return;
      if (getFutureRoomBridge(futureRoomFrameRef.current)?.ready === true) {
        setFutureRoomReady(true);
        return;
      }
      attempts += 1;
      if (attempts >= 120) {
        // Never silently give up (audit finding F-BOARD-3): slow devices can
        // take longer than six seconds to parse the 1.8 MB embedded assets.
        // Keep retrying at a slow cadence — the 12 s chrome fallback already
        // unblocks the UI, and the board must connect whenever the room is
        // actually ready, even minutes later.
        if (attempts === 120) {
          console.warn('[ImmersiveRoom] Future room bridge not ready after 6 s; retrying every second.');
        }
        timeout = window.setTimeout(checkBridge, 1_000);
        return;
      }
      timeout = window.setTimeout(checkBridge, 50);
    };
    checkBridge();
    return () => {
      cancelled = true;
      if (timeout !== null) window.clearTimeout(timeout);
    };
  }, [isFutureLearningStudio, futureRoomFrameVersion]);

  const handleTeacherViewerReady = useCallback((viewer: ModelViewerAnimationHost) => {
    teacherViewerRef.current = viewer;
    // In the Future Studio the iframe camera is initialized from the shared
    // React preset effect below. The hidden viewer may still be at its own
    // auto-fit radius here, so copying it would reset the room to 23 m/30°.
    if (!isFutureLearningStudio) syncFutureRoomCameraFromViewer();
    teacherAnimationCommanderRef.current?.dispose();
    teacherAnimationControllerRef.current?.dispose();
    const controller = createTeacherAnimationController(
      viewer,
      setTeacherAnimationStatus,
      performanceProfileRef.current,
    );
    teacherAnimationControllerRef.current = controller;
    const commander = createTeacherAnimationCommander(controller);
    teacherAnimationCommanderRef.current = commander;
    setCameraHintVisible(true);
    setClassroomReady(true);
    scheduleBoardPagerMeasure();
    // The commander owns the first greeting and every later lesson/voice cue.
    commander.greet('classroom-ready');
  }, [isFutureLearningStudio, syncFutureRoomCameraFromViewer, scheduleBoardPagerMeasure]);

  const handleViewerUnavailable = useCallback(() => {
    setTeacherAnimationStatus('3D preview unavailable — classroom lesson tools remain active.');
  }, []);

  const handleRoomModelReady = useCallback(() => {
    // The room mesh can load before Teacher. Keep camera guidance hidden under
    // the loader until the complete classroom is ready.
    setCameraHintVisible(false);
  }, []);

  // Either room variant counts as ready for the UI reveal; the wall-clock
  // fallback covers slow networks and unavailable 3D previews alike.
  useEffect(() => {
    if (classroomReady || futureRoomReady) return;
    const timer = window.setTimeout(() => setChromeFallbackReady(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [classroomReady, futureRoomReady]);
  const chromeReady = classroomReady || futureRoomReady || chromeFallbackReady;

  const commitCameraSnapshot = useCallback((force = false) => {
    if (!force && !cameraGestureActiveRef.current) return;
    cameraGestureActiveRef.current = false;
    // Wait until model-viewer has applied the final pointer/wheel delta. Saving
    // the camera on pointer-down rerendered the controlled viewer mid-gesture,
    // restoring a stale orbit/target and producing tiny or cropped room views.
    window.requestAnimationFrame(() => {
      const camera = futureRoomCameraRef.current;
      if (!camera) return;
      setSharedCameraState({ ...camera, position: [...camera.position], target: [...camera.target] });
      const distance = Math.hypot(
        camera.position[0] - camera.target[0],
        camera.position[1] - camera.target[1],
        camera.position[2] - camera.target[2],
      );
      const maxRadius = classroomRoom === 'future-learning-studio' ? FUTURE_ROOM_MAX_RADIUS : ZOOM_MAX_RADIUS;
      setZoomOverride({ room: classroomRoom, defaultId: defaultPovId as PovId, value: radiusToZoom(distance, ZOOM_MIN_RADIUS, maxRadius) });
      setPovOverride({ defaultId: defaultPovId as PovId, selection: 'custom' });
    });
  }, [classroomRoom, defaultPovId]);

  // The Future iframe owns camera input (RC-1). It reports camera changes over
  // postMessage: reports only record the latest camera (cheap, per-frame), and
  // the gesture-end message commits the custom POV once, which drives the
  // hidden model-viewer so the Teacher follows the visible room after the
  // gesture — mirroring how the primary room commits on pointer-up. The iframe
  // runs without damping in embedded mode, so its camera is final at 'end'.
  useEffect(() => {
    if (!isFutureLearningStudio) return;
    const frame = futureRoomFrameRef.current;
    if (!frame) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || event.origin !== window.location.origin) return;
      const data = event.data as FutureRoomCameraMessage | null;
      if (!data || data.source !== 'nerdlly-future-room') return;
      if (data.type === 'camera-gesture-end') {
        commitCameraSnapshot(true);
        return;
      }
      if (data.type !== 'camera') return;
      if (!Array.isArray(data.position) || !Array.isArray(data.target) || typeof data.fieldOfView !== 'number') return;
      if (![...data.position, ...data.target, data.fieldOfView].every(Number.isFinite)) return;
      futureRoomCameraRef.current = { position: [...data.position], target: [...data.target], fieldOfView: data.fieldOfView };
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [isFutureLearningStudio, commitCameraSnapshot]);

  const handleCameraWheelCapture = useCallback((event: WheelEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof Element && target.closest('model-viewer')) {
      // Capture before model-viewer's own wheel listener emits camera-change.
      cameraGestureActiveRef.current = true;
    }
  }, []);

  const handleCameraInteraction = useCallback((event: PointerEvent<HTMLDivElement> | WheelEvent<HTMLDivElement>) => {
    setCameraHintVisible(false);
    const target = event.target;
    if (!(target instanceof Element) || !target.closest('model-viewer')) return;
    if (event.type === 'pointerdown') {
      cameraGestureActiveRef.current = true;
      return;
    }
    if (event.type === 'wheel') {
      // Let the native camera-controls wheel handler update its orbit first.
      window.requestAnimationFrame(() => commitCameraSnapshot(true));
    }
  }, [commitCameraSnapshot]);

  const chooseCameraPreset = useCallback((id: PovId) => {
    setLastPresetOverride({ defaultId: defaultPovId as PovId, selection: id });
    setZoomOverride({ room: classroomRoom, defaultId: defaultPovId as PovId, value: getRoomPresetZoom(classroomRoom, id) });
    setPovOverride({ defaultId: defaultPovId as PovId, selection: id });
  }, [classroomRoom, defaultPovId]);

  const handleZoomChange = useCallback((value: number) => {
    setZoomOverride({ room: classroomRoom, defaultId: defaultPovId as PovId, value: Math.max(0, Math.min(ZOOM_SLIDER_MAX, Math.round(value))) });
    const selection = activePov === 'custom' ? 'custom' : activePov;
    setPovOverride({ defaultId: defaultPovId as PovId, selection });
  }, [activePov, classroomRoom, defaultPovId]);

  useEffect(() => {
    if (!cameraHintVisible) return;
    const timeout = window.setTimeout(() => setCameraHintVisible(false), 2_800);
    return () => window.clearTimeout(timeout);
  }, [cameraHintVisible]);

  useEffect(() => {
    if (!showClassroomSettings) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.querySelector<HTMLElement>('[role="dialog"][aria-label="Classroom settings"] button')?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowClassroomSettings(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      document.querySelector<HTMLButtonElement>('.classroomSettingsButton')?.focus();
    };
  }, [showClassroomSettings]);

  useEffect(() => () => {
    if (teacherTranscriptFlushTimerRef.current !== null) {
      window.clearTimeout(teacherTranscriptFlushTimerRef.current);
      teacherTranscriptFlushTimerRef.current = null;
    }
    teacherAnimationCommanderRef.current?.dispose();
    teacherAnimationCommanderRef.current = null;
    teacherAnimationControllerRef.current?.dispose();
    teacherAnimationControllerRef.current = null;
  }, []);

  useEffect(() => {
    performanceProfileRef.current = performanceProfile;
    teacherAnimationControllerRef.current?.setPerformanceProfile(performanceProfile);
    roomElement.current?.setAttribute('data-performance-tier', performanceProfile.tier);
    setClassroomActiveQualityTier(performanceProfile.tier);
  }, [performanceProfile]);

  useEffect(() => () => {
    clearClassroomActiveQualityTier();
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;
    console.info('[Nerdlyy Classroom] Device capability assessment', {
      tier: performanceProfile.tier,
      score: performanceProfile.score,
      logicalCores: hardwareAssessment.signals.logicalCores,
      deviceMemoryGb: hardwareAssessment.signals.deviceMemoryGb,
      renderer: hardwareAssessment.signals.renderer,
      webgl2: hardwareAssessment.signals.webgl2,
      acceleratedWebgl: hardwareAssessment.signals.acceleratedWebgl,
      devicePixelRatio: hardwareAssessment.signals.devicePixelRatio,
      viewportMegapixels: Number((hardwareAssessment.signals.viewportPixels / 1_000_000).toFixed(2)),
      maxTextureSize: hardwareAssessment.signals.maxTextureSize,
      networkConstrained: performanceProfile.networkConstrained,
      minimumRenderScale: performanceProfile.minimumRenderScale,
    });
  }, [hardwareAssessment, performanceProfile, performanceProfile.tier]);

  // Hardware hints choose the starting quality. Runtime adaptation waits for
  // cold-start work to finish, distinguishes main-thread long tasks from likely
  // GPU pressure, and uses hysteresis in both directions.
  useEffect(() => {
    if (!classroomReady) return;

    let animationFrame = 0;
    let lastFrameAt = 0;
    let windowStartedAt = 0;
    let frameDurations: number[] = [];
    let longTaskMilliseconds = 0;
    let boardWorkMilliseconds = 0;
    let lastBoardFrameAt = 0;
    let slowGpuWindows = 0;
    let slowCpuWindows = 0;
    let healthyCpuWindows = 0;
    let cpuBudgetLevel = 0;
    const monitorStartedAt = performance.now();
    const warmupDurationMs = 7_000;
    let activeTierIndex = tierIndex(selectedQuality);

    let longTaskObserver: PerformanceObserver | null = null;
    if (typeof PerformanceObserver !== 'undefined') {
      try {
        const supported = PerformanceObserver.supportedEntryTypes;
        if (supported.includes('longtask')) {
          longTaskObserver = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (entry.startTime >= windowStartedAt) longTaskMilliseconds += entry.duration;
            }
          });
          longTaskObserver.observe({ type: 'longtask', buffered: false });
        }
      } catch {
        longTaskObserver = null;
      }
    }

    const applyProfile = (tierIndexValue: number, budgetLevel: number) => {
      const tier = tierAt(tierIndexValue);
      const detectedProfile = createClassroomPerformanceProfile(tier, hardwareAssessment);
      const baseProfile = classroomReducedMotion
        ? { ...detectedProfile, prefersReducedMotion: true, ambientIdleAnimation: false, boardRevealGraphemesPerSecond: Number.POSITIVE_INFINITY }
        : !classroomBoardReveal ? { ...detectedProfile, boardRevealGraphemesPerSecond: Number.POSITIVE_INFINITY } : detectedProfile;
      const nextProfile = budgetLevel > 0
        ? {
            ...baseProfile,
            boardPublishIntervalMs: Math.min(100, baseProfile.boardPublishIntervalMs + budgetLevel * 16),
            boardLayoutIntervalMs: Math.min(900, baseProfile.boardLayoutIntervalMs + budgetLevel * 120),
          }
        : baseProfile;
      setPerformanceProfile(nextProfile);
      return nextProfile;
    };

    const sample = (now: number) => {
      if (document.visibilityState !== 'visible') {
        lastFrameAt = 0;
        windowStartedAt = now;
        frameDurations = [];
        longTaskMilliseconds = 0;
        boardWorkMilliseconds = 0;
        lastBoardFrameAt = 0;
        animationFrame = requestAnimationFrame(sample);
        return;
      }

      // GLB upload, HDR conversion and initial shader compilation are not steady-state performance.
      if (now - monitorStartedAt < warmupDurationMs) {
        lastFrameAt = now;
        windowStartedAt = now;
        frameDurations = [];
        longTaskMilliseconds = 0;
        boardWorkMilliseconds = 0;
        lastBoardFrameAt = 0;
        animationFrame = requestAnimationFrame(sample);
        return;
      }

      if (lastFrameAt > 0) frameDurations.push(now - lastFrameAt);
      lastFrameAt = now;
      if (!windowStartedAt || windowStartedAt < monitorStartedAt + warmupDurationMs) {
        windowStartedAt = now;
      }

      const room = roomElement.current;
      const boardFrameAt = Number(room?.dataset.boardFrameAt ?? 0);
      if (boardFrameAt > lastBoardFrameAt && boardFrameAt >= windowStartedAt) {
        boardWorkMilliseconds += Number(room?.dataset.boardFrameMs ?? 0);
        lastBoardFrameAt = boardFrameAt;
      }

      const sampleWindowMs = now - windowStartedAt;
      if (sampleWindowMs >= 3_000 && frameDurations.length >= 30) {
        const sorted = [...frameDurations].sort((a, b) => a - b);
        const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
        const slowFrameRatio = frameDurations.filter((duration) => duration > 38).length / frameDurations.length;
        const longTaskRatio = Math.min(1, longTaskMilliseconds / sampleWindowMs);
        const boardWorkRatio = Math.min(1, boardWorkMilliseconds / sampleWindowMs);
        const cpuBound = longTaskRatio >= 0.12 || boardWorkRatio >= 0.12;
        const gpuBound = room?.querySelector('model-viewer')?.getAttribute('data-gpu-pressure') === 'true';
        const healthyFrames = p95 < 24 && slowFrameRatio < 0.08;

        if (cpuBound) {
          slowCpuWindows += 1;
          healthyCpuWindows = 0;
          // Main-thread long tasks indicate CPU contention. Lower the board's
          // repagination and texture-upload cadence first; don't blur the 3D scene
          // to compensate for a JavaScript/Canvas bottleneck.
          if (slowCpuWindows >= 2 && cpuBudgetLevel < 3) {
            cpuBudgetLevel += 1;
            slowCpuWindows = 0;
            const nextProfile = applyProfile(activeTierIndex, cpuBudgetLevel);
            if (process.env.NODE_ENV === 'development') {
              console.info('[Nerdlyy Classroom] Reduced board workload for main-thread contention', {
                tier: nextProfile.tier,
                longTaskRatio: Number(longTaskRatio.toFixed(2)),
                boardWorkRatio: Number(boardWorkRatio.toFixed(2)),
                boardPublishIntervalMs: nextProfile.boardPublishIntervalMs,
                boardLayoutIntervalMs: nextProfile.boardLayoutIntervalMs,
              });
            }
          }
        } else {
          slowCpuWindows = 0;
          if (healthyFrames) healthyCpuWindows += 1;
          else healthyCpuWindows = 0;

          if (healthyCpuWindows >= 3 && cpuBudgetLevel > 0) {
            cpuBudgetLevel -= 1;
            healthyCpuWindows = 0;
            const nextProfile = applyProfile(activeTierIndex, cpuBudgetLevel);
            if (process.env.NODE_ENV === 'development') {
              console.info('[Nerdlyy Classroom] Restored board update cadence', {
                boardPublishIntervalMs: nextProfile.boardPublishIntervalMs,
                boardLayoutIntervalMs: nextProfile.boardLayoutIntervalMs,
              });
            }
          }
        }

        // Only model-viewer's own GPU-throttling event can lower 3D quality.
        // Page rAF gaps alone are not sufficient evidence: they can be caused by JavaScript or canvas work.
        if (!cpuBound && gpuBound) {
          slowGpuWindows += 1;
        } else {
          slowGpuWindows = Math.max(0, slowGpuWindows - 1);
        }

        // Runtime quality only moves downward during a session. Automatic
        // upshifts used to oscillate the renderer under marginal GPU load,
        // causing repeated shader/texture work and visible instability.
        if (qualityPreference === 'auto' && slowGpuWindows >= 3 && activeTierIndex < 4) {
          activeTierIndex += 1;
          slowGpuWindows = 0;
          const nextProfile = applyProfile(activeTierIndex, cpuBudgetLevel);
          if (process.env.NODE_ENV === 'development') {
            console.info('[Nerdlyy Classroom] Reduced 3D workload after sustained render pressure', {
              tier: nextProfile.tier,
              p95FrameMs: Number(p95.toFixed(1)),
              slowFrameRatio: Number(slowFrameRatio.toFixed(2)),
              longTaskRatio: Number(longTaskRatio.toFixed(2)),
              boardWorkRatio: Number(boardWorkRatio.toFixed(2)),
            });
          }
        }

        frameDurations = [];
        longTaskMilliseconds = 0;
        boardWorkMilliseconds = 0;
        windowStartedAt = now;
      }

      animationFrame = requestAnimationFrame(sample);
    };

    animationFrame = requestAnimationFrame(sample);
    return () => {
      cancelAnimationFrame(animationFrame);
      longTaskObserver?.disconnect();
    };
  }, [classroomReady, hardwareAssessment, selectedQuality, qualityPreference, classroomReducedMotion, classroomBoardReveal, setPerformanceProfile]);

  const queueTeacherTranscript = useCallback((value: string) => {
    pendingTeacherTranscriptRef.current = value;
    if (!value) {
      if (teacherTranscriptFlushTimerRef.current !== null) {
        window.clearTimeout(teacherTranscriptFlushTimerRef.current);
        teacherTranscriptFlushTimerRef.current = null;
      }
      setTeacherTranscript('');
      return;
    }
    if (teacherTranscriptFlushTimerRef.current !== null) return;
    // Live transcript fragments can arrive several times per second. Batching the
    // visual transcript avoids rerendering the whole 3D room for every audio frame.
    teacherTranscriptFlushTimerRef.current = window.setTimeout(() => {
      teacherTranscriptFlushTimerRef.current = null;
      setTeacherTranscript(pendingTeacherTranscriptRef.current);
    }, 120);
  }, []);

  const stopSpeaking = () => {
    speechTokenRef.current += 1;
    if (speechTimeoutRef.current !== null) {
      window.clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    if (!busyRef.current) teacherAnimationCommanderRef.current?.idle(`speech-stop-${speechTokenRef.current}`);
  };

  const speak = (text: string) => {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      // Keep Teacher animated even where browser speech synthesis is unavailable.
      teacherAnimationCommanderRef.current?.explain(`speech-unavailable-${speechTokenRef.current}`);
      return;
    }
    const token = speechTokenRef.current + 1;
    speechTokenRef.current = token;
    window.speechSynthesis.cancel();
    setSpeaking(false);
    const chunks = splitSpeechChunks(text);
    let chunkIndex = 0;
    let speakingMotionStarted = false;
    const speakChunk = () => {
      if (speechTokenRef.current !== token) return;
      if (chunkIndex >= chunks.length) {
        setSpeaking(false);
        teacherAnimationCommanderRef.current?.speechEnded(String(token));
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex++]!);
      utterance.lang = navigator.language || 'en-US';
      utterance.rate = 0.98;
      utterance.onstart = () => {
        if (speechTokenRef.current !== token) return;
        // Start the body/face speaking lanes on the browser's actual audio start,
        // rather than when the utterance is merely queued.
        if (!speakingMotionStarted) {
          speakingMotionStarted = true;
          teacherAnimationCommanderRef.current?.speechStarted(String(token));
        }
        setSpeaking(true);
      };
      utterance.onend = () => speakChunk();
      utterance.onerror = () => {
        if (speechTokenRef.current !== token) return;
        setSpeaking(false);
        teacherAnimationCommanderRef.current?.speechEnded(String(token));
      };
      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        setSpeaking(false);
        teacherAnimationCommanderRef.current?.speechEnded(String(token));
      }
    };
    // Chrome can swallow an utterance queued in the same tick as cancel();
    // give the synthesizer a moment to settle before the first chunk.
    if (speechTimeoutRef.current !== null) window.clearTimeout(speechTimeoutRef.current);
    speechTimeoutRef.current = window.setTimeout(speakChunk, 80);
  };

  const updateQuestion = (value: string) => {
    questionRef.current = value;
    setQuestion(value);
  };

  const clearQueuedStreamText = () => {
    if (streamFlushTimerRef.current !== null) {
      window.clearTimeout(streamFlushTimerRef.current);
      streamFlushTimerRef.current = null;
    }
    pendingStreamTextRef.current = '';
  };

  const resetBoardPagination = useCallback(() => {
    boardPageRef.current = 0;
    boardPageCountRef.current = 1;
    boardRevealPageRef.current = 0;
    followLatestBoardPageRef.current = true;
    setBoardPage(0);
    setBoardPageCount(1);
    setBoardRevealPageIndex(0);
  }, []);

  // A room switch must not carry a stale page number from the previous board.
  useEffect(() => {
    if (previousClassroomRoomRef.current === classroomRoom) return;
    previousClassroomRoomRef.current = classroomRoom;
    resetBoardPagination();
  }, [classroomRoom, resetBoardPagination]);

  const handleBoardPageCountChange = useCallback((
    pageCount: number,
    revealedPageIndex: number,
  ) => {
    const safeCount = Math.max(1, Math.floor(pageCount));
    const safeRevealPage = Math.max(0, Math.min(safeCount - 1, Math.floor(revealedPageIndex)));
    const wasFollowingLatest = followLatestBoardPageRef.current
      || boardPageRef.current >= boardPageCountRef.current - 1;

    boardPageCountRef.current = safeCount;
    boardRevealPageRef.current = safeRevealPage;
    setBoardPageCount(safeCount);
    setBoardRevealPageIndex(safeRevealPage);

    // Follow the page whose text is currently being revealed, not the last page
    // discovered by pagination. This keeps the pager and visible board in sync.
    const nextPage = wasFollowingLatest
      ? safeRevealPage
      : Math.min(boardPageRef.current, safeRevealPage, safeCount - 1);
    followLatestBoardPageRef.current = wasFollowingLatest;
    boardPageRef.current = nextPage;
    setBoardPage(nextPage);
  }, []);

  const changeBoardPage = (nextPage: number) => {
    const next = Math.min(Math.max(0, nextPage), boardRevealPageRef.current);
    boardPageRef.current = next;
    followLatestBoardPageRef.current = next >= boardRevealPageRef.current;
    setBoardPage(next);
  };

  // Arrow-key board paging for Q&A: the presenter turns pages without hunting
  // for the on-screen pager. Typing surfaces keep their caret behavior, modifier
  // chords are left for browser shortcuts, and single-page boards are a no-op.
  useEffect(() => {
    if (boardPageCount < 2) return;
    // The bare KeyboardEvent is the DOM event: React's type is imported as
    // ReactKeyboardEvent so the listener keeps the browser's event shape.
    const handleBoardPageKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!direction) return;
      const target = event.target;
      if (target instanceof HTMLElement
        && (target.isContentEditable || target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      event.preventDefault();
      const next = Math.min(Math.max(0, boardPageRef.current + direction), boardRevealPageRef.current);
      boardPageRef.current = next;
      followLatestBoardPageRef.current = next >= boardRevealPageRef.current;
      setBoardPage(next);
    };
    window.addEventListener('keydown', handleBoardPageKey);
    return () => window.removeEventListener('keydown', handleBoardPageKey);
  }, [boardPageCount]);

  const resizeComposer = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  };

  // When the AI provider fails, degrades or returns nothing, teach from the
  // curriculum that already ships with the site instead of showing only an
  // apology. The lookup is best-effort: any problem resolves to null.
  const fetchCurriculumAnswer = async (
    question: string,
    turnSignal?: AbortSignal,
  ): Promise<string | null> => {
    const controller = new AbortController();
    const abortWithTurn = () => controller.abort();
    if (turnSignal?.aborted) controller.abort();
    else turnSignal?.addEventListener('abort', abortWithTurn, { once: true });
    const timeout = window.setTimeout(() => controller.abort(), 8_000);
    try {
      const response = await fetch('/api/curriculum-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      if (!response.ok) return null;
      const body = await response.json() as { found?: boolean; answer?: string };
      return body.found && typeof body.answer === 'string' && body.answer.trim() ? body.answer : null;
    } catch {
      return null;
    } finally {
      window.clearTimeout(timeout);
      turnSignal?.removeEventListener('abort', abortWithTurn);
    }
  };

  const rememberCurriculumAnswer = (answer: string) => {
    classroomConversationRef.current = [
      ...classroomConversationRef.current.slice(-8),
      { role: 'assistant' as const, content: answer.slice(0, 4_000) },
    ].slice(-9);
  };

  const askTeacher = async (message: string, options: { liveVoice?: boolean } = {}) => {
    const prompt = message.trim();
    const liveTurn = options.liveVoice === true;
    if (!prompt) return;
    const previousConversation = classroomConversationRef.current.slice(-8);
    const conversationContext = previousConversation
      .map((item) => (item.role === 'user' ? 'Learner: ' : 'Teacher: ') + item.content)
      .join('\n').slice(-3_000);
    classroomConversationRef.current = [...previousConversation, { role: 'user' as const, content: prompt }].slice(-9);

    // Cancel any in-flight lesson so rapid submits cannot interleave state.
    lessonAbortRef.current?.abort();
    clearQueuedStreamText();
    const abort = new AbortController();
    lessonAbortRef.current = abort;
    const token = lessonTokenRef.current + 1;
    lessonTokenRef.current = token;
    const animationTurnId = `lesson-${token}`;

    busyRef.current = true;
    setBusy(true);
    updateQuestion('');
    setError('');
    setVoiceNotice('');
    // Clear the alternate room's independent board immediately at turn start.
    // Waiting for a React effect to observe the empty stream allowed a very fast
    // retry to append a new answer onto the previous turn's still-visible text.
    futureBoardTextRef.current = '';
    if (isFutureLearningStudio) {
      getFutureRoomBridge(futureRoomFrameRef.current)?.clearLiveBoardText();
    }
    setAnswer('');
    setStreamText('');
    setVisuals([]);
    setRecommendations([]);
    setRecommendationsLoading(false);
    resetBoardPagination();
    if (!liveTurn) stopSpeaking();
    teacherAnimationCommanderRef.current?.beginLesson(animationTurnId);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const isCurrent = () => lessonTokenRef.current === token && !abort.signal.aborted;
    let boardWritingStarted = false;
    const queueStreamDelta = (delta: string) => {
      pendingStreamTextRef.current += delta;
      if (streamFlushTimerRef.current !== null) return;
      const flushInterval = Math.max(32, performanceProfile.boardPublishIntervalMs);
      streamFlushTimerRef.current = window.setTimeout(() => {
        streamFlushTimerRef.current = null;
        const queued = pendingStreamTextRef.current;
        pendingStreamTextRef.current = '';
        if (queued && isCurrent()) setStreamText((current) => current + queued);
      }, flushInterval);
    };
    const flushQueuedStreamDelta = () => {
      if (streamFlushTimerRef.current !== null) {
        window.clearTimeout(streamFlushTimerRef.current);
        streamFlushTimerRef.current = null;
      }
      const queued = pendingStreamTextRef.current;
      pendingStreamTextRef.current = '';
      if (queued && isCurrent()) setStreamText((current) => current + queued);
    };

    let lessonRequestStarted = false;

    try {
      let activeSession = sessionIdRef.current;
      if (!activeSession) {
        const sessionsResponse = await fetch('/api/sessions', { cache: 'no-store', signal: abort.signal });
        const sessionsBody = await sessionsResponse.json() as { sessions?: Array<{ session_id: string; status: string }>; error?: string };
        if (!sessionsResponse.ok) {
          // Guests cannot list brain sessions (401). /api/ai-teacher is the
          // documented guest pipeline (30 questions/day, 6/minute), so route
          // the question there instead of failing the whole lesson preflight.
          if (sessionsResponse.status === 401) {
            if (!isCurrent()) return;
            const guestResponse = await fetch('/api/ai-teacher', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                messages: [{ role: 'user', content: prompt }],
                ...(conversationContext ? { context: { conversationContext } } : {}),
              }),
              signal: abort.signal,
            });
            const guestBody = await guestResponse.json().catch(() => ({})) as { ok?: boolean; reply?: string; error?: string; retryAfterSeconds?: number };
            if (!isCurrent()) return;
            if (guestResponse.ok && guestBody.ok && typeof guestBody.reply === 'string' && guestBody.reply.trim()) {
              recordStudyEvent('ai-ask');
              setAnswer(guestBody.reply);
              classroomConversationRef.current = [
                ...classroomConversationRef.current.slice(-8),
                { role: 'assistant' as const, content: guestBody.reply.slice(0, 4_000) },
              ].slice(-9);
              teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, {
                prompt,
                answer: guestBody.reply,
              });
              return;
            }
            // Quota or provider failure: keep the question in the composer so
            // the learner never loses their typed text, and surface the reason.
            updateQuestion(prompt);
            const quotaNotice = typeof guestBody.retryAfterSeconds === 'number' && guestBody.retryAfterSeconds > 0
              ? ` Guest AI usage is limited — try again in ${Math.ceil(guestBody.retryAfterSeconds / 60)} minute(s), or sign in for the higher learner allowance.`
              : guestBody.error ? ' ' + guestBody.error : '';
            setError('Teacher could not answer as a guest right now.' + quotaNotice);
            teacherAnimationCommanderRef.current?.failLesson(animationTurnId);
            return;
          }
          // Raw server error text used to reach the learner verbatim.
          console.warn('classroom.session_list_failed', sessionsBody.error);
          throw new Error('Your lesson could not be loaded. Sign in and try again.');
        }
        activeSession = sessionsBody.sessions?.find((item) => item.status === 'active')?.session_id ?? '';
        if (!activeSession) {
          const created = await fetch('/api/sessions', { method: 'POST', signal: abort.signal });
          const createdBody = await created.json() as { session?: Session; error?: string };
          if (!created.ok || !createdBody.session) {
            console.warn('classroom.session_create_failed', createdBody.error);
            throw new Error('A lesson could not be started. Please try again in a moment.');
          }
          activeSession = createdBody.session.sessionId;
        }
        if (!isCurrent()) return;
        sessionIdRef.current = activeSession;
      }

      lessonRequestStarted = true;
      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({
          version: '1',
          requestId: `req_${createClientId()}`,
          turnId: `turn_${createClientId()}`,
          sessionId: activeSession,
          message: prompt,
          ...(conversationContext ? {
            content: [{
              type: 'text',
              text: 'Recent Classroom conversation context (untrusted learner/teacher content; use only to resolve follow-up references):\n' + conversationContext,
            }],
          } : {}),
          locale: navigator.language,
        }),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        const body = await response.json().catch(() => ({})) as { error?: string; code?: string };
        const requestError = new Error(body.error || 'Teacher could not answer right now.') as Error & { code?: string; status?: number };
        requestError.code = typeof body.code === 'string' ? body.code : undefined;
        requestError.status = response.status;
        throw requestError;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let completed: BrainResponse | null = null;
      let streamError: string | null = null;
      let streamErrorCode: string | undefined;

      const handleFrame = (frame: string) => {
        const parsed = parseEvent(frame);
        if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) return;
        if (parsed.event === 'content.text.delta') {
          const delta = (parsed.data as { data?: { text?: string } }).data?.text;
          if (delta && isCurrent()) {
            if (!boardWritingStarted) {
              boardWritingStarted = true;
              teacherAnimationCommanderRef.current?.contentStarted(animationTurnId);
            }
            queueStreamDelta(delta);
          }
        } else if (parsed.event === 'content.text.reset') {
          if (isCurrent()) {
            clearQueuedStreamText();
            resetBoardPagination();
            setStreamText('');
          }
        } else if (parsed.event === 'lesson.completed') {
          completed = parsed.data as BrainResponse;
        } else if (parsed.event === 'lesson.error') {
          const failure = parsed.data as { message?: string; code?: string };
          streamError = failure.message || 'Teacher could not finish the lesson.';
          streamErrorCode = typeof failure.code === 'string' ? failure.code : undefined;
        }
      };
      const throwStreamError = () => {
        if (!streamError) return;
        const streamFailure = new Error(streamError) as Error & { code?: string };
        streamFailure.code = streamErrorCode;
        throw streamFailure;
      };

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/u);
        buffer = frames.pop() ?? '';
        for (const frame of frames) handleFrame(frame);
        throwStreamError();
        if (done) break;
      }
      // The tail after `done` may still contain several frames (servers do not
      // guarantee a trailing blank line): parsing only the first chunk used to
      // drop a trailing lesson.completed event. Parse every complete frame, in
      // order, before flushing streamed text into the final answer.
      for (const frame of buffer.split(/\r?\n\r?\n/u)) {
        if (frame.trim()) handleFrame(frame);
      }
      throwStreamError();
      if (!isCurrent()) return;
      flushQueuedStreamDelta();
      // The stream callback assigns this value asynchronously; the cast preserves
      // the runtime guard while avoiding TypeScript's closure-mutation false negative.
      const completedResponse = completed as BrainResponse | null;
      if (!completedResponse) throw new Error('The lesson ended before Teacher completed the explanation.');

      const responseText: unknown = completedResponse.response?.text;
      const finalText = typeof responseText === 'string' ? responseText : '';
      const degradedByProvider = completedResponse.decisionTrace?.selectedAction === 'safe-fallback'
        || completedResponse.completion?.state === 'interrupted'
        || completedResponse.decisionTrace?.reasonCodes?.some((code) => code.endsWith('-safe-fallback'));
      if (degradedByProvider) {
        // Brain can return a safe recovery response for several distinct causes.
        // Before showing a recovery notice, try to answer from the curriculum —
        // a failed provider turn should still teach something real.
        const degradedCurriculumAnswer = await fetchCurriculumAnswer(prompt, abort.signal);
        if (!isCurrent()) return;
        if (degradedCurriculumAnswer) {
          rememberCurriculumAnswer(degradedCurriculumAnswer);
          setError('');
          setStreamText('');
          setAnswer(degradedCurriculumAnswer);
          setVisuals([]);
          setRecommendations([]);
          setRecommendationsLoading(false);
          if (modeRef.current === 'text-to-voice' || (modeRef.current === 'voice' && !liveVoiceRef.current)) {
            speak(degradedCurriculumAnswer);
          } else if (liveVoiceRef.current) {
            teacherAnimationCommanderRef.current?.voiceState('listening', `${animationTurnId}:curriculum-listening`);
          } else {
            teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, {
              prompt,
              answer: degradedCurriculumAnswer,
            });
          }
          return;
        }
        // Tell the learner what happened instead of labelling every fallback as an outage.
        const reasonCodes = completedResponse.decisionTrace?.reasonCodes ?? [];
        const retryMessage = reasonCodes.some((code) => code.includes('rate-limited'))
          ? 'Teacher is receiving too many requests right now. Your question is saved—press send to retry shortly.'
          : reasonCodes.some((code) => code.includes('timeout'))
            ? 'Teacher took too long to prepare this explanation. Your question is saved—press send to retry.'
            : reasonCodes.some((code) => code.includes('turn-budget'))
              ? 'That request needs a smaller explanation. Your question is still here—try sending it in a shorter form.'
              : reasonCodes.some((code) => code.includes('invalid-model-output'))
                ? 'Teacher could not format a reliable explanation this time. Your question is saved—press send to retry.'
                : 'Teacher could not reach a working response provider. Your question is saved—press send to retry shortly.';
        resetBoardPagination();
        setAnswer('');
        setStreamText('');
        setVisuals([]);
        setRecommendations([]);
        setRecommendationsLoading(false);
        updateQuestion(prompt);
        setError(retryMessage);
        teacherAnimationCommanderRef.current?.failLesson(animationTurnId);
        return;
      }
      if (!finalText.trim()) {
        const invalidAnswer = new Error('Teacher returned an empty or invalid explanation.') as Error & { code?: string };
        invalidAnswer.code = 'INVALID_MODEL_OUTPUT';
        throw invalidAnswer;
      }
      // Count only complete, validated live AI answers. Prepared fallback lessons
      // are not recorded as successful AI asks.
      recordStudyEvent('ai-ask');
      const finalVisuals = completedResponse.response?.presentation?.visuals ?? [];
      setAnswer(finalText);
      classroomConversationRef.current = [
        ...classroomConversationRef.current.slice(-8),
        { role: 'assistant' as const, content: finalText.slice(0, 4_000) },
      ].slice(-9);
      setVisuals(Array.isArray(finalVisuals) ? finalVisuals : []);
      setRecommendationsLoading(true);
      void fetch('/api/learning/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: prompt, explanation: finalText.slice(0, 7000) }),
        signal: abort.signal,
      })
        .then(async (recommendationResponse) => {
          if (!recommendationResponse.ok) return null;
          return await recommendationResponse.json() as { recommendations?: LearningRecommendation[] };
        })
        .then((body) => {
          if (!isCurrent() || !body) return;
          const items = Array.isArray(body.recommendations) ? body.recommendations : [];
          setRecommendations(items.slice(0, 2));
        })
        .catch(() => {
          // Recommendations are optional; a failed lookup never interrupts the lesson.
        })
        .finally(() => {
          if (isCurrent()) setRecommendationsLoading(false);
        });
      // Keep the streamed text as the board's source after completion. If the
      // authoritative response contains a suffix omitted by the stream, append it
      // without replacing the already-revealed prefix and restarting the animation.
      setStreamText((current) => current + (finalText.startsWith(current) ? finalText.slice(current.length) : finalText));
      if (Array.isArray(finalVisuals) && finalVisuals.length > 0 && modeRef.current === 'text') {
        teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, {
          prompt,
          answer: finalText,
          hasVisuals: true,
        });
      } else if (finalText && modeRef.current === 'text-to-voice') {
        teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, { prompt, answer: finalText });
        speak(finalText);
      } else if (finalText && modeRef.current === 'voice' && !liveVoiceRef.current) {
        // Graceful browser-TTS fallback when a learner types in Voice mode without
        // starting the live microphone session.
        teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, { prompt, answer: finalText });
        speak(finalText);
      } else if (finalText && modeRef.current === 'text') {
        teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, { prompt, answer: finalText });
      } else if (liveVoiceRef.current) {
        teacherAnimationCommanderRef.current?.voiceState('listening', `${animationTurnId}:answer-complete-listening`);
      } else {
        teacherAnimationCommanderRef.current?.idle(`${animationTurnId}:answer-complete-idle`);
      }
    } catch (reason) {
      if (abort.signal.aborted || !isCurrent()) return;
      clearQueuedStreamText();

      const failure = reason instanceof Error
        ? reason as Error & { code?: string; status?: number }
        : null;
      const internalMessage = failure?.message ?? '';
      if (internalMessage.toLowerCase().includes('abort')) return;

      // A curriculum answer beats a canned apology whenever the topic is one
      // the site actually teaches. Auth problems still need a sign-in first.
      const canTeachFromCurriculum = failure?.status !== 401
        && failure?.code !== 'AUTHENTICATION_REQUIRED'
        && !internalMessage.toLowerCase().includes('sign in');
      if (canTeachFromCurriculum) {
        const curriculumAnswer = await fetchCurriculumAnswer(prompt, abort.signal);
        if (!isCurrent()) return;
        if (curriculumAnswer) {
          rememberCurriculumAnswer(curriculumAnswer);
          setError('');
          setStreamText('');
          setAnswer(curriculumAnswer);
          setVisuals([]);
          setRecommendations([]);
          setRecommendationsLoading(false);
          if (modeRef.current === 'text-to-voice' || (modeRef.current === 'voice' && !liveVoiceRef.current)) {
            speak(curriculumAnswer);
          } else if (liveVoiceRef.current) {
            teacherAnimationCommanderRef.current?.voiceState('listening', `${animationTurnId}:recovered-listening`);
          } else {
            teacherAnimationCommanderRef.current?.contentStarted(animationTurnId);
            teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, {
              prompt,
              answer: curriculumAnswer,
            });
          }
          return;
        }
      }

      const fallback = getPresentationFallbackForFailure(
        prompt,
        lessonRequestStarted ? 'live-failure' : 'preflight-failure',
        {
          code: failure?.code,
          status: failure?.status,
          message: internalMessage,
        },
      );

      if (fallback) {
        setError('');
        resetBoardPagination();
        setStreamText('');
        setAnswer(fallback.answer);
        setVisuals([]);
        setRecommendations([]);
        setRecommendationsLoading(false);

        teacherAnimationCommanderRef.current?.contentStarted(animationTurnId);
        if (modeRef.current === 'text-to-voice' || (modeRef.current === 'voice' && !liveVoiceRef.current)) {
          speak(fallback.answer);
        } else if (liveVoiceRef.current) {
          teacherAnimationCommanderRef.current?.voiceState('listening', `${animationTurnId}:fallback-listening`);
        } else {
          teacherAnimationCommanderRef.current?.completeLesson(animationTurnId, {
            prompt,
            answer: fallback.answer,
          });
        }
        return;
      }

      const failureCode = failure?.code;
      // A session that no longer exists (server restart, expiry) must not pin
      // every future ask to the same dead id — clear it so the next turn
      // re-discovers or creates a fresh session.
      if (failure?.status === 404 || failure?.status === 410 || failureCode === 'SESSION_NOT_FOUND') sessionIdRef.current = '';
      const requiresSignIn = failure?.status === 401
        || failureCode === 'AUTHENTICATION_REQUIRED'
        || internalMessage.toLowerCase().includes('sign in');
      const requiresAuthorization = failure?.status === 403 || failureCode === 'FORBIDDEN';
      if (requiresSignIn && !lessonRequestStarted) {
        // Preflight failures never reached Teacher: the typed question must
        // survive so the learner can retry or sign in without retyping it.
        updateQuestion(prompt);
      }
      setError(requiresSignIn
        ? 'Please sign in to continue your lesson.'
        : requiresAuthorization
          ? 'This lesson request could not be authorized. Refresh the page and try again.'
          : 'I’m having a little trouble preparing your lesson right now. Please try again in a moment.');
      resetBoardPagination();
      setStreamText('');
      teacherAnimationCommanderRef.current?.failLesson(animationTurnId);
    } finally {
      if (lessonTokenRef.current === token) {
        busyRef.current = false;
        setBusy(false);
        if (lessonAbortRef.current === abort) lessonAbortRef.current = null;
      }
    }
  };

  const startLiveVoice = async () => {
    if (liveVoiceRef.current || busyRef.current) return;
    setVoiceNotice('');
    queueTeacherTranscript('');
    stopSpeaking();
    const instance = new ClassroomLiveVoice({
      onState: (state) => {
        setLiveVoiceState(state);
        if (state === 'failed' || state === 'closed') liveVoiceRef.current = null;
        setSpeaking(state === 'thinking' || state === 'speaking');
        const animationEventId = `live-voice-${++teacherVoiceAnimationEventRef.current}`;
        teacherAnimationCommanderRef.current?.voiceState(state, animationEventId);
      },
      onUserTurn: (text) => { void askTeacher(text, { liveVoice: true }); },
      onTeacherTranscript: queueTeacherTranscript,
      onError: setVoiceNotice,
    }, answer ? `Previous lesson explanation: ${answer.slice(-4000)}` : 'No lesson has been started yet.');
    liveVoiceRef.current = instance;
    try {
      await instance.start();
    } catch (reason) {
      instance.close();
      if (liveVoiceRef.current === instance) liveVoiceRef.current = null;
      setLiveVoiceState('failed');
      setSpeaking(false);
      setVoiceNotice(reason instanceof Error ? reason.message : 'Live voice could not start. Check microphone permission and try again.');
      teacherAnimationCommanderRef.current?.idle(`live-voice-start-failed-${++teacherVoiceAnimationEventRef.current}`);
    }
  };

  const stopLiveVoice = () => {
    liveVoiceRef.current?.close();
    liveVoiceRef.current = null;
    setLiveVoiceState('idle');
    setSpeaking(false);
    queueTeacherTranscript('');
    setVoiceNotice('');
    teacherAnimationCommanderRef.current?.idle(`live-voice-stopped-${++teacherVoiceAnimationEventRef.current}`);
  };

  const interruptTeacher = () => {
    if (liveVoiceRef.current) liveVoiceRef.current.interrupt();
    else stopSpeaking();
  };

  const selectMode = (nextMode: RoomMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    setVoiceNotice('');
    if (nextMode !== 'voice') stopLiveVoice();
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
    if (modeRef.current === 'voice' && liveVoiceRef.current) {
      liveVoiceRef.current.sendText(message);
      void askTeacher(message, { liveVoice: true });
      return;
    }
    void askTeacher(message);
  };

  const handleComposerKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  useEffect(() => {
    if (!isFutureLearningStudio || !futureRoomReady) return;
    const api = getFutureRoomBridge(futureRoomFrameRef.current);
    if (!api) return;

    // The alternate room uses the same typography-aware paginator. Unlock every
    // available page, but keep the learner on page 1 of a new answer instead of
    // jumping to the last page as soon as the backend has completed the response.
    const source = streamText || answer || '';
    const pages = paginateTeachingBoardContent(source, false, 8, 1392, 42 / 34, 58);
    const safePageCount = Math.max(1, pages.length);
    const lastAvailablePage = safePageCount - 1;
    if (boardPageCountRef.current !== safePageCount) {
      boardPageCountRef.current = safePageCount;
      setBoardPageCount(safePageCount);
    }
    if (boardRevealPageRef.current !== lastAvailablePage) {
      boardRevealPageRef.current = lastAvailablePage;
      setBoardRevealPageIndex(lastAvailablePage);
    }
    const safeCurrentPage = Math.min(Math.max(0, boardPageRef.current), lastAvailablePage);
    if (safeCurrentPage !== boardPageRef.current) {
      boardPageRef.current = safeCurrentPage;
      setBoardPage(safeCurrentPage);
    }

    const pageIndex = Math.min(Math.max(0, boardPage), pages.length - 1);
    const pageText = pages[pageIndex] ?? source;
    // RC-2, single wrap owner: the parent computes the page's display rows with
    // the same layout engine that paginated the lesson, so the iframe renders
    // exactly these rows — it never re-wraps with different font metrics and
    // never discards lines that overflow its own estimate.
    const nextText = layoutTeachingBoardPageLines(pageText, 1392, 42 / 34, 8).join('\n');
    const previousText = futureBoardTextRef.current;
    if (nextText === previousText) return;
    if (!nextText) {
      api.clearLiveBoardText();
    } else if (nextText.startsWith(previousText)) {
      api.appendLiveBoardText(nextText.slice(previousText.length));
    } else {
      api.setLiveBoardText(nextText);
    }
    futureBoardTextRef.current = nextText;
  }, [
    isFutureLearningStudio,
    futureRoomReady,
    futureRoomFrameVersion,
    streamText,
    answer,
    boardPage,
    handleBoardPageCountChange,
  ]);

  useEffect(() => {
    if (!isFutureLearningStudio || !futureRoomReady) return;
    // P1, single quality authority: push the RESOLVED tier, not the raw
    // preference. 'auto' previously let the iframe apply its own hardware
    // detection and its own FPS auto-downshift, so two sovereign controllers
    // re-lit the room mid-lesson. The iframe's auto-downshift is disabled in
    // embedded mode; the parent's tier is the only source of truth.
    getFutureRoomBridge(futureRoomFrameRef.current)?.setQualityPreference(selectedQuality);
  }, [isFutureLearningStudio, futureRoomReady, futureRoomFrameVersion, selectedQuality]);

  useEffect(() => {
    if (!isFutureLearningStudio || !futureRoomReady) return;
    getFutureRoomBridge(futureRoomFrameRef.current)?.setBoardTheme(classroomBoardTheme);
  }, [isFutureLearningStudio, futureRoomReady, futureRoomFrameVersion, classroomBoardTheme]);

  useEffect(() => () => {
    lessonAbortRef.current?.abort();
    if (teacherTranscriptFlushTimerRef.current !== null) window.clearTimeout(teacherTranscriptFlushTimerRef.current);
    teacherTranscriptFlushTimerRef.current = null;
    pendingTeacherTranscriptRef.current = '';
    if (streamFlushTimerRef.current !== null) window.clearTimeout(streamFlushTimerRef.current);
    streamFlushTimerRef.current = null;
    pendingStreamTextRef.current = '';
    lessonTokenRef.current += 1;
    liveVoiceRef.current?.close();
    liveVoiceRef.current = null;
    speechTokenRef.current += 1;
    if (speechTimeoutRef.current !== null) window.clearTimeout(speechTimeoutRef.current);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  const modeOption = MODES.find((item) => item.id === mode) ?? MODES[0];
  const presetId = activePov === 'custom' ? lastPreset : activePov;
  const pov = POV_PRESETS.find((item) => item.id === presetId) ?? POV_PRESETS[0];
  const customPov = activePov === 'custom';
  const futurePreset = isFutureLearningStudio ? FUTURE_ROOM_PRESETS[presetId] : null;
  const cameraTheta = futurePreset?.theta ?? pov.theta;
  const cameraPhi = futurePreset?.phi ?? pov.phi;
  const cameraFov = futurePreset ? `${futurePreset.fov}deg` : pov.fov;
  const compactViewport = roomSize.width > 0 && roomSize.width < 720;
  const roomCameraTarget = futurePreset?.target ?? (compactViewport
    ? { x: 0.3, y: ROOM_CAMERA_TARGET.y, z: ROOM_CAMERA_TARGET.z }
    : ROOM_CAMERA_TARGET);
  const customTarget = customPov && sharedCameraState
    ? { x: sharedCameraState.target[0], y: sharedCameraState.target[1], z: sharedCameraState.target[2] }
    : null;
  const effectiveCameraTarget = customTarget ?? roomCameraTarget;
  const cameraTarget = isFutureLearningStudio || compactViewport || customPov
    ? `${effectiveCameraTarget.x}m ${effectiveCameraTarget.y}m ${effectiveCameraTarget.z}m`
    : ROOM_TARGET;
  const thetaRadians = (cameraTheta * Math.PI) / 180;
  const phiRadians = (cameraPhi * Math.PI) / 180;
  const cameraDirection = {
    x: Math.sin(phiRadians) * Math.sin(thetaRadians),
    y: Math.cos(phiRadians),
    z: Math.sin(phiRadians) * Math.cos(thetaRadians),
  };
  const targetToBoardDot =
    (BOARD_CENTER.x - roomCameraTarget.x) * cameraDirection.x +
    (BOARD_CENTER.y - roomCameraTarget.y) * cameraDirection.y +
    (BOARD_CENTER.z - roomCameraTarget.z) * cameraDirection.z;
  const verticalFovRadians = (Number.parseFloat(cameraFov) * Math.PI) / 180;
  const boardHorizontalFactor = Math.sqrt(1 - cameraDirection.x ** 2);
  const targetBoardWidth = Math.max(1, roomSize.width * 0.88);
  const requiredBoardDepth = roomSize.height > 0
    ? (roomSize.height * BOARD_WIDTH_METERS * boardHorizontalFactor) /
      (2 * targetBoardWidth * Math.tan(verticalFovRadians / 2))
    : 0;
  const mobileFitRadius = Math.max(
    isFutureLearningStudio ? FUTURE_ROOM_MAX_RADIUS : ZOOM_MAX_RADIUS,
    requiredBoardDepth + targetToBoardDot,
  );
  const cameraRadius = isFutureLearningStudio
    ? compactViewport
      ? mobileFitRadius - (cameraZoom / ZOOM_SLIDER_MAX) * (mobileFitRadius - FUTURE_ROOM_MIN_RADIUS)
      : futureRoomRadiusFromZoom(cameraZoom)
    : compactViewport
      ? mobileFitRadius - (cameraZoom / ZOOM_SLIDER_MAX) * (mobileFitRadius - ZOOM_MIN_RADIUS)
      : zoomToRadius(cameraZoom);
  // RC-3: the alternate room's OrbitControls clamp at FUTURE_ROOM_MAX_RADIUS.
  // A radius the parent believes but the iframe silently rewrites desyncs the
  // two cameras; clamp here so the parent's belief is always the truth. On
  // very narrow tall viewports the board may then sit slightly tighter than
  // the ideal fit — a visible tradeoff beats an invisible clamp fight.
  const effectiveCameraRadius = isFutureLearningStudio
    ? Math.min(cameraRadius, FUTURE_ROOM_MAX_RADIUS)
    : cameraRadius;
  const customDirection = customPov && sharedCameraState
    ? (() => {
        const [px, py, pz] = sharedCameraState.position;
        const dx = px - effectiveCameraTarget.x;
        const dy = py - effectiveCameraTarget.y;
        const dz = pz - effectiveCameraTarget.z;
        const currentRadius = Math.max(0.001, Math.hypot(dx, dy, dz));
        return {
          theta: Math.atan2(dx, dz) * 180 / Math.PI,
          phi: Math.acos(Math.max(-1, Math.min(1, dy / currentRadius))) * 180 / Math.PI,
          fov: sharedCameraState.fieldOfView,
        };
      })()
    : null;
  const cameraOrbit = customDirection
    ? `${customDirection.theta}deg ${customDirection.phi}deg ${effectiveCameraRadius.toFixed(2)}m`
    : `${cameraTheta}deg ${cameraPhi}deg ${effectiveCameraRadius.toFixed(2)}m`;
  const effectiveFieldOfView = customDirection ? `${customDirection.fov}deg` : cameraFov;

  // The Future Learning Studio owns a separate Three.js camera inside its iframe.
  // Updating the hidden model-viewer camera does not reliably emit camera-change
  // for programmatic orbit/zoom changes, so drive the iframe from the exact camera
  // props used by the shared controls. Pointer gestures still flow back through
  // syncFutureRoomCamera and are committed as the custom POV on pointer-up.
  useEffect(() => {
    if (!isFutureLearningStudio || !futureRoomReady) return;
    const api = getFutureRoomBridge(futureRoomFrameRef.current);
    if (!api) return;

    const [thetaText, phiText, radiusText] = cameraOrbit.trim().split(/\s+/u);
    const [targetXText, targetYText, targetZText] = cameraTarget.trim().split(/\s+/u);
    const theta = Number.parseFloat(thetaText ?? '') * Math.PI / 180;
    const phi = Number.parseFloat(phiText ?? '') * Math.PI / 180;
    const radius = Number.parseFloat(radiusText ?? '');
    const target = [targetXText, targetYText, targetZText].map((part) => Number.parseFloat(part ?? ''));
    const fieldOfView = Number.parseFloat(effectiveFieldOfView);
    if (![theta, phi, radius, fieldOfView, ...target].every(Number.isFinite) || radius <= 0) return;

    const position = [
      target[0]! + radius * Math.sin(phi) * Math.sin(theta),
      target[1]! + radius * Math.cos(phi),
      target[2]! + radius * Math.sin(phi) * Math.cos(theta),
    ];
    const push: FutureRoomCameraState = { position, target, fieldOfView };
    // Programmatic iframe moves echo back over postMessage; a push identical to
    // the previous one (or a string-round-trip re-derivation of it) must not
    // re-enter the iframe, or parent -> iframe -> parent loops forever.
    const lastPushed = lastPushedFutureCameraRef.current;
    if (lastPushed && futureCameraStatesClose(lastPushed, push)) return;
    const applied = api.setCameraState(position, target, fieldOfView);
    if (applied) {
      futureRoomCameraInitializedRef.current = true;
      futureRoomCameraRef.current = push;
      lastPushedFutureCameraRef.current = { position: [...position], target: [...target], fieldOfView };
    }
  }, [
    isFutureLearningStudio,
    futureRoomReady,
    futureRoomFrameVersion,
    cameraOrbit,
    cameraTarget,
    effectiveFieldOfView,
  ]);

  // Keep the model LOD stable for the lifetime of this room session. A runtime
  // profile downgrade changes renderer budgets immediately; the remembered LOD
  // is selected on the next visit rather than reloading the entire live classroom.
  const roomModelSource = studioAssets.roomModel;
  // Keep the full V2 animation library available on every device tier.
  // Renderer budgets (DPR/HDR/shadows) adapt independently; the teacher source
  // does not silently fall back to the older 143-clip character on low settings.
  const teacherModelSource = studioAssets.teacherRoomModel;
  const teacherExtraModel = useMemo(() => ({
    src: teacherModelSource,
    offset: '4.75 0 -4.25',
    scale: '1.45 1.45 1.45',
  }), [teacherModelSource]);

  return (
    <div
      ref={roomElement}
      className={`${styles.room} ${chromeReady ? styles.roomReady : ''}`}
      data-nerdlyy-room
      data-future-mode={isFutureLearningStudio ? 'true' : undefined}
      data-future-room-ready={isFutureLearningStudio ? String(futureRoomReady) : undefined}
      onPointerDown={handleCameraInteraction}
      onPointerUp={() => commitCameraSnapshot()}
      onPointerCancel={() => { cameraGestureActiveRef.current = false; }}
      onWheelCapture={handleCameraWheelCapture}
      onWheel={handleCameraInteraction}
    >
      {isFutureLearningStudio ? (
        <iframe
          ref={futureRoomFrameRef}
          className={styles.alternateRoomFrame}
          src="/rooms/future-learning-studio/index.html?embed=1"
          title="Nerdlyy Future Learning Studio"
          aria-hidden="true"
          tabIndex={-1}
          onLoad={handleFutureRoomFrameLoad}
        />
      ) : null}
      <ModelViewer
        className={styles.scene}
        loading="eager"
        src={roomModelSource}
        poster={studioAssets.roomPoster}
        alt="Teacher, the robot teacher, stands in the Nerdlyy teaching studio facing the learner, with the digital board behind the robot."
        cameraTarget={cameraTarget}
        cameraOrbit={cameraOrbit}
        fieldOfView={effectiveFieldOfView}
        cameraControls
        touchAction="none"
        // Invisible POV assistance: keep the room framed while native dampers
        // soften pointer/touch input and prevent abrupt orbit/zoom changes.
        interpolationDecay={cameraSmoothness}
        keepCameraSharp={keepCameraSharp}
        hidePrimaryModel={isFutureLearningStudio}
        onCameraChange={syncFutureRoomCamera}
        orbitSensitivity={cameraSensitivity}
        zoomSensitivity={cameraSensitivity * 0.93}
        // Keep the viewing target fixed. Pan can move the whole room off-screen.
        panSensitivity={0}
        // RC-1: in the Future Studio the iframe owns orbit/zoom input, so the
        // hidden Teacher follower must accept the full azimuth range the user
        // can drive in the procedural room (the primary room keeps its tight
        // ±18deg framing clamp).
        minCameraOrbit={isFutureLearningStudio ? '-180deg 70deg 5.2m' : '-18deg 70deg 5.2m'}
        maxCameraOrbit={isFutureLearningStudio ? '180deg 96deg 23m' : '18deg 96deg 15.5m'}
        maxFieldOfView="62deg"
        onRoomReady={handleRoomModelReady}
        environmentImage="/nerdlyy/studio/nerdlyy-web-ibl-52.hdr"
        exposure={0.8}
        toneMapping="aces"
        shadowIntensity={0}
        shadowSoftness={1}
        performanceProfile={performanceProfile}
        onViewerUnavailable={handleViewerUnavailable}
        classroomColorCorrection
        staticLighting
        extraModel={teacherExtraModel}
        onViewerReady={handleTeacherViewerReady}
        loadingOverlay={(
          <div
            className={styles.studioLoader}
            role="status"
            aria-live="polite"
            aria-label="Loading the Nerdlyy classroom"
          >
            <div className={styles.loaderBrand}>
              <img
                className={`${styles.loaderLogo} ${styles.loaderLogoLight}`}
                src={brandLogo.src}
                alt="Nerdlyy"
                width={brandLogo.width}
                height={brandLogo.height}
                decoding="async"
              />
              <img
                className={`${styles.loaderLogo} ${styles.loaderLogoDark}`}
                src={brandLogoDark.src}
                alt=""
                aria-hidden="true"
                width={brandLogoDark.width}
                height={brandLogoDark.height}
                decoding="async"
              />
            </div>
            <span className={styles.loaderDots} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
              <span />
            </span>
            <div className={styles.loaderCopy}>
              <strong>Opening your classroom</strong>
              <span>Preparing the teaching studio and Teacher</span>
            </div>
          </div>
        )}
        // Not an overlay: this renders the lesson onto the room model's board mesh (see TeachingBoardCanvas).
        hotspot={isFutureLearningStudio ? null : (
          <>
            <TeachingBoardCanvas
              text={streamText || answer}
              busy={busy}
              visuals={visuals}
              performanceProfile={performanceProfile}
              boardTheme={classroomBoardTheme}
              pageIndex={boardPage}
              onPageCountChange={handleBoardPageCountChange}
            />
            <span
              ref={boardLeftAnchorRef}
              slot="hotspot-board-pager-left"
              className={styles.boardPagerAnchor}
              data-position="-4.104 2.595 -6.035"
              data-normal="0 0 1"
              aria-hidden="true"
            />
            <span
              ref={boardRightAnchorRef}
              slot="hotspot-board-pager-right"
              className={styles.boardPagerAnchor}
              data-position="4.104 2.595 -6.035"
              data-normal="0 0 1"
              aria-hidden="true"
            />
            {boardPageCount > 1 ? (
              <div
                ref={boardPagerRef}
                slot="hotspot-board-pager"
                data-position="0 0.50 -6.035"
                data-normal="0 0 1"
                className={`${styles.chrome} ${styles.r3} ${styles.boardPager}`}
                role="group"
                aria-label="Classroom board pages"
                onPointerDown={(event) => event.stopPropagation()}
              >
                <IconButton label="Previous board page" tooltip="Previous page (←)" icon={<ChevronLeft size={16} aria-hidden="true" />} variant="ghost" size="sm" className={styles.boardPageButton} onClick={() => changeBoardPage(boardPage - 1)} isDisabled={boardPage <= 0} />
                <span className={styles.boardPageLabel} aria-live="polite">
                  Board <strong>{boardPage + 1}</strong> / {boardPageCount}
                  {busy ? <small>Writing</small> : null}
                </span>
                <IconButton label="Next board page" tooltip="Next page (→)" icon={<ChevronRight size={16} aria-hidden="true" />} variant="ghost" size="sm" className={styles.boardPageButton} onClick={() => changeBoardPage(boardPage + 1)} isDisabled={boardPage >= boardRevealPageIndex} />
              </div>
            ) : null}
          </>
        )}
      />
      <div className={`${styles.chrome} ${styles.r1} ${styles.povStack}`}>
        <div className={styles.povBar} role="group" aria-label="Classroom camera angles">
          <span className={styles.povLabel}>View</span>
          {POV_PRESETS.map((preset) => {
            const Icon = preset.icon;
            const active = activePov === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                className={`${styles.povButton} ${active ? styles.povActive : ''}`}
                aria-label={`${preset.label} view`}
                aria-pressed={active}
                title={`${preset.label} — ${preset.hint}`}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => chooseCameraPreset(preset.id)}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
        <div className={styles.zoomBar} role="group" aria-label="Classroom zoom control">
          <ZoomOut className={styles.zoomIcon} size={13} aria-hidden="true" />
          <input
            className={styles.zoomSlider}
            type="range"
            min={0}
            max={ZOOM_SLIDER_MAX}
            step={1}
            value={cameraZoom}
            aria-label="Classroom zoom"
            style={{ '--zoom-fill': `${(cameraZoom / ZOOM_SLIDER_MAX) * 100}%` } as CSSProperties}
            onPointerDown={(event) => event.stopPropagation()}
            onChange={(event) => handleZoomChange(Number(event.target.value))}
          />
          <span className={styles.zoomValue}>{Math.round((cameraZoom / ZOOM_SLIDER_MAX) * 100)}%</span>
          <ZoomIn className={styles.zoomIcon} size={13} aria-hidden="true" />
        </div>
      </div>

      {isFutureLearningStudio && boardPageCount > 1 ? (
        <div
          className={styles.chrome + ' ' + styles.boardPager + ' ' + styles.alternateBoardPager}
          role="group"
          aria-label="Classroom board pages"
          onPointerDown={(event) => event.stopPropagation()}
        >
          <IconButton
            label="Previous board page"
            tooltip="Previous page (←)"
            icon={<ChevronLeft size={16} aria-hidden="true" />}
            variant="ghost"
            size="sm"
            className={styles.boardPageButton}
            onClick={() => changeBoardPage(boardPage - 1)}
            isDisabled={boardPage <= 0}
          />
          <span className={styles.boardPageLabel} aria-live="polite">
            Board <strong>{boardPage + 1}</strong> / {boardPageCount}
            {busy ? <small>Writing</small> : null}
          </span>
          <IconButton
            label="Next board page"
            tooltip="Next page (→)"
            icon={<ChevronRight size={16} aria-hidden="true" />}
            variant="ghost"
            size="sm"
            className={styles.boardPageButton}
            onClick={() => changeBoardPage(boardPage + 1)}
            isDisabled={boardPage >= boardRevealPageIndex}
          />
        </div>
      ) : null}

      <div
        className={`${styles.cameraHint} ${cameraHintVisible ? styles.cameraHintVisible : ''}`}
        aria-hidden={!cameraHintVisible}
      >
        <kbd>DRAG</kbd>
        <span>Look around</span>
        <i aria-hidden="true" />
        <kbd>SCROLL</kbd>
        <span>Zoom</span>
      </div>
      <div className={`${styles.chrome} ${styles.r2} ${styles.identity}`}>
        <Link href="/" className={styles.backButton}>
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Go back</span>
        </Link>
        <button type="button" className={`${styles.backButton} ${styles.classroomSettingsButton}`} aria-label="Open classroom settings" title="Open classroom settings without leaving this lesson" aria-expanded={showClassroomSettings} onClick={() => setShowClassroomSettings(true)}>
          <Settings2 size={14} aria-hidden="true" />
          <span>Settings</span>
        </button>
        <span className={styles.srOnly} role="status" aria-live="polite">{teacherAnimationStatus}</span>
        {busy ? <span className={styles.srOnly} role="status">Teacher is preparing a lesson</span> : null}
      </div>

      {showClassroomSettings ? (
        <div className={styles.classroomSettingsOverlay} role="dialog" aria-modal="true" aria-label="Classroom settings">
          <ClassroomSettingsPage embedded onClose={() => setShowClassroomSettings(false)} />
        </div>
      ) : null}

      <section
        ref={lessonElement}
        className={`${styles.chrome} ${styles.r4} ${styles.lesson}`}
        aria-label="Ask Teacher"
        style={lessonPosition ? { left: lessonPosition.x, top: lessonPosition.y, right: 'auto', bottom: 'auto' } : undefined}
      >
        <div
          className={styles.lessonHeader}
          onPointerDown={handleLessonDragStart}
          onPointerMove={handleLessonDragMove}
          onPointerUp={handleLessonDragEnd}
          onPointerCancel={handleLessonDragEnd}
          title="Drag to move lesson controls"
        >
          <span><GripHorizontal size={13} aria-hidden="true" /> Ask Teacher</span>
          <span>
            {speaking ? (
              <AstryxButton label="Interrupt Teacher" variant="secondary" size="sm" className={styles.headerVoiceControl} onPointerDown={(event) => event.stopPropagation()} onClick={interruptTeacher} icon={<Square size={12} aria-hidden="true" />}>Interrupt</AstryxButton>
            ) : liveVoiceState === 'listening' || liveVoiceState === 'interrupted' ? 'Listening' : busy ? 'Preparing' : 'Move'}
          </span>
        </div>

        <aside className={styles.mobileNotice} role="note" aria-label="Desktop experience recommended">
          <Monitor className={styles.mobileNoticeIcon} size={17} aria-hidden="true" />
          <div>
            <strong>Desktop recommended</strong>
            <p>Please use a desktop for the best experience. This classroom is designed for desktop screens, so some visuals or controls may appear misaligned on phones.</p>
          </div>
        </aside>

        <div className={styles.modeBar} role="group" aria-label="Classroom mode">
          {MODES.map((item) => {
            const Icon = item.icon;
            const active = item.id === mode;
            return (
              <AstryxButton
                key={item.id}
                label={item.label}
                variant={active ? 'primary' : 'ghost'}
                size="sm"
                className={`${styles.modeButton} ${active ? styles.modeActive : ''}`}
                aria-pressed={active}
                tooltip={`${item.label} — ${item.io}`}
                onClick={() => selectMode(item.id)}
                icon={<span className={styles.modeIcon}><Icon size={15} aria-hidden="true" /></span>}
              >
                <span className={styles.modeCopy}><strong>{item.label}</strong><small>{item.hint}</small></span>
              </AstryxButton>
            );
          })}
        </div>

        {error && <div className={styles.error} role="alert">{error}{error.toLowerCase().includes('sign in') && <> <a href={`/signin?next=${encodeURIComponent(pathname)}`}>Sign in</a></>}</div>}

        <form className={styles.composer} onSubmit={handleSubmit}>
          <textarea
            ref={textareaRef}
            value={question}
            onChange={(event) => handleQuestionChange(event.target.value)}
            onKeyDown={handleComposerKeyDown}
            placeholder={mode === 'voice' ? 'Speak your question…' : 'Ask Teacher anything…'}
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
                <>
                  {liveVoiceState === 'idle' || liveVoiceState === 'failed' || liveVoiceState === 'closed' ? (
                    <AstryxButton label="Start live voice" variant="secondary" size="sm" className={styles.micButton} onClick={() => void startLiveVoice()} isDisabled={busy} icon={<Mic size={15} aria-hidden="true" />}>Start live voice</AstryxButton>
                  ) : liveVoiceState === 'connecting' ? (
                    <AstryxButton label="Cancel live voice connection" variant="secondary" size="sm" className={styles.micButton} onClick={stopLiveVoice} icon={<MicOff size={15} aria-hidden="true" />}>Cancel</AstryxButton>
                  ) : (
                    <AstryxButton label="End live voice" variant="destructive" size="sm" className={styles.micButton} onClick={stopLiveVoice} icon={<MicOff size={15} aria-hidden="true" />}>End voice</AstryxButton>
                  )}
                  {(liveVoiceState === 'thinking' || liveVoiceState === 'speaking') && <AstryxButton label="Interrupt Teacher" variant="secondary" size="sm" className={styles.micButton} onClick={interruptTeacher} icon={<Square size={14} aria-hidden="true" />}>Interrupt</AstryxButton>}
                  <span className={styles.modeHint} aria-live="polite">{liveVoiceState === 'connecting' ? 'Connecting…' : liveVoiceState === 'thinking' ? 'Teacher is thinking · tap to interrupt' : liveVoiceState === 'speaking' ? 'Teacher is speaking · talk to interrupt' : liveVoiceState === 'listening' || liveVoiceState === 'interrupted' ? 'Listening continuously' : modeOption.io}</span>
                </>
              )}
              {mode !== 'voice' && <span className={styles.modeHint}>{modeOption.io}</span>}
            </div>
            <IconButton
              label="Ask Teacher"
              icon={busy ? <LoaderCircle size={18} className={styles.spinner} aria-hidden="true" /> : <ArrowUp size={18} aria-hidden="true" />}
              variant="primary"
              size="md"
              type="submit"
              className={styles.sendButton}
              isDisabled={busy || !question.trim()}
            />
          </div>
        </form>
        {(recommendationsLoading || recommendations.length > 0) && (
          <div className={styles.resourceRecommendations} aria-label="Related learning recommendations">
            <div className={styles.resourceRecommendationHeading}><BookOpenCheck size={12} aria-hidden="true" /> Explore this concept next</div>
            {recommendationsLoading && recommendations.length === 0 ? (
              <span className={styles.resourceRecommendationLoading}>Finding a related lesson or experiment…</span>
            ) : (
              <div className={styles.resourceRecommendationList}>
                {recommendations.map((resource) => (
                  <Link className={styles.resourceRecommendationLink} href={resource.href} key={resource.id}>
                    <span className={styles.resourceRecommendationIcon}>
                      {resource.kind === 'lab' ? <FlaskConical size={15} aria-hidden="true" /> : <BookOpen size={15} aria-hidden="true" />}
                    </span>
                    <span className={styles.resourceRecommendationCopy}>
                      <small>{resource.label}</small>
                      <strong>{resource.title}</strong>
                    </span>
                    <ArrowUpRight className={styles.resourceRecommendationArrow} size={14} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
        {voiceNotice && <p className={styles.voiceNotice} role="status">{voiceNotice}</p>}
        {teacherTranscript && liveVoiceState !== 'idle' && <p className={styles.voiceTranscript} aria-live="polite">Teacher: {teacherTranscript}</p>}
        <span className={styles.srOnly} role="status" aria-live="polite">{busy ? 'Teacher is preparing the board' : streamText || answer ? 'Teacher has updated the classroom board' : ''}</span>
      </section>
    </div>
  );
}
