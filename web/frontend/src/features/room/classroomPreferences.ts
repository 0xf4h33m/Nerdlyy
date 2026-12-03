import type { ClassroomQualityTier } from './classroomPerformance';
import { removeUserPreferences, saveUserPreference } from '../../lib/userPreferences';

export type ClassroomQualityPreference = 'auto' | ClassroomQualityTier;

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

export function getClassroomActiveQualityTier(): ClassroomQualityTier | null {
  const value = read('nerdlyy-classroom-active-quality');
  return CLASSROOM_QUALITY_TIERS.find((tier) => tier === value) ?? null;
}

export function setClassroomActiveQualityTier(value: ClassroomQualityTier): boolean {
  return saveUserPreference('nerdlyy-classroom-active-quality', value);
}

export function clearClassroomActiveQualityTier(): boolean {
  return removeUserPreferences(['nerdlyy-classroom-active-quality']);
}
