/* Nerdlyy — Ripple Tank Lab: plane waves through a slit (diffraction, spread
   set by d/lambda), circular waves, two-source interference with nodal lines
   sin(theta) = (m+1/2) lambda/d, and refraction into a slower shallow region. */
(function (N) {
  'use strict';
  var U = N.utils, RT = N.physics.rippleTank, K = N.labkit;
  var LAB = 'ripple-tank';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var WORLD_W = 0.36;     // m of tank width shown
  var V_DEEP = 0.06;      // m/s model wave speed (deep)
  var V_RATIO = 0.7;      // shallow/deep speed ratio

  var S = { mode: 'plane', lam: 0.02, d: 0.08, showNodal: true, t: 0, running: false };
  var G = {}, loop;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'mode', 'd-field', 'd-name', 'show-nodal', 'run', 'pause', 'reset',
     'm-lam', 'm-d', 'm-d-kv', 'm-ratio', 'm-spread', 'm-spread-kv', 'm-nodal', 'm-nodal-kv',
     'm-refract', 'm-refract-kv', 'm-probe', 'm-probe-kv',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['mode']) G['mode'].addEventListener('change', function () { S.mode = G['mode'].value; update(); });
    K.bindSlider('lam', function (v) { S.lam = v; update(); }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });
    K.bindSlider('d', function (v) { S.d = v; update(); }, function (v) { return U.fmt(v * 100, 1) + ' cm'; });
    if (G['show-nodal']) G['show-nodal'].addEventListener('change', function () {
      S.showNodal = G['show-nodal'].checked; draw();
    });

    if (G['sim-canvas']) {
      G['sim-canvas'].addEventListener('mousemove', function (e) {
        if (S.mode !== 'two') return;
        var r = G['sim-canvas'].getBoundingClientRect();
        probe(e.clientX - r.left, e.clientY - r.top);
      });
      G['sim-canvas'].addEventListener('mouseleave', function () {
        if (G['m-probe']) G['m-probe'].textContent = 'move over the tank';
      });
    }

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
        btns.set('idle'); draw();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var a = RT.nodalAngle(0, S.lam, S.d);
        var deg = a == null ? NaN : a * 180 / Math.PI;
        return {
          actual: deg, unit: '°', digits: 1,
          note: 'sin θ = (0 + ½)λ/d = 0.5 × ' + U.fmt(S.lam * 100, 1) + ' cm / ' + U.fmt(S.d * 100, 1) +
            ' cm = ' + U.fmt(0.5 * S.lam / S.d, 3) + ', so θ = sin⁻¹(' + U.fmt(0.5 * S.lam / S.d, 3) + ') ≈ ' +
            U.fmt(deg, 1) + '°. (With λ = 2.0 cm and d = 8.0 cm: 7.2°.)'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Ripple tank — check your understanding',
        questions: [
          {
            q: 'Water waves of wavelength 2 cm meet a barrier slit. Diffraction into the shadow region is strongest when the slit width is about',
            options: ['0.2 cm — much narrower than λ', '2 cm — comparable to λ', '20 cm — much wider than λ', 'the slit width does not matter'],
            answer: 1,
            explain: 'Significant spread needs d ≈ λ: a slit comparable to the wavelength treats the gap as a point source and radiates almost semicircular wavefronts (θ½ → 90°). A 20 cm slit (d = 10λ) passes a nearly straight beam (θ½ ≈ 6°).'
          },
          {
            q: 'In a two-source ripple pattern, a nodal line is the locus of points where',
            options: ['the path difference is a whole number of wavelengths', 'the path difference is an odd half-wavelength (m + ½)λ', 'the two sources are equal distances away only', 'the waves travel slowest'],
            answer: 1,
            explain: 'Crest meets trough: |r₁ − r₂| = (m + ½)λ. Along the perpendicular bisector the path difference is 0 (a central antinode), and nodal lines leave at sin θ = (m + ½)λ/d.'
          },
          {
            q: 'Water waves cross from deep water into a shallow region where they travel slower. In the shallow region',
            options: ['the wavelength increases and the frequency is unchanged', 'the wavelength decreases and the frequency is unchanged', 'both wavelength and frequency decrease', 'the wavelength is unchanged and the frequency drops'],
            answer: 1,
            explain: 'The wave frequency is set by the source and cannot change across the boundary, so λ = v/f shrinks with the speed (here to 0.7λ). The wavefronts also bend toward the normal — Snell for waves: sin θ₁/v₁ = sin θ₂/v₂.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    window.addEventListener('resize', draw);
    update();
  });

  function update() {
    var mode = S.mode;
    // control + readout visibility
    var dVisible = (mode === 'plane' || mode === 'two');
    if (G['d-field']) G['d-field'].style.display = dVisible ? '' : 'none';
    if (G['d-name']) G['d-name'].textContent = mode === 'two' ? 'Source separation d' : 'Slit width d';
    if (G['show-nodal']) G['show-nodal'].parentNode.style.display = (mode === 'two') ? '' : 'none';
    if (G['m-d-kv']) G['m-d-kv'].style.display = dVisible ? '' : 'none';
    if (G['m-spread-kv']) G['m-spread-kv'].style.display = (mode === 'plane') ? '' : 'none';
    if (G['m-nodal-kv']) G['m-nodal-kv'].style.display = (mode === 'two') ? '' : 'none';
    if (G['m-refract-kv']) G['m-refract-kv'].style.display = (mode === 'refract') ? '' : 'none';
    if (G['m-probe-kv']) G['m-probe-kv'].style.display = (mode === 'two') ? '' : 'none';
    if (G['m-d-kv']) {
      var kEl = G['m-d-kv'].querySelector('.k');
      if (kEl) kEl.textContent = (mode === 'two') ? 'Source separation d' : 'Slit width d';
    }

    if (G['m-lam']) {
      G['m-lam'].innerHTML = U.fmt(S.lam * 100, 1) + ' <span class="unit">cm</span>';
      if (dVisible) {
        G['m-d'].innerHTML = U.fmt(S.d * 100, 1) + ' <span class="unit">cm</span>';
        G['m-ratio'].innerHTML = U.fmt(S.d / S.lam, 1);
      }
    }
    if (mode === 'plane') {
      var sp = RT.slitSpread(S.d, S.lam);
      if (G['m-spread']) {
        G['m-spread'].innerHTML = U.fmt(sp.halfAngleDeg, 1) + ' <span class="unit">°</span> ' +
          (sp.strong ? '— strong' : '— narrow');
      }
    } else if (mode === 'two') {
      var angs = RT.nodalAnglesDeg(S.lam, S.d, 4);
      if (G['m-nodal']) {
        G['m-nodal'].innerHTML = angs.length ? angs.map(function (a) { return U.fmt(a, 1) + '°'; }).join(' · ') : 'none';
      }
    }
    draw();
  }

  /* ---------- drawing ---------- */

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var T = { x: 16, y: 40, w: W - 32, h: H - 66 };        // tank rect
    var scale = T.w / WORLD_W;                              // px per m
    var lamPx = S.lam * scale;
    var dPx = S.d * scale;
    var cy = T.y + T.h / 2;
    var offsetPx = ((S.t * V_DEEP * scale) % lamPx + lamPx) % lamPx;
    var maxR = Math.sqrt(T.w * T.w + T.h * T.h);

    // tank frame + water
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(T.x, T.y, T.w, T.h);
    ctx.strokeStyle = '#CBD5E3'; ctx.lineWidth = 2;
    ctx.strokeRect(T.x, T.y, T.w, T.h);

    ctx.lineWidth = 2;
    if (S.mode === 'plane') drawPlane(ctx, T, scale, lamPx, dPx, cy, offsetPx);
    else if (S.mode === 'circular') drawCircular(ctx, T, lamPx, cy, offsetPx, maxR);
    else if (S.mode === 'two') drawTwo(ctx, T, lamPx, dPx, cy, offsetPx, maxR);
    else drawRefract(ctx, T, lamPx, offsetPx);

    if (G['sim-badge']) {
      var txt = (S.running ? 'Ripples running' : 'Paused') + ' · λ = ' + U.fmt(S.lam * 100, 1) + ' cm';
      if (S.mode === 'plane') {
        var sp = RT.slitSpread(S.d, S.lam);
        txt += ' · d = ' + U.fmt(S.d * 100, 1) + ' cm · d/λ = ' + U.fmt(sp.ratio, 1) +
          ' · θ½ = ' + U.fmt(sp.halfAngleDeg, 1) + '°' + (sp.strong ? ' (strong spread)' : ' (narrow)');
      } else if (S.mode === 'two') {
        txt += ' · d = ' + U.fmt(S.d * 100, 1) + ' cm · first nodal line ' +
          U.fmt(RT.nodalAnglesDeg(S.lam, S.d, 1)[0] || NaN, 1) + '°';
      } else if (S.mode === 'refract') {
        txt += ' · shallow v₂ = ' + U.fmt(V_RATIO * V_DEEP * 100, 0) + ' cm/s, λ₂ = ' +
          U.fmt(RT.refractedWavelength(S.lam, V_RATIO) * 100, 1) + ' cm';
      }
      G['sim-badge'].textContent = txt;
    }
  }

  function crestStyle(ctx) {
    ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 1.8;
  }

  function drawPlane(ctx, T, scale, lamPx, dPx, cy, offsetPx) {
    var xb = T.x + T.w * 0.30;
    var half = dPx / 2;

    // incident plane crests (left of the barrier)
    crestStyle(ctx);
    var x = T.x + offsetPx;
    var firstX = null;
    while (x < xb - 3) {
      if (x > T.x + 2) {
        ctx.beginPath(); ctx.moveTo(x, T.y + 2); ctx.lineTo(x, T.y + T.h - 2); ctx.stroke();
        if (firstX == null) firstX = x;
      }
      x += lamPx;
    }
    // wavelength ruler at the top
    if (firstX != null && firstX + lamPx < xb - 3) {
      ruler(ctx, firstX, firstX + lamPx, T.y + 16, 'λ = ' + U.fmt(S.lam * 100, 1) + ' cm');
    }

    // barrier with the slit
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(xb, T.y); ctx.lineTo(xb, cy - half); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(xb, cy + half); ctx.lineTo(xb, T.y + T.h); ctx.stroke();
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.3;
    for (var y = T.y + 6; y < cy - half - 4; y += 10) {
      ctx.beginPath(); ctx.moveTo(xb - 2, y); ctx.lineTo(xb - 9, y - 7); ctx.stroke();
    }
    for (y = cy + half + 10; y < T.y + T.h - 2; y += 10) {
      ctx.beginPath(); ctx.moveTo(xb - 2, y); ctx.lineTo(xb - 9, y - 7); ctx.stroke();
    }

    // geometric shadow edges (what ray optics would predict)
    ctx.strokeStyle = 'rgba(23,39,71,.35)'; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]);
    [cy - half, cy + half].forEach(function (ys) {
      ctx.beginPath(); ctx.moveTo(xb, ys); ctx.lineTo(T.x + T.w - 6, ys); ctx.stroke();
    });
    ctx.setLineDash([]);

    // diffracted crests: arcs from the slit, limited to the spread cone
    var sp = RT.slitSpread(S.d, S.lam);
    var theta = sp.halfAngle;
    crestStyle(ctx);
    var r = offsetPx;
    while (r < Math.max(T.w, T.h) * 1.05) {
      ctx.beginPath();
      ctx.arc(xb, cy, r, -theta, theta);
      ctx.stroke();
      r += lamPx;
    }

    // spread-angle indicator
    var L = Math.min(T.w * 0.42, 190);
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.6; ctx.setLineDash([6, 4]);
    [1, -1].forEach(function (sgn) {
      ctx.beginPath(); ctx.moveTo(xb, cy);
      ctx.lineTo(xb + L * Math.cos(theta), cy + sgn * L * Math.sin(theta));
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('θ½ = ' + U.fmt(sp.halfAngleDeg, 1) + '°', xb + 10, cy - 12);
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace';
    ctx.fillText('d = ' + U.fmt(S.d * 100, 1) + ' cm', xb - 34, cy + half + 18);
  }

  function drawCircular(ctx, T, lamPx, cy, offsetPx, maxR) {
    var sx = T.x + T.w * 0.18, sy = cy;
    crestStyle(ctx);
    var r = offsetPx;
    while (r < maxR) {
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.stroke();
      r += lamPx;
    }
    // wavelength ruler along +x
    if (offsetPx > 26 && offsetPx + lamPx < maxR) {
      ruler(ctx, sx + offsetPx, sx + offsetPx + lamPx, sy - 34, 'λ = ' + U.fmt(S.lam * 100, 1) + ' cm');
    }
    sourceDot(ctx, sx, sy, 'S');
  }

  function drawTwo(ctx, T, lamPx, dPx, cy, offsetPx, maxR) {
    var sx = T.x + T.w * 0.18;
    var s1 = [sx, cy - dPx / 2], s2 = [sx, cy + dPx / 2];
    crestStyle(ctx);
    [s1, s2].forEach(function (src) {
      var r = offsetPx;
      while (r < maxR) {
        ctx.beginPath(); ctx.arc(src[0], src[1], r, 0, Math.PI * 2); ctx.stroke();
        r += lamPx;
      }
    });

    // nodal lines: |r1 - r2| = (m + 1/2) lambda, marched along rays from the midpoint
    if (S.showNodal) {
      ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.8; ctx.setLineDash([7, 5]);
      for (var m = 0; m < 4; m++) {
        var target = (m + 0.5) * lamPx;
        [[1, 'N' + m], [-1, 'N' + m]].forEach(function (side) {
          var pts = [];
          for (var adeg = 3; adeg <= 88; adeg += 2.5) {
            var a = adeg * Math.PI / 180 * side[0];
            var dir = [Math.cos(a), Math.sin(a)];
            var pt = marchNodal(sx, cy, dir, s1, s2, target, maxR);
            if (pt) pts.push(pt);
          }
          if (pts.length > 1) {
            ctx.beginPath();
            pts.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
            ctx.stroke();
            var last = pts[Math.min(pts.length - 1, 4)];
            ctx.setLineDash([]);
            ctx.fillStyle = '#D94F38'; ctx.font = '10.5px ui-monospace, monospace'; ctx.textAlign = 'left';
            ctx.fillText(side[1], last[0] + 4, last[1]);
            ctx.setLineDash([7, 5]);
          }
        });
      }
      ctx.setLineDash([]);
    }
    sourceDot(ctx, s1[0], s1[1], 'S1');
    sourceDot(ctx, s2[0], s2[1], 'S2');
    // separation marker
    ctx.strokeStyle = '#3E4F6D'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(sx - 26, s1[1]); ctx.lineTo(sx - 26, s2[1]); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'right';
    ctx.fillText('d = ' + U.fmt(S.d * 100, 1) + ' cm', sx - 30, cy + 4);
  }

  function marchNodal(mx, my, dir, s1, s2, targetPx, maxR) {
    // find r along the ray from (mx,my) where |r1 - r2| = target, by bisection
    function pd(r) {
      var px = mx + dir[0] * r, py = my + dir[1] * r;
      return Math.abs(Math.hypot(px - s1[0], py - s1[1]) - Math.hypot(px - s2[0], py - s2[1])) - targetPx;
    }
    var lo = 2, hi = maxR;
    if (pd(lo) > 0 || pd(hi) < 0) return null;
    for (var i = 0; i < 42; i++) {
      var mid = (lo + hi) / 2;
      if (pd(mid) < 0) lo = mid; else hi = mid;
    }
    var r = (lo + hi) / 2;
    return [mx + dir[0] * r, my + dir[1] * r];
  }

  function drawRefract(ctx, T, lamPx, offsetPx) {
    var A = [T.x + T.w * 0.62, T.y];            // boundary top point
    var B = [T.x + T.w * 0.40, T.y + T.h];      // boundary bottom point (further left)
    var dx = B[0] - A[0], dy = B[1] - A[1];
    var n = [dy, -dx];                          // normal candidates
    var nl = Math.hypot(n[0], n[1]);
    n = [n[0] / nl, n[1] / nl];
    if (n[0] < 0) { n = [-n[0], -n[1]]; }       // point into the shallow (right) side

    // shallow region fill (right of the boundary, inside the tank)
    ctx.fillStyle = 'rgba(157,217,199,.28)';
    ctx.beginPath();
    ctx.moveTo(A[0], A[1]);
    ctx.lineTo(T.x + T.w, T.y);
    ctx.lineTo(T.x + T.w, T.y + T.h);
    ctx.lineTo(B[0], B[1]);
    ctx.closePath();
    ctx.fill();

    // boundary line
    ctx.strokeStyle = '#172747'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();

    // refraction geometry: ray = +x, Snell with the speed ratio
    var cosT1 = n[0], sinT1 = Math.abs(n[1]);
    var th1 = Math.atan2(sinT1, cosT1);
    var th2 = RT.snellAngle(th1, V_RATIO);
    // t-hat: component of the incident ray perpendicular to the normal
    var tx = 1 - cosT1 * n[0], ty = 0 - cosT1 * n[1];
    var tl = Math.hypot(tx, ty);
    if (tl > 1e-9) { tx /= tl; ty /= tl; }
    var ray2 = [n[0] * Math.cos(th2) + tx * Math.sin(th2), n[1] * Math.cos(th2) + ty * Math.sin(th2)];
    var w2 = [-ray2[1], ray2[0]];               // transmitted wavefront direction (perp to ray)

    // deep-region crests: vertical lines up to the boundary
    crestStyle(ctx);
    var x = T.x + offsetPx;
    while (x < T.x + T.w) {
      if (x <= B[0] + 1) {
        ctx.beginPath(); ctx.moveTo(x, T.y + 2); ctx.lineTo(x, T.y + T.h - 2); ctx.stroke();
      } else if (x <= A[0]) {
        var yb = A[1] + (x - A[0]) * (B[1] - A[1]) / (B[0] - A[0]);
        ctx.beginPath(); ctx.moveTo(x, T.y + 2); ctx.lineTo(x, yb); ctx.stroke();
        // transmitted front through the boundary crossing, drawn into the shallow side
        var eps = 6;
        var sgn = ((x + eps * w2[0] - A[0]) * n[0] + (yb + eps * w2[1] - A[1]) * n[1]) > 0 ? 1 : -1;
        polylineInTank(ctx, T, [[x, yb], [x + sgn * w2[0] * T.w * 1.6, yb + sgn * w2[1] * T.w * 1.6]]);
      }
      x += lamPx;
    }

    // labels
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11.5px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('deep — v₁ = ' + U.fmt(V_DEEP * 100, 0) + ' cm/s, λ₁ = ' + U.fmt(S.lam * 100, 1) + ' cm', T.x + 12, T.y + 20);
    ctx.fillText('shallow — v₂ = ' + U.fmt(V_RATIO * V_DEEP * 100, 0) + ' cm/s, λ₂ = ' +
      U.fmt(RT.refractedWavelength(S.lam, V_RATIO) * 100, 1) + ' cm', T.x + T.w * 0.55, T.y + T.h - 12);

    if (G['m-refract']) {
      G['m-refract'].innerHTML = U.fmt(th1 * 180 / Math.PI, 1) + '° → ' + U.fmt(th2 * 180 / Math.PI, 1) +
        '° <span class="unit">λ₂ = ' + U.fmt(RT.refractedWavelength(S.lam, V_RATIO) * 100, 1) + ' cm</span>';
    }
  }

  function polylineInTank(ctx, T, seg) {
    // draw a long segment clipped to the tank rectangle by sampling
    var x1 = seg[0][0], y1 = seg[0][1], x2 = seg[1][0], y2 = seg[1][1];
    var steps = 90, prevIn = false, started = false;
    ctx.beginPath();
    for (var i = 0; i <= steps; i++) {
      var px = x1 + (x2 - x1) * i / steps, py = y1 + (y2 - y1) * i / steps;
      var inside = px >= T.x + 1 && px <= T.x + T.w - 1 && py >= T.y + 1 && py <= T.y + T.h - 1;
      if (inside) {
        if (!started) { ctx.moveTo(px, py); started = true; }
        else ctx.lineTo(px, py);
      }
      prevIn = inside;
    }
    ctx.stroke();
    return prevIn;
  }

  function sourceDot(ctx, x, y, label) {
    ctx.fillStyle = '#FF6B50';
    ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText(label, x + 9, y + 4);
  }

  function ruler(ctx, xa, xb, y, label) {
    ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(xa, y); ctx.lineTo(xb, y); ctx.stroke();
    [xa, xb].forEach(function (x) {
      ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x, y + 5); ctx.stroke();
    });
    ctx.fillStyle = '#D94F38'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, (xa + xb) / 2, y - 9);
  }

  function probe(px, py) {
    if (S.mode !== 'two' || !G['m-probe']) return;
    var cv = G['sim-canvas'];
    var F = U.fitCanvas(cv);
    var T = { x: 16, y: 40, w: F.w - 32, h: F.h - 66 };
    if (px < T.x || px > T.x + T.w || py < T.y || py > T.y + T.h) return;
    var scale = T.w / WORLD_W;
    var cy = T.y + T.h / 2;
    var sx = T.x + T.w * 0.18;
    var s1 = [sx, cy - (S.d * scale) / 2], s2 = [sx, cy + (S.d * scale) / 2];
    var pd = RT.pathDifference(px, py, s1, s2) / scale;      // metres
    var r = S.lam > 0 ? pd / S.lam : 0;
    var frac = r - Math.floor(r);
    var kind, detail;
    if (frac < 0.18 || frac > 0.82) {
      kind = 'constructive'; detail = 'Δ = ' + Math.round(r) + ' λ';
    } else if (Math.abs(frac - 0.5) < 0.18) {
      kind = 'destructive'; detail = 'Δ = ' + Math.floor(r) + '½ λ';
    } else {
      kind = 'in between'; detail = 'Δ = ' + U.fmt(r, 2) + ' λ';
    }
    G['m-probe'].innerHTML = U.fmt(pd * 100, 2) + ' <span class="unit">cm — ' + kind + '</span> · ' + detail;
  }
})(window.NERDLYY = window.NERDLYY || {});
