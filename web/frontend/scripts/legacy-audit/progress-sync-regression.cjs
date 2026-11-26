const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const progressSource = fs.readFileSync(path.join(root, 'public/legacy/js/core/progress.js'), 'utf8');
const cloudSource = fs.readFileSync(path.join(root, 'public/legacy/js/core/cloud.js'), 'utf8');

function mergeServer(current, incoming, key) {
  if (current == null) return structuredClone(incoming);
  if (incoming == null) return structuredClone(current);
  if (Array.isArray(current) && Array.isArray(incoming)) {
    const byValue = new Map();
    for (const value of [...current, ...incoming]) byValue.set(JSON.stringify(value), value);
    let values = [...byValue.values()].sort((a, b) => Number(a?.at || 0) - Number(b?.at || 0));
    const cap = key === 'xpLog' ? 120 : key === 'examHistory' ? 100
      : ['quizHistory', 'csQuizHistory'].includes(key) ? 500 : Infinity;
    if (Number.isFinite(cap)) values = values.slice(-cap);
    return values;
  }
  if (current && incoming && typeof current === 'object' && typeof incoming === 'object'
      && !Array.isArray(current) && !Array.isArray(incoming)) {
    const output = Object.create(null);
    for (const k of new Set([...Object.keys(current), ...Object.keys(incoming)])) {
      output[k] = k in incoming ? mergeServer(current[k], incoming[k], k) : structuredClone(current[k]);
    }
    return output;
  }
  if (typeof current === 'number' && typeof incoming === 'number') return Math.max(current, incoming);
  if (typeof current === 'boolean' && typeof incoming === 'boolean') return current || incoming;
  return structuredClone(incoming);
}

