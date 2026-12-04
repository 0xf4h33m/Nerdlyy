import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';
import { isSameOriginRequest } from '../../../../src/server/request-origin';
import { readBoundedJson } from '../../../../src/server/request-body';
import { mayRecommendLab, mayRecommendTopic, recommendationLabel } from '../../../../src/server/curriculum-recommendation-policy';
import { PHYSICS_TOPIC_LIST, physicsLabsForTopic } from '../../../../src/features/physics/physicsData';
import { MATHS_TOPIC_LIST, mathsLabsForTopic } from '../../../../src/features/maths/mathsData';
import { COMPUTER_TOPIC_LIST } from '../../../../src/features/computer/computerData';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Subject = 'physics' | 'maths' | 'computer';
type TopicRecord = {
  id: string;
  name: string;
  short: string;
  module: string | null;
  keywords?: string[];
  objectives?: string[];
  keyTerms?: Array<{ term: string; def: string }>;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examNote?: string;
};
type LabRecord = {
  id: string;
  name: string;
  short: string;
  summary?: string;
  status: string;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  flagship?: boolean;
};
type Candidate = { subject: Subject; topic: TopicRecord; labs: LabRecord[] };
type Recommendation = {
  id: string;
  kind: 'lab' | 'topic';
  label: string;
  title: string;
  description: string;
  href: string;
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
]);

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function normalize(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/gu, ' ').trim();
}

function stem(word: string): string {
  if (word.length > 5 && word.endsWith('ies')) return word.slice(0, -3) + 'y';
  if (word.length > 5 && word.endsWith('ing')) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith('ed')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

function tokens(value: string): Set<string> {
  return new Set(normalize(value).split(' ')
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word))
    .map(stem));
}

function includesPhrase(text: string, phrase: string): boolean {
  const normalizedPhrase = normalize(phrase);
  return normalizedPhrase.length >= 4 && (' ' + text + ' ').includes(' ' + normalizedPhrase + ' ');
}

function candidateScore(question: string, explanation: string, candidate: Candidate): number {
  const q = normalize(question);
  const a = normalize(explanation.slice(0, 7000));
  const qTokens = tokens(question);
  const aTokens = tokens(explanation.slice(0, 7000));
  const topic = candidate.topic;
  const titleTokens = [...tokens(topic.name)];
  const qTitleHits = titleTokens.filter((word) => qTokens.has(word)).length;
  const aTitleHits = titleTokens.filter((word) => aTokens.has(word)).length;
  const exactTitle = titleTokens.length > 1 && (includesPhrase(q, topic.name) || includesPhrase(a, topic.name));
  const aliases = [
    topic.id.replace(/[-_]+/gu, ' '),
    ...(topic.keywords ?? []),
    ...(topic.keyTerms ?? []).map((item) => item.term),
  ];
  const aliasMatch = aliases.some((item) => {
    const phrase = normalize(item);
    return phrase.length >= 5 && (includesPhrase(q, phrase) || includesPhrase(a, phrase));
  });
  const supportText = [topic.short, ...(topic.objectives ?? []), ...(topic.keyTerms ?? []).map((item) => item.def)].join(' ');
  const supportTokens = tokens(supportText);
  const supportHits = [...supportTokens].filter((word) => qTokens.has(word) || aTokens.has(word)).length;

  // Deleted and optional lessons stay discoverable when the learner asked for
  // that exact topic, but must not be suggested as ordinary next exam-prep work.
  const explicitlyRequested = exactTitle || aliasMatch;
  if (!mayRecommendTopic(topic.examStatus, explicitlyRequested)) return -1;
  if (!exactTitle && !aliasMatch && qTitleHits < 2 && !(qTitleHits >= 1 && aTitleHits >= 1)) return -1;
  const additionalOnly = topic.examStatus === 'excluded' || topic.examStatus === 'optional';
  return (exactTitle ? 100 : 0) + (aliasMatch ? 70 : 0) + (additionalOnly ? 25 : 0)
    + qTitleHits * 14 + aTitleHits * 5 + Math.min(supportHits, 8);
}

function buildCandidates(): Candidate[] {
  return [
    ...PHYSICS_TOPIC_LIST.map((topic) => ({
      subject: 'physics' as const,
      topic: topic as unknown as TopicRecord,
      labs: physicsLabsForTopic(topic.id) as unknown as LabRecord[],
    })),
    ...MATHS_TOPIC_LIST.map((topic) => ({
      subject: 'maths' as const,
      topic: topic as unknown as TopicRecord,
      labs: mathsLabsForTopic(topic.id) as unknown as LabRecord[],
    })),
    ...COMPUTER_TOPIC_LIST.map((topic) => ({
      subject: 'computer' as const,
      topic: {
        ...(topic as unknown as TopicRecord),
        keywords: (topic.keyTerms ?? []).map((item) => item.term),
      },
      labs: [],
    })),
  ];
}

const CANDIDATES = buildCandidates();

function makeRecommendations(candidate: Candidate): Recommendation[] {
  const { topic, subject, labs } = candidate;
  const subjectName = subject === 'maths' ? 'Mathematics' : subject === 'computer' ? 'Computer Science' : 'Physics';
  const topicHref = subject === 'computer'
    ? '/computer/lesson/' + encodeURIComponent(topic.id)
    : '/' + subject + '/lessons/' + encodeURIComponent(topic.id);
  const recommendations: Recommendation[] = [];
  const lab = [...labs]
    .filter((item) => item.status === 'complete' && mayRecommendLab(item.examStatus))
    .sort((a, b) => Number(Boolean(b.flagship)) - Number(Boolean(a.flagship)))[0];

  if (lab) {
    recommendations.push({
      id: subject + ':lab:' + lab.id,
      kind: 'lab',
      label: subjectName + ' lab',
      title: lab.name,
      description: lab.short || lab.summary || 'Explore this concept interactively.',
      href: '/' + subject + '/labs/' + encodeURIComponent(lab.id),
    });
  }

  recommendations.push({
    id: subject + ':topic:' + topic.id,
    kind: 'topic',
    label: recommendationLabel(subjectName, topic.examStatus),
    title: topic.name,
    description: topic.short || 'Read the structured curriculum lesson.',
    href: topicHref,
  });

  return recommendations;
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return json({ error: 'Cross-origin requests are not allowed.' }, 403);

    const auth = await getRequestSupabase(request, undefined, false);
    if (!auth) return json({ error: 'Sign in to get learning recommendations.' }, 401);

    const parsed = await readBoundedJson(request, 32_768);
    if (!parsed.ok) return json({ error: parsed.status === 413 ? 'The recommendation request is too large.' : 'The recommendation request is not valid JSON.' }, parsed.status);

    const body = parsed.value as Record<string, unknown>;
    const question = typeof body.question === 'string' ? body.question.slice(0, 12_000) : '';
    const explanation = typeof body.explanation === 'string' ? body.explanation.slice(0, 7_000) : '';
    if (!question.trim()) return json({ recommendations: [] });

    const ranked = CANDIDATES
      .map((candidate) => ({ candidate, score: candidateScore(question, explanation, candidate) }))
      .filter((item) => item.score >= 0)
      .sort((a, b) => b.score - a.score);

    const best = ranked[0];
    if (!best) return json({ recommendations: [] });

    return json({ recommendations: makeRecommendations(best.candidate) });
  } catch (error) {
    console.error('learning.recommendations_failed', error);
    return json({ error: 'Learning recommendations are temporarily unavailable.' }, 503);
  }
}
