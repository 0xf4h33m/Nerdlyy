/* Nerdlyy — Particle Zoo Explorer. Drag (or click-then-place) 15 particle
   cards into the hadron, lepton and boson cages with immediate feedback;
   the canvas map fills in with baryon/meson sub-bins and lepton
   generations. A decay-rule checker tests charge, baryon number and
   lepton-number conservation on real and forbidden decays. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.particleZoo, K = N.labkit;
  var LAB = 'particle-zoo';

  var CAGE = {
    hadron: { label: 'Hadrons', color: '#1E9E7B', hint: 'quark composites: baryons (qqq) and mesons (qq\u0304)' },
    lepton: { label: 'Leptons', color: '#5B8DEF', hint: 'elementary: e, \u03bc, \u03c4 and their neutrinos' },
    boson:  { label: 'Bosons', color: '#FF6B50', hint: 'force carriers: \u03b3, W\u00b1, Z\u2070, g' }
  };

  var S = {
    placed: {},              /* id -> cage */
    selected: null,
    score: { right: 0, wrong: 0 }
  };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'tray', 'cages', 'm-sorted', 'm-right', 'm-wrong', 'redeal',
     'decay-sel', 'decay-books', 'decay-verdict', 'decay-story',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildCages();
    dealCards();
    if (G['redeal']) G['redeal'].addEventListener('click', function () {
      S.placed = {}; S.selected = null; S.score = { right: 0, wrong: 0 };
      dealCards(); updateReadouts(); draw();
      U.toast('The zoo is re-shuffled \u2014 deal again.', 'info');
    });

    if (G['decay-sel']) {
      G['decay-sel'].innerHTML = P.DECAYS.map(function (d) {
        return '<option value="' + d.id + '">' + d.eq + '</option>';
      }).join('');
      G['decay-sel'].addEventListener('change', function () { renderDecay(G['decay-sel'].value); });
      renderDecay(P.DECAYS[0].id);
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.counts().lepton, unit: 'leptons', digits: 0,
          note: 'The lepton cage holds the electron, muon and tau plus their three neutrinos \u2014 six particles in three generations. The hadron cage gets five cards (proton, neutron, \u03c0\u207a, \u03c0\u207b, K\u207a) and the boson cage four (\u03b3, W, Z, g): 6 + 5 + 4 = 15.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
    window.addEventListener('resize', draw);
    updateReadouts();
    draw();
  });

  /* ---------------- card tray + cages ---------------- */

  function dealCards() {
    if (!G['tray']) return;
    G['tray'].innerHTML = '';
    P.sortableIds().forEach(function (id) {
      var p = P.PARTICLES[id];
      var chip = U.el('div', {
        'class': 'pchip', 'data-id': id, draggable: 'true', role: 'button', tabindex: '0',
        title: p.name + ' \u00b7 ' + p.mass + (p.comp ? ' \u00b7 ' + p.comp : '') + ' \u00b7 Q = ' + p.Q + 'e'
      }, '<b>' + p.sym + '</b><span style="font-weight:400;color:var(--text-3)">' + p.name + '</span>');
      chip.addEventListener('dragstart', function (e) {
        if (e.dataTransfer) { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; }
        setSelected(id);
      });
      chip.addEventListener('click', function () { setSelected(S.selected === id ? null : id); });
      chip.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelected(S.selected === id ? null : id); }
      });
      G['tray'].appendChild(chip);
    });
    refreshCageChips();
  }

  function setSelected(id) {
    S.selected = id;
    Array.prototype.forEach.call(document.querySelectorAll('.pchip'), function (c) {
      c.style.outline = c.getAttribute('data-id') === id ? '3px solid #FF6B50' : '';
      c.style.outlineOffset = c.getAttribute('data-id') === id ? '1px' : '';
    });
  }

  function buildCages() {
    if (!G['cages']) return;
    G['cages'].innerHTML = '';
    Object.keys(CAGE).forEach(function (key) {
      var meta = CAGE[key];
      var cage = U.el('div', {
        'class': 'cage', 'data-cage': key,
        style: 'border-color:' + meta.color + '99'
      });
      cage.appendChild(U.el('div', { style: 'font-weight:700;font-size:.82rem;color:' + meta.color },
        meta.label + ' <span style="font-weight:400;color:var(--text-3)" data-count></span>'));
      cage.appendChild(U.el('div', { 'class': 'tiny muted', style: 'margin:2px 0 6px' }, meta.hint));
      var body = U.el('div', { 'class': 'cage-body', style: 'display:flex;flex-wrap:wrap;gap:6px;min-height:44px' });
      cage.appendChild(body);
      cage.addEventListener('dragover', function (e) { e.preventDefault(); cage.style.background = meta.color + '14'; });
      cage.addEventListener('dragleave', function () { cage.style.background = ''; });
      cage.addEventListener('drop', function (e) {
        e.preventDefault(); cage.style.background = '';
        var id = e.dataTransfer ? e.dataTransfer.getData('text/plain') : null;
        if (id) tryPlace(id, key);
      });
      cage.addEventListener('click', function () {
        if (S.selected) tryPlace(S.selected, key);
      });
      G['cages'].appendChild(cage);
    });
  }

  function tryPlace(id, cageKey) {
    if (S.placed[id]) { U.toast('That card is already caged.', 'info'); return; }
    var truth = P.cageOf(id);
    var p = P.PARTICLES[id];
    if (truth === cageKey) {
      S.placed[id] = cageKey;
      S.score.right++;
      setSelected(null);
      refreshCageChips();
      updateReadouts();
      draw();
      var note = p.comp ? ' (' + p.comp + (p.sub === 'baryon' ? ' \u2014 three quarks: a baryon' : ' \u2014 quark + antiquark: a meson') + ')' : '';
      U.toast(p.sym + ' belongs in ' + CAGE[truth].label + note, 'ok');
      var left = P.sortableIds().length - Object.keys(S.placed).length;
      if (left === 0) U.toast('Zoo fully sorted \u2014 every particle caged correctly.', 'ok');
    } else {
      S.score.wrong++;
      updateReadouts();
      var chip = document.querySelector('.pchip[data-id="' + id + '"]');
      if (chip) {
        chip.style.borderColor = '#C0392B';
        chip.style.transform = 'translateX(0)';
        var n = 0, iv = setInterval(function () {
          n++;
          chip.style.transform = 'translateX(' + (n % 2 ? -6 : 6) + 'px)';
          if (n >= 6) { clearInterval(iv); chip.style.transform = ''; chip.style.borderColor = ''; }
        }, 40);
      }
      U.toast(p.sym + ' does not belong in ' + CAGE[cageKey].label + ' \u2014 read the card\u2019s composition.', 'warn');
    }
  }

  function refreshCageChips() {
    Array.prototype.forEach.call(document.querySelectorAll('.cage'), function (cage) {
      var key = cage.getAttribute('data-cage');
      var body = cage.querySelector('.cage-body');
      var count = cage.querySelector('[data-count]');
      body.innerHTML = '';
      var ids = Object.keys(S.placed).filter(function (id) { return S.placed[id] === key; });
      if (count) count.textContent = ids.length ? '\u00b7 ' + ids.length : '';
      ids.forEach(function (id) {
        var p = P.PARTICLES[id];
        var chip = U.el('div', {
          'class': 'pchip', draggable: 'false', title: p.note,
          style: 'border-color:' + CAGE[key].color + ';cursor:default'
        }, '<b>' + p.sym + '</b>');
        body.appendChild(chip);
      });
    });
    /* dim tray chips that are placed */
    Array.prototype.forEach.call(document.querySelectorAll('#tray .pchip'), function (c) {
      var placed = !!S.placed[c.getAttribute('data-id')];
      c.style.display = placed ? 'none' : '';
    });
  }

  /* ---------------- decay checker ---------------- */

  function renderDecay(id) {
    var d = P.DECAYS.find(function (x) { return x.id === id; });
    if (!d || !G['decay-books']) return;
    var r = P.checkDecay(d.before, d.after);
    G['decay-books'].innerHTML =
      '<table class="data"><thead><tr><th class="txt">conservation law</th><th>before</th><th>after</th><th>verdict</th></tr></thead><tbody>' +
      r.laws.map(function (l) {
        return '<tr><td class="txt">' + l.label + '</td><td>' + l.before + '</td><td>' + l.after + '</td>' +
          '<td style="color:' + (l.ok ? 'var(--ok,#1E9E7B)' : 'var(--err,#C0392B)') + ';font-weight:700">' + (l.ok ? 'balanced' : 'broken') + '</td></tr>';
      }).join('') + '</tbody></table>';
    if (G['decay-verdict']) {
      G['decay-verdict'].innerHTML = r.allowed
        ? '<span class="badge badge-ok">Allowed \u2014 every book balances</span>'
        : '<span class="badge badge-plan">Forbidden \u2014 ' + r.violations.join('; ') + '</span>';
    }
    if (G['decay-story']) G['decay-story'].textContent = d.story;
  }

  /* ---------------- readouts + canvas ---------------- */

  function updateReadouts() {
    var total = P.sortableIds().length;
    var sorted = Object.keys(S.placed).length;
    if (G['m-sorted']) {
      G['m-sorted'].innerHTML = sorted + ' <span class="unit">of ' + total + '</span>';
      G['m-right'].innerHTML = S.score.right + ' <span class="unit">correct drops</span>';
      G['m-wrong'].innerHTML = S.score.wrong + ' <span class="unit">mis-cages</span>';
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = sorted === total
        ? 'Zoo sorted \u2014 ' + sorted + ' of ' + total + ' particles caged'
        : sorted + ' of ' + total + ' sorted \u00b7 ' + (S.selected ? 'card selected \u2014 tap a cage' : 'drag a card or tap card then cage');
    }
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var pad = 12;
    var trayH = 64;
    var mapH = H - trayH - 10;

    /* three territories */
    var cols = [
      { key: 'hadron', w: 0.40, title: 'HADRONS', sub: ['baryons qqq', 'mesons qq\u0304'] },
      { key: 'lepton', w: 0.33, title: 'LEPTONS', sub: ['gen 1', 'gen 2', 'gen 3'] },
      { key: 'boson', w: 0.27, title: 'BOSONS', sub: ['mediators'] }
    ];
    var x = pad;
    ctx.font = '700 11px Segoe UI, sans-serif';
    cols.forEach(function (col) {
      var cw = (W - 2 * pad) * col.w;
      ctx.strokeStyle = CAGE[col.key].color + '66';
      ctx.lineWidth = 2;
      roundRect(ctx, x, 4, cw, mapH - 4, 10);
      ctx.stroke();
      ctx.fillStyle = CAGE[col.key].color;
      ctx.textAlign = 'center';
      ctx.fillText(col.title, x + cw / 2, 20);

      /* occupants */
      var ids = Object.keys(S.placed).filter(function (id) { return S.placed[id] === col.key; });
      ids.forEach(function (id, i) {
        var p = P.PARTICLES[id];
        var row = subBin(col, p);
        var slotX = x + 14 + (i % 6) * ((cw - 24) / 6);
        var slotY = 34 + row * 46 + Math.floor(i / 6) * 20;
        ctx.beginPath();
        ctx.arc(slotX + 10, slotY + 8, 10, 0, Math.PI * 2);
        ctx.fillStyle = CAGE[col.key].color + '22';
        ctx.fill();
        ctx.strokeStyle = CAGE[col.key].color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#172747';
        ctx.font = '700 9.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(p.sym.replace('_', ''), slotX + 10, slotY + 11.5);
        ctx.font = '8.5px Segoe UI, sans-serif';
        ctx.fillStyle = '#3E4F6D';
        ctx.fillText(p.name.split(' ')[0].slice(0, 8), slotX + 10, slotY + 27);
      });

      /* sub-bin labels */
      ctx.font = '600 9.5px ui-monospace, monospace';
      ctx.fillStyle = '#4A5A75';
      ctx.textAlign = 'left';
      col.sub.forEach(function (s, i) {
        ctx.fillText(s, x + 10, 36 + i * 46);
      });

      x += cw + 6;
    });

    /* tray of the unsorted */
    ctx.strokeStyle = '#DDD6C8';
    ctx.lineWidth = 1.5;
    roundRect(ctx, pad, mapH + 4, W - 2 * pad, trayH, 8);
    ctx.stroke();
    ctx.font = '600 10px Segoe UI, sans-serif';
    ctx.fillStyle = '#4A5A75'; ctx.textAlign = 'left';
    ctx.fillText('waiting room', pad + 8, mapH + 18);
    var unsorted = P.sortableIds().filter(function (id) { return !S.placed[id]; });
    unsorted.forEach(function (id, i) {
      var p = P.PARTICLES[id];
      var ux = pad + 12 + (i % 12) * ((W - 2 * pad - 20) / 12);
      var uy = mapH + 28 + Math.floor(i / 12) * 22;
      ctx.beginPath();
      ctx.arc(ux + 9, uy + 6, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#EFEAE0'; ctx.fill();
      ctx.strokeStyle = '#B9C2CF'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#3E4F6D';
      ctx.font = '700 9px ui-monospace, monospace'; ctx.textAlign = 'center';
      ctx.fillText(p.sym.replace('_', ''), ux + 9, uy + 9);
    });
  }

  function subBin(col, p) {
    if (col.key === 'hadron') return p.sub === 'baryon' ? 0 : 1;
    if (col.key === 'lepton') return Math.max(0, (p.gen || 1) - 1);
    return 0;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Classifying particles — check your understanding',
      questions: [
        {
          q: 'The proton and the pion are both hadrons. The difference is',
          options: ['the proton is elementary, the pion is composite', 'the proton is a baryon (three quarks, uud); the pion is a meson (quark + antiquark)', 'the pion feels the weak force but the proton does not', 'hadrons are all baryons'],
          answer: 1,
          explain: 'Hadrons are quark composites, and they come in exactly two families: baryons (qqq, half-integer spin, baryon number +1) like the proton and neutron, and mesons (qq\u0304, integer spin, baryon number 0) like the pions and kaons.'
        },
        {
          q: 'In beta-minus decay, n \u2192 p + e\u207b + \u03bd\u0304_e, lepton number is conserved because',
          options: ['the electron and the antineutrino carry lepton numbers +1 and \u22121, summing to zero', 'lepton number is not conserved in beta decay', 'the proton carries lepton number +1', 'the neutron carries lepton number \u22121'],
          answer: 0,
          explain: 'The neutron starts with zero lepton number. The electron brings +1 and the electron-antineutrino \u22121: the books balance at zero. Check the decay bench in the lab \u2014 remove the antineutrino and the electron lepton number column breaks immediately.'
        },
        {
          q: 'Which cage does the W boson belong in, and why?',
          options: ['hadron \u2014 it is heavy', 'lepton \u2014 it participates in beta decay', 'boson \u2014 it is the weak force\u2019s mediator, a fundamental particle with integer spin', 'it switches cages depending on its charge'],
          answer: 2,
          explain: 'The W\u00b1 is one of the four gauge bosons (\u03b3, W\u00b1, Z\u2070, g): elementary, integer spin, force carrier. Being heavy (80.4 GeV/c\u00b2) does not make it a hadron \u2014 hadrons are defined by quark content, not mass.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* chip styling injected once (this lab only; no shared CSS touched) */
  var style = document.createElement('style');
  style.textContent = '.pchip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border:1.5px solid #D9D2C2;' +
    'border-radius:9px;background:#fff;font:600 .86rem var(--font,Segoe UI,sans-serif);color:var(--text,#172747);' +
    'cursor:grab;user-select:none}.pchip:active{cursor:grabbing}' +
    '.cage{flex:1;min-width:150px;border:2px dashed #D9D2C2;border-radius:12px;padding:10px;background:transparent;' +
    'transition:background .15s,border-color .15s}.pchip b{font-family:var(--mono,monospace)}';
  document.head.appendChild(style);
})(window.NERDLYY = window.NERDLYY || {});
