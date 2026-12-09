export type AgentHistoryMessage = { id: string; role: 'user' | 'assistant'; content: string };

/**
 * Reuse the last unanswered user bubble on a manual retry. Explicit history
 * overrides (edit/regenerate) intentionally start a replacement turn instead.
 */
export function getAgentRetryBase<T extends AgentHistoryMessage>(
  messages: T[],
  content: string,
  allowRetry: boolean,
): { baseMessages: T[]; unansweredMessage: T | null } {
  const lastMessage = messages[messages.length - 1];
  const reuseUnanswered = allowRetry
    && lastMessage?.role === 'user'
    && lastMessage.content.trim() === content;
  return {
    baseMessages: reuseUnanswered ? messages.slice(0, -1) : messages,
    unansweredMessage: reuseUnanswered ? lastMessage : null,
  };
}

/** Keep the newest copy of each message identity before sending context. */
export function dedupeAgentMessages<T extends { id: string }>(messages: T[]): T[] {
  return Array.from(new Map(messages.map((message) => [message.id, message] as const)).values());
}

export type AgentStreamResponse<TAction = unknown> = {
  ok?: boolean;
  reply?: string;
  sessionId?: string;
  actions?: TAction[];
  error?: string;
  quota?: boolean;
  reason?: string;
  retryAfterSeconds?: number;
  used?: number;
  limit?: number;
  minuteUsed?: number;
  minuteLimit?: number;
  transportStatus?: number;
  guestQuotaAvailable?: boolean;
};

function partialAgentReply(raw: string): string | null {
  const marker = /"reply"\s*:\s*"/.exec(raw);
  if (!marker) return null;
  const start = marker.index + marker[0].length;
  let value = '';
  for (let index = start; index < raw.length; index += 1) {
    const char = raw[index];
    if (char === '"') break;
    if (char !== '\\') { value += char; continue; }
    index += 1;
    const escaped = raw[index];
    if (escaped === undefined) break;
    if (escaped === 'n') value += '\n';
    else if (escaped === 'r') value += '\r';
    else if (escaped === 't') value += '\t';
    else if (escaped === 'b') value += '\b';
    else if (escaped === 'f') value += '\f';
    else if (escaped === 'u') {
      const digits = raw.slice(index + 1, index + 5);
      if (!/^[0-9a-f]{4}$/i.test(digits)) break;
      value += String.fromCharCode(Number.parseInt(digits, 16)); index += 4;
    } else value += escaped;
  }
  return value;
}

export async function readAgentEventStream<TAction = unknown>(
  response: Response,
  onReply: (reply: string) => void,
): Promise<AgentStreamResponse<TAction>> {
  if (!response.body) throw new Error('The Agent stream was unavailable. Please retry.');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  let modelOutput = '';
  let completed: AgentStreamResponse<TAction> | null = null;

  const consumeFrame = (frame: string) => {
    let event = 'message';
    let data = '';
    for (const line of frame.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    if (!data) return;
    let payload: Record<string, unknown>;
    try { payload = JSON.parse(data) as Record<string, unknown>; } catch { return; }

    if (event === 'reset') {
      modelOutput = '';
      onReply('');
    } else if (event === 'delta' && typeof payload.text === 'string') {
      modelOutput += payload.text;
      const partial = partialAgentReply(modelOutput);
      if (partial !== null) onReply(partial);
    } else if (event === 'done' && payload.body && typeof payload.body === 'object') {
      // The endpoint keeps SSE transport at HTTP 200 and carries the actual
      // application status inside the terminal event. Preserve both layers.
      const body = payload.body as AgentStreamResponse<TAction>;
      const status = Number(payload.status);
      completed = {
        ...body,
        transportStatus: Number.isInteger(status) && status >= 100 && status <= 599 ? status : undefined,
      };
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    pending += decoder.decode(value, { stream: true });
    let boundary = pending.indexOf('\n\n');
    while (boundary >= 0) {
      consumeFrame(pending.slice(0, boundary));
      pending = pending.slice(boundary + 2);
      boundary = pending.indexOf('\n\n');
    }
  }

  pending += decoder.decode();
  if (pending.trim()) consumeFrame(pending);
  if (!completed) throw new Error('The Agent stream ended before the answer was complete. Please retry.');
  return completed;
}
