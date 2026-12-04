import curriculum from './data/curriculum.json';
import lessonContent from './data/lesson-content.json';
import labEngineMap from './data/lab-engine-map.json';
import modelApi from './data/model-api.json';

export interface MathsModule {
  id: string;
  code: string;
  num: number;
  name: string;
  blurb: string;
  icon?: string;
  category?: 'official' | 'additional';
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examYear?: number;
  examSession?: string;
  examNote?: string;
  sourceSection?: string;
  importance?: 'important' | 'high-priority' | null;
  importanceNote?: string;
  examProfile?: { mcqs: number; shortAnswerQuestions: number; source?: string };
}

export interface MathsFormula {
  what: string;
  eq: string;
}

export interface MathsTopic {
  id: string;
  module: string | null;
  num?: string;
  core?: boolean;
  status?: string;
  supplemental?: boolean;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examNote?: string;
  examYear?: number;
  examSession?: string;
  sourceSection?: string;
  importance?: 'important' | 'high-priority';
  prerequisite?: boolean;
  name: string;
  short: string;
  url?: string;
  prerequisites?: string[];
  objectives?: string[];
  equations?: MathsFormula[];
  experiments?: string[];
  keywords?: string[];
}

export interface MathsLab {
  id: string;
  name: string;
  status: string;
  flagship?: boolean;
  module: string | null;
  url?: string;
  short: string;
  summary: string;
  sims: string;
  supplemental?: boolean;
  modelFile?: string | null;
  modelKey?: string | null;
}

export interface MathsLessonSection {
  heading: string;
  body: string[];
}

export interface MathsLessonContent {
  intro?: string[];
  sections?: MathsLessonSection[];
  workedExample?: { problem: string; solution: string[] };
  keyPoints?: string[];
  misconceptions?: Array<{ wrong: string; right: string }>;
  checks?: Array<{ q: string; options: string[]; answer: number; why?: string; explain?: string }>;
  faq?: Array<{ q: string; a: string }>;
}

export interface MathsModelFunction {
  params: string[];
  arity: number;
}

export interface MathsModelApi {
  functions: Record<string, MathsModelFunction>;
}

const rawCurriculum = curriculum as unknown as {
  modules: MathsModule[];
  topics: Record<string, MathsTopic>;
  labs: Record<string, MathsLab>;
};

export const MATHS_MODULES = rawCurriculum.modules;
export const MATHS_TOPICS = rawCurriculum.topics;
export const MATHS_LABS = rawCurriculum.labs;
export const MATHS_LESSONS = lessonContent as unknown as Record<string, MathsLessonContent>;
export const MATHS_LAB_MODELS = labEngineMap as Record<string, MathsLab>;
export const MATHS_MODEL_API = modelApi as Record<string, MathsModelApi>;

export const MATHS_TOPIC_LIST = Object.values(MATHS_TOPICS).sort((a, b) =>
  String(a.num ?? '').localeCompare(String(b.num ?? ''), undefined, { numeric: true }),
);

export const MATHS_LAB_LIST = Object.values(MATHS_LABS).sort((a, b) =>
  a.name.localeCompare(b.name),
);

export function mathsTopicsForModule(moduleId: string): MathsTopic[] {
  return MATHS_TOPIC_LIST.filter((topic) => topic.module === moduleId);
}

export function mathsLabsForTopic(topicId: string): MathsLab[] {
  const topic = MATHS_TOPICS[topicId];
  return (topic?.experiments ?? [])
    .map((id) => MATHS_LABS[id])
    .filter((lab): lab is MathsLab => Boolean(lab));
}

export function mathsTopicForLab(labId: string): MathsTopic | null {
  return MATHS_TOPIC_LIST.find((topic) => (topic.experiments ?? []).includes(labId)) ?? null;
}
