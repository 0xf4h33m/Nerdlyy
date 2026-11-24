import type { Logger } from '../../ports/index.js';

const redactedKey = /(^|[_.-])(authorization|cookie|token|access.?token|refresh.?token|secret|api.?key|content|prompt|message.?body)([_.-]|$)/i;

function redact(value: unknown, key = ''): unknown {
  if (redactedKey.test(key)) return '[REDACTED]';
  if (Array.isArray(value)) return value.map((item) => redact(item));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, redact(child, childKey)]));
  }
  return value;
}

export class StructuredConsoleLogger implements Logger {
  debug(fields: Record<string, unknown>, message: string): void { this.write('debug', fields, message); }
  info(fields: Record<string, unknown>, message: string): void { this.write('info', fields, message); }
  warn(fields: Record<string, unknown>, message: string): void { this.write('warn', fields, message); }
  error(fields: Record<string, unknown>, message: string): void { this.write('error', fields, message); }

  private write(level: string, fields: Record<string, unknown>, message: string): void {
    const record = JSON.stringify({ level, time: new Date().toISOString(), ...redact(fields) as object, msg: message });
    if (level === 'error') console.error(record);
    else if (level === 'warn') console.warn(record);
    else if (level === 'debug') console.debug(record);
    else console.info(record);
  }
}
