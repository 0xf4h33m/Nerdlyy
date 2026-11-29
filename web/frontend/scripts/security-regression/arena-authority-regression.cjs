const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (relative) => fs.readFileSync(path.join(root, relative), 'utf8');
const parse = (relative) => JSON.parse(read(relative));

const publicBank = parse('src/features/arena/data/cs-arena-public.json');
assert(publicBank.count > 0, 'Arena public challenge metadata exists');
assert.equal(publicBank.challenges.length, publicBank.count, 'Arena challenge count matches the catalogue');
for (const challenge of publicBank.challenges) {
  assert.ok(Array.isArray(challenge.tests) && challenge.tests.length > 0, `${challenge.id} preserves test count`);
  assert.ok(!Object.hasOwn(challenge, 'solution'), `${challenge.id} never exposes a solution`);
  assert.ok(!Object.hasOwn(challenge, 'probe'), `${challenge.id} never exposes a probe`);
  for (const test of challenge.tests) {
    assert.equal(test.stdin, '', `${challenge.id} hides test input`);
    assert.equal(test.expect, '', `${challenge.id} hides expected output`);
  }
}
console.log(`PASS ${publicBank.challenges.length} public challenges reveal metadata only`);

const computerBank = parse('src/features/arena/data/cs-computer-public.json');
for (const challenge of computerBank.challenges) {
  for (const test of challenge.tests) assert.notEqual(test.hidden, true, `${challenge.id} does not ship hidden Computer Lab tests`);
}
console.log(`PASS ${computerBank.challenges.length} Computer Lab challenges exclude hidden tests`);

const sql = read('../supabase/migrations/20261129180000_server_authoritative_arena.sql');
const publish = sql.match(/create or replace function public\.publish_nerdlyy_classic_arena_event\([\s\S]*?\$function\$;/)?.[0] || '';
assert.ok(publish, 'Restricted event publishing RPC exists');
assert.match(publish, /p_event_type not in \('bye','chat','hello','kick','ping','react','room-close','sync-request'\)/);
for (const forbidden of ['submit', 'start', 'round-end', 'match-end', 'state']) assert.ok(!publish.includes(`'${forbidden}'`), `browser cannot publish ${forbidden}`);
for (const fn of ['start_nerdlyy_classic_arena_round', 'record_nerdlyy_classic_arena_judged_submission', 'reserve_nerdlyy_classic_arena_judge_request']) {
  const block = sql.slice(sql.indexOf(`create or replace function public.${fn}`));
  assert.match(block.slice(0, block.indexOf('$function$;') + 11), /auth\.role\(\).*service_role/s, `${fn} checks the service role`);
}
assert.match(sql, /grant execute on function public\.finish_nerdlyy_classic_arena_round\(text,boolean\) to authenticated/);
console.log('PASS SQL rejects browser-authored gameplay events and reserves judging for service_role');

const judge = read('../supabase/functions/arena-judge/index.ts');
assert.match(judge, /from '\.\/challenges\.ts'/);
assert.match(judge, /language_id:\s*100/);
assert.match(judge, /reserve_nerdlyy_classic_arena_judge_request/);
assert.match(judge, /record_nerdlyy_classic_arena_judged_submission/);
assert.match(judge, /finish_nerdlyy_classic_arena_round/);
assert.doesNotMatch(judge, /p_passed:\s*body\./, 'the client cannot provide its own score');
console.log('PASS Edge Function validates identity and runs source in Judge0 before persisting score');

const live = read('src/features/arena/components/LiveArena.tsx');
assert.match(live, /action:\s*'submit'[\s\S]*?source/);
assert.match(live, /localPracticeChallenges\.get\(current\.challenge\.id\)/);
assert.match(live, /All submissions are independently judged on the server/);
assert.match(live, /The database validates each submission/);
assert.doesNotMatch(read('src/features/arena/challengeBank.ts'), /cs-challenges\.json/);
console.log('PASS live Arena uses server judging; local mode has a separate public-only test bank');

const css = read('src/features/arena/components/LiveArena.module.css');
assert.match(css, /grid-template-columns:\s*minmax\(250px,\s*\.72fr\) minmax\(0,\s*1\.8fr\) minmax\(250px,\s*\.72fr\)/);
assert.match(css, /\.chatPanel\s*\{[\s\S]*?position:\s*sticky/);
assert.match(css, /\.chatMessageBody\s*\{[\s\S]*?max-width:\s*min\(100%,28rem\)/);
console.log('PASS Arena chat remains pinned in the left rail with bounded message width');
