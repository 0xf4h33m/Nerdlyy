import type { LearnerObservation } from '../../ports/index.js';

export type PreferenceTone = 'casual' | 'balanced' | 'formal';
export type PreferenceLength = 'short' | 'balanced' | 'detailed';
export type PreferenceDepth = 'simple' | 'balanced' | 'advanced';
export type PreferenceExamples = 'frequent' | 'when-useful' | 'minimal';
export type PreferenceFormatting = 'structured' | 'prose' | 'bullets';
export type PreferenceTerminology = 'avoid' | 'balanced' | 'technical';

export interface UserPreferenceProfile {
  readonly language?: string;
  readonly tone?: PreferenceTone;
  readonly responseLength?: PreferenceLength;
  readonly explanationDepth?: PreferenceDepth;
  readonly technicalTerminology?: PreferenceTerminology;
  readonly examples?: PreferenceExamples;
  readonly formatting?: PreferenceFormatting;
  readonly stepByStep?: boolean;
  readonly learningPace?: 'slow' | 'steady' | 'fast';
  readonly practicalTheory?: 'practical' | 'balanced' | 'theoretical';
  readonly exerciseDifficulty?: 'easy' | 'medium' | 'hard' | 'adaptive';
  readonly revisionPreference?: 'spaced' | 'summary' | 'practice' | 'mixed';
  readonly learningObjectives?: readonly string[];
  readonly memoryEnabled?: boolean;
  readonly inferredMemoryEnabled?: boolean;
  readonly contexts?: Readonly<Record<string, Partial<UserPreferenceProfile>>>;
}

const enumValues = {
  tone: ['casual', 'balanced', 'formal'],
  responseLength: ['short', 'balanced', 'detailed'],
  explanationDepth: ['simple', 'balanced', 'advanced'],
  technicalTerminology: ['avoid', 'balanced', 'technical'],
  examples: ['frequent', 'when-useful', 'minimal'],
  formatting: ['structured', 'prose', 'bullets'],
  learningPace: ['slow', 'steady', 'fast'],
  practicalTheory: ['practical', 'balanced', 'theoretical'],
  exerciseDifficulty: ['easy', 'medium', 'hard', 'adaptive'],
  revisionPreference: ['spaced', 'summary', 'practice', 'mixed'],
} as const;

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function sanitizeProfile(value: unknown, depth = 0): UserPreferenceProfile {
  const source = record(value);
  if (!source || depth > 2) return {};
  const output: Record<string, unknown> = {};
  if (typeof source.language === 'string' && /^[\p{L}][\p{L}\p{M} -]{0,34}$/u.test(source.language.trim())) output.language = source.language.trim();
  for (const [key, allowed] of Object.entries(enumValues)) {
    const item = source[key];
    if (typeof item === 'string' && (allowed as readonly string[]).includes(item)) output[key] = item;
  }
  if (typeof source.stepByStep === 'boolean') output.stepByStep = source.stepByStep;
  if (typeof source.memoryEnabled === 'boolean') output.memoryEnabled = source.memoryEnabled;
  if (typeof source.inferredMemoryEnabled === 'boolean') output.inferredMemoryEnabled = source.inferredMemoryEnabled;
  if (Array.isArray(source.learningObjectives)) {
    output.learningObjectives = source.learningObjectives.filter((item): item is string => typeof item === 'string')
      .map((item) => item.trim().slice(0, 120)).filter(Boolean).slice(0, 8);
  }
  if (source.contexts && typeof source.contexts === 'object' && !Array.isArray(source.contexts)) {
    const contexts: Record<string, UserPreferenceProfile> = {};
    for (const [key, item] of Object.entries(source.contexts as Record<string, unknown>).slice(0, 12)) {
      if (/^[a-z0-9_-]{1,40}$/i.test(key)) contexts[key] = sanitizeProfile(item, depth + 1);
    }
    output.contexts = contexts;
  }
  return output as UserPreferenceProfile;
}

export function resolveUserPreferences(
  observations: readonly LearnerObservation[],
  productContext?: string,
): UserPreferenceProfile {
  const explicitRows = observations
    .filter((item) => item.kind === 'user-preferences' && item.status === 'verified' && item.origin !== 'inferred')
    .toSorted((a, b) => (a.updatedAt ?? a.createdAt).localeCompare(b.updatedAt ?? b.createdAt));
  const inferredRows = observations
    .filter((item) => item.kind === 'inferred-preferences' && item.status === 'inferred' && item.confidence >= 0.85)
    .toSorted((a, b) => a.createdAt.localeCompare(b.createdAt));
  const inferred: Record<string, unknown> = {};
  for (const row of inferredRows) Object.assign(inferred, sanitizeProfile(row.value));
  const explicit: Record<string, unknown> = {};
  for (const row of explicitRows) Object.assign(explicit, sanitizeProfile(row.value));
  const inferredContext: Record<string, unknown> = {};
  const explicitContext: Record<string, unknown> = {};
  if (productContext) {
    for (const row of inferredRows) {
      Object.assign(inferredContext, sanitizeProfile(record(record(row.value)?.contexts)?.[productContext]));
    }
    for (const row of explicitRows) {
      Object.assign(explicitContext, sanitizeProfile(record(record(row.value)?.contexts)?.[productContext]));
    }
  }
  // Explicit global settings outrank inferred product-specific hints; an
  // explicitly saved preference for this product is the strongest preference.
  const merged: Record<string, unknown> = { ...inferred, ...inferredContext, ...explicit, ...explicitContext };
  delete merged.contexts;
  return sanitizeProfile(merged);
}

export function sanitizeTemporaryPreferences(value: unknown): UserPreferenceProfile {
  return sanitizeProfile(value);
}
