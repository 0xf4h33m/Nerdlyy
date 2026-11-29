/* Nerdlyy — Distance vs Displacement Lab: a walker on a grid follows a path
   you build from legs; the odometer (distance) and the start-to-now arrow
   (displacement) are computed and drawn at every instant. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.motionQuantities, K = N.labkit;
  var LAB = 'motion-quantities';

  var DIRS = { E: { dx: 1, dy: 0, name: 'east' }, W: { dx: -1, dy: 0, name: 'west' }, N: { dx: 0, dy: 1, name: 'north' }, S: { dx: 0, dy: -1, name: 'south' } };

  /* legs: direction + length chosen by the student; pace converts length to time */
  var S = {
    legs: [
      { dir: 'E', len: 3 },
      { dir: 'N', len: 4 },
      { dir: 'W', len: 0 }
    ],
    pace: 1.5,          // m/s walking speed (constant for every leg)
    t: 0,
    mode: 'idle'
  };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'quiz-box', 'complete-btn',
     'predict-input', 'predict-btn', 'predict-result',
     'm-dist', 'm-disp', 'm-dir', 'm-time', 'm-speed', 'm-vel', 'm-status', 'walk-note'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    ['d1', 'd2', 'd3'].forEach(function (id, i) {
      var sel = document.getElementById(id);
      if (sel) sel.addEventListener('change', function () { S.legs[i].dir = sel.value; resetSim(); });
    });
    K.bindSlider('l1', setLen(0), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('l2', setLen(1), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('l3', setLen(2), function (v) { return U.fmt(v, 1) + ' m'; });
    K.bindSlider('pace', function (v) { S.pace = v; resetSim(); }, function (v) { return U.fmt(v, 2) + ' m/s'; });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.t += dt;
        var pos = P.positionAt(modelLegs(), S.t);
        if (pos.done && S.t >= totals().time) { S.mode = 'done'; return false; }
        return true;
      },
      draw: draw,
      onDone: function () { btns.set('done'); }   /* re-enable Run after a natural end */
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done') resetSim();
        S.mode = 'running'; loop.start(); btns.set('running');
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
        var T = totals();
        return {
          actual: T.dispMag, unit: 'm', digits: 2,
          note: 'Legs: ' + S.legs.filter(function (l) { return l.len > 0; }).map(function (l) {
            return U.fmt(l.len, 1) + ' m ' + DIRS[l.dir].name;
          }).join(' then ') + ' — the displacement is the straight start-to-end arrow, not the odometer.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Distance vs displacement — check your understanding',
        questions: [
          {
            q: 'A walker goes 3 m east, then 4 m north. Distance travelled and displacement are:',
            options: ['7 m and 5 m', '5 m and 7 m', '7 m and 7 m', '5 m and 5 m'],
            answer: 0,
            explain: 'Distance is the odometer: 3 + 4 = 7 m. Displacement is the straight arrow from start to finish: √(3² + 4²) = 5 m at 53° north of east. Two different questions, two different answers.'
          },
          {
            q: 'The walker completes one full lap of a square and returns to the starting point. Over the whole lap:',
            options: ['distance and displacement are both zero', 'distance is the perimeter, displacement is zero', 'distance is zero, displacement is the perimeter', 'both equal the perimeter'],
            answer: 1,
            explain: 'The odometer counts every metre walked (the perimeter), but the start-to-finish arrow closes on itself: displacement zero, so average velocity is zero too.'
          },
          {
            q: 'For ANY journey (without reversing direction along the path), which is true?',
            options: ['average speed ≥ magnitude of average velocity', 'average speed ≤ magnitude of average velocity', 'they are always equal', 'average speed can be zero while velocity is not'],
            answer: 0,
            explain: 'Distance is at least the straight-line separation (a detour only lengthens the path), and both are divided by the same total time. They are equal only for perfectly straight motion — the "speed ≥ |velocity|" inequality.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    draw();
  });

  function setLen(i) {
    return function (v) { S.legs[i].len = v; resetSim(); };
  }

  /* physics legs: direction+length -> {dx, dy, dur} */
  function modelLegs() {
    return S.legs.map(function (l) {
      var d = DIRS[l.dir] || DIRS.E;
      var dur = Math.max(l.len, 0) / Math.max(S.pace, 0.01);
      return P.leg(d.dx * l.len, d.dy * l.len, dur);
    });
  }

  function totals() { return P.totals(modelLegs()); }

  function resetSim() {
    if (loop) loop.stop();   /* loop not built yet during first slider init */
    S.t = 0; S.mode = 'idle';
    draw();
  }

  /* ---------------- readouts ---------------- */
  function updateReadouts() {
    if (!G['m-dist']) return;
    var legs = modelLegs();
    var pos = P.positionAt(legs, S.t);
    var t = Math.min(S.t, totals().time);
    var dispMag = Math.hypot(pos.x, pos.y);
    var dispDeg = (Math.atan2(pos.y, pos.x) * 180 / Math.PI + 360) % 360;
    var T = Math.max(t, 1e-9);
    G['m-dist'].innerHTML = U.fmt(pos.distance, 2) + ' <span class="unit">m</span>';
    G['m-disp'].innerHTML = U.fmt(dispMag, 2) + ' <span class="unit">m</span>';
    G['m-dir'].innerHTML = dispMag < 0.005 ? '—' : U.fmt(dispDeg, 0) + '<span class="unit">°</span> (' + compass(dispDeg) + ')';
    G['m-time'].innerHTML = U.fmt(t, 2) + ' <span class="unit">s</span>';
    G['m-speed'].innerHTML = U.fmt(pos.distance / T, 2) + ' <span class="unit">m/s</span>';
    G['m-vel'].innerHTML = dispMag < 0.005 ? '0 <span class="unit">m/s</span>' : U.fmt(dispMag / T, 2) + ' <span class="unit">m/s</span> ' + compass(dispDeg);
    if (G['m-status']) {
      if (S.mode === 'done') {
        var tt = totals();
        G['m-status'].textContent = 'Walk finished: distance ' + U.fmt(tt.distance, 1) + ' m, displacement ' + U.fmt(tt.dispMag, 1) + ' m at ' + U.fmt(tt.dispDeg, 0) + '° — average speed ' + U.fmt(tt.avgSpeed, 2) + ' m/s vs average velocity ' + U.fmt(tt.avgVelMag, 2) + ' m/s.';
      } else if (S.mode === 'running' || S.mode === 'paused') {
        G['m-status'].textContent = pos.done ? 'Walk complete.' : 'On leg ' + (pos.legIndex + 1) + ' of ' + legs.length + '.';
      } else {
        G['m-status'].textContent = 'Set the legs and pace, then press Run.';
      }
    }
    if (G['walk-note']) {
      var nz = S.legs.filter(function (l) { return l.len > 0; });
      G['walk-note'].textContent = nz.length
        ? 'Path: ' + nz.map(function (l) { return U.fmt(l.len, 1) + ' m ' + DIRS[l.dir].name; }).join(', ') + ' at ' + U.fmt(S.pace, 2) + ' m/s.'
        : 'All leg lengths are zero — give the walker somewhere to go.';
    }
  }

  function compass(deg) {
    var names = ['east', 'north-east', 'north', 'north-west', 'west', 'south-west', 'south', 'south-east'];
    return names[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
  }

  /* ---------------- drawing ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    /* world extent: path must fit with margin */
    var legs = modelLegs();
    var tt = totals();
    var xs = [0], ys = [0], cx = 0, cy = 0;
    legs.forEach(function (l) {
      cx += l.dx; cy += l.dy;
      xs.push(cx); ys.push(cy);
    });
    var xMin = Math.min.apply(null, xs), xMax = Math.max.apply(null, xs);
    var yMin = Math.min.apply(null, ys), yMax = Math.max.apply(null, ys);
    var span = Math.max(xMax - xMin, yMax - yMin, 6);
    var scale = Math.min(W, H) * 0.72 / span;
    var ox = W / 2 - (xMin + xMax) / 2 * scale;
    var oy = H / 2 + (yMin + yMax) / 2 * scale;

    function px(x) { return ox + x * scale; }
    function py(y) { return oy - y * scale; }

    /* grid every metre */
    var g0 = Math.floor(Math.min(xMin, yMin)) - 1, g1 = Math.ceil(Math.max(xMax, yMax)) + 1;
    ctx.strokeStyle = 'rgba(23,39,71,.10)'; ctx.lineWidth = 1;
    for (var gi = g0; gi <= g1; gi++) {
      line(ctx, px(gi), py(g0), px(gi), py(g1));
      line(ctx, px(g0), py(gi), px(g1), py(gi));
    }
    /* axes through the start point */
    ctx.strokeStyle = '#4A5A75'; ctx.lineWidth = 1.5;
    line(ctx, px(g0), py(0), px(g1), py(0));
    line(ctx, px(0), py(g0), px(0), py(g1));
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('east (+x)', px(g1) - 52, py(0) + 5);
    ctx.fillText('north (+y)', px(0) + 6, py(g1) + 2);
    ctx.font = '10.5px ui-monospace, monospace';
    ctx.fillStyle = '#4A5A75';
    ctx.fillText('1 grid = 1 m', 12, H - 16);

    /* full planned path (faint) then travelled path (solid) */
    var pos = P.positionAt(legs, S.t);
    var corners = [{ x: 0, y: 0 }];
    legs.forEach(function (l) {
      corners.push({ x: corners[corners.length - 1].x + l.dx, y: corners[corners.length - 1].y + l.dy });
    });
    ctx.strokeStyle = 'rgba(23,39,71,.22)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath();
    corners.forEach(function (c, i) { if (i === 0) ctx.moveTo(px(c.x), py(c.y)); else ctx.lineTo(px(c.x), py(c.y)); });
    ctx.stroke();
    ctx.setLineDash([]);

    /* travelled polyline up to current position */
    var upto = [{ x: 0, y: 0 }];
    var rem = Math.min(S.t, tt.time);
    for (var i = 0; i < legs.length && rem > 0; i++) {
      var l = legs[i];
      if (rem >= l.dur) { upto.push({ x: upto[upto.length - 1].x + l.dx, y: upto[upto.length - 1].y + l.dy }); rem -= l.dur; }
      else {
        var fr = l.dur > 1e-9 ? rem / l.dur : 1;
        upto.push({ x: upto[upto.length - 1].x + l.dx * fr, y: upto[upto.length - 1].y + l.dy * fr });
        rem = 0;
      }
    }
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    ctx.beginPath();
    upto.forEach(function (c, i) { if (i === 0) ctx.moveTo(px(c.x), py(c.y)); else ctx.lineTo(px(c.x), py(c.y)); });
    ctx.stroke();

    /* displacement arrow: start -> current position */
    arrow(ctx, px(0), py(0), px(pos.x) - px(0), py(pos.y) - py(0), '#FF6B50',
      'displacement ' + U.fmt(Math.hypot(pos.x, pos.y), 2) + ' m');

    /* start marker */
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(px(0), py(0), 5, 0, Math.PI * 2); ctx.fill();
    ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('start', px(0) + 8, py(0) + 4);

    /* walker */
    ctx.fillStyle = S.mode === 'running' ? '#FF6B50' : '#2B3B5C';
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(pos.x), py(pos.y), 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    /* odometer chip near walker */
    ctx.fillStyle = '#172747';
    ctx.font = '600 10.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('odometer ' + U.fmt(pos.distance, 1) + ' m', px(pos.x), py(pos.y) - 16);

    updateReadouts();
    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.mode === 'running' ? 'Walking · t = ' + U.fmt(Math.min(S.t, tt.time), 1) + ' s'
        : S.mode === 'paused' ? 'Paused at t = ' + U.fmt(Math.min(S.t, tt.time), 1) + ' s'
        : S.mode === 'done' ? 'Walk complete'
        : 'Ready · distance vs displacement');
    }
  }

  /* ---------------- canvas helpers ---------------- */
  function line(ctx, x1, y1, x2, y2, color, w) {
    ctx.strokeStyle = color || 'rgba(23,39,71,.10)'; ctx.lineWidth = w || 1;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  function arrow(ctx, x, y, dx, dy, color, label) {
    var len = Math.hypot(dx, dy);
    if (len < 3) return;
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    var ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - 10 * Math.cos(ang - 0.42), y + dy - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - 10 * Math.cos(ang + 0.42), y + dy - 10 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
    if (label) {
      ctx.font = '600 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx / 2, y + dy / 2 - 8);
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
