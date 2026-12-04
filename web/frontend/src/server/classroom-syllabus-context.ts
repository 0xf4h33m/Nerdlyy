import 'server-only';

import physics from '../features/physics/data/curriculum.json';
import maths from '../features/maths/data/curriculum.json';
import computer from '../features/computer/data/curriculum.json';

type TopicRecord = {
  id: string;
  num?: string;
  name: string;
  module: string;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examNote?: string;
  sourceSection?: string;
};

type ModuleRecord = {
  id: string;
  num?: number;
  name: string;
  examStatus?: string;
  examNote?: string;
  importance?: string | null;
  importanceNote?: string;
};

type CurriculumRecord = {
  syllabus?: {
    authority?: string;
    grade?: number;
    academicSession?: string;
    examination?: string;
    officialSource?: { title?: string; url?: string; published?: string };
  };
  modules: ModuleRecord[];
  topics: Record<string, TopicRecord>;
};

const CURRICULA: Array<{ key: 'physics' | 'maths' | 'computer'; label: string; data: CurriculumRecord }> = [
  { key: 'physics', label: 'Physics', data: physics as CurriculumRecord },
  { key: 'maths', label: 'Mathematics', data: maths as CurriculumRecord },
  { key: 'computer', label: 'Computer Science and Entrepreneurship', data: computer as CurriculumRecord },
];

const SUBJECT_SIGNALS: Record<'physics' | 'maths' | 'computer', readonly string[]> = {
  physics: [
    'physics', 'newton', 'force', 'momentum', 'projectile', 'velocity', 'acceleration',
    'kinetic energy', 'work energy', 'thermodynamics', 'heat engine', 'wave', 'oscillation',
    'electric field', 'electric current', 'coulomb', 'magnetic', 'electromagnetism',
    'gravity', 'gravitational', 'pressure', 'buoyancy', 'optics', 'diffraction',
    'relativity', 'nuclear physics', 'radioactive', 'half life', 'circuit', 'friction',
  ],
  maths: [
    'maths', 'mathematics', 'complex number', 'quadratic', 'matrix', 'matrices',
    'determinant', 'partial fraction', 'polynomial', 'trigonometry', 'sine', 'cosine',
    'tangent', 'limit', 'continuity', 'derivative', 'differentiation', 'vector in space',
    'dot product', 'cross product', 'permutation', 'combination', 'probability',
    'sequence', 'series', 'binomial theorem', 'induction',
  ],
  computer: [
    'computer science', 'programming', 'python', 'algorithm', 'data structure',
    'software development', 'database', 'networking', 'cybersecurity', 'binary search',
    'sorting algorithm', 'data analytics', 'blockchain', 'cloud computing',
    'digital literacy', 'entrepreneurship', 'variable', 'loop', 'recursion',
    'function in python', 'list in python', 'stack', 'queue',
  ],
};

function normalize(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[^a-z0-9\s]/gu, ' ').replace(/\s+/gu, ' ').trim();
}

function detectSubject(message: string): 'physics' | 'maths' | 'computer' | null {
  const text = normalize(message);
  const scores = (Object.entries(SUBJECT_SIGNALS) as Array<[keyof typeof SUBJECT_SIGNALS, readonly string[]]>)
    .map(([subject, signals]) => ({
      subject,
      score: signals.reduce((total, signal) => total + (text.includes(normalize(signal)) ? (signal.includes(' ') ? 2 : 1) : 0), 0),
    }))
    .sort((left, right) => right.score - left.score);

  if (!scores[0] || scores[0].score < 1) return null;
  if (scores[1] && scores[0].score === scores[1].score) return null;
  return scores[0].subject;
}

/**
 * Builds trusted, classroom-only guidance from the same curriculum JSON that
 * drives the student-facing catalogues. No client-provided syllabus metadata
 * is accepted, and no guidance is injected when the subject is ambiguous.
 */
export function getClassroomSyllabusSystemPrompt(message: string): string {
  const detectedSubject = detectSubject(message);
  const preamble = [
    '## Nerdlyy current examination curriculum context',
    'The current board-specific exam reference in this product is Punjab PECTAA Grade 11, Academic Session 2026–27, BISE Annual Examination 2027.',
    'Use this scope only when the learner is asking about this board/grade/examination or when it is directly relevant to the lesson. Do not assume it applies to another board, grade or academic year.',
    'Status meanings: Included = current exam scope; Reduced = only the named sections/examples/questions are removed, while the rest remains; Excluded = the named topic/section is not compulsory for this exam; Optional = retained enrichment, not a compulsory numbered exam topic; Prerequisite = foundational review.',
    'A deleted topic may still be taught when the learner asks to understand it. Do not call a whole chapter deleted when only a section or exercise questions are removed. Do not invent marks, weightage or predictions. Published chapter pairing counts are a paper structure, not a guarantee about individual questions.',
    'For normal conceptual teaching, answer the scientific/mathematical/programming question directly. Do not unnecessarily redirect the learner because a topic is excluded from one examination.',
  ].join('\n');

  if (!detectedSubject) {
    return preamble + '\nThe current subject is not unambiguous from the request. Do not guess a subject-specific syllabus status; ask at most one precise question only if exam classification is necessary to answer.';
  }

  const curriculum = CURRICULA.find((item) => item.key === detectedSubject);
  if (!curriculum) return preamble;
  const modules = new Map(curriculum.data.modules.map((module) => [module.id, module]));
  const relevant = Object.values(curriculum.data.topics)
    .filter((topic) => ['reduced', 'excluded', 'optional', 'prerequisite'].includes(topic.examStatus ?? ''))
    .sort((left, right) => String(left.num ?? '').localeCompare(String(right.num ?? ''), undefined, { numeric: true }));
  const lines = relevant.map((topic) => {
    const module = modules.get(topic.module);
    return '- ' + (module?.num ?? '') + ' ' + (module?.name ?? '') + ' · ' + (topic.num ?? '') + ' ' + topic.name + ' [' + topic.examStatus + ']: ' + (topic.examNote ?? 'See the official PECTAA notification.');
  });
  const moduleNotes = curriculum.data.modules
    .filter((module) => module.examNote || module.importanceNote)
    .map((module) => '- Chapter ' + (module.num ?? '') + ' ' + module.name + ' [' + (module.examStatus ?? 'unclassified') + ']' + (module.importance ? ' · ' + module.importance : '') + ': ' + (module.examNote ?? module.importanceNote ?? ''));

  return [
    preamble,
    'Detected teaching subject: ' + curriculum.label + '.',
    'Use the following topic-level classifications when answering examination-syllabus questions:',
    ...lines,
    'Chapter-level paper structure and notes:',
    ...moduleNotes,
    'These are curriculum metadata, not an answer key. Use the official notification for detailed deleted exercise-question numbers; if the requested sub-section is not explicitly listed above, do not invent a status.',
  ].join('\n');
}
