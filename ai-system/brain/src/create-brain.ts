import { createBrainApplication, type BrainApplication, type BrainApplicationOptions } from './application/create-brain-application.js';
import type { BrainConfiguration } from './application/configuration.js';
import { StaticCapabilityRegistry } from './adapters/capabilities.js';
import type {
  RepositoryPorts,
  ModelProvider,
  ModelProviderRouter,
  Logger,
  Clock,
  EventPublisher,
  CapabilityRegistry,
  EducationalContextProvider,
} from './ports/index.js';
import type { TeachingProfile } from './application/modules/strategy.js';

export interface CreateBrainOptions {
  readonly modelProvider: ModelProvider | ModelProviderRouter;
  readonly repositories: RepositoryPorts;
  readonly configuration: BrainConfiguration;
  readonly capabilities?: CapabilityRegistry;
  readonly teachingProfile?: TeachingProfile;
  readonly logger?: Logger;
  readonly clock?: Clock;
  readonly events?: EventPublisher;
  readonly educationalContext?: EducationalContextProvider;
}

const defaultLogger: Logger = {
  debug() {}, info() {}, warn() {}, error() {},
};
const defaultClock: Clock = { now: () => new Date() };
const defaultEvents: EventPublisher = { async publish() {} };

export function createBrain(options: CreateBrainOptions): BrainApplication {
  const applicationOptions: BrainApplicationOptions = {
    ...options.configuration,
    ...(options.teachingProfile ? { profile: options.teachingProfile } : {}),
  };
  return createBrainApplication({
    ...options.repositories,
    modelProvider: options.modelProvider,
    clock: options.clock ?? defaultClock,
    logger: options.logger ?? defaultLogger,
    capabilities: options.capabilities ?? new StaticCapabilityRegistry([]),
    events: options.events ?? defaultEvents,
    ...(options.educationalContext ? { educationalContext: options.educationalContext } : {}),
  }, applicationOptions);
}
