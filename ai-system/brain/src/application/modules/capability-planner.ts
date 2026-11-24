import type { CapabilityRequest, IntentKind } from '../../contracts/index.js';
import type { CapabilityRegistry } from '../../ports/index.js';
import { planVisualRequest } from './visual-planner.js';

export function planCapabilities(
  intent: IntentKind,
  message: string,
  registry: CapabilityRegistry,
): readonly CapabilityRequest[] {
  if (intent !== 'visual-request') return [];
  return planVisualRequest(message, registry);
}
