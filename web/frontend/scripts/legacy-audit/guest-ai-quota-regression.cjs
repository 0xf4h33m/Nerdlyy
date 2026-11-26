const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const path = require('node:path');

const source = fs.readFileSync(
  path.resolve(__dirname, '..', '..', 'app/api/ai-teacher/route.ts'),
  'utf8'
);
const start = source.indexOf('const guestQuotaBuckets = new Map');
const end = source.indexOf('function providerConfigured()', start);
assert.ok(start >= 0 && end > start, 'guest quota limiter is present');
const helpers = source.slice(start, end);
const js = ts.transpileModule(helpers, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
const context = { Map, Date, Math, Number };
vm.createContext(context);
vm.runInContext(js + '\nthis.testApi = { consumeGuestQuota, guestQuotaBuckets };', context);
const { consumeGuestQuota, guestQuotaBuckets } = context.testApi;

function request(ip) {
  return {
    headers: {
      get(name) {
        if (name.toLowerCase() === 'x-forwarded-for') return ip;
        if (name.toLowerCase() === 'x-real-ip') return null;
        return null;
      }
    }
  };
}

const minuteStart = Date.UTC(2026, 10, 26, 12, 0, 0);
const ipA = request('192.0.2.10');
for (let i = 0; i < 6; i++) {
  const result = consumeGuestQuota(ipA, minuteStart + i * 100);
  assert.equal(result.allowed, true, 'first six requests per minute are allowed');
}
const seventh = consumeGuestQuota(ipA, minuteStart + 700);
assert.equal(seventh.allowed, false);
assert.equal(seventh.retryAfterSeconds > 0, true);
assert.equal(seventh.minuteUsed, 6);

assert.equal(consumeGuestQuota(request('192.0.2.11'), minuteStart + 800).allowed, true,
  'a different client IP has an independent bucket');
assert.equal(consumeGuestQuota(ipA, minuteStart + 61_000).allowed, true,
  'minute allowance replenishes after the window');

guestQuotaBuckets.clear();
const dailyStart = Date.UTC(2026, 10, 26, 0, 0, 0);
for (let i = 0; i < 30; i++) {
  const result = consumeGuestQuota(request('198.51.100.8'), dailyStart + i * 61_000);
  assert.equal(result.allowed, true, '30 daily questions accepted');
}
const dayLimit = consumeGuestQuota(request('198.51.100.8'), dailyStart + 30 * 61_000);
assert.equal(dayLimit.allowed, false);
assert.equal(dayLimit.dailyUsed, 30);
assert.equal(dayLimit.retryAfterSeconds > 0, true);

const afterMidnight = Date.UTC(2026, 10, 27, 0, 0, 1);
assert.equal(consumeGuestQuota(request('198.51.100.8'), afterMidnight).allowed, true,
  'daily guest allowance resets at UTC midnight, matching the client counter');

guestQuotaBuckets.clear();
const mapStart = Date.UTC(2026, 10, 26, 13, 0, 0);
for (let i = 0; i < 2_000; i++) {
  consumeGuestQuota(request('203.0.113.' + i), mapStart);
}
assert.equal(guestQuotaBuckets.size, 2_000);
consumeGuestQuota(request('203.0.113.2000'), mapStart);
consumeGuestQuota(request('203.0.113.2001'), mapStart);
assert.equal(guestQuotaBuckets.size <= 2_001, true,
  'attacker-controlled IP keys cannot grow the map without bound');

console.log(JSON.stringify({
  passed: 12,
  failed: 0,
  checks: [
    'six guest requests/minute accepted',
    'seventh guest request throttled with Retry-After',
    'separate IP has separate bucket',
    'minute window replenishes',
    '30 guest requests/day accepted',
    '31st guest request/day denied',
    'daily guest limit resets at UTC midnight',
    'IP bucket map remains capped under key churn',
  ],
}, null, 2));
