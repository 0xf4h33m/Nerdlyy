import type { IntentKind, TeachingStrategyId } from '../../contracts/index.js';
import type { LearnerLevel } from './memory.js';

export interface TeachingProfile {
  readonly id: string;
  readonly strategyOverrides?: Partial<Record<IntentKind, TeachingStrategyId>>;
  readonly strategyWeights?: Partial<Record<TeachingStrategyId, number>>;
  readonly responseStyle?: string;
}

export interface StrategyDecision {
  readonly strategy: TeachingStrategyId;
  readonly reasonCode: string;
}

function compatibleStrategies(intent: IntentKind, learnerLevel: LearnerLevel): readonly TeachingStrategyId[] {
  switch (intent) {
    case 'step-by-step': return ['mathematical-derivation', 'worked-example', 'guided-discovery'];
    case 'problem-solving': return learnerLevel === 'proficient'
      ? ['mathematical-derivation', 'socratic', 'worked-example', 'guided-exercise']
      : ['guided-exercise', 'worked-example', 'conceptual-breakdown', 'mathematical-derivation'];
    case 'question': return learnerLevel === 'proficient'
      ? ['socratic', 'direct-explanation', 'worked-example']
      : ['direct-explanation', 'conceptual-breakdown', 'worked-example'];
    case 'explanation': return learnerLevel === 'beginner'
      ? ['direct-explanation', 'conceptual-breakdown', 'real-world-analogy', 'worked-example']
      : ['conceptual-breakdown', 'socratic', 'guided-discovery', 'direct-explanation', 'real-world-analogy'];
    case 'simplification': return ['direct-explanation', 'real-world-analogy', 'conceptual-breakdown'];
    case 'example': return ['worked-example', 'real-world-analogy', 'guided-exercise'];
    case 'quiz': return ['assessment', 'guided-exercise', 'socratic'];
    case 'revision': return ['revision', 'assessment', 'worked-example'];
    case 'misconception-correction': return ['misconception-correction', 'conceptual-breakdown', 'worked-example'];
    case 'visual-request': return ['visual-explanation', 'conceptual-breakdown', 'direct-explanation'];
    case 'continuation': return ['guided-discovery', 'conceptual-breakdown', 'direct-explanation'];
    case 'redirection': return ['direct-explanation', 'conceptual-breakdown', 'real-world-analogy'];
    case 'interruption': return ['direct-explanation'];
    case 'general': return ['direct-explanation', 'conceptual-breakdown'];
  }
}

function adaptiveDefault(intent: IntentKind, learnerLevel: LearnerLevel): StrategyDecision {
  switch (intent) {
    case 'step-by-step':
      return { strategy: 'mathematical-derivation', reasonCode: 'explicit-sequential-request' };
    case 'problem-solving':
      return learnerLevel === 'proficient'
        ? { strategy: 'mathematical-derivation', reasonCode: 'proficient-learner-problem-solving' }
        : { strategy: 'guided-exercise', reasonCode: 'guided-problem-solving' };
    case 'question':
      return learnerLevel === 'proficient'
        ? { strategy: 'socratic', reasonCode: 'proficient-learner-retrieval-practice' }
        : { strategy: 'direct-explanation', reasonCode: 'question-without-mastery-evidence' };
    case 'explanation':
      return learnerLevel === 'beginner'
        ? { strategy: 'direct-explanation', reasonCode: 'beginner-friendly-explanation' }
        : learnerLevel === 'proficient'
          ? { strategy: 'socratic', reasonCode: 'proficient-learner-guided-explanation' }
          : { strategy: 'conceptual-breakdown', reasonCode: 'build-conceptual-understanding' };
    case 'simplification': return { strategy: 'direct-explanation', reasonCode: 'requested-simplification' };
    case 'example': return { strategy: 'worked-example', reasonCode: 'requested-example' };
    case 'quiz': return { strategy: 'assessment', reasonCode: 'requested-retrieval-practice' };
    case 'revision': return { strategy: 'revision', reasonCode: 'requested-review' };
    case 'misconception-correction': return { strategy: 'misconception-correction', reasonCode: 'address-identified-misconception' };
    case 'visual-request': return { strategy: 'visual-explanation', reasonCode: 'requested-visual-support' };
    case 'continuation': return { strategy: 'direct-explanation', reasonCode: 'continue-current-learning-thread' };
    case 'redirection': return { strategy: 'direct-explanation', reasonCode: 'follow-new-topic' };
    case 'interruption': return { strategy: 'direct-explanation', reasonCode: 'respect-interruption' };
    case 'general': return { strategy: 'direct-explanation', reasonCode: 'clear-default-response' };
  }
}

export function chooseTeachingStrategy(input: {
  readonly intent: IntentKind;
  readonly profile: TeachingProfile;
  readonly requested?: TeachingStrategyId;
  readonly learnerLevel?: LearnerLevel;
  readonly candidateStrategies?: readonly TeachingStrategyId[];
  readonly complexity?: 'simple' | 'moderate' | 'complex';
}): StrategyDecision {
  if (input.requested) return { strategy: input.requested, reasonCode: 'explicit-requested-strategy' };
  const configured = input.profile.strategyOverrides?.[input.intent];
  if (configured) return { strategy: configured, reasonCode: 'host-profile-strategy-override' };
  const learnerLevel = input.learnerLevel ?? 'unknown';
  let decision = adaptiveDefault(input.intent, learnerLevel);
  const compatible = compatibleStrategies(input.intent, learnerLevel);
  const candidateSet = new Set(input.candidateStrategies ?? []);
  const modelCandidate = compatible.find((strategy) => candidateSet.has(strategy));
  if (modelCandidate) {
    decision = { strategy: modelCandidate, reasonCode: 'validated-analysis-strategy-candidate' };
  } else if (input.complexity === 'complex' && input.intent === 'explanation'
    && compatible.includes('conceptual-breakdown')) {
    decision = { strategy: 'conceptual-breakdown', reasonCode: 'complex-topic-conceptual-breakdown' };
  }
  const profileChoice = Object.entries(input.profile.strategyWeights ?? {})
    .filter(([strategy, weight]) => Number.isFinite(weight) && weight !== undefined
      && weight > 0.7 && compatible.includes(strategy as TeachingStrategyId))
    .toSorted((left, right) => (right[1] ?? 0) - (left[1] ?? 0))[0]?.[0] as TeachingStrategyId | undefined;
  return profileChoice
    ? { strategy: profileChoice, reasonCode: 'host-profile-strategy-weight' }
    : decision;
}

export function selectTeachingStrategy(
  intent: IntentKind,
  profile: TeachingProfile,
  requested?: TeachingStrategyId,
  learnerLevel: LearnerLevel = 'unknown',
): TeachingStrategyId {
  return chooseTeachingStrategy({
    intent,
    profile,
    ...(requested ? { requested } : {}),
    learnerLevel,
  }).strategy;
}
