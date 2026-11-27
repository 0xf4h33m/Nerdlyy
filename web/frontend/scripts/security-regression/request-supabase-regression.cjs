const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'src/server/request-supabase.ts'), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;

let cookieReads = 0;
const verifiedTokens = [];
const user = { id: '11111111-1111-4111-8111-111111111111' };
function fakeClient(isCookie = false) {
  return {
    auth: {
      async getUser(token) {
        if (isCookie) cookieReads += 1;
        if (token === 'valid.jwt.token' || (isCookie && token === undefined)) {
          return { data: { user }, error: null };
        }
        return { data: { user: null }, error: new Error('invalid token') };
      }
    }
  };
}
const modules = {
  'server-only': {},
  '@supabase/supabase-js': {
    createClient(url, key, options) {
      verifiedTokens.push({ url, key, authorization: options.global.headers.Authorization });
      return fakeClient(false);
    }
  },
  '../lib/supabase/server': {
    async createSupabaseServerClient() { return fakeClient(true); }
  },
  '../lib/supabase/env': {
    getSupabasePublicEnv() { return { url: 'https://project.example', key: 'public-key' }; }
  }
};
const testModule = { exports: {} };
vm.runInNewContext(js, {
  module: testModule, exports: testModule.exports,
  require(name) {
    if (!(name in modules)) throw new Error('unexpected require: ' + name);
    return modules[name];
  }
});
const getRequestSupabase = testModule.exports.getRequestSupabase;
const request = (authorization = null) => ({
  headers: { get(name) { return name.toLowerCase() === 'authorization' ? authorization : null; } }
});

(async () => {
  assert.equal(await getRequestSupabase(request(), undefined, false), null,
    'bearer-auth signed-out request must not fall back to old SSR cookie');
  assert.equal(cookieReads, 0);

  assert.equal(await getRequestSupabase(request('Basic abc'), undefined, true), null,
    'malformed authorization header must fail closed');
  assert.equal(cookieReads, 0);

  const valid = await getRequestSupabase(request('Bearer valid.jwt.token'), undefined, false);
  assert.equal(valid.user.id, user.id);
  assert.equal(verifiedTokens.at(-1).authorization, 'Bearer valid.jwt.token');
  assert.equal(cookieReads, 0);

  assert.equal(await getRequestSupabase(request('Bearer expired.jwt.token'), undefined, true), null,
    'invalid presented token must not fall through to a different cookie account');
  assert.equal(cookieReads, 0);

  const bodyToken = await getRequestSupabase(request(), 'valid.jwt.token', false);
  assert.equal(bodyToken.user.id, user.id);
  assert.equal(cookieReads, 0);

  const cookieFallback = await getRequestSupabase(request(), undefined, true);
  assert.equal(cookieFallback.user.id, user.id);
  assert.equal(cookieReads, 1);

  console.log(JSON.stringify({
    passed: 6, failed: 0,
    checks: [
      'bearer-auth signed-out requests cannot inherit stale SSR identity',
      'malformed Authorization headers fail closed',
      'browser bearer JWT is verified before use',
      'invalid bearer does not fall back to another account cookie',
      'AI body bearer token is verified',
      'explicit SSR-cookie fallback remains available to opted-in callers',
    ]
  }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
