const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');

const source = fs.readFileSync(path.resolve(__dirname, '..', '..', 'src/server/request-origin.ts'), 'utf8');
const js = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText;
const testModule = { exports: {} };
vm.runInNewContext(js, { module: testModule, exports: testModule.exports, URL });
const isSameOriginRequest = testModule.exports.isSameOriginRequest;

function request(headers = {}, url = 'http://127.0.0.1:3000/api/test') {
  return {
    nextUrl: new URL(url),
    headers: { get(name) { return headers[name.toLowerCase()] ?? null; } }
  };
}

assert.equal(isSameOriginRequest(request({
  origin: 'https://nerdlyy.example', host: 'nerdlyy.example', 'x-forwarded-proto': 'https'
})), true);
assert.equal(isSameOriginRequest(request({
  referer: 'https://nerdlyy.example/legacy/profile.html', host: 'nerdlyy.example', 'x-forwarded-proto': 'https'
})), true);
assert.equal(isSameOriginRequest(request({
  origin: 'https://evil.example', host: 'nerdlyy.example', 'sec-fetch-site': 'cross-site'
})), false);
assert.equal(isSameOriginRequest(request({
  origin: 'null', host: 'nerdlyy.example', 'x-forwarded-proto': 'https'
})), false);
assert.equal(isSameOriginRequest(request({
  origin: 'not a url', host: 'nerdlyy.example', 'x-forwarded-proto': 'https'
})), false);
assert.equal(isSameOriginRequest(request({})), false, 'missing Origin/Referer/Fetch Metadata fails closed');
assert.equal(isSameOriginRequest(request({ 'sec-fetch-site': 'same-origin' })), true);
assert.equal(isSameOriginRequest(request({
  origin: 'https://evil.example',
  host: 'nerdlyy.example',
  'x-forwarded-host': 'evil.example',
  'x-forwarded-proto': 'https'
})), false, 'client-controlled forwarded-host cannot expand the allow-list');
assert.equal(isSameOriginRequest(request({
  origin: 'https://nerdlyy.example',
  host: 'nerdlyy.example',
  'x-forwarded-proto': 'https',
  'sec-fetch-site': 'cross-site'
})), false, 'Fetch Metadata independently rejects a forged Origin');
assert.equal(isSameOriginRequest(request({
  origin: 'http://127.0.0.1:3103',
  host: '127.0.0.1:3103'
})), true, 'actual local browser origin matches request Host');
assert.equal(isSameOriginRequest(request({
  origin: 'https://nerdlyy.example',
  host: 'internal-proxy:3000',
  'x-forwarded-host': 'nerdlyy.example',
  'x-forwarded-proto': 'https'
})), false, 'forwarded host is deliberately not authoritative');
assert.equal(isSameOriginRequest(request({
  origin: 'https://nerdlyy.example',
  host: 'nerdlyy.example',
  'x-forwarded-proto': 'ftp'
})), false, 'invalid forwarded protocol cannot change the scheme');
assert.equal(isSameOriginRequest(request({
  origin: 'https://nerdlyy.example',
  host: 'bad host',
  'x-forwarded-proto': 'https'
})), false, 'malformed Host rejected');

console.log(JSON.stringify({
  passed: 12, failed: 0,
  checks: [
    'same-origin Origin accepted against Host',
    'same-origin Referer fallback accepted against Host',
    'cross-site Origin rejected',
    'opaque/malformed origins rejected',
    'missing origin metadata rejected',
    'same-origin Fetch Metadata fallback accepted',
    'spoofed forwarded-host/proto ignored',
    'cross-site Fetch Metadata overrides a forged Origin',
    'same origin on local host and port accepted',
    'reverse-proxy forwarded host rejected as authority',
    'invalid protocol and malformed Host rejected',
  ]
}, null, 2));
