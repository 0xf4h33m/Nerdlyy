/* Nerdlyy — Beats Lab: two tones with sliders, summed waveform drawn with its
   time-envelope, loudness (intensity) graph, beat period markers and a
   tune-the-beats-away challenge. f_beat = |f1 - f2|. */
(function (N) {
  'use strict';
  var U = N.utils, B = N.physics.beats, K = N.labkit;
  var LAB = 'beats';
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TOL = 0.1;   // Hz: "in tune" tolerance

  var S = { f1: 440, f2: 436, t: 0, running: false, challenge: false, celebrated: false };
  var G = {}, loop, graph;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'graph-canvas', 'challenge-btn', 'run', 'pause', 'reset',
     'm-f1', 'm-f2', 'm-fb', 'm-tb', 'm-fav', 'm-tune', 'm-tune-kv',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn', 'sim-badge'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    K.bindSlider('f1', function (v) { S.f1 = v; S.celebrated = false; update(); }, function (v) { return U.fmt(v, 2) + ' Hz'; });
    K.bindSlider('f2', function (v) { S.f2 = v; update(); }, function (v) { return U.fmt(v, 2) + ' Hz'; });

    if (G['challenge-btn']) G['challenge-btn'].addEventListener('click', function () {
      // hidden detune between 0.3 and 4 Hz, positive or negative, on a 0.05 Hz grid
      var mag = 0.3 + Math.random() * 3.7;
      var sign = Math.random() < 0.5 ? -1 : 1;
      var detune = Math.round(mag * 20) / 20 * sign;
      S.f2 = Math.round((S.f1 + detune) * 20) / 20;
      var sl = document.getElementById('f2');
      if (sl) sl.value = S.f2;
      var lab = document.getElementById('f2-val');
      if (lab) lab.innerHTML = U.fmt(S.f2, 2) + ' Hz';
      S.challenge = true; S.celebrated = false;
      update();
      U.toast('Tuning challenge: f₂ is detuned by a hidden amount. Tune the beats toward zero.', 'info');
    });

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
        btns.set('idle'); update();
      }
    });

    if (!REDUCED) { S.running = true; loop.start(); btns.set('running'); }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        var fb = B.beatFrequency(S.f1, S.f2);
        return {
          actual: fb, unit: 'Hz', digits: 1,
          note: 'f_beat = |f₁ − f₂| = |' + U.fmt(S.f1, 2) + ' − ' + U.fmt(S.f2, 2) + '|. ' +
            'The intensity graph should pulse ' + U.fmt(fb, 1) + ' times per second, once every T_beat = ' +
            (isFinite(1 / fb) ? U.fmt(1 / fb, 3) + ' s' : 'infinite time (unison)') + '.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Beats — check your understanding',
        questions: [
          {
            q: 'Two tuning forks sound at 512 Hz and 508 Hz. A listener hears',
            options: ['a steady tone at 510 Hz', 'loudness pulses 4 times per second', 'loudness pulses 8 times per second', 'silence — the frequencies cancel'],
            answer: 1,
            explain: 'f_beat = |512 − 508| = 4 Hz: the tones slide in and out of step four times each second. The perceived pitch is near the average, 510 Hz, but it wobbles in loudness — that wobble is the beats.'
          },
          {
            q: 'Beats occur because the two waves',
            options: ['have exactly equal frequencies', 'alternately reinforce and cancel as their phase difference drifts', 'travel at different speeds', 'reflect off each other'],
            answer: 1,
            explain: 'A small frequency difference makes the phase difference grow steadily at 2π(f₁−f₂)t: constructive → destructive → constructive, over and over. Equal frequencies would hold a fixed phase and give a steady tone.'
          },
          {
            q: 'While tuning an instrument against a reference, the beats slow from 4 per second to 1 per second. This means',
            options: ['the instrument is now four times louder', 'the frequency error has shrunk from about 4 Hz to about 1 Hz', 'the pitch dropped an octave', 'you should tune faster'],
            answer: 1,
            explain: 'f_beat = |f_instrument − f_reference|. Slowing beats mean a shrinking difference; when they vanish entirely the two match. That is why tuners listen for beats to die away rather than judging pitch directly.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    if (G['graph-canvas']) graph = new N.Graph(G['graph-canvas']);
    window.addEventListener('pagehide', function () { loop.stop(); if (graph) graph.destroy(); });
    window.addEventListener('resize', draw);
    update();
  });

  function update() {
    var fb = B.beatFrequency(S.f1, S.f2);
    var tb = B.beatPeriod(S.f1, S.f2);
    var inT = B.inTune(S.f1, S.f2, TOL);
    if (G['m-f1']) {
      G['m-f1'].innerHTML = U.fmt(S.f1, 2) + ' <span class="unit">Hz</span>';
      G['m-f2'].innerHTML = U.fmt(S.f2, 2) + ' <span class="unit">Hz</span>';
      G['m-fb'].innerHTML = (fb <= 0.05 ? '0.00' : U.fmt(fb, 2)) + ' <span class="unit">Hz</span>';
      G['m-tb'].innerHTML = isFinite(tb) ? U.fmt(tb, 3) + ' <span class="unit">s</span>' : 'no beats';
      G['m-fav'].innerHTML = U.fmt(B.averageFrequency(S.f1, S.f2), 1) + ' <span class="unit">Hz</span>';
      G['m-tune'].innerHTML = inT ? 'in tune' :
        (fb < 1 ? 'nearly — ' + U.fmt(fb, 2) + ' beat/s' : U.fmt(fb, 1) + ' beats/s');
      G['m-tune-kv'].className = 'kv ' + (inT ? 'ok' : '');
    }
    if (S.challenge && inT && !S.celebrated) {
      S.celebrated = true;
      U.toast('In tune — the beats have stopped. Challenge complete.', 'ok');
    }
    drawGraph(fb);
    draw();
  }

  function drawGraph(fb) {
    if (!graph) return;
    var Tg = isFinite(1 / fb) && fb > 0 ? Math.min(Math.max(2 / fb, 0.3), 3) : 0.2;
    var pts = [];
    for (var i = 0; i <= 120; i++) {
      var t = Tg * i / 120;
      pts.push({ x: t, y: B.intensity(S.f1, S.f2, t) });
    }
    graph.setSeries([{ points: pts, color: '#1E9E7B', label: 'loudness (normalised)' }],
      { xLabel: 'Time (s)', yLabel: 'Intensity' });
    var mt = S.t % (isFinite(1 / fb) && fb > 0 ? 1 / fb : Tg);
    graph.setMarker(mt, B.intensity(S.f1, S.f2, mt), '#FF6B50');
    graph.draw();
  }

  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);

    var fb = B.beatFrequency(S.f1, S.f2);
    var tb = B.beatPeriod(S.f1, S.f2);
    // window: a few beat periods, at least a handful of carrier cycles
    var Twin = isFinite(tb) ? Math.min(Math.max(3 * tb, 0.06), 1.2) : 0.06;

    var x0 = 40, x1 = W - 16;
    var cy = H * 0.5;
    var amp = Math.min(H * 0.30, 96);   // pixel height of the 2A envelope
    var t0 = S.t;

    function tx(x) { return t0 + Twin * (x - x0) / (x1 - x0); }

    // grid lines at beat-period maxima (t = k / f_beat)
    if (fb > 1e-6) {
      var k0 = Math.ceil(t0 * fb);
      ctx.strokeStyle = 'rgba(255,107,80,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([5, 4]);
      var marks = [];
      for (var k = k0; ; k++) {
        var tk = k / fb;
        if (tk > t0 + Twin) break;
        var xk = x0 + (tk - t0) / Twin * (x1 - x0);
        if (xk >= x0) {
          ctx.beginPath(); ctx.moveTo(xk, 24); ctx.lineTo(xk, H - 30); ctx.stroke();
          marks.push(xk);
        }
      }
      ctx.setLineDash([]);
      if (marks.length >= 2) {
        // beat-period arrow between the first two markers
        var ay = 30;
        ctx.strokeStyle = '#D94F38'; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(marks[0], ay); ctx.lineTo(marks[1], ay); ctx.stroke();
        [marks[0], marks[1]].forEach(function (xm) {
          ctx.beginPath(); ctx.moveTo(xm, ay - 5); ctx.lineTo(xm, ay + 5); ctx.stroke();
        });
        ctx.fillStyle = '#D94F38'; ctx.font = '600 12px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText('T_beat = ' + (isFinite(tb) ? U.fmt(tb, 3) + ' s' : '∞'), (marks[0] + marks[1]) / 2, ay - 10);
      }
    }

    // envelope (+/- |2A cos(pi df t)|)
    ctx.strokeStyle = '#FF6B50'; ctx.lineWidth = 2; ctx.setLineDash([7, 4]);
    [1, -1].forEach(function (sgn) {
      ctx.beginPath();
      for (var px = x0; px <= x1; px += 2) {
        var e = B.envelope(S.f1, S.f2, 1, tx(px));
        var py = cy - sgn * e * (amp / 2);
        if (px === x0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // the summed wave (carrier): sampled per pixel
    ctx.strokeStyle = '#5B8DEF'; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (var px2 = x0; px2 <= x1; px2 += 1) {
      var y = B.sumWave(S.f1, S.f2, 1, tx(px2));
      var py2 = cy - y * (amp / 2);
      if (px2 === x0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.stroke();

    // zero line + labels
    ctx.strokeStyle = 'rgba(91,107,132,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    ctx.fillStyle = '#3E4F6D'; ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'left';
    ctx.fillText('y(t) = A sin(2πf₁t) + A sin(2πf₂t)', x0 + 4, H - 12);
    ctx.textAlign = 'right';
    ctx.fillText('window ' + U.fmt(Twin * 1000, 0) + ' ms', x1, H - 12);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#FF6B50';
    ctx.fillText('envelope ±2A|cos(π(f₁−f₂)t)|', x0 + 4, cy - amp / 2 - 26);

    // time cursor
    var cx2 = x0 + (x1 - x0) * 0.25;
    ctx.strokeStyle = 'rgba(23,39,71,.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx2, 20); ctx.lineTo(cx2, H - 26); ctx.stroke();
    ctx.fillStyle = '#172747'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'center';
    ctx.fillText('now', cx2, 16);

    if (G['sim-badge']) {
      G['sim-badge'].textContent = (S.running ? 'Sounding' : 'Paused') +
        ' · f₁ = ' + U.fmt(S.f1, 2) + ' Hz · f₂ = ' + U.fmt(S.f2, 2) + ' Hz' +
        ' · f_beat = ' + (fb <= 0.05 ? '0' : U.fmt(fb, 2)) + ' Hz' +
        (S.challenge ? ' · tuning challenge ' + (B.inTune(S.f1, S.f2, TOL) ? 'SOLVED' : 'active') : '');
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
