/* Nerdlyy — Binding Energy Lab: mass-defect workbench. Pick nuclides from
   the table, watch Δm = Z m_p + N m_n − M_nucleus turn into E_B = Δm c²,
   and grow the B/A-versus-A curve point by point until the iron peak
   appears — with the fusion and fission energy arrows. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.bindingEnergy, K = N.labkit;
  var LAB = 'binding-energy';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var S = { picked: [], reveal: false, current: null, t: 0, running: false };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'table-body', 'reveal-btn', 'm-name', 'm-parts', 'm-mnuc', 'm-dm', 'm-e', 'm-ba',
     'm-dir', 'm-peak', 'run', 'pause', 'reset', 'predict-input', 'predict-btn', 'predict-result',
     'quiz-box', 'complete-btn', 'sim-badge', 'pick-count'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    buildTable();
    pick(18);   /* start with iron-56 selected */

    if (G['reveal-btn']) G['reveal-btn'].addEventListener('click', function () {
      S.reveal = !S.reveal;
      G['reveal-btn'].textContent = S.reveal ? 'Hide the full curve' : 'Reveal all 26 nuclides';
      draw();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt / 2.6;                 /* 2.6 s extraction animation */
        if (S.t >= 1) { S.t = 1; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { S.running = false; btns.set('done'); }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.current == null) { U.toast('Pick a nuclide from the table first.', 'warn'); return; }
        S.t = 0; S.running = true; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0;
        S.picked = []; S.current = null;
        refresh(); btns.set('idle');
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var he4 = P.analyseById(2);
        return {
          actual: he4.E, unit: 'MeV', digits: 1,
          note: 'Δm = 2 m_p + 2 m_n − M_nucleus = 2(1.00727647) + 2(1.00866492) − (4.00260325 − 2×0.00054858) = 0.03038 u, ' +
            'so E_B = 0.03038 × 931.5 MeV = 28.3 MeV — the energy released when an alpha particle first forms.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Binding energy — check your understanding',
        questions: [
          {
            q: 'A helium-4 nucleus weighs 0.0304 u less than its two protons and two neutrons. The missing mass',
            options: ['violates conservation of mass and is a measurement error', 'left as binding energy when the nucleus formed: E = Δmc²', 'is carried away by orbiting electrons', 'only exists while the nucleus moves fast'],
            answer: 1,
            explain: 'When nucleons bind, the system releases energy, and by E = Δmc² the bound nucleus must weigh less: Δm = 0.0304 u × 931.5 MeV/u ≈ 28.3 MeV of binding. Mass is conserved only when you count energy as mass.'
          },
          {
            q: 'Fusion of light nuclei releases energy, and so does fission of heavy nuclei. Both work because',
            options: ['any nuclear change releases energy', 'both move products up the B/A curve toward the iron peak', 'fusion destroys mass while fission creates it', 'heavy nuclei are held by gravity'],
            answer: 1,
            explain: 'Only "uphill toward iron" pays. Light nuclei (B/A rising steeply from 1–7 MeV) gain binding per nucleon when merged; heavy ones (B/A falling after A ≈ 62) gain it when split. Iron-group nuclei sit at the top (≈ 8.79 MeV per nucleon) and offer neither route.'
          },
          {
            q: 'Uranium-238 has B/A = 7.57 MeV. It splits into two fragments with B/A ≈ 8.5 MeV. Roughly how much energy is released per fission?',
            options: ['about 0.9 MeV', 'about 9 MeV', 'about 220 MeV', 'about 1800 MeV'],
            answer: 2,
            explain: 'Each of the 238 nucleons gains ≈ 8.5 − 7.57 = 0.93 MeV of binding, so the total is 0.93 × 238 ≈ 220 MeV — released as fragment kinetic energy, neutron kinetic energy and gamma rays. Compare with chemistry: burning one carbon atom releases about 5 eV, fifty million times less.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  function buildTable() {
    if (!G['table-body']) return;
    G['table-body'].innerHTML = P.NUCLIDES.map(function (n) {
      var r = P.analyseById(n.id);
      return '<tr data-id="' + n.id + '" tabindex="0" role="button" aria-label="select ' + r.name + '">' +
        '<td class="txt">' + r.name + '</td><td>' + r.Z + '</td><td>' + r.N + '</td><td>' + r.A + '</td>' +
        '<td>' + U.fmt(r.BA, 2) + '</td></tr>';
    }).join('');
    Array.prototype.forEach.call(G['table-body'].querySelectorAll('tr'), function (tr) {
      function pickRow() { pick(parseInt(tr.getAttribute('data-id'), 10)); }
      tr.addEventListener('click', pickRow);
      tr.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickRow(); } });
    });
  }

  function pick(id) {
    if (S.picked.indexOf(id) < 0) S.picked.push(id);
    S.current = id;
    S.t = 0;
    loop && loop.stop();
    S.running = false;
    refresh();
  }

  function refresh() {
    var r = S.current != null ? P.analyseById(S.current) : null;
    if (G['m-name']) {
      if (!r) {
        ['m-name', 'm-parts', 'm-mnuc', 'm-dm', 'm-e', 'm-ba', 'm-dir', 'm-peak'].forEach(function (k) { G[k].textContent = '\u2014'; });
        G['pick-count'].textContent = '0 nuclides compared';
      } else {
        var pk = P.peak();
        var dir = r.A < 50 ? 'light \u2192 fusion fuel'
          : r.A > 62 ? 'heavy \u2192 fission fuel'
          : 'at the peak \u2014 no energy meal left';
        G['m-name'].textContent = r.name;
        G['m-parts'].innerHTML = U.fmt(r.partsMass, 5) + ' <span class="unit">u</span>';
        G['m-mnuc'].innerHTML = U.fmt(r.M_nucleus, 5) + ' <span class="unit">u</span>';
        G['m-dm'].innerHTML = U.fmt(r.dm, 5) + ' <span class="unit">u</span>';
        G['m-e'].innerHTML = U.fmt(r.E, 1) + ' <span class="unit">MeV</span>';
        G['m-ba'].innerHTML = U.fmt(r.BA, 3) + ' <span class="unit">MeV/nucleon</span>';
        G['m-dir'].textContent = dir;
        G['m-peak'].innerHTML = U.fmt(P.energyToPeak(r.id), 1) + ' <span class="unit">MeV</span>';
        G['pick-count'].textContent = S.picked.length + (S.picked.length === 1 ? ' nuclide compared' : ' nuclides compared');
      }
    }
    if (G['table-body']) {
      Array.prototype.forEach.call(G['table-body'].querySelectorAll('tr'), function (tr) {
        var on = S.picked.indexOf(parseInt(tr.getAttribute('data-id'), 10)) >= 0;
        var cur = parseInt(tr.getAttribute('data-id'), 10) === S.current;
        tr.style.background = cur ? 'rgba(255,107,80,.14)' : on ? 'rgba(157,217,199,.18)' : '';
      });
    }
    draw();
  }

  /* ---------------- B/A versus A chart ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var aMax = 250, baMax = 9.6;
    var padL = 52, padB = 40, padT = 16, padR = 18;
    var pw = W - padL - padR, ph = H - padT - padB;
    function X(a) { return padL + a / aMax * pw; }
    function Y(b) { return padT + ph - b / baMax * ph; }

    /* grid + axes */
    ctx.font = '10.5px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75';
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var a = 0; a <= aMax; a += 50) {
      ctx.beginPath(); ctx.moveTo(X(a), padT); ctx.lineTo(X(a), padT + ph); ctx.stroke();
      ctx.fillText(String(a), X(a), padT + ph + 8);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var b = 0; b <= 9; b += 1) {
      ctx.beginPath(); ctx.moveTo(padL, Y(b)); ctx.lineTo(padL + pw, Y(b)); ctx.stroke();
      ctx.fillText(String(b), padL - 8, Y(b));
    }
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('mass number A \u2192', padL + pw / 2, H - 6);
    ctx.save(); ctx.translate(13, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('binding energy per nucleon B/A (MeV)', 0, 0); ctx.restore();

    /* faint full curve on request */
    if (S.reveal) {
      var all = P.curve();
      ctx.fillStyle = 'rgba(23,39,71,.30)';
      all.forEach(function (r) {
        ctx.beginPath(); ctx.arc(X(r.A), Y(r.BA), 2.4, 0, Math.PI * 2); ctx.fill();
      });
    }

    /* iron-56 marker line */
    var fe = P.analyseById(18);
    ctx.strokeStyle = 'rgba(255,107,80,.45)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(X(fe.A), Y(fe.BA)); ctx.lineTo(X(fe.A), padT + ph); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#D94F38'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('iron-56 peak \u00b7 B/A = 8.79 MeV', X(fe.A), padT + ph - 14);

    /* the student's picked points, joined in A order */
    var pts = S.picked.map(function (id) { return P.analyseById(id); }).sort(function (p, q) { return p.A - q.A; });
    if (pts.length > 1) {
      ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach(function (p, i) {
        if (i === 0) ctx.moveTo(X(p.A), Y(p.BA)); else ctx.lineTo(X(p.A), Y(p.BA));
      });
      ctx.stroke();
    }
    pts.forEach(function (p) {
      var cur = p.id === S.current;
      ctx.fillStyle = '#FF6B50';
      ctx.beginPath(); ctx.arc(X(p.A), Y(p.BA), cur ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      if (cur) {
        ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(X(p.A), Y(p.BA), 9, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#172747'; ctx.font = '600 11px ui-monospace, monospace';
        ctx.textAlign = p.A > 190 ? 'right' : 'left';
        ctx.fillText(p.name, X(p.A) + (p.A > 190 ? -13 : 13), Y(p.BA) - 10);
      }
    });

    /* fusion / fission extraction arrows */
    arrow(ctx, X(6), Y(5.2), X(42), Y(8.35), '#1E9E7B', 'fusion climbs');
    arrow(ctx, X(238), Y(7.45), X(170), Y(8.45), '#5B8DEF', 'fission slides down');

    /* extraction animation: marker glides to the peak, energy adds up */
    if (S.current != null && S.t > 0) {
      var r0 = P.analyseById(S.current);
      var pk = P.peak();
      var mx = X(r0.A + (pk.A - r0.A) * S.t), my = Y(r0.BA + (pk.BA - r0.BA) * S.t);
      ctx.fillStyle = '#172747';
      ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(X(r0.A), Y(r0.BA)); ctx.lineTo(mx, my); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#172747'; ctx.font = '600 11.5px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText('energy extractable: ' + U.fmt(P.energyToPeak(S.current) * S.t, 0) + ' MeV', mx + 10, my + 16);
    }

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.current != null ? P.analyseById(S.current).name + ' \u00b7 B/A = ' + U.fmt(P.analyseById(S.current).BA, 2) + ' MeV \u00b7 ' : '') +
        S.picked.length + ' compared' + (S.reveal ? ' \u00b7 full curve shown' : '') + (S.running ? ' \u00b7 extracting\u2026' : '');
    }
  }

  function arrow(ctx, x0, y0, x1, y1, color, label) {
    var ang = Math.atan2(y1 - y0, x1 - x0);
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - 9 * Math.cos(ang - 0.42), y1 - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x1 - 9 * Math.cos(ang + 0.42), y1 - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    ctx.font = '600 10.5px Segoe UI, sans-serif';
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    ctx.textAlign = 'center';
    ctx.fillText(label, mx, my - 8);
  }
})(window.NERDLYY = window.NERDLYY || {});
