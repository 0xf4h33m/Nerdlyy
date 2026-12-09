import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NerdlyyAgent } from './NerdlyyAgent';

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('../../lib/supabase/browser', () => ({
  createSupabaseBrowserClient: () => ({ auth: authMocks }),
}));

function terminalEvent(status: number, body: Record<string, unknown>): Response {
  const wire = [
    'event: done',
    'data: ' + JSON.stringify({ status, body }),
    '',
    '',
  ].join('\n');
  return new Response(wire, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

function installFetch(agentHandler: (init?: RequestInit) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === '/api/ai-teacher') {
      return new Response(JSON.stringify({ ok: true, guestQuotaAvailable: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url === '/api/agent') return agentHandler(init);
    throw new Error('Unexpected fetch: ' + url);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

async function openAgentAndWaitReady() {
  const user = userEvent.setup();
  render(<NerdlyyAgent />);
  await user.click(screen.getByRole('button', { name: 'Open Nerdlyy Agent' }));
  await screen.findByText('Ready');
  const input = screen.getByRole('textbox', { name: 'Message Nerdlyy Agent' });
  const form = input.closest('form');
  if (!form) throw new Error('Agent composer form was not rendered.');
  return { user, input, form };
}

beforeEach(() => {
  window.localStorage.clear();
  authMocks.getSession.mockReset().mockResolvedValue({ data: { session: null } });
  authMocks.signOut.mockReset().mockResolvedValue({ error: null });
  Object.defineProperty(Element.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Nerdlyy Agent guest delivery', () => {
  it('renders one assistant bubble from a successful guest SSE response', async () => {
    const fetchMock = installFetch(() => terminalEvent(200, {
      ok: true, reply: 'Guest answer arrived.', actions: [],
    }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain Newton second law');
    fireEvent.submit(form);

    expect(await screen.findByText('Guest answer arrived.')).toBeInTheDocument();
    expect(screen.getByText('Explain Newton second law')).toBeInTheDocument();
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]').length).toBe(1);
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="assistantMessage"]').length).toBe(1);
    const agentCall = fetchMock.mock.calls.find(([url]) => String(url) === '/api/agent');
    expect(agentCall).toBeDefined();
    const payload = JSON.parse(String(agentCall?.[1]?.body)) as { messages: Array<{ role: string; content: string }> };
    expect(payload.messages).toEqual([{ role: 'user', content: 'Explain Newton second law' }]);
  });

  it('retries a failed guest send without duplicating the user bubble or payload', async () => {
    let attempts = 0;
    const fetchMock = installFetch(() => {
      attempts += 1;
      if (attempts === 1) throw new TypeError('Failed to fetch');
      return terminalEvent(200, { ok: true, reply: 'The retry succeeded.', actions: [] });
    });
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'What is a resultant vector?');
    fireEvent.submit(form);

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch');
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]').length).toBe(1);
    fireEvent.submit(form);

    expect(await screen.findByText('The retry succeeded.')).toBeInTheDocument();
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]').length).toBe(1);
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="assistantMessage"]').length).toBe(1);
    const payloads = fetchMock.mock.calls
      .filter(([url]) => String(url) === '/api/agent')
      .map(([, init]) => JSON.parse(String(init?.body)) as { messages: Array<{ role: string; content: string }> });
    expect(payloads).toHaveLength(2);
    expect(payloads[1]?.messages).toEqual([{ role: 'user', content: 'What is a resultant vector?' }]);
  });

  it('shows the structured quota reason and countdown instead of a generic retry banner', async () => {
    installFetch(() => terminalEvent(429, {
      ok: false, quota: true, reason: 'per-minute', retryAfterSeconds: 11,
      used: 2, limit: 6, minuteUsed: 2, minuteLimit: 2,
      error: 'Guest AI usage is limited to 2 questions per minute and 6 per rolling 24 hours.',
    }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain momentum');
    fireEvent.submit(form);

    const notice = await screen.findByRole('alert');
    await waitFor(() => expect(notice).toHaveTextContent('Try again in 11s'));
    expect(notice).toHaveTextContent('2 / 6 daily requests used');
    expect(notice).toHaveTextContent('2 / 2 per minute');
    expect(notice).not.toHaveTextContent('could not complete that request');
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]').length).toBe(1);
  });
});
