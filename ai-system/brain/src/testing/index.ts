import { createBrain } from '../create-brain.js';
import type { BrainConfiguration } from '../application/configuration.js';
import { MockModelProvider } from '../adapters/model/mock.js';
import { StaticCapabilityRegistry } from '../adapters/capabilities.js';
import {
  createMemoryRepositories,
  NullEventPublisher,
  NullLogger,
  SystemClock,
} from '../adapters/storage/memory/index.js';
import type { Principal } from '../domain/identity.js';
import type {
  CapabilityRegistry,
  EducationalContextProvider,
  EventPublisher,
  Logger,
  ModelProvider,
  ModelProviderRouter,
} from '../ports/index.js';

export interface TestBrainOptions {
  readonly modelProvider?: ModelProvider | ModelProviderRouter;
  readonly configuration?: Partial<BrainConfiguration>;
  readonly capabilities?: CapabilityRegistry;
  readonly principal?: Principal;
  readonly logger?: Logger;
  readonly events?: EventPublisher;
  readonly educationalContext?: EducationalContextProvider;
}

export function createTestBrain(options: TestBrainOptions = {}) {
  const repositories = createMemoryRepositories();
  const brain = createBrain({
    repositories,
    modelProvider: options.modelProvider ?? new MockModelProvider(),
    capabilities: options.capabilities ?? new StaticCapabilityRegistry([]),
    logger: options.logger ?? new NullLogger(),
    clock: new SystemClock(),
    events: options.events ?? new NullEventPublisher(),
    ...(options.educationalContext ? { educationalContext: options.educationalContext } : {}),
    configuration: {
      ...options.configuration,
      // Deep-merge the gateway block: spreading a partial override on top used
      // to replace the whole object and the missing required fields made the
      // gateway constructor throw a TypeError in tests.
      modelGateway: {
        timeoutMs: 2_000,
        maxInputTokens: 12_000,
        maxOutputTokens: 1_200,
        maxCostUsd: 0,
        inputUsdPerMillionTokens: 0,
        outputUsdPerMillionTokens: 0,
        maxRetries: 0,
        ...(options.configuration?.modelGateway ?? {}),
      },
    },
  });
  const principal = options.principal ?? {
    applicationId: 'test-app',
    tenantId: 'test-tenant',
    userId: 'test-user',
    roles: ['test'],
  };
  return { brain, repositories, principal };
}
