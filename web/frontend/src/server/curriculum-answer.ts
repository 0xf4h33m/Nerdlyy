import 'server-only';

import { PHYSICS_MODULES, PHYSICS_TOPIC_LIST, PHYSICS_LESSONS } from '../features/physics/physicsData';
import { MATHS_MODULES, MATHS_TOPIC_LIST, MATHS_LESSONS } from '../features/maths/mathsData';
import { COMPUTER_MODULES, COMPUTER_TOPIC_LIST } from '../features/computer/computerData';
import { PYTHON_TOPICS, PYTHON_MODULES } from '../features/python/curriculumData';

/**
 * Curriculum answer fallback.
 *
 * When Teacher's AI provider fails, degrades or returns nothing, the classroom
 * can still teach: this module answers the learner's question from the lesson
 * content that already ships with the site (physics, maths, computer science
 * and python topics). It never invents facts — if no topic matches well
 * enough, it returns null and the caller falls back to its existing recovery
 * copy.
 */

export type CurriculumSubject = 'physics' | 'maths' | 'computer' | 'python';

type LessonContent = {
  intro?: readonly string[];
  sections?: ReadonlyArray<{ heading?: string; body?: readonly string[] }>;
  workedExample?: { problem?: string; solution?: string | readonly string[] };
  keyPoints?: readonly string[];
};

type IndexedLesson = {
  subject: CurriculumSubject;
  slug: string;
  num: string;
  title: string;
  moduleName: string;
  short: string;
  keywords: string[];
  objectives: string[];
  keyTerms: ReadonlyArray<{ term: string; def: string }>;
  content?: LessonContent;
};

export type CurriculumAnswer = {
  readonly subject: CurriculumSubject;
  readonly title: string;
  readonly module: string;
  readonly answer: string;
};

const STOP_WORDS = new Set([
  'about', 'above', 'after', 'again', 'also', 'among', 'and', 'are', 'because',
  'been', 'before', 'being', 'between', 'both', 'can', 'could', 'does', 'doing',
  'down', 'during', 'each', 'explain', 'for', 'from', 'give', 'have', 'help',
  'here', 'how', 'into', 'just', 'learn', 'like', 'make', 'many', 'more', 'most',
  'much', 'need', 'only', 'please', 'show', 'some', 'such', 'than', 'that',
  'their', 'there', 'these', 'they', 'this', 'those', 'through', 'what', 'when',
  'where', 'which', 'while', 'with', 'would', 'your', 'you', 'the', 'then',
  'them', 'was', 'were', 'will', 'why', 'who', 'whose', 'its', 'not', 'but',
  'use', 'using', 'used', 'topic', 'concept', 'teach', 'teacher', 'tell', 'me',
  'question', 'answer', 'lesson', 'i', 'we', 'it', 'is', 'a', 'an', 'of', 'in', 'on', 'to',
]);

const HTML_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&', apos: "'", nbsp: ' ', lt: '<', gt: '>',
  times: '×', divide: '÷', plusmn: '±', minus: '−', middot: '·',
  radic: '√', ne: '≠', asymp: '≈', prop: '∝', le: '≤', ge: '≥',
  theta: 'θ', pi: 'π', phi: 'φ', rho: 'ρ', mu: 'μ', alpha: 'α',
  beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε',
  omega: 'ω', Omega: 'Ω', lambda: 'λ', sigma: 'σ', degree: '°',
  deg: '°', infin: '∞', rarr: '→', larr: '←', uarr: '↑', darr: '↓',
  frac12: '½', frac14: '¼', frac34: '¾', hellip: '…',
  ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“',
  rdquo: '”', perpend: '⊥',
};

const SUPERSCRIPT: Readonly<Record<string, string>> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹',
  '+': '⁺', '-': '⁻', '=': '⁼', '(': '⁽', ')': '⁾',
  n: 'ⁿ', i: 'ⁱ',
};

const SUBSCRIPT: Readonly<Record<string, string>> = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉',
  '+': '₊', '-': '₋', '=': '₌', '(': '₍', ')': '₎',
  a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ',
  l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ',
  s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ',
};

