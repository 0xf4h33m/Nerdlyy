const assert = require('node:assert/strict');
const arenaCore = require('../../src/features/arena/engine/arena-core.js').default;

const settings = (overrides = {}) => arenaCore.validateSettings({
  mode: 'race',
  difficulty: 'easy',
  rounds: 1,
  timeLimit: 0,
  stake: 0,
  visibility: 'private',
  maxPlayers: 4,
  ...overrides,
});

const cases = [
  ['no-stake winner receives the consolation purse',
    arenaCore.payout(settings(), ['winner'], ['winner', 'loser']),
    [{ id: 'winner', amount: 15, reason: 'Arena match win' }]],
  ['wagered winner receives twice the stake and losers lose their stake',
    arenaCore.payout(settings({ stake: 25 }), ['winner'], ['winner', 'loser-a', 'loser-b']),
    [
      { id: 'winner', amount: 50, reason: 'Arena match win (stake 25)' },
      { id: 'loser-a', amount: -25, reason: 'Arena wager lost' },
      { id: 'loser-b', amount: -25, reason: 'Arena wager lost' },
    ]],
  ['a tied match makes no payouts',
    arenaCore.payout(settings({ stake: 50 }), [], ['player-a', 'player-b']), []],
  ['solo practice cannot farm XP',
    arenaCore.payout(settings({ stake: 50 }), ['solo'], ['solo']), []],
  ['co-winners share a full pot and losers pay their stake',
    arenaCore.payout(settings({ stake: 10 }), ['a', 'b'], ['a', 'b', 'c']),
    [
      { id: 'a', amount: 20, reason: 'Arena match win (stake 10)' },
      { id: 'b', amount: 20, reason: 'Arena match win (stake 10)' },
      { id: 'c', amount: -10, reason: 'Arena wager lost' },
    ]],
];

for (const [name, actual, expected] of cases) {
  assert.deepEqual(actual, expected, name);
  console.log('PASS', name);
}

assert.equal(settings({ stake: 999 }).stake, 0, 'unlisted stakes normalise to zero');
assert.equal(settings({ maxPlayers: 999 }).maxPlayers, 8, 'player count is bounded');
assert.equal(arenaCore.hpAfter(1, false), 0, 'HP damage never goes below zero');
assert.equal(arenaCore.hpAfter(1, true), 1, 'a passing submission takes no damage');
assert.equal(arenaCore.countChars('a\r\nb'), 3, 'line endings are normalised for Code Golf');
console.log('\n10 Arena core checks passed.');
