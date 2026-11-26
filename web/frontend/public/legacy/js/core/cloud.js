/* Nerdlyy first-party progress sync adapter.
   Physics and Computer Science remain offline-first: N.progress/localStorage is
   available without an account. When a learner has a current Nerdlyy session,
   this adapter mirrors the full progress document through /api/legacy-progress.
   It deliberately does not connect to the retired legacy Supabase project. */
(function (N) {
  'use strict';

  var busy = false;
  var initialized = false;
  var signedIn = false;
  var lastSyncAt = null;
  var lastError = '';
  var timer = null;
  var applyingRemote = false;
  var listeners = [];
  var activeUserId = null;

  var OWNER_KEY = 'nerdlyy-progress-owner-v1';
  var ACCOUNT_KEY_PREFIX = 'nerdlyy-progress-v1-account:';
  var CLOUD_WIPED_PREFIX = 'nerdlyy-progress-cloud-wiped-v1:';
  var LOCAL_RESET_PREFIX = 'nerdlyy-progress-local-reset-v1:';

  function clone(value) {
    try { return JSON.parse(JSON.stringify(value)); }
    catch (e) { return value; }
  }

  function isObject(value) {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  function stable(value) {
    try { return JSON.stringify(value); }
    catch (e) { return String(value); }
  }

  function getStored(key) {
    try { return localStorage.getItem(key); }
    catch (e) { return null; }
  }

  function setStored(key, value) {
    try { localStorage.setItem(key, value); return true; }
    catch (e) { return false; }
  }

  function removeStored(key) {
    try { localStorage.removeItem(key); }
    catch (e) { /* storage may be blocked */ }
  }

  function accountKey(userId) {
    return ACCOUNT_KEY_PREFIX + String(userId || '').replace(/[^a-z0-9-]/gi, '');
  }

  function readDocument(key) {
    try {
      var value = JSON.parse(getStored(key) || 'null');
      return isObject(value) ? value : null;
    } catch (e) {
      return null;
    }
  }

  function isPaused(userId) {
    if (!userId) return getStored(LOCAL_RESET_PREFIX + 'guest') === '1';
    return getStored(CLOUD_WIPED_PREFIX + userId) === '1'
      || getStored(LOCAL_RESET_PREFIX + userId) === '1'
      || getStored(LOCAL_RESET_PREFIX + 'guest') === '1';
  }

  function clearPause(userId) {
    if (userId) {
      removeStored(CLOUD_WIPED_PREFIX + userId);
      removeStored(LOCAL_RESET_PREFIX + userId);
    }
    removeStored(LOCAL_RESET_PREFIX + 'guest');
  }

  function activateAccount(userId, remoteDocument) {
    if (typeof userId !== 'string' || !userId) throw new Error('Progress sync did not identify the signed-in account.');
    var ownerId = getStored(OWNER_KEY);

    if (ownerId && ownerId !== userId) {
      /* Keep the previous account's private local document under its own key.
         Never merge it into the newly authenticated account. */
      setStored(accountKey(ownerId), stable(N.progress.get()));
      var nextLocal = readDocument(accountKey(userId)) || (isObject(remoteDocument) ? remoteDocument : {});
      saveMerged(nextLocal);
    }

    activeUserId = userId;
    setStored(OWNER_KEY, userId);
  }

  function mergeValue(local, remote, key) {
    if (local == null) return clone(remote);
    if (remote == null) return clone(local);

    if (Array.isArray(local) && Array.isArray(remote)) {
      var seen = Object.create(null);
      var merged = [];
      local.concat(remote).forEach(function (entry) {
        var fingerprint = stable(entry);
        if (seen[fingerprint]) return;
        seen[fingerprint] = true;
        merged.push(clone(entry));
      });
      merged.sort(function (a, b) { return Number(a && a.at || 0) - Number(b && b.at || 0); });
      if (key === 'xpLog') merged = merged.slice(-120);
      if (key === 'quizHistory' || key === 'csQuizHistory') merged = merged.slice(-500);
      if (key === 'examHistory') merged = merged.slice(-100);
      return merged;
    }

    if (isObject(local) && isObject(remote)) {
      var output = Object.create(null);
      var keys = Object.create(null);
      Object.keys(local).forEach(function (k) { keys[k] = true; });
      Object.keys(remote).forEach(function (k) { keys[k] = true; });
      Object.keys(keys).forEach(function (k) {
        output[k] = mergeValue(local[k], remote[k], k);
      });
      return output;
    }

    if (typeof local === 'number' && typeof remote === 'number') return Math.max(local, remote);
    if (typeof local === 'boolean' && typeof remote === 'boolean') return local || remote;
    return clone(local);
  }

  function mergeDocuments(local, remote) {
    local = isObject(local) ? local : {};
    remote = isObject(remote) ? remote : {};
    var merged = mergeValue(local, remote, 'document');

    /* Notes carry per-note timestamps, so a stale device never overwrites a
       newer note from another browser. */
    var localStamps = local.noteStamps || {};
    var remoteStamps = remote.noteStamps || {};
    merged.noteStamps = mergeValue(localStamps, remoteStamps, 'noteStamps');
    merged.notes = Object.create(null);
    var noteIds = Object.create(null);
    Object.keys(local.notes || {}).forEach(function (id) { noteIds[id] = true; });
    Object.keys(remote.notes || {}).forEach(function (id) { noteIds[id] = true; });
    Object.keys(noteIds).forEach(function (id) {
      var useRemote = Number(remoteStamps[id] || 0) > Number(localStamps[id] || 0);
      var source = useRemote ? remote.notes : local.notes;
      var fallback = useRemote ? local.notes : remote.notes;
      if (Object.prototype.hasOwnProperty.call(source || {}, id)) merged.notes[id] = source[id];
      else if (Object.prototype.hasOwnProperty.call(fallback || {}, id)) merged.notes[id] = fallback[id];
    });

    /* Code snippets and solved challenges have their own update metadata. */
    merged.csSnippets = mergeValue(local.csSnippets || {}, remote.csSnippets || {}, 'csSnippets');
    Object.keys(remote.csSnippets || {}).forEach(function (id) {
      var a = local.csSnippets?.[id];
      var b = remote.csSnippets[id];
      if (!a || Number(b?.at || 0) > Number(a.at || 0)) merged.csSnippets[id] = clone(b);
    });

    merged.csChallenges = mergeValue(local.csChallenges || {}, remote.csChallenges || {}, 'csChallenges');
    Object.keys(merged.csChallenges || {}).forEach(function (id) {
      var a = local.csChallenges?.[id] || {};
      var b = remote.csChallenges?.[id] || {};
      var c = merged.csChallenges[id] || {};
      c.solved = Boolean(a.solved || b.solved);
      c.attempts = Math.max(Number(a.attempts || 0), Number(b.attempts || 0));
      c.at = Math.max(Number(a.at || 0), Number(b.at || 0));
      if (Number(b.at || 0) > Number(a.at || 0)) c.difficulty = b.difficulty || a.difficulty || '';
      else c.difficulty = a.difficulty || b.difficulty || '';
      merged.csChallenges[id] = c;
    });

    merged.xp = Math.max(Number(local.xp || 0), Number(remote.xp || 0));
    merged.xpLog = mergeValue(local.xpLog || [], remote.xpLog || [], 'xpLog');

    /* Deletion tombstones make unbookmark/unmark/delete operations survive
       the monotonic merge used for offline-first multi-device progress. */
    merged.tombstones = isObject(merged.tombstones) ? merged.tombstones : {};
    [
      ['topicsRead', merged.topicsRead, function (value) { return Number(value) || 0; }],
      ['labsCompleted', merged.labsCompleted, function (value) { return Number(value) || 0; }],
      ['saved', merged.saved, function (value) { return Number(value) || 0; }],
      ['csSnippets', merged.csSnippets, function (value) { return Number(value && value.at) || 0; }]
    ].forEach(function (entry) {
      var field = entry[0];
      var values = isObject(entry[1]) ? entry[1] : {};
      var removed = isObject(merged.tombstones[field]) ? merged.tombstones[field] : {};
      Object.keys(removed).forEach(function (id) {
        if (Object.prototype.hasOwnProperty.call(values, id)
          && Number(removed[id]) >= entry[2](values[id])) {
          delete values[id];
        }
      });
      merged[field] = values;
    });

    return merged;
  }

  function emit() {
    var state = api.status();
    listeners.slice().forEach(function (fn) {
      try { fn(state); } catch (e) { /* A status widget cannot break sync. */ }
    });
  }

  async function request(method, body) {
    var headers = body
      ? { 'content-type': 'application/json', 'accept': 'application/json' }
      : { accept: 'application/json' };
    var accessToken = N.auth && typeof N.auth.getAccessToken === 'function'
      ? await N.auth.getAccessToken()
      : null;
    if (accessToken) headers.Authorization = 'Bearer ' + accessToken;

    var response = await fetch('/api/legacy-progress', {
      method: method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: headers,
      body: body ? JSON.stringify(body) : undefined
    });
    var data = {};
    try { data = await response.json(); } catch (e) { data = {}; }
    if (response.status === 401) signedIn = false;
    if (!response.ok) {
      var error = new Error(data.error || 'Progress sync is unavailable.');
      error.status = response.status;
      throw error;
    }
    signedIn = true;
    return data;
  }

  function saveMerged(document) {
    var before = stable(N.progress.get());
    var after = stable(document);
    if (before === after) return false;
    applyingRemote = true;
    try { N.progress.save(document); }
    finally { applyingRemote = false; }
    return true;
  }

  async function pull(force) {
    try {
      var data = await request('GET');
      activateAccount(data.userId, data.progress || {});

      if (!force && isPaused(activeUserId)) {
        lastError = 'Automatic sync is paused after a local reset or cloud wipe. Use Sync Now to resume it deliberately.';
        lastSyncAt = null;
        emit();
        return false;
      }

      var merged = mergeDocuments(N.progress.get(), data.progress || {});
      saveMerged(merged);
      lastSyncAt = Date.now();
      lastError = '';
      emit();
      return true;
    } catch (error) {
      lastError = error && error.status === 401 ? '' : (error.message || 'Progress sync failed.');
      emit();
      return false;
    }
  }

  async function push(force) {
    if (busy || !N.progress || typeof N.progress.get !== 'function') return false;
    if (!activeUserId || (!force && isPaused(activeUserId))) return false;
    busy = true;
    emit();
    try {
      var data = await request('POST', {
        expectedUserId: activeUserId,
        progress: N.progress.get()
      });
      if (data.userId && data.userId !== activeUserId) {
        throw new Error('The signed-in account changed during progress sync. Reload this page before syncing.');
      }
      if (isObject(data.progress)) saveMerged(mergeDocuments(N.progress.get(), data.progress));
      setStored(OWNER_KEY, activeUserId);
      lastSyncAt = Date.now();
      lastError = '';
      return true;
    } catch (error) {
      lastError = error && error.status === 401 ? '' : (error.message || 'Progress sync failed.');
      return false;
    } finally {
      busy = false;
      emit();
    }
  }

  function schedulePush() {
    if (applyingRemote || (activeUserId && isPaused(activeUserId))) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = null;
      push(false);
    }, 2500);
  }

  async function syncNow(force) {
    if (busy) return false;
    var pulled = await pull(!!force);
    if (!pulled) return false;
    var pushed = await push(!!force);
    if (pushed && force) clearPause(activeUserId);
    return pushed;
  }

  async function wipeAccount() {
    if (timer) { clearTimeout(timer); timer = null; }
    try {
      /* Identify the authenticated account before erasing. The returned ID is
         always the caller's own ID, never a target supplied by the browser. */
      var identity = await request('GET');
      activateAccount(identity.userId, identity.progress || {});
      var result = await request('DELETE', { expectedUserId: activeUserId });
      if (result.userId && result.userId !== activeUserId) {
        throw new Error('The signed-in account changed during cloud deletion.');
      }
      setStored(CLOUD_WIPED_PREFIX + activeUserId, '1');
      lastSyncAt = null;
      lastError = 'Cloud data erased. Automatic sync is paused; use Sync Now only if you want to upload this device again.';
      emit();
      return true;
    } catch (error) {
      lastError = error.message || 'Synced progress could not be deleted.';
      emit();
      return false;
    }
  }

  function resetLocal() {
    if (timer) { clearTimeout(timer); timer = null; }
    var ownerId = activeUserId || getStored(OWNER_KEY) || 'guest';
    setStored(LOCAL_RESET_PREFIX + ownerId, '1');
    N.progress.reset();
    lastSyncAt = null;
    lastError = 'This device was reset. Cloud data is kept; use Sync Now to restore it.';
    emit();
    return true;
  }

  var api = {
    init: function () {
      if (initialized) return;
      initialized = true;
      if (N.progress && typeof N.progress.onChange === 'function') {
        N.progress.onChange(schedulePush);
      }
      if (typeof window !== 'undefined') {
        window.addEventListener('focus', function () { syncNow(false); });
        window.addEventListener('online', function () { syncNow(false); });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', function () {
          if (document.visibilityState === 'hidden') {
            if (timer) { clearTimeout(timer); timer = null; }
            push();
          } else {
            syncNow();
          }
        });
      }
      syncNow();
    },
    push: function () { return push(true); },
    pull: function () { return pull(true); },
    sync: function () { return syncNow(true); },
    wipeAccount: wipeAccount,
    resetLocal: resetLocal,
    onSync: function (fn) {
      if (typeof fn === 'function') {
        listeners.push(fn);
        try { fn(api.status()); } catch (e) { /* ignore */ }
      }
    },
    status: function () {
      return {
        signedIn: signedIn,
        lastSyncAt: lastSyncAt,
        syncing: busy,
        error: lastError,
        localFirst: true
      };
    }
  };

  N.cloud = api;
  if (typeof document !== 'undefined') {
    var boot = function () { api.init(); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }
})(window.NERDLYY = window.NERDLYY || {});
