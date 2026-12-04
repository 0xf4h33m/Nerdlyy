import curriculum from './data/curriculum.json';
import lessonContent from './data/lesson-content.json';
import labEngineMap from './data/lab-engine-map.json';
import modelApi from './data/model-api.json';

export interface PhysicsModule {
  id: string;
  code: string;
  num: number;
  name: string;
  blurb: string;
  icon?: string;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examYear?: number;
  examSession?: string;
  examNote?: string;
  importance?: 'important' | 'high-priority' | null;
  importanceNote?: string;
  examProfile?: { mcqs: number; shortAnswerQuestions: number; source?: string };
}

export interface PhysicsEquation {
  what: string;
  eq: string;
}

export interface PhysicsTopic {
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
  equations?: PhysicsEquation[];
  experiments?: string[];
  keywords?: string[];
}

export interface PhysicsLab {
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
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examNote?: string;
  examYear?: number;
  examSession?: string;
  sourceSection?: string;
}

export interface PhysicsLessonSection {
  heading: string;
  body: string[];
}

export interface PhysicsLessonContent {
  intro?: string[];
  sections?: PhysicsLessonSection[];
  workedExample?: { problem: string; solution: string[] };
  keyPoints?: string[];
  misconceptions?: Array<{ wrong: string; right: string }>;
  checks?: Array<{ q: string; options: string[]; answer: number; why?: string; explain?: string }>;
  faq?: Array<{ q: string; a: string }>;
}

export interface PhysicsModelFunction {
  params: string[];
  arity: number;
}

export interface PhysicsModelApi {
  functions: Record<string, PhysicsModelFunction>;
}

const rawCurriculum = curriculum as unknown as {
  modules: PhysicsModule[];
  topics: Record<string, PhysicsTopic>;
  labs: Record<string, PhysicsLab>;
};

export const PHYSICS_MODULES = rawCurriculum.modules;
export const PHYSICS_TOPICS = rawCurriculum.topics;
export const PHYSICS_LABS = rawCurriculum.labs;
export const PHYSICS_LESSONS = lessonContent as unknown as Record<string, PhysicsLessonContent>;
export const PHYSICS_LAB_MODELS = labEngineMap as Record<string, PhysicsLab>;
export const PHYSICS_MODEL_API = modelApi as Record<string, PhysicsModelApi>;

export const PHYSICS_TOPIC_LIST = Object.values(PHYSICS_TOPICS).sort((a, b) =>
  String(a.num ?? '').localeCompare(String(b.num ?? ''), undefined, { numeric: true }),
);

export const PHYSICS_LAB_LIST = Object.values(PHYSICS_LABS).sort((a, b) =>
  a.name.localeCompare(b.name),
);

export function physicsTopicsForModule(moduleId: string): PhysicsTopic[] {
  return PHYSICS_TOPIC_LIST.filter((topic) => topic.module === moduleId);
}

export function physicsLabsForTopic(topicId: string): PhysicsLab[] {
  const topic = PHYSICS_TOPICS[topicId];
  return (topic?.experiments ?? [])
    .map((id) => PHYSICS_LABS[id])
    .filter((lab): lab is PhysicsLab => Boolean(lab));
}

export function physicsTopicForLab(labId: string): PhysicsTopic | null {
  return PHYSICS_TOPIC_LIST.find((topic) => (topic.experiments ?? []).includes(labId)) ?? null;
}
