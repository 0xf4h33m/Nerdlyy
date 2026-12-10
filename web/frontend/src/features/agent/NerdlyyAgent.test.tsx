import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NerdlyyAgent } from './NerdlyyAgent';
import { getAgentDisabledReason } from './agentAvailability';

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
  const input = screen.getByRole('textbox', { name: 'Message Nerdlyy Agent' });
  await waitFor(() => expect(input).toBeEnabled());
  expect(screen.queryByText('Ready')).not.toBeInTheDocument();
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

describe('Nerdlyy Agent route availability', () => {
  it('disables only on Arena routes and provides a visible reason', () => {
    const reason = 'Why: AI assistance is turned off in Arena to keep competitive matches fair and independent.';
    expect(getAgentDisabledReason('/arena')).toBe(reason);
    expect(getAgentDisabledReason('/arena/classic')).toBe(reason);
    expect(getAgentDisabledReason('/arena/room-123')).toBe(reason);
    expect(getAgentDisabledReason('/computer/arena/room-123')).toBe(reason);

    for (const pathname of [
      '/labs', '/physics/labs/efield-3d', '/maths/labs', '/computer/labs',
      '/practice', '/test-yourself', '/challenges/assessment-1',
      '/physics', '/maths', '/connect', '/',
    ]) {
      expect(getAgentDisabledReason(pathname)).toBeNull();
    }
    expect(getAgentDisabledReason(null)).toBeNull();
  });
});

describe('Nerdlyy Agent guest delivery', () => {
  it('keeps the Nerdlyy logo and removes the extra Agent labels, avatar and suggestions', async () => {
    installFetch(() => terminalEvent(200, { ok: true, reply: 'Ready for a question.', actions: [] }));
    await openAgentAndWaitReady();

    expect(screen.getByRole('link', { name: 'Nerdlyy home' })).toBeInTheDocument();
    expect(screen.getByText('Nerdlyy Agent')).toBeInTheDocument();
    expect(screen.queryByText('Your learning companion')).not.toBeInTheDocument();
    expect(screen.queryByText('Ready', { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText('YOUR ADAPTIVE LEARNING COMPANION')).not.toBeInTheDocument();
    expect(screen.queryByText('What should I help you do?')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Explain a difficult topic step by step' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Help me choose what to learn next' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show me my learning progress' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Take me to the Python IDE' })).not.toBeInTheDocument();
  });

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

  it('renders assistant Markdown in the Agent and omits the legacy footer', async () => {
    installFetch(() => terminalEvent(200, {
      ok: true,
      reply: [
        '### 1. Quantization',
        '',
        'Energy comes in discrete packets called **quanta**.',
        '',
        '### 2. Wave-Particle Duality',
        '',
        'Light behaves like **waves and particles**.',
        '',
        '* **Particles:** They carry energy.',
        '* **Waves:** They interfere.',
      ].join('\n'),
      actions: [],
    }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain quantum physics');
    fireEvent.submit(form);

    expect(await screen.findByRole('heading', { level: 3, name: '1. Quantization' })).toBeInTheDocument();
    expect(screen.getByText('quanta', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '2. Wave-Particle Duality' })).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByText(/Chats save on this device/)).not.toBeInTheDocument();
  });

  it('attaches a text file and sends the contents with the Agent request', async () => {
    const fetchMock = installFetch(() => terminalEvent(200, {
      ok: true, reply: 'I reviewed the attached file.', actions: [],
    }));
    const { user, form } = await openAgentAndWaitReady();
    const file = new File(['print("hello from Nerdlyy")'], 'lesson.py', { type: 'text/x-python' });
    await user.upload(screen.getByLabelText('Choose files to attach'), file);

    expect(screen.getByText('lesson.py')).toBeInTheDocument();
    fireEvent.submit(form);

    expect(await screen.findByText('I reviewed the attached file.')).toBeInTheDocument();
    const agentCall = fetchMock.mock.calls.find(([url]) => String(url) === '/api/agent');
    const payload = JSON.parse(String(agentCall?.[1]?.body)) as {
      files: Array<{ name: string; size: number; data: string }>;
    };
    expect(payload.files).toHaveLength(1);
    expect(payload.files[0]?.name).toBe('lesson.py');
    expect(atob(payload.files[0]?.data ?? '')).toBe('print("hello from Nerdlyy")');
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

  it('persists answer reactions and exposes saved answers for later retrieval', async () => {
    installFetch(() => terminalEvent(200, {
      ok: true, reply: 'A saved explanation of Newton’s second law.', actions: [],
    }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain Newton second law');
    fireEvent.submit(form);

    expect(await screen.findByText('A saved explanation of Newton’s second law.')).toBeInTheDocument();
    const helpful = screen.getByRole('button', { name: 'Helpful answer' });
    const notHelpful = screen.getByRole('button', { name: 'Not helpful' });
    const save = screen.getByRole('button', { name: 'Bookmark answer' });

    await user.click(helpful);
    expect(helpful).toHaveAttribute('aria-pressed', 'true');
    await user.click(notHelpful);
    expect(notHelpful).toHaveAttribute('aria-pressed', 'true');
    expect(helpful).toHaveAttribute('aria-pressed', 'false');
    await user.click(save);
    expect(screen.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      const stored = Object.entries(window.localStorage).find(([key]) => key.startsWith('nerdlyy-agent-conversations-v1:'))?.[1];
      expect(stored).toBeTruthy();
      const conversations = JSON.parse(stored as string) as Array<{ messages: Array<{ content: string; reaction?: string; bookmarked?: boolean }> }>;
      const answer = conversations.flatMap((conversation) => conversation.messages).find((message) => message.content === 'A saved explanation of Newton’s second law.');
      expect(answer).toMatchObject({ reaction: 'down', bookmarked: true });
    });

    await user.click(screen.getByRole('button', { name: 'Saved answers (1)' }));
    const savedPanel = await screen.findByRole('region', { name: 'Saved answers' });
    const savedEntry = within(savedPanel).getByRole('button', { name: /A saved explanation of Newton’s second law/i });
    expect(savedEntry).toBeInTheDocument();
    await user.click(savedEntry);
    expect(screen.getByText('A saved explanation of Newton’s second law.')).toBeInTheDocument();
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
