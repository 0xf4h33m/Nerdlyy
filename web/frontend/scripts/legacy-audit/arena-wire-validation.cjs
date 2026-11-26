const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'public/legacy/js/pages/multiplayer.js'), 'utf8');

function extract(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0, name + ' exists');
  const next = source.indexOf('\n  function ', start + 12);
  return source.slice(start, next < 0 ? source.length : next);
}

const S = {
  demo: false,
  settings: { mode: 'race' },
  players: Object.assign(Object.create(null), {
    pabc123: { name: 'Roster Name' },
    pdef456: { name: 'Other' },
    pghi789: { name: 'Third' }
  })
};
const AC = { HP_START: 3 };
const context = { S, AC, Number, Object, Array, Math, isFinite };
vm.createContext(context);
vm.runInContext([
  'function validRemotePeerId(id) { return typeof id === "string" && /^p[a-z0-9]{1,12}$/i.test(id); }',
  extract('cleanWireSubmission'),
  extract('cleanPlacements'),
].join('\n'), context);

const clean = context.cleanWireSubmission({
  id: 'pattacker', name: '<img src=x onerror=alert(1)>',
  passed: 4, total: 4, done: false, chars: 999999, timeMs: -5,
  code: 'print("secret")', hp: 99, eliminated: true
}, 'pabc123', S.players.pabc123);

assert.equal(clean.id, 'pabc123', 'sender ID comes from transport envelope');
assert.equal(clean.name, 'Roster Name', 'display name comes from local roster');
assert.equal(clean.done, true, 'done derives from validated counts');
assert.equal(clean.passed, 4);
assert.equal(clean.total, 4);
assert.equal(clean.chars, 100000);
assert.equal(clean.timeMs, 0);
assert.equal(clean.eliminated, false, 'non-HP client cannot self-set elimination');
assert.equal(Object.hasOwn(clean, 'code'), false, 'source code is excluded');

assert.equal(context.cleanWireSubmission({ passed: '<img>', total: 2 }, 'pabc123', S.players.pabc123), null);
assert.equal(context.cleanWireSubmission({ passed: 3, total: 2 }, 'pabc123', S.players.pabc123), null);
assert.equal(context.cleanWireSubmission({ passed: 1, total: 1001 }, 'pabc123', S.players.pabc123), null);
assert.equal(context.cleanWireSubmission({ passed: 1, total: 2 }, '__proto__', {}), null);

S.settings.mode = 'hp';
const hp = context.cleanWireSubmission({ passed: 1, total: 3, hp: 99, eliminated: false }, 'pabc123', S.players.pabc123);
assert.equal(hp.hp, AC.HP_START, 'HP cannot exceed the mode maximum');
assert.equal(hp.eliminated, false);
const out = context.cleanWireSubmission({ passed: 1, total: 3, hp: 0 }, 'pabc123', S.players.pabc123);
assert.equal(out.eliminated, true, 'HP elimination is derived only from zero HP');

const placements = context.cleanPlacements([
  { id: 'pabc123', name: '<img>', passed: '<svg onload=alert(1)>', total: 3, chars: 10 },
  { id: 'pabc123', name: 'duplicate', passed: 3, total: 3 },
  { id: '__proto__', name: 'pollute', passed: 1, total: 1 },
  { id: 'pdef456', name: 'forged', passed: 4, total: 4, chars: 500000, timeMs: 'NaN' },
  { id: 'pghi789', name: 'over-total', passed: 5, total: 4 },
  { id: 'pnope99', name: 'unknown', passed: 1, total: 1 },
  null
]);
assert.equal(placements.length, 2, 'unknown, duplicate and malformed rows are discarded');
assert.equal(placements[0].name, 'Roster Name', 'placement name is roster-derived');
assert.equal(placements[0].passed, 3, 'the valid duplicate row survives after the malformed row is discarded');
assert.equal(placements[1].name, 'Other');
assert.equal(placements[1].passed, 4, 'valid pass count remains numeric');
assert.equal(placements[1].chars, 100000, 'character count is clamped');
assert.equal(placements[1].timeMs, 0, 'invalid time falls back to zero');
assert.equal({}.polluted, undefined);

console.log(JSON.stringify({
  passed: 18,
  failed: 0,
  checks: [
    'submitted identities are bound to the peer envelope and local roster',
    'only bounded numeric result fields survive',
    'done is derived rather than client-controlled',
    'source code and arbitrary properties are discarded',
    'non-HP clients cannot self-mark eliminated',
    'HP values are bounded and zero-HP elimination is derived',
    'malformed placement HTML and unknown player IDs are discarded',
    'duplicate and prototype-like IDs cannot alter player maps',
  ]
}, null, 2));
