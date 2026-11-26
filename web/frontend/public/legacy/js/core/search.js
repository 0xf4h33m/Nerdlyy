/* Nerdlyy — site-wide search (v5).
   ─────────────────────────────────────────────────────────────────────────
   Ctrl+K / ⌘K (or the header magnifier, or "/") opens a command-palette
   overlay that searches EVERYTHING the current page has data for:

     • every page (home, labs, arena, leaderboard, playground…)
     • Physics lessons (N.data.TOPICS — names, summaries, keywords)
     • Physics chapters (N.data.MODULES)
     • CS lessons (N.csData.TOPICS) and chapters (N.csData.MODULES)
     • all CS challenges (N.csChallenges.all — title, brief, difficulty)
     • Flashcard decks (N.flashcards.decks) and Practice chapters
       (N.questionBank.chapters)

   Pure scoring logic lives in N.search.query() so node tests can exercise
   it without a DOM; the overlay is progressive UI on top. Sources missing
   on a given page are simply skipped — search degrades, never breaks. */
(function (N) {
  'use strict';

  /* ---------- index ---------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Static page registry (root-relative). Group + subject tag for clarity. */
  var PAGES = [
    { title: 'Home — choose a subject', url: 'index.html', group: 'Pages', kw: 'start choose subject nerdlyy' },
    { title: 'Physics home', url: 'physics.html', group: 'Pages', kw: 'physics home start' },
    { title: 'Physics curriculum', url: 'curriculum.html', group: 'Pages', kw: 'physics chapters units syllabus' },
    { title: 'Physics labs', url: 'labs.html', group: 'Pages', kw: 'physics experiments simulations 3d laboratory' },
    { title: 'Physics playground (3D)', url: 'playground.html', group: 'Pages', kw: 'sandbox 3d experiment physics readymade' },
    { title: 'Physics practice & exam mode', url: 'practice.html', group: 'Pages', kw: 'mcq quiz exam test revision questions' },
    { title: 'Flashcards', url: 'flashcards.html', group: 'Pages', kw: 'spaced repetition sm-2 revision cards' },
    { title: 'Formula sheet', url: 'formulas.html', group: 'Pages', kw: 'equations formulas cheat sheet print' },
    { title: 'CS home', url: 'cs-home.html', group: 'Pages', kw: 'computer science home python start' },
    { title: 'CS curriculum', url: 'cs-curriculum.html', group: 'Pages', kw: 'computer science chapters lessons syllabus' },
    { title: 'CS labs (challenges)', url: 'cs-labs.html', group: 'Pages', kw: 'challenges coding problems python practice labs' },
    { title: 'CS playground & IDE', url: 'cs-playground.html', group: 'Pages', kw: 'python ide editor code terminal' },
    { title: 'CS practice', url: 'cs-practice.html', group: 'Pages', kw: 'cs quiz exam mcq questions' },
    { title: 'Arena — multiplayer', url: 'multiplayer.html', group: 'Pages', kw: 'arena multiplayer room battle race versus friends realtime' },
    { title: 'Leaderboard', url: 'leaderboard.html', group: 'Pages', kw: 'rank xp scores global physics computer top' },
    { title: 'Achievements & streaks', url: 'achievements.html', group: 'Pages', kw: 'badges streak levels xp awards' },
    { title: 'Your profile', url: 'profile.html', group: 'Pages', kw: 'account profile sync export delete data' },
    { title: 'About Nerdlyy', url: 'about.html', group: 'Pages', kw: 'about mission contact credits' },
    { title: 'Privacy policy', url: 'privacy.html', group: 'Pages', kw: 'privacy data gdpr students parents policy' },
    { title: 'Terms of use', url: 'terms.html', group: 'Pages', kw: 'terms conditions use legal' }
  ];

  function norm(s) {
    return String(s == null ? '' : s).toLowerCase();
  }

  /* Build the searchable index from whatever registries this page loaded. */
  function buildIndex() {
    var out = PAGES.map(function (p) {
      return { title: p.title, sub: '', group: p.group, url: p.url, kw: p.kw, weight: 1 };
    });
    try {
      var D = N.data || {};
      Object.keys(D.TOPICS || {}).forEach(function (id) {
        var t = D.TOPICS[id];
        out.push({
          title: (t.num ? t.num + ' ' : '') + (t.name || id),
          sub: t.short || '',
          group: 'Physics lessons', url: t.url || ('topics/' + id + '.html'),
          kw: (t.keywords || []).join(' ') + ' ' + (t.blurb || ''),
          weight: 2
        });
      });
      (D.MODULES || []).forEach(function (m) {
        out.push({ title: 'Chapter ' + m.code + ' — ' + m.name, sub: m.blurb || '', group: 'Physics chapters', url: 'curriculum.html#' + m.id, kw: 'physics chapter unit ' + (m.blurb || ''), weight: 1 });
      });
    } catch (e) { /* no physics data on this page */ }
    try {
      var C = N.csData || {};
      Object.keys(C.TOPICS || {}).forEach(function (id) {
        var t = C.TOPICS[id];
        out.push({
          title: t.name || id,
          sub: t.short || t.blurb || '',
          group: 'CS lessons', url: 'cs-lesson.html?id=' + id,
          kw: (t.keywords || []).join(' ') + ' ' + (t.blurb || '') + ' computer science python lesson',
          weight: 2
        });
      });
      (C.MODULES || []).forEach(function (m) {
        out.push({ title: 'CS Chapter ' + (m.code || '') + ' — ' + (m.name || m.title || m.id), sub: m.blurb || '', group: 'CS chapters', url: 'cs-curriculum.html#' + (m.id || ''), kw: 'computer science chapter python ' + (m.blurb || ''), weight: 1 });
      });
    } catch (e) { /* no CS data on this page */ }
    try {
      (N.csChallenges && N.csChallenges.all || []).forEach(function (c) {
        out.push({
          title: (c.id ? '#' + String(c.id).replace(/^c/, '') + ' ' : '') + (c.title || c.name || c.id),
          sub: (c.difficulty ? c.difficulty + ' · ' : '') + (c.brief || ''),
          group: 'Challenges', url: 'cs-challenge.html?id=' + c.id,
          kw: (c.keywords || []).join(' ') + ' ' + (c.brief || '') + ' ' + (c.difficulty || '') + ' challenge python',
          weight: 2
        });
      });
    } catch (e) { /* no challenges on this page */ }
    try {
      Object.keys(N.flashcards && N.flashcards.decks || {}).forEach(function (k) {
        var d = N.flashcards.decks[k] || {};
        out.push({ title: 'Flashcards — ' + (d.title || d.name || k), sub: (d.cards || []).length + ' cards', group: 'Flashcards', url: 'flashcards.html#' + k, kw: 'flashcards revision deck ' + (d.title || '') + ' ' + k, weight: 1 });
      });
    } catch (e) { /* no flashcards here */ }
    try {
      Object.keys(N.questionBank && N.questionBank.chapters || {}).forEach(function (k) {
        var ch = N.questionBank.chapters[k] || {};
        out.push({ title: 'Practice — ' + (ch.title || ch.name || k), sub: (ch.questions || ch.items || []).length + ' questions', group: 'Practice', url: 'practice.html#' + k, kw: 'practice exam questions chapter ' + (ch.title || '') + ' ' + k, weight: 1 });
      });
    } catch (e) { /* no question bank here */ }
    return out;
  }

  var _index = null;
  function index() {
    if (!_index) _index = buildIndex();
    return _index;
  }
  function invalidate() { _index = null; }

  /* ---------- scoring (pure — unit-tested) ---------- */

  function scoreEntry(entry, tokens) {
    var title = norm(entry.title);
    var kw = norm(entry.kw);
    var sub = norm(entry.sub);
    var total = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tk = tokens[i];
      if (!tk) continue;
      var best = 0;
      if (title.indexOf(tk) === 0) best = Math.max(best, 30);
      if (new RegExp('\\b' + tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(title)) best = Math.max(best, 22);
      if (title.indexOf(tk) !== -1) best = Math.max(best, 14);
      if (kw && kw.indexOf(tk) !== -1) best = Math.max(best, kw.indexOf(tk) === 0 ? 18 : 10);
      if (sub && sub.indexOf(tk) !== -1) best = Math.max(best, 6);
      if (!best) return 0;                       /* AND semantics — every token must hit */
      total += best;
    }
    return tokens.length ? total * (entry.weight || 1) : 0;
  }

  /* query('kinematics box') → [{title, sub, group, url, score, html}] */
  function query(q, limit) {
    limit = limit || 14;
    var tokens = norm(q).split(/\s+/).filter(Boolean).slice(0, 6);
    if (!tokens.length) return [];
    var rows = index().map(function (e) {
      var s = scoreEntry(e, tokens);
      return s > 0 ? { entry: e, s: s } : null;
    }).filter(Boolean);
    rows.sort(function (a, b) { return b.s - a.s || a.entry.title.localeCompare(b.entry.title); });
    return rows.slice(0, limit).map(function (r) {
      var e = r.entry;
      return {
        title: e.title, sub: e.sub, group: e.group, url: e.url, score: r.s,
        html: highlight(e.title, tokens)
      };
    });
  }

  function highlight(title, tokens) {
    var safe = esc(title);
    var first = tokens[0];
    if (!first) return safe;
    var re = new RegExp('(' + first.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i');
    return safe.replace(re, '<mark>$1</mark>');
  }

  /* ---------- overlay UI ---------- */

  var ui = { overlay: null, input: null, list: null, sel: -1, flat: [] };

  function ensureOverlay() {
    if (ui.overlay) return;
    var ov = document.createElement('div');
    ov.className = 'search-overlay';
    ov.hidden = true;
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Search Nerdlyy');
    ov.innerHTML =
      '<div class="search-panel">' +
        '<div class="search-head">' +
          '<span class="search-glass" aria-hidden="true">⌕</span>' +
          '<input id="site-search-input" type="search" placeholder="Search lessons, challenges, labs, pages…" ' +
            'autocomplete="off" spellcheck="false" aria-label="Search Nerdlyy">' +
          '<kbd>Esc</kbd>' +
        '</div>' +
        '<div class="search-list" id="site-search-list" role="listbox" aria-label="Search results"></div>' +
        '<div class="search-foot">↑↓ to move · Enter to open · Esc to close</div>' +
      '</div>';
    document.body.appendChild(ov);
    ui.overlay = ov;
    ui.input = ov.querySelector('input');
    ui.list = ov.querySelector('.search-list');

    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ui.input.addEventListener('input', function () { render(ui.input.value); });
    ui.input.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); go(); }
    });
  }

  function render(q) {
    var res = query(q);
    ui.flat = res;
    ui.sel = res.length ? 0 : -1;
    if (!String(q || '').trim()) {
      ui.list.innerHTML = '<p class="search-empty">Type to search ' + index().length + '+ lessons, challenges, labs and pages…</p>';
      return;
    }
    if (!res.length) {
      ui.list.innerHTML = '<p class="search-empty">Nothing found for “' + esc(q) + '”. Try fewer words — or ask the AI Teacher.</p>';
      return;
    }
    var root = document.body.getAttribute('data-root') || '';
    var lastGroup = null;
    var html = '';
    res.forEach(function (r, i) {
      if (r.group !== lastGroup) {
        html += '<div class="search-group">' + esc(r.group) + '</div>';
        lastGroup = r.group;
      }
      html +=
        '<a class="search-item' + (i === ui.sel ? ' sel' : '') + '" role="option" aria-selected="' + (i === ui.sel) + '" href="' + root + r.url + '" data-i="' + i + '">' +
          '<span class="si-title">' + r.html + '</span>' +
          (r.sub ? '<span class="si-sub">' + esc(r.sub.slice(0, 90)) + '</span>' : '') +
          '<span class="si-go" aria-hidden="true">→</span>' +
        '</a>';
    });
    ui.list.innerHTML = html;
    ui.list.querySelectorAll('.search-item').forEach(function (a) {
      a.addEventListener('click', function () { close(); });   /* href navigates */
    });
    var selEl = ui.list.querySelector('.search-item.sel');
    if (selEl) selEl.scrollIntoView({ block: 'nearest' });
  }

  function move(d) {
    if (!ui.flat.length) return;
    ui.sel = (ui.sel + d + ui.flat.length) % ui.flat.length;
    ui.list.querySelectorAll('.search-item').forEach(function (a, i) {
      a.classList.toggle('sel', i === ui.sel);
      a.setAttribute('aria-selected', i === ui.sel ? 'true' : 'false');
    });
    var selEl = ui.list.querySelector('.search-item.sel');
    if (selEl) selEl.scrollIntoView({ block: 'nearest' });
  }

  function go() {
    var r = ui.flat[ui.sel];
    if (!r) return;
    close();
    var root = document.body.getAttribute('data-root') || '';
    window.location.assign(root + r.url);
  }

  function open() {
    ensureOverlay();
    ui.overlay.hidden = false;
    document.body.style.overflow = 'hidden';
    ui.input.value = '';
    render('');
    setTimeout(function () { ui.input.focus(); }, 0);
  }
  function close() {
    if (!ui.overlay) return;
    ui.overlay.hidden = true;
    document.body.style.overflow = '';
  }
  function toggle() {
    if (!ui.overlay || ui.overlay.hidden) open();
    else close();
  }

  /* ---------- header button + shortcuts ---------- */

  function addHeaderButton() {
    var nav = document.querySelector('#site-header .main-nav');
    if (!nav || document.getElementById('nav-search-btn')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nav-search';
    b.id = 'nav-search-btn';
    b.setAttribute('aria-label', 'Search Nerdlyy (Ctrl+K)');
    b.title = 'Search Nerdlyy (Ctrl+K)';
    /* v5 — icon-only in the header: the “Ctrl K” kbd pill made the menu row
       overflow on laptops (the user-visible horizontal drag). The shortcut
       still lives in the tooltip, the palette and the home-page pill. */
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>';
    b.addEventListener('click', open);
    var anchor = nav.querySelector('.nav-auth');
    if (anchor) nav.insertBefore(b, anchor); else nav.appendChild(b);
    wireHomePill();
  }

  /* v5 — home-page search pill: Ctrl+K is discoverable on the landing page
     itself (a real search field that just opens the palette) instead of a
     row of extra buttons in the top menu. */
  function wireHomePill() {
    var pill = document.getElementById('home-search-open');
    if (!pill || pill.getAttribute('data-wired')) return;
    pill.setAttribute('data-wired', '1');
    pill.addEventListener('click', open);
  }

  function bindShortcuts() {
    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        toggle();
        return;
      }
      if (e.key === '/' && !typing && !(ui.overlay && !ui.overlay.hidden)) {
        e.preventDefault();
        open();
      }
      if (e.key === 'Escape' && ui.overlay && !ui.overlay.hidden) close();
    });
  }

  function boot() {
    /* nav.js renders the header on DOMContentLoaded (its listener registered
       first, so its render has run by the time ours fires). Retry briefly
       for pages with unusual script orders. */
    var tries = 0;
    (function place() {
      addHeaderButton();
      if (!document.getElementById('nav-search-btn') && ++tries < 20) setTimeout(place, 250);
    })();
    bindShortcuts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  N.search = { query: query, open: open, close: close, toggle: toggle, invalidate: invalidate, _score: scoreEntry };
})(window.NERDLYY = window.NERDLYY || {});
