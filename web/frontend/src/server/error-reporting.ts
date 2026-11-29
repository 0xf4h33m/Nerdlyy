import { asBrainError } from '@nerdlyy/brain';

export const PUBLIC_LESSON_RETRY_MESSAGE =
  'I’m having a little trouble preparing your lesson right now. Please try again in a moment.';

function redact(value: string): string {
  return value
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/-]+=*/giu, '$1[REDACTED]')
    .replace(/\b(?:sk-(?:proj-|ant-)?|gsk[_-]|AIza)[A-Za-z0-9_-]{16,}\b/giu, '[REDACTED_KEY]')
    .replace(/((?:api[_-]?\s?key|access[_-]?token|refresh[_-]?token|authorization|secret)\s*[:=]\s*)["']?[^\s"'&,;]+/giu, '$1[REDACTED]')
    .replace(/([?&](?:key|token|api_key)=)[^&\s]+/giu, '$1[REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/gu, '[REDACTED_JWT]')
    .slice(0, 1_200);
}

function safeErrorDetails(details: Readonly<Record<string, string | number | boolean | null>>): Record<string, string | number | boolean | null> {
  const allowed = new Set(['provider', 'model', 'stage', 'upstreamStatus', 'dependency']);
  return Object.fromEntries(Object.entries(details)
    .filter(([key]) => allowed.has(key))
    .map(([key, value]) => [key, typeof value === 'string' ? value.slice(0, 100) : value]));
}

function describeCause(error: unknown, depth = 0, seen = new Set<Error>()): Record<string, unknown> | undefined {
  if (!(error instanceof Error) || depth > 3 || seen.has(error)) return undefined;
  seen.add(error);
  const cause = describeCause(error.cause, depth + 1, seen);
  return {
    name: error.name.slice(0, 100),
    message: redact(error.message),
    ...(error.stack ? { stack: redact(error.stack).split('\n').slice(0, 12).join('\n') } : {}),
    ...(cause ? { cause } : {}),
  };
}

/**
 * Writes production diagnostics without forwarding raw exception objects,
 * provider response bodies, user prompts, or credentials to the client.
 */
export function reportServerError(
  event: string,
  error: unknown,
  context: Record<string, string | number | boolean | null | undefined> = {},
): void {
  try {
    const normalized = asBrainError(error);
    const cause = describeCause(normalized.cause);
    console.error(`[Nerdlyy] ${event}`, {
      ...context,
      error: {
        name: normalized.name,
        code: normalized.code,
        retryable: normalized.retryable,
        message: redact(normalized.message),
        details: safeErrorDetails(normalized.details),
        ...(normalized.stack ? { stack: redact(normalized.stack).split('\n').slice(0, 12).join('\n') } : {}),
        ...(cause ? { cause } : {}),
      },
    });
  } catch {
    // Observability failures must never cause a lesson request to fail.
  }
}
