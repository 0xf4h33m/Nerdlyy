/* Nerdlyy — curriculum explorer: search, filters, module blocks, progress badges. */
(function (N) {
  'use strict';
  var U = N.utils;
  /* Chapter icons use the shared physics asset pack. */
  var MODULE_ICON = { 1: 'mathematics', 2: 'physics', 3: 'physics', 4: 'physics', 5: 'chemistry', 6: 'chemistry', 7: 'physics', 8: 'physics', 9: 'physics', 10: 'physics', 11: 'physics', 12: 'physics' };

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('curriculum-root');
    if (!root || !N.data) return;

    var search = document.getElementById('topic-search');
    var moduleSel = document.getElementById('module-filter');
    var labSel = document.getElementById('lab-filter');

    // icon placeholders
    var sic = document.getElementById('search-ic'); if (sic) sic.outerHTML = U.icon('search');
    var nic = document.getElementById('note-ic'); if (nic) nic.outerHTML = U.icon('info');

    // chapter filter options
    N.data.MODULES.forEach(function (m) {
      moduleSel.appendChild(U.el('option', { value: m.id, text: 'Chapter ' + m.num + ' — ' + m.name }));
    });

    function matches(t, q, mod, lab) {
      if (mod && t.module !== mod) return false;
      if (lab === 'lab' && !(t.experiments && t.experiments.length)) return false;
      if (lab === 'lesson' && t.experiments && t.experiments.length) return false;
      if (q) {
        var hay = (t.name + ' ' + t.short + ' ' + (t.keywords || []).join(' ')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }

    function render() {
      var q = (search.value || '').trim().toLowerCase();
      var mod = moduleSel.value, lab = labSel.value;
      root.innerHTML = '';
      var shown = 0;
      var shownLabs = 0;

      N.data.MODULES.forEach(function (m) {
        var topics = N.data.topicsByModule(m.id).filter(function (t) { return matches(t, q, mod, lab); });
        if (!topics.length) return;

        var block = U.el('section', { 'class': 'module-block', id: 'module-' + m.id });
        var allTopics = N.data.topicsByModule(m.id);
        var nLabs = allTopics.reduce(function (n, t) { return n + (t.experiments || []).length; }, 0);
        block.appendChild(U.el('div', { 'class': 'module-head' },
          '<span class="module-code">' + m.num + '</span>' +
          '<img class="module-icon" src="assets/icons/subject-' + (MODULE_ICON[m.num] || 'physics') + '.svg" alt="">' +
          '<div><h2>Chapter ' + m.num + ' · ' + U.esc(m.name) + '</h2>' +
          '<span class="muted">' + U.esc(m.blurb) + '</span>' +
          '<div class="tiny" style="margin-top:4px"><span class="badge badge-dim">' + allTopics.length + ' topics</span> <span class="badge badge-ok"><span class="dot"></span>' + nLabs + ' labs</span></div></div>'));

        var grid = U.el('div', { 'class': 'grid-cards' });
        topics.forEach(function (t) {
          shown++;
          var read = N.progress.isTopicRead(t.id);
          var labsList = N.data.labsForTopic(t.id);
          shownLabs += labsList.length;
          var card = U.el('a', { 'class': 'card' + (labsList.some(function (l) { return l.flagship; }) ? ' card-flagship' : ''), href: t.url });
          card.innerHTML =
            '<div class="card-top">' +
              '<span class="badge ' + (labsList.length ? 'badge-ok' : 'badge-plan') + '"><span class="dot"></span>' +
                (labsList.length ? 'Interactive lab' : 'Lesson page') + '</span>' +
              (read ? '<span class="badge badge-info"><span class="dot"></span>Studied</span>' : '') +
            '</div>' +
            '<h3>' + U.esc(t.name) + '</h3>' +
            '<p class="clamp-2">' + U.esc(t.short) + '</p>' +
            (labsList.length
              ? '<div class="tiny" style="margin-top:2px">' + labsList.map(function (l) {
                  return (l.flagship ? '<span class="badge badge-flag">3D</span> ' : '') + U.esc(l.name);
                }).join(' · ') + '</div>'
              : '') +
            '<div class="tiny muted" style="margin-top:auto;padding-top:8px">' +
              (t.prerequisites.length ? 'Prerequisites: ' + t.prerequisites.map(function (p) { return U.esc(N.data.TOPICS[p].name); }).join(', ') : 'Starting point — no prerequisites') +
            '</div>' +
            '<span class="go">Open lesson <span class="ic-slot"></span></span>';
          card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
          grid.appendChild(card);
        });
        block.appendChild(grid);
        root.appendChild(block);
      });

      if (!shown) {
        root.appendChild(U.el('div', { 'class': 'empty-state' },
          '<img class="illus" src="assets/illustrations/empty-library.svg" width="190" height="190" alt="">' +
          '<h3>Nothing found on this shelf</h3>' +
          '<p class="small" style="margin:0">No topics match your search. Try a keyword like <em>projectile</em>, <em>lens</em> or <em>energy</em> — or clear the filters.</p>'));
      }
      var ct = document.getElementById('count-topics'), cl = document.getElementById('count-labs');
      if (ct) ct.textContent = String(shown);
      if (cl) cl.textContent = String(shownLabs);
    }

    search.addEventListener('input', render);
    moduleSel.addEventListener('change', render);
    labSel.addEventListener('change', render);
    N.progress.onChange(render);
    render();
  });
})(window.NERDLYY = window.NERDLYY || {});
