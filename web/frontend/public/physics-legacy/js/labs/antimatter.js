/* Nerdlyy — Antimatter Lab. Collide e- with e+ and watch two 511 keV
   photons fly out back-to-back (momentum arrows drawn), then switch to
   pair production: a photon meeting a nucleus converts if it carries at
   least 2 m_e c^2 = 1.022 MeV. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.antimatter, K = N.labkit;
  var LAB = 'antimatter';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var CORAL = '#FF6B50', BLUE = '#8DB5F4', MINT = '#1E9E7B', INK = '#172747';

  var S = {
    mode: 'annihilate', ke: 0, egamma: 1.5,
    phase: 'idle', running: false, t: 0,
    photons: [], pair: []
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'mode-row', 'ke', 'ke-val', 'eg', 'eg-val', 'ke-field', 'eg-field',
     'run', 'pause', 'reset', 'ann-panel', 'pair-panel', 'pet-text',
     'a-each', 'a-total', 'a-rest', 'a-kin', 'a-p', 'a-v',
     'p-e', 'p-th', 'p-ex', 'p-each', 'p-v', 'p-verdict',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode-row']) {
      Array.prototype.forEach.call(G['mode-row'].querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () { setMode(b.getAttribute('data-mode')); });
      });
    }
    setMode('annihilate');

    K.bindSlider('ke', function (v) { S.ke = v; resetAnim(); }, function (v) { return U.fmt(v, 3) + ' MeV each'; });
    K.bindSlider('eg', function (v) { S.egamma = v; resetAnim(); }, function (v) { return U.fmt(v, 2) + ' MeV'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) { return stepAnim(dt); },
      draw: draw,
      onDone: function () { S.running = false; setBtns('done'); draw(); }
    });

    var btns = K.runButtons({
      onRun: function () { startAnim(); },
      onPause: function () {
        if (S.running) { S.running = false; loop.stop(); }
        else if (S.phase !== 'done' && S.phase !== 'idle') { S.running = true; loop.start(); }
        setBtns(S.running ? 'running' : 'paused');
      },
      onReset: function () { resetAnim(); }
    });
    function setBtns(st) {
      if (G['run']) G['run'].disabled = (st === 'running');
      if (G['pause']) {
        G['pause'].disabled = !(st === 'running' || st === 'paused');
        G['pause'].innerHTML = (st === 'paused' ? 'Resume ' : 'Pause ') + U.icon(st === 'paused' ? 'play' : 'pause');
      }
      if (G['reset']) G['reset'].disabled = (st === 'idle');
    }
    S.setBtns = setBtns;
    setBtns('idle');

    if (G['pet-text'] && P.PET) {
      G['pet-text'].innerHTML = '<strong>Why PET scans work.</strong> ' + P.PET.how +
        ' (' + P.PET.isotope + ', ' + P.PET.halfLifeLabel + ')';
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.THRESHOLD, unit: 'MeV', digits: 3,
          note: 'The photon must pay for two rest masses: 2 m_e c\u00b2 = 2 \u00d7 0.511 MeV = 1.022 MeV. Anything above that becomes kinetic energy of the pair (and a sliver of nucleus recoil); anything below simply passes through matter unchanged by this channel.'
        };
      }
    });

    if (G['quiz-box']) renderQuiz();
    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  /* ---------------- mode + UI state ---------------- */

  function setMode(m) {
    S.mode = m;
    if (G['mode-row']) {
      Array.prototype.forEach.call(G['mode-row'].querySelectorAll('button'), function (b) {
        b.className = 'btn ' + (b.getAttribute('data-mode') === m ? 'btn-ink' : 'btn-ghost') + ' btn-sm';
      });
    }
    if (G['ke-field']) G['ke-field'].style.display = m === 'annihilate' ? '' : 'none';
    if (G['eg-field']) G['eg-field'].style.display = m === 'pair' ? '' : 'none';
    if (G['ann-panel']) G['ann-panel'].style.display = m === 'annihilate' ? '' : 'none';
    if (G['pair-panel']) G['pair-panel'].style.display = m === 'pair' ? '' : 'none';
    resetAnim();
  }

  function resetAnim() {
    if (loop) loop.stop();
    S.phase = 'idle'; S.t = 0; S.running = false; S.photons = []; S.pair = [];
    if (S.setBtns) S.setBtns('idle');
    updateReadouts();
    draw();
  }

  function startAnim() {
    S.t = 0; S.photons = []; S.pair = [];
    S.phase = 'approach';
    S.running = true; loop.start(); S.setBtns('running');
  }

  function stepAnim(dt) {
    S.t += dt;
    var dur = REDUCED ? 0.8 : 1.4;
    if (S.phase === 'approach' && S.t > dur) {
      S.phase = 'flash'; S.t = 0;
      if (S.mode === 'annihilate') {
        var a = P.annihilationPhotons(S.ke);
        S.photons = [
          { dir: 1, E: a.each }, { dir: -1, E: a.each }
        ];
      } else {
        var pp = P.pairProduction(S.egamma);
        if (pp.possible) {
          S.pair = [
            { q: -1, ke: pp.keEach, v: P.betaFromKE(pp.keEach), ang: -0.5 },
            { q: +1, ke: pp.keEach, v: P.betaFromKE(pp.keEach), ang: Math.PI + 0.5 }
          ];
        } else {
          S.phase = 'pass'; S.t = 0;
        }
      }
    } else if (S.phase === 'flash' && S.t > 0.4) {
      S.phase = 'out'; S.t = 0;
    } else if (S.phase === 'out') {
      S.photons.forEach(function (p) { p.x = (p.x || 0) + p.dir * 170 * dt; });
      S.pair.forEach(function (p) {
        p.x = (p.x || 0) + Math.cos(p.ang) * 150 * p.v * dt + Math.cos(p.ang) * 40 * dt;
        p.y = (p.y || 0) + Math.sin(p.ang) * 150 * p.v * dt + Math.sin(p.ang) * 40 * dt;
      });
      if (S.t > (REDUCED ? 1.2 : 2.6)) { S.phase = 'done'; return false; }
    } else if (S.phase === 'pass') {
      if (S.t > (REDUCED ? 1.0 : 2.2)) { S.phase = 'done'; return false; }
    }
    return true;
  }

  function updateReadouts() {
    if (S.mode === 'annihilate') {
      var a = P.annihilationPhotons(S.ke);
      if (G['a-each']) {
        G['a-each'].innerHTML = U.fmt(a.each, 3) + ' <span class="unit">MeV (' + Math.round(a.each * 1000) + ' keV)</span>';
        G['a-total'].innerHTML = U.fmt(a.total, 3) + ' <span class="unit">MeV</span>';
        G['a-rest'].innerHTML = U.fmt(a.restShare, 3) + ' <span class="unit">MeV</span>';
        G['a-kin'].innerHTML = U.fmt(a.keShare, 3) + ' <span class="unit">MeV</span>';
        G['a-p'].innerHTML = U.fmt(a.pEach, 3) + ' <span class="unit">MeV/c each, opposite</span>';
        G['a-v'].innerHTML = U.fmt(P.betaFromKE(S.ke), 3) + ' <span class="unit">c before impact</span>';
      }
    } else {
      var pp = P.pairProduction(S.egamma);
      if (G['p-e']) {
        G['p-e'].innerHTML = U.fmt(S.egamma, 2) + ' <span class="unit">MeV</span>';
        G['p-th'].innerHTML = U.fmt(P.THRESHOLD, 3) + ' <span class="unit">MeV</span>';
        G['p-ex'].innerHTML = pp.possible ? U.fmt(pp.excess, 3) + ' <span class="unit">MeV</span>' : '0 <span class="unit">MeV</span>';
        G['p-each'].innerHTML = pp.possible ? U.fmt(pp.keEach, 3) + ' <span class="unit">MeV</span>' : '\u2014';
        G['p-v'].innerHTML = pp.possible ? U.fmt(P.betaFromKE(pp.keEach), 3) + ' <span class="unit">c</span>' : '\u2014';
        G['p-verdict'].innerHTML = pp.possible
          ? '<span style="color:var(--ok,#1E9E7B);font-weight:700">Possible \u2014 threshold met</span>'
          : '<span style="color:var(--err,#C0392B);font-weight:700">' + pp.reason + '</span>';
        G['p-verdict'].parentNode.className = 'kv ' + (pp.possible ? 'ok' : 'warn');
      }
    }
    if (G['sim-badge']) {
      var txt = S.mode === 'annihilate'
        ? 'e\u207b + e\u207a annihilation \u00b7 ' + U.fmt(S.ke, 2) + ' MeV KE each'
        : 'pair production \u00b7 E\u03b3 = ' + U.fmt(S.egamma, 2) + ' MeV' +
          (P.pairProduction(S.egamma).possible ? '' : ' (below threshold)');
      if (S.phase === 'done') txt += ' \u00b7 finished';
      else if (S.running) txt += ' \u00b7 running';
      G['sim-badge'].textContent = txt;
    }
  }

  /* ---------------- drawing ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    if (S.mode === 'annihilate') drawAnnihilate(ctx, W, H);
    else drawPair(ctx, W, H);
    updateReadouts();
  }

  function wavyPhoton(ctx, x0, y0, x1, y1, color, amp) {
    var dx = x1 - x0, dy = y1 - y0;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len < 2) return;
    var ux = dx / len, uy = dy / len, px = -uy, py = ux;
    ctx.strokeStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath();
    var steps = Math.max(6, Math.round(len / 7));
    for (var i = 0; i <= steps; i++) {
      var f = i / steps;
      var wig = Math.sin(f * Math.PI * 2 * Math.max(2, Math.round(len / 34))) * (amp || 6);
      var x = x0 + dx * f + px * wig, y = y0 + dy * f + py * wig;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    /* arrowhead */
    var hx = x1 - ux * 8, hy = y1 - uy * 8;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(hx + px * 4.5, hy + py * 4.5);
    ctx.lineTo(hx - px * 4.5, hy - py * 4.5);
    ctx.closePath(); ctx.fill();
  }

  function drawParticle(ctx, x, y, label, color, r) {
    ctx.beginPath(); ctx.arc(x, y, r || 11, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(23,39,71,.4)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = color === BLUE ? INK : '#fff';
    ctx.font = '700 11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 0.5);
    ctx.textBaseline = 'alphabetic';
  }

  function momentumArrow(ctx, x, y, dir, len, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * len, y); ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + dir * (len + 6), y);
    ctx.lineTo(x + dir * len, y - 4);
    ctx.lineTo(x + dir * len, y + 4);
    ctx.closePath(); ctx.fill();
  }

  function drawAnnihilate(ctx, W, H) {
    var cy = H * 0.34;
    var cx = W * 0.5;
    var a = P.annihilationPhotons(S.ke);
    var meet = Math.max(90, W * 0.5 - 150);

    ctx.font = '700 12.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK;
    ctx.fillText('e\u207b + e\u207a \u2192 2\u03b3', cx, 18);

    if (S.phase === 'idle' || S.phase === 'approach') {
      var f = S.phase === 'idle' ? 0 : Math.min(1, S.t / (REDUCED ? 0.8 : 1.4));
      var ex = cx - meet * (1 - f), ep = cx + meet * (1 - f);
      drawParticle(ctx, ex, cy, 'e\u207b', CORAL);
      drawParticle(ctx, ep, cy, 'e\u207a', BLUE);
      /* equal and opposite momenta, drawn */
      momentumArrow(ctx, ex, cy + 26, +1, 34, 'rgba(23,39,71,.55)');
      momentumArrow(ctx, ep, cy + 26, -1, 34, 'rgba(23,39,71,.55)');
      ctx.font = '600 10px ui-monospace, monospace'; ctx.fillStyle = '#3E4F6D';
      ctx.fillText('p', ex + 44, cy + 30); ctx.fillText('\u2212p', ep - 50, cy + 30);
      ctx.font = '10.5px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D';
      ctx.fillText('equal and opposite momenta \u2014 total p = 0 before the crash', cx, cy - 34);
    }

    if (S.phase === 'flash') {
      var rr = 8 + S.t * 120;
      ctx.strokeStyle = MINT; ctx.lineWidth = 3; ctx.globalAlpha = Math.max(0, 1 - S.t / 0.4);
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (S.phase === 'out' || S.phase === 'done') {
      S.photons.forEach(function (p) {
        var xx1 = cx + Math.sign(p.dir) * (30 + Math.abs(p.x || 0));
        wavyPhoton(ctx, cx, cy, xx1, cy, MINT, 7);
        ctx.font = '700 10.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = MINT;
        ctx.fillText('\u03b3 ' + Math.round(p.E * 1000) + ' keV', xx1 + Math.sign(p.dir) * -4, cy - 16);
        momentumArrow(ctx, xx1, cy + 24, Math.sign(p.dir), 30, 'rgba(30,158,123,.75)');
      });
      ctx.font = '600 10px ui-monospace, monospace'; ctx.fillStyle = '#3E4F6D'; ctx.textAlign = 'center';
      ctx.fillText('p = E/c each, still equal and opposite \u2014 total momentum stays 0', cx, cy + 48);
    }

    /* energy bar */
    drawEnergyBar(ctx, W, H, a.total, a.restShare, null);
  }

  function drawPair(ctx, W, H) {
    var cy = H * 0.34;
    var cx = W * 0.5;
    var pp = P.pairProduction(S.egamma);
    var nx = cx + 105;

    ctx.font = '700 12.5px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = INK;
    ctx.fillText('\u03b3 + nucleus \u2192 e\u207b + e\u207a + nucleus', cx, 18);

    /* the nucleus: heavy spectator that soaks up momentum */
    function nucleus(x, y) {
      ctx.beginPath(); ctx.arc(x, y, 17, 0, Math.PI * 2);
      ctx.fillStyle = '#E3DCCB'; ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '700 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Z', x, y);
      ctx.textBaseline = 'alphabetic';
    }

    if (S.phase === 'idle' || S.phase === 'approach') {
      var f = S.phase === 'idle' ? 0 : Math.min(1, S.t / (REDUCED ? 0.8 : 1.4));
      var xEnd = nx - 60, xStart = 14;
      var xTip = xStart + (xEnd - xStart) * f;
      wavyPhoton(ctx, xStart, cy, xTip, cy, MINT, 6);
      ctx.font = '700 10.5px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = MINT;
      ctx.fillText('\u03b3 ' + U.fmt(S.egamma, 2) + ' MeV', xStart + 4, cy - 14);
      momentumArrow(ctx, xTip - 30, cy + 22, +1, 26, 'rgba(30,158,123,.7)');
      nucleus(nx, cy);
      ctx.font = '10.5px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D'; ctx.textAlign = 'center';
      ctx.fillText('a lone photon cannot make a pair \u2014 the nucleus must absorb leftover momentum', cx, cy - 36);
    }

    if (S.phase === 'flash') {
      nucleus(nx, cy);
      var rr = 6 + S.t * 110;
      ctx.strokeStyle = CORAL; ctx.lineWidth = 3; ctx.globalAlpha = Math.max(0, 1 - S.t / 0.4);
      ctx.beginPath(); ctx.arc(nx - 40, cy, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    if (S.phase === 'out' || S.phase === 'done') {
      nucleus(nx, cy);
      S.pair.forEach(function (p) {
        var x = nx - 40 + (p.x || 0), y = cy + (p.y || 0);
        drawParticle(ctx, x, y, p.q < 0 ? 'e\u207b' : 'e\u207a', p.q < 0 ? CORAL : BLUE);
        ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#3E4F6D';
        ctx.fillText(U.fmt(p.ke, 2) + ' MeV', x, y - 20);
      });
      /* nucleus recoil */
      momentumArrow(ctx, nx, cy + 30, +1, 14, 'rgba(23,39,71,.5)');
      ctx.font = '10px Segoe UI, sans-serif'; ctx.fillStyle = '#3E4F6D'; ctx.textAlign = 'center';
      ctx.fillText('excess ' + U.fmt(pp.excess, 2) + ' MeV becomes kinetic energy of the pair (and a sliver of recoil)', cx, cy + 56);
    }

    if (S.phase === 'pass') {
      var xTip2 = nx - 60 + (S.t / (REDUCED ? 1.0 : 2.2)) * (W - (nx - 60) - 10);
      wavyPhoton(ctx, 14, cy, Math.min(xTip2, W - 8), cy, 'rgba(30,158,123,.55)', 6);
      nucleus(nx, cy);
      ctx.font = '700 11px Segoe UI, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#B07E00';
      ctx.fillText('below threshold \u2014 the photon sails past, nothing happens', cx, cy - 36);
    }

    /* energy bar with threshold marker */
    drawEnergyBar(ctx, W, H, S.egamma, pp.possible ? P.THRESHOLD : null, P.THRESHOLD);
  }

  function drawEnergyBar(ctx, W, H, total, restShare, threshold) {
    var pad = 16, y0 = H - 54;
    var full = W - 2 * pad;
    var maxE = Math.max(1.4, total * 1.12);
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad, y0); ctx.lineTo(pad + full, y0); ctx.stroke();

    var w = Math.min(total / maxE * full, full);
    /* rest-mass share in mint */
    if (restShare != null && total >= restShare) {
      var wr = Math.min(restShare / maxE * full, w);
      ctx.fillStyle = '#9DD9C7';
      ctx.fillRect(pad, y0 - 16, wr, 12);
    }
    /* kinetic share in coral */
    var wk = Math.max(0, w - (restShare != null && total >= restShare ? Math.min(restShare / maxE * full, w) : 0));
    ctx.fillStyle = restShare == null ? '#4A5A75' : '#FF6B50';
    ctx.fillRect(pad + (w - wk), y0 - 16, wk, 12);

    /* threshold marker */
    if (threshold != null) {
      var tx = pad + Math.min(threshold / maxE * full, full);
      ctx.strokeStyle = '#B07E00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(tx, y0 - 22); ctx.lineTo(tx, y0 + 6); ctx.stroke();
      ctx.font = '600 10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#B07E00';
      ctx.fillText('2 m_e c\u00b2 = 1.022 MeV', tx, y0 + 18);
    }

    ctx.font = '700 10.5px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = INK;
    var lbl = S.mode === 'annihilate'
      ? 'photon energy ' + U.fmt(total, 3) + ' MeV (mint: rest mass \u00b7 coral: kinetic)'
      : 'photon energy ' + U.fmt(total, 2) + ' MeV' + (restShare != null ? ' (mint: rest mass \u00b7 coral: kinetic)' : ' (grey: below threshold)');
    ctx.fillText(lbl, pad + 2, y0 - 26);
  }

  /* ---------------- quiz ---------------- */

  function renderQuiz() {
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Antimatter — check your understanding',
      questions: [
        {
          q: 'A positron and electron at rest annihilate. Why exactly two photons, flying back-to-back?',
          options: ['one photon would violate charge conservation', 'two photons let energy and momentum both balance: equal energies, opposite directions, total momentum zero', 'the strong force requires pairs', 'photons always come in twos'],
          answer: 1,
          explain: 'A single photon carrying 1.022 MeV would carry momentum 1.022 MeV/c \u2014 but the starting pair had none. Two photons of 511 keV each, emitted back-to-back, share the energy equally and cancel their momenta exactly. Watch the arrows in the lab: p before and after both total zero.'
        },
        {
          q: 'The minimum photon energy for pair production is',
          options: ['0.511 MeV, one electron mass', '1.022 MeV, two electron masses', '2.044 MeV, four electron masses', 'there is no minimum'],
          answer: 1,
          explain: 'The photon must pay for both rest masses: 2 m_e c\u00b2 = 2 \u00d7 0.511 = 1.022 MeV. Anything above that becomes kinetic energy of the pair; anything below leaves the pair-production channel closed.'
        },
        {
          q: 'Why must pair production happen near a nucleus?',
          options: ['the nucleus supplies the electrons', 'the nucleus absorbs leftover momentum \u2014 a lone photon cannot conserve energy and momentum at once', 'the strong force catalyses the reaction', 'it does not \u2014 pair production also happens in empty space'],
          answer: 1,
          explain: 'A photon carries momentum p = E/c, but the lightest possible pair (both particles at rest) carries none. No arrangement satisfies both conservation laws \u2014 unless a third body takes the recoil. The nucleus plays that role, absorbing a sliver of momentum (and negligible energy, being so heavy).'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }
})(window.NERDLYY = window.NERDLYY || {});
