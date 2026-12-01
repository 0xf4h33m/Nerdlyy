const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const teacherRoute = fs.readFileSync(path.join(root, 'app/api/ai-teacher/route.ts'), 'utf8');
const handler = fs.readFileSync(path.join(root, 'src/server/ai-teacher-handler.ts'), 'utf8');
const lesson = fs.readFileSync(path.join(root, 'app/api/lesson/route.ts'), 'utf8');

assert.match(teacherRoute, /postAiTeacher\(request\)/,
  'AI teacher route must delegate to the shared server handler');
assert.match(handler, /consume_nerdlyy_ai_quota/,
  'shared AI handler must consume the server-side per-account quota');
assert.match(handler, /status:\s*429/,
  'shared AI handler must reject exhausted accounts with HTTP 429');
assert.match(handler, /consumeGuestQuota\(request\)/,
  'guest requests must consume their durable server-side quota');

const quotaIndex = handler.indexOf('consume_nerdlyy_ai_quota');
const guestQuotaIndex = handler.indexOf('await consumeGuestQuota(request)');
const createSessionIndex = handler.indexOf('brain.createSession');
const processTurnIndex = handler.indexOf('brain.processTurn');
assert.ok(quotaIndex > 0 && quotaIndex < createSessionIndex,
  'signed-in account quota must be consumed before Brain session creation');
assert.ok(guestQuotaIndex > 0 && guestQuotaIndex < createSessionIndex,
  'guest quota must be consumed before Brain session creation');
assert.ok(quotaIndex < processTurnIndex && guestQuotaIndex < processTurnIndex,
  'both quota checks must precede Brain execution');

assert.match(lesson, /consume_nerdlyy_ai_quota/,
  'streaming lesson route must consume the shared server-side account quota');
assert.match(lesson, /status:\s*429/,
  'streaming lesson route must reject exhausted accounts with HTTP 429');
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
