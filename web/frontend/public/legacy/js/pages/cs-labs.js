/* Nerdlyy CS — challenge catalogue (cs-labs.html).
   219 challenges across six tiers (starter → brutal) and ten modules, with
   search, filters, tier strip, solve badges and XP summary. */
(function (N) {
  'use strict';
  var U = N.utils;

  var TIERS = ['starter', 'easy', 'medium', 'hard', 'extreme', 'brutal'];

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('labs-root');
    if (!root || !N.csChallenges) return;
    var all = N.csChallenges.all;

    var sic = document.getElementById('search-ic'); if (sic) sic.outerHTML = U.icon('search');

    /* head counts */
    var lt = document.getElementById('labs-total');
    if (lt) lt.textContent = String(all.length);

    /* difficulty select with live counts */
    var diffSel = document.getElementById('ch-diff');
    TIERS.forEach(function (t) {
      var n = N.csChallenges.byDifficulty(t).length;
      if (!n) return;
      diffSel.appendChild(U.el('option', { value: t, text: t.charAt(0).toUpperCase() + t.slice(1) + ' (' + n + ')' }));
    });

    /* module select */
    var modSel = document.getElementById('ch-module');
    N.csData.MODULES.forEach(function (m) {
      modSel.appendChild(U.el('option', { value: m.id, text: 'Module ' + m.num + ' — ' + m.name }));
    });

    /* deep links: ?chapter=python-loops / ?difficulty=hard */
    var params = new URLSearchParams(location.search);
    if (params.get('chapter') && N.csData.TOPIC_CHECK !== false) {
      var mods = N.csData.MODULES.filter(function (m) { return m.id === params.get('chapter'); });
      if (mods.length) modSel.value = params.get('chapter');
    }
    if (params.get('difficulty') && TIERS.indexOf(params.get('difficulty')) >= 0) {
      diffSel.value = params.get('difficulty');
    }

    /* tier strip */
    var strip = document.getElementById('tier-strip');
    var solvedMap = function () { return N.progress.get().csChallenges || {}; };

    function tierChip(tier, count) {
      var b = U.el('button', { 'class': 'diff-badge diff-' + tier, type: 'button', style: 'cursor:pointer' });
      b.textContent = tier + ' · ' + count;
      b.addEventListener('click', function () {
        diffSel.value = diffSel.value === tier ? '' : tier;
        render();
      });
      return b;
    }
    TIERS.forEach(function (t) {
      var n = N.csChallenges.byDifficulty(t).length;
      if (n) strip.appendChild(tierChip(t, n));
    });
    var allChip = U.el('button', { 'class': 'diff-badge', type: 'button', style: 'cursor:pointer;border-color:var(--line);color:var(--text-2)' }, 'show all');
    allChip.addEventListener('click', function () { diffSel.value = ''; render(); });
    strip.appendChild(allChip);

    function stateOf(id) {
      var rec = solvedMap()[id];
      if (!rec) return { solved: false, tried: false, attempts: 0 };
      return { solved: !!rec.solved, tried: (rec.attempts || 0) > 0, attempts: rec.attempts || 0 };
    }

    function matches(c, q, diff, mod, status) {
      if (diff && c.difficulty !== diff) return false;
      if (mod && c.chapter !== mod) return false;
      var st = stateOf(c.id);
      if (status === 'solved' && !st.solved) return false;
      if (status === 'todo' && (st.solved || st.tried)) return false;
      if (status === 'tried' && !st.tried) return false;
      if (q) {
        var hay = (c.title + ' ' + c.brief + ' ' + (c.topics || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }

    function render() {
      var q = (document.getElementById('ch-search').value || '').trim().toLowerCase();
      var diff = diffSel.value, mod = modSel.value, status = document.getElementById('ch-status').value;
      root.innerHTML = '';
      var shown = 0, solvedShown = 0;

      /* group by tier when no tier filter is active */
      TIERS.forEach(function (tier) {
        if (diff && tier !== diff) return;
        var list = all.filter(function (c) { return c.difficulty === tier && matches(c, q, '', mod, status); });
        if (!list.length) return;

        var mod0 = N.csData.moduleById(mod);
        var block = U.el('section', { 'class': 'module-block', id: 'tier-' + tier });
        var totalXP = list.reduce(function (n, c) { return n + (c.xp || 0); }, 0);
        block.appendChild(U.el('div', { 'class': 'module-head' },
          '<span class="module-code">' + list[0].num + '</span>' +
          '<span class="diff-badge diff-' + tier + '" style="font-size:.8rem">' + tier + '</span>' +
          '<div><h2 style="text-transform:capitalize">' + tier + ' tier</h2>' +
          '<span class="muted">' + list.length + ' challenge' + (list.length === 1 ? '' : 's') +
          (mod0 ? ' · ' + U.esc(mod0.name) : '') + ' · ' + totalXP + ' XP on the table</span></div>'));

        var grid = U.el('div', { 'class': 'grid-cards' });
        list.forEach(function (c) {
          shown++;
          var st = stateOf(c.id);
          if (st.solved) solvedShown++;
          var m = N.csData.moduleById(c.chapter);
          var card = U.el('a', { 'class': 'card' + (st.solved ? ' card-flagship card-solved' : ''), href: 'cs-challenge.html?id=' + c.id });
          card.innerHTML =
            '<div class="card-top">' +
              '<span class="diff-badge diff-' + c.difficulty + '">' + c.difficulty + '</span>' +
              '<span class="badge badge-dim">+' + c.xp + ' XP</span>' +
              (st.solved ? '<span class="badge badge-ok"><span class="dot"></span>Solved</span>' :
                st.tried ? '<span class="badge badge-plan"><span class="dot"></span>' + st.attempts + ' attempt' + (st.attempts === 1 ? '' : 's') + '</span>' : '') +
            '</div>' +
            '<h3><span class="mono muted small">#' + String(c.num).padStart(3, '0') + '</span> ' + U.esc(c.title) +
              (st.solved ? ' <span class="solved-tick" title="Solved — all tests passed">✓</span>' : '') + '</h3>' +
            '<p class="clamp-2">' + U.esc(c.brief.split('\n')[0]) + '</p>' +
            '<div class="tiny muted" style="margin-top:auto;padding-top:8px">' +
              'Module ' + (m ? m.num : '?') + ' · ' + U.esc(m ? m.name : c.chapter) +
              ' · ' + c.tests.length + ' test' + (c.tests.length === 1 ? '' : 's') +
            '</div>' +
            '<span class="go">' + (st.solved ? 'Solve again' : 'Open the IDE') + ' <span class="ic-slot"></span></span>';
          card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
          grid.appendChild(card);
        });
        block.appendChild(grid);
        root.appendChild(block);
      });

      if (!shown) {
        root.appendChild(U.el('div', { 'class': 'empty-state' },
          '<img class="illus" src="assets/illustrations/empty-library.svg" width="190" height="190" alt="">' +
          '<h3>No challenge matches</h3>' +
          '<p class="small" style="margin:0">Try clearing a filter — or search for something broader like <em>loop</em> or <em>string</em>.</p>'));
      }
      var ls = document.getElementById('labs-solved');
      if (ls) ls.textContent = String(N.progress.csSolvedCount());
    }

    document.getElementById('ch-search').addEventListener('input', render);
    diffSel.addEventListener('change', render);
    modSel.addEventListener('change', render);
    document.getElementById('ch-status').addEventListener('change', render);
    N.progress.onChange(render);
    render();
  });
})(window.NERDLYY = window.NERDLYY || {});
