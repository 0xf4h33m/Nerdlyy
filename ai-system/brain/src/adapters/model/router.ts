import type { ModelProvider, ModelProviderRouter, ModelRequest } from '../../ports/index.js';

export interface ModelRoute {
  readonly provider: ModelProvider;
  readonly tasks?: readonly ModelRequest['task'][];
  readonly maxOutputTokens?: number;
  /** Explicit preference; higher values are tried before lower ones. */
  readonly priority?: number;
  readonly quality: number;
  readonly latency: number;
  readonly costEfficiency: number;
  readonly available?: () => boolean;
}

export class ConfiguredModelRouter implements ModelProviderRouter {
  constructor(private readonly routes: readonly ModelRoute[]) {
    if (routes.length === 0) throw new TypeError('At least one model route must be configured.');
    for (const route of routes) {
      for (const factor of [route.quality, route.latency, route.costEfficiency]) {
        if (!Number.isFinite(factor) || factor < 0 || factor > 1) {
          throw new TypeError('Model route quality, latency, and cost scores must be between 0 and 1.');
        }
      }
      if (route.priority !== undefined && (!Number.isFinite(route.priority) || route.priority < 0 || route.priority > 100)) {
        throw new TypeError('Model route priority must be a finite number between 0 and 100.');
      }
    }
  }

  select(input: {
    readonly task: ModelRequest['task'];
    readonly reasoningDepth: ModelRequest['reasoningDepth'];
    readonly maxOutputTokens: number;
  }): readonly ModelProvider[] {
    const candidates = this.routes.filter((route) =>
      (!route.tasks || route.tasks.includes(input.task))
      && (route.maxOutputTokens === undefined || route.maxOutputTokens >= input.maxOutputTokens)
      && isRouteAvailable(route));
    const weights = input.reasoningDepth === 'deep'
      ? { quality: 0.72, latency: 0.12, costEfficiency: 0.16 }
      : input.reasoningDepth === 'fast'
        ? { quality: 0.14, latency: 0.43, costEfficiency: 0.43 }
        : { quality: 0.48, latency: 0.24, costEfficiency: 0.28 };
    return candidates
      .toSorted((left, right) => (right.priority ?? 0) - (left.priority ?? 0)
        || score(right, weights) - score(left, weights))
      .map((route) => route.provider);
  }
}

function isRouteAvailable(route: ModelRoute): boolean {
  if (!route.available) return true;
  // A failing host health check must remove only its own route, never break routing for every turn.
  try { return Boolean(route.available()); } catch { return false; }
}

function score(route: ModelRoute, weights: { quality: number; latency: number; costEfficiency: number }): number {
  return route.quality * weights.quality + route.latency * weights.latency + route.costEfficiency * weights.costEfficiency;
}
