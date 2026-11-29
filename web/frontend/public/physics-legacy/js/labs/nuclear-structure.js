/* Nerdlyy — Nuclear Structure Lab: N/Z sandbox. Add protons and neutrons,
   watch the nuclide move on the N–Z stability map, read its radius
   R = 1.2 A^(1/3) fm and its verdict (stable / beta- / beta+ / alpha). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.nuclearStructure, K = N.labkit;
  var LAB = 'nuclear-structure';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var VERDICT = {
    'stable': { label: 'Stable', color: '#1E9E7B' },
    'beta-minus': { label: '\u03b2\u207b emitter', color: '#FF6B50' },
    'beta-plus': { label: '\u03b2\u207a / EC emitter', color: '#5B8DEF' },
    'alpha': { label: '\u03b1 emitter', color: '#B07E00' }
  };

  var S = { Z: 6, N: 8, t: 0, running: false };
  var G = {}, loop, bandPts = null;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'chart-canvas', 'Z-val', 'Nn-val', 'iso-row', 'iso-cap',
     'm-nuclide', 'm-ratio', 'm-radius', 'm-rho', 'm-rhom', 'm-verdict', 'verdict-note',
     'run', 'pause', 'reset', 'predict-input', 'predict-btn', 'predict-result',
     'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('Z', function (v) { S.Z = Math.round(v); refresh(); }, function (v) { return 'Z = ' + Math.round(v) + ' protons'; });
    K.bindSlider('Nn', function (v) { S.N = Math.round(v); refresh(); }, function (v) { return 'N = ' + Math.round(v) + ' neutrons'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { S.t += dt; return true; },
      draw: draw
    });

    var btns = K.runButtons({
      onRun: function () { S.running = true; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else { S.running = true; loop.start(); }
        btns.set(S.running ? 'running' : 'paused'); draw();
      },
      onReset: function () {
        loop.stop(); S.running = false; S.t = 0;
        setNuclide(6, 6);
        syncSliders();
        btns.set('idle'); refresh();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var R = P.radius(238);
        return {
          actual: R, unit: 'fm', digits: 2,
          note: 'R = 1.2 \u00d7 A^(1/3) fm with A = 238: 238^(1/3) = 6.197, so R = 1.2 \u00d7 6.197 = 7.44 fm. ' +
            'Even the heaviest natural nucleus is under 10 fm across \u2014 about 10 000 times smaller than the atom itself.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Nuclear structure — check your understanding',
        questions: [
          {
            q: 'Carbon-14 and carbon-12 are both carbon because they have the same number of',
            options: ['neutrons', 'protons', 'nucleons', 'electrons is impossible \u2014 they differ there too'],
            answer: 1,
            explain: 'Isotopes share Z (6 protons \u2192 element = carbon) and differ in N: carbon-12 has 6 neutrons, carbon-14 has 8. That extra pair of neutrons pushes N/Z to 1.33, above the light-nucleus band, so carbon-14 beta-decays while carbon-12 is stable.'
          },
          {
            q: 'Using R = 1.2 A^(1/3) fm, the radius of a nucleus with A = 8 is how many times the radius of a proton-sized nucleus (A = 1)?',
            options: ['8 times', '4 times', '2 times', 'the same'],
            answer: 2,
            explain: 'R scales as the cube root of A, and 8 = 2\u00b3, so cube-root(8) = 2: the radius exactly doubles while the volume (and nucleon count) grows 8-fold. Check it in the sandbox: R(4) = 1.9 fm, R(32) = 3.8 fm.'
          },
          {
            q: 'The density of nuclear matter is the same for every nucleus, roughly 2.3 \u00d7 10\u00b9\u2077 kg/m\u00b3, because',
            options: ['all nuclei have the same radius', 'volume grows in proportion to the number of nucleons (R \u221d A^(1/3))', 'protons and neutrons have exactly equal masses', 'the strong force cancels gravity inside nuclei'],
            answer: 1,
            explain: 'V = (4/3)\u03c0R\u00b3 with R \u221d A^(1/3) gives V \u221d A, so A/V \u2014 the density \u2014 is a constant 0.138 nucleons/fm\u00b3. A teaspoon of that matter would weigh about a billion tonnes.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    setNuclide(6, 8);
    syncSliders();
    refresh();
  });

  function setNuclide(Z, Nn) {
    S.Z = Math.round(U.clamp(Z, 0, 92));
    S.N = Math.round(U.clamp(Nn, 0, 150));
  }

  function syncSliders() {
    ['Z', 'Nn'].forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) { sl.value = String(id === 'Z' ? S.Z : S.N); if (sl.oninput !== null) sl.dispatchEvent(new Event('input')); }
    });
  }

  function refresh() {
    var v = P.verdict(S.Z, S.N);
    var A = S.Z + S.N;
    var n = P.notation(S.Z, S.N);
    var R = P.radius(A);

    if (G['m-nuclide']) {
      G['m-nuclide'].innerHTML = n.A + '<sup>' + n.Z + '</sup>' + n.sym +
        ' <span class="unit">(A = ' + A + ' = ' + S.Z + 'p + ' + S.N + 'n)</span>';
      G['m-ratio'].innerHTML = S.Z > 0 ? U.fmt(S.N / S.Z, 3) : ' \u2014';
      G['m-radius'].innerHTML = A > 0 ? U.fmt(R, 3) + ' <span class="unit">fm</span>' : '\u2014';
      G['m-rho'].innerHTML = A > 0 ? U.fmt(P.nucleonDensity(), 3) + ' <span class="unit">nucleons/fm\u00b3</span>' : '\u2014';
      G['m-rhom'].innerHTML = U.sci(P.massDensity(), 2) + ' <span class="unit">kg/m\u00b3</span>';
    }
    if (G['m-verdict'] && v) {
      var meta = VERDICT[v.verdict];
      G['m-verdict'].innerHTML = '<span style="color:' + meta.color + ';font-weight:700">' + meta.label + '</span>';
      G['verdict-note'].textContent = v.note;
    } else if (G['m-verdict']) {
      G['m-verdict'].textContent = '\u2014';
      G['verdict-note'].textContent = 'Add protons or neutrons to build a nuclide.';
    }
    buildIsotopeStrip();
    draw();
  }

  function buildIsotopeStrip() {
    if (!G['iso-row']) return;
    var iso = P.isotopes(S.Z);
    G['iso-cap'].textContent = iso.length
      ? 'Isotopes of ' + P.symbol(S.Z) + ' in the table (same Z = ' + S.Z + ', different N) \u2014 tap to load one:'
      : 'No tabulated isotopes for Z = ' + S.Z + ' \u2014 the verdict falls back to the liquid-drop model.';
    G['iso-row'].innerHTML = iso.map(function (i) {
      var meta = VERDICT[i.verdict];
      var cur = i.N === S.N;
      return '<button class="btn ' + (cur ? 'btn-ink' : 'btn-ghost') + ' btn-sm" type="button" data-n="' + i.N + '" ' +
        'style="' + (cur ? '' : 'border-color:' + meta.color + '66') + '" title="' + meta.label + '">' +
        '<sup>' + i.A + '</sup>' + P.symbol(S.Z) +
        '<span style="font-size:.68rem;color:' + meta.color + ';margin-left:5px">' + meta.label.replace(' emitter', '') + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(G['iso-row'].querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () {
        setNuclide(S.Z, parseInt(b.getAttribute('data-n'), 10));
        syncSliders();
        refresh();
      });
    });
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    drawNucleus();
    drawMap();
  }

  function drawNucleus() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, H = F.h;
    ctx.clearRect(0, 0, F.w, H);
    var A = S.Z + S.N;
    var cx = F.w / 2, cy = H / 2;
    var scale = Math.min(26, (Math.min(F.w, H) / 2 - 46) / 7.44);   // px per fm, U-238 must fit

    if (A < 1) {
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 13px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('Add protons or neutrons with the sliders', cx, cy);
      return;
    }
    var Rpx = Math.max(14, P.radius(A) * scale);

    /* sunflower packing, deterministic shuffle of proton/neutron order */
    var order = [], i;
    for (i = 0; i < A; i++) order.push(i);
    var rng = seeded(7 + A * 13);
    for (i = A - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var tmp = order[i]; order[i] = order[j]; order[j] = tmp; }
    var nucleonR = Math.max(3, Rpx / Math.sqrt(A) * 0.72);

    for (i = 0; i < A; i++) {
      var idx = order[i];
      var isProton = idx < S.Z;
      var rr = Rpx * Math.sqrt((i + 0.5) / A);
      var th = i * 2.39996;
      /* gentle jiggle when running */
      var jx = 0, jy = 0;
      if (S.running) {
        var ph = idx * 1.7;
        jx = nucleonR * 0.16 * Math.sin(S.t * 2.1 + ph);
        jy = nucleonR * 0.16 * Math.cos(S.t * 1.7 + ph * 1.3);
      }
      var px = cx + rr * Math.cos(th) + jx, py = cy + rr * Math.sin(th) + jy;
      ctx.beginPath();
      ctx.arc(px, py, nucleonR, 0, Math.PI * 2);
      ctx.fillStyle = isProton ? '#FF6B50' : '#8DB5F4';
      ctx.fill();
      ctx.strokeStyle = 'rgba(23,39,71,.25)'; ctx.lineWidth = 1;
      ctx.stroke();
    }

    /* radius arrow + label */
    var ex = cx + Rpx * Math.cos(-0.62), ey = cy + Rpx * Math.sin(-0.62);
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#172747'; ctx.font = '600 12px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('R = ' + U.fmt(P.radius(A), 2) + ' fm', ex + 6, ey - 4);

    /* scale bar: 5 fm */
    var bx = 18, by = H - 22;
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 5 * scale, by); ctx.stroke();
    [bx, bx + 5 * scale].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, by - 4); ctx.lineTo(x, by + 4); ctx.stroke();
    });
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('5 fm', bx + 5 * scale + 8, by + 4);

    /* legend */
    ctx.textAlign = 'right'; ctx.font = '11.5px Segoe UI, sans-serif';
    ctx.fillStyle = '#FF6B50'; ctx.beginPath(); ctx.arc(F.w - 96, 20, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3E4F6D'; ctx.fillText('proton \u00d7' + S.Z, F.w - 14, 24);
    ctx.fillStyle = '#8DB5F4'; ctx.beginPath(); ctx.arc(F.w - 96, 38, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3E4F6D'; ctx.fillText('neutron \u00d7' + S.N, F.w - 14, 42);

    if (G['sim-badge']) {
      var n = P.notation(S.Z, S.N);
      var v = P.verdict(S.Z, S.N);
      G['sim-badge'].textContent = n.A + n.sym + ' \u00b7 Z = ' + S.Z + ', N = ' + S.N +
        ' \u00b7 N/Z = ' + (S.Z > 0 ? U.fmt(S.N / S.Z, 2) : '\u2014') +
        (v ? ' \u00b7 ' + VERDICT[v.verdict].label : '') + (S.running ? ' \u00b7 jiggling' : '');
    }
  }

  function drawMap() {
    var cv = G['chart-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var zMax = 94, nMax = 152;
    var padL = 40, padB = 30, padT = 10, padR = 12;
    var pw = W - padL - padR, ph = H - padT - padB;
    function X(z) { return padL + z / zMax * pw; }
    function Y(n) { return padT + ph - n / nMax * ph; }

    /* alpha region beyond the band: Z >= 84 or A >= 210 */
    ctx.fillStyle = 'rgba(255,107,80,.10)';
    ctx.fillRect(X(84), padT, X(zMax) - X(84), ph);
    for (var zz = 84; zz <= zMax; zz += 2) {
      var nn = Math.max(0, 210 - zz);
      if (nn <= nMax) ctx.fillRect(X(zz), Y(nn), X(zMax) - X(zz), Y(0) - Y(nn));
    }
    ctx.fillStyle = '#B07E00'; ctx.font = '600 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.save();
    ctx.translate(X(85), Y(120));
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('\u03b1-emitter territory', -60, 0);
    ctx.restore();

    /* N = Z diagonal */
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(zMax), Y(zMax)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('N = Z', X(46), Y(50) - 4);

    /* stability band */
    if (!bandPts) bandPts = P.stableBand(92, 150);
    ctx.fillStyle = 'rgba(30,158,123,.55)';
    bandPts.forEach(function (p) {
      if (p[0] > zMax || p[1] > nMax) return;
      var s = Math.max(2, pw / zMax * 0.8);
      ctx.fillRect(X(p[0]) - s / 2, Y(p[1]) - s / 2, s, s);
    });

    /* axes + ticks */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, Y(0)); ctx.lineTo(W - padR, Y(0)); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    [0, 20, 40, 60, 80].forEach(function (t) { ctx.fillText(String(t), X(t), Y(0) + 14); });
    ctx.textAlign = 'right';
    [0, 50, 100, 150].forEach(function (t) { ctx.fillText(String(t), padL - 6, Y(t) + 3); });
    ctx.textAlign = 'center'; ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10.5px Segoe UI, sans-serif';
    ctx.fillText('protons Z \u2192', padL + pw / 2, H - 2);
    ctx.save(); ctx.translate(10, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.fillText('neutrons N \u2192', 0, 0); ctx.restore();

    /* current nuclide */
    var inRange = S.Z <= zMax && S.N <= nMax;
    if (inRange) {
      var px = X(S.Z), py = Y(S.N);
      ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.setLineDash([2, 3]); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(padL, py); ctx.lineTo(px, py); ctx.moveTo(px, Y(0)); ctx.lineTo(px, py); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#172747';
      ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(px, py, 8.5, 0, Math.PI * 2); ctx.stroke();
      var n = P.notation(S.Z, S.N);
      ctx.fillStyle = '#172747'; ctx.font = '600 11.5px ui-monospace, monospace'; ctx.textAlign = 'left';
      ctx.fillText(n.A + n.sym, px + 12, py - 8);
    }
  }

  function seeded(s) {
    var a = s >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
})(window.NERDLYY = window.NERDLYY || {});
