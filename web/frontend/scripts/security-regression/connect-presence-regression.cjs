const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const route = fs.readFileSync(path.join(root, 'app/api/connect/route.ts'), 'utf8');
const client = fs.readFileSync(path.join(root, 'src/features/connect/ConnectPage.tsx'), 'utf8');
const migration = fs.readFileSync(path.join(root, '../supabase/migrations/20261130124509_connect_server_verified_presence.sql'), 'utf8');

assert.match(route, /const \{ supabase, user \} = await authenticated\(\)/, 'heartbeat requires verified server authentication');
assert.match(route, /\.eq\('user_id', user\.id\)/, 'heartbeat membership is bound to the authenticated user');
assert.match(route, /nerdlyy_connect_presence'\)\.upsert\(/, 'server persists verified presence');
assert.match(route, /nerdlyy_connect_presence'\)\.select\('user_id'\)/, 'online list reads server presence');
assert.match(route, /last_seen_at', new Date\(Date\.now\(\) - 75_000\)/, 'stale presence expires');
assert.match(client, /action: 'presence-heartbeat', channelId: activeId/, 'client sends only the channel identifier');
assert.doesNotMatch(client, /track\(\{\s*user_id:/, 'client does not publish a claimed account identity');
assert.match(client, /onlineIds\.has\(profile\.user_id\)/, 'online display uses server-verified IDs');
assert.match(migration, /enable row level security/i, 'presence storage has RLS enabled');
assert.match(migration, /revoke all on table public\.nerdlyy_connect_presence from public, anon, authenticated/i, 'client roles cannot read or write presence storage');
assert.match(migration, /grant all on table public\.nerdlyy_connect_presence to service_role/i, 'only trusted server code can access presence storage');
console.log('PASS Connect presence identity is derived from the authenticated server session');
