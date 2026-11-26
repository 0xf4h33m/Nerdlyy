const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(
  path.resolve(__dirname, '..', '..', 'public/legacy/js/pages/multiplayer.js'),
  'utf8'
);
const helpersStart = source.indexOf('  var REACT_BAR =');
const helpersEnd = source.indexOf('  /* reaction aggregate', helpersStart);
assert.ok(helpersStart >= 0 && helpersEnd > helpersStart, 'reaction allowlist and validators are present');
const helpers = source.slice(helpersStart, helpersEnd);
const context = { Object, Array, String, RegExp };
vm.createContext(context);
vm.runInContext(helpers + '\nthis.testApi = { REACT_BAR, validMessageId, safeReactionEmote };', context);
const { REACT_BAR, validMessageId, safeReactionEmote } = context.testApi;

assert.equal(REACT_BAR.length, 6, 'only six built-in reaction symbols');
for (const emoji of REACT_BAR) assert.equal(safeReactionEmote(emoji), emoji);
assert.equal(safeReactionEmote('<img src=x onerror=alert(1)>'), null,
  'HTML payload cannot pass the reaction allowlist');
assert.equal(safeReactionEmote('" onmouseover="alert(1)'), null);
assert.equal(safeReactionEmote({ toString: () => '👍' }), null);

for (const id of ['mabc123', 'm' + 'a'.repeat(40)]) assert.equal(validMessageId(id), true);
for (const id of ['__proto__', 'constructor', 'prototype', 'm"><img src=x>', 'm"] .x', {}, null, '']) {
  assert.equal(validMessageId(id), false, 'invalid message ID rejected: ' + String(id));
}

assert.match(source, /function reactionChips\(mid\)[\s\S]*?esc\(em\)/,
  'rendered reaction glyph is escaped even after allowlist validation');
assert.match(source, /function repaintReactions\(mid\)\s*\{\s*if \(!validMessageId\(mid\)\) return;/,
  'message IDs are validated before entering a CSS selector');
assert.match(source, /function applyReaction\(mid, em, name, on\)[\s\S]*?safeReactionEmote\(em\)/,
  'remote emotes are validated before being stored');
assert.match(source, /S\.chatReactions = Object\.create\(null\)/,
  'reaction root map has no prototype');
assert.match(source, /var agg = S\.chatReactions\[mid\] = S\.chatReactions\[mid\] \|\| Object\.create\(null\)/,
  'per-message reaction map has no prototype');

const secondReactionDeclarationCount = (source.match(/var REACT_BAR =/g) || []).length;
assert.equal(secondReactionDeclarationCount, 1, 'reaction allowlist defined exactly once');

console.log(JSON.stringify({
  passed: 19,
  failed: 0,
  checks: [
    'six built-in reaction glyphs accepted',
    'HTML and attribute injection payloads rejected',
    'prototype property IDs rejected',
    'CSS selector injection IDs rejected',
    'reaction HTML uses escaping',
    'reaction and per-message maps have null prototypes',
    'duplicate allowlist declaration removed',
  ],
}, null, 2));
