/* Nerdlyy Computer Science — challenge registry.
   Chunk files (js/data/cs-challenges/*.js) push arrays into
   N.csChallengeChunks; this loader (loaded AFTER the chunks) flattens them,
   validates the essentials and exposes lookup helpers.

   N.csChallenges = { all, byId, count, byDifficulty(), byChapter(), topics(), forTopic() } */
(function (N) {
  'use strict';
  var CHUNKS = N.csChallengeChunks || [];
  var all = [];
  CHUNKS.forEach(function (c) { all = all.concat(c); });

  var byId = {};
  var dropped = [];
  all = all.filter(function (c) {
    if (!c || !c.id || byId[c.id]) { dropped.push(c && c.id); return false; }
    if (!c.tests || !c.tests.length) { dropped.push(c.id); return false; }
    byId[c.id] = c;
    return true;
  });

  function byDifficulty(d) {
    return all.filter(function (c) { return c.difficulty === d; });
  }
  function byChapter(chId) {
    return all.filter(function (c) { return c.chapter === chId; });
  }
  function forTopic(topic) {
    topic = String(topic || '').toLowerCase();
    return all.filter(function (c) {
      return (c.topics || []).some(function (t) { return String(t).toLowerCase() === topic; });
    });
  }
  function topics() {
    var set = {};
    all.forEach(function (c) { (c.topics || []).forEach(function (t) { set[t] = true; }); });
    return Object.keys(set).sort();
  }
  /* deterministic stable order: tier order then title.
     NOTE: use != null (not truthiness) — easy's rank is 0 and `0 || fallback`
     silently demoted the whole easy tier to the fallback rank, scrambling the
     visible challenge index (easy cards showed #136+ and medium ranked first). */
  var TIER_ORDER = { starter: -1, easy: 0, medium: 1, hard: 2, extreme: 3, brutal: 4 };
  function tierRank(d) { return TIER_ORDER[d] != null ? TIER_ORDER[d] : 9; }
  all.sort(function (a, b) {
    var d = tierRank(a.difficulty) - tierRank(b.difficulty);
    if (d) return d;
    return String(a.title).toLowerCase() < String(b.title).toLowerCase() ? -1 : 1;
  });
  Object.keys(byId).forEach(function (k) { delete byId[k]; });
  all.forEach(function (c, i) { c.num = i + 1; byId[c.id] = c; });

  N.csChallenges = {
    all: all,
    byId: byId,
    count: all.length,
    byDifficulty: byDifficulty,
    byChapter: byChapter,
    forTopic: forTopic,
    topics: topics,
    tierOrder: TIER_ORDER,
    dropped: dropped
  };
})(window.NERDLYY = window.NERDLYY || {});
