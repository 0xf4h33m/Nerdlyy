import { afterEach, describe, expect, it, vi } from 'vitest';
import { StructuredConsoleLogger } from '../../src/adapters/system/logger.js';

describe('structured console logger', () => {
  afterEach(() => vi.restoreAllMocks());

  it('serializes circular references and bigints without leaking redacted values', () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const logger = new StructuredConsoleLogger();
    const fields: Record<string, unknown> = { requestId: 'req-1', apiKey: 'super-secret', attempts: 2n };
    fields.self = fields;
    expect(() => logger.info(fields, 'unit.event')).not.toThrow();
    expect(info).toHaveBeenCalledTimes(1);
    const record = JSON.parse(String(info.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(record).toMatchObject({
      level: 'info', msg: 'unit.event', requestId: 'req-1', apiKey: '[REDACTED]', attempts: '2', self: '[Circular]',
    });
  });

  it('falls back to a safe record when field serialization fails', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const logger = new StructuredConsoleLogger();
    const hostile = { toJSON() { throw new Error('nope'); } };
    expect(() => logger.warn({ hostile }, 'unit.warn')).not.toThrow();
    const record = JSON.parse(String(warn.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(record).toMatchObject({ level: 'warn', msg: 'unit.warn', fields: '[unserializable]' });
  });
});
