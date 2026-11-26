/* Nerdlyy — Quark Combination Builder lab app. Click quark chips to fill
   the assembly slots (baryon q q q / meson q q̄); the physics engine keeps
   the live charge tally, the colour bookkeeping, the verdict and the
   challenge checklist. Click-driven — every state change repaints. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.quarkBuilder, K = N.labkit;
  var LAB = 'quark-builder';

  /* Slot colours: baryon slots carry red / green / blue; an antiquark in a
     slot is drawn in the matching ANTIcolour (anti-red is cyan, anti-green
     magenta, anti-blue yellow). Colour is a quantum label, not a position. */
  var SLOT_COLOR = [
    { fill: '#D94F38', soft: 'rgba(217,79,56,.14)', anti: '#0E9AA7', antiSoft: 'rgba(14,154,167,.14)', label: 'red', antiLabel: 'anti-red' },
    { fill: '#1E9E7B', soft: 'rgba(30,158,123,.14)', anti: '#C2559D', antiSoft: 'rgba(194,85,157,.14)', label: 'green', antiLabel: 'anti-green' },
    { fill: '#3D6DB5', soft: 'rgba(61,109,181,.14)', anti: '#C98A1E', antiSoft: 'rgba(201,138,30,.16)', label: 'blue', antiLabel: 'anti-blue' }
  ];

  var BADGE = {
    empty: 'badge-dim', fractional: 'badge-plan', composition: 'badge-plan',
    unstable: 'badge-plan', named: 'badge-ok', unnamed: 'badge-info'
  };
  var BADGE_TXT = {
    empty: 'empty table', fractional: 'fractional charge', composition: 'wrong assembly',
    unstable: 'unstable resonance', named: 'valid hadron', unnamed: 'valid, unlisted'
  };

  var S = { mode: 'baryon', slots: [null, null, null], selected: null };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'chip-menu', 'slot-row', 'btn-baryon', 'btn-meson', 'clear-btn',
      'charge-big', 'charge-sum', 'm-thirds', 'm-integer', 'm-color', 'verdict', 'hadron-name',
      'hadron-note', 'challenge-list', 'challenge-count', 'predict-input', 'predict-btn',
      'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildChips();
    buildChallenges();

    if (G['btn-baryon']) G['btn-baryon'].addEventListener('click', function () { setMode('baryon'); });
    if (G['btn-meson']) G['btn-meson'].addEventListener('click', function () { setMode('meson'); });
    if (G['clear-btn']) G['clear-btn'].addEventListener('click', function () {
      S.slots = emptySlots();
      S.selected = null;
      markChips();
      U.toast('Assembly table cleared.', 'info');
      update();
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        /* (+2 thirds for u) + (+1 third for d-bar) = 3 thirds = +1 e */
        var thirds = P.chargeThirds(['u', 'd-bar']);
        return {
          actual: thirds / 3, unit: 'e', digits: 1,
          note: 'u brings +\u2154 e; d\u0304 is the antiquark of the \u2212\u2153 e down quark, so it brings +\u2153 e: ' +
            '(+2 + 1)/3 = +1 e. Build it in meson mode \u2014 you have just predicted the \u03c0\u207a, the lightest meson.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
    window.addEventListener('resize', draw);
    setMode('baryon');
  });

  /* ---------------- state helpers ---------------- */

  function capacity() { return S.mode === 'baryon' ? 3 : 2; }
  function emptySlots() { var a = []; for (var i = 0; i < capacity(); i++) a.push(null); return a; }

  function setMode(m) {
    S.mode = m;
    S.slots = emptySlots();
    if (G['btn-baryon']) G['btn-baryon'].className = 'btn btn-sm ' + (m === 'baryon' ? 'btn-primary' : 'btn-ghost');
    if (G['btn-meson']) G['btn-meson'].className = 'btn btn-sm ' + (m === 'meson' ? 'btn-primary' : 'btn-ghost');
    buildSlots();
    update();
  }

  /* ---------------- chips + slots ---------------- */

  function buildChips() {
    if (!G['chip-menu']) return;
    G['chip-menu'].innerHTML = '';
    P.chipMenu().forEach(function (c) {
      var chip = U.el('div', {
        'class': 'qb-chip' + (c.anti ? ' anti' : ''),
        'data-id': c.id, role: 'button', tabindex: '0',
        'aria-label': (c.anti ? 'antiquark ' : 'quark ') + c.name + ', charge ' + P.chargeLabel(c.q),
        title: (c.anti ? 'anti' : '') + c.name + ' \u00b7 ' + P.chargeLabel(c.q)
      }, '<b>' + U.esc(c.sym) + '</b><span>' + P.chargeLabel(c.q) + '</span>');
      chip.addEventListener('click', function () { armChip(c.id); });
      chip.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); armChip(c.id); }
      });
      G['chip-menu'].appendChild(chip);
    });
  }

  function markChips() {
    if (!G['chip-menu']) return;
    U.$$('.qb-chip', G['chip-menu']).forEach(function (el) {
      el.classList.toggle('armed', el.getAttribute('data-id') === S.selected);
    });
  }

  function armChip(id) {
    S.selected = id;
    markChips();
    var i = S.slots.indexOf(null);
    if (i >= 0) {
      S.slots[i] = id;
      update();
    } else {
      update();
      U.toast('All slots are filled \u2014 click a slot to replace it, or clear the table.', 'info');
    }
  }

  function buildSlots() {
    if (!G['slot-row']) return;
    G['slot-row'].innerHTML = '';
    S.slots.forEach(function (id, i) {
      var slot = U.el('div', {
        'class': 'qb-slot', 'data-i': i, role: 'button', tabindex: '0',
        'aria-label': 'assembly slot ' + (i + 1) + (id ? ': ' + P.chip(id).name : ', empty')
      });
      slot.addEventListener('click', function () { tapSlot(i); });
      slot.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapSlot(i); }
      });
      G['slot-row'].appendChild(slot);
    });
    paintSlots();
  }

  function tapSlot(i) {
    if (S.selected) {
      if (S.slots[i] === S.selected) S.slots[i] = null;   /* armed chip on itself: pop it out */
      else S.slots[i] = S.selected;                        /* place / replace */
    } else if (S.slots[i]) {
      S.slots[i] = null;                                   /* nothing armed: remove the chip */
    } else {
      U.toast('Pick a quark chip from the menu first \u2014 it fills the first empty slot.', 'info');
      return;
    }
    update();
  }

  function paintSlots() {
    if (!G['slot-row']) return;
    var kids = G['slot-row'].children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i], id = S.slots[i], col = SLOT_COLOR[i];
      if (id) {
        var c = P.chip(id);
        el.className = 'qb-slot filled';
        el.style.borderColor = c.anti ? col.anti : col.fill;
        el.style.background = c.anti ? col.antiSoft : col.soft;
        el.innerHTML = '<b>' + U.esc(c.sym) + '</b><span class="chg">' + P.chargeLabel(c.q) + '</span>' +
          '<span class="col" style="color:' + (c.anti ? col.anti : col.fill) + '">' + (c.anti ? col.antiLabel : col.label) + '</span>';
        el.setAttribute('aria-label', 'slot ' + (i + 1) + ': ' + c.name + ', ' + P.chargeLabel(c.q));
      } else {
        el.className = 'qb-slot';
        el.style.borderColor = '';
        el.style.background = '';
        el.innerHTML = '<span class="empty">empty</span>';
        el.setAttribute('aria-label', 'assembly slot ' + (i + 1) + ', empty');
      }
    }
  }

  /* ---------------- charge tally + verdict ---------------- */

  /** "+2/3 + 2/3 − 1/3 = +1 e" (plain text; unicode minus for display). */
  function arithmetic() {
    var chips = (S.slots || []).filter(function (id) { return P.chip(id); }).map(function (id) { return P.chip(id); });
    if (!chips.length) return 'no chips on the table yet';
    var parts = chips.map(function (c) { return P.chargeLabel(c.q).replace(/ e$/, ''); });
    var expr = parts.map(function (lab, i) {
      var neg = lab.charAt(0) === '-' || lab.charAt(0) === '\u2212';
      var body = neg ? lab.slice(1) : (lab.charAt(0) === '+' ? lab.slice(1) : lab);
      return (i === 0 ? (neg ? '\u2212' : '+') : (neg ? ' \u2212 ' : ' + ')) + body;
    }).join('');
    return expr + ' = ' + P.chargeLabel(P.chargeThirds(S.slots));
  }

  function update() {
    paintSlots();
    markChips();
    var cls = P.classify(S.slots);
    var v = P.verdict(S.slots);
    var h = P.identify(S.slots);

    if (G['charge-big']) G['charge-big'].textContent = P.chargeLabel(cls.chargeThirds);
    if (G['charge-sum']) G['charge-sum'].textContent = arithmetic();
    if (G['m-thirds']) G['m-thirds'].textContent = String(cls.chargeThirds);
    if (G['m-integer']) {
      G['m-integer'].textContent = cls.filled === 0 ? '\u2014'
        : (cls.integerCharge ? 'yes \u2014 free particle allowed' : 'no \u2014 fractional, confined');
    }
    if (G['m-color']) {
      G['m-color'].textContent = cls.filled === 0 ? '\u2014'
        : cls.colorNeutral
          ? (cls.type === 'meson' ? 'yes \u2014 colour + anticolour' : (cls.type === 'antibaryon' ? 'yes \u2014 three anticolours' : 'yes \u2014 red + green + blue'))
          : 'not yet \u2014 ' + (S.mode === 'baryon' ? 'fill all three slots' : 'fill both slots');
    }

    if (G['verdict']) {
      var color = v.status === 'fractional' ? '#C0392B' : v.status === 'named' ? '#1E9E7B' : 'inherit';
      G['verdict'].innerHTML =
        '<p style="margin:0 0 6px"><span class="badge ' + (BADGE[v.status] || 'badge-dim') + '">' +
        (BADGE_TXT[v.status] || v.status) + '</span></p>' +
        '<h4 style="margin:0 0 4px;font-size:1.02rem;color:' + color + '">' + U.esc(v.title) + '</h4>' +
        '<p class="small" style="margin:0">' + U.esc(v.text) + '</p>';
    }
    if (G['hadron-name']) G['hadron-name'].textContent = h ? h.name : '\u2014';
    if (G['hadron-note']) G['hadron-note'].textContent = h ? h.note
      : (cls.filled ? 'No entry in the hadron table for this combination.' : 'Fill the slots to identify the assembly.');

    refreshChallenges();

    if (G['sim-badge']) {
      var filled = S.slots.filter(function (x) { return x; }).length;
      G['sim-badge'].textContent = (S.mode === 'baryon' ? 'baryon q q q' : 'meson q q\u0304') +
        ' \u00b7 ' + filled + '/' + capacity() + ' slots' +
        (h ? ' \u00b7 ' + h.name.split(' (')[0] : (v.status !== 'empty' ? ' \u00b7 ' + BADGE_TXT[v.status] : ''));
    }
    draw();
  }

  /* ---------------- challenges ---------------- */

  function buildChallenges() {
    if (!G['challenge-list']) return;
    G['challenge-list'].innerHTML = '';
    P.CHALLENGES.forEach(function (ch) {
      var row = U.el('div', {
        'class': 'qb-chal', 'data-id': ch.id, role: 'button', tabindex: '0',
        'aria-label': ch.label + ' \u2014 tap to prepare ' + (ch.target.length === 3 ? 'baryon' : 'meson') + ' mode'
      });
      row.addEventListener('click', function () { prep(ch); });
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); prep(ch); }
      });
      G['challenge-list'].appendChild(row);
    });
  }

  function prep(ch) {
    setMode(ch.target.length === 3 ? 'baryon' : 'meson');
    U.toast((ch.target.length === 3 ? 'Baryon mode ready' : 'Meson mode ready') +
      ' \u2014 ' + ch.label.toLowerCase() + ': ' + ch.hint + '.', 'info');
  }

  function refreshChallenges() {
    if (!G['challenge-list']) return;
    var done = 0;
    U.$$('.qb-chal', G['challenge-list']).forEach(function (row) {
      var ch = null;
      P.CHALLENGES.forEach(function (c) { if (c.id === row.getAttribute('data-id')) ch = c; });
      if (!ch) return;
      /* mode guard: a challenge only counts in its own slot capacity
         (challengeDone itself is a pure multiset test) */
      var ok = S.slots.length === ch.target.length && P.challengeDone(ch, S.slots);
      if (ok) done++;
      row.className = 'qb-chal' + (ok ? ' done' : '');
      row.innerHTML = '<span class="mark">' + (ok ? U.icon('check') : U.icon('target')) + '</span>' +
        '<div style="min-width:0"><div class="lbl">' + U.esc(ch.label) + '</div>' +
        '<div class="tiny muted">' + U.esc(ch.hint) + '</div></div>';
      row.setAttribute('aria-label', ch.label + (ok ? ' \u2014 built' : ' \u2014 ' + ch.hint));
    });
    if (G['challenge-count']) G['challenge-count'].textContent = done + ' of ' + P.CHALLENGES.length + ' built';
  }

  /* ---------------- canvas ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var cls = P.classify(S.slots);
    var v = P.verdict(S.slots);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#3E4F6D';
    ctx.font = '700 11px Segoe UI, sans-serif';
    ctx.fillText(S.mode === 'baryon'
      ? 'BARYON ASSEMBLY \u00b7 q q q \u00b7 one quark of each colour'
      : 'MESON ASSEMBLY \u00b7 q q\u0304 \u00b7 colour + matching anticolour', W / 2, 52);

    /* slot positions: triangle for baryons, pair for mesons */
    var R = Math.max(28, Math.min(46, W / 12));
    var cy = H * 0.47;
    var pts = S.mode === 'baryon'
      ? [{ x: W / 2, y: cy - R * 0.85 }, { x: W / 2 - R * 1.5, y: cy + R * 0.9 }, { x: W / 2 + R * 1.5, y: cy + R * 0.9 }]
      : [{ x: W / 2 - R * 1.35, y: cy }, { x: W / 2 + R * 1.35, y: cy }];

    /* gluon springs between every pair of filled slots */
    var filledIdx = [];
    S.slots.forEach(function (id, i) { if (id) filledIdx.push(i); });
    ctx.strokeStyle = 'rgba(255,107,80,.5)';
    ctx.lineWidth = 2.2;
    for (var a = 0; a < filledIdx.length; a++) {
      for (var b = a + 1; b < filledIdx.length; b++) coil(ctx, pts[filledIdx[a]], pts[filledIdx[b]]);
    }

    /* colour-neutral halo around the whole assembly */
    if (cls.colorNeutral) {
      var hx = 0, hy = 0;
      pts.forEach(function (p) { hx += p.x; hy += p.y; });
      hx /= pts.length; hy /= pts.length;
      ctx.beginPath();
      ctx.arc(hx, hy, R * 2.35, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(30,158,123,.55)';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#1E9E7B';
      ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.fillText('colour-neutral', hx, hy + R * 2.35 + 16);
    }

    /* the slots themselves */
    pts.forEach(function (pt, i) {
      var col = SLOT_COLOR[i];
      var id = S.slots[i];
      if (!id) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, R, 0, Math.PI * 2);
        ctx.setLineDash([5, 5]);
        ctx.strokeStyle = '#C9D2DE';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#4A5A75';
        ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.fillText('slot ' + (i + 1), pt.x, pt.y + 3.5);
        return;
      }
      var c = P.chip(id);
      var colr = c.anti ? col.anti : col.fill;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, R, 0, Math.PI * 2);
      ctx.fillStyle = c.anti ? col.antiSoft : col.soft;
      ctx.fill();
      ctx.strokeStyle = colr;
      ctx.lineWidth = 3;
      ctx.stroke();
      if (c.anti) {                                  /* antiquark: dashed inner ring */
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, R - 7, 0, Math.PI * 2);
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#172747';
      ctx.font = '700 ' + Math.round(R * 0.62) + 'px ui-monospace, monospace';
      ctx.fillText(c.sym, pt.x, pt.y + R * 0.22);
      ctx.fillStyle = '#3E4F6D';
      ctx.font = '600 11.5px ui-monospace, monospace';
      ctx.fillText(P.chargeLabel(c.q), pt.x, pt.y + R + 15);
      ctx.fillStyle = colr;
      ctx.font = '700 9.5px Segoe UI, sans-serif';
      ctx.fillText(c.anti ? col.antiLabel : col.label, pt.x, pt.y - R - 8);
    });

    /* charge box along the bottom */
    var bw = Math.min(300, W - 40);
    var bx = W / 2 - bw / 2, by = H - 64;
    roundRect(ctx, bx, by, bw, 46, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#C9D2DE';
    if (cls.filled && cls.integerCharge) ctx.strokeStyle = '#1E9E7B';
    if (cls.filled && !cls.integerCharge) ctx.strokeStyle = '#C0392B';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = cls.filled && !cls.integerCharge ? '#C0392B' : '#172747';
    ctx.font = '800 21px ui-monospace, monospace';
    ctx.fillText('Q = ' + P.chargeLabel(cls.chargeThirds), W / 2, by + 24);
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText(arithmetic(), W / 2, by + 39);

    /* fractional warning strip */
    if (v.status === 'fractional') {
      ctx.fillStyle = '#C0392B';
      ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.fillText('fractional charge \u2014 confined, cannot exist free', W / 2, by - 10);
    }
  }

  /* springy "gluon string" between two points */
  function coil(ctx, a, b) {
    var turns = 7, n = 56;
    var dx = b.x - a.x, dy = b.y - a.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var nx = -dy / len, ny = dx / len;
    ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var t = i / n;
      var off = Math.sin(t * Math.PI * 2 * turns) * 5 * Math.sin(t * Math.PI);
      var x = a.x + dx * t + nx * off;
      var y = a.y + dy * t + ny * off;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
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
      title: 'Quark combinations — check your understanding',
      questions: [
        {
          q: 'A meson is built from a strange quark and an anti-up quark (s + ū). Adding the charges, the total is',
          options: ['+1 e', '0', '−1 e', '−⅓ e'],
          answer: 2,
          explain: 's brings −⅓ e and ū (antiquark of the +⅔ e up quark) brings −⅔ e: the sum is −1 e — a whole number of e, as every free particle must carry. The combination is the K⁻ meson; build it in meson mode to watch the verdict name it.'
        },
        {
          q: 'A baryon must contain one red, one green and one blue quark because',
          options: [
            'the three colours cancel to "white" — only colour-neutral states are ever observed free',
            'quarks of the same colour repel each other electrically',
            'blue quarks are heavier than red or green ones',
            'colour is just another word for the three generations'
          ],
          answer: 0,
          explain: 'Colour is the strong-interaction charge. A free particle must show no net colour: red + green + blue cancels for a baryon, and colour + matching anticolour cancels for a meson. Watch the dashed mint halo appear in the lab the moment an assembly turns colour-neutral.'
        },
        {
          q: 'The combination u + u + u has charge +2 e — the arithmetic allows it — yet no stable uuu particle exists. Why?',
          options: [
            'charges larger than +1 e are forbidden in nature',
            'uuu can only form the Δ⁺⁺ resonance, which decays in about 10⁻²³ s into p + π⁺',
            'the up quark is too light to bind to another up quark',
            'three quarks of the same flavour violate charge conservation'
          ],
          answer: 1,
          explain: 'Integer charge is necessary but not sufficient. uuu does exist — as the Δ⁺⁺ resonance (≈1232 MeV) — but a heavier state with the same quantum numbers as lighter ones decays, and this one decays through the strong interaction in roughly 10⁻²³ s into a proton and a π⁺. The lab verdict marks it "valid charge, but unstable".'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
