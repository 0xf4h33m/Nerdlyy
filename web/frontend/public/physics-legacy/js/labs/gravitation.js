/* Nerdlyy — Universal Gravitation Lab: force vs field strength, log sliders. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.gravitation, K = N.labkit;
  var LAB = 'gravitation';
  var BODIES = {
    earth: { name: 'Earth', m: 5.97e24, R: 6.371e6 },
    moon: { name: 'Moon', m: 7.35e22, R: 1.737e6 },
    mars: { name: 'Mars', m: 6.42e23, R: 3.39e6 },
    jupiter: { name: 'Jupiter', m: 1.898e27, R: 6.991e7 }
  };

  var S = { m1Exp: 24.7757, m2: 75, rExp: 6.8042, body: 'earth' }; // start at Earth surface
  var G = {}, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'm1', 'm2', 'r', 'body',
     'm-f', 'm-g', 'm-r', 'm-m1', 'm-m2',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('m1', function (v) { S.m1Exp = v; S.body = null; update(); },
      function (v) { return U.sci(Math.pow(10, v), 2) + ' kg'; });
    K.bindSlider('m2', function (v) { S.m2 = v; update(); },
      function (v) { return U.fmt(v, 0) + ' kg'; });
    K.bindSlider('r', function (v) { S.rExp = v; update(); },
      function (v) { return U.sci(Math.pow(10, v), 2) + ' m'; });
    if (G['body']) G['body'].addEventListener('change', function () {
      var b = BODIES[G['body'].value];
      if (!b) return;
      S.body = G['body'].value;
      setSlider('m1', Math.log10(b.m));
      setSlider('r', Math.log10(b.R));
      update();
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var b = BODIES.earth;
        return { actual: P.surfaceGravity(b.m, b.R), unit: 'm/s\u00b2', digits: 2, note: 'g = G M / R\u00b2 = 6.674\u00d710\u207b\u00b9\u00b9 \u00d7 5.97\u00d710\u00b2\u2074 / (6.371\u00d710\u2076)\u00b2. Note this is a field strength (m/s\u00b2) — the FORCE on your body is m times this.' };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Universal gravitation — check your understanding',
        questions: [
          {
            q: 'The separation between two masses is doubled. The gravitational force becomes',
            options: ['half as large', 'one quarter as large', 'twice as large', 'unchanged'],
            answer: 1,
            explain: 'F \u221d 1/r\u00b2. Doubling r divides F by 2\u00b2 = 4. Watch the marker slide down the 1/r\u00b2 curve in the lab graph.'
          },
          {
            q: 'The difference between gravitational force F and gravitational field strength g is',
            options: ['none — they are the same quantity in different units', 'F (N) acts on a specific mass; g (m/s²) is the force per unit mass at a location', 'g acts only on planets, F only on people', 'F is metric, g is imperial'],
            answer: 1,
            explain: 'F = G m\u2081m\u2082/r\u00b2 is a force in newtons between two bodies; g = G M/r\u00b2 is what a location would do to each kilogram placed there (m/s\u00b2). They relate as F = m g.'
          },
          {
            q: 'Earth pulls a 75 kg student down with about 736 N. The student pulls Earth up with',
            options: ['almost nothing — Earth is too massive', 'exactly 736 N', '736 N only if the student jumps', '9.81 N'],
            answer: 1,
            explain: 'Newton\u2019s third law: the forces are equal and opposite regardless of mass. Earth\u2019s huge inertia means its resulting acceleration is unmeasurably tiny (a = F/M \u2248 1.2\u00d710\u207b\u00b2\u00b2 m/s\u00b2), but the force is identical.'
          },
          {
            q: 'Surface gravity of a planet with the same mass as Earth but twice the radius would be',
            options: ['9.81 m/s²', '4.9 m/s²', '2.45 m/s²', '19.6 m/s²'],
            answer: 2,
            explain: 'g = G M/R\u00b2 \u221d 1/R\u00b2 at fixed M. Doubling R divides g by 4: 9.81/4 \u2248 2.45 m/s\u00b2.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { if (graph) graph.destroy(); });
    update();
  });

  function setSlider(id, v) {
    var sl = document.getElementById(id);
    if (sl) sl.value = v;
    if (id === 'm1') S.m1Exp = v;
    if (id === 'r') S.rExp = v;
    var lab = document.getElementById(id + '-val');
    if (lab && id === 'm1') lab.innerHTML = U.sci(Math.pow(10, v), 2) + ' kg';
    if (lab && id === 'r') lab.innerHTML = U.sci(Math.pow(10, v), 2) + ' m';
  }

  function update() {
    var m1 = Math.pow(10, S.m1Exp);
    var r = Math.pow(10, S.rExp);
    var F = P.force(m1, S.m2, r);
    var gf = P.field(m1, r);

    if (G['m-f']) {
      G['m-f'].innerHTML = U.sci(F, 3) + ' <span class="unit">N</span>';
      G['m-g'].innerHTML = U.sci(gf, 3) + ' <span class="unit">m/s\u00b2</span>';
      G['m-r'].innerHTML = U.sci(r, 3) + ' <span class="unit">m</span>';
      G['m-m1'].innerHTML = U.sci(m1, 3) + ' <span class="unit">kg</span>';
      G['m-m2'].innerHTML = U.fmt(S.m2, 0) + ' <span class="unit">kg</span>';
    }

    var cv = G['sim-canvas'];
    if (!cv) return;
    var f = U.fitCanvas(cv), ctx = f.ctx, W = f.w, H = f.h;
    ctx.clearRect(0, 0, W, H);

    // bodies (sizes suggest mass; NOT to scale — stated on page)
    var rM1 = Math.log10(m1);
    var sizeA = U.clamp(14 + (rM1 - 20) * 10, 16, 64);
    var sizeB = U.clamp(8 + Math.cbrt(S.m2) * 1.6, 10, 26);
    var ax = 40 + sizeA, bx = W - 40 - sizeB;
    var cy = H * 0.44;

    // separation bar with log ticks
    var barY = H * 0.78;
    ctx.strokeStyle = '#C3CDDD'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, barY); ctx.lineTo(bx, barY); ctx.stroke();
    ctx.font = '10px ui-monospace, monospace'; ctx.fillStyle = '#4A5A75'; ctx.textAlign = 'center';
    var SUP = { '0': '\u2070', '1': '\u00b9', '2': '\u00b2', '3': '\u00b3', '4': '\u2074', '5': '\u2075', '6': '\u2076', '7': '\u2077', '8': '\u2078', '9': '\u2079' };
    for (var e = 6; e <= 10; e += 1) {
      var frac = (e - 6) / 4;
      var tx = ax + frac * (bx - ax);
      ctx.strokeStyle = '#C3CDDD';
      ctx.beginPath(); ctx.moveTo(tx, barY - 5); ctx.lineTo(tx, barY + 5); ctx.stroke();
      ctx.fillText('10' + String(e).split('').map(function (c) { return SUP[c]; }).join(''), tx, barY + 18);
    }
    // marker at current r
    var fracR = (S.rExp - 6) / 4;
    var rx = ax + U.clamp(fracR, 0, 1) * (bx - ax);
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rx, barY - 8); ctx.lineTo(rx, barY + 8); ctx.stroke();
    ctx.fillStyle = '#D94F38';
    ctx.fillText('r', rx, barY - 12);

    // body A
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ax, cy, sizeA, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.body ? BODIES[S.body].name : 'Mass 1', ax, cy + sizeA + 16);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(U.sci(m1, 2) + ' kg', ax, cy + sizeA + 30);

    // body B
    ctx.fillStyle = '#2B3B5C'; ctx.strokeStyle = '#B07E00'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bx, cy, sizeB, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '600 11px Segoe UI, sans-serif';
    ctx.fillText('Test mass', bx, cy + sizeB + 16);
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(S.m2 + ' kg', bx, cy + sizeB + 30);

    // force arrows: equal and opposite, toward each other
    var aLen = U.clamp(40 + 18 * (S.m1Exp - 20), 28, 110);
    arrow(ctx, ax + sizeA, cy, aLen, 0, '#FF6B50', 'F = ' + sciPlain(F, 2) + ' N');
    arrow(ctx, bx - sizeB, cy, -aLen, 0, '#FF6B50', null);
    ctx.fillStyle = '#4A5A75'; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('equal and opposite (Newton\u2019s third law)', (ax + bx) / 2, cy + 56);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = 'F = ' + sciPlain(F, 3) + ' N · g-field = ' + sciPlain(gf, 3) + ' m/s\u00b2';
    }

    // graph F vs r, plotted against log10(r) so four decades are readable
    if (graph) {
      var pts = [];
      for (var rr = 6.0; rr <= 10.001; rr += 0.02) {
        pts.push({ x: rr, y: P.force(m1, S.m2, Math.pow(10, rr)) });
      }
      graph.setSeries([{ points: pts, color: '#FF6B50', label: 'F = G m\u2081m\u2082/r\u00b2' }], { xLabel: 'log\u2081\u2080 of separation r (r in metres)', yLabel: 'Force F (N)' });
      graph.setMarker(S.rExp, F, '#172747');
      graph.draw();
    }
  }

  function sciPlain(v, digits) {
    if (!isFinite(v)) return '—';
    if (v === 0) return '0';
    var exp = Math.floor(Math.log10(Math.abs(v)));
    if (exp >= -2 && exp <= 4) return U.fmt(v, digits);
    var mant = v / Math.pow(10, exp);
    return mant.toFixed(digits) + 'e' + exp;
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
    if (label) {
      ctx.font = '10.5px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + dx + 4, y + dy + (Math.abs(dx) < 1 ? (dy > 0 ? 14 : -8) : -6));
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
