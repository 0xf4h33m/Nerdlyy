const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = fs.readFileSync(
  path.resolve(__dirname, '..', '..', 'src/server/ai-teacher-handler.ts'),
  'utf8'
);
const repoRoot = path.resolve(__dirname, '..', '..', '..', '..');
const migration = fs.readFileSync(
  path.join(repoRoot, 'supabase/migrations/20261129143000_admin_console_guest_quota_chat.sql'),
  'utf8'
);
const accessMigration = fs.readFileSync(
  path.join(repoRoot, 'supabase/migrations/20261130123511_harden_guest_ai_quota_rpc_access.sql'),
  'utf8'
);

const checks = [];
function check(condition, message) {
  assert.equal(Boolean(condition), true, message);
  checks.push(message);
}

check(source.includes('const GUEST_MINUTE_LIMIT = 6;'), 'guest minute limit remains six');
check(source.includes('const GUEST_DAILY_LIMIT = 30;'), 'guest daily limit remains thirty');
check(source.includes("createHmac('sha256', secret)"), 'client address is HMACed before storage');
check(source.includes('GUEST_QUOTA_HMAC_SECRET'), 'guest quota requires a private signing secret');
check(source.includes('consume_nerdlyy_guest_ai_quota'), 'guest requests use the database quota RPC');
check(source.includes('createPathsAdminClient()'), 'guest quota RPC is invoked only with the server service-role client');
check(source.includes('await consumeGuestQuota(request)'), 'guest quota is checked asynchronously before Brain creation');
check(source.includes("status: 503"), 'quota backend failures fail closed instead of bypassing limits');
check(!source.includes('guestQuotaBuckets'), 'no process-local guest quota map remains');
check(migration.includes('pg_advisory_xact_lock'), 'concurrent guest requests are serialized per fingerprint');
check(migration.includes("interval '1 minute'"), 'database enforces the rolling minute window');
check(migration.includes("interval '24 hours'"), 'database enforces the rolling daily window');
check(migration.includes('grant execute on function public.consume_nerdlyy_guest_ai_quota(text) to anon, authenticated'),
  'legacy migration history documents the original guest quota route');
check(accessMigration.includes('from public, anon, authenticated'), 'guest quota RPC is revoked from public and user roles');
check(accessMigration.includes('to service_role'), 'only the server service role can execute the guest quota RPC');

console.log(JSON.stringify({
  passed: checks.length,
  failed: 0,
  checks,
}, null, 2));
