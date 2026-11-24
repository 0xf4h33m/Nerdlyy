import type { CapabilityRegistry } from '../ports/index.js';

export class StaticCapabilityRegistry implements CapabilityRegistry {
  private readonly names: ReadonlySet<string>;

  constructor(names: readonly string[]) {
    this.names = new Set(names.map((name) => name.trim()).filter(Boolean));
  }

  list(): readonly string[] { return [...this.names].sort(); }
  allows(name: string): boolean { return this.names.has(name); }
}
