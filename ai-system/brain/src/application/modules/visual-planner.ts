import type { CapabilityRequest } from '../../contracts/index.js';
import type { CapabilityRegistry } from '../../ports/index.js';

export function planVisualRequest(message: string, registry: CapabilityRegistry): readonly CapabilityRequest[] {
  const lower = message.toLowerCase();
  const name = /\b(graph|plot|chart)\b/.test(lower) ? 'show_graph'
    : /\b(simulat(?:e|ion)|interactive model)\b/.test(lower)
      ? (registry.allows('show_simulation') ? 'show_simulation' : 'run_simulation')
      : /\b(3d|three[- ]dimensional|rotate a model|3d model)\b/.test(lower) ? 'show_3d_demonstration'
        : /\b(board|whiteboard|write (?:this|that) down)\b/.test(lower) ? 'update_board'
          : 'show_diagram';
  if (!registry.allows(name)) return [];
  return [{ name, version: 1, payload: { topic: message.slice(0, 500) } }];
}
