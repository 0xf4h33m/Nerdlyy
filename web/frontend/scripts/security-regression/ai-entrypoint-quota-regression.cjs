const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const routes = [
  'app/api/ai-teacher/route.ts',
  'app/api/lesson/route.ts',
];

for (const route of routes) {
  const source = fs.readFileSync(path.join(root, route), 'utf8');
  assert.match(source, /consume_nerdlyy_ai_quota/,
    route + ' must consume the server-side per-account quota');
  assert.match(source, /status:\s*429/,
    route + ' must reject exhausted accounts with HTTP 429');
  const quotaIndex = source.indexOf('consume_nerdlyy_ai_quota');
  for (const execution of ['brain.createSession', 'brain.processTurn']) {
    const executionIndex = source.indexOf(execution);
    if (executionIndex !== -1) {
      assert.ok(quotaIndex < executionIndex,
        route + ' must consume quota before ' + execution);
    }
  }
}

const lesson = fs.readFileSync(path.join(root, routes[1]), 'utf8');
assert.match(lesson, /isSameOriginRequest\(request\)/,
  'streaming lesson route must use the shared CSRF guard');

console.log(JSON.stringify({
  passed: 7,
  failed: 0,
  checks: [
    'both Brain execution routes consume server quota',
    'quota check happens before Brain creation',
    'both routes return HTTP 429 when quota is exhausted',
    'streaming lesson route uses the shared CSRF guard',
  ],
}, null, 2));
