const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const webRoot = path.resolve(__dirname, '..', '..');
const migrations = path.join(webRoot, '..', 'supabase', 'migrations');
const read = (name) => fs.readFileSync(path.join(migrations, name), 'utf8');

const quotaRoute = fs.readFileSync(path.join(webRoot, 'app/api/test-yourself/route.ts'), 'utf8');
const base = read('20261130123031_test_yourself_assessments.sql');
const hardening = read('20261130123536_harden_test_yourself_rpc_surface.sql');
const laterRevocation = read('20261201095601_record_terms_acceptance_ledger.sql');
const repair = read('20261201122603_restore_private_schema_usage_for_authenticated.sql');

assert.match(quotaRoute, /rpc\('consume_nerdlyy_test_ai_quota'\)/,
  'Test Yourself AI generation must use its server-side quota RPC');
assert.match(hardening, /create or replace function public\.consume_nerdlyy_test_ai_quota\(\)[\s\S]*?security invoker[\s\S]*?select private\.consume_nerdlyy_test_ai_quota\(\)/,
  'public quota RPC must remain a SECURITY INVOKER wrapper');
assert.match(base, /grant execute on function public\.consume_nerdlyy_test_ai_quota\(\) to authenticated/i,
  'authenticated learners must retain explicit permission to call the public wrapper');
assert.match(hardening, /grant execute on function private\.consume_nerdlyy_test_ai_quota\(\) to authenticated/i,
  'private quota implementation must retain its explicit authenticated EXECUTE grant');
assert.match(laterRevocation, /revoke all on schema private from public, anon, authenticated/i,
  'regression fixture: later legal migration revoked schema access');
assert.match(repair, /grant usage on schema private to authenticated/i,
  'repair must restore only authenticated schema USAGE');
assert.doesNotMatch(repair, /grant\s+execute\s+on\s+all\s+functions|grant\s+all\s+on\s+all\s+functions/i,
  'repair must not broaden function EXECUTE privileges');

console.log(JSON.stringify({ passed: 6, failed: 0, checks: [
  'Test Yourself route calls the expected quota RPC',
  'public quota wrapper remains SECURITY INVOKER',
  'public and private function EXECUTE grants remain explicit',
  'later schema-wide revoke is covered as the regression cause',
  'repair restores only authenticated schema USAGE',
  'repair does not grant broad function execution',
]}, null, 2));