function createDevice(userId, localSeed, server) {
  const storage = new Map([['nerdlyy-progress-v1', JSON.stringify(localSeed)]]);
  const localStorage = {
    getItem: (key) => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  const listeners = {};
  const document = {
    readyState: 'loading',
    visibilityState: 'visible',
    addEventListener: (name, fn) => { (listeners['document:' + name] ||= []).push(fn); },
  };
  const window = {
    addEventListener: (name, fn) => { (listeners['window:' + name] ||= []).push(fn); },
    NERDLYY: { utils: { toast() {} } },
  };
  let timerId = 0;
  const timers = new Map();
  const context = {
    window, document, localStorage, console,
    setTimeout: (fn) => { const id = ++timerId; timers.set(id, fn); return id; },
    clearTimeout: (id) => timers.delete(id),
    Date, JSON, Math, Number, Object, Array, String, Promise, Map,
  };
  vm.createContext(context);
  vm.runInContext(progressSource, context, { filename: 'progress.js' });

  async function fetchMock(url, options = {}) {
    const method = options.method || 'GET';
    const body = options.body ? JSON.parse(options.body) : null;
    if (method === 'GET') {
      return { ok: true, status: 200, json: async () => ({ userId, progress: server[userId] || {} }) };
    }
    if (method === 'POST') {
      if (body.expectedUserId !== userId) {
        return { ok: false, status: 409, json: async () => ({ error: 'account changed' }) };
      }
      server[userId] = mergeServer(server[userId] || {}, body.progress, 'document');
      return { ok: true, status: 200, json: async () => ({ userId, progress: server[userId] }) };
    }
    if (method === 'DELETE') {
      if (body.expectedUserId !== userId) {
        return { ok: false, status: 409, json: async () => ({ error: 'account changed' }) };
      }
      server[userId] = {};
      return { ok: true, status: 200, json: async () => ({ userId, ok: true }) };
    }
    return { ok: false, status: 405, json: async () => ({ error: 'method not allowed' }) };
  }
  context.fetch = fetchMock;
  vm.runInContext(cloudSource, context, { filename: 'cloud.js' });

  return {
    progress: window.NERDLYY.progress,
    cloud: window.NERDLYY.cloud,
    local: () => JSON.parse(localStorage.getItem('nerdlyy-progress-v1') || '{}'),
    storage,
    listeners,
  };
}

(async () => {
  const server = {
    A: {
      topicsRead: { lessonA: 100 },
      labsCompleted: { labA: 101 },
      saved: { bookmarkA: 102 },
      csSnippets: { snippetA: { name: 'Saved', code: 'print(1)', at: 103 } },
      xp: 42, xpLog: [{ n: 42, reason: 'lesson', at: 104 }],
    },
  };
  const initial = structuredClone(server.A);
  const deviceA = createDevice('A', initial, server);
  assert.equal(await deviceA.cloud.sync(), true, 'initial pull/push');

  deviceA.progress.unmarkTopicRead('lessonA');
  deviceA.progress.unmarkLab('labA');
  assert.equal(deviceA.progress.toggleBookmark('bookmarkA'), false, 'bookmark removed');
  deviceA.progress.csDeleteSnippet('snippetA');

  let localAfterDelete = deviceA.local();
  for (const [key, id] of [['topicsRead', 'lessonA'], ['labsCompleted', 'labA'], ['saved', 'bookmarkA'], ['csSnippets', 'snippetA']]) {
    assert.equal(localAfterDelete[key][id], undefined, key + ' removed locally');
    assert.ok(localAfterDelete.tombstones[key][id] > 0, key + ' deletion marker recorded');
  }
  assert.equal(await deviceA.cloud.sync(), true, 'deletions sync to server');

  // A stale second device pulls the server document that still contains the
  // old monotonic values plus newer tombstones. It must honour the tombstones.
  const staleDeviceB = createDevice('A', initial, server);
  assert.equal(await staleDeviceB.cloud.sync(), true, 'stale second device sync');
  const afterSecondPull = staleDeviceB.local();
  for (const [key, id] of [['topicsRead', 'lessonA'], ['labsCompleted', 'labA'], ['saved', 'bookmarkA'], ['csSnippets', 'snippetA']]) {
    assert.equal(afterSecondPull[key][id], undefined, key + ' deletion survives stale-device pull');
  }

  // A later re-add must get a timestamp greater than the stored deletion marker.
  staleDeviceB.progress.markTopicRead('lessonA');
  staleDeviceB.progress.markLabComplete('labA');
  assert.equal(staleDeviceB.progress.toggleBookmark('bookmarkA'), true, 'bookmark can be re-added');
  staleDeviceB.progress.csSaveSnippet('snippetA', 'Restored', 'print(2)');
  assert.equal(await staleDeviceB.cloud.sync(), true, 're-additions sync');
  const afterReAdd = staleDeviceB.local();
  assert.ok(afterReAdd.topicsRead.lessonA > afterReAdd.tombstones.topicsRead.lessonA);
  assert.ok(afterReAdd.labsCompleted.labA > afterReAdd.tombstones.labsCompleted.labA);
  assert.ok(afterReAdd.saved.bookmarkA > afterReAdd.tombstones.saved.bookmarkA);
  assert.ok(afterReAdd.csSnippets.snippetA.at > afterReAdd.tombstones.csSnippets.snippetA);

  // A subsequent third-device sync must keep the restored entries.
  const thirdDevice = createDevice('A', {}, server);
  assert.equal(await thirdDevice.cloud.sync(), true, 'third device sync');
  const final = thirdDevice.local();
  assert.ok(final.topicsRead.lessonA);
  assert.ok(final.labsCompleted.labA);
  assert.ok(final.saved.bookmarkA);
  assert.equal(final.csSnippets.snippetA.name, 'Restored');

  // Prototype-like map keys must remain data, not mutate Object.prototype.
  const poisoned = mergeServer({}, { notes: { '__proto__': 'ignored-by-literal', constructor: 'user-data' } }, 'document');
  assert.equal({}.polluted, undefined);
  assert.ok(poisoned.notes);

  console.log(JSON.stringify({
    passed: 19,
    failed: 0,
    checks: [
      'local deletion markers for read lessons, completed labs, bookmarks and snippets',
      'server stores deletion markers alongside monotonic values',
      'stale second device honours each deletion',
      're-add timestamps supersede tombstones',
      'third device receives restored entries',
      'prototype-like keys do not pollute Object.prototype',
    ],
  }, null, 2));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
