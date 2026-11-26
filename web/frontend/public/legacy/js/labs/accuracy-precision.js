/* Nerdlyy — Accuracy & Precision Bench UI: target-plot with adjustable
   systematic bias and random scatter, sequential shots per round, and a
   repeated-readings table computing mean and spread. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.accuracy, K = N.labkit;
  var LAB = 'accuracy-precision';

  var INK = '#172747', MUT = '#3E4F6D', CORAL = '#FF6B50', LINE = '#E7E1D5', MINT = '#9DD9C7';

  var SHOTS_PER_ROUND = 10, FIRE_INTERVAL = 0.22;   // s between shots

  var S = { bx: 0.0, by: 0.0, sg: 0.20, shots: [], fired: 0, running: false, tShot: 0, example: false, rounds: 0 };
  var G = {}, loop, graph, btns;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'table-body', 'm-shots', 'm-meanx', 'm-meany', 'm-off', 'm-spread',
     'm-verdict', 'm-score', 'example-btn', 'predict-input', 'predict-btn', 'predict-result',
     'quiz-box', 'complete-btn', 'graph-canvas'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('bx', function (v) { S.bx = v; update(); }, function (v) { return (v >= 0 ? '+' : '') + U.fmt(v, 1) + ' cm'; });
    K.bindSlider('by', function (v) { S.by = v; update(); }, function (v) { return (v >= 0 ? '+' : '') + U.fmt(v, 1) + ' cm'; });
    K.bindSlider('sg', function (v) { S.sg = v; update(); }, function (v) { return U.fmt(v, 2) + ' cm'; });

    btns = K.runButtons({
      onRun: startRound,
      onPause: function () {
        if (S.running) { S.running = false; btns.set('paused'); }
        else if (S.fired > 0 && S.fired < SHOTS_PER_ROUND) { S.running = true; btns.set('running'); loop.start(); }
      },
      onReset: resetRound
    });
    btns.set('idle');

    if (G['example-btn']) G['example-btn'].addEventListener('click', function () {
      S.example = !S.example;
      G['example-btn'].className = 'btn ' + (S.example ? 'btn-ok' : 'btn-ghost');
      G['example-btn'].innerHTML = S.example ? 'Textbook example loaded — tap to clear' : 'Load textbook example (12.1, 12.3, 12.2, 12.4)';
      update();
      if (S.example) U.toast('Example table: four readings of a 12.00 cm rod. Mean 12.25 cm, spread 0.15 cm.', 'info');
    });

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: S.bx, unit: 'cm', digits: 2,
          note: 'The ten x-readings scatter around their expected value — the bias you set. Each round\u2019s mean wobbles around it by roughly \u03c3/\u221a10 = ' + U.fmt(S.sg / Math.sqrt(10), 3) + ' cm. Averaging kills random error; it never removes the bias.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Accuracy & precision — check your understanding',
        questions: [
          {
            q: 'A length known to be 12.00 cm is measured four times: 13.92, 13.94, 13.91, 13.93 cm. The measurement is',
            options: ['precise but not accurate', 'accurate but not precise', 'both accurate and precise', 'neither accurate nor precise'],
            answer: 0,
            explain: 'The readings cluster within 0.03 cm (very precise) but sit about 1.93 cm from the true value — a tight cluster in the wrong place is the signature of a systematic error such as a zero error.'
          },
          {
            q: 'The spread (random uncertainty) of the readings 12.1, 12.3, 12.2, 12.4 cm is',
            options: ['0.3 cm', '0.15 cm', '0.075 cm', '0.1 cm'],
            answer: 1,
            explain: 'Δx ≈ (x\u2098\u2090\u2093 − x\u2098\u1d62\u2099)/2 = (12.4 − 12.1)/2 = 0.3/2 = 0.15 cm. Half the total span is the working rule for the random uncertainty of a small set.'
          },
          {
            q: 'Which action reduces the effect of random error when timing a sprint by hand?',
            options: ['Repeat the timing several times and average', 'Use a bigger stopwatch display', 'Time only the fastest run', 'Convert the time to kilometres per hour'],
            answer: 0,
            explain: 'Reaction-time jitter is random: it scatters both ways, so averaging repeated timings shrinks it (by about 1/√n). A zero error, by contrast, would survive averaging — that needs a correction instead.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('resize', draw);
    update();
  });

  /* ---------------- round lifecycle ---------------- */
  function startRound() {
    if (S.fired >= SHOTS_PER_ROUND) resetRound();
    S.running = true;
    S.example = false;
    if (G['example-btn']) { G['example-btn'].className = 'btn btn-ghost'; G['example-btn'].innerHTML = 'Load textbook example (12.1, 12.3, 12.2, 12.4)'; }
    btns.set('running');
    loop = loop || K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (!S.running) return true;      // paused: keep loop alive but idle
        S.tShot += dt;
        if (S.tShot >= FIRE_INTERVAL && S.fired < SHOTS_PER_ROUND) {
          S.tShot = 0;
          S.shots.push({ x: S.bx + P.gauss() * S.sg, y: S.by + P.gauss() * S.sg });
          S.fired++;
          update();
          if (S.fired >= SHOTS_PER_ROUND) {
            S.running = false; S.rounds++;
            btns.set('done');
            U.toast('Round complete — ' + S.fired + ' shots. Read the verdict, then change one control and predict the effect.', 'ok');
            return false;
          }
        }
        return true;
      },
      draw: draw
    });
    loop.start();
  }

  function resetRound() {
    S.running = false; S.shots = []; S.fired = 0; S.tShot = 0;
    if (loop) loop.stop();
    btns.set('idle');
    update();
  }

  /* ---------------- derived + readouts ---------------- */
  function readings() {
    if (S.example) return P.EXAMPLE_READINGS.slice();
    return S.shots.map(function (s) { return s.x; });
  }
  function trueValue() { return S.example ? 12.0 : 0; }

  function update() {
    var xs = readings();
    var st = P.stats(xs);
    var cls = xs.length ? P.classify(st.mean, st.spread, 0.5, 0.3, trueValue()) : null;

    if (G['m-shots']) G['m-shots'].textContent = (S.example ? 'example' : S.fired + ' / ' + SHOTS_PER_ROUND);
    if (G['m-meanx']) G['m-meanx'].innerHTML = xs.length ? st.mean.toFixed(2) + ' <span class="unit">cm</span>' : '—';
    var my = S.example ? 0 : (S.shots.length ? P.mean(S.shots.map(function (s) { return s.y; })) : null);
    if (G['m-meany']) G['m-meany'].innerHTML = my == null ? '—' : my.toFixed(2) + ' <span class="unit">cm</span>';
    if (G['m-off']) {
      var off = S.example ? Math.abs(st.mean - trueValue()) : (xs.length && my != null ? Math.hypot(st.mean - trueValue(), my) : NaN);
      G['m-off'].innerHTML = isFinite(off) ? off.toFixed(2) + ' <span class="unit">cm</span>' : '—';
    }
    if (G['m-spread']) G['m-spread'].innerHTML = xs.length ? '\u0394x \u2248 ' + st.spread.toFixed(2) + ' <span class="unit">cm</span>' : '—';
    var pts = S.shots.reduce(function (a, s) { return a + P.ringScore(P.distanceFromCentre(s), 0.75); }, 0);
    if (G['m-score']) G['m-score'].textContent = S.shots.length ? pts + ' / ' + (SHOTS_PER_ROUND * 10) + ' pts' : '—';
    if (G['m-verdict']) {
      G['m-verdict'].innerHTML = cls
        ? '<span class="badge ' + (cls.accurate && cls.precise ? 'badge-ok' : cls.accurate || cls.precise ? 'badge-info' : 'badge-plan') + '">' + cls.label + '</span>'
        : '<span class="muted small">fire a round first</span>';
    }
    rebuildTable(st);
    drawGraph(xs, st);
    draw();
    if (G['sim-badge']) G['sim-badge'].innerHTML =
      (S.example ? 'Textbook example' : 'shots ' + S.fired + '/' + SHOTS_PER_ROUND) +
      ' · bias ' + (S.bx >= 0 ? '+' : '') + U.fmt(S.bx, 1) + '/' + (S.by >= 0 ? '+' : '') + U.fmt(S.by, 1) + ' cm · \u03c3 ' + U.fmt(S.sg, 2) + ' cm';
  }

  function rebuildTable(st) {
    var tb = G['table-body'];
    if (!tb) return;
    var xs = readings();
    var rows = xs.map(function (v, i) {
      return '<tr><td class="txt">' + (S.example ? 'reading' : 'shot') + ' ' + (i + 1) + '</td><td>' + v.toFixed(2) + ' cm</td></tr>';
    });
    if (xs.length) {
      rows.push('<tr><td class="txt"><strong>mean x\u0304</strong></td><td><strong>' + st.mean.toFixed(2) + ' cm</strong></td></tr>');
      rows.push('<tr><td class="txt"><strong>spread \u0394x = (max\u2212min)/2</strong></td><td><strong>' + st.spread.toFixed(2) + ' cm</strong></td></tr>');
    }
    tb.innerHTML = rows.join('') || '<tr><td class="txt muted" colspan="2">no readings yet — press Run</td></tr>';
  }

  function drawGraph(xs, st) {
    if (!graph) return;
    var series = [];
    if (xs.length) {
      series.push({ points: xs.map(function (v, i) { return { x: i + 1, y: v }; }), color: '#FF6B50', label: 'x reading (cm)' });
      series.push({ points: xs.map(function (v, i) { return { x: i + 1, y: st.mean }; }), color: '#5B8DEF', dashed: true, label: 'mean = ' + st.mean.toFixed(2) + ' cm' });
    }
    graph.setSeries(series, { xLabel: 'reading number', yLabel: 'x reading (cm)' });
    graph.draw();
  }

  /* ---------------- canvas: the target ---------------- */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; rr(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();

    var cx = W / 2, cy = H / 2 + 4;
    var pxPerCm = Math.min(W, H) / 2 / 3.35;
    var rings = [3.0, 2.25, 1.5, 0.75];

    /* rings */
    rings.forEach(function (r, i) {
      ctx.beginPath(); ctx.arc(cx, cy, r * pxPerCm, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#F7FAFF' : '#EFF4FC'; ctx.fill();
      ctx.strokeStyle = '#C6CEDC'; ctx.lineWidth = 1.2; ctx.stroke();
    });
    /* ring point labels */
    ctx.fillStyle = MUT; ctx.font = '600 10px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    [10, 8, 6, 4].forEach(function (p, i) {
      ctx.fillText(String(p), cx, cy - rings[i] * pxPerCm + 13);
    });
    /* crosshair */
    ctx.strokeStyle = 'rgba(91,107,132,.5)'; ctx.lineWidth = 1; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(cx - 3.3 * pxPerCm, cy); ctx.lineTo(cx + 3.3 * pxPerCm, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 3.3 * pxPerCm); ctx.lineTo(cx, cy + 3.3 * pxPerCm); ctx.stroke();
    ctx.setLineDash([]);
    /* bullseye = true value */
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(cx, cy, 0.14 * pxPerCm + 2, 0, Math.PI * 2); ctx.fill();

    /* systematic bias arrow (what the slider does) */
    var bx = cx + S.bx * pxPerCm, by = cy - S.by * pxPerCm;
    if (Math.hypot(S.bx, S.by) > 0.05) {
      ctx.strokeStyle = MINT; ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#1E9E7B'; ctx.font = '600 10.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('systematic bias', bx + 8, by - 6);
    }

    /* shots */
    S.shots.forEach(function (s, i) {
      var x = cx + s.x * pxPerCm, y = cy - s.y * pxPerCm;
      ctx.fillStyle = CORAL;
      ctx.beginPath(); ctx.arc(x, y, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = MUT; ctx.font = '9px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x, y - 8);
    });

    /* mean marker */
    if (S.shots.length) {
      var mx = P.mean(S.shots.map(function (s) { return s.x; }));
      var my = P.mean(S.shots.map(function (s) { return s.y; }));
      var gx = cx + mx * pxPerCm, gy = cy - my * pxPerCm;
      ctx.strokeStyle = INK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(gx - 8, gy - 8); ctx.lineTo(gx + 8, gy + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx - 8, gy + 8); ctx.lineTo(gx + 8, gy - 8); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = '700 11px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('mean impact', gx + 11, gy + 4);
    }

    /* sigma scale bar */
    var sx = W - 30 - 2 * S.sg * pxPerCm, sy = 30;
    if (2 * S.sg * pxPerCm > 18) {
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 2 * S.sg * pxPerCm, sy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx, sy + 5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx + 2 * S.sg * pxPerCm, sy - 5); ctx.lineTo(sx + 2 * S.sg * pxPerCm, sy + 5); ctx.stroke();
      ctx.fillStyle = CORAL; ctx.font = '700 10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('2\u03c3 = ' + U.fmt(2 * S.sg, 2) + ' cm', sx + S.sg * pxPerCm, sy - 9);
    }

    /* status */
    ctx.fillStyle = MUT; ctx.font = '600 11px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(S.running ? 'firing\u2026' : S.fired ? 'round of ' + SHOTS_PER_ROUND + ' complete' : 'ready', 26, 32);
    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif';
    ctx.fillText('Target plot \u00b7 rings every 0.75 cm', 26, 52);
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
})(window.NERDLYY = window.NERDLYY || {});
