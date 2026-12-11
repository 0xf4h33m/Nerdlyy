import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NerdlyyAgent } from './NerdlyyAgent';
import { getAgentDisabledReason } from './agentAvailability';

const authMocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  signOut: vi.fn(),
}));
const navigationMocks = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => navigationMocks,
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

function streamedTerminalEvent(reply: string): Response {
  const modelOutput = JSON.stringify({ reply, actions: [] });
  const wire = [
    'event: delta',
    'data: ' + JSON.stringify({ text: modelOutput, sequence: 0 }),
    '',
    'event: done',
    'data: ' + JSON.stringify({ status: 200, body: { ok: true, reply, actions: [] } }),
    '',
    '',
  ].join('\n');
  return new Response(wire, {
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  });
}

function mockAnimationFrames() {
  const frames: Array<{ id: number; callback: FrameRequestCallback }> = [];
  let nextFrameId = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    const id = ++nextFrameId;
    frames.push({ id, callback });
    return id;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    const index = frames.findIndex((frame) => frame.id === id);
    if (index >= 0) frames.splice(index, 1);
  });
  return frames;
}

function advanceAnimationFrames(
  frames: Array<{ id: number; callback: FrameRequestCallback }>,
  isComplete: () => boolean,
  maximumFrames = 420,
) {
  let timestamp = 0;
  for (let frameNumber = 0; frameNumber < maximumFrames && !isComplete(); frameNumber += 1) {
    const frame = frames.shift();
    if (!frame) break;
    timestamp += 16;
    act(() => frame.callback(timestamp));
  }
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
  navigationMocks.push.mockReset();
  navigationMocks.replace.mockReset();
  navigationMocks.refresh.mockReset();
  Object.defineProperty(Element.prototype, 'scrollTo', { configurable: true, value: vi.fn() });
  Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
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
  it('shows suggested navigation without redirecting until the user selects it', async () => {
    installFetch(() => terminalEvent(200, {
      ok: true,
      reply: 'The Python IDE is the right place to run this code.',
      actions: [{ type: 'navigate', path: '/computer/ide', label: 'Open Python IDE', reason: 'Run and test Python code' }],
    }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Where can I run Python?');
    fireEvent.submit(form);

    const suggestion = await screen.findByRole('button', { name: /Open Python IDE/i });
    expect(navigationMocks.push).not.toHaveBeenCalled();

    await user.click(suggestion);
    expect(navigationMocks.push).toHaveBeenCalledWith('/computer/ide');
  });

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

  it('reveals the completed streamed answer progressively instead of dumping it instantly', async () => {
    const frames: Array<{ id: number; callback: FrameRequestCallback }> = [];
    let nextFrameId = 0;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      const id = ++nextFrameId;
      frames.push({ id, callback });
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      const index = frames.findIndex((frame) => frame.id === id);
      if (index >= 0) frames.splice(index, 1);
    });

    const answer = 'The Agent should reveal this answer gradually, even after the server has completed its stream.'.repeat(3);
    installFetch(() => streamedTerminalEvent(answer));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain how this works');
    fireEvent.submit(form);

    const bubble = () => document.querySelector('#nerdlyy-agent-panel [class*="assistantMessage"] [class*="bubble"]');
    await waitFor(() => expect(bubble()).not.toBeNull());
    expect(bubble()?.textContent).not.toBe(answer);

    let timestamp = 0;
    for (let frameNumber = 0; frameNumber < 420 && bubble()?.textContent !== answer; frameNumber += 1) {
      const frame = frames.shift();
      if (!frame) break;
      timestamp += 16;
      act(() => frame.callback(timestamp));
    }

    expect(bubble()?.textContent).toBe(answer);
    expect(document.querySelector('#nerdlyy-agent-panel [class*="streamingCaret"]')).toBeNull();
  });

  it('sends once from the visible Send button and reliably cancels from Stop', async () => {
    const fetchMock = installFetch((init) => new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) {
        reject(new Error('Agent request did not receive an abort signal.'));
        return;
      }
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    }));
    const { user, input } = await openAgentAndWaitReady();
    await user.type(input, 'Please stop this response');
    await user.click(screen.getByRole('button', { name: 'Send' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());
    expect(fetchMock.mock.calls.filter(([url]) => String(url) === '/api/agent')).toHaveLength(1);
    expect(screen.getByText('Please stop this response')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Stop' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled());
    expect(fetchMock.mock.calls.filter(([url]) => String(url) === '/api/agent')).toHaveLength(1);
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]')).toHaveLength(1);
  });

  it('keeps a new conversation isolated while the previous request is aborting', async () => {
    installFetch((init) => new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      if (!signal) {
        reject(new Error('Agent request did not receive an abort signal.'));
        return;
      }
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
    }));
    const { user, input } = await openAgentAndWaitReady();
    await user.type(input, 'Keep this in the previous conversation');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Stop' })).toBeEnabled());

    await user.click(screen.getByRole('button', { name: 'New conversation' }));
    await waitFor(() => expect(input).toBeEnabled());
    expect(screen.getByText('What should I help you do?')).toBeInTheDocument();
    expect(screen.queryByText('Keep this in the previous conversation')).not.toBeInTheDocument();

    await waitFor(() => {
      const stored = Object.entries(window.localStorage).find(([key]) => key.startsWith('nerdlyy-agent-conversations-v1:'))?.[1];
      expect(stored).toBeTruthy();
      const conversations = JSON.parse(stored as string) as Array<{ title: string; messages: Array<{ content: string }> }>;
      expect(conversations.some((conversation) => conversation.title === 'New conversation' && conversation.messages.length === 0)).toBe(true);
      expect(conversations.some((conversation) => conversation.messages.some((message) => message.content === 'Keep this in the previous conversation'))).toBe(true);
    });
  });

  it('keeps header controls independent and preserves their open-close behavior', async () => {
    const fetchMock = installFetch(() => terminalEvent(200, { ok: true, reply: 'Not requested.', actions: [] }));
    const { user, input } = await openAgentAndWaitReady();
    const panel = document.getElementById('nerdlyy-agent-panel');
    expect(panel).not.toBeNull();
    for (const button of panel?.querySelectorAll('button') ?? []) {
      expect(button).toHaveAttribute('type', 'button');
    }

    await user.click(screen.getByRole('button', { name: 'Conversation history' }));
    expect(await screen.findByRole('region', { name: 'Conversation history' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close history' }));
    expect(screen.queryByRole('region', { name: 'Conversation history' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(screen.getByText('What should I help you do?')).toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(fetchMock.mock.calls.filter(([url]) => String(url) === '/api/agent')).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Minimize chat' }));
    expect(screen.queryByRole('dialog', { name: 'Nerdlyy Agent' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open Nerdlyy Agent' }));
    expect(await screen.findByRole('dialog', { name: 'Nerdlyy Agent' })).toBeInTheDocument();
  });

  it('renders one assistant bubble from a successful guest SSE response', async () => {
    const frames = mockAnimationFrames();
    const fetchMock = installFetch(() => streamedTerminalEvent('Guest answer arrived.'));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain Newton second law');
    fireEvent.submit(form);

    const bubble = () => document.querySelector('#nerdlyy-agent-panel [class*="assistantMessage"] [class*="bubble"]');
    await waitFor(() => expect(bubble()).not.toBeNull());
    advanceAnimationFrames(frames, () => bubble()?.textContent === 'Guest answer arrived.');
    expect(bubble()?.textContent).toBe('Guest answer arrived.');
    expect(screen.getByText('Explain Newton second law')).toBeInTheDocument();
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="userMessage"]').length).toBe(1);
    expect(document.querySelectorAll('#nerdlyy-agent-panel [class*="assistantMessage"]').length).toBe(1);
    const agentCall = fetchMock.mock.calls.find(([url]) => String(url) === '/api/agent');
    expect(agentCall).toBeDefined();
    const payload = JSON.parse(String(agentCall?.[1]?.body)) as { messages: Array<{ role: string; content: string }> };
    expect(payload.messages).toEqual([{ role: 'user', content: 'Explain Newton second law' }]);
  });

  it('renders assistant Markdown in the Agent and omits the legacy footer', async () => {
    const frames = mockAnimationFrames();
    const reply = [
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
      ].join('\n');
    installFetch(() => streamedTerminalEvent(reply));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Explain quantum physics');
    fireEvent.submit(form);

    const bubble = () => document.querySelector('#nerdlyy-agent-panel [class*="assistantMessage"] [class*="bubble"]');
    await waitFor(() => expect(bubble()).not.toBeNull());
    advanceAnimationFrames(frames, () => screen.queryAllByRole('listitem').length === 2);
    expect(screen.getByRole('heading', { level: 3, name: '1. Quantization' })).toBeInTheDocument();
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

  it('shows a compact error only when the three-file limit is exceeded', async () => {
    installFetch(() => terminalEvent(200, { ok: true, reply: 'Done.', actions: [] }));
    const { user } = await openAgentAndWaitReady();
    const files = ['one.txt', 'two.txt', 'three.txt', 'four.txt'].map((name) => new File(['x'], name, { type: 'text/plain' }));

    await user.upload(screen.getByLabelText('Choose files to attach'), files);

    expect(screen.getByRole('button', { name: 'Add files' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('You can attach up to 3 files per message.');
    expect(screen.getByText('one.txt')).toBeInTheDocument();
    expect(screen.getByText('two.txt')).toBeInTheDocument();
    expect(screen.getByText('three.txt')).toBeInTheDocument();
    expect(screen.queryByText('four.txt')).not.toBeInTheDocument();
    expect(screen.queryByText(/Up to 3 files · 2 MB combined/)).not.toBeInTheDocument();
    expect(document.querySelector('#nerdlyy-agent-panel [class*="notice"]')).toBeNull();
  });

  it('shows a compact error when selected files exceed the combined 2 MB budget', async () => {
    installFetch(() => terminalEvent(200, { ok: true, reply: 'Done.', actions: [] }));
    const { user } = await openAgentAndWaitReady();
    const first = new File([new Uint8Array(1_100_000)], 'first.txt', { type: 'text/plain' });
    const second = new File([new Uint8Array(1_100_000)], 'second.txt', { type: 'text/plain' });

    await user.upload(screen.getByLabelText('Choose files to attach'), [first, second]);

    expect(screen.getByRole('alert')).toHaveTextContent('combined attachment size cannot exceed 2 MB');
    expect(screen.getByText('first.txt')).toBeInTheDocument();
    expect(screen.queryByText('second.txt')).not.toBeInTheDocument();
    expect(document.querySelector('#nerdlyy-agent-panel [class*="notice"]')).toBeNull();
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

  it('does not replay a completed answer animation when the Agent is reopened', async () => {
    const frames = mockAnimationFrames();
    const answer = 'This saved answer should appear immediately when the panel is reopened.';
    installFetch(() => terminalEvent(200, { ok: true, reply: answer, actions: [] }));
    const { user, input, form } = await openAgentAndWaitReady();
    await user.type(input, 'Give me a concise explanation');
    fireEvent.submit(form);

    const bubble = () => document.querySelector('#nerdlyy-agent-panel [class*="assistantMessage"] [class*="bubble"]');
    await waitFor(() => expect(bubble()).not.toBeNull());
    advanceAnimationFrames(frames, () => bubble()?.textContent === answer);
    expect(bubble()?.textContent).toBe(answer);

    await user.click(screen.getByRole('button', { name: 'Minimize chat' }));
    await user.click(screen.getByRole('button', { name: 'Open Nerdlyy Agent' }));
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Nerdlyy Agent' })).toBeInTheDocument());
    expect(bubble()?.textContent).toBe(answer);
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
