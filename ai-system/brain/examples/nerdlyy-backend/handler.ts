import type { Brain, Principal, TeachingTurnRequest } from '@nerdlyy/brain';

/** Adapt this function to a host-owned route; auth and validation happen before it runs. */
export function createAuthenticatedTeachingHandler(brain: Brain) {
  return async function handle(request: {
    readonly principal: Principal;
    readonly body: TeachingTurnRequest;
    readonly signal?: AbortSignal;
  }) {
    const result = await brain.processTurn({
      principal: request.principal,
      ...request.body,
      ...(request.signal ? { signal: request.signal } : {}),
    });
    return { status: 200, body: result };
  };
}
