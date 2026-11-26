/* Nerdlyy — Vector Labs (Chapter 2). ONE engine, THREE pages:
   vectors-addition.html (mode 'add'), vector-components.html (mode
   'components'), vector-products.html (mode 'products') — each page sets
   window.LAB_CONFIG = { mode: '...' } before this script loads, and carries
   its own learn section, controls focus, prediction and quiz.
   Conventions on canvas: +x east (right), +y north (up), angles CCW from +x. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.vectors, K = N.labkit;
  var MODE = (window.LAB_CONFIG && window.LAB_CONFIG.mode) || 'add';
  var LAB = { add: 'vectors-addition', components: 'vector-components', products: 'vector-products' }[MODE];

  var COLORS = { a: '#FF6B50', b: '#4A7DE0', c: '#1E9E7B', r: '#172747', warn: '#B07E00', grid: 'rgba(23,39,71,.10)', grid5: 'rgba(23,39,71,.22)' };
  var UNIT = { add: 'm', components: 'N', products: 'N' };        // A is a force in products mode
  var B_UNIT = { products: 'm' };                                  // B is a displacement in products mode

  var S = {
    add: { count: 2, vecs: [{ mag: 6, deg: 0 }, { mag: 8, deg: 90 }, { mag: 5, deg: 210 }] },
    comp: { mag: 10, deg: 37, resolve: true, ax: 8, ay: 6 },
    prod: { a: { mag: 5, deg: 0 }, b: { mag: 4, deg: 60 } },
    animT: -1,          // -1 -> full static draw
    runState: 'idle'
  };
  var G = {}, R = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result'
    ].forEach(function (id) { G[id] = document.getElementById(id); });
    ['vec-count', 'c-group', 'rebuild-toggle', 'resolve-group', 'rebuild-group',
     'arith-line', 'eq-ax', 'eq-ay', 'eq-rebuild', 'eq-dot', 'eq-cross',
     'cross-dir-badge', 'drag-hint'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    bindControls();
    bindDragging();

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.animT += dt;
        var total = animTotal();
        if (S.animT >= total) { S.animT = total; S.runState = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        S.animT = 0; S.runState = 'running';
        loop.start(); btns.set('running');
      },
      onPause: function () {
        if (S.runState === 'running') { S.runState = 'paused'; loop.stop(); }
        else if (S.runState === 'paused') { S.runState = 'running'; loop.start(); }
        btns.set(S.runState); draw();
      },
      onReset: function () {
        loop.stop(); S.animT = -1; S.runState = 'idle';
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    bindPrediction();
    renderQuiz();

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  /* ---------------- controls (only what this page provides) ---------------- */
  function bindControls() {
    if (MODE === 'add') {
      if (G['vec-count']) {
        G['vec-count'].addEventListener('change', function () {
          S.add.count = parseInt(G['vec-count'].value, 10) || 2;
          if (G['c-group']) G['c-group'].style.display = S.add.count >= 3 ? '' : 'none';
          stopAnim(); draw();
        });
      }
      R.aMag = K.bindSlider('a-mag', setVec(0, 'mag'), lbl('m', 1));
      R.aDeg = K.bindSlider('a-deg', setVec(0, 'deg'), lbl('\u00b0', 0));
      R.bMag = K.bindSlider('b-mag', setVec(1, 'mag'), lbl('m', 1));
      R.bDeg = K.bindSlider('b-deg', setVec(1, 'deg'), lbl('\u00b0', 0));
      R.cMag = K.bindSlider('c-mag', setVec(2, 'mag'), lbl('m', 1));
      R.cDeg = K.bindSlider('c-deg', setVec(2, 'deg'), lbl('\u00b0', 0));
      if (G['c-group']) G['c-group'].style.display = S.add.count >= 3 ? '' : 'none';
    }

    if (MODE === 'components') {
      R.aMag = K.bindSlider('a-mag', function (v) { S.comp.mag = v; stopAnim(); draw(); }, lbl('N', 1));
      R.aDeg = K.bindSlider('a-deg', function (v) { S.comp.deg = v; stopAnim(); draw(); }, lbl('\u00b0', 0));
      R.ax = K.bindSlider('ax', function (v) { S.comp.ax = v; stopAnim(); draw(); }, lbl('N', 1));
      R.ay = K.bindSlider('ay', function (v) { S.comp.ay = v; stopAnim(); draw(); }, lbl('N', 1));
      if (G['rebuild-toggle']) {
        G['rebuild-toggle'].addEventListener('change', function () {
          S.comp.resolve = !G['rebuild-toggle'].checked;
          if (S.comp.resolve) {
            var pol = P.toPolar({ x: S.comp.ax, y: S.comp.ay });
            S.comp.mag = round5(pol.mag); S.comp.deg = Math.round(pol.deg);
            syncSlider(R.aMag, S.comp.mag); syncSlider(R.aDeg, S.comp.deg);
          } else {
            var c = P.fromPolar(S.comp.mag, S.comp.deg);
            S.comp.ax = round5(c.x); S.comp.ay = round5(c.y);
            syncSlider(R.ax, S.comp.ax); syncSlider(R.ay, S.comp.ay);
          }
          refreshModeGroups();
          stopAnim(); draw();
        });
      }
      refreshModeGroups();
    }

    if (MODE === 'products') {
      R.aMag = K.bindSlider('a-mag', function (v) { S.prod.a.mag = v; stopAnim(); draw(); }, lbl('N', 1));
      R.aDeg = K.bindSlider('a-deg', function (v) { S.prod.a.deg = v; stopAnim(); draw(); }, lbl('\u00b0', 0));
      R.bMag = K.bindSlider('b-mag', function (v) { S.prod.b.mag = v; stopAnim(); draw(); }, lbl('m', 1));
      R.bDeg = K.bindSlider('b-deg', function (v) { S.prod.b.deg = v; stopAnim(); draw(); }, lbl('\u00b0', 0));
    }
  }

  function refreshModeGroups() {
    if (G['resolve-group']) G['resolve-group'].style.display = S.comp.resolve ? '' : 'none';
    if (G['rebuild-group']) G['rebuild-group'].style.display = S.comp.resolve ? 'none' : '';
  }

  function setVec(i, key) {
    return function (v) { S.add.vecs[i][key] = v; stopAnim(); draw(); };
  }
  function lbl(unit, d) {
    return function (v) { return U.fmt(v, d) + ' ' + unit; };
  }
  function syncSlider(ref, v) { if (ref && ref.el) { ref.el.value = v; ref.refresh(); } }
  function round5(v) { return Math.round(v * 2) / 2; }
  /* display helper: flush floating-point dust (cos 90 deg etc.) to a clean 0 */
  function clean(v) { return Math.abs(v) < 5e-13 ? 0 : v; }
  function stopAnim() { if (S.runState === 'running' || S.runState === 'paused') { loop.stop(); S.runState = 'idle'; S.animT = -1; } else { S.animT = -1; } }

  /* ---------------- dragging ---------------- */
  function bindDragging() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    cv.style.touchAction = 'none';
    var drag = null;

    function toWorld(e) {
      var rect = cv.getBoundingClientRect();
      var g = geom();
      return { x: (e.clientX - rect.left - g.ox) / g.scale, y: (g.oy - (e.clientY - rect.top)) / g.scale };
    }

    cv.addEventListener('pointerdown', function (e) {
      var w = toWorld(e);
      var targets = dragTargets(); // [{x, y, ref}]
      var best = null, bd = 22 / geom().scale;
      targets.forEach(function (t) {
        var d = Math.hypot(t.x - w.x, t.y - w.y);
        if (d < bd) { bd = d; best = t; }
      });
      if (best) {
        drag = best;
        cv.setPointerCapture(e.pointerId);
        stopAnim();
        e.preventDefault();
      }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var w = toWorld(e);
      drag.move(w);
      draw();
    });
    function up() { drag = null; }
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
  }

  function dragTargets() {
    var out = [];
    if (MODE === 'add') {
      var comps = S.add.vecs.slice(0, S.add.count).map(function (v) { return P.fromPolar(v.mag, v.deg); });
      var tail = { x: 0, y: 0 };
      comps.forEach(function (c, i) {
        (function (i, tail) {
          out.push({
            x: tail.x + c.x, y: tail.y + c.y,
            move: function (w) {
              var rel = { x: w.x - tail.x, y: w.y - tail.y };
              var pol = P.toPolar(rel);
              S.add.vecs[i].mag = round5(pol.mag);
              S.add.vecs[i].deg = Math.round(pol.deg);
              syncSlider(R[i === 0 ? 'aMag' : i === 1 ? 'bMag' : 'cMag'], S.add.vecs[i].mag);
              syncSlider(R[i === 0 ? 'aDeg' : i === 1 ? 'bDeg' : 'cDeg'], S.add.vecs[i].deg);
            }
          });
        })(i, tail);
        tail = { x: tail.x + c.x, y: tail.y + c.y };
      });
    }
    if (MODE === 'components') {
      out.push({
        x: S.comp.resolve ? P.fromPolar(S.comp.mag, S.comp.deg).x : S.comp.ax,
        y: S.comp.resolve ? P.fromPolar(S.comp.mag, S.comp.deg).y : S.comp.ay,
        move: function (w) {
          if (S.comp.resolve) {
            var pol = P.toPolar(w);
            S.comp.mag = round5(pol.mag); S.comp.deg = Math.round(pol.deg);
            syncSlider(R.aMag, S.comp.mag); syncSlider(R.aDeg, S.comp.deg);
          } else {
            S.comp.ax = round5(w.x); S.comp.ay = round5(w.y);
            syncSlider(R.ax, S.comp.ax); syncSlider(R.ay, S.comp.ay);
          }
        }
      });
    }
    if (MODE === 'products') {
      out.push({
        x: P.fromPolar(S.prod.a.mag, S.prod.a.deg).x, y: P.fromPolar(S.prod.a.mag, S.prod.a.deg).y,
        move: function (w) {
          var pol = P.toPolar(w);
          S.prod.a.mag = round5(pol.mag); S.prod.a.deg = Math.round(pol.deg);
          syncSlider(R.aMag, S.prod.a.mag); syncSlider(R.aDeg, S.prod.a.deg);
        }
      });
      out.push({
        x: P.fromPolar(S.prod.b.mag, S.prod.b.deg).x, y: P.fromPolar(S.prod.b.mag, S.prod.b.deg).y,
        move: function (w) {
          var pol = P.toPolar(w);
          S.prod.b.mag = round5(pol.mag); S.prod.b.deg = Math.round(pol.deg);
          syncSlider(R.bMag, S.prod.b.mag); syncSlider(R.bDeg, S.prod.b.deg);
        }
      });
    }
    return out;
  }

  /* ---------------- prediction ---------------- */
  function bindPrediction() {
    var compute = {
      add: function () {
        var comps = S.add.vecs.slice(0, S.add.count).map(function (v) { return P.fromPolar(v.mag, v.deg); });
        var r = P.addAll(comps);
        return {
          actual: P.mag(r), unit: 'm', digits: 2,
          note: 'R\u2093 = ' + comps.map(function (c) { return U.fmt(clean(c.x), 2); }).join(' + ') + ' = ' + U.fmt(clean(r.x), 2) + ' m, R_y = ' +
            comps.map(function (c) { return U.fmt(clean(c.y), 2); }).join(' + ') + ' = ' + U.fmt(clean(r.y), 2) + ' m, so |R| = \u221a(' + U.fmt(clean(r.x), 2) + '\u00b2 + ' + U.fmt(clean(r.y), 2) + '\u00b2). Drag or set the vectors, then predict the resultant length.'
        };
      },
      components: function () {
        var c = P.fromPolar(S.comp.mag, S.comp.deg);
        return {
          actual: c.x, unit: 'N', digits: 2,
          note: 'A\u2093 = A cos \u03b8 = ' + U.fmt(S.comp.mag, 1) + ' N \u00d7 cos ' + U.fmt(S.comp.deg, 0) + '\u00b0. With A = 10 N at 37\u00b0 this is 8.0 N.'
        };
      },
      products: function () {
        var a = P.fromPolar(S.prod.a.mag, S.prod.a.deg), b = P.fromPolar(S.prod.b.mag, S.prod.b.deg);
        return {
          actual: P.dot(a, b), unit: 'J', digits: 2,
          note: 'A\u00b7B = |A||B| cos \u03b8 = ' + U.fmt(S.prod.a.mag, 1) + ' \u00d7 ' + U.fmt(S.prod.b.mag, 1) + ' \u00d7 cos ' + U.fmt(P.angleBetween(a, b), 1) + '\u00b0. With A = 5 N at 0\u00b0 and B = 4 m at 60\u00b0 this is 10 J.'
        };
      }
    }[MODE];
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: compute
    });
  }

  /* ---------------- quiz ---------------- */
  function renderQuiz() {
    if (!G['quiz-box']) return;
    var quizzes = {
      add: {
        title: 'Vector addition \u2014 check your understanding',
        questions: [
          {
            q: 'You walk 3 m east, then 4 m north. Your displacement is:',
            options: ['7 m', '5 m at 53\u00b0 north of east', '1 m north', '5 m south'],
            answer: 1,
            explain: 'Perpendicular legs: |R| = \u221a(3\u00b2 + 4\u00b2) = 5 m and \u03b8 = tan\u207b\u00b9(4/3) = 53\u00b0. The 7 m answer adds magnitudes \u2014 only legal for parallel vectors.'
          },
          {
            q: 'Adding a zero vector to A changes the resultant:',
            options: ['not at all \u2014 R = A', 'it doubles |R|', 'it reverses the direction', 'it halves |R|'],
            answer: 0,
            explain: 'Head plus tail of a zero vector is the same point: the head-to-tail chain advances nowhere. Try setting B = 0 in the lab and watch R sit exactly on A.'
          },
          {
            q: 'Two vectors of magnitudes 3 and 4 can NEVER have a resultant of:',
            options: ['7', '5', '9', '1'],
            answer: 2,
            explain: 'The resultant lies between |4 \u2212 3| = 1 and 4 + 3 = 7. A value of 9 needs the magnitudes to add to more than they can \u2014 impossible for any angle.'
          }
        ]
      },
      components: {
        title: 'Vector components \u2014 check your understanding',
        questions: [
          {
            q: 'A 10 N force acts at 60\u00b0 above the horizontal. Its x-component is:',
            options: ['8.7 N', '5.0 N', '10 N', '0 N'],
            answer: 1,
            explain: 'A\u2093 = A cos \u03b8 = 10 cos 60\u00b0 = 5.0 N. The y-component gets the sine: 10 sin 60\u00b0 = 8.7 N. Swap them and you have quoted the wrong component.'
          },
          {
            q: 'A vector has components (8 N, 6 N). Its magnitude and direction are:',
            options: ['14 N at 36.9\u00b0', '10 N at 36.9\u00b0', '10 N at 53.1\u00b0', '2 N at 53.1\u00b0'],
            answer: 1,
            explain: 'A = \u221a(8\u00b2 + 6\u00b2) = 10 N and \u03b8 = tan\u207b\u00b9(6/8) = 36.9\u00b0 from the +x axis. Use the rebuild mode in the lab to verify.'
          },
          {
            q: 'Why resolve vectors into components before adding several of them?',
            options: [
              'it makes every resultant exactly 1 unit long',
              'components are ordinary signed numbers, so each axis adds with plain arithmetic',
              'it removes the need to know magnitudes',
              'components have no direction so nothing can go wrong'
            ],
            answer: 1,
            explain: 'Sum all x-components, sum all y-components, rebuild once: three vectors or thirty, the recipe is the same arithmetic \u2014 that is the whole point of the method.'
          }
        ]
      },
      products: {
        title: 'Dot & cross products \u2014 check your understanding',
        questions: [
          {
            q: 'A = (2, 3) and B = (4, 1). Then A\u00b7B =',
            options: ['11', '\u221210', '10', '14'],
            answer: 0,
            explain: 'A\u00b7B = A\u2093B\u2093 + A_yB_y = 2\u00d74 + 3\u00d71 = 11. (\u221210 is the z-component of the cross product \u2014 the other multiplication.)'
          },
          {
            q: 'Two non-zero vectors are perpendicular. Then:',
            options: ['A\u00b7B = 0 and |A\u00d7B| = AB', 'A\u00b7B = AB and |A\u00d7B| = 0', 'both products vanish', 'A\u00b7B = |A\u00d7B|'],
            answer: 0,
            explain: 'cos 90\u00b0 = 0 kills the dot product; sin 90\u00b0 = 1 maximizes the cross product. The two products measure complementary things.'
          },
          {
            q: 'The direction of A\u00d7B is found by:',
            options: ['the left-hand rule', 'the right-hand rule: fingers along A, curl toward B, thumb gives A\u00d7B', 'pointing along the larger vector', 'always out of the page'],
            answer: 1,
            explain: 'The right-hand rule fixes the perpendicular direction \u2014 and reversing the order (B\u00d7A) flips it, since A\u00d7B = \u2212B\u00d7A. Watch the badge in the lab swap when you drag B past A.'
          }
        ]
      }
    }[MODE];
    N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: quizzes.title,
      questions: quizzes.questions,
      onPass: function () { N.progress.markLabComplete(LAB); }
    });
  }

  /* ---------------- animation timing ---------------- */
  function animTotal() {
    if (MODE === 'add') return 0.6 * (S.add.count + 1);
    if (MODE === 'components') return 1.4;
    return 1.8;
  }
  function frac(i) { // reveal fraction of construction step i (1-based)
    if (S.animT < 0 || S.runState === 'idle' || S.runState === 'done') return 1;
    return Math.max(0, Math.min(1, (S.animT - (i - 1) * 0.6) / 0.6));
  }

  /* ---------------- drawing ---------------- */
  function geom() {
    var cv = G['sim-canvas'];
    var f = U.fitCanvas(cv);
    var scale = Math.max(16, Math.min(38, Math.min(f.w, f.h) / 16));
    return { ctx: f.ctx, W: f.w, H: f.h, ox: f.w / 2, oy: f.h / 2, scale: scale };
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var g = geom(), ctx = g.ctx;
    ctx.clearRect(0, 0, g.W, g.H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, g.W, g.H);
    drawGrid(g);

    if (MODE === 'add') drawAdd(g);
    if (MODE === 'components') drawComponents(g);
    if (MODE === 'products') drawProducts(g);

    if (G['drag-hint']) G['drag-hint'].style.display = (S.runState === 'running') ? 'none' : '';
    updateBadge();
  }

  function drawGrid(g) {
    var ctx = g.ctx, sc = g.scale;
    var nx = Math.ceil(g.W / 2 / sc), ny = Math.ceil(g.H / 2 / sc);
    for (var i = -nx; i <= nx; i++) {
      ctx.strokeStyle = (i % 5 === 0) ? COLORS.grid5 : COLORS.grid;
      ctx.lineWidth = 1;
      line(ctx, g.ox + i * sc, 0, g.ox + i * sc, g.H);
    }
    for (var j = -ny; j <= ny; j++) {
      ctx.strokeStyle = (j % 5 === 0) ? COLORS.grid5 : COLORS.grid;
      ctx.lineWidth = 1;
      line(ctx, 0, g.oy + j * sc, g.W, g.oy + j * sc);
    }
    // axes
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.6;
    arrowLine(ctx, 24, g.oy, g.W - 10, g.oy);
    arrowLine(ctx, g.ox, g.H - 12, g.ox, 10);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('x (+east)', g.W - 58, g.oy + 6);
    ctx.fillText('y (+north)', g.ox + 7, 8);
    // unit label
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = '#4A5A75';
    ctx.fillText('1 grid = 1 ' + (MODE === 'components' ? 'N' : MODE === 'products' ? 'N / m' : 'm'), 12, g.H - 16);
  }

  /* ---- mode 'add': head-to-tail chain + resultant ---- */
  function drawAdd(g) {
    var ctx = g.ctx;
    var comps = S.add.vecs.slice(0, S.add.count).map(function (v) { return P.fromPolar(v.mag, v.deg); });
    var names = ['A', 'B', 'C'];
    var cols = [COLORS.a, COLORS.b, COLORS.c];
    var tail = { x: 0, y: 0 };
    var sums = [];

    comps.forEach(function (c, i) {
      var f = frac(i + 1);
      var tip = { x: tail.x + c.x * f, y: tail.y + c.y * f };
      drawVec(ctx, g, tail, tip, cols[i], 2.6, names[i] + ' = ' + U.fmt(S.add.vecs[i].mag, 1) + ' m @ ' + U.fmt(S.add.vecs[i].deg, 0) + '\u00b0');
      if (f >= 1) {
        sums.push(tail);
        tail = { x: tail.x + c.x, y: tail.y + c.y };
      }
    });

    var r = P.addAll(comps);
    var rf = frac(S.add.count + 1);
    if (rf > 0) {
      var tipR = { x: r.x * rf, y: r.y * rf };
      drawVec(ctx, g, { x: 0, y: 0 }, tipR, COLORS.r, 3.4, 'R = ' + U.fmt(P.mag(r), 2) + ' m @ ' + U.fmt(P.angleOf(r), 1) + '\u00b0');
      if (rf >= 1) {
        // dashed component guides for R
        dashed(ctx, g, { x: 0, y: 0 }, { x: r.x, y: 0 }, '#B07E00');
        dashed(ctx, g, { x: r.x, y: 0 }, tipR, '#B07E00');
        ctx.fillStyle = '#B07E00'; ctx.font = '10.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('R\u2093 = ' + U.fmt(r.x, 2) + ' m', g.ox + (r.x * g.scale) / 2, g.oy + (r.y >= 0 ? 6 : -16));
      }
    }

    updateReadoutsAdd(comps, r);
  }

  function updateReadoutsAdd(comps, r) {
    var names = ['A', 'B', 'C'];
    comps.forEach(function (c, i) {
      setTxt('v-' + names[i].toLowerCase() + 'x', U.fmt(c.x, 2) + ' m');
      setTxt('v-' + names[i].toLowerCase() + 'y', U.fmt(c.y, 2) + ' m');
    });
    setTxt('v-rx', U.fmt(r.x, 2) + ' m');
    setTxt('v-ry', U.fmt(r.y, 2) + ' m');
    setTxt('m-rmag', U.fmt(P.mag(r), 2) + ' <span class="unit">m</span>');
    setTxt('m-rdeg', U.fmt(P.angleOf(r), 1) + '<span class="unit">\u00b0</span>');
    if (G['arith-line']) {
      G['arith-line'].innerHTML =
        'R\u2093 = ' + comps.map(function (c) { return U.fmt(clean(c.x), 2); }).join(' + ') + ' = <strong>' + U.fmt(clean(r.x), 2) + ' m</strong>' +
        ' &nbsp;\u00b7&nbsp; R_y = ' + comps.map(function (c) { return U.fmt(clean(c.y), 2); }).join(' + ') + ' = <strong>' + U.fmt(clean(r.y), 2) + ' m</strong>' +
        ' &nbsp;\u00b7&nbsp; |R| = \u221a(' + U.fmt(r.x, 2) + '\u00b2 + ' + U.fmt(r.y, 2) + '\u00b2) = <strong>' + U.fmt(P.mag(r), 2) + ' m</strong> at <strong>' + U.fmt(P.angleOf(r), 1) + '\u00b0</strong>';
    }
  }

  /* ---- mode 'components': one vector + projections ---- */
  function drawComponents(g) {
    var ctx = g.ctx;
    var A, theta;
    if (S.comp.resolve) {
      var sweep = frac(1);
      var shownDeg = S.comp.deg * (S.animT >= 0 && S.runState !== 'idle' && S.runState !== 'done' ? sweep : 1);
      A = P.fromPolar(S.comp.mag, shownDeg);
      theta = shownDeg;
    } else {
      var grow = (S.animT >= 0 && S.runState !== 'idle' && S.runState !== 'done') ? frac(1) : 1;
      A = { x: S.comp.ax * grow, y: S.comp.ay * grow };
      theta = P.angleOf(A);
    }
    var full = S.comp.resolve ? P.fromPolar(S.comp.mag, S.comp.deg) : { x: S.comp.ax, y: S.comp.ay };

    // shaded projection rectangles
    var p1 = { x: 0, y: 0 }, p2 = { x: full.x, y: 0 }, p3 = full, p4 = { x: 0, y: full.y };
    ctx.fillStyle = 'rgba(74,125,224,.12)';
    poly(ctx, g, [p1, p2, p3]);
    ctx.fillStyle = 'rgba(255,107,80,.12)';
    poly(ctx, g, [p1, p4, p3]);

    // component dashed lines (full, so the target is visible during sweep)
    dashed(ctx, g, { x: 0, y: 0 }, { x: full.x, y: 0 }, COLORS.b);
    dashed(ctx, g, { x: full.x, y: 0 }, full, COLORS.b);
    dashed(ctx, g, { x: 0, y: 0 }, { x: 0, y: full.y }, COLORS.a);
    dashed(ctx, g, { x: 0, y: full.y }, full, COLORS.a);

    // the vector
    drawVec(ctx, g, { x: 0, y: 0 }, A, COLORS.a, 3, 'A = ' + U.fmt(P.mag(full), 1) + ' N @ ' + U.fmt(P.angleOf(full), 1) + '\u00b0');

    // component arrows along the axes
    if (Math.abs(full.x) > 0.05) drawVec(ctx, g, { x: 0, y: 0 }, { x: A.x, y: 0 }, COLORS.b, 2.2, 'A\u2093 = ' + U.fmt(A.x, 2) + ' N', true);
    if (Math.abs(full.y) > 0.05) drawVec(ctx, g, { x: 0, y: 0 }, { x: 0, y: A.y }, COLORS.a, 2.2, 'A_y = ' + U.fmt(A.y, 2) + ' N', true);

    // angle arc
    var arcR = Math.min(1.6, P.mag(full) * 0.35) * g.scale;
    if (arcR > 12) {
      ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(g.ox, g.oy, arcR, -P.angleOf(full) / 180 * Math.PI, 0, P.angleOf(full) > 0);
      ctx.stroke();
      ctx.fillStyle = '#3E4F6D'; ctx.font = '10.5px ui-monospace, monospace';
      var mid = P.angleOf(full) / 2 / 180 * Math.PI;
      ctx.fillText('\u03b8 = ' + U.fmt(P.angleOf(full), 1) + '\u00b0', g.ox + Math.cos(mid) * (arcR + 14), g.oy - Math.sin(mid) * (arcR + 14));
    }

    // readouts + equations
    var c = P.fromPolar(S.comp.mag, S.comp.deg);
    setTxt('m-ax', U.fmt(c.x, 2) + ' <span class="unit">N</span>');
    setTxt('m-ay', U.fmt(c.y, 2) + ' <span class="unit">N</span>');
    setTxt('m-mag', U.fmt(S.comp.mag, 1) + ' <span class="unit">N</span>');
    setTxt('m-deg', U.fmt(S.comp.deg, 1) + '<span class="unit">\u00b0</span>');
    if (G['eq-ax']) G['eq-ax'].innerHTML = 'A\u2093 = A cos \u03b8 = ' + U.fmt(S.comp.mag, 1) + ' \u00d7 cos ' + U.fmt(S.comp.deg, 0) + '\u00b0 = <strong>' + U.fmt(c.x, 2) + ' N</strong>';
    if (G['eq-ay']) G['eq-ay'].innerHTML = 'A_y = A sin \u03b8 = ' + U.fmt(S.comp.mag, 1) + ' \u00d7 sin ' + U.fmt(S.comp.deg, 0) + '\u00b0 = <strong>' + U.fmt(c.y, 2) + ' N</strong>';
    if (G['eq-rebuild']) {
      var rb = { x: S.comp.ax, y: S.comp.ay };
      G['eq-rebuild'].innerHTML = 'Rebuild: A = \u221a(A\u2093\u00b2 + A_y\u00b2) = \u221a(' + U.fmt(S.comp.ax, 1) + '\u00b2 + ' + U.fmt(S.comp.ay, 1) + '\u00b2) = <strong>' + U.fmt(P.mag(rb), 2) + ' N</strong> at \u03b8 = <strong>' + U.fmt(P.angleOf(rb), 1) + '\u00b0</strong>';
    }
  }

  /* ---- mode 'products': dot & cross ---- */
  function drawProducts(g) {
    var ctx = g.ctx;
    var A = P.fromPolar(S.prod.a.mag, S.prod.a.deg);
    var B = P.fromPolar(S.prod.b.mag, S.prod.b.deg);
    var f1 = frac(1), f2 = frac(2), f3 = frac(3);

    // parallelogram (cross product area)
    if (f2 > 0) {
      ctx.fillStyle = 'rgba(157,217,199,' + (0.18 + 0.2 * f2) + ')';
      ctx.strokeStyle = 'rgba(30,158,123,.7)'; ctx.lineWidth = 1.4;
      var q2 = { x: B.x * f2, y: B.y * f2 };
      var q3 = { x: (A.x + B.x) * f2, y: (A.y + B.y) * f2 };
      var q4 = { x: A.x * f2, y: A.y * f2 };
      ctx.beginPath();
      ctx.moveTo(g.ox, g.oy);
      ctx.lineTo(g.ox + q2.x * g.scale, g.oy - q2.y * g.scale);
      ctx.lineTo(g.ox + q3.x * g.scale, g.oy - q3.y * g.scale);
      ctx.lineTo(g.ox + q4.x * g.scale, g.oy - q4.y * g.scale);
      ctx.closePath();
      ctx.fill();
      if (f2 >= 1) {
        var cz = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
        ctx.fillStyle = '#1E9E7B'; ctx.font = '600 11.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('|A\u00d7B| = ' + U.fmt(P.crossMag(A, B), 2) + ' N\u00b7m', g.ox + cz.x * g.scale, g.oy - cz.y * g.scale - 4);
      }
    }

    // the two vectors
    drawVec(ctx, g, { x: 0, y: 0 }, A, COLORS.a, 2.8, 'A = ' + U.fmt(S.prod.a.mag, 1) + ' N @ ' + U.fmt(S.prod.a.deg, 0) + '\u00b0');
    drawVec(ctx, g, { x: 0, y: 0 }, B, COLORS.b, 2.8, 'B = ' + U.fmt(S.prod.b.mag, 1) + ' m @ ' + U.fmt(S.prod.b.deg, 0) + '\u00b0');

    // projection of A onto B (dot product picture)
    if (f1 > 0) {
      var ub = P.unit(B);
      var proj = P.scalarProjection(A, B) * f1;
      var neg = proj < 0;
      var from = neg ? { x: 0, y: 0 } : { x: 0, y: 0 };
      var to = { x: ub.x * proj, y: ub.y * proj };
      ctx.strokeStyle = neg ? COLORS.warn : COLORS.r;
      ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(g.ox + from.x * g.scale, g.oy - from.y * g.scale);
      ctx.lineTo(g.ox + to.x * g.scale, g.oy - to.y * g.scale);
      ctx.stroke();
      ctx.lineCap = 'butt';
      // ticks at the ends
      [-0.14, 0.14].forEach(function (o) {
        var px = g.ox + to.x * g.scale - ub.y * o * g.scale * (neg ? -1 : 1);
        var py = g.oy - to.y * g.scale + ub.x * o * g.scale * (neg ? -1 : 1);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px - ub.y * 9 * (neg ? -1 : 1), py + ub.x * 9 * (neg ? -1 : 1));
        ctx.lineTo(px + ub.y * 9 * (neg ? -1 : 1), py - ub.x * 9 * (neg ? -1 : 1));
        ctx.stroke();
      });
      if (f1 >= 1) {
        ctx.fillStyle = neg ? COLORS.warn : COLORS.r;
        ctx.font = '600 10.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('A cos\u03b8 = ' + U.fmt(P.scalarProjection(A, B), 2) + ' m (projection of A on B)',
          g.ox + to.x * g.scale / 2, g.oy - to.y * g.scale / 2 + (P.crossZ(A, B) >= 0 ? 18 : -10));
      }
    }

    // right-hand-rule direction badge on canvas
    if (f3 >= 1) {
      var out = P.crossZ(A, B) >= 0;
      var bx = g.W - 74, by = 74;
      ctx.strokeStyle = '#172747'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(bx, by, 11, 0, Math.PI * 2); ctx.stroke();
      if (out) {
        ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fillStyle = '#172747'; ctx.fill();
      } else {
        line(ctx, bx - 5, by - 5, bx + 5, by + 5, '#172747', 1.8);
        line(ctx, bx - 5, by + 5, bx + 5, by - 5, '#172747', 1.8);
      }
      ctx.fillStyle = '#172747'; ctx.font = '600 10.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('A\u00d7B: ' + (out ? 'out of screen (+z)' : 'into screen (\u2212z)'), bx, by + 26);
    }

    // readouts
    var d = P.dot(A, B), ang = P.angleBetween(A, B), cz2 = P.crossZ(A, B);
    setTxt('m-dot', U.fmt(d, 2) + ' <span class="unit">J</span>');
    setTxt('m-cross', U.fmt(Math.abs(cz2), 2) + ' <span class="unit">N\u00b7m</span>');
    setTxt('m-angle', U.fmt(ang, 1) + '<span class="unit">\u00b0</span>');
    setTxt('m-proja', U.fmt(P.scalarProjection(A, B), 2) + ' <span class="unit">m</span>');
    setTxt('m-projb', U.fmt(P.scalarProjection(B, A), 2) + ' <span class="unit">N</span>');
    if (G['eq-dot']) G['eq-dot'].innerHTML = 'A\u00b7B = A\u2093B\u2093 + A_yB_y = (' + U.fmt(A.x, 2) + ')(' + U.fmt(B.x, 2) + ') + (' + U.fmt(A.y, 2) + ')(' + U.fmt(B.y, 2) + ') = <strong>' + U.fmt(d, 2) + ' J</strong>';
    if (G['eq-cross']) G['eq-cross'].innerHTML = '|A\u00d7B| = |A||B| sin\u03b8 = ' + U.fmt(S.prod.a.mag, 1) + ' \u00d7 ' + U.fmt(S.prod.b.mag, 1) + ' \u00d7 sin ' + U.fmt(ang, 1) + '\u00b0 = <strong>' + U.fmt(Math.abs(cz2), 2) + ' N\u00b7m</strong>';
    if (G['cross-dir-badge']) {
      var out2 = cz2 >= 0;
      G['cross-dir-badge'].className = 'badge ' + (out2 ? 'badge-info' : 'badge-dim');
      G['cross-dir-badge'].innerHTML = out2 ? 'A\u00d7B points out of the screen (+z)' : 'A\u00d7B points into the screen (\u2212z)';
    }
  }

  /* ---------------- shared canvas helpers ---------------- */
  function drawVec(ctx, g, from, to, color, width, label, small) {
    var x1 = g.ox + from.x * g.scale, y1 = g.oy - from.y * g.scale;
    var x2 = g.ox + to.x * g.scale, y2 = g.oy - to.y * g.scale;
    var len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 3) return;
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var head = small ? 6 : 10;
    var shaft = Math.max(0, len - head);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + Math.cos(ang) * shaft, y1 + Math.sin(ang) * shaft);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.44), y2 - head * Math.sin(ang - 0.44));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.44), y2 - head * Math.sin(ang + 0.44));
    ctx.closePath(); ctx.fill();
    // grab handle
    ctx.beginPath(); ctx.arc(x2, y2, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.lineWidth = 2; ctx.stroke();
    if (label) {
      ctx.font = (small ? '10px' : '600 11px') + ' ui-monospace, monospace';
      ctx.textAlign = 'center';
      var lx = x2 + Math.cos(ang) * 12, ly = y2 + Math.sin(ang) * 12 - 4;
      ctx.fillText(label, lx, ly);
    }
  }

  function dashed(ctx, g, from, to, color) {
    var x1 = g.ox + from.x * g.scale, y1 = g.oy - from.y * g.scale;
    var x2 = g.ox + to.x * g.scale, y2 = g.oy - to.y * g.scale;
    if (Math.hypot(x2 - x1, y2 - y1) < 4) return;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.restore();
  }

  function poly(ctx, g, pts) {
    if (pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(g.ox, g.oy);
    pts.forEach(function (p) { ctx.lineTo(g.ox + p.x * g.scale, g.oy - p.y * g.scale); });
    ctx.closePath(); ctx.fill();
  }

  function arrowLine(ctx, x1, y1, x2, y2) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 7 * Math.cos(ang - 0.44), y2 - 7 * Math.sin(ang - 0.44));
    ctx.lineTo(x2 - 7 * Math.cos(ang + 0.44), y2 - 7 * Math.sin(ang + 0.44));
    ctx.closePath(); ctx.fill();
  }

  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || '#C3CDDD'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  function setTxt(id, html) {
    var el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function updateBadge() {
    if (!G['sim-badge']) return;
    var txt = {
      add: function () {
        var comps = S.add.vecs.slice(0, S.add.count).map(function (v) { return P.fromPolar(v.mag, v.deg); });
        var r = P.addAll(comps);
        return 'Resultant |R| = ' + U.fmt(P.mag(r), 2) + ' m at ' + U.fmt(P.angleOf(r), 1) + '\u00b0 from +x';
      },
      components: function () {
        var c = P.fromPolar(S.comp.mag, S.comp.deg);
        return S.comp.resolve
          ? 'A = ' + U.fmt(S.comp.mag, 1) + ' N at ' + U.fmt(S.comp.deg, 0) + '\u00b0 \u2192 (' + U.fmt(c.x, 2) + ', ' + U.fmt(c.y, 2) + ') N'
          : 'Components (' + U.fmt(S.comp.ax, 1) + ', ' + U.fmt(S.comp.ay, 1) + ') N \u2192 A = ' + U.fmt(Math.hypot(S.comp.ax, S.comp.ay), 2) + ' N at ' + U.fmt(Math.atan2(S.comp.ay, S.comp.ax) * 180 / Math.PI, 1) + '\u00b0';
      },
      products: function () {
        var a = P.fromPolar(S.prod.a.mag, S.prod.a.deg), b = P.fromPolar(S.prod.b.mag, S.prod.b.deg);
        return 'A\u00b7B = ' + U.fmt(P.dot(a, b), 2) + ' J \u00b7 |A\u00d7B| = ' + U.fmt(P.crossMag(a, b), 2) + ' N\u00b7m \u00b7 \u03b8 = ' + U.fmt(P.angleBetween(a, b), 1) + '\u00b0';
      }
    }[MODE]();
    var pre = S.runState === 'running' ? 'Constructing \u00b7 ' : S.runState === 'paused' ? 'Paused \u00b7 ' : '';
    G['sim-badge'].textContent = pre + txt;
  }
})(window.NERDLYY = window.NERDLYY || {});
