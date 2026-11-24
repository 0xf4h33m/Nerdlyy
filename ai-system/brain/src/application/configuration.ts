import type { ModelGatewayOptions } from './model-gateway.js';
import type { TeachingProfile } from './modules/strategy.js';

export interface BrainConfiguration {
  readonly modelGateway: ModelGatewayOptions;
  readonly maxMessageChars?: number;
  readonly contextMessageLimit?: number;
  readonly learnerMemoryLimit?: number;
}

export type { TeachingProfile };
