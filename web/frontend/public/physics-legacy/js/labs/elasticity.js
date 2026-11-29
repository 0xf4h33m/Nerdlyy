/* Nerdlyy — Elasticity labs (shared application). One engine, four Chapter 5
   experiments; each page sets window.LAB_CONFIG = { mode: '...' }:
     deform    — Elastic vs Plastic Deformation Lab (load/unload a wire)
     curve     — Stress–Strain Testing Lab (pull samples to fracture)
     determine — Young's Modulus Determination Lab (Searle-style)
     energy    — Elastic Energy Lab (area under the loading curve)
   Physics is entirely in js/physics/elasticity.js (pure, Node-tested). */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.elasticity, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'deform';
  var LABS = {
    deform: 'elastic-deformation', curve: 'stress-strain',
    determine: 'youngs-modulus', energy: 'elastic-energy'
  };
  var LAB = LABS[MODE] || 'elastic-deformation';
  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    TRACK = '#9FB0C8', GRID = '#E7E1D5', MUTED = '#4A5A75';

  var S = {};           // per-mode state
  var G = {};           // element cache
  var loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'sim-badge',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['mat', 'F', 'e', 'L', 'd', 'm', 'record', 'clear', 'obj', 'k', 'x',
      'm-ext', 'm-set', 'm-stress', 'm-strain', 'm-status',
      'm-sig', 'm-eps', 'm-force', 'm-region', 'm-wvol',
      'm-a', 'm-f', 'm-dl', 'm-y', 'm-yerr', 'data-body', 'm-note',
      'm-fnow', 'm-xnow', 'm-u', 'm-w', 'm-diss', 'm-estatus'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (MODE === 'deform') initDeform();
    else if (MODE === 'curve') initCurve();
    else if (MODE === 'determine') initDetermine();
    else initEnergy();

    K.completeButton(LAB);
    wireQuiz();
    wirePrediction();
    if (G['graph-canvas'] && MODE !== 'energy' && MODE !== 'curve' && MODE !== 'deform') graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (loop) loop.stop(); if (graph) graph.destroy(); });
  });

  /* ================= shared quiz + prediction configs ================= */

  function wireQuiz() {
    if (!G['quiz-box']) return;
    var QS = {
      deform: [
        {
          q: 'A wire stretches 0.5 mm under a 50 N load and returns exactly to its original length when the load is removed. The deformation was',
          options: ['plastic — a permanent set remained', 'elastic — fully recoverable', 'brittle fracture', 'thermal expansion'],
          answer: 1,
          explain: 'Returning exactly to the original length is the definition of elastic deformation: the loaded atoms sprang back to their equilibrium spacing. A permanent set would mean the wire stayed longer.'
        },
        {
          q: 'A steel wire of cross-section 1 mm² yields at about 250 N. It is loaded to 300 N and then unloaded. The wire is left',
          options: ['exactly as before', 'permanently longer (a set)', 'shorter than before', 'broken'],
          answer: 1,
          explain: '300 N exceeds the elastic limit, so part of the stretch is plastic. Unloading recovers only the elastic part along the original slope — a permanent set of several millimetres remains (try it in the lab).'
        },
        {
          q: 'Well below the elastic limit, doubling the load on a wire does what to the extension?',
          options: ['halves it', 'keeps it the same', 'doubles it', 'quadruples it'],
          answer: 2,
          explain: 'In the Hooke region extension is proportional to load: ΔL = FL/(AY). The graph is a straight line through the origin — its gradient only depends on the material and the wire geometry.'
        }
      ],
      curve: [
        {
          q: 'A tensile force of 100 N acts on a wire of cross-sectional area 1 mm². The stress is',
          options: ['100 Pa', '1 × 10⁶ Pa', '1 × 10⁸ Pa', '1 × 10¹⁰ Pa'],
          answer: 2,
          explain: 'σ = F/A = 100 N / 1 × 10⁻⁶ m² = 1 × 10⁸ Pa = 100 MPa. Normalizing by area is what lets us compare thin and thick samples of the same material.'
        },
        {
          q: 'Along a stress–strain curve, Young’s modulus is the gradient of',
          options: ['the whole curve up to fracture', 'the initial straight (proportional) region', 'the necking section', 'the line joining fracture to the origin'],
          answer: 1,
          explain: 'Y = σ/ε holds only while stress and strain are proportional. Past the proportional limit the ratio σ/ε (a secant) keeps changing, so we quote the initial gradient.'
        },
        {
          q: 'Beyond the ultimate tensile stress, a ductile steel sample',
          options: ['snaps immediately', 'recovers elastically', 'necks — its waist narrows — and fractures at a lower recorded stress', 'gets stiffer'],
          answer: 2,
          explain: 'After the ultimate point, deformation localizes in a neck. The engineering stress (force ÷ original area) falls until fracture, even though the material in the neck is still resisting.'
        }
      ],
      determine: [
        {
          q: 'In the Searle-type experiment, Young’s modulus is obtained from the graph of stress against strain as',
          options: ['the area under the line', 'the intercept on the strain axis', 'the gradient of the straight line', 'the maximum stress reached'],
          answer: 2,
          explain: 'Plotting σ = F/A against ε = ΔL/L collapses every reading onto one straight line whose gradient is Y = FL/(AΔL) — the geometry of the wire has been divided out.'
        },
        {
          q: 'Two steel wires have the same length but wire X has twice the diameter of wire Y. Under the same load, wire Y stretches',
          options: ['half as much as X', 'the same as X', 'twice as much as X', 'four times as much as X'],
          answer: 3,
          explain: 'ΔL = FL/(AY) and A ∝ d², so halving the diameter quarters the area and quadruples the extension. This is why the diameter must be measured with a micrometer — its error enters squared.'
        },
        {
          q: 'F = 100 N stretches a 2 m wire of area 1 mm² by 1.0 mm. Young’s modulus of the material is',
          options: ['2 × 10⁸ Pa', '2 × 10⁹ Pa', '2 × 10¹⁰ Pa', '2 × 10¹¹ Pa'],
          answer: 3,
          explain: 'Y = FL/(AΔL) = 100 × 2 / (1 × 10⁻⁶ × 1 × 10⁻³) = 2 × 10¹¹ Pa = 200 GPa — the classic structural-steel value.'
        }
      ],
      energy: [
        {
          q: 'A spring of stiffness 300 N/m is stretched 0.1 m. The stored elastic energy is',
          options: ['3 J', '1.5 J', '30 J', '0.15 J'],
          answer: 1,
          explain: 'U = ½kx² = ½ × 300 × 0.1² = 1.5 J. Geometrically it is the area of the triangle under the F–x line: ½ × F × x = ½ × 30 N × 0.1 m.'
        },
        {
          q: 'Doubling the stretch of a Hooke spring changes the stored energy by a factor of',
          options: ['2', '4', '½', 'unchanged'],
          answer: 1,
          explain: 'U ∝ x², so twice the stretch stores four times the energy — and the force also doubled, so the last centimetre cost the most work.'
        },
        {
          q: 'A wire is stretched beyond its yield point and then unloaded. The work done on the wire',
          options: ['is all stored as elastic energy', 'is entirely dissipated as heat', 'is partly recovered — only the elastic part returns, the rest became heat and permanent set', 'violates energy conservation'],
          answer: 2,
          explain: 'The unload path is a straight line below the loading curve: the enclosed area is the dissipated energy. Only the triangle under the unloading line (½FΔL_elastic) comes back.'
        }
      ]
    };
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Check your understanding',
      questions: QS[MODE],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  function wirePrediction() {
    if (!G['predict-input']) return;
    var CFG = {
      deform: function () {
        return {
          actual: P.elasticExtension(100, 2, 1e-6, P.MATERIALS.steel.Y) * 1000,
          unit: 'mm', digits: 2,
          note: 'ΔL = FL/(AY) = 100 × 2 / (1 × 10⁻⁶ × 2 × 10¹¹) = 1.0 mm — the recommended steel wire, 2 m, 1 mm², 100 N (well below the 250 N elastic limit).'
        };
      },
      curve: function () {
        return {
          actual: P.stress(100, 1e-6) / 1e6,
          unit: 'MPa', digits: 1,
          note: 'σ = F/A = 100 N / 1 mm² = 1 × 10⁸ Pa = 100 MPa. One square millimetre is 1 × 10⁻⁶ m² — convert before dividing.'
        };
      },
      determine: function () {
        return {
          actual: P.youngsModulus(100, 2, 1e-6, 1e-3) / 1e9,
          unit: 'GPa', digits: 1,
          note: 'Y = FL/(AΔL) = 100 × 2 / (1 × 10⁻⁶ × 1 × 10⁻³) = 2 × 10¹¹ Pa = 200 GPa.'
        };
      },
      energy: function () {
        return {
          actual: P.springEnergy(300, 0.1),
          unit: 'J', digits: 2,
          note: 'U = ½kx² = ½ × 300 × 0.1² = 1.5 J — set the spring to k = 300 N/m and stretch 0.10 m to see the triangle grow to this area.'
        };
      }
    };
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: CFG[MODE]
    });
  }

  /* ================= MODE 'deform' ================= */

  function initDeform() {
    S.mode = 'deform';
    S.p = { mat: 'steel', Fmax: 400, L: 2, A: 1e-6, g: 9.81 };
    S.run = { F: 0, peak: 0, phase: 'idle', hold: 0 };
    if (G['mat']) G['mat'].addEventListener('change', function () {
      S.p.mat = G['mat'].value;
      var mat = P.MATERIALS[S.p.mat];
      // keep the slider below the material's ultimate load (fracture is the curve lab's job)
      var Fu = Math.min(400, Math.max(50, Math.floor(mat.ultimateStress * S.p.A / 5) * 5));
      if (G['F']) {
        G['F'].max = Fu;
        if (parseFloat(G['F'].value) > Fu) { G['F'].value = Fu; G['F'].dispatchEvent(new Event('input')); }
      }
      resetWire();
    });
    K.bindSlider('F', function (v) {
      S.p.Ftarget = v;
      if (S.run.phase === 'idle') { S.run.F = v; S.run.peak = Math.max(S.run.peak, v); }
      drawDeform();
    }, function (v) { return U.fmt(v, 0) + ' N'; });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var r = S.run, rate = 80 * dt; // N/s
        if (r.phase === 'up') {
          r.F = Math.min(S.p.Ftarget, r.F + rate);
          r.peak = Math.max(r.peak, r.F);
          if (r.F >= S.p.Ftarget) { r.phase = 'hold'; r.hold = 0.7; }
        } else if (r.phase === 'hold') {
          r.hold -= dt; if (r.hold <= 0) r.phase = 'down';
        } else if (r.phase === 'down') {
          r.F = Math.max(0, r.F - rate);
          if (r.F <= 0) { r.phase = 'idle'; return false; }
        }
        return true;
      },
      draw: drawDeform
    });
    btns = K.runButtons({
      onRun: function () {
        if (S.run.phase === 'idle' && S.run.F === 0) { S.run.peak = 0; S.run.phase = 'up'; }
        else if (S.run.phase === 'idle') S.run.phase = 'up';
        else return; // already moving
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); S.run.pausedFrom = S.run.phase; btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { resetWire(); btns.set('idle'); }
    });
    btns.set('idle');
    drawDeform();
  }

  function resetWire() {
    if (loop) loop.stop();
    S.run = { F: 0, peak: 0, phase: 'idle', hold: 0 };
    if (G['F']) { G['F'].value = 0; G['F'].dispatchEvent(new Event('input')); }
    if (btns) btns.set('idle');
    drawDeform();
  }

  function drawDeform() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var mat = P.MATERIALS[S.p.mat], p = S.p, r = S.run;
    var Fy = mat.yieldStress * p.A;                       // elastic-limit load (N)
    var FmaxPx = Math.max(parseFloat((G['F'] && G['F'].max) || 400), r.peak, 10);
    var extMax = P.loadingResponse(FmaxPx, p.L, p.A, mat).extension; // m at slider max
    var pxPerM = 210 / Math.max(extMax, 1e-4);            // exaggeration scale

    var clampY = 64, baseLen = 130, cx = W * 0.44;
    // ceiling hatching
    ctx.strokeStyle = MUTED; ctx.lineWidth = 2;
    line(ctx, cx - 90, clampY, cx + 90, clampY, MUTED, 2);
    ctx.lineWidth = 1;
    for (var hx = cx - 90; hx < cx + 90; hx += 10) line(ctx, hx, clampY, hx - 8, clampY - 10, '#C3CDDD', 1);
    txt(ctx, 'clamp', cx + 96, clampY - 2, { color: MUTED, size: 10.5, align: 'left' });

    // wire + hanger
    var resp = (r.peak > r.F) ? P.unloadingResponse(r.F, r.peak, p.L, p.A, mat) : P.loadingResponse(r.F, p.L, p.A, mat);
    var extPx = resp.extension * pxPerM;
    var wireTop = clampY, wireBot = clampY + baseLen + extPx;
    // original-length reference line
    var origBot = clampY + baseLen;
    line(ctx, cx - 70, origBot, cx + 70, origBot, '#C3CDDD', 1);
    ctx.setLineDash([4, 4]);
    line(ctx, cx - 70, wireBot, cx + 70, wireBot, resp.permanentSet > 0 ? CORAL : BLUE, 1.2);
    ctx.setLineDash([]);
    txt(ctx, 'unstretched length L = ' + U.fmt(p.L, 1) + ' m', cx - 76, origBot + 14, { color: MUTED, size: 10.5, align: 'left' });

    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    line(ctx, cx, wireTop, cx, wireBot, INK, 3);
    // hanger + weights
    var hw = 84;
    roundRect(ctx, cx - hw / 2, wireBot, hw, 10, 3); ctx.fillStyle = '#2B3B5C'; ctx.fill();
    var nW = Math.min(8, Math.ceil(r.F / 50));
    for (var i = 0; i < nW; i++) {
      ctx.fillStyle = i % 2 ? '#41527A' : '#2B3B5C';
      roundRect(ctx, cx - hw / 2 + 8 + i * 9, wireBot + 10, 7, 22, 2); ctx.fill();
    }
    txt(ctx, 'load ' + U.fmt(r.F, 0) + ' N', cx, wireBot + 48, { color: INK, size: 12, weight: 600 });

    // extension ruler (right side), mm scale
    var rx = cx + 150;
    line(ctx, rx, origBot, rx, origBot + 200, TRACK, 1.5);
    for (var mm = 0; mm <= Math.ceil(extMax * 1000); mm += 5) {
      var y = origBot + mm / 1000 * pxPerM;
      if (y > origBot + 200) break;
      line(ctx, rx, y, rx + (mm % 10 === 0 ? 12 : 6), y, '#C3CDDD', 1);
      if (mm % 10 === 0) txt(ctx, mm + ' mm', rx + 16, y + 3, { color: MUTED, size: 10, align: 'left' });
    }
    // current extension marker on ruler
    var ey = origBot + resp.extension * pxPerM;
    ctx.fillStyle = resp.permanentSet > 0 ? CORAL : BLUE;
    ctx.beginPath(); ctx.moveTo(rx - 6, ey); ctx.lineTo(rx - 14, ey - 5); ctx.lineTo(rx - 14, ey + 5); ctx.closePath(); ctx.fill();
    // elastic-limit load marker
    var yl = origBot + P.loadingResponse(Fy, p.L, p.A, mat).extension * pxPerM;
    if (yl < origBot + 205) {
      line(ctx, rx - 40, yl, rx + 40, yl, CORAL, 1.2);
      txt(ctx, 'elastic limit ≈ ' + U.fmt(Fy, 0) + ' N', rx - 44, yl - 4, { color: CORAL, size: 10, align: 'right' });
    }
    txt(ctx, 'extension drawn ×' + U.fmt(pxPerM, 0) + ' (exaggerated)', 12, 18, { color: MUTED, size: 10.5, align: 'left' });

    // readouts
    if (G['m-ext']) G['m-ext'].innerHTML = U.fmt(resp.extension * 1000, 2) + ' <span class="unit">mm</span>';
    if (G['m-set']) G['m-set'].innerHTML = U.fmt(resp.permanentSet * 1000, 2) + ' <span class="unit">mm</span>';
    if (G['m-stress']) G['m-stress'].innerHTML = U.sci(resp.stress, 2) + ' <span class="unit">Pa</span>';
    if (G['m-strain']) G['m-strain'].innerHTML = U.sci(resp.strain, 2);
    if (G['m-status']) {
      var st;
      if (r.peak > Fy) st = 'Beyond the elastic limit — unloading leaves a permanent set of ' + U.fmt(resp.permanentSet * 1000, 1) + ' mm. The wire has been permanently deformed.';
      else if (r.F > 0) st = 'Within the elastic region — remove the load and the wire returns exactly to ' + U.fmt(p.L, 1) + ' m.';
      else if (r.peak > 0) st = 'Unloaded. Residual set: ' + U.fmt(resp.permanentSet * 1000, 1) + ' mm' + (resp.permanentSet > 0 ? ' — the deformation was plastic.' : ' — fully elastic, nothing permanent.');
      else st = 'Virgin wire. Set a load and press Run — or drag the load slider directly.';
      G['m-status'].textContent = st;
    }

    // load–extension graph
    if (G['graph-canvas']) {
      var loadPts = [], unloadPts = [];
      for (var Fv = 0; Fv <= FmaxPx; Fv += FmaxPx / 60) loadPts.push({ x: P.loadingResponse(Fv, p.L, p.A, mat).extension * 1000, y: Fv });
      if (r.peak > 0) for (var Fv2 = r.peak; Fv2 >= 0; Fv2 -= r.peak / 40) {
        var u = P.unloadingResponse(Fv2, r.peak, p.L, p.A, mat);
        unloadPts.push({ x: u.extension * 1000, y: Fv2 });
      }
      miniPlot(G['graph-canvas'], {
        series: [
          { pts: loadPts, color: CORAL, label: 'loading' },
          { pts: unloadPts, color: BLUE, label: 'unloading', dashed: true }
        ],
        markers: [
          { x: P.loadingResponse(Fy, p.L, p.A, mat).extension * 1000, y: Fy, color: CORAL, label: 'elastic limit' }
        ],
        point: { x: resp.extension * 1000, y: r.F, color: INK },
        xLabel: 'Extension ΔL (mm)', yLabel: 'Load F (N)'
      });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = r.phase === 'idle'
        ? (r.peak > 0 ? 'Load removed · set ' + U.fmt(resp.permanentSet * 1000, 1) + ' mm' : 'Ready · fresh ' + mat.name.toLowerCase() + ' wire')
        : (r.phase === 'down' ? 'Unloading…' : 'Loading…') + ' F = ' + U.fmt(r.F, 0) + ' N';
    }
  }

  /* ================= MODE 'curve' ================= */

  function initCurve() {
    S.mode = 'curve';
    S.p = { mat: 'steel', A: 1e-6 };
    S.run = { e: 0, phase: 'idle' };
    if (G['mat']) G['mat'].addEventListener('change', function () {
      S.p.mat = G['mat'].value; S.run = { e: 0, phase: 'idle' };
      if (btns) btns.set('idle'); drawCurve();
    });
    K.bindSlider('e', function (v) {
      var mat = P.MATERIALS[S.p.mat];
      S.run.e = v / 1000 * mat.fractureStrain;
      if (S.run.phase !== 'idle') { loop.stop(); S.run.phase = 'idle'; btns.set('idle'); }
      drawCurve();
    }, function (v) {
      var mat = P.MATERIALS[S.p.mat];
      return U.sci(v / 1000 * mat.fractureStrain, 2);
    });
    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        var mat = P.MATERIALS[S.p.mat];
        S.run.e += mat.fractureStrain / 9 * dt;
        if (S.run.e >= mat.fractureStrain) { S.run.e = mat.fractureStrain; return false; }
        return true;
      },
      draw: drawCurve
    });
    btns = K.runButtons({
      onRun: function () {
        var mat = P.MATERIALS[S.p.mat];
        if (S.run.e >= mat.fractureStrain) { S.run.e = 0; }
        S.run.phase = 'pulling'; loop.start(); btns.set('running');
      },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { loop.stop(); S.run = { e: 0, phase: 'idle' }; btns.set('idle'); drawCurve(); }
    });
    btns.set('idle');
    drawCurve();
  }

  function drawCurve() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var mat = P.MATERIALS[S.p.mat], p = S.p, r = S.run;
    var sig = P.stressAtStrain(r.e, mat);
    var region = P.regionAtStrain(r.e, mat);

    /* --- tensile tester: frame, grips, sample --- */
    var midX = W * 0.5, topY = 40, botY = H - 46;
    line(ctx, 40, topY, 40, botY, TRACK, 3); line(ctx, 40, topY, midX - 60, topY, TRACK, 3);
    line(ctx, 40, botY, midX - 60, botY, TRACK, 3);
    txt(ctx, 'tensile tester', 40, topY - 10, { color: MUTED, size: 10.5, align: 'left' });

    var gauge0 = 150;                                   // px at zero strain
    var gaugeLen = gauge0 * (1 + Math.min(r.e, mat.fractureStrain) * 0.55); // visual exaggeration
    var sTop = topY + 46, sBot = sTop + gaugeLen;
    var sh = 26;                                        // sample half-width
    var neck = (region === 'necking' || region === 'fractured') ? 0.45 : 1;
    // grips
    ctx.fillStyle = '#41527A';
    roundRect(ctx, midX - 34, sTop - 34, 68, 30, 4); ctx.fill();
    roundRect(ctx, midX - 34, sBot + 4, 68, 30, 4); ctx.fill();
    // sample (hourglass when necking)
    ctx.strokeStyle = INK; ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(midX - sh, sTop);
    ctx.bezierCurveTo(midX - sh * neck, (sTop + sBot) / 2, midX - sh * neck, (sTop + sBot) / 2, midX - sh, sBot);
    ctx.lineTo(midX + sh, sBot);
    ctx.bezierCurveTo(midX + sh * neck, (sTop + sBot) / 2, midX + sh * neck, (sTop + sBot) / 2, midX + sh, sTop);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (region === 'fractured') {
      // split the sample
      ctx.fillStyle = '#FAF8F3';
      ctx.fillRect(midX - sh - 2, (sTop + sBot) / 2 - 7, 2 * sh + 4, 14);
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX - sh, (sTop + sBot) / 2 - 7); ctx.lineTo(midX - 6, (sTop + sBot) / 2 + 3);
      ctx.lineTo(midX + 2, (sTop + sBot) / 2 - 5); ctx.lineTo(midX + sh, (sTop + sBot) / 2 + 7);
      ctx.stroke();
      txt(ctx, 'FRACTURED', midX, (sTop + sBot) / 2 + 26, { color: CORAL, size: 13, weight: 700 });
    }
    txt(ctx, 'sample: ' + mat.name + ' · A = 1 mm²', midX, botY + 26, { color: MUTED, size: 10.5 });

    /* --- current force arrow --- */
    var FkN = sig * p.A / 1000;
    if (FkN > 0 && region !== 'fractured') {
      arrow(ctx, midX + sh + 24, sTop + 20, 0, 34, CORAL, 'F = ' + U.fmt(FkN, 0) + ' kN');
    }

    /* --- readouts --- */
    if (G['m-sig']) G['m-sig'].innerHTML = region === 'fractured' ? '0 <span class="unit">MPa</span>' : U.fmt(sig / 1e6, 0) + ' <span class="unit">MPa</span>';
    if (G['m-eps']) G['m-eps'].innerHTML = U.fmt(r.e * 100, r.e < 0.01 ? 3 : 1) + ' <span class="unit">%</span>';
    if (G['m-force']) G['m-force'].innerHTML = (region === 'fractured' ? '0' : U.fmt(sig * p.A, 0)) + ' <span class="unit">N</span>';
    if (G['m-region']) {
      var RL = {
        elastic: ['Elastic (Hooke)', 'var(--ok)'],
        plastic: ['Plastic — permanent', 'var(--warn)'],
        necking: ['Necking', 'var(--warn)'],
        fractured: ['Fractured', 'var(--err)']
      }[region];
      G['m-region'].innerHTML = RL[0];
      G['m-region'].style.color = RL[1];
    }
    if (G['m-wvol']) {
      // energy absorbed per unit volume: trapezoid integral of the model curve
      var acc = 0, n = 80, prev = 0;
      for (var i = 1; i <= n; i++) {
        var ei = r.e * i / n;
        var si = P.stressAtStrain(ei, mat);
        acc += 0.5 * (si + prev) * (r.e / n);
        prev = si;
      }
      G['m-wvol'].innerHTML = U.sci(acc, 3) + ' <span class="unit">J/m³</span>';
    }

    /* --- stress–strain graph with labelled markers --- */
    if (G['graph-canvas']) {
      var curve = P.stressStrainCurve(mat);
      var mks = [];
      if (curve.markers.yield) mks.push({ x: curve.markers.yield.x, y: curve.markers.yield.y / 1e6, color: BLUE, label: 'yield' });
      if (curve.markers.ultimate && isFinite(mat.yieldStress)) mks.push({ x: curve.markers.ultimate.x, y: curve.markers.ultimate.y / 1e6, color: MINT, label: 'ultimate' });
      if (curve.markers.fracture) mks.push({ x: curve.markers.fracture.x, y: curve.markers.fracture.y / 1e6, color: CORAL, label: 'fracture' });
      miniPlot(G['graph-canvas'], {
        series: [{ pts: curve.points.map(function (pt) { return { x: pt.x, y: pt.y / 1e6 }; }), color: CORAL, label: mat.name + ' σ–ε' }],
        markers: mks,
        point: { x: Math.min(r.e, mat.fractureStrain), y: sig / 1e6, color: INK },
        xLabel: 'Strain ε (dimensionless)', yLabel: 'Stress σ (MPa)'
      });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = region === 'fractured'
        ? 'Fractured at ε = ' + U.fmt(mat.fractureStrain * 100, 0) + '% — reset to test a new sample'
        : r.phase === 'idle' ? 'Ready · strain ' + U.fmt(r.e * 100, 2) + '% · region: ' + region
          : 'Pulling… ε = ' + U.fmt(r.e * 100, 2) + '%';
    }
  }

  /* ================= MODE 'determine' ================= */

  function initDetermine() {
    S.mode = 'determine';
    S.p = { mat: 'steel', L: 2, d: 1.128e-3, m: 0, g: 9.81 };
    S.data = [];
    S.auto = null;
    if (G['mat']) G['mat'].addEventListener('change', function () {
      S.p.mat = G['mat'].value; S.data = []; renderData(); drawDetermine();
    });
    K.bindSlider('L', function (v) { S.p.L = v; S.data = []; renderData(); drawDetermine(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('d', function (v) { S.p.d = v / 1000; S.data = []; renderData(); drawDetermine(); }, function (v) { return U.fmt(v, 2) + ' mm'; });
    K.bindSlider('m', function (v) { S.p.m = v; drawDetermine(); }, function (v) { return U.fmt(v, 1) + ' kg'; });
    if (G['record']) G['record'].addEventListener('click', function () { recordReading(); });
    if (G['clear']) G['clear'].addEventListener('click', function () { S.data = []; renderData(); drawDetermine(); });

    loop = K.makeLoop({
      subDt: 1 / 30,
      step: function (dt) {
        if (!S.auto) return false;
        S.auto.t += dt;
        if (S.auto.t >= 0.4) {
          S.auto.t = 0;
          S.p.m = Math.min(10, S.p.m + 0.5);
          if (G['m'] && G['m'].value !== String(S.p.m)) {
            G['m'].value = S.p.m;
            G['m'].dispatchEvent(new Event('input'));
          }
          recordReading(true);
          if (S.p.m >= 10) { S.auto = null; return false; }
        }
        return true;
      },
      draw: drawDetermine
    });
    btns = K.runButtons({
      onRun: function () { S.auto = { t: 0 }; loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () {
        loop.stop(); S.auto = null; S.data = []; S.p.m = 0;
        if (G['m']) { G['m'].value = 0; G['m'].dispatchEvent(new Event('input')); }
        renderData(); btns.set('idle'); drawDetermine();
      }
    });
    btns.set('idle');
    renderData();
    drawDetermine();
  }

  function recordReading(silent) {
    var p = S.p, mat = P.MATERIALS[p.mat];
    if (p.m <= 0) { if (!silent) U.toast('Hang some mass first — set m above zero.', 'warn'); return; }
    var A = P.area(p.d);
    var F = p.m * p.g;
    var dL = P.elasticExtension(F, p.L, A, mat.Y);
    // replace an existing reading at the same load
    S.data = S.data.filter(function (row) { return Math.abs(row.F - F) > 1e-9; });
    S.data.push({ m: p.m, F: F, dL: dL, sig: F / A, eps: dL / p.L });
    S.data.sort(function (a, b) { return a.F - b.F; });
    renderData();
    drawDetermine();
  }

  function renderData() {
    if (!G['data-body']) return;
    if (!S.data.length) {
      G['data-body'].innerHTML = '<tr><td colspan="5" class="txt muted" style="text-align:center;padding:14px">No readings yet — set a mass and press Record reading (or Run to auto-survey 0.5 → 10 kg).</td></tr>';
      return;
    }
    G['data-body'].innerHTML = S.data.map(function (r) {
      return '<tr><td class="txt">' + U.fmt(r.m, 1) + ' kg</td><td>' + U.fmt(r.F, 1) + ' N</td><td>' +
        U.fmt(r.dL * 1000, 3) + ' mm</td><td>' + U.fmt(r.sig / 1e6, 1) + ' MPa</td><td>' +
        U.sci(r.eps, 2) + '</td></tr>';
    }).join('');
  }

  function drawDetermine() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.p, mat = P.MATERIALS[p.mat];
    var A = P.area(p.d), F = p.m * p.g;
    var dL = P.elasticExtension(F, p.L, A, mat.Y);

    /* apparatus: support, wire, hanger, vernier (shared vertical scale) */
    var clampY = 56, cx = W * 0.36;
    line(ctx, cx - 80, clampY, cx + 80, clampY, MUTED, 2);
    for (var hx = cx - 80; hx < cx + 80; hx += 10) line(ctx, hx, clampY, hx - 8, clampY - 10, '#C3CDDD', 1);
    // extension scale: up to 180 px for the largest possible reading on this wire
    var dLmax = P.elasticExtension(10 * p.g, p.L, A, mat.Y);
    var vs = Math.min(40000, 180 / Math.max(dLmax, 1e-6));   // px per metre of extension
    var wireLen = 150 + dL * vs;
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    line(ctx, cx, clampY, cx, clampY + wireLen, INK, 3);
    roundRect(ctx, cx - 46, clampY + wireLen, 92, 10, 3); ctx.fillStyle = '#2B3B5C'; ctx.fill();
    var nW = Math.min(8, Math.ceil(p.m / 1.5));
    for (var i = 0; i < nW; i++) {
      ctx.fillStyle = i % 2 ? '#41527A' : '#2B3B5C';
      roundRect(ctx, cx - 38 + i * 10, clampY + wireLen + 10, 8, 26, 2); ctx.fill();
    }
    txt(ctx, U.fmt(p.m, 1) + ' kg', cx, clampY + wireLen + 52, { color: INK, size: 12, weight: 600 });
    txt(ctx, 'Searle-type wire · ' + mat.name + ' · L = ' + U.fmt(p.L, 2) + ' m', 12, 18, { color: MUTED, size: 10.5, align: 'left' });

    /* vernier strip (right of the wire), in mm of extension */
    var vx = cx + 130, vy0 = clampY + 150;
    line(ctx, vx, vy0 - 20, vx, vy0 + 110, TRACK, 1.5);
    var mmPx = vs * 0.001;
    for (var t = 0; t * mmPx <= 108; t++) {
      var ty = vy0 + t * mmPx;
      line(ctx, vx, ty, vx + (t % 5 === 0 ? 12 : 6), ty, '#C3CDDD', 1);
      if (t % 5 === 0) txt(ctx, t + ' mm', vx - 8, ty + 2, { color: MUTED, size: 9, align: 'right' });
    }
    var vReadY = vy0 + (dL * 1000) * mmPx;
    line(ctx, vx - 26, vReadY, vx + 26, vReadY, CORAL, 1.6);
    txt(ctx, 'vernier ΔL = ' + U.fmt(dL * 1000, 3) + ' mm', vx + 32, vy0 + 16, { color: CORAL, size: 11, weight: 600, align: 'left' });
    txt(ctx, 'scale magnified', vx, vy0 + 122, { color: MUTED, size: 9.5 });

    /* micrometer note */
    txt(ctx, 'micrometer: d = ' + U.fmt(p.d * 1000, 2) + ' mm → A = ' + U.sci(A, 2) + ' m²', 12, H - 14, { color: MUTED, size: 10.5, align: 'left' });

    /* readouts */
    if (G['m-a']) G['m-a'].innerHTML = U.sci(A, 2) + ' <span class="unit">m²</span>';
    if (G['m-f']) G['m-f'].innerHTML = U.fmt(F, 1) + ' <span class="unit">N</span>';
    if (G['m-dl']) G['m-dl'].innerHTML = U.fmt(dL * 1000, 3) + ' <span class="unit">mm</span>';
    if (G['m-y']) {
      if (S.data.length >= 2) {
        var pts = S.data.map(function (r) { return { x: r.eps, y: r.sig }; });
        var fit = P.leastSquares(pts);
        G['m-y'].innerHTML = U.fmt(fit.m / 1e9, 1) + ' <span class="unit">GPa</span>';
        if (G['m-yerr']) {
          var err = (fit.m - mat.Y) / mat.Y * 100;
          G['m-yerr'].innerHTML = (err >= 0 ? '+' : '') + U.fmt(err, 1) + ' <span class="unit">%</span>';
          G['m-yerr'].style.color = Math.abs(err) < 5 ? 'var(--ok)' : 'var(--warn)';
        }
      } else {
        G['m-y'].innerHTML = '—';
        if (G['m-yerr']) { G['m-yerr'].innerHTML = 'need ≥ 2 readings'; G['m-yerr'].style.color = ''; }
      }
    }
    if (G['m-note']) {
      G['m-note'].textContent = S.data.length >= 2
        ? 'Gradient of the σ–ε line = Y (computed from ' + S.data.length + ' readings; true value ' + U.fmt(mat.Y / 1e9, 0) + ' GPa).'
        : 'Record at least two different loads — the gradient of stress vs strain is the answer.';
    }

    /* σ–ε graph with data + fit */
    if (G['graph-canvas']) {
      if (!graph) graph = new N.Graph(G['graph-canvas']);
      var series = [];
      if (S.data.length) series.push({ points: S.data.map(function (r) { return { x: r.eps, y: r.sig / 1e6 }; }), color: CORAL, label: 'readings σ vs ε' });
      if (S.data.length >= 2) {
        var ft = P.leastSquares(S.data.map(function (r) { return { x: r.eps, y: r.sig }; }));
        var x2 = S.data[S.data.length - 1].eps * 1.05;
        series.push({ points: [{ x: 0, y: ft.c / 1e6 }, { x: x2, y: (ft.m * x2 + ft.c) / 1e6 }], color: BLUE, dashed: true, label: 'fit: gradient = ' + U.fmt(ft.m / 1e9, 1) + ' GPa' });
      }
      graph.setSeries(series, { xLabel: 'Strain ε', yLabel: 'Stress σ (MPa)' });
      if (S.data.length) {
        var cur = { x: dL / p.L, y: (F / A) / 1e6 };
        graph.setMarker(cur.x, cur.y, INK);
      }
      graph.draw();
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = S.data.length
        ? S.data.length + ' readings recorded · current: ' + U.fmt(F, 1) + ' N, ΔL = ' + U.fmt(dL * 1000, 3) + ' mm'
        : 'Set the wire geometry, hang a mass, record readings';
    }
  }

  /* ================= MODE 'energy' ================= */

  function initEnergy() {
    S.mode = 'energy';
    S.p = { obj: 'spring', k: 300, L: 2, d: 1.128e-3, pct: 0, g: 9.81 };
    S.run = { phase: 'idle' };
    var objs = {
      spring: { k: null, xFull: 0.30, yield: Infinity, name: 'Spring (ideal Hooke)' },
      wire: { k: null, xFull: null, yield: null, name: 'Steel wire' },
      rubber: { k: 80, xFull: 0.50, yield: Infinity, name: 'Rubber band' }
    };
    S.objs = objs;
    if (G['obj']) G['obj'].addEventListener('change', function () {
      S.p.obj = G['obj'].value; S.p.pct = 0; S.run.phase = 'idle';
      if (btns) btns.set('idle');
      refreshObjControls(); drawEnergy();
    });
    refreshObjControls();
    K.bindSlider('k', function (v) { S.p.k = v; drawEnergy(); }, function (v) { return U.fmt(v, 0) + ' N/m'; });
    K.bindSlider('L', function (v) { S.p.L = v; drawEnergy(); }, function (v) { return U.fmt(v, 2) + ' m'; });
    K.bindSlider('d', function (v) { S.p.d = v / 1000; drawEnergy(); }, function (v) { return U.fmt(v, 2) + ' mm'; });
    K.bindSlider('x', function (v) {
      S.p.pct = v;
      if (S.run.phase !== 'idle') { loop.stop(); S.run.phase = 'idle'; btns.set('idle'); }
      drawEnergy();
    }, function (v) { return U.fmt(v, 0) + ' %'; });
    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        S.p.pct += (S.run.phase === 'up' ? 22 : -22) * dt;
        if (S.run.phase === 'up' && S.p.pct >= 100) { S.p.pct = 100; S.run.phase = 'down'; }
        else if (S.run.phase === 'down' && S.p.pct <= 0) { S.p.pct = 0; S.run.phase = 'idle'; return false; }
        if (G['x']) { G['x'].value = S.p.pct; }
        var lab = document.getElementById('x-val');
        if (lab) lab.innerHTML = U.fmt(S.p.pct, 0) + ' %';
        return true;
      },
      draw: drawEnergy
    });
    btns = K.runButtons({
      onRun: function () { S.run.phase = 'up'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (loop.isRunning()) { loop.stop(); btns.set('paused'); }
        else { loop.start(); btns.set('running'); }
      },
      onReset: function () { loop.stop(); S.p.pct = 0; S.run.phase = 'idle'; btns.set('idle'); drawEnergy(); }
    });
    btns.set('idle');
    drawEnergy();
  }

  function refreshObjControls() {
    // show/hide geometry controls depending on the object
    ['k-field', 'L-field', 'd-field'].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.style.display =
        (id === 'k-field' && S.p.obj === 'spring') ? '' :
          (id === 'k-field' ? 'none' : (S.p.obj === 'wire' ? '' : 'none'));
    });
  }

  function energyModel() {
    var p = S.p, steel = P.MATERIALS.steel;
    if (p.obj === 'wire') {
      var A = P.area(p.d);
      var k = P.stiffness(A, steel.Y, p.L);            // N/m
      var xy = steel.yieldStress * p.L / steel.Y;      // yield extension (m)
      var xFull = 2 * xy;                              // allow going past yield
      var x = p.pct / 100 * xFull;
      var F, work, stored, set;
      if (x <= xy) {
        F = k * x; work = 0.5 * F * x; stored = work; set = 0;
      } else {
        var kh = steel.hardening * A / p.L;            // hardening slope in F–x
        F = steel.yieldStress * A + kh * (x - xy);
        work = 0.5 * steel.yieldStress * A * xy + 0.5 * (steel.yieldStress * A + F) * (x - xy);
        stored = P.storedEnergy(F, p.L, A, steel);
        set = x - F / k;                               // permanent stretch on unload
      }
      return { k: k, x: x, xFull: xFull, F: F, work: work, stored: stored, diss: work - stored, set: set, xy: xy, unit: 'mm', A: A };
    }
    var k = p.obj === 'spring' ? p.k : 80;
    var xFull = p.obj === 'spring' ? 0.30 : 0.50;
    var x = p.pct / 100 * xFull;
    var F = k * x;
    return { k: k, x: x, xFull: xFull, F: F, work: 0.5 * F * x, stored: 0.5 * F * x, diss: 0, set: 0, xy: Infinity, unit: 'm', A: 0 };
  }

  function drawEnergy() {
    var cv = G['sim-canvas']; if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var p = S.p, M = energyModel();
    var isWire = p.obj === 'wire';

    /* wall on the left, spring/wire, pulling force */
    var wallX = 64, anchorY = H * 0.52;
    ctx.strokeStyle = MUTED; ctx.lineWidth = 2;
    line(ctx, wallX, anchorY - 90, wallX, anchorY + 90, MUTED, 3);
    for (var hy = anchorY - 90; hy < anchorY + 90; hy += 12) line(ctx, wallX, hy, wallX - 10, hy + 8, '#C3CDDD', 1);
    var span = W - wallX - 120;
    var xPx = M.x / M.xFull * (span * 0.55);
    var endX = wallX + 40 + xPx;
    if (isWire) {
      line(ctx, wallX, anchorY, endX, anchorY, INK, 4);
      txt(ctx, 'steel wire (k = AY/L = ' + U.sci(M.k, 2) + ' N/m)', wallX + 8, anchorY - 18, { color: MUTED, size: 10.5, align: 'left' });
    } else {
      zigzag(ctx, wallX, anchorY, endX, 16, 12, p.obj === 'rubber' ? MINT : CORAL);
      txt(ctx, (p.obj === 'rubber' ? 'rubber band' : 'spring') + ' · k = ' + U.fmt(M.k, 0) + ' N/m', wallX + 8, anchorY - 26, { color: MUTED, size: 10.5, align: 'left' });
    }
    // hand/force arrow
    arrow(ctx, endX + 8, anchorY, Math.max(30, Math.min(90, M.F * 0.35)), 0, CORAL,
      'F = ' + U.fmt(M.F, M.F < 10 ? 1 : 0) + ' N');
    // yield marker on the track
    if (isWire) {
      var yx = wallX + 40 + M.xy / M.xFull * span * 0.55;
      line(ctx, yx, anchorY - 60, yx, anchorY + 60, CORAL, 1.2);
      ctx.setLineDash([4, 4]);
      line(ctx, yx, anchorY - 60, yx, anchorY - 84, CORAL, 1);
      ctx.setLineDash([]);
      txt(ctx, 'yield at x = ' + U.fmt(M.xy * 1000, 2) + ' mm', yx, anchorY - 70, { color: CORAL, size: 10, align: 'center' });
    }
    // stretch ruler
    txt(ctx, 'x = ' + (isWire ? U.fmt(M.x * 1000, 2) + ' mm' : U.fmt(M.x, 3) + ' m'), endX, anchorY + 34, { color: INK, size: 11.5, weight: 600, align: 'center' });

    /* energy bars */
    var bx = W - 150, bw = 92, by = H - 90, bh = 130;
    var wmax = Math.max(M.work, 1e-9);
    ctx.fillStyle = '#F2F6EC';
    roundRect(ctx, bx, by - bh, bw, bh, 4); ctx.fill();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1; ctx.stroke();
    var hStored = M.stored / wmax * (bh - 8);
    var hDiss = M.diss / wmax * (bh - 8);
    ctx.fillStyle = 'rgba(157,217,199,.85)';
    roundRect(ctx, bx + 4, by - 4 - hStored, bw / 2 - 6, Math.max(hStored, 0), 3); ctx.fill();
    ctx.fillStyle = 'rgba(255,107,80,.55)';
    roundRect(ctx, bx + bw / 2 + 2, by - 4 - hDiss, bw / 2 - 6, Math.max(hDiss, 0), 3); ctx.fill();
    txt(ctx, 'stored', bx + bw / 4, by + 12, { color: MINT, size: 10, align: 'center', weight: 700 });
    txt(ctx, 'heat', bx + 3 * bw / 4, by + 12, { color: CORAL, size: 10, align: 'center', weight: 700 });
    txt(ctx, 'U = ' + U.fmt(M.stored, 3) + ' J', bx + bw / 4, by - bh - 18, { color: MINT, size: 10.5, align: 'center', weight: 700 });
    txt(ctx, U.fmt(M.diss, 3) + ' J', bx + 3 * bw / 4, by - bh - 18, { color: CORAL, size: 10.5, align: 'center', weight: 700 });

    /* readouts */
    if (G['m-fnow']) G['m-fnow'].innerHTML = U.fmt(M.F, M.F < 10 ? 1 : 0) + ' <span class="unit">N</span>';
    if (G['m-xnow']) G['m-xnow'].innerHTML = isWire ? U.fmt(M.x * 1000, 2) + ' <span class="unit">mm</span>' : U.fmt(M.x, 3) + ' <span class="unit">m</span>';
    if (G['m-u']) G['m-u'].innerHTML = U.fmt(M.stored, 3) + ' <span class="unit">J</span>';
    if (G['m-w']) G['m-w'].innerHTML = U.fmt(M.work, 3) + ' <span class="unit">J</span>';
    if (G['m-diss']) G['m-diss'].innerHTML = U.fmt(M.diss, 3) + ' <span class="unit">J</span>';
    if (G['m-estatus']) {
      G['m-estatus'].textContent = isWire
        ? (M.set > 0
          ? 'Past yield: only ' + U.fmt(100 * M.stored / Math.max(M.work, 1e-12), 0) + '% of the work is recoverable — the rest has become heat and a permanent set of ' + U.fmt(M.set * 1000, 2) + ' mm.'
          : 'Within the elastic limit: all the work done is stored and comes back on release (U = ½FΔL).')
        : 'Ideal Hooke ' + (p.obj === 'spring' ? 'spring' : 'band') + ': work done equals stored energy exactly (U = ½kx²).';
    }

    /* F–x graph with shaded areas */
    if (G['graph-canvas']) {
      var load = [], unload = [], xscale = isWire ? 1000 : 1; // plot in mm for wires
      var n = 50;
      for (var i = 0; i <= n; i++) {
        var xt = M.xFull * i / n;
        var Ft;
        if (isWire) {
          var A = M.A, xy = M.xy;
          Ft = xt <= xy ? M.k * xt : P.MATERIALS.steel.yieldStress * A + (P.MATERIALS.steel.hardening * A / p.L) * (xt - xy);
        } else Ft = M.k * xt;
        load.push({ x: xt * xscale, y: Ft });
      }
      if (isWire && M.set > 0) {
        for (var j = n; j >= 0; j--) {
          var xt2 = M.xFull * j / n;
          var Ft2 = xt2 <= M.set ? 0 : M.k * (xt2 - M.set);
          unload.push({ x: xt2 * xscale, y: Math.min(Ft2, M.F) });
        }
      } else {
        for (var j2 = n; j2 >= 0; j2--) unload.push({ x: M.xFull * j2 / n * xscale, y: M.k * (M.xFull * j2 / n) });
      }
      var fills = [{ pts: load.slice(0, Math.round(n * p.pct / 100) + 1).map(function (q) { return { x: q.x, y: q.y }; }), color: 'rgba(157,217,199,.4)' }];
      miniPlot(G['graph-canvas'], {
        series: [
          { pts: load, color: CORAL, label: 'loading F = kx' },
          { pts: unload, color: BLUE, label: 'unloading', dashed: true }
        ],
        fills: fills,
        markers: isWire ? [{ x: M.xy * xscale, y: P.MATERIALS.steel.yieldStress * M.A, color: CORAL, label: 'yield' }] : [],
        point: { x: M.x * xscale, y: M.F, color: INK },
        xLabel: isWire ? 'Extension x (mm)' : 'Stretch x (m)',
        yLabel: 'Force F (N)'
      });
    }
    if (G['sim-badge']) {
      G['sim-badge'].textContent = p.obj === 'wire'
        ? 'Steel wire · ' + U.fmt(p.L, 2) + ' m · d = ' + U.fmt(p.d * 1000, 2) + ' mm · x = ' + U.fmt(M.x * 1000, 2) + ' mm'
        : (p.obj === 'spring' ? 'Spring' : 'Rubber band') + ' · k = ' + U.fmt(M.k, 0) + ' N/m · x = ' + U.fmt(M.x, 2) + ' m';
    }
  }

  /* ================= shared drawing helpers ================= */

  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function txt(ctx, s, x, y, o) {
    ctx.fillStyle = (o && o.color) || INK;
    ctx.font = ((o && o.weight) || 400) + ' ' + ((o && o.size) || 11) + 'px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = (o && o.align) || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, x, y);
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
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 9 * Math.cos(ang - 0.42), y + dy - 9 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 9 * Math.cos(ang + 0.42), y + dy - 9 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) txt(ctx, label, x + dx + (dy === 0 ? (dx > 0 ? 34 : -34) : 0), y + dy - 12, { color: color, size: 10.5, weight: 600 });
  }
  function zigzag(ctx, x0, y, x1, amp, seg, color) {
    ctx.strokeStyle = color; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x0, y);
    var w = x1 - x0, n = Math.max(4, Math.round(w / seg));
    for (var i = 1; i < n; i++) ctx.lineTo(x0 + w * i / n, y + (i % 2 ? -amp : amp));
    ctx.lineTo(x1, y); ctx.stroke();
  }

  /* Small custom plot: series + labelled markers + shaded fills + a moving point. */
  function miniPlot(cv, cfg) {
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    var pad = { l: 60, r: 18, t: 16, b: 42 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    var xmax = 0, ymax = 0;
    cfg.series.forEach(function (s) { s.pts.forEach(function (q) { xmax = Math.max(xmax, q.x); ymax = Math.max(ymax, q.y); }); });
    (cfg.markers || []).forEach(function (m) { xmax = Math.max(xmax, m.x); ymax = Math.max(ymax, m.y); });
    if (cfg.point) { xmax = Math.max(xmax, cfg.point.x); ymax = Math.max(ymax, cfg.point.y); }
    if (cfg.xmax != null) xmax = cfg.xmax;
    if (cfg.ymax != null) ymax = cfg.ymax;
    if (!(xmax > 0)) xmax = 1;
    if (!(ymax > 0)) ymax = 1;
    function X(x) { return pad.l + x / xmax * pw; }
    function Y(y) { return pad.t + ph - y / ymax * ph; }

    // grid + tick labels
    ctx.font = '10.5px ui-monospace, Consolas, monospace';
    ctx.fillStyle = MUTED; ctx.strokeStyle = 'rgba(23,39,71,.08)'; ctx.lineWidth = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (var i = 0; i <= 4; i++) {
      var xv = xmax * i / 4, xx = X(xv);
      ctx.beginPath(); ctx.moveTo(xx, pad.t); ctx.lineTo(xx, pad.t + ph); ctx.stroke();
      ctx.fillText(fmtTick(xv), xx, pad.t + ph + 6);
    }
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (var j = 0; j <= 4; j++) {
      var yv = ymax * j / 4, yy = Y(yv);
      ctx.beginPath(); ctx.moveTo(pad.l, yy); ctx.lineTo(pad.l + pw, yy); ctx.stroke();
      ctx.fillText(fmtTick(yv), pad.l - 7, yy);
    }
    // axes
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph);
    ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    if (cfg.xLabel) ctx.fillText(cfg.xLabel, pad.l + pw / 2, H - 4);
    if (cfg.yLabel) {
      ctx.save();
      ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
      ctx.textBaseline = 'top'; ctx.fillText(cfg.yLabel, 0, 0);
      ctx.restore();
    }
    // fills (closed to the x axis)
    (cfg.fills || []).forEach(function (fl) {
      if (!fl.pts.length) return;
      ctx.fillStyle = fl.color;
      ctx.beginPath();
      ctx.moveTo(X(fl.pts[0].x), Y(0));
      fl.pts.forEach(function (q, k) { ctx.lineTo(X(q.x), Y(q.y)); });
      ctx.lineTo(X(fl.pts[fl.pts.length - 1].x), Y(0));
      ctx.closePath(); ctx.fill();
    });
    // series
    cfg.series.forEach(function (s) {
      if (!s.pts.length) return;
      ctx.strokeStyle = s.color; ctx.lineWidth = s.dashed ? 1.5 : 2;
      if (s.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      s.pts.forEach(function (q, k) { if (k === 0) ctx.moveTo(X(q.x), Y(q.y)); else ctx.lineTo(X(q.x), Y(q.y)); });
      ctx.stroke(); ctx.setLineDash([]);
    });
    // labelled markers
    (cfg.markers || []).forEach(function (m) {
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(X(m.x), Y(m.y), 4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
      txt(ctx, m.label, X(m.x) + 4, Y(m.y) - 10, { color: m.color, size: 10, weight: 700, align: 'left' });
    });
    // moving point
    if (cfg.point) {
      ctx.fillStyle = cfg.point.color;
      ctx.beginPath(); ctx.arc(X(cfg.point.x), Y(cfg.point.y), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    }
    // legend
    var leg = cfg.series.filter(function (s) { return s.label; });
    if (leg.length) {
      ctx.font = '11px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      var lx = pad.l + 10, ly = pad.t + 10;
      leg.forEach(function (s) {
        ctx.fillStyle = s.color;
        ctx.fillRect(lx, ly - 4, 14, 3.5);
        ctx.fillStyle = '#3E4F6D';
        ctx.fillText(s.label, lx + 20, ly - 2);
        ly += 16;
      });
    }
  }
  function fmtTick(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0)) return v.toExponential(0);
    return String(Math.round(v * 100) / 100);
  }
})(window.NERDLYY = window.NERDLYY || {});
