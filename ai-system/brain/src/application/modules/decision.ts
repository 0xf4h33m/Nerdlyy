import type { DecisionTrace, IntentAnalysis, IntentKind } from '../../contracts/index.js';
import type { ContextCompleteness } from './context.js';
import type { IntentResult } from './intent.js';
import type { ReasoningPlan } from './reasoning-plan.js';
import type { TeachingStrategyId } from '../../contracts/index.js';
import type { LearnerLevel } from './memory.js';

export interface DecisionInput {
  readonly intent: IntentResult;
  readonly analysis?: IntentAnalysis;
  readonly contextCompleteness: ContextCompleteness;
  readonly plan: ReasoningPlan;
  readonly sessionActive: boolean;
  readonly budgetAvailable: boolean;
  readonly latencyAvailable: boolean;
  readonly providerAvailable: boolean;
  readonly providerFallbackUsed?: boolean;
  readonly allowedCapabilities: readonly string[];
  readonly strategy?: TeachingStrategyId;
  readonly learnerLevel?: LearnerLevel;
}

export interface DecisionResult {
  readonly selectedAction: DecisionTrace['selectedAction'];
  readonly confidence: number;
  readonly reasonCodes: readonly string[];
  readonly factors: DecisionTrace['factors'];
}

function resolvedIntent(intent: IntentResult, analysis?: IntentAnalysis): IntentKind {
  if (intent.kind === 'interruption') return 'interruption';
  if (!analysis || analysis.confidence < 0.55) return intent.kind;
  if (intent.candidates.length > 1 || intent.ambiguous) return analysis.intent;
  if (analysis.confidence >= 0.78 && analysis.intent !== 'general') return analysis.intent;
  return intent.kind;
}

export function makeDecision(input: DecisionInput): DecisionResult {
  const analysis = input.analysis;
  const intent = resolvedIntent(input.intent, analysis);
  const factors: DecisionTrace['factors'][number][] = [];
  const reasonCodes: string[] = [...input.plan.reasonCodes];
  let selectedAction: DecisionTrace['selectedAction'] = 'answer';
  let confidence = analysis?.confidence ?? input.intent.confidence;

  factors.push({
    factor: 'intent-confidence',
    outcome: confidence >= 0.75 ? 'supports' : 'limits',
  });
  factors.push({
    factor: 'learning-objective',
    outcome: analysis?.objective.trim() ? 'supports' : 'limits',
  });
  if (input.strategy) factors.push({ factor: 'teaching-strategy', outcome: 'supports' });
  factors.push({
    factor: 'learner-state',
    outcome: input.learnerLevel && input.learnerLevel !== 'unknown' ? 'supports' : 'limits',
  });
  if (intent === 'visual-request') {
    factors.push({
      factor: 'requested-capability',
      outcome: input.allowedCapabilities.some((name) => ['show_graph', 'show_diagram', 'show_simulation', 'run_simulation', 'show_3d_demonstration', 'update_board'].includes(name))
        ? 'supports' : 'limits',
    });
  }

  if (!input.sessionActive) {
    selectedAction = 'safe-fallback';
    confidence = 1;
    reasonCodes.push('session-not-active');
    factors.push({ factor: 'session-state', outcome: 'vetoes' });
  } else if (intent === 'interruption') {
    selectedAction = 'finish';
    confidence = Math.max(input.intent.confidence, analysis?.confidence ?? 0);
    reasonCodes.push('learner-requested-pause');
    factors.push({ factor: 'explicit-interruption', outcome: 'vetoes' });
  } else if (analysis
    ? (analysis.needsClarification && analysis.ambiguous && analysis.confidence >= 0.68)
      || (input.intent.ambiguous && analysis.confidence < 0.62)
    : input.intent.ambiguous) {
    // Ambiguity alone is not a reason to interrupt teaching. The analyzer must
    // explicitly confirm that an answer-critical detail is missing as well.
    selectedAction = 'clarify';
    reasonCodes.push(analysis ? 'analysis-found-answer-changing-missing-detail' : 'intent-remains-ambiguous');
    factors.push({ factor: analysis ? 'missing-answer-critical-detail' : 'intent-confidence', outcome: 'vetoes' });
  } else if (intent === 'continuation' && input.contextCompleteness === 'sparse') {
    selectedAction = 'clarify';
    reasonCodes.push('continuation-context-is-missing');
    factors.push({ factor: 'session-context', outcome: 'vetoes' });
  } else if (!input.budgetAvailable) {
    selectedAction = 'safe-fallback';
    confidence = 1;
    reasonCodes.push('turn-budget-exhausted');
    factors.push({ factor: 'turn-budget', outcome: 'vetoes' });
  } else if (!input.latencyAvailable) {
    selectedAction = 'safe-fallback';
    confidence = 1;
    reasonCodes.push('latency-budget-nearly-exhausted');
    factors.push({ factor: 'latency-budget', outcome: 'vetoes' });
  } else if (!input.providerAvailable) {
    selectedAction = 'safe-fallback';
    confidence = 1;
    reasonCodes.push('no-model-route-available');
    factors.push({ factor: 'model-availability', outcome: 'vetoes' });
  } else {
    reasonCodes.push('policy-allows-grounded-response');
    factors.push({ factor: 'context-completeness', outcome: input.contextCompleteness === 'sparse' ? 'limits' : 'supports' });
    factors.push({ factor: 'capability-boundary', outcome: 'supports' });
  }

  if (input.providerAvailable) factors.push({ factor: 'model-availability', outcome: 'supports' });
  else if (selectedAction !== 'safe-fallback') factors.push({ factor: 'model-availability', outcome: 'limits' });
  if (input.budgetAvailable) factors.push({ factor: 'token-cost-budget', outcome: 'supports' });
  if (input.latencyAvailable) factors.push({ factor: 'latency-budget', outcome: 'supports' });
  if (input.providerFallbackUsed) {
    reasonCodes.push('fallback-provider-completed-request');
    factors.push({ factor: 'provider-fallback', outcome: 'limits' });
  }
  if (input.allowedCapabilities.length === 0) factors.push({ factor: 'host-capabilities', outcome: 'neutral' });

  return { selectedAction, confidence: Math.max(0, Math.min(1, confidence)), reasonCodes, factors };
}

export function resolvedIntentKind(intent: IntentResult, analysis?: IntentAnalysis): IntentKind {
  return resolvedIntent(intent, analysis);
}
