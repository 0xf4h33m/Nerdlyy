/* Nerdlyy — site settings (announcements + content overrides).
   Backed by the public `site_settings` table (RLS: everyone reads,
   only admins write — see supabase/migrations/20260101000004).
   Everything is cached in localStorage so static/offline copies simply
   fall back to defaults instead of breaking. */
(function (N) {
  'use strict';

  var CACHE_KEY = 'nerdlyy-site-settings';
  var CACHE_TTL = 10 * 60 * 1000; // 10 minutes
  var client = null;
  var fetching = null;

  function configured() {
    return !!(N.auth && N.auth._client && N.auth._client());
  }

  function readCache() {
    try {
      var raw = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (raw && Date.now() - raw.at < CACHE_TTL) return raw.data || {};
      if (raw && raw.data) return raw.data; // stale but better than nothing
    } catch (e) { /* ignore */ }
    return {};
  }
  function writeCache(data) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data: data })); } catch (e) { /* ignore */ }
  }

  function load(force) {
    if (!force) {
      var cached = readCache();
      if (cached && cached._loaded) return Promise.resolve(cached);
    }
    if (!configured()) return Promise.resolve(readCache());
    if (fetching) return fetching;
    client = N.auth._client();
    fetching = client.from('site_settings')
      .select('key,value,updated_at')
      .then(function (res) {
        fetching = null;
        if (res.error) return readCache();
        var map = {};
        (res.data || []).forEach(function (row) { map[row.key] = row.value; });
        map._loaded = true;
        map._at = Date.now();
        writeCache(map);
        return map;
      }).catch(function () {
        fetching = null;
        return readCache();
      });
    return fetching;
  }

  function announcement() {
    return load().then(function (map) {
      var a = map && map.announcement;
      if (!a || typeof a !== 'object' || !a.active) return null;
      return {
        title: String(a.title || '').slice(0, 120),
        body: String(a.body || '').slice(0, 400),
        level: ['info', 'warn', 'coral'].indexOf(a.level) >= 0 ? a.level : 'info',
        link: typeof a.link === 'string' ? a.link.slice(0, 300) : '',
        linkLabel: String(a.linkLabel || 'Open').slice(0, 60),
        at: a.at || 0
      };
    });
  }

  function blurbOverrides() {
    return load().then(function (map) {
      return (map && map.blurbs && typeof map.blurbs === 'object') ? map.blurbs : {};
    });
  }

  /* Admin-side write helpers (RLS enforces the admin role server-side). */
  function save(key, value) {
    if (!configured()) return Promise.resolve({ ok: false, error: 'Supabase is not configured.' });
    client = N.auth._client();
    return client.from('site_settings')
      .upsert({ key: key, value: value, updated_by: (N.auth.user() || {}).id || null })
      .then(function (res) {
        if (res.error) return { ok: false, error: res.error.message };
        writeCache(Object.assign(readCache(), (function () { var m = {}; m[key] = value; m._loaded = true; return m; })()));
        return { ok: true };
      });
  }

  N.siteSettings = {
    load: load,
    announcement: announcement,
    blurbOverrides: blurbOverrides,
    save: save
  };
})(window.NERDLYY = window.NERDLYY || {});
