/* Nerdlyy — Gravitational PE Lab: lift a mass along r from a planet;
   near-Earth mgh vs absolute U = −GMm/r on one continuous custom graph,
   zero-at-infinity convention, reconciliation inset for h ≪ R. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.gravPE, K = N.labkit;
  var LAB = 'gravitational-pe';
  var H_MIN = 1;                          // metres at slider position 0

  var S = {
    planet: 'earth',
    m: 1,
    s: 910,                               // log-slider position 0..1000
    hAnim: 0,                             // current animated altitude fraction of target (0..1)
    mode: 'idle'
  };
  var G = {}, loop;

  function planet() { return P.PLANETS[S.planet]; }
  function hMax() { return 10 * planet().R; }
  function targetH() { return H_MIN * Math.exp(Math.log(hMax() / H_MIN) * (S.s / 1000)); }
  function curH() { return targetH() * S.hAnim; }
  function fmtH(h, R) {
    if (h < 2000) return U.fmt(h, 0) + ' m';
    if (h < 1e7) return U.fmt(h / 1000, 0) + ' km';
    return U.fmt(h / R, 2) + ' R';
  }

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'run', 'pause', 'reset', 'planet',
     'm-r', 'm-h', 'm-g', 'm-u', 'm-du', 'm-mgh', 'm-err',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    if (G['planet']) G['planet'].addEventListener('change', function () {
      S.planet = G['planet'].value;
      S.hAnim = 0; S.mode = 'idle';
      draw();
    });
    K.bindSlider('m', function (v) { S.m = v; draw(); }, function (v) { return U.fmt(v, 1) + ' kg'; });
    K.bindSlider('alt', function (v) {
      S.s = v;
      if (S.mode !== 'idle') { S.mode = 'idle'; S.hAnim = 0; }
      draw();
    }, function (v) {
      var h = H_MIN * Math.exp(Math.log(hMax() / H_MIN) * (v / 1000));
      return fmtH(h, planet().R);
    });

    loop = K.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        S.hAnim = Math.min(1, S.hAnim + dt / 2.2);
        if (S.hAnim >= 1) {
          S.mode = 'done';
          var p = planet();
          U.toast('Lift complete: exact \u0394U = ' + U.sci(P.deltaUExact(p.GM, S.m, p.R, p.R + targetH()), 3) +
            ' J \u2014 compare with mgh.', 'ok');
          return false;
        }
        return true;
      },
      draw: draw,
      onDone: function () { S.mode = 'done'; if (G['run']) { G['run'].innerHTML = 'Lift again ' + U.icon('reset'); G['run'].disabled = false; } draw(); }
    });

    var btns = K.runButtons({
      onRun: function () {
        if (S.mode === 'done' || S.mode === 'paused') S.hAnim = S.mode === 'done' ? 0 : S.hAnim;
        S.mode = 'running';
        loop.start();
        btns.set('running');
      },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () {
        loop.stop(); S.hAnim = 0; S.mode = 'idle';
        if (G['run']) G['run'].innerHTML = 'Lift ' + U.icon('play');
        btns.set('idle'); draw();
      }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: P.nearEarth(5, 9.8, 20), unit: 'J', digits: 1,
          note: '\u0394U = m g h = 5 \u00d7 9.8 \u00d7 20 = 980 J. At h = 20 m (h/R \u2248 3 parts per million) the exact \u0394U = GMm(1/R \u2212 1/(R+h)) agrees to one part in a million.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Gravitational potential energy \u2014 check your understanding',
        questions: [
          {
            q: 'A 5 kg mass is lifted 20 m near Earth’s surface (g = 9.8 m/s²). The gain in gravitational potential energy is:',
            options: ['98 J', '980 J', '9800 J', 'it depends on the reference level'],
            answer: 1,
            explain: '\u0394U = mgh = 5 \u00d7 9.8 \u00d7 20 = 980 J. The absolute-formula route gives the same to one part in a million at this tiny altitude \u2014 check the lab\u2019s error readout.'
          },
          {
            q: 'Using U = −GMm/r with zero at infinity, the potential energy of a 1 kg mass at Earth’s surface is about:',
            options: ['+6.25 × 10⁷ J', '−6.25 × 10⁷ J', 'zero', '−9.8 J'],
            answer: 1,
            explain: 'U = \u2212GMm/R = \u22123.986 \u00d7 10\u00b9\u2074 / 6.371 \u00d7 10\u2076 \u2248 \u22126.25 \u00d7 10\u2077 J. Negative because energy must be supplied to reach the zero line at infinity.'
          },
          {
            q: 'You lift 1 kg from distance R to 2R from Earth’s centre. Compared with the exact ΔU, the estimate mgh using surface g is:',
            options: ['identical', 'half the exact value', 'double the exact value', 'valid at any altitude'],
            answer: 2,
            explain: 'Exact: GMm/2R \u2248 3.13 \u00d7 10\u2077 J. The mgh estimate claims mgR \u2248 6.24 \u00d7 10\u2077 J \u2014 double \u2014 because g weakens along the climb, which mgh ignores. Watch the two curves part company in the graph.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('pagehide', function () { loop.stop(); });
    draw();
  });

  function draw() {
    var p = planet();
    var h = curH();
    var r = p.R + h;
    var g = P.gAt(p.GM, r);
    var uAbs = P.absoluteU(p.GM, S.m, r);
    var duExact = P.deltaUExact(p.GM, S.m, p.R, r);
    var duMgh = S.m * p.g * h;

    if (G['m-r']) {
      G['m-r'].innerHTML = U.sci(r, 4) + ' <span class="unit">m</span>';
      G['m-h'].innerHTML = fmtH(h, p.R);
      G['m-g'].innerHTML = U.fmt(g, 3) + ' <span class="unit">m/s\u00b2</span>';
      G['m-u'].innerHTML = U.sci(uAbs, 3) + ' <span class="unit">J</span>';
      G['m-du'].innerHTML = U.sci(duExact, 3) + ' <span class="unit">J</span>';
      G['m-mgh'].innerHTML = U.sci(duMgh, 3) + ' <span class="unit">J</span>';
      var err = P.mghError(p.GM, S.m, p.R, h);
      G['m-err'].innerHTML = (err * 100 < 0.01 ? '<0.01' : U.fmt(err * 100, err < 0.1 ? 3 : 1)) + ' <span class="unit">%</span>';
    }

    drawScene(p, r, g, uAbs);
    drawGraph(p);

    if (G['sim-badge']) {
      G['sim-badge'].textContent =
        S.mode === 'running' ? 'Lifting \u00b7 h = ' + fmtH(h, p.R) + ' \u00b7 U = ' + U.sci(uAbs, 2) + ' J'
        : S.mode === 'paused' ? 'Paused at h = ' + fmtH(h, p.R)
        : S.mode === 'done' ? 'At target \u00b7 h = ' + fmtH(h, p.R) + ' \u00b7 \u0394U = ' + U.sci(duExact, 2) + ' J'
        : 'Ready \u00b7 target h = ' + fmtH(targetH(), p.R);
    }
  }

  function drawScene(p, r, g, uAbs) {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var cy = H * 0.46;
    var pcx = 96;                          // planet centre x
    var Rpx = 46;
    var scale = (W - pcx - 46) / (10 * p.R);      // px per metre

    /* planet */
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#8DB5F4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(pcx, cy, Rpx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(p.name, pcx, cy - 2);
    ctx.font = '9.5px ui-monospace, monospace';
    ctx.fillText('R = ' + U.sci(p.R, 4) + ' m', pcx, cy + 14);

    /* radial line + ruler */
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pcx + Rpx, cy); ctx.lineTo(pcx + Rpx + 10 * p.R * scale, cy); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace'; ctx.textAlign = 'center';
    for (var k = 0; k <= 10; k++) {
      var tx = pcx + (p.R * (1 + k)) * scale;
      ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(tx, cy - 5); ctx.lineTo(tx, cy + 5); ctx.stroke();
      if (k % 2 === 0) ctx.fillText(k + 'R', tx, cy + 20);
    }

    /* the lifted mass */
    var mx = pcx + r * scale;
    ctx.fillStyle = '#FF6B50'; ctx.strokeStyle = '#172747'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(mx, cy, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#172747'; ctx.font = '700 10px Segoe UI, sans-serif';
    ctx.fillText(U.fmt(S.m, 1) + ' kg', mx, cy - 16);

    /* g arrow toward the planet */
    var gFrac = g / P.gAt(p.GM, p.R);
    var alen = Math.max(10, 70 * gFrac);
    arrow(ctx, mx, cy + 30, -alen, 0, '#1E9E7B', 2.4);
    ctx.fillStyle = '#1E9E7B'; ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('g = ' + U.fmt(g, 2) + ' m/s\u00b2', mx, cy + 48);

    /* U card */
    var cw = 216, ch = 58, ox = W - cw - 14, oy = 14;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0'; ctx.lineWidth = 1.5;
    roundRect(ctx, ox, oy, cw, ch, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '700 9.5px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('ABSOLUTE POTENTIAL ENERGY', ox + 12, oy + 17);
    ctx.fillStyle = '#5B8DEF'; ctx.font = '700 17px ui-monospace, monospace';
    ctx.fillText(U.sci(uAbs, 3) + ' J', ox + 12, oy + 41);
    ctx.fillStyle = '#4A5A75'; ctx.font = '9.5px ui-monospace, monospace';
    ctx.fillText('U = \u2212GMm/r', ox + cw - 92, oy + 41);

    /* reconciliation inset: zoom on the first 0.01 R */
    var iw = 190, ih = 78, ix = W - iw - 16, iy = H - ih - 14;
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#E3E8F0';
    roundRect(ctx, ix, iy, iw, ih, 8); ctx.fill(); ctx.stroke();
    var zoom = 0.01 * p.R;
    var u0 = P.absoluteU(p.GM, S.m, p.R);
    var uZ = P.mghLineU(p.GM, S.m, p.R, p.g, zoom);
    ctx.save();
    ctx.beginPath(); roundRect(ctx, ix + 1, iy + 1, iw - 2, ih - 2, 7); ctx.clip();
    /* mini axes */
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ix + 12, iy + ih - 14); ctx.lineTo(ix + iw - 10, iy + ih - 14); ctx.stroke();
    /* exact curve + mgh line in the zoom window */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (var i = 0; i <= 30; i++) {
      var hh = zoom * i / 30;
      var uu = P.absoluteU(p.GM, S.m, p.R + hh);
      var px = ix + 12 + (i / 30) * (iw - 24);
      var py = iy + ih - 14 - ((uu - u0) / (uZ - u0)) * (ih - 30);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.strokeStyle = '#5B8DEF'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ix + 12, iy + ih - 14);
    ctx.lineTo(ix + iw - 10, iy + ih - 14 - (ih - 30) * (P.mghLineU(p.GM, S.m, p.R, p.g, zoom) - u0) / (uZ - u0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 9px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('zoom \u00d7100 near the surface (0\u20130.01 R)', ix + 10, iy + 12);
    ctx.fillStyle = '#FF6B50'; ctx.fillText('\u2014 \u2212GMm/r', ix + 10, iy + 24);
    ctx.fillStyle = '#5B8DEF'; ctx.fillText('-- mgh', ix + 78, iy + 24);
  }

  function drawGraph(p) {
    var cv = G['graph-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    var pad = { l: 58, r: 16, t: 16, b: 36 };
    var pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    var xMax = 7;                                     // altitude in R units
    var U_R = (p.GM * S.m) / p.R;                     // energy scale
    var yMin = -1.25 * U_R, yMax = 1.25 * U_R;

    function X(hR) { return pad.l + (hR / xMax) * pw; }
    function Y(u) { return pad.t + ph / 2 - (u / ((yMax - yMin) / 2)) * (ph / 2); }

    /* grid + ticks */
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#3E4F6D';
    ctx.strokeStyle = 'rgba(23,39,71,.08)'; ctx.lineWidth = 1;
    for (var hx = 0; hx <= xMax; hx++) {
      ctx.beginPath(); ctx.moveTo(X(hx), pad.t); ctx.lineTo(X(hx), pad.t + ph); ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillText(hx + 'R', X(hx), H - 16);
    }
    [-1, -0.5, 0.5, 1].forEach(function (k) {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(k * U_R)); ctx.lineTo(pad.l + pw, Y(k * U_R)); ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillText(U.fmt(k, 2), pad.l - 7, Y(k * U_R) + 3);
    });

    /* zero-at-infinity line */
    ctx.strokeStyle = '#4A5A75'; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(pad.l + pw, Y(0)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4A5A75'; ctx.font = '600 10px Segoe UI, sans-serif'; ctx.textAlign = 'right';
    ctx.fillText('U = 0 at infinity', pad.l + pw - 6, Y(0) - 6);

    /* exact curve U = -GMm/r */
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (var i = 0; i <= 70; i++) {
      var hR = xMax * i / 70;
      var u = P.absoluteU(p.GM, S.m, p.R * (1 + hR));
      var xx = X(hR), yy = Y(Math.max(u, yMin));
      if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke();

    /* near-Earth mgh line (same zero convention) */
    ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(0), Y(P.mghLineU(p.GM, S.m, p.R, p.g, 0)));
    ctx.lineTo(X(xMax), Y(P.mghLineU(p.GM, S.m, p.R, p.g, xMax * p.R)));
    ctx.stroke();

    /* current position marker */
    var hRnow = curH() / p.R;
    var uNow = P.absoluteU(p.GM, S.m, p.R * (1 + hRnow));
    ctx.fillStyle = '#172747';
    ctx.beginPath(); ctx.arc(X(hRnow), Y(Math.max(uNow, yMin)), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();

    /* legend */
    ctx.font = '11px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pad.l + 10, pad.t + 12); ctx.lineTo(pad.l + 26, pad.t + 12); ctx.stroke();
    ctx.fillStyle = '#3E4F6D';
    ctx.fillText('exact U = \u2212GMm/r', pad.l + 32, pad.t + 15);
    ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(pad.l + 10, pad.t + 30); ctx.lineTo(pad.l + 26, pad.t + 30); ctx.stroke();
    ctx.fillText('near-Earth mgh (same zero)', pad.l + 32, pad.t + 33);

    /* axis labels */
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('altitude h (planet radii)', pad.l + pw / 2, H - 2);
    ctx.save();
    ctx.translate(13, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = 'top'; ctx.fillText('U (J)', 0, 0);
    ctx.restore();
  }

  function arrow(ctx, x, y, dx, dy, color, width) {
    var len = Math.hypot(dx, dy);
    if (len < 2) return;
    var ang = Math.atan2(dy, dx), hs = Math.min(9, 3 + width * 1.8);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dy); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + dx, y + dy);
    ctx.lineTo(x + dx - hs * Math.cos(ang - 0.42), y + dy - hs * Math.sin(ang - 0.42));
    ctx.lineTo(x + dx - hs * Math.cos(ang + 0.42), y + dy - hs * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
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
})(window.NERDLYY = window.NERDLYY || {});
