import { COMPUTER_TOPIC_LIST } from '../computer/computerData';
import { MATHS_TOPIC_LIST, mathsLabsForTopic } from '../maths/mathsData';
import { PHYSICS_TOPIC_LIST, physicsLabsForTopic } from '../physics/physicsData';
import { PYTHON_TOPICS } from '../python/curriculumData';

export type PathResource = {
  kind: 'lesson' | 'lab' | 'practice' | 'track';
  label: string;
  title: string;
  href: string;
};

type TopicCandidate = {
  name: string;
  aliases: string[];
  href: string;
  practiceHref: string;
  practiceTitle: string;
  labs: { id: string; name: string; short?: string; status: string; flagship?: boolean }[];
};

type MilestoneDescriptor = {
  title: string;
  task?: string;
  deliverable?: string;
  objectives?: string[];
  topics?: string[];
  exercises?: string[];
  chapters?: { title: string; topics?: string[] }[];
};

const candidates: TopicCandidate[] = [
  ...PYTHON_TOPICS.map((topic) => ({
    name: topic.name,
    aliases: [
      topic.id.replaceAll('-', ' '),
      ...(topic.keyTerms ?? []).map((item) => item.term),
    ],
    href: '/python-track',
    practiceHref: '/ide',
    practiceTitle: 'Python IDE',
    labs: [],
  })),
  ...COMPUTER_TOPIC_LIST.map((topic) => ({
    name: topic.name,
    aliases: [
      topic.id.replaceAll('-', ' '),
      ...(topic.keyTerms ?? []).map((item) => item.term),
    ],
    href: '/computer/lesson/' + encodeURIComponent(topic.id),
    practiceHref: '/computer/practice',
    practiceTitle: 'Computer Science practice',
    labs: [],
  })),
  ...PHYSICS_TOPIC_LIST.map((topic) => ({
    name: topic.name,
    aliases: [...(topic.keywords ?? []), topic.id.replaceAll('-', ' ')],
    href: '/physics/lessons/' + encodeURIComponent(topic.id),
    practiceHref: '/physics/practice',
    practiceTitle: 'Physics practice',
    labs: physicsLabsForTopic(topic.id),
  })),
  ...MATHS_TOPIC_LIST.map((topic) => ({
    name: topic.name,
    aliases: [...(topic.keywords ?? []), topic.id.replaceAll('-', ' ')],
    href: '/maths/lessons/' + encodeURIComponent(topic.id),
    practiceHref: '/maths/practice',
    practiceTitle: 'Maths practice',
    labs: mathsLabsForTopic(topic.id),
  })),
];

function normalize(value: string): string {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase().replace(/[^a-z0-9]+/gu, ' ').trim();
}

function containsPhrase(haystack: string, phrase: string): boolean {
  const needle = normalize(phrase);
  return needle.length >= 3 && (' ' + haystack + ' ').includes(' ' + needle + ' ');
}

function scoreCandidate(query: string, candidate: TopicCandidate): number {
  const name = normalize(candidate.name);
  if (containsPhrase(query, name)) return 100;
  if (candidate.aliases.some((alias) => containsPhrase(query, alias))) return 92;

  const words = name.split(' ').filter((word) => word.length > 2);
  if (words.length < 2) return -1;
  const hits = words.filter((word) => containsPhrase(query, word)).length;
  const coverage = hits / words.length;
  if (hits < 2 || coverage < 0.66) return -1;
  return 60 + Math.round(coverage * 30);
}

export function resourcesForPathMilestone(milestone: MilestoneDescriptor): PathResource[] {
  const query = normalize([
    milestone.title,
    milestone.task ?? '',
    milestone.deliverable ?? '',
    ...(milestone.objectives ?? []),
    ...(milestone.topics ?? []),
    ...(milestone.exercises ?? []),
    ...(milestone.chapters ?? []).flatMap((chapter) => [chapter.title, ...(chapter.topics ?? [])]),
  ].join(' '));
  if (!query) return [];

  const ranked = candidates
    .map((candidate) => ({ candidate, score: scoreCandidate(query, candidate) }))
    .filter((item) => item.score >= 65)
    .sort((a, b) => b.score - a.score);
  const best = ranked[0];
  if (!best) return [];

  const { candidate } = best;
  const resources: PathResource[] = [{
    kind: 'lesson',
    label: candidate.href === '/python-track' ? 'Open Python Track' : 'Open lesson',
    title: candidate.name,
    href: candidate.href,
  }];
  const lab = [...candidate.labs]
    .filter((item) => item.status === 'complete')
    .sort((a, b) => Number(Boolean(b.flagship)) - Number(Boolean(a.flagship)))[0];
  if (lab) {
    const subject = candidate.practiceHref.split('/')[1];
    resources.push({
      kind: 'lab',
      label: 'Try related lab',
      title: lab.name,
      href: '/' + subject + '/labs/' + encodeURIComponent(lab.id),
    });
  }
  resources.push({
    kind: 'practice',
    label: 'Practice next',
    title: candidate.practiceTitle,
    href: candidate.practiceHref,
  });
  return resources;
}
