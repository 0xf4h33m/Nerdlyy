const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'public/legacy/js/pages/multiplayer.js'), 'utf8');
const start = source.indexOf('  var REACT_BAR =');
const end = source.indexOf('  function chatMsg(', start);
assert.ok(start >= 0 && end > start, 'reaction helper section exists');
const helpers = source.slice(start, end);

const S = { chatReactions: Object.create(null) };
const context = {
  S,
  Object,
  String,
  Number,
  Array,
  isFinite,
  document: { querySelector() { return null; } },
  myName() { return 'Local'; },
  esc(value) {
    return String(value).replace(/[&<>"']/g, c => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[c]);
  },
  repaintReactions() {},
  T: { send() {} },
};
vm.createContext(context);
vm.runInContext(helpers, context);

assert.equal(context.validMessageId('mabc123'), true);
assert.equal(context.validMessageId('__proto__'), false);
assert.equal(context.validMessageId('m123"] *'), false);
assert.equal(context.safeReactionEmote('👍'), '👍');
assert.equal(context.safeReactionEmote('<img src=x onerror=alert(1)>'), null);
assert.equal(context.safeReactionEmote('__proto__'), null);

context.applyReaction('mabc123', '<img src=x onerror=alert(1)>', 'Attacker', true);
assert.deepEqual(Object.keys(S.chatReactions), [], 'invalid glyph is ignored');
context.applyReaction('__proto__', '👍', 'Attacker', true);
assert.deepEqual(Object.keys(S.chatReactions), [], 'invalid message ID is ignored');
context.applyReaction('mabc123', '👍', 'Attacker', 'true');
assert.deepEqual(Object.keys(S.chatReactions), [], 'non-boolean reaction state is ignored');

context.applyReaction('mabc123', '👍', 'Attacker', true);
assert.equal(S.chatReactions.mabc123['👍'][0], 'Attacker');
const html = context.reactionChips('mabc123');
assert.ok(html.includes('👍'));
assert.ok(!html.includes('<img'));
assert.ok(!html.includes('onerror'));

for (let i = 0; i < 100; i++) {
  context.applyReaction('mabc123', '❤️', 'User' + i, true);
}
assert.equal(S.chatReactions.mabc123['❤️'].length, 64, 'reaction list is bounded');
assert.equal({}.polluted, undefined);

console.log(JSON.stringify({
  passed: 13,
  failed: 0,
  checks: [
    'message identifiers require the generated safe format',
    'arbitrary HTML is rejected as a reaction glyph',
    'prototype-like and CSS-selector payloads are rejected as message IDs',
    'invalid state types are ignored',
    'valid preset reaction renders safely',
    'reaction name collection is bounded',
    'prototype pollution is absent',
  ]
}, null, 2));