function decodeEntities(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]+);/giu, (entity, name: string) => {
    if (name.startsWith('#x') || name.startsWith('#X')) {
      const point = Number.parseInt(name.slice(2), 16);
      return Number.isFinite(point) && point >= 0 && point <= 0x10ffff
        ? String.fromCodePoint(point)
        : entity;
    }
    if (name.startsWith('#')) {
      const point = Number.parseInt(name.slice(1), 10);
      return Number.isFinite(point) && point >= 0 && point <= 0x10ffff
        ? String.fromCodePoint(point)
        : entity;
    }
    return HTML_ENTITIES[name] ?? entity;
  });
}

function mapScriptContent(value: string, mapping: Readonly<Record<string, string>>): string {
  const plain = decodeEntities(value.replace(/<[^>]*>/gu, ''));
  return [...plain].map((character) => mapping[character] ?? character).join('');
}

function stripMarkup(value: string): string {
  return decodeEntities(value
    .replace(/<sup\b[^>]*>([\s\S]*?)<\/sup>/giu, (_, content: string) => mapScriptContent(content, SUPERSCRIPT))
    .replace(/<sub\b[^>]*>([\s\S]*?)<\/sub>/giu, (_, content: string) => mapScriptContent(content, SUBSCRIPT))
    .replace(/<[^>]+>/gu, ' '))
    .replace(/\s+/gu, ' ')
    .trim();
}

