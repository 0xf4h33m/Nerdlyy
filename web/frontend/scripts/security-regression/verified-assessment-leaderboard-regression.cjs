#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../../../..');
const sql = fs.readFileSync(path.join(root, 'web/supabase/migrations/20261130125516_verified_assessment_leaderboard.sql'), 'utf8');
const ui = fs.readFileSync(path.join(root, 'web/frontend/app/leaderboard/LeaderboardPage.tsx'), 'utf8');
const checks = [
  ['only verified and quick assessment modes', /ts\.mode in \('verified', 'quick'\)/.test(sql)],
  ['only submitted sessions with a server timestamp', /ts\.status = 'submitted'[\s\S]*ts\.submitted_at is not null/.test(sql)],
  ['rejects missing or out-of-range scores', /ts\.score is not null[\s\S]*ts\.score between 0 and ts\.max_score/.test(sql)],
  ['restricts ranked subjects to Physics and Computer Science', /subjects\.slug in \('physics', 'computer-science'\)/.test(sql)],
  ['requires explicit opt-in', /p\.leaderboard_opt_in = true/.test(sql)],
  ['requires a live confirmed account', /u\.deleted_at is null[\s\S]*u\.email_confirmed_at is not null/.test(sql)],
  ['never reads learner-editable progress JSON', !/nerdlyy_subject_progress|nerdlyy_learning_progress|csChallenges|labsCompleted|topicsRead/.test(sql)],
  ['practice labs and unjudged Arena excluded in UI disclosure', /unjudged Arena submissions do not count/.test(ui)],
  ['UI displays verified test counts and averages', /Verified tests/.test(ui) && /Average score/.test(ui)],
];
let failed = 0;
for (const [name, ok] of checks) {
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${name}\n`);
  if (!ok) failed += 1;
}
process.exitCode = failed ? 1 : 0;
