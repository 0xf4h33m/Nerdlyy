import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import ts from 'typescript';

const source = await readFile(new URL('../src/features/agent/agentStream.ts', import.meta.url), 'utf8');
const compiled = ts.transpile(source, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ES2022,
});
const moduleUrl = 'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64');
const { readAgentEventStream, getAgentRetryBase, dedupeAgentMessages } = await import(moduleUrl);

function streamResponse(text, chunkSize = text.length) {
  const encoder = new TextEncoder();
  return new Response(new ReadableStream({
    start(controller) {
      for (let index = 0; index < text.length; index += chunkSize) {
        controller.enqueue(encoder.encode(text.slice(index, index + chunkSize)));
      }
      controller.close();
    },
  }), { headers: { 'Content-Type': 'text/event-stream' } });
}

test('preserves embedded 429 quota status and all structured retry fields', async () => {
  const wire = [
    'event: done',
    'data: ' + JSON.stringify({
      status: 429,
      body: {
        ok: false,
        quota: true,
        reason: 'daily',
        retryAfterSeconds: 84_523,
        used: 6,
        limit: 6,
        minuteUsed: 1,
        minuteLimit: 6,
        error: 'Daily guest quota reached.',
      },
    }),
    '',
    '',
  ].join('\n');

  const result = await readAgentEventStream(streamResponse(wire, 7), () => {});
  assert.equal(result.ok, false);
  assert.equal(result.quota, true);
  assert.equal(result.reason, 'daily');
  assert.equal(result.transportStatus, 429);
  assert.equal(result.retryAfterSeconds, 84_523);
  assert.equal(result.used, 6);
  assert.equal(result.limit, 6);
  assert.equal(result.error, 'Daily guest quota reached.');
});

test('streams partial assistant text and then resolves the terminal success event', async () => {
  const frames = [
    'event: delta\ndata: ' + JSON.stringify({ text: '{"reply":"Hello' }) + '\n\n',
    'event: delta\ndata: ' + JSON.stringify({ text: ' learner"}' }) + '\n\n',
    'event: done\ndata: ' + JSON.stringify({
      status: 200,
      body: { ok: true, reply: 'Hello learner', actions: [] },
    }) + '\n\n',
  ].join('');
  const partialReplies = [];
  const result = await readAgentEventStream(streamResponse(frames, 11), (reply) => partialReplies.push(reply));
  assert.ok(partialReplies.includes('Hello'));
  assert.ok(partialReplies.includes('Hello learner'));
  assert.equal(result.ok, true);
  assert.equal(result.transportStatus, 200);
  assert.equal(result.reply, 'Hello learner');
});

test('rejects a stream that ends without a terminal event', async () => {
  const response = streamResponse('event: delta\ndata: {"text":"partial"}\n\n');
  await assert.rejects(readAgentEventStream(response, () => {}), /ended before the answer was complete/u);
});


test('manual Agent retry reuses the one unanswered user message id', () => {
  const history = [
    { id: 'assistant-1', role: 'assistant', content: 'Earlier answer' },
    { id: 'user-retry-1', role: 'user', content: 'What is a vector?' },
  ];
  const retry = getAgentRetryBase(history, 'What is a vector?', true);
  assert.equal(retry.unansweredMessage?.id, 'user-retry-1');
  assert.deepEqual(retry.baseMessages, [history[0]]);
  const payload = dedupeAgentMessages([...retry.baseMessages, retry.unansweredMessage]);
  assert.deepEqual(payload.map((message) => message.id), ['assistant-1', 'user-retry-1']);
});

test('an edited or regenerated history does not reuse the old unanswered bubble', () => {
  const history = [{ id: 'user-old', role: 'user', content: 'Old wording' }];
  const replacement = getAgentRetryBase(history, 'New wording', false);
  assert.equal(replacement.unansweredMessage, null);
  assert.deepEqual(replacement.baseMessages, history);
});

test('deduplication keeps the newest value for each message id', () => {
  const payload = dedupeAgentMessages([
    { id: 'user-1', content: 'original' },
    { id: 'assistant-1', content: 'answer' },
    { id: 'user-1', content: 'retry replacement' },
  ]);
  assert.deepEqual(payload, [
    { id: 'user-1', content: 'retry replacement' },
    { id: 'assistant-1', content: 'answer' },
  ]);
});
