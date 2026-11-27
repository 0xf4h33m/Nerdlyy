const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..', '..');
const source = fs.readFileSync(path.join(root, 'src/features/arena/arenaMatch.ts'), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const core = require(path.join(root, 'src/features/arena/engine/arena-core.js')).default;
const moduleObject = { exports: {} };
const context = {
  module: moduleObject,
  exports: moduleObject.exports,
  require(specifier) {
    if (specifier === './engine/arena-core.js') return { __esModule: true, default: core };
    throw new Error('Unexpected Arena module dependency: ' + specifier);
  },
};
vm.runInNewContext(js, context);
const { snapshotRoom, applySubmission } = moduleObject.exports;

const challenge = {
  id: 'security-check',
  num: 1,
  title: 'Protocol check',
  difficulty: 'easy',
  brief: 'Check the room wire projection',
  tests: [{ name: 'test 1' }, { name: 'test 2' }],
  starter: 'print("hello")',
  solution: 'secret solution',
  probe: { private: 'secret probe' },
};
const host = { id: 'host-1', name: 'Host', host: true, bot: false, hp: 3, eliminated: false };
const player = { id: 'player-2', name: 'Player', host: false, bot: false, hp: 3, eliminated: false };
const room = {
  code: 'ABC234',
  hostId: host.id,
  settings: { mode: 'race', difficulty: 'easy', topic: '', rounds: 1, timeLimit: 0, stake: 0, visibility: 'private', maxPlayers: 4 },
  challenge,
  round: 1,
  phase: 'playing',
  players: { [host.id]: host, [player.id]: player },
  submissions: {
    [host.id]: {
      id: host.id, name: host.name, done: true, passed: 2, total: 2, chars: 14,
      timeMs: 123, hp: 3, eliminated: false, code: 'secret source code',
    },
  },
  scores: {},
  streaks: {},
  startedAt: 1,
  deadline: null,
  result: null,
  matchWinners: [],
  demo: false,
  botLevel: 'normal',
};

const projected = snapshotRoom(room);
assert.equal(projected.challenge.solution, undefined, 'reference solutions must not leave the host');
assert.equal(projected.challenge.probe, null, 'probe payloads must not leave the host');
assert.equal(Object.hasOwn(projected.submissions[host.id], 'code'), false, 'source code must not be broadcast');
assert.equal(projected.submissions[host.id].passed, 2, 'numeric score summary remains available');
console.log('PASS room snapshots omit reference solutions, probes, and submitted source');

const spoofed = applySubmission(room, {
  id: host.id,
  name: '<img src=x onerror=alert(1)>',
  done: true,
  passed: 999,
  total: 999,
  chars: 999999,
  timeMs: -900,
  code: 'print("hi")',
});
assert.equal(spoofed.submissions[host.id].name, host.name, 'player display names come from the room roster');
assert.equal(spoofed.submissions[host.id].passed, 2, 'passed count is clamped to the challenge test count');
assert.equal(spoofed.submissions[host.id].total, 2, 'total is taken from the trusted challenge');
assert.equal(spoofed.submissions[host.id].timeMs, 0, 'negative timing is rejected');
assert.equal(spoofed.submissions[host.id].chars, 'print("hi")'.length, 'character count is recomputed from source');
assert.equal(Object.hasOwn(spoofed.submissions[host.id], 'code'), false, 'stored peer summary does not keep source code');
console.log('PASS host submission projection binds identity and bounds score/timing fields');

const stranger = applySubmission(room, { id: 'not-in-room', done: true, passed: 2, total: 2 });
assert.equal(stranger, room, 'submissions from IDs outside the room are ignored');
console.log('PASS unknown player IDs cannot add a room submission');
console.log('\n10 Arena protocol checks passed.');
