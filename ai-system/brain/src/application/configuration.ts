import type { ModelGatewayOptions } from './model-gateway.js';
import type { TeachingProfile } from './modules/strategy.js';

export interface BrainConfiguration {
  readonly modelGateway: ModelGatewayOptions;
  readonly maxMessageChars?: number;
  readonly contextMessageLimit?: number;
  readonly learnerMemoryLimit?: number;
  /** Maximum time a session close may wait behind an in-flight turn. */
  readonly sessionQueueTimeoutMs?: number;
}

export type { TeachingProfile };
