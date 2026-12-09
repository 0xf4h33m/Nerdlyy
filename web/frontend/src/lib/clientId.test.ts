import { describe, expect, it } from 'vitest';
import { createClientId } from './clientId';

describe('client ID generation', () => {
  it('returns a URL-safe correlation identifier suitable for request IDs', () => {
    const id = createClientId();
    expect(id).toMatch(/^[A-Za-z0-9._:-]{8,100}$/u);
  });

  it('does not reuse IDs across successive calls', () => {
    expect(createClientId()).not.toBe(createClientId());
  });
});
