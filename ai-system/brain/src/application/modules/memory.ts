import type { LearnerObservation } from '../../ports/index.js';

export interface MemorySelectionOptions {
  readonly limit?: number;
  readonly now?: Date;
  readonly query?: string;
  readonly categories?: readonly string[];
  readonly memoryScope?: { readonly type: string; readonly id: string };
}

const stopWords = new Set(['a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'for', 'from', 'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'please', 'the', 'this', 'to', 'what', 'when', 'where', 'why', 'with', 'you']);

function terms(value: string): ReadonlySet<string> {
  return new Set((value.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter((item) => !stopWords.has(item)));
}

function observationText(item: LearnerObservation): string {
  let value = '';
  try { value = typeof item.value === 'string' ? item.value : JSON.stringify(item.value) ?? ''; } catch { /* Ignore non-serializable host data. */ }
  return `${item.kind} ${item.source} ${value.slice(0, 1_000)}`;
}

function relevance(item: LearnerObservation, queryTerms: ReadonlySet<string>): number {
  if (queryTerms.size === 0) return 0;
  const memoryTerms = terms(observationText(item));
  const overlap = [...queryTerms].filter((term) => memoryTerms.has(term)).length;
  return overlap / queryTerms.size;
}

export function selectLearnerMemory(
  observations: readonly LearnerObservation[],
  options: MemorySelectionOptions = {},
): readonly LearnerObservation[] {
  const limit = Math.max(0, Math.min(32, Math.trunc(options.limit ?? 8)));
  if (limit === 0) return [];
  const now = (options.now ?? new Date()).getTime();
  const queryTerms = terms(options.query ?? '');
  return observations
    .filter((item) => {
      if (!item || typeof item !== 'object'
        || (item.value !== null && typeof item.value === 'object' && !Array.isArray(item.value) && (item.value as Record<string, unknown>).deleted === true)
        || typeof item.observationId !== 'string' || typeof item.kind !== 'string'
        || typeof item.source !== 'string' || typeof item.createdAt !== 'string'
        || !Number.isFinite(Date.parse(item.createdAt))) return false;
      if (item.status !== 'verified' && (item.status !== 'inferred' || item.confidence < 0.8)) return false;
      if (options.categories?.length && item.category && !options.categories.includes(item.category)) return false;
      if (options.memoryScope && item.scopeType && item.scopeType !== 'user'
        && !(item.scopeType === options.memoryScope.type && item.scopeId === options.memoryScope.id)) return false;
      if (!Number.isFinite(item.confidence) || item.confidence < 0 || item.confidence > 1) return false;
      if (item.expiresAt === null) return true;
      const expiry = Date.parse(item.expiresAt);
      return Number.isFinite(expiry) && expiry > now;
    })
    .toSorted((left, right) => {
      const queryDelta = relevance(right, queryTerms) - relevance(left, queryTerms);
      if (queryDelta !== 0) return queryDelta;
      const trustDelta = Number(right.status === 'verified') - Number(left.status === 'verified');
      return trustDelta || right.createdAt.localeCompare(left.createdAt);
    })
    .slice(0, limit);
}

export type LearnerLevel = 'unknown' | 'beginner' | 'developing' | 'proficient';

export function inferLearnerLevel(observations: readonly LearnerObservation[]): LearnerLevel {
  // The model can only author 'demonstrated-skill' evidence (see
  // MemoryCandidateSchema): the old kinds ('knowledge-level', 'mastery',
  // 'demonstrated-knowledge') can never exist, so the level stayed 'unknown'
  // forever and the teaching adaptation keyed off it never fired.
  const evidence = observations
    .filter((item) => item.kind === 'demonstrated-skill'
      && (item.status === 'verified' || item.confidence >= 0.85))
    .toSorted((left, right) => right.createdAt.localeCompare(left.createdAt))[0];
  if (!evidence) return 'unknown';
  const value = typeof evidence.value === 'string'
    ? evidence.value.toLowerCase()
    : evidence.value && typeof evidence.value === 'object' && 'level' in evidence.value
      ? String(evidence.value.level).toLowerCase()
      : '';
  if (value === 'beginner' || value === 'developing' || value === 'proficient') return value;
  // Free-text evidence: map teaching-signal words conservatively; anything
  // ambiguous stays 'unknown' instead of guessing.
  if (/\b(advanced|proficient|confident|independently|without help|expert|fluent)\b/.test(value)) return 'proficient';
  if (/\b(beginner|new to|first time|basic|struggl\w*|difficulty|difficulties|needs? help|with help)\b/.test(value)) return 'beginner';
  if (/\b(improving|getting better|with guidance|progressing|some examples|practice more)\b/.test(value)) return 'developing';
  return 'unknown';
}
