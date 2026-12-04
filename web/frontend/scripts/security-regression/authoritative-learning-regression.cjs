const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const migration = read('../supabase/migrations/20261204170000_authoritative_learning_social.sql');
const completion = read('app/api/learning/complete/route.ts');
const summary = read('app/api/learning/summary/route.ts');
const social = read('app/api/learning/social/route.ts');
const testRoute = read('app/api/test-yourself/route.ts');
const achievements = read('src/features/achievements/components/AchievementsPage.tsx');
const profile = read('src/features/profile/components/AuthoritativeLearningOverview.tsx');
const leaderboard = read('app/leaderboard/LeaderboardPage.tsx');
const friends = read('src/features/social/components/FriendsPage.tsx');

const checks = [
  ['authoritative append-only learning event ledger', /create table if not exists public\.nerdlyy_learning_events/.test(migration)],
  ['browser roles cannot write learning events', /revoke all on public\.nerdlyy_learning_settings,[\s\S]*?from public, anon, authenticated/.test(migration)],
  ['service-role event RPC is explicitly granted', /grant execute on function public\.record_nerdlyy_learning_event[\s\S]*?to service_role/.test(migration)],
  ['XP transactions are unique per source event', /learning_event_id bigint not null unique/.test(migration)],
  ['AI-generated tests do not create verified mastery', /if new\.mode in \('verified','quick'\) then/.test(migration)],
  ['AI-generated tests do not award verified XP', /new\.event_type='test_completed' and new\.metadata->>'mode' in \('verified','quick'\)/.test(migration)],
  ['AI-generated tests do not advance verified learning streaks', /or \(new\.event_type='test_completed' and new\.metadata->>'mode' in \('verified','quick'\)\) then/.test(migration)],
  ['mastery accumulates weighted correct and incorrect evidence', /v_alpha:=v_alpha\+v_weight; else v_beta:=v_beta\+v_weight/.test(migration)],
  ['challenge result is derived from two unique participant attempts', /primary key \(challenge_id, user_id\)/.test(migration) && /if v_completed=2 then/.test(migration)],
  ['friend requests require accepted relationships before challenge', /nerdlyy_friendships where user_low=least\(v_user,p_friend_id\)/.test(migration)],
  ['friend and challenge actions are rate limited', /friend request limit reached/.test(migration) && /challenge invitation limit reached/.test(migration)],
  ['friend request pairs cannot race into duplicate pending requests', /nerdlyy_friend_requests_pending_pair/.test(migration) && /pg_advisory_xact_lock/.test(migration)],
  ['achievement sharing verifies the award and channel membership', /public\.nerdlyy_user_achievements where user_id=v_user and achievement_key=p_achievement_key/.test(migration) && /private\.nerdlyy_connect_is_member/.test(migration)],
  ['achievement shares enforce Connect channel and message rate limits', /consume_nerdlyy_connect_rate_limit\(v_user,'message'\)/.test(migration) && /is_read_only or is_announcement/.test(migration)],
  ['lesson completion is same-origin and authenticated', /isSameOriginRequest/.test(completion) && /getRequestSupabase/.test(completion)],
  ['lesson completion requires every authoritative knowledge check answer', /score !== checks\.length/.test(completion) && /p_event_type: 'lesson_completed'/.test(completion)],
  ['profile uses account-backed progress endpoint', /loadVerifiedLearningSummary/.test(profile)],
  ['achievements no longer award from browser study progress', !/useStudyProgress|hydrateStudyProgress|evaluateExistingAchievements/.test(achievements)],
  ['lab badges stay hidden until a server award exists', /Lab badges appear only after a lab produces a server-validated result/.test(achievements) && !/SERVER_ACHIEVEMENT_IDS[\s\S]*?'first-lab'/.test(achievements)],
  ['XP leaderboard is separate from verified assessment score boards', /Learning XP/.test(leaderboard) && /xpLeaders/.test(leaderboard)],
  ['friend page exposes server-backed requests, challenges and sharing', /friend-request/.test(friends) && /challenge-create/.test(friends) && /achievement-share/.test(friends)],
  ['challenge session creation validates the accepted participant', /challenge\.creator_id !== auth\.user\.id/.test(testRoute) && /challengeId/.test(testRoute)],
  ['summary endpoint is private/no-store', /get_nerdlyy_learning_summary/.test(summary) && /private, no-store/.test(summary)],
];

let failed = 0;
for (const [name, ok] of checks) {
  process.stdout.write((ok ? 'PASS ' : 'FAIL ') + name + '\n');
  if (!ok) failed += 1;
}
process.stdout.write('\n' + (checks.length - failed) + '/' + checks.length + ' checks passed\n');
if (failed) process.exitCode = 1;
