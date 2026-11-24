import type { IntentKind } from '../../contracts/index.js';

export interface IntentResult {
  readonly kind: IntentKind;
  readonly candidates: readonly IntentKind[];
  readonly confidence: number;
  readonly ambiguous: boolean;
}

const patterns: readonly [IntentKind, RegExp][] = [
  ['interruption', /^(?:(?:please|could you|can you|would you|can we|let's)\s+)?(?:stop|pause|wait|hold on|that's enough|that is enough|let me stop|i(?:'m| am) done|enough for now)\b/i],
  ['redirection', /\b(new topic|change topic|instead|never mind|forget that|switch to)\b/i],
  ['quiz', /\b(quiz me|test me|practice questions|give me a quiz|assess me)\b/i],
  ['step-by-step', /\b(step by step|step-by-step|show the steps|walk me through|derive|prove)\b/i],
  ['simplification', /\b(simplify|simply|in simple terms|more simply|simpler|explain like|eli5|for a beginner)\b/i],
  ['misconception-correction', /\b(i thought|isn't it|is it true|misconception|i believe|but i thought|wrong)\b/i],
  ['problem-solving', /\b(solve|calculate|work out|find the value|what is the answer|evaluate)\b/i],
  ['example', /\b(example|analogy|for instance|show a case)\b/i],
  ['revision', /\b(revise|revision|recap|summari[sz]e|summary|review what)\b/i],
  ['visual-request', /\b(draw|diagram|visuali[sz]e|graph|plot|chart|simulation|show me (?:a|an|the))\b/i],
  ['continuation', /\b(continue|go on|tell me more|next step|keep going|what next)\b/i],
  ['explanation', /\b(explain|teach|what does|how does|why does|describe)\b/i],
  ['question', /^(what|why|how|when|where|who|which|can|could|would|is|are|does|do)\b/i],
];

export function understandIntent(request: { readonly message: string }): IntentResult {
  const text = request.message.trim().replace(/\s+/g, ' ');
  let candidates = patterns
    .filter(([, pattern]) => pattern.test(text))
    .map(([intent]) => intent)
    .filter((intent, index, all) => all.indexOf(intent) === index);
  if (candidates.some((intent) => intent !== 'explanation' && intent !== 'question')
    && !/\b(and then|then also|in addition|both .* and|while .* also)\b/i.test(text)) {
    candidates = candidates.filter((intent) => intent !== 'explanation' && intent !== 'question');
  }
  const kind = candidates[0] ?? (text.endsWith('?') ? 'question' : 'general');
  const generic = /^(help|what|why|how|explain|teach me|tell me)\??$/i.test(text)
    || (/\b(help me|solve this|work this out)\b/i.test(text) && !/\d/.test(text));
  const compound = candidates.length > 1;
  const ambiguous = text.length < 5 || generic || (compound && !['redirection', 'interruption'].includes(kind));
  const confidence = ambiguous ? 0.48 : candidates.length === 1 ? 0.88 : candidates.length > 1 ? 0.62 : 0.64;
  return { kind, candidates: candidates.length ? candidates : [kind], confidence, ambiguous };
}
