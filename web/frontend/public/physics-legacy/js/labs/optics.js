/* Nerdlyy — Thin Lens Optics Lab: ray diagram with three principal rays.
   Real rays solid; virtual-ray extensions dashed. Handles the
   object-at-focus "image at infinity" case explicitly (no NaN).
   Canvas y grows downward; "above axis" = smaller y. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.optics, K = N.labkit;
  var LAB = 'optics';

  var S = { type: 'converging', f: 10, do: 15, h: 4 };
  var G = {};

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'type', 'f', 'do', 'h', 'm-di', 'm-m', 'm-hi', 'm-nature',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('f', function (v) { S.f = v; update(); }, function (v) { return U.fmt(v, 0) + ' cm'; });
    K.bindSlider('do', function (v) { S.do = v; update(); }, function (v) { return U.fmt(v, 0) + ' cm'; });
    K.bindSlider('h', function (v) { S.h = v; update(); }, function (v) { return U.fmt(v, 1) + ' cm'; });
    if (G['type']) G['type'].addEventListener('change', function () {
      S.type = G['type'].value;
      var sl = document.getElementById('f');
      if (S.type === 'diverging') {
        if (sl) { sl.min = -50; sl.max = -5; if (parseFloat(sl.value) > 0) { sl.value = -10; S.f = -10; } }
      } else {
        if (sl) { sl.min = 5; sl.max = 50; if (parseFloat(sl.value) < 0) { sl.value = 10; S.f = 10; } }
      }
      var lab = document.getElementById('f-val');
      if (lab) lab.innerHTML = U.fmt(S.f, 0) + ' cm';
      update();
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var r = P.solve(10, 15, 4);
        return { actual: Math.abs(r.m), unit: '\u00d7', digits: 2, note: 'm = \u2212d\u1d62/d\u2092 with f = 10 cm, d\u2092 = 15 cm \u2192 d\u1d62 = 30 cm, |m| = 2. (The check uses these fixed values; set your sliders to match.)' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Thin lenses — check your understanding',
        questions: [
          {
            q: 'A converging lens (f = 10 cm) holds an object at 15 cm. The image is',
            options: ['virtual, upright, reduced', 'real, inverted, magnified 2\u00d7', 'real, inverted, reduced', 'at infinity'],
            answer: 1,
            explain: 'd\u2092 between f and 2f gives a real image beyond 2f: d\u1d62 = 30 cm, m = \u22122. Real, inverted, twice as tall \u2014 the projector case.'
          },
          {
            q: 'The object is moved to 5 cm (still f = 10 cm). Now the image is',
            options: ['real, inverted, magnified', 'virtual, upright, magnified \u2014 the magnifying glass', 'virtual, reduced', 'no image at all'],
            answer: 1,
            explain: 'd\u2092 &lt; f: d\u1d62 = \u221210 cm and m = +2. Virtual, upright, magnified \u2014 the only converging-lens case that gives an upright image.'
          },
          {
            q: 'A diverging lens (f &lt; 0) produces, for every object position, an image that is',
            options: ['real and inverted', 'virtual, upright, reduced', 'virtual, upright, magnified', 'real and magnified'],
            answer: 1,
            explain: 'With f negative, d\u1d62 = f d\u2092/(d\u2092 \u2212 f) is always negative and |m| &lt; 1. Virtual, upright, reduced \u2014 no exceptions. Try it with the selector set to Diverging.'
          },
          {
            q: 'The object sits exactly at the focal point of a converging lens. What happens?',
            options: ['No rays pass the lens', 'Refracted rays emerge parallel \u2014 the image is at infinity', 'A virtual image forms at f', 'A real image forms at 2f'],
            answer: 1,
            explain: 'A point at the focus sends rays that leave the lens parallel; they never converge on either side. The lab detects this case and labels it instead of dividing by zero.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }
    update();
  });

  function update() {
    var fSigned = S.type === 'converging' ? S.f : -Math.abs(S.f);
    var r = P.solve(fSigned, S.do, S.h);

    if (G['m-di']) {
      if (r.infinity) {
        G['m-di'].textContent = '\u221e';
        G['m-m'].textContent = '\u221e';
        G['m-hi'].textContent = '\u221e';
        G['m-nature'].textContent = 'Refracted rays emerge parallel \u2014 the image is at infinity.';
      } else {
        G['m-di'].innerHTML = U.fmt(Math.abs(r.di), 1) + ' cm <span class="unit">' + (r.real ? 'right of lens (real)' : 'left of lens (virtual)') + '</span>';
        G['m-m'].innerHTML = U.fmt(r.m, 2) + '\u00d7';
        G['m-hi'].innerHTML = U.fmt(Math.abs(r.hi), 1) + ' cm <span class="unit">' + (r.upright ? 'upright' : 'inverted') + '</span>';
        G['m-nature'].textContent = r.nature;
      }
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var axisY = H / 2;
    var lensX = W * 0.42;
    var edgeR = W - 16, edgeL = 16;

    // scale: fit object distance and (real) image distance on the canvas
    var needed = Math.max(S.do, r.infinity ? 0 : Math.abs(r.di), Math.abs(S.f)) + 2; // cm
    var pxPerCm = Math.min(6, (W - 60) / (needed * 2.05));
    var yPerCm = pxPerCm * 0.6;

    var ox = lensX - S.do * pxPerCm;
    var topY = axisY - S.h * yPerCm;
    var fPx = Math.abs(S.f) * pxPerCm;
    var F1 = lensX - fPx;   // first focal point (object side, for converging)
    var F2 = lensX + fPx;   // second focal point
    var ix = r.infinity ? null : lensX + r.di * pxPerCm;
    var iTopY = r.infinity ? null : axisY - r.hi * yPerCm;

    // principal axis
    ctx.strokeStyle = '#9FB0C8'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(edgeL, axisY); ctx.lineTo(edgeR, axisY); ctx.stroke();
    ctx.fillStyle = '#4A5A75'; ctx.font = '10px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('principal axis', edgeL + 2, axisY - 7);

    // lens
    var lensH = H * 0.6;
    ctx.strokeStyle = '#4A7DE0'; ctx.lineWidth = 3;
    ctx.beginPath();
    if (S.type === 'converging') {
      ctx.moveTo(lensX, axisY - lensH / 2);
      ctx.quadraticCurveTo(lensX + 13, axisY, lensX, axisY + lensH / 2);
      ctx.moveTo(lensX, axisY - lensH / 2);
      ctx.quadraticCurveTo(lensX - 13, axisY, lensX, axisY + lensH / 2);
    } else {
      ctx.moveTo(lensX + 11, axisY - lensH / 2);
      ctx.quadraticCurveTo(lensX + 3, axisY, lensX + 11, axisY + lensH / 2);
      ctx.moveTo(lensX - 11, axisY - lensH / 2);
      ctx.quadraticCurveTo(lensX - 3, axisY, lensX - 11, axisY + lensH / 2);
    }
    ctx.stroke();

    // focal points (for diverging: virtual foci shown hollow)
    [[F1, 'F'], [F2, "F'"]].forEach(function (p) {
      ctx.beginPath(); ctx.arc(p[0], axisY, 3.5, 0, Math.PI * 2);
      if (S.type === 'diverging') { ctx.strokeStyle = '#B07E00'; ctx.lineWidth = 1.5; ctx.stroke(); }
      else { ctx.fillStyle = '#B07E00'; ctx.fill(); }
      ctx.fillStyle = '#B07E00'; ctx.textAlign = 'center';
      ctx.fillText(p[1], p[0], axisY + 16);
    });

    // object arrow
    ctx.strokeStyle = '#172747'; ctx.fillStyle = '#172747'; ctx.lineWidth = 2.4;
    arrowLine(ctx, ox, axisY, ox, topY);
    ctx.textAlign = 'center';
    ctx.fillText('object', ox, Math.min(topY, axisY) - 8);

    var C1 = '#FF6B50', C2 = '#1E9E7B', C3 = '#4A7DE0';

    if (r.infinity) {
      // ray 1: parallel in, through F' out (converging only reaches here with do=f)
      lineSeg(ctx, ox, topY, lensX, topY, C1, 2);
      lineSeg(ctx, lensX, topY, edgeR, yThrough(lensX, topY, F2, axisY, edgeR), C1, 2);
      // ray 2: through the centre, straight
      lineSeg(ctx, ox, topY, edgeR, yThrough(ox, topY, lensX, axisY, edgeR), C2, 2);
      if (G['sim-badge']) G['sim-badge'].textContent = 'Object at F \u2014 emergent rays are parallel; image at infinity.';
      legend(ctx, W);
      return;
    }

    /* ---------- ray 1: parallel to axis, then through/away from F' ---------- */
    lineSeg(ctx, ox, topY, lensX, topY, C1, 2);
    if (S.type === 'converging') {
      // outgoing ray passes through F2 and (for real images) the image point
      lineSeg(ctx, lensX, topY, edgeR, yThrough(lensX, topY, F2, axisY, edgeR), C1, 2);
      if (!r.real) lineSeg(ctx, lensX, topY, ix, iTopY, C1, 2, [5, 4]);
    } else {
      // diverging: outgoing ray as if from F' on the object side at (lensX - fPx, axisY)
      var fpxv = lensX - fPx;
      lineSeg(ctx, lensX, topY, edgeR, topY + (edgeR - lensX) * (topY - axisY) / (lensX - fpxv), C1, 2);
      lineSeg(ctx, lensX, topY, ix, iTopY, C1, 2, [5, 4]);
    }

    /* ---------- ray 2: straight through the optical centre ---------- */
    lineSeg(ctx, ox, topY, edgeR, yThrough(ox, topY, lensX, axisY, edgeR), C2, 2);
    if (!r.real) lineSeg(ctx, lensX, topY, ix, iTopY, C2, 2, [5, 4]);

    /* ---------- ray 3: through F (converging, do > f), then parallel ---------- */
    if (S.type === 'converging' && S.do > Math.abs(S.f) + 0.01) {
      var yL3 = yThrough(ox, topY, F1, axisY, lensX);   // where it meets the lens plane
      if (isFinite(yL3)) {
        lineSeg(ctx, ox, topY, lensX, yL3, C3, 2);
        lineSeg(ctx, lensX, yL3, edgeR, yL3, C3, 2);
        if (!r.real) lineSeg(ctx, lensX, yL3, ix, iTopY, C3, 2, [5, 4]);
      }
    }

    // image arrow (dashed when virtual)
    ctx.strokeStyle = '#B07E00'; ctx.fillStyle = '#B07E00';
    ctx.setLineDash(r.real ? [] : [6, 4]);
    ctx.lineWidth = 2.6;
    arrowLine(ctx, ix, axisY, ix, iTopY);
    ctx.setLineDash([]);
    ctx.textAlign = 'center';
    ctx.fillText(r.real ? 'real image' : 'virtual image', ix, U.clamp(Math.max(axisY, iTopY) + 18, 12, H - 6));

    if (G['sim-badge']) {
      G['sim-badge'].textContent = r.nature + ' \u00b7 d\u1d62 = ' + U.fmt(Math.abs(r.di), 1) + ' cm ' + (r.real ? 'right' : 'left');
    }
    legend(ctx, W);

    function yThrough(x1, y1, x2, y2, xq) {
      if (x2 === x1) return y1;
      return y1 + (y2 - y1) * (xq - x1) / (x2 - x1);
    }
  }

  function legend(ctx, W) {
    ctx.font = '10px Segoe UI, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#FF6B50'; ctx.fillText('ray 1: parallel \u2192 F\u2032', W - 14, 18);
    ctx.fillStyle = '#1E9E7B'; ctx.fillText('ray 2: through centre', W - 14, 32);
    ctx.fillStyle = '#4A7DE0'; ctx.fillText('ray 3: through F \u2192 parallel', W - 14, 46);
    ctx.fillStyle = '#4A5A75'; ctx.fillText('dashed = virtual extension', W - 14, 60);
  }

  function lineSeg(ctx, x1, y1, x2, y2, color, w, dash) {
    if (!isFinite(x1) || !isFinite(y1) || !isFinite(x2) || !isFinite(y2)) return;
    ctx.strokeStyle = color; ctx.lineWidth = w || 2;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.setLineDash([]);
  }
  function arrowLine(ctx, x1, y1, x2, y2) {
    lineSeg(ctx, x1, y1, x2, y2, ctx.strokeStyle, 2.4);
    var ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - 10 * Math.cos(ang - 0.42), y2 - 10 * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - 10 * Math.cos(ang + 0.42), y2 - 10 * Math.sin(ang + 0.42));
    ctx.closePath(); ctx.fill();
  }
})(window.NERDLYY = window.NERDLYY || {});
