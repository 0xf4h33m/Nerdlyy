export { createBrain, type CreateBrainOptions } from './create-brain.js';
export {
  BRAIN_VERSION,
  type BrainApplication as Brain,
  type CreateSessionInput,
  type ProcessTurnInput,
  type TeachingTurnCommand,
} from './application/create-brain-application.js';
export type { BrainConfiguration } from './application/configuration.js';
export type { TeachingProfile } from './application/modules/strategy.js';
export * from './contracts/index.js';
export * from './domain/index.js';
export * from './ports/index.js';
export * from './adapters/model/index.js';
export { MemoryRepositories, createMemoryRepositories, type MemoryRepositoryPorts } from './adapters/storage/memory/index.js';
export { StaticCapabilityRegistry } from './adapters/capabilities.js';

export { resolveUserPreferences, sanitizeTemporaryPreferences, type UserPreferenceProfile } from './application/modules/personalization.js';
