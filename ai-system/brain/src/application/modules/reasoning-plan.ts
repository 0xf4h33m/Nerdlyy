import type { IntentResult } from './intent.js';

export type ReasoningDepth = 'fast' | 'balanced' | 'deep';

export interface ReasoningPlan {
  readonly depth: ReasoningDepth;
  readonly analyzeIntent: boolean;
  readonly analysisTokenLimit: number;
  readonly responseTokenLimit: number;
  readonly reasonCodes: readonly string[];
}

const deepSignals = /\b(compare|contrast|derive|prove|evaluate|design|debug|critique|multiple|trade[- ]offs?|step by step|in detail|why does this fail)\b/i;
const highComplexitySignals = /\b(compare|contrast|derive|prove|evaluate|design|debug|critique)\b/i;
const compoundSignals = /\b(and then|then also|in addition|both .* and|first .* then|while .* also)\b/i;

export function planReasoning(input: {
  readonly message: string;
  readonly intent: IntentResult;
  readonly historyCount: number;
  readonly maxOutputTokens: number;
}): ReasoningPlan {
  if (input.intent.kind === 'interruption') {
    return {
      depth: 'fast',
      analyzeIntent: false,
      analysisTokenLimit: Math.min(320, input.maxOutputTokens),
      responseTokenLimit: Math.min(512, input.maxOutputTokens),
      reasonCodes: ['explicit-interruption-fast-path'],
    };
  }
  const trimmedMessage = input.message.trim();
  // CJK text has no whitespace: count each CJK character as roughly one word
  // so depth classification stays meaningful for CJK learners.
  const spaceWords = trimmedMessage.split(/\s+/).filter(Boolean).length;
  const cjkChars = (trimmedMessage.match(/[\u3040-\u30FF\u3400-\u9FFF\uF900-\uFAFF\uAC00-\uD7AF]/gu) ?? []).length;
  const words = spaceWords + cjkChars;
  const hardSignals = Number(deepSignals.test(input.message)) + Number(compoundSignals.test(input.message))
    + Number(input.intent.candidates.length > 1);
  const depth: ReasoningDepth = highComplexitySignals.test(input.message) || words >= 60 || hardSignals >= 2 || (hardSignals > 0 && words >= 24)
    ? 'deep'
    : words >= 22 || input.intent.kind === 'problem-solving' || input.intent.kind === 'step-by-step'
      ? 'balanced'
      : 'fast';
  const missingHistory = input.intent.kind === 'continuation' && input.historyCount === 0;
  // Every teaching request is classified before response generation. This is a bounded
  // structured-analysis call, not hidden reasoning: it selects answer scope and board layout.
  const analyzeIntent = true;
  const reasonCodes = [
    depth === 'fast' ? 'pre-generation-board-scope-classification' : depth === 'balanced' ? 'bounded-contextual-response' : 'multi-factor-reasoning',
    ...(input.intent.ambiguous ? ['intent-ambiguity-check'] : []),
    ...(input.intent.candidates.length > 1 ? ['multiple-intent-signals'] : []),
    ...(missingHistory ? ['continuation-without-session-context'] : []),
  ];
  return {
    depth,
    analyzeIntent,
    analysisTokenLimit: Math.min(800, input.maxOutputTokens),
    responseTokenLimit: depth === 'fast'
      ? Math.min(512, input.maxOutputTokens)
      : depth === 'balanced' ? Math.min(900, input.maxOutputTokens) : input.maxOutputTokens,
    reasonCodes,
  };
}