function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase()
    .replace(/['’]s\b/gu, '')
    .replace(/['’]/gu, '')
    .replace(/[^a-z0-9\s]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function meaningfulTokens(value: string): string[] {
  return normalize(value).split(' ').filter((token) => token.length > 2 && !STOP_WORDS.has(token));
}

function moduleNameFor(subject: CurriculumSubject, moduleId: string | null | undefined): string {
  if (!moduleId) return '';
  const modules: ReadonlyArray<{ id?: string; name?: string }> = subject === 'physics'
    ? PHYSICS_MODULES
    : subject === 'maths'
      ? MATHS_MODULES
      : subject === 'computer'
        ? COMPUTER_MODULES
        : PYTHON_MODULES;
  return modules.find((module) => module.id === moduleId)?.name ?? '';
}

const TOPIC_INDEX = {
  physics: PHYSICS_TOPIC_LIST as unknown as ReadonlyArray<{ id?: string; module?: string | null; num?: string; name?: string; short?: string; keywords?: readonly string[]; objectives?: readonly string[]; keyTerms?: ReadonlyArray<{ term: string; def: string }> }>,
  maths: MATHS_TOPIC_LIST as unknown as ReadonlyArray<{ id?: string; module?: string | null; num?: string; name?: string; short?: string; keywords?: readonly string[]; objectives?: readonly string[]; keyTerms?: ReadonlyArray<{ term: string; def: string }> }>,
  computer: COMPUTER_TOPIC_LIST as unknown as ReadonlyArray<{ id?: string; module?: string | null; num?: string; name?: string; short?: string; keywords?: readonly string[]; objectives?: readonly string[]; keyTerms?: ReadonlyArray<{ term: string; def: string }> }>,
  python: PYTHON_TOPICS as unknown as ReadonlyArray<{ id?: string; module?: string | null; num?: string; name?: string; short?: string; keywords?: readonly string[]; objectives?: readonly string[]; keyTerms?: ReadonlyArray<{ term: string; def: string }> }>,
};

let lessonIndex: readonly IndexedLesson[] | null = null;

function indexTopics<T extends { id?: string; module?: string | null; num?: string; name?: string; short?: string; keywords?: readonly string[]; objectives?: readonly string[]; keyTerms?: ReadonlyArray<{ term: string; def: string }> }>(
  subject: CurriculumSubject,
  topics: readonly T[],
  lessons: Record<string, LessonContent> | null,
): IndexedLesson[] {
  return topics
    .filter((topic) => typeof topic?.id === 'string' && typeof topic?.name === 'string')
    .map((topic) => {
      const slug = String(topic.id);
      return {
        subject,
        slug,
        num: String(topic.num ?? ''),
        title: stripMarkup(String(topic.name)),
        moduleName: moduleNameFor(subject, topic.module),
        short: stripMarkup(String(topic.short ?? '')),
        keywords: [
          ...(Array.isArray(topic.keywords) ? topic.keywords.map(stripMarkup) : []),
          ...(Array.isArray(topic.keyTerms) ? topic.keyTerms.map((entry) => stripMarkup(String(entry?.term ?? ''))) : []),
        ].filter(Boolean),
        objectives: Array.isArray(topic.objectives) ? topic.objectives.map(stripMarkup) : [],
        keyTerms: Array.isArray(topic.keyTerms) ? topic.keyTerms : [],
        content: lessons?.[slug],
      };
    });
}

function buildLessonIndex(): readonly IndexedLesson[] {
  return [
    ...indexTopics('physics', TOPIC_INDEX.physics, PHYSICS_LESSONS as unknown as Record<string, LessonContent>),
    ...indexTopics('maths', TOPIC_INDEX.maths, MATHS_LESSONS as unknown as Record<string, LessonContent>),
    ...indexTopics('computer', TOPIC_INDEX.computer, null),
    ...indexTopics('python', TOPIC_INDEX.python, null),
  ];
}

function scoreLesson(question: string, qTokens: readonly string[], lesson: IndexedLesson): number {
  let score = 0;

  // A distinctive multi-word title phrase is strong evidence. A lone shared
  // word ("induction", "work", "power", "current") is not enough to select a
  // lesson from another subject.
  const titleTokens = meaningfulTokens(lesson.title);
  const normalizedTitle = normalize(lesson.title);
  if (normalizedTitle && question.includes(normalizedTitle)) {
    score += 11;
  } else {
    let matchedPhraseLength = 0;
    const meaningfulQuestion = qTokens.join(' ');
    for (let length = Math.min(4, titleTokens.length); length >= 2; length -= 1) {
      for (let start = 0; start <= titleTokens.length - length; start += 1) {
        const phrase = titleTokens.slice(start, start + length).join(' ');
        if (meaningfulQuestion.includes(phrase)) matchedPhraseLength = Math.max(matchedPhraseLength, length);
      }
      if (matchedPhraseLength) break;
    }
    if (matchedPhraseLength >= 2) {
      score += 8.5 + Math.min(1, (matchedPhraseLength - 2) * 0.5);
    } else {
      const titleOverlap = titleTokens.filter((token) => qTokens.includes(token)).length;
      score += Math.min(2.6, titleOverlap * 1.3);
    }
  }

  // An explicit topic number is useful (for example 10.7), but a generic
  // "Unit 10" is deliberately not enough to guess a subject or topic.
  if (/^\d+(?:\.\d+)+$/u.test(lesson.num)) {
    const normalizedNumber = normalize(lesson.num);
    if (normalizedNumber && question.includes(normalizedNumber)) score += 8.5;
  }

  // Multi-word curated keywords carry meaning; isolated keywords are weak
  // evidence and can never make a cross-subject match on their own.
  for (const keyword of lesson.keywords) {
    const normalizedKeyword = normalize(keyword);
    if (normalizedKeyword.length < 3) continue;
    if (!question.includes(normalizedKeyword)) continue;
    const keywordTokens = meaningfulTokens(keyword);
    score += keywordTokens.length >= 2 ? 6.5 : 0.65;
  }

  // Topic summary overlap is supporting evidence only, never the main match.
  let shortOverlap = 0;
  for (const token of meaningfulTokens(lesson.short)) {
    if (qTokens.includes(token) && shortOverlap < 3) {
      shortOverlap += 1;
      score += 0.4;
    }
  }

  // Objectives overlap is weak signal, capped.
  let objectiveOverlap = 0;
  for (const objective of lesson.objectives) {
    for (const token of meaningfulTokens(objective)) {
      if (qTokens.includes(token) && objectiveOverlap < 2) {
        objectiveOverlap += 1;
        score += 0.2;
      }
    }
  }

  // Lesson content that exists for the slug is only a small tie-breaker.
  if (lesson.content && score > 0) score += 0.25;

  return score;
}

function composeAnswer(lesson: IndexedLesson): string {
  const lines: string[] = [];
  const content = lesson.content;

  lines.push(`## ${lesson.title}`, '');

  const introFirst = content?.intro?.[0] ? stripMarkup(String(content.intro[0])) : '';
  if (lesson.short) lines.push(lesson.short, '');
  if (introFirst && introFirst !== lesson.short) {
    lines.push(introFirst, '');
  }

  const keyPoints = (content?.keyPoints ?? []).map(stripMarkup).filter(Boolean).slice(0, 4);
  if (keyPoints.length > 0) {
    lines.push('### Key points', '');
    for (const point of keyPoints) lines.push(`- ${point}`);
    lines.push('');
  } else if (lesson.keyTerms.length > 0) {
    lines.push('### Key terms', '');
    for (const entry of lesson.keyTerms.slice(0, 4)) {
      const term = stripMarkup(String(entry?.term ?? ''));
      const def = stripMarkup(String(entry?.def ?? ''));
      if (term && def) lines.push(`- **${term}** — ${def}`);
    }
    lines.push('');
  }

  const workedExample = content?.workedExample;
  const problem = workedExample?.problem ? stripMarkup(String(workedExample.problem)) : '';
  const rawSolution = workedExample?.solution;
  const solution = Array.isArray(rawSolution)
    ? rawSolution.map(stripMarkup).filter(Boolean).join(' ')
    : rawSolution
      ? stripMarkup(String(rawSolution))
      : '';
  if (problem && solution) {
    lines.push('### Worked example', '', problem, '', solution, '');
  } else if (lesson.objectives.length > 0) {
    lines.push('### What this lesson covers', '');
    for (const objective of lesson.objectives.slice(0, 3)) lines.push(`- ${objective}`);
    lines.push('');
  }

  const where = lesson.moduleName ? `${lesson.moduleName} · ${lesson.title}` : lesson.title;
  lines.push(`Prepared from the Nerdlyy curriculum while Teacher is unavailable: ${where}. Open the full lesson from the ${lesson.subject} lessons page.`);

  const composed = lines.join('\n');
  // Keep the board pagination comfortable.
  return composed.length > 3_600 ? `${composed.slice(0, 3_560).trimEnd()}\n\n…` : composed;
}

/** Minimum score for a match to count as an answer instead of a guess. */
const MATCH_THRESHOLD = 6;

export function findCurriculumAnswer(question: string): CurriculumAnswer | null {
  const trimmed = stripMarkup(question).slice(0, 500);
  if (trimmed.length < 3) return null;
  const index = lessonIndex ?? (lessonIndex = buildLessonIndex());
  if (index.length === 0) return null;

  const normalizedQuestion = normalize(trimmed);
  const qTokens = meaningfulTokens(trimmed);
  if (qTokens.length === 0) return null;

  const ranked = index
    .map((lesson) => ({ lesson, score: scoreLesson(normalizedQuestion, qTokens, lesson) }))
    .filter((candidate) => candidate.score > 0)
    .sort((left, right) => right.score - left.score);

  const best = ranked[0];
  const runnerUp = ranked[1];
  if (!best || best.score < MATCH_THRESHOLD) return null;

  // If two different lessons explain the wording almost equally well, do not
  // guess. The classroom can ask a follow-up instead of teaching another subject.
  if (runnerUp
    && runnerUp.score >= MATCH_THRESHOLD - 1.5
    && best.score - runnerUp.score < 2) {
    return null;
  }

  return {
    subject: best.lesson.subject,
    title: best.lesson.title,
    module: best.lesson.moduleName,
    answer: composeAnswer(best.lesson),
  };
}
