#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../..');
const sql = fs.readFileSync(path.join(root, 'web/supabase/migrations/20261130131856_add_mathematics_leaderboard.sql'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'web/frontend/app/leaderboard/LeaderboardPage.tsx'), 'utf8');
const checks = [
  ['Mathematics assessment sessions included', /subjects\.slug = 'mathematics'/.test(sql)],
  ['Mathematics included in overall totals', /coalesce\(sum\(ts\.score\), 0\)/.test(sql) && /count\(\*\)::integer as total_tests/.test(sql)],
  ['Dedicated Mathematics ranking generated', /math_rank/.test(sql) && /'mathLeaders'/.test(sql)],
  ['Mathematics requires scored submitted assessments', /ts\.status = 'submitted'[\s\S]*ts\.score is not null[\s\S]*subjects\.slug in \('physics', 'mathematics', 'computer-science'\)/.test(sql)],
  ['Leaderboard UI exposes Mathematics tab', /Mathematics/.test(ui) && /mathLeaders/.test(ui)],
  ['Leaderboard retains explicit opt-in', /p\.leaderboard_opt_in = true/.test(sql)],
  ['Learner-editable progress is not used', !/nerdlyy_subject_progress|nerdlyy_learning_progress/.test(sql)],
];
let failed = 0;
for (const [name, ok] of checks) {
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${name}\n`);
  if (!ok) failed++;
}
process.exitCode = failed ? 1 : 0;
