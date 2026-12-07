import type { ClassroomQualityTier } from './classroomPerformance';
import { saveUserPreference } from '../../lib/userPreferences';

export type ClassroomQualityPreference = 'auto' | ClassroomQualityTier;

export type ClassroomRoomPreference = 'classic' | 'future-learning-studio';

export function getClassroomRoomPreference(): ClassroomRoomPreference {
  return read('nerdlyy-classroom-room') === 'future-learning-studio'
    ? 'future-learning-studio'
    : 'classic';
}

export function setClassroomRoomPreference(value: ClassroomRoomPreference): boolean {
  return saveUserPreference('nerdlyy-classroom-room', value);
}

const QUALITY_OPTIONS: readonly ClassroomQualityPreference[] = [
  'auto', 'cinematic', 'high', 'balanced', 'efficient', 'minimal',
];

function read(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try { return window.localStorage.getItem(key); } catch { return null; }
}

export function getClassroomQualityPreference(): ClassroomQualityPreference {
  const value = read('nerdlyy-classroom-quality');
  return QUALITY_OPTIONS.find((option) => option === value) ?? 'auto';
}

export function setClassroomQualityPreference(value: ClassroomQualityPreference): boolean {
  return saveUserPreference('nerdlyy-classroom-quality', value);
}

export function getClassroomReducedMotionPreference(): boolean {
  return read('nerdlyy-classroom-reduced-motion') === 'true';
}

export function setClassroomReducedMotionPreference(value: boolean): boolean {
  return saveUserPreference('nerdlyy-classroom-reduced-motion', value);
}

export function getClassroomBoardRevealPreference(): boolean {
  return read('nerdlyy-classroom-board-reveal') !== 'false';
}

export function setClassroomBoardRevealPreference(value: boolean): boolean {
  return saveUserPreference('nerdlyy-classroom-board-reveal', value);
}

const CLASSROOM_QUALITY_TIERS: readonly ClassroomQualityTier[] = [
  'cinematic', 'high', 'balanced', 'efficient', 'minimal',
];

/* The "currently running" tier lives in sessionStorage: it describes the
   classroom open in THIS tab. A localStorage key survived hard tab closes, so
   the settings page kept claiming "Currently running: X" with no classroom
   open at all. */
export function getClassroomActiveQualityTier(): ClassroomQualityTier | null {
  if (typeof window === 'undefined') return null;
  try {
    const value = window.sessionStorage.getItem('nerdlyy-classroom-active-quality');
    return CLASSROOM_QUALITY_TIERS.find((tier) => tier === value) ?? null;
  } catch { return null; }
}

export function setClassroomActiveQualityTier(value: ClassroomQualityTier): boolean {
  if (typeof window === 'undefined') return false;
  try { window.sessionStorage.setItem('nerdlyy-classroom-active-quality', value); return true; }
  catch { return false; }
}

export function clearClassroomActiveQualityTier(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.sessionStorage.removeItem('nerdlyy-classroom-active-quality');
    // Best-effort cleanup of the old localStorage key left by earlier builds.
    window.localStorage.removeItem('nerdlyy-classroom-active-quality');
    return true;
  } catch { return false; }
}


export type ClassroomBoardTheme = 'midnight' | 'black' | 'slate';

const BOARD_THEMES: readonly ClassroomBoardTheme[] = ['midnight', 'black', 'slate'];

export function getClassroomBoardThemePreference(): ClassroomBoardTheme {
  const value = read('nerdlyy-classroom-board-theme');
  return BOARD_THEMES.find((theme) => theme === value) ?? 'midnight';
}

export function setClassroomBoardThemePreference(value: ClassroomBoardTheme): boolean {
  return saveUserPreference('nerdlyy-classroom-board-theme', value);
}

export function getClassroomSharpCameraPreference(): boolean {
  // Adaptive render scale is the default so integrated GPUs are not forced to
  // render the full-resolution 3D scene every frame. Full resolution is opt-in.
  return read('nerdlyy-classroom-sharp-camera') === 'true';
}

export function setClassroomSharpCameraPreference(value: boolean): boolean {
  return saveUserPreference('nerdlyy-classroom-sharp-camera', value);
}

export type ClassroomCameraSmoothness = number;

export function getClassroomCameraSmoothnessPreference(): ClassroomCameraSmoothness {
  const stored = read('nerdlyy-classroom-camera-smoothness');
  if (stored === null || stored.trim() === '') return 150;
  const value = Number(stored);
  if (!Number.isFinite(value) || value < 80 || value > 230) return 150;
  return Math.max(80, Math.min(230, Math.round(value / 10) * 10));
}

export function setClassroomCameraSmoothnessPreference(value: ClassroomCameraSmoothness): boolean {
  const safeValue = Math.max(80, Math.min(230, Math.round(value / 10) * 10));
  return saveUserPreference('nerdlyy-classroom-camera-smoothness', safeValue);
}

export function getClassroomCameraSensitivityPreference(): number {
  const value = Number(read('nerdlyy-classroom-camera-sensitivity'));
  return Number.isFinite(value) && value >= 0.5 && value <= 1.25
    ? Math.round(value * 100) / 100
    : 0.82;
}

export function setClassroomCameraSensitivityPreference(value: number): boolean {
  const safeValue = Math.max(0.5, Math.min(1.25, Math.round(value * 100) / 100));
  return saveUserPreference('nerdlyy-classroom-camera-sensitivity', safeValue);
}
