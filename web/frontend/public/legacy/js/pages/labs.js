/* Nerdlyy — laboratory catalogue page. */
(function (N) {
  'use strict';
  var U = N.utils;

  document.addEventListener('DOMContentLoaded', function () {
    var grid = document.getElementById('labs-grid');
    if (!grid || !N.data) return;
    var sic = document.getElementById('search-ic'); if (sic) sic.outerHTML = U.icon('search');
    var hic = document.getElementById('honesty-ic'); if (hic) hic.outerHTML = U.icon('check');
    var search = document.getElementById('lab-search');
    var type = document.getElementById('lab-type');

    // live counts in the page head (replaces stale static copy)
    if (N.data.LABS) {
      var all = Object.keys(N.data.LABS);
      var d3 = all.filter(function (id) { return N.data.LABS[id].flagship; }).length;
      var totalEl = document.getElementById('labs-total');
      var noteEl = document.getElementById('labs-3d-note');
      if (totalEl) totalEl.textContent = String(all.length);
      if (noteEl) noteEl.textContent = d3 + ' fully 3D laboratories';
    }

    function render() {
      var q = (search.value || '').trim().toLowerCase();
      var t = type.value;
      grid.innerHTML = '';
      Object.keys(N.data.LABS).forEach(function (id) {
        var L = N.data.LABS[id];
        if (t === '3d' && !L.flagship) return;
        if (t === '2d' && L.flagship) return;
        if (q && (L.name + ' ' + L.short + ' ' + L.summary).toLowerCase().indexOf(q) < 0) return;

        var done = N.progress.isLabComplete(id);
        var chapter = null;
        N.data.MODULES.forEach(function (m) { if (m.id === L.module) chapter = m; });
        var card = U.el('a', { 'class': 'card' + (L.flagship ? ' card-flagship' : ''), href: L.url });
        card.innerHTML =
          '<div class="card-top">' +
            (L.flagship ? '<span class="badge badge-flag">FLAGSHIP · 3D</span>' : '<span class="badge badge-info">' + U.esc(L.sims || 'Interactive') + '</span>') +
            (L.supplemental ? '<span class="badge badge-plan">Supplemental</span>' : (chapter ? '<span class="badge badge-dim">Ch ' + chapter.num + '</span>' : '')) +
            (done ? '<span class="badge badge-ok"><span class="dot"></span>Completed</span>' : '') +
          '</div>' +
          '<h3>' + U.esc(L.name) + '</h3>' +
          '<p class="clamp-2">' + U.esc(L.short) + '</p>' +
          '<span class="go">Enter lab <span class="ic-slot"></span></span>';
        card.querySelector('.ic-slot').outerHTML = U.icon('arrow');
        grid.appendChild(card);
      });
      if (!grid.children.length) {
        grid.appendChild(U.el('div', { 'class': 'empty-state', style: 'grid-column:1/-1' },
          '<img class="illus" src="assets/illustrations/empty-library.svg" width="190" height="190" alt="">' +
          '<h3>No experiments found</h3>' +
          '<p class="small" style="margin:0">Try “motion”, “energy”, “lens” or “circuit”.</p>'));
      }
    }

    search.addEventListener('input', render);
    type.addEventListener('change', render);
    N.progress.onChange(render);
    render();
    /* admin-managed description overrides (site_settings.blurbs) */
    if (N.siteSettings) {
      N.siteSettings.blurbOverrides().then(function (o) {
        if (!o) return;
        Object.keys(N.data.LABS).forEach(function (id) {
          var v = o['lab:' + id];
          if (typeof v === 'string' && v.trim()) N.data.LABS[id].short = v.trim().slice(0, 140);
        });
        render();
      });
    }
  });
})(window.NERDLYY = window.NERDLYY || {});
