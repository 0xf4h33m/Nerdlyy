import type { BehaviourIntent, IntentKind } from '../../contracts/index.js';

export function planBehaviour(intent: IntentKind): readonly BehaviourIntent[] {
  switch (intent) {
    case 'interruption':
      return [{ kind: 'listen', intensity: 0.2 }];
    case 'question':
      return [{ kind: 'ask', intensity: 0.35 }];
    case 'misconception-correction':
      return [{ kind: 'emphasize', intensity: 0.45 }];
    case 'quiz':
      return [{ kind: 'think', intensity: 0.3 }];
    default:
      return [{ kind: 'explain', intensity: 0.25 }];
  }
}
