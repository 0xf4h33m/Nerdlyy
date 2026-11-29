/* Nerdlyy — Magnetic Materials Lab (Chapter 10). An 8×6 domain grid for
   iron (arrows flip when |B| passes each domain's coercive threshold and
   scramble as T approaches the Curie point), a linear dia/para sample view
   (induced atomic moments with a field-gradient force arrow), a swept
   B–M hysteresis loop with remanence/coercive annotations, and a stylized
   ferrofluid spike dish. Physics comes from js/physics/magnetic-materials.js. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.magMaterials, K = N.labkit;
  var LAB = 'magnetic-materials';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    ink: '#172747', soft: '#3E4F6D', gray: '#4A5A75',
    coral: '#FF6B50', coralDeep: '#D94F38',
    blue: '#8DB5F4', blueDeep: '#5B8DEF', mintDeep: '#1E9E7B',
    yellow: '#FFD166'
  };

  var ROWS = 6, COLS = 8;          /* the 8×6 domain grid */
  var V_SAMPLE = 1e-6;             /* 1 cm³ sample */
  var GRAD = 10;                   /* 10 T/m field gradient for the force readout */
  var BMAX = 0.3;                  /* sweep amplitude for the hysteresis loop */

  var S = {
    matKey: 'ferromagnetic',
    B: 0.10, tempC: 20, dishB: 0.80,
    seed: 42,
    domains: null,
    t: 0,
    loopData: null,
    wasAbove: false
  };
  var G = {}, loop, btnsRef;

  var SUP = { '-': '\u207b', '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
  function csci(v, d) {
    if (!isFinite(v)) return '\u2014';
    if (v === 0) return '0';
    d = d == null ? 2 : d;
    var neg = v < 0; v = Math.abs(v);
    var exp = Math.floor(Math.log10(v));
    var mant = v / Math.pow(10, exp);
    var es = String(exp).split('').map(function (c) { return SUP[c] || ''; }).join('');
    return (neg ? '\u2212' : '') + mant.toFixed(d) + '\u00d710' + es;
  }
  function mat() { return P.MATERIALS[S.matKey]; }
  function isFerro() { return S.matKey === 'ferromagnetic'; }
  function damp(v) { return Math.abs(v) < 1e-12 ? 0 : v; }

  document.addEventListener('DOMContentLoaded', function () {
    S.domains = P.makeDomainGrid(ROWS, COLS, S.seed);

    ['sim-canvas', 'sim-badge', 'loop-canvas', 'ferro-canvas', 'sweep-btn',
     'm-rem', 'm-coe', 'm-class', 'm-M', 'm-align', 'm-mu', 'm-force', 'm-curie',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn',
     'row-temp'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['btn-mat-diamagnetic', 'btn-mat-paramagnetic', 'btn-mat-ferromagnetic'].forEach(function (id) { G[id] = document.getElementById(id); });

    G['btn-mat-diamagnetic'].addEventListener('click', function () { setMat('diamagnetic'); });
    G['btn-mat-paramagnetic'].addEventListener('click', function () { setMat('paramagnetic'); });
    G['btn-mat-ferromagnetic'].addEventListener('click', function () { setMat('ferromagnetic'); });

    K.bindSlider('B', function (v) { S.B = v; update(); }, function (v) {
      return (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(2) + ' T external field';
    });
    K.bindSlider('temp', function (v) { S.tempC = v; update(); }, function (v) {
      return U.fmt(v, 0) + ' \u00b0C' + (v >= 770 ? ' \u00b7 above Curie' : '');
    });
    K.bindSlider('dishB', function (v) { S.dishB = v; drawFerro(); }, function (v) {
      return U.fmt(v, 2) + ' T under the dish \u00b7 ' + P.spikeCount(v) + ' spikes';
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.t += dt;
        if (isFerro()) {
          P.stepDomains(S.domains, S.B, S.tempC, P.MATERIALS.ferromagnetic, dt, Math.random);
          var above = S.tempC >= P.MATERIALS.ferromagnetic.curieC;
          if (above !== S.wasAbove) {
            S.wasAbove = above;
            U.toast(above
              ? 'Crossed the Curie point (770 \u00b0C) \u2014 domain order dissolved; iron is now merely paramagnetic.'
              : 'Back below the Curie point \u2014 domains can lock in again.', above ? 'warn' : 'ok');
          }
        }
        update();
        return true;
      },
      draw: draw,
      onDone: function () { /* never finishes on its own */ }
    });

    btnsRef = K.runButtons({
      onRun: function () { loop.start(); btnsRef.set('running'); },
      onPause: function () {
        if (loop.isRunning()) loop.stop(); else loop.start();
        btnsRef.set(loop.isRunning() ? 'running' : 'paused');
        draw();
      },
      onReset: function () {
        loop.stop();
        S.seed = (Date.now() % 100000) | 0;         /* a fresh sample every reset */
        S.domains = P.makeDomainGrid(ROWS, COLS, S.seed);
        S.t = 0; S.B = 0.10; S.tempC = 20; S.wasAbove = false;
        setSliders({ B: 0.10, temp: 20 });
        draw();
        update();
        btnsRef.set('idle');
      }
    });
    btnsRef.set('idle');

    if (G['sweep-btn']) G['sweep-btn'].addEventListener('click', sweepHysteresis);

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        /* deterministic re-run of the scenario: fresh grid, saturate at +0.3 T
           (every bc <= 0.15 < 0.3, so ALL domains flip up), then B = 0 (never flips). */
        var grid = P.makeDomainGrid(ROWS, COLS, 42);
        for (var i = 0; i < grid.length; i++) {
          grid[i].sigma = P.domainFlipSigma(grid[i].sigma, BMAX, grid[i].bc);
        }
        var frac = P.alignmentFraction(grid) * 100;
        var Mr = P.netMagnetization(grid, 0, 20, P.MATERIALS.ferromagnetic);
        return {
          actual: frac, unit: '%', digits: 0,
          note: 'Saturating at +0.3 T flips every domain up (all coercive thresholds are \u2264 0.15 T), and B = 0 never flips one back \u2014 ' +
            'so the alignment stays ' + U.fmt(frac, 0) + '%. What DOES drop is the moment per domain: m(B=0) = m\u1d63\u2091\u2098 = 0.42, ' +
            'leaving the remanence M = 0.42\u00b7M\u209b(20 \u00b0C) = ' + csci(Mr, 2) + ' A/m \u2014 a permanent magnet.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Magnetic materials \u2014 check your understanding',
        questions: [
          {
            q: 'Iron is heated above its Curie temperature (770 \u00b0C). It becomes',
            options: ['paramagnetic \u2014 thermal agitation has dissolved the domain order',
              'diamagnetic \u2014 it now repels magnets',
              'an even stronger permanent magnet',
              'completely non-magnetic and feels no force at all'],
            answer: 0,
            explain: 'Below T\u1d04 the exchange interaction locks neighbouring atomic moments into domains. Above it, thermal energy wins: ' +
              'M\u209b \u2192 0 (here as (1 \u2212 T/T\u1d04)^0.365) and only a weak paramagnetic tail remains \u2014 still weakly attracted, ' +
              'roughly a million times less. Watch the Curie badge flip when your thermometer crosses 770 \u00b0C.'
          },
          {
            q: 'A bismuth rod sits where the field strengthens to the right (dB/dx > 0). The rod is',
            options: ['pushed right, toward the stronger field',
              'pushed left, toward the weaker field',
              'left exactly where it was \u2014 no force at all',
              'first pulled right, then left'],
            answer: 1,
            explain: 'Bismuth is diamagnetic (\u03c7 = \u22121.66\u00d710\u207b\u2074 < 0): its induced moments oppose the applied field, so ' +
              'F = \u03c7VB(dB/dx)/\u03bc\u2080 points toward the WEAKER field. The effect is tiny (\u03bc\u1d63 = 0.999834) \u2014 which is why ' +
              'diamagnetic levitation needs field gradients thousands of times stronger than this lab\u2019s 10 T/m.'
          },
          {
            q: 'You sweep the hysteresis loop and find a remanence M\u1d63 > 0 at B = 0. That happens because',
            options: ['each flipped domain keeps its orientation until a reversed field beyond its coercive threshold pushes it back \u2014 the sample is now a permanent magnet',
              'the external field is secretly still switched on',
              'energy is being created inside the iron',
              'iron domains are unable to point downward'],
            answer: 0,
            explain: 'Domains have memory: once aligned they stay aligned (B = 0 never flips one), leaving M = m\u1d63\u2091\u2098\u00b7M\u209b \u2248 0.42 \u00d7 ' +
              '1.5\u00d710\u2076 A/m at room temperature. To wipe it you must drive the field negative past the coercive field B\u1d04 (0.02\u20130.15 T ' +
              'per domain here) \u2014 the loop area you swept is exactly the energy that costs.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', function () { draw(); drawLoop(); drawFerro(); });
    S.wasAbove = false;
    update();
    draw();
    drawLoop();
    drawFerro();
  });

  /* ---------------- material switching ---------------- */

  function setMat(key) {
    S.matKey = key;
    ['diamagnetic', 'paramagnetic', 'ferromagnetic'].forEach(function (k) {
      var b = G['btn-mat-' + k];
      if (b) b.className = 'btn ' + (k === key ? 'btn-primary' : 'btn-ghost') + ' btn-sm';
    });
    if (G['row-temp']) G['row-temp'].style.display = key === 'ferromagnetic' ? '' : 'none';
    if (key === 'ferromagnetic') {
      S.seed = (Date.now() % 100000) | 0;
      S.domains = P.makeDomainGrid(ROWS, COLS, S.seed);
      S.wasAbove = S.tempC >= P.MATERIALS.ferromagnetic.curieC;
    }
    U.toast(P.MATERIALS[key].label + ' \u2014 ' + P.MATERIALS[key].note, 'info');
    draw();
    update();
  }

  function setSliders(vals) {
    Object.keys(vals).forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) { sl.value = vals[id]; }
    });
    Object.keys(vals).forEach(function (id) {
      var sl = document.getElementById(id);
      if (sl) sl.dispatchEvent(new Event('input'));
    });
  }

  /* ---------------- hysteresis sweep ---------------- */

  function sweepHysteresis() {
    if (!isFerro()) {
      U.toast('Hysteresis needs a ferromagnet \u2014 switch to iron first (no domains, no loop).', 'warn');
      return;
    }
    S.loopData = P.hysteresisLoop(S.domains, S.tempC, P.MATERIALS.ferromagnetic, BMAX, 240);
    if (G['m-rem']) G['m-rem'].innerHTML = csci(S.loopData.remanence, 2) + ' <span class="unit">A/m</span>';
    if (G['m-coe']) {
      var ct = S.loopData.coerciveT;
      G['m-coe'].innerHTML = (ct == null || ct === 0) ? '\u2248 0 <span class="unit">T (loop collapsed)</span>'
        : '\u2212' + U.fmt(ct, 3) + ' <span class="unit">T</span>';
    }
    drawLoop();
    var cf = P.curieFactor(S.tempC, 770);
    U.toast(cf === 0
      ? 'Above the Curie point the loop collapses: M \u2248 \u03c7B/\u03bc\u2080, remanence \u2248 0. Iron has forgotten how to be a magnet.'
      : 'Loop swept \u2014 remanence ' + csci(S.loopData.remanence, 2) + ' A/m, coercive field ' +
        U.fmt(S.loopData.coerciveT || 0, 3) + ' T. The enclosed area is the energy burned per cycle.',
      cf === 0 ? 'warn' : 'ok');
  }

  /* ---------------- readouts ---------------- */

  function update() {
    var m = mat();
    var M = P.netMagnetization(S.domains, S.B, S.tempC, m);
    var F = P.sampleForce(S.domains, S.B, S.tempC, m, V_SAMPLE, GRAD);
    var mu = P.muEffective(M, S.B);
    var cf = isFerro() ? P.curieFactor(S.tempC, m.curieC) : null;

    if (G['m-class']) {
      G['m-class'].innerHTML = m.label.replace(' (', '<br><span class="unit">(').replace(')', ')</span>') +
        ' <span class="unit">\u00b7 ' + (m.domains ? 'domains on' : '\u03c7\u1d65 = ' + csci(m.chiV, 1)) + '</span>';
    }
    if (G['m-M']) G['m-M'].innerHTML = csci(damp(M), 2) + ' <span class="unit">A/m</span>';
    if (G['m-align']) {
      if (m.domains) {
        var a = P.alignmentFraction(S.domains);
        G['m-align'].innerHTML = U.fmt(a * 100, 1) + ' <span class="unit">% of domains along the majority direction</span>';
      } else {
        G['m-align'].innerHTML = 'no domains <span class="unit">\u00b7 atomic moments only</span>';
      }
    }
    if (G['m-mu']) {
      G['m-mu'].innerHTML = isFinite(mu)
        ? (mu >= 1000 ? csci(mu, 2) : U.fmt(mu, 6)) + ' <span class="unit">(1 + \u03bc\u2080M/B)</span>'
        : '\u2014 <span class="unit">(B \u2248 0: M/B undefined)</span>';
    }
    if (G['m-force']) {
      var mag = Math.abs(F);
      G['m-force'].innerHTML = csci(damp(F), 2) + ' <span class="unit">N \u00b7 ' +
        (mag < 1e-9 ? 'no net force' : F < 0 ? 'repelled (weak field)' : 'attracted (strong field)') + '</span>';
    }
    if (G['m-curie']) {
      if (!m.domains) {
        G['m-curie'].innerHTML = '<span class="unit">no Curie transition in this model</span>';
      } else if (cf > 0) {
        G['m-curie'].innerHTML = '<span class="badge badge-ok">Below Curie \u2014 ordered domains</span> ' +
          '<span class="unit">M\u209b(' + U.fmt(S.tempC, 0) + ' \u00b0C) = ' + csci(m.ms0 * cf, 2) + ' A/m</span>';
      } else {
        G['m-curie'].innerHTML = '<span class="badge badge-plan">ABOVE CURIE 770 \u00b0C \u2014 paramagnetic</span>';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = m.domains
        ? 'iron \u00b7 48 domains \u00b7 alignment ' + U.fmt(P.alignmentFraction(S.domains) * 100, 0) + '% \u00b7 M = ' + csci(M, 1) + ' A/m'
        : S.matKey + ' \u00b7 M = ' + csci(M, 1) + ' A/m \u00b7 \u03bc\u1d63 = ' + U.fmt(m.muR, 6);
    }
  }

  /* ---------------- main canvas ---------------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    if (isFerro()) drawFerroGrid(ctx, W, H);
    else drawLinear(ctx, W, H);
  }

  /* iron: the 8×6 domain grid + thermometer + M meter */
  function drawFerroGrid(ctx, W, H) {
    var m = P.MATERIALS.ferromagnetic;
    var mag = P.domainMagnitude(S.B, m.mRem, m.bSat);
    var mean = P.meanDomainMoment(S.domains, S.B, m.mRem, m.bSat);

    /* external-field arrows across the top */
    drawFieldArrows(ctx, W, 40);

    /* grid frame */
    var gx0 = 56, gx1 = W - 92, gy0 = 74, gy1 = H - 84;
    if (gx1 - gx0 < 180) { gx0 = 20; gx1 = W - 70; }
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.6;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(gx0, gy0, gx1 - gx0, gy1 - gy0, 10); ctx.stroke(); }
    else ctx.strokeRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    ctx.fillStyle = 'rgba(250,248,243,.6)';
    ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);

    var cw = (gx1 - gx0) / COLS, ch = (gy1 - gy0) / ROWS;
    var wob = REDUCED ? 0 : (loop && loop.isRunning() ? 0.11 : 0.03);

    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var d = S.domains[r * COLS + c];
        if (!d) continue;
        var cx = gx0 + (c + 0.5) * cw, cy = gy0 + (r + 0.5) * ch;
        var len = ch * 0.62 * (0.55 + 0.45 * mag);
        var ang = (d.sigma > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.sin(S.t * 2.4 + d.phase) * wob;
        var col = d.sigma > 0 ? C.coral : C.blueDeep;
        drawArrow(ctx, cx, cy, ang, len, col, 3);
      }
    }

    /* legend */
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillStyle = C.coralDeep; ctx.fillText('\u2191 +\u03c3 along +B', gx1 - 8, gy0 - 6);
    ctx.textAlign = 'left';
    ctx.fillStyle = C.blueDeep; ctx.fillText('\u2193 \u2212\u03c3 against B', gx0 + 8, gy0 - 6);

    /* thermometer (right side) */
    drawThermometer(ctx, W, gy0, gy1);

    /* net-M meter under the grid */
    var my0 = gy1 + 18, mh = 18;
    var mx0 = gx0, mx1 = gx1;
    ctx.fillStyle = '#E7ECF4';
    ctx.fillRect(mx0, my0, mx1 - mx0, mh);
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1;
    ctx.strokeRect(mx0, my0, mx1 - mx0, mh);
    var midx = (mx0 + mx1) / 2;
    ctx.strokeStyle = 'rgba(23,39,71,.5)';
    ctx.beginPath(); ctx.moveTo(midx, my0); ctx.lineTo(midx, my0 + mh); ctx.stroke();
    var frac = U.clamp(mean, -1, 1);
    if (Math.abs(frac) > 0.004) {
      ctx.fillStyle = frac > 0 ? 'rgba(255,107,80,.8)' : 'rgba(91,141,239,.8)';
      ctx.fillRect(frac > 0 ? midx : midx + (mx1 - mx0) / 2 * frac, my0, Math.abs(frac) * (mx1 - mx0) / 2, mh);
    }
    ctx.fillStyle = C.soft; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('net magnetization M / M\u209b(T) = ' + (mean < 0 ? '\u2212' : '+') + Math.abs(mean).toFixed(2), midx, my0 + mh + 5);
    ctx.textAlign = 'left'; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.fillText('\u2212M\u209b', mx0 - 2, my0 + mh + 5);
    ctx.textAlign = 'right';
    ctx.fillText('+M\u209b', mx1 + 2, my0 + mh + 5);

    /* force arrow in the assumed gradient */
    drawForceBar(ctx, W, H, my0 + mh + 24);
  }

  function drawFieldArrows(ctx, W, y) {
    var n = Math.round(Math.abs(S.B) / 0.3 * 6);
    ctx.font = '700 12px ui-monospace, monospace';
    if (n === 0) {
      ctx.fillStyle = C.soft; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('B = 0 \u2014 no external field', W / 2, y);
      return;
    }
    var col = S.B > 0 ? C.coralDeep : C.blueDeep;
    var x0 = 70, x1 = W - 100;
    for (var i = 0; i < n; i++) {
      var ax = x0 + (i + 0.5) * (x1 - x0) / n;
      var dir = S.B > 0 ? 0 : Math.PI;
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(ax - (S.B > 0 ? 22 : -22), y); ctx.lineTo(ax + (S.B > 0 ? 22 : -22), y); ctx.stroke();
      arrowHead(ctx, ax + (S.B > 0 ? 26 : -26), y, dir, col);
    }
    ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('B = ' + (S.B > 0 ? '+' : '\u2212') + Math.abs(S.B).toFixed(2) + ' T', x0 - 8, y - 14);
  }

  function drawThermometer(ctx, W, gy0, gy1) {
    var tx = W - 46, tw = 16;
    var top = gy0 + 4, bot = gy1 - 26;
    var frac = U.clamp((S.tempC - 20) / (900 - 20), 0, 1);
    /* tube */
    ctx.fillStyle = '#fff';
    ctx.fillRect(tx, top, tw, bot - top);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.6;
    ctx.strokeRect(tx, top, tw, bot - top);
    /* bulb */
    ctx.beginPath(); ctx.arc(tx + tw / 2, bot + 8, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke();
    /* fill */
    var fH = (bot - top - 4) * frac;
    var col = S.tempC < 400 ? C.mintDeep : S.tempC < 770 ? C.yellow : C.coralDeep;
    ctx.fillStyle = col;
    if (fH > 0) ctx.fillRect(tx + 2, bot - 2 - fH, tw - 4, fH);
    ctx.beginPath(); ctx.arc(tx + tw / 2, bot + 8, 8, 0, Math.PI * 2); ctx.fill();
    /* Curie tick */
    var tcFrac = (770 - 20) / (900 - 20);
    var ty = bot - 2 - (bot - top - 4) * tcFrac;
    ctx.strokeStyle = C.coralDeep; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx - 6, ty); ctx.lineTo(tx + tw + 6, ty); ctx.stroke();
    ctx.fillStyle = C.coralDeep; ctx.font = '700 9.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('T\u1d04 770', tx + tw + 8, ty);
    /* reading */
    ctx.fillStyle = C.soft; ctx.font = '600 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(tx + tw / 2, bot + 26);
    ctx.fillText(U.fmt(S.tempC, 0) + ' \u00b0C', 0, 0);
    ctx.restore();
  }

  /* dia/para: a solid bar of induced atomic moments in a field gradient */
  function drawLinear(ctx, W, H) {
    var m = mat();
    var dia = S.matKey === 'diamagnetic';

    /* field lines, denser to the right = the gradient dB/dx = +10 T/m */
    ctx.strokeStyle = 'rgba(23,39,71,.22)'; ctx.lineWidth = 1.4;
    var ly0 = 64, ly1 = H - 70;
    for (var i = 0; i < 11; i++) {
      var fx = 24 + Math.pow(i / 10, 1.6) * (W - 56);
      ctx.globalAlpha = 0.35 + 0.65 * (i / 10);
      ctx.beginPath(); ctx.moveTo(fx, ly0); ctx.lineTo(fx, ly1); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    /* external-field arrow */
    drawFieldArrows(ctx, W, 36);

    /* the sample bar */
    var bw = Math.min(300, W * 0.44), bh = Math.min(210, (ly1 - ly0) * 0.78);
    var bx = W / 2 - bw / 2, by = (ly0 + ly1) / 2 - bh / 2;
    ctx.fillStyle = dia ? 'rgba(141,181,244,.14)' : 'rgba(255,107,80,.10)';
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 12); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(bx, by, bw, bh); ctx.strokeRect(bx, by, bw, bh); }

    /* atoms with induced moment arrows */
    var rows = 6, cols = 8;
    var cw2 = bw / cols, ch2 = bh / rows;
    var aLen = ch2 * 0.34;
    var dir = Math.abs(S.B) < 1e-9 ? 0 : (S.B > 0 ? 0 : Math.PI);
    var wob = REDUCED ? 0 : (loop && loop.isRunning() ? 0.5 : 0.18);
    var col = dia ? C.blueDeep : C.coralDeep;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cx = bx + (c + 0.5) * cw2, cy = by + (r + 0.5) * ch2;
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, ch2 * 0.09), 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(23,39,71,.35)'; ctx.fill();
        if (Math.abs(S.B) > 1e-9) {
          var ang = (dia ? dir + Math.PI : dir) + Math.sin(S.t * 3 + (r * cols + c) * 1.7) * wob * 0.35;
          drawArrow(ctx, cx, cy, ang, aLen, col, 2.2);
        }
      }
    }

    /* labels */
    ctx.fillStyle = C.ink; ctx.font = '700 12.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText((dia ? 'bismuth bar' : 'aluminum bar') + ' \u00b7 \u03c7\u1d65 = ' + csci(m.chiV, 1), W / 2, by - 24);
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.fillText(dia ? 'induced moments OPPOSE B (exaggerated ~10\u2075\u00d7 for visibility)' : 'permanent atomic moments partially ALIGN with B (exaggerated ~10\u2075\u00d7)', W / 2, by + bh + 10);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('weak field \u2190', 26, ly1 + 14);
    ctx.textAlign = 'right';
    ctx.fillText('strong field \u2192 (dB/dx = 10 T/m)', W - 26, ly1 + 14);

    /* force arrow */
    drawForceBar(ctx, W, H, H - 42);
  }

  /* shared: force on the sample in the gradient */
  function drawForceBar(ctx, W, H, y) {
    var m = mat();
    var F = P.sampleForce(S.domains, S.B, S.tempC, m, V_SAMPLE, GRAD);
    var fx = W / 2;
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    if (Math.abs(F) < 1e-9) {
      ctx.fillText('sample force in the gradient: 0 N (no field or no magnetization)', fx, y);
      return;
    }
    var sc = isFerro() ? 6.5 : 5.2e-4;      /* per-class px-per-Newton so both are visible */
    var len = U.clamp(Math.abs(F) * sc, 14, Math.min(120, W * 0.22));
    var dir = F > 0 ? 0 : Math.PI;
    var col = F > 0 ? C.coralDeep : C.blueDeep;
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx - (F > 0 ? 0 : len), y + 8); ctx.lineTo(fx + (F > 0 ? len : 0), y + 8); ctx.stroke();
    arrowHead(ctx, fx + (F > 0 ? len + 4 : -len - 4), y + 8, dir, col);
    ctx.fillStyle = col; ctx.font = '700 11px ui-monospace, monospace';
    ctx.textBaseline = 'top';
    ctx.fillText('F = ' + csci(F, 2) + ' N \u00b7 ' + (F > 0 ? 'attracted (toward stronger B)' : 'repelled (toward weaker B)'), fx, y + 16);
    if (!isFerro()) {
      ctx.fillStyle = C.gray; ctx.font = '600 9.5px Segoe UI, system-ui, sans-serif';
      ctx.textBaseline = 'top';
      ctx.fillText('(arrow length not to scale \u2014 the force is microscopic)', fx, y + 32);
    }
  }

  function drawArrow(ctx, cx, cy, ang, len, color, w) {
    var dx = Math.cos(ang), dy = Math.sin(ang);
    var hx = cx + dx * len / 2, hy = cy + dy * len / 2;
    var tx = cx - dx * len / 2, ty = cy - dy * len / 2;
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx - dx * 6, hy - dy * 6); ctx.stroke();
    arrowHead(ctx, hx, hy, ang, color);
  }

  function arrowHead(ctx, x, y, ang, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8);
    ctx.lineTo(x + Math.cos(ang + 2.6) * 6.5, y + Math.sin(ang + 2.6) * 6.5);
    ctx.lineTo(x + Math.cos(ang - 2.6) * 6.5, y + Math.sin(ang - 2.6) * 6.5);
    ctx.closePath(); ctx.fill();
  }

  /* ---------------- hysteresis canvas ---------------- */

  function drawLoop() {
    var cv = G['loop-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    if (!S.loopData) {
      ctx.fillStyle = C.soft; ctx.font = '600 12.5px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('Press \u201cSweep hysteresis loop\u201d to trace the B\u2013M loop', W / 2, H / 2 - 8);
      ctx.fillStyle = C.gray; ctx.font = '600 11px ui-monospace, monospace';
      ctx.fillText('saturate at +0.3 T \u2192 sweep to \u22120.3 T \u2192 back', W / 2, H / 2 + 14);
      return;
    }

    var pts = S.loopData.points;
    var mMax = 0;
    pts.forEach(function (p) { mMax = Math.max(mMax, Math.abs(p.M)); });
    mMax *= 1.12;
    var padL = 64, padR = 16, padT = 16, padB = 40;
    var pw = W - padL - padR, ph = H - padT - padB;
    var cx0 = padL + pw / 2, cy0 = padT + ph / 2;
    function X(b) { return cx0 + b / (BMAX * 1.12) * (pw / 2); }
    function Y(v) { return cy0 - v / mMax * (ph / 2); }

    /* grid */
    ctx.strokeStyle = 'rgba(23,39,71,.09)'; ctx.lineWidth = 1;
    [-0.3, -0.15, 0.15, 0.3].forEach(function (b) {
      ctx.beginPath(); ctx.moveTo(X(b), padT); ctx.lineTo(X(b), padT + ph); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(padL, Y(0)); ctx.lineTo(padL + pw, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), padT); ctx.lineTo(X(0), padT + ph); ctx.stroke();

    /* axes */
    ctx.strokeStyle = C.gray; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, padT + ph); ctx.lineTo(padL + pw, padT + ph); ctx.stroke();
    ctx.fillStyle = C.soft; ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    [-0.3, -0.15, 0, 0.15, 0.3].forEach(function (b) {
      ctx.fillText((b === 0 ? '0' : (b > 0 ? '+' : '\u2212') + Math.abs(b).toFixed(2)), X(b), padT + ph + 6);
    });
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    [1, 0.5, -0.5, -1].forEach(function (f) {
      ctx.fillText(csci(f * mMax / 1.12, 1), padL - 6, Y(f * mMax / 1.12));
    });
    ctx.fillStyle = C.soft; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText('applied field B (T)', padL + pw / 2, H - 4);
    ctx.save(); ctx.translate(13, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.textAlign = 'center';
    ctx.fillText('magnetization M (A/m)', 0, 0); ctx.restore();

    /* the two branches */
    [['down', C.coral, 'descending'], ['up', C.blueDeep, 'ascending']].forEach(function (br) {
      var key = br[0];
      ctx.strokeStyle = br[1]; ctx.lineWidth = 2.2;
      ctx.beginPath();
      var started = false;
      pts.forEach(function (p) {
        if (p.branch !== key) return;
        if (!started) { ctx.moveTo(X(p.B), Y(p.M)); started = true; }
        else ctx.lineTo(X(p.B), Y(p.M));
      });
      ctx.stroke();
    });

    /* remanence + coercive annotations */
    var rem = S.loopData.remanence, ct = S.loopData.coerciveT;
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = C.mintDeep; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(0), Y(rem)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), Y(rem)); ctx.lineTo(X(BMAX * 0.55), Y(rem)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = C.mintDeep;
    ctx.beginPath(); ctx.arc(X(0), Y(rem), 4, 0, Math.PI * 2); ctx.fill();
    ctx.font = '700 10.5px ui-monospace, monospace';
    ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('M\u1d63 = ' + csci(rem, 2) + ' A/m', X(0) + 7, Y(rem) - 3);
    if (ct != null && ct > 0) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.coralDeep;
      ctx.beginPath(); ctx.moveTo(X(-ct), Y(0)); ctx.lineTo(X(-ct), Y(-mMax * 0.35)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C.coralDeep;
      ctx.beginPath(); ctx.arc(X(-ct), Y(0), 4, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText('\u2212B\u1d04 = \u2212' + U.fmt(ct, 3) + ' T', X(-ct), Y(0) + 8);
    }

    /* legend */
    ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = C.coral; ctx.fillRect(padL + 10, padT + 8, 14, 3.5);
    ctx.fillStyle = C.soft; ctx.fillText('B swept down', padL + 30, padT + 10);
    ctx.fillStyle = C.blueDeep; ctx.fillRect(padL + 10, padT + 24, 14, 3.5);
    ctx.fillStyle = C.soft; ctx.fillText('B swept up', padL + 30, padT + 26);
  }

  /* ---------------- ferrofluid canvas ---------------- */

  function drawFerro() {
    var cv = G['ferro-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var n = P.spikeCount(S.dishB);
    var dishX0 = 36, dishX1 = W - 36;
    var dishY0 = 40, dishY1 = H - 44;
    var fluidTop = dishY1 - 20;

    /* dish */
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(dishX0, dishY0);
    ctx.lineTo(dishX0, dishY1 - 8);
    ctx.quadraticCurveTo(dishX0, dishY1, dishX0 + 10, dishY1);
    ctx.lineTo(dishX1 - 10, dishY1);
    ctx.quadraticCurveTo(dishX1, dishY1, dishX1, dishY1 - 8);
    ctx.lineTo(dishX1, dishY0);
    ctx.stroke();

    /* fluid pool */
    ctx.fillStyle = 'rgba(23,39,71,.92)';
    ctx.fillRect(dishX0 + 1, fluidTop, dishX1 - dishX0 - 2, dishY1 - fluidTop - 1);

    /* spikes */
    if (n > 0) {
      var hMax = 16 + 42 * U.clamp((Math.abs(S.dishB) - 0.6) / 0.6, 0, 1);
      var w = (dishX1 - dishX0) / n;
      for (var i = 0; i < n; i++) {
        var cx = dishX0 + (i + 0.5) * w;
        var sw = w * 0.30;
        var hh = hMax * (0.75 + 0.25 * Math.sin(i * 2.1));
        ctx.beginPath();
        ctx.moveTo(cx - sw, fluidTop + 2);
        ctx.quadraticCurveTo(cx - sw * 0.25, fluidTop - hh * 0.55, cx, fluidTop - hh);
        ctx.quadraticCurveTo(cx + sw * 0.25, fluidTop - hh * 0.55, cx + sw, fluidTop + 2);
        ctx.closePath();
        ctx.fill();
      }
    }

    /* magnet under the dish */
    var mw = Math.min(190, (dishX1 - dishX0) * 0.7);
    ctx.fillStyle = 'rgba(255,107,80,.85)';
    ctx.fillRect(W / 2 - mw / 2, dishY1 + 6, mw, 12);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.4;
    ctx.strokeRect(W / 2 - mw / 2, dishY1 + 6, mw, 12);
    ctx.fillStyle = C.soft; ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText('magnet \u00b7 B = ' + U.fmt(S.dishB, 2) + ' T', W / 2, dishY1 + 21);

    /* caption */
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = C.ink; ctx.font = '700 11.5px ui-monospace, monospace';
    ctx.fillText('ferrofluid spikes: ' + n, dishX0 + 2, 8);
    ctx.fillStyle = C.gray; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif';
    ctx.fillText(n === 0 ? 'flat pool \u2014 |B| < 0.6 T is too weak' : 'illustrative display \u2014 stylized, not to scale', dishX0 + 2, 23);
  }
})(window.NERDLYY = window.NERDLYY || {});
