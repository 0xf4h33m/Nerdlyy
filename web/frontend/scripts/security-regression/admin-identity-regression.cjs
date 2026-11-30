const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const migration = fs.readFileSync(
  path.join(root, '../supabase/migrations/20261130124446_harden_nerdlyy_admin_identity.sql'),
  'utf8',
);

assert.match(migration, /u\.id\s*=\s*auth\.uid\(\)/i, 'admin identity is tied to the authenticated user ID');
assert.match(migration, /u\.email_confirmed_at\s+is\s+not\s+null/i, 'admin email must be verified');
assert.match(migration, /u\.deleted_at\s+is\s+null/i, 'deleted accounts cannot retain admin access');
assert.match(migration, /u\.banned_until\s+is\s+null\s+or\s+u\.banned_until\s+<=\s+now\(\)/i, 'banned accounts cannot retain admin access');
assert.match(migration, /a\.email\s*=\s*pg_catalog\.lower\(u\.email\)/i, 'verified account email must match the allowlist');
assert.match(migration, /a\.email\s*=\s*pg_catalog\.lower\(coalesce\(auth\.jwt\(\)\s*->>\s*'email'/i, 'JWT email must match the verified account email');
assert.match(migration, /revoke all on function public\.is_nerdlyy_admin\(\) from public, anon/i);
assert.match(migration, /grant execute on function public\.is_nerdlyy_admin\(\) to authenticated, service_role/i);
console.log('PASS admin authorization requires an authenticated, verified, active allowlisted account');
