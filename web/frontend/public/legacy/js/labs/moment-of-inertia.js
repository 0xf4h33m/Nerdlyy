/* Nerdlyy — Moment of Inertia Lab: rolling race (hoop / disc / sphere + custom),
   live energy-split bars ½mv² + ½Iω², v–t graph, race replay. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.momentOfInertia, K = N.labkit;
  var LAB = 'moment-of-inertia';
  var ROLL_R = 0.5;                 // rolling radius of every racer, m
  var COLORS = { hoop: '#FF6B50', disc: '#5B8DEF', sphere: '#1E9E7B', custom: '#A87B00' };

  var S = {
    params: { theta: 10, L: 8, m: 2, customOn: false, cr: 0.35 },
    t: 0,                            // race clock (s)
    mode: 'idle',
    history: []                      // {t, v per racer} samples for the graph
  };
  var G = {}, loop, graph;

  function racers() {
    var p = S.params;
    var list = [
      { kind: 'hoop', name: 'hoop', c: P.SHAPES.hoop.c, color: COLORS.hoop },
      { kind: 'disc', name: 'disc', c: P.SHAPES.disc.c, color: COLORS.disc },
      { kind: 'sphere', name: 'sphere', c: P.SHAPES.sphere.c, color: COLORS.sphere }
    ];
    if (p.customOn) {
      var masses = [{ m: p.m / 2, r: p.cr }, { m: p.m / 2, r: p.cr }];
      list.push({ kind: 'custom', name: 'custom', c: P.customC(masses, ROLL_R), color: COLORS.custom });
    }
    list.forEach(function (r) {
      r.a = P.rollingAcceleration(p.theta, r.c);         // m/s² down the slope
      r.I = r.kind === 'custom'
        ? P.customInertia([{ m: p.m / 2, r: p.cr }, { m: p.m / 2, r: p.cr }])
        : P.inertiaOfShape(r.kind, p.m, ROLL_R);
      r.finishT = P.timeAlongTrack(p.L, p.theta, r.c);   // analytic √(2L/a)
      r.s = 0; r.v = 0; r.done = false; r.finishOrder = 0;
    });
    return list;
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'custom-on',
     'm-ih', 'm-id', 'm-is', 'm-ic', 'm-as', 'm-ad', 'm-ah', 'm-cc', 'm-t', 'm-h', 'm-order',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    S.race = racers();
    K.bindSlider('theta', setP('theta'), function (v) { return U.fmt(v, 1) + '\u00b0'; });
    K.bindSlider('L', setP('L'), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('m', setP('m'), function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('cr', setP('cr'), function (v) { return U.fmt(v, 2) + ' m'; });
    if (G['custom-on']) G['custom-on'].addEventListener('change', function () {
      S.params.customOn = G['custom-on'].checked;
      resetSim();
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.t += dt;
        var alive = false, rank = 0;
        var sorted = S.race.slice().sort(function (a, b) { return a.finishT - b.finishT; });
        sorted.forEach(function (r) {
          if (S.t >= r.finishT) {
            if (!r.done) { r.done = true; r.finishOrder = ++rank; }
            r.s = S.params.L; r.v = P.rollingSpeed(S.params.L * Math.sin(S.params.theta * Math.PI / 180), r.c);
          } else { r.s = 0.5 * r.a * S.t * S.t; r.v = r.a * S.t; alive = true; }
        });
        if (S.history.length === 0 || S.t - S.history[S.history.length - 1].t > 0.04) {
          var snap = { t: S.t };
          S.race.forEach(function (r) { snap[r.kind] = r.v; });
          S.history.push(snap);
        }
        return alive;
      },
      draw: draw,
      onDone: function () {
        S.mode = 'done';
        if (G['run']) G['run'].innerHTML = 'Replay ' + U.icon('reset');
        if (G['run']) G['run'].disabled = false;
        var order = S.race.slice().sort(function (a, b) { return a.finishT - b.finishT; });
        if (G['m-order']) {
          G['m-order'].innerHTML = order.map(function (r, i) {
            return '<strong style="color:' + r.color + '">' + (i + 1) + ordinal(i + 1) + ' ' + r.name +
              ' (' + U.fmt(r.finishT, 2) + ' s)</strong>';
          }).join(' &middot; ');
        }
        U.toast('Winner: ' + order[0].name + ' in ' + U.fmt(order[0].finishT, 2) + ' s — smallest c wins, whatever the mass.', 'ok');
        draw();
      }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running';
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { resetSim(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var p = S.params;
        var h = p.L * Math.sin(p.theta * Math.PI / 180);
        return {
          actual: P.rollingSpeed(h, 0.5), unit: 'm/s', digits: 2,
          note: 'v = \u221a(2gh/(1 + c)) with h = L sin\u03b8 = ' + U.fmt(h, 2) + ' m and c = 0.5 — mass and radius never appear.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Moment of inertia \u2014 check your understanding',
        questions: [
          {
            q: 'A hoop and a solid sphere of identical mass and radius roll down the same ramp. Which arrives first?',
            options: ['the hoop', 'the sphere', 'simultaneously — equal masses', 'impossible to predict'],
            answer: 1,
            explain: 'v\u00b2 = 2gh/(1 + c): the sphere\u2019s c = 0.4 leaves more energy for translation than the hoop\u2019s c = 1. Watch the race \u2014 and notice that changing the mass slider never changes the order.'
          },
          {
            q: 'Two 1.0 kg point masses are fixed at r = 0.50 m from an axis (massless rod). The moment of inertia is:',
            options: ['0.25 kg\u00b7m\u00b2', '0.50 kg\u00b7m\u00b2', '1.0 kg\u00b7m\u00b2', '2.0 kg\u00b7m\u00b2'],
            answer: 1,
            explain: 'I = \u03a3mr\u00b2 = 2 \u00d7 (1.0 \u00d7 0.50\u00b2) = 0.50 kg\u00b7m\u00b2. Build it in the lab: m = 2 kg with the custom masses at r = 0.50 m reads exactly this I.'
          },
          {
            q: 'A disc rolls without slipping. The fraction of its total kinetic energy that is rotational is:',
            options: ['1/3', '1/2', '2/3', 'it depends on the speed'],
            answer: 0,
            explain: 'With I = \u00bdmr\u00b2 and v = \u03c9r: rotational share = c/(1 + c) = 0.5/1.5 = 1/3 \u2014 at any speed. The energy bars in the lab show the split frozen at these ratios the whole way down.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    resetSim();
  });

  function setP(key) {
    return function (v) {
      S.params[key] = v;
      resetSim();
    };
  }

  function resetSim() {
    if (loop) loop.stop();
    S.t = 0; S.mode = 'idle'; S.history = [];
    if (G['run']) G['run'].innerHTML = 'Run ' + U.icon('play');
    if (G['m-order']) G['m-order'].textContent = 'Finishing order appears here after the race.';
    S.race = racers();
    draw();
  }

  function draw() {
    var p = S.params;
    var h = p.L * Math.sin(p.theta * Math.PI / 180);
    var rad = p.theta * Math.PI / 180;

    /* measurements */
    if (G['m-ih']) {
      var rc = p.customOn ? S.race[3] : null;
      G['m-ih'].innerHTML = U.fmt(P.inertiaOfShape('hoop', p.m, ROLL_R), 3) + ' <span class="unit">kg\u00b7m\u00b2</span>';
      G['m-id'].innerHTML = U.fmt(P.inertiaOfShape('disc', p.m, ROLL_R), 3) + ' <span class="unit">kg\u00b7m\u00b2</span>';
      G['m-is'].innerHTML = U.fmt(P.inertiaOfShape('sphere', p.m, ROLL_R), 3) + ' <span class="unit">kg\u00b7m\u00b2</span>';
      G['m-ic'].innerHTML = rc
        ? U.fmt(rc.I, 3) + ' <span class="unit">kg\u00b7m\u00b2</span>'
        : '<span class="muted">off</span>';
      G['m-as'].innerHTML = U.fmt(P.rollingAcceleration(p.theta, 0.4), 2) + ' <span class="unit">m/s\u00b2</span>';
      G['m-ad'].innerHTML = U.fmt(P.rollingAcceleration(p.theta, 0.5), 2) + ' <span class="unit">m/s\u00b2</span>';
      G['m-ah'].innerHTML = U.fmt(P.rollingAcceleration(p.theta, 1), 2) + ' <span class="unit">m/s\u00b2</span>';
      G['m-cc'].innerHTML = rc ? U.fmt(rc.c, 2) : '<span class="muted">off</span>';
      G['m-t'].innerHTML = U.fmt(S.t, 2) + ' <span class="unit">s</span>';
      G['m-h'].innerHTML = U.fmt(h, 2) + ' <span class="unit">m</span>';
    }

    drawScene(h, rad);
    drawGraph();

    if (G['sim-badge']) {
      var lead = S.race.slice().sort(function (a, b) { return b.s - a.s; })[0];
      G['sim-badge'].textContent =
        S.mode === 'running' ? 'Racing \u00b7 t = ' + U.fmt(S.t, 2) + ' s \u00b7 leading: ' + lead.name
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(S.t, 2) + ' s'
        : S.mode === 'done' ? 'Race over \u00b7 replay to run again'
        : 'Ready \u00b7 \u03b8 = ' + U.fmt(p.theta, 1) + '\u00b0, L = ' + U.fmt(p.L, 1) + ' m';
    }
  }

  function drawScene(h, rad) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var p = S.params;
    var x0 = 36, y0 = 64;                       // top of incline
    var x1 = W * 0.60;                          // bottom x
    var visLen = x1 - x0;
    var drop = visLen * Math.tan(rad);          // true-scale vertical drop
    var y1 = y0 + drop;

    /* ground under the incline */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x0 - 14, y0); ctx.lineTo(x1 + 16, y1); ctx.stroke();
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x0 - 14, y0 + drop + 26); ctx.lineTo(x1 + 16, y1 + 26); ctx.stroke();

    /* angle + height labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('\u03b8 = ' + U.fmt(p.theta, 1) + '\u00b0', x1 - 44, y1 + 20);
    ctx.strokeStyle = '#4A5A75'; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1 + 26); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 - 8, y1 + 26); ctx.lineTo(x1 + 10, y1 + 26); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('h = L sin\u03b8 = ' + U.fmt(h, 2) + ' m', x0 + 6, (y0 + y1) / 2);

    /* direction unit vector down-slope and its normal (up) */
    var dx = (x1 - x0) / visLen, dy = drop / visLen;
    var nx = dy, ny = -dx;
    function mx(m) { return x0 + (m / p.L) * visLen * dx; }
    function my(m) { return y0 + (m / p.L) * visLen * dy; }

    /* lanes + racers */
    var laneGap = 40, wheelR = 15;
    S.race.forEach(function (r, i) {
      var off = laneGap * (S.race.length - i);   // perpendicular offset above the ramp
      var cx = mx(r.s) + nx * off, cy = my(r.s) + ny * off;
      /* lane track */
      ctx.strokeStyle = 'rgba(23,39,71,.12)'; ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x0 + nx * off, y0 + ny * off);
      ctx.lineTo(x1 + nx * off, y1 + ny * off);
      ctx.stroke();

      var phi = r.s / ROLL_R;                    // roll angle (real radius 0.5 m)
      ctx.save();
      ctx.translate(cx, cy - wheelR);
      if (r.kind === 'hoop') {
        ctx.strokeStyle = r.color; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, 0, wheelR - 2, 0, Math.PI * 2); ctx.stroke();
        marker(ctx, phi, wheelR - 2, r.color);
      } else if (r.kind === 'disc') {
        ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = r.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-wheelR * Math.cos(phi), -wheelR * Math.sin(phi));
        ctx.lineTo(wheelR * Math.cos(phi), wheelR * Math.sin(phi)); ctx.stroke();
      } else if (r.kind === 'sphere') {
        ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = r.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.arc(wheelR * 0.6 * Math.cos(phi), wheelR * 0.6 * Math.sin(phi), 2.6, 0, Math.PI * 2); ctx.fill();
      } else {                                    /* custom: light wheel + 2 masses on spokes */
        ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(wheelR * Math.cos(phi), wheelR * Math.sin(phi)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-wheelR * Math.cos(phi), -wheelR * Math.sin(phi)); ctx.stroke();
        var rm = (S.params.cr / ROLL_R) * wheelR;
        ctx.fillStyle = r.color;
        ctx.beginPath(); ctx.arc(rm * Math.cos(phi), rm * Math.sin(phi), 6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-rm * Math.cos(phi), -rm * Math.sin(phi), 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#172747';
        ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      /* name + finish flag */
      ctx.fillStyle = r.color; ctx.font = '700 10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(r.name, cx, cy + 16);
      if (r.done) {
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = r.color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(cx + 26, cy - wheelR - 12, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = r.color; ctx.font = '700 10px Segoe UI, sans-serif';
        ctx.fillText(String(r.finishOrder), cx + 26, cy - wheelR - 8.5);
      }
    });

    /* energy-split bars (right side): PE / KE_trans / KE_rot per racer */
    var barX = W * 0.68, barW = Math.min(40, W * 0.075), gap = Math.min(26, W * 0.05);
    var barTop = 54, barBottom = H - 58;
    var eTot = p.m * 9.8 * h;                    // same total for every racer
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ENERGY SPLIT (mgh = ' + U.fmt(eTot, 1) + ' J)', barX, 40);
    S.race.forEach(function (r, i) {
      var x = barX + i * (barW + gap);
      var peFrac = Math.max(0, 1 - r.s / p.L);
      var keTotFrac = 1 - peFrac;
      var rotFrac = P.energyFractions(r.c).rotational * keTotFrac;
      var linFrac = keTotFrac - rotFrac;
      var hgt = barBottom - barTop;
      ctx.fillStyle = 'rgba(23,39,71,.05)';
      ctx.fillRect(x, barTop, barW, hgt);
      var yb = barBottom;
      ctx.fillStyle = '#B07E00'; ctx.fillRect(x, yb - peFrac * hgt, barW, peFrac * hgt); yb -= peFrac * hgt;
      ctx.fillStyle = '#1E9E7B'; ctx.fillRect(x, yb - linFrac * hgt, barW, linFrac * hgt); yb -= linFrac * hgt;
      ctx.fillStyle = '#5B8DEF'; ctx.fillRect(x, yb - rotFrac * hgt, barW, rotFrac * hgt);
      ctx.fillStyle = '#3E4F6D'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(r.name, x + barW / 2, barBottom + 14);
      ctx.font = '9.5px ui-monospace, monospace';
      ctx.fillText('rot ' + U.fmt(P.energyFractions(r.c).rotational * 100, 0) + '%', x + barW / 2, barBottom + 27);
    });
    /* bar legend */
    ctx.textAlign = 'left'; ctx.font = '10px Segoe UI, sans-serif';
    ctx.fillStyle = '#B07E00'; ctx.fillText('PE left', barX, barBottom + 44);
    ctx.fillStyle = '#1E9E7B'; ctx.fillText('\u00bdmv\u00b2', barX + 62, barBottom + 44);
    ctx.fillStyle = '#5B8DEF'; ctx.fillText('\u00bdI\u03c9\u00b2', barX + 118, barBottom + 44);
  }

  function marker(ctx, phi, rr, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(rr * Math.cos(phi), rr * Math.sin(phi), 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawGraph() {
    if (!graph) return;
    var tMax = Math.max.apply(null, S.race.map(function (r) { return r.finishT; })) * 1.02;
    var series = S.race.map(function (r) {
      var pts = S.history.filter(function (s) { return s[r.kind] != null && s.t <= r.finishT; })
        .map(function (s) { return { x: s.t, y: s[r.kind] }; });
      if (pts.length < 2) pts = [{ x: 0, y: 0 }, { x: Math.min(tMax, r.finishT), y: r.a * Math.min(tMax, r.finishT) }];
      return { points: pts, color: r.color, label: r.name + ' (a = ' + U.fmt(r.a, 2) + ' m/s\u00b2)' };
    });
    graph.setSeries(series, { xLabel: 'Time (s)', yLabel: 'Speed v (m/s)' });
    var lead = S.race.slice().sort(function (a, b) { return b.s - a.s; })[0];
    if (S.mode === 'running' || S.mode === 'paused') graph.setMarker(S.t, lead.v, '#172747');
    graph.draw();
  }

  function ordinal(n) { return n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'; }
})(window.NERDLYY = window.NERDLYY || {});
