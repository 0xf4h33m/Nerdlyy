import type { Logger } from '../../ports/index.js';

const redactedKey = /(^|[_.-])(authorization|cookie|token|access.?token|refresh.?token|secret|api.?key|content|prompt|message.?body)([_.-]|$)/i;

function redact(value: unknown, key = '', ancestors = new WeakSet<object>()): unknown {
  if (redactedKey.test(key)) return '[REDACTED]';
  if (typeof value === 'bigint') return value.toString();
  if (Array.isArray(value)) {
    if (ancestors.has(value)) return '[Circular]';
    ancestors.add(value);
    const items = value.map((item) => redact(item, '', ancestors));
    ancestors.delete(value);
    return items;
  }
  if (value && typeof value === 'object') {
    if (ancestors.has(value)) return '[Circular]';
    ancestors.add(value);
    const entries = Object.entries(value).map(([childKey, child]) => [childKey, redact(child, childKey, ancestors)]);
    ancestors.delete(value);
    return Object.fromEntries(entries);
  }
  return value;
}

export class StructuredConsoleLogger implements Logger {
  debug(fields: Record<string, unknown>, message: string): void { this.write('debug', fields, message); }
  info(fields: Record<string, unknown>, message: string): void { this.write('info', fields, message); }
  warn(fields: Record<string, unknown>, message: string): void { this.write('warn', fields, message); }
  error(fields: Record<string, unknown>, message: string): void { this.write('error', fields, message); }

  private write(level: string, fields: Record<string, unknown>, message: string): void {
    const time = new Date().toISOString();
    let record: string;
    try {
      record = JSON.stringify({ level, time, ...redact(fields) as object, msg: message });
    } catch {
      record = JSON.stringify({ level, time, msg: message, fields: '[unserializable]' });
    }
    if (level === 'error') console.error(record);
    else if (level === 'warn') console.warn(record);
    else if (level === 'debug') console.debug(record);
    else console.info(record);
  }
}
