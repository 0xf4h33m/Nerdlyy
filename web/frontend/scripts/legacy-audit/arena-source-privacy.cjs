const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'public/legacy/js/pages/multiplayer.js'), 'utf8');
const match = source.match(/function submissionForWire\(submission\)\s*\{[\s\S]*?\n  \}/);
assert.ok(match, 'submission serializer exists');
const serialize = vm.runInNewContext('(' + match[0] + ')');

const secretCode = 'print("PRIVATE WINNING SOLUTION")';
const normal = serialize({
  id: 'player-1', name: 'Student', passed: 8, total: 8,
  chars: 40, timeMs: 1234, done: true, eliminated: false,
  code: secretCode
});
assert.equal(Object.prototype.hasOwnProperty.call(normal, 'code'), false, 'source code omitted');
assert.deepEqual(Object.keys(normal).sort(), [
  'chars', 'done', 'eliminated', 'id', 'name', 'passed', 'timeMs', 'total'
].sort(), 'normal submissions contain only public summary');
assert.equal(normal.passed, 8);
assert.equal(normal.done, true);
assert.equal(JSON.stringify(normal).includes(secretCode), false);

const hp = serialize({
  id: 'player-2', name: 'HP Player', passed: 1, total: 3,
  chars: 20, timeMs: 5, done: false, eliminated: false, hp: 2,
  code: secretCode
});
assert.equal(hp.hp, 2);
assert.equal(Object.prototype.hasOwnProperty.call(hp, 'code'), false);

const noHp = serialize({
  id: 'player-3', name: 'Race Player', passed: 2, total: 2,
  chars: 10, timeMs: 50, done: true
});
assert.equal(Object.prototype.hasOwnProperty.call(noHp, 'hp'), false,
  'non-HP modes must not zero out a player health value');
assert.match(source, /T\.send\('submit',\s*\{\s*submission:\s*submissionForWire\(sub\)\s*\}\)/,
  'the broadcast path uses the safe serializer');

console.log(JSON.stringify({
  passed: 5,
  failed: 0,
  checks: [
    'live submission omits source code',
    'broadcast shape contains only approved score/status fields',
    'numeric result fields are preserved',
    'HP submissions keep optional health',
    'non-HP submissions do not synthesize hp=0',
  ]
}, null, 2));
