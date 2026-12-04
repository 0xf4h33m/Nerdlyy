import curriculum from './data/curriculum.json';

export interface ComputerModule {
  id: string;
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

export interface ComputerCodeExample {
  title: string;
  code: string;
  output?: string;
  explain?: string;
  stdin?: string;
}

export interface ComputerCheck {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface ComputerTopic {
  id: string;
  module: string;
  num: string;
  name: string;
  short: string;
  prereqs?: string[];
  objectives?: string[];
  notes?: string[];
  codeExamples?: ComputerCodeExample[];
  keyTerms?: Array<{ term: string; def: string }>;
  misconceptions?: Array<{ wrong: string; right: string }>;
  check?: ComputerCheck[];
  supplemental?: boolean;
  examStatus?: 'included' | 'reduced' | 'excluded' | 'optional' | 'prerequisite';
  examNote?: string;
  examYear?: number;
  examSession?: string;
  sourceSection?: string;
  importance?: 'important' | 'high-priority';
  prerequisite?: boolean;
}

const raw = curriculum as unknown as {
  modules: ComputerModule[];
  topics: Record<string, ComputerTopic>;
};

export const COMPUTER_MODULES = raw.modules;
export const COMPUTER_TOPICS = raw.topics;
export const COMPUTER_TOPIC_LIST = Object.values(COMPUTER_TOPICS).sort((a, b) =>
  String(a.num).localeCompare(String(b.num), undefined, { numeric: true }),
);

export function computerTopicsForModule(moduleId: string): ComputerTopic[] {
  return COMPUTER_TOPIC_LIST.filter((topic) => topic.module === moduleId);
}

export function computerTopicById(topicId: string): ComputerTopic | null {
  return COMPUTER_TOPICS[topicId] ?? null;
}
