/* Nerdlyy — Instrument Reading Lab UI: canvas-drawn vernier caliper,
   micrometer screw gauge and measuring cylinder. Drag the sliding jaw /
   thimble / liquid level, close the jaws to expose the zero error, then
   type and check your reading of the TRUE value. */
(function (N) {
  'use strict';
  var U = N.utils, P = N.physics.instruments, K = N.labkit;
  var LAB = 'instrument-reading';

  var INK = '#172747', STEEL = '#2B3B5C', MUT = '#3E4F6D', LINE = '#E7E1D5',
      CORAL = '#FF6B50', MINT = '#9DD9C7', BLUE = '#5B8DEF', PALE = '#EDF2FA';

  /* ---------------- state ---------------- */
  var S = {
    tool: 'vernier',           // 'vernier' | 'micro' | 'cylinder'
    trueValue: 2.36, zeroError: 0, raw: 2.36,
    closed: false, prev: null, withZero: true,
    answered: false, correct: 0, attempts: 0,
    dragging: false, lay: null
  };
  var G = {};

  var UNIT = { vernier: 'cm', micro: 'mm', cylinder: 'mL' };
  var TOL = { vernier: P.TOL.vernier, micro: P.TOL.micro, cylinder: P.TOL.cylinder };
  var NAMES = { vernier: 'Vernier caliper', micro: 'Micrometer screw gauge', cylinder: 'Measuring cylinder' };

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'sim-badge', 'answer-input', 'answer-unit', 'check-btn', 'reveal-btn',
     'm-lc', 'm-main', 'm-div', 'm-raw', 'm-ze', 'm-true', 'm-score', 'breakdown',
     'new-btn', 'close-btn', 'restore-btn', 'zero-toggle',
     'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    /* tool switching */
    ['vernier', 'micro', 'cylinder'].forEach(function (t) {
      var b = document.getElementById('tool-' + t);
      if (b) b.addEventListener('click', function () {
        S.tool = t;
        ['vernier', 'micro', 'cylinder'].forEach(function (t2) {
          var bb = document.getElementById('tool-' + t2);
          if (bb) bb.className = 'btn ' + (t2 === t ? 'btn-primary' : 'btn-ghost');
        });
        G['close-btn'].style.display = G['restore-btn'].style.display = (t === 'cylinder') ? 'none' : '';
        newMeasurement(false);
      });
    });

    if (G['new-btn']) G['new-btn'].addEventListener('click', function () { newMeasurement(true); });
    if (G['close-btn']) G['close-btn'].addEventListener('click', function () {
      if (S.closed) return;
      if (S.answered) { U.toast('Load a new measurement first.', 'warn'); return; }
      S.closed = true; refreshButtons(); draw();
      U.toast('Jaws closed — the instrument now shows its zero error. Read it!', 'info');
    });
    if (G['restore-btn']) G['restore-btn'].addEventListener('click', function () {
      if (!S.closed) return;
      S.closed = false; refreshButtons(); draw();
      U.toast('Measurement restored — now apply the correction you just found.', 'info');
    });
    if (G['zero-toggle']) G['zero-toggle'].addEventListener('click', function () {
      S.withZero = !S.withZero;
      refreshButtons();
      U.toast(S.withZero ? 'Zero errors will now appear at random (about 6 in 10 instruments).'
                         : 'Instruments will be clean — no zero errors.', 'info');
    });

    if (G['check-btn']) G['check-btn'].addEventListener('click', checkAnswer);
    if (G['reveal-btn']) G['reveal-btn'].addEventListener('click', function () { reveal(false); });
    if (G['answer-input']) G['answer-input'].addEventListener('keydown', function (e) { if (e.key === 'Enter') checkAnswer(); });

    /* canvas dragging */
    var cv = G['sim-canvas'];
    if (cv) {
      cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', function (e) {
        if (S.closed) { U.toast('Jaws are closed — restore the measurement first.', 'warn'); return; }
        var p = canvasPos(e);
        if (!inZone(p)) return;
        S.dragging = true;
        try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        applyDrag(p);
      });
      cv.addEventListener('pointermove', function (e) { if (S.dragging) applyDrag(canvasPos(e)); });
      ['pointerup', 'pointercancel'].forEach(function (ev) {
        cv.addEventListener(ev, function () { S.dragging = false; });
      });
    }

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: 2.39, unit: 'cm', digits: 2,
          note: 'Raw = 2.30 + 6 × 0.01 = 2.36 cm; true = raw − zero error = 2.36 − (−0.03) = 2.39 cm. A negative zero error reads low, so the correction raises the value.'
        };
      }
    });

    if (G['quiz-box']) {
      N.quiz.render(G['quiz-box'], {
        labId: LAB,
        title: 'Instrument reading — check your understanding',
        questions: [
          {
            q: 'A vernier caliper reads main mark 4.2 cm with the 7th division coinciding. The raw reading is',
            options: ['4.27 cm', '4.9 cm', '4.207 cm', '4.27 mm'],
            answer: 0,
            explain: 'Reading = main mark + coincidence × least count = 4.20 cm + 7 × 0.01 cm = 4.27 cm. The coincidence replaces the estimated digit with an exact count of 0.01 cm steps.'
          },
          {
            q: 'A micrometer with no zero error shows sleeve 5.5 mm and thimble division 28. The reading is',
            options: ['5.78 mm', '5.53 mm', '33.5 mm', '5.28 mm'],
            answer: 0,
            explain: 'Reading = sleeve + thimble × 0.01 mm = 5.50 mm + 28 × 0.01 mm = 5.78 mm. One thimble division is 0.01 mm because 50 divisions span one 0.5 mm revolution.'
          },
          {
            q: 'With its jaws closed, a caliper reads +0.04 cm. A rod then gives a raw reading of 3.10 cm. The true diameter is',
            options: ['3.06 cm', '3.14 cm', '3.10 cm', '2.96 cm'],
            answer: 0,
            explain: 'True = raw − zero error = 3.10 − 0.04 = 3.06 cm. The instrument reads 0.04 cm too high everywhere, so every reading must come down by 0.04 cm.'
          }
        ],
        onPass: function () { N.progress.markLabComplete(LAB); }
      });
    }

    window.addEventListener('resize', draw);
    newMeasurement(false);
  });

  /* ---------------- measurement lifecycle ---------------- */
  function newMeasurement(toast) {
    var gen = S.tool === 'vernier' ? P.randomVernier({ withZeroError: S.withZero })
      : S.tool === 'micro' ? P.randomMicrometer({ withZeroError: S.withZero })
      : P.randomCylinder({});
    S.trueValue = gen.trueValue; S.zeroError = gen.zeroError; S.raw = gen.raw;
    S.answered = false; S.closed = false;
    if (G['answer-input']) { G['answer-input'].value = ''; G['answer-input'].disabled = false; }
    refreshButtons(); updateReadouts(); draw();
    if (toast) U.toast('New unknown loaded — read the instrument, then type the true value.', 'info');
  }

  function refreshButtons() {
    if (G['close-btn']) {
      G['close-btn'].disabled = S.closed || S.answered || S.tool === 'cylinder';
      G['close-btn'].innerHTML = 'Close jaws (check zero)';
    }
    if (G['restore-btn']) G['restore-btn'].disabled = !S.closed;
    if (G['zero-toggle']) {
      G['zero-toggle'].className = 'btn ' + (S.withZero ? 'btn-ok' : 'btn-ghost');
      G['zero-toggle'].innerHTML = S.withZero ? 'Zero errors: ON' : 'Zero errors: OFF';
    }
  }

  /* ---------------- answering ---------------- */
  function checkAnswer() {
    if (S.answered) { U.toast('Already checked — load a new measurement.', 'info'); return; }
    if (S.closed) { U.toast('Restore the measurement before checking.', 'warn'); return; }
    var v = parseFloat(G['answer-input'] && G['answer-input'].value);
    if (!isFinite(v)) {
      if (G['answer-input']) G['answer-input'].classList.add('err');
      U.toast('Type a number first (e.g. 2.39).', 'warn'); return;
    }
    if (G['answer-input']) G['answer-input'].classList.remove('err');
    var r = P.checkAnswer(v, S.trueValue, TOL[S.tool]);
    S.attempts++; if (r.ok) S.correct++;
    reveal(true, v, r.ok);
    U.toast(r.ok ? 'Correct — well read.' : 'Not quite. Study the breakdown below.',
      r.ok ? 'ok' : 'warn');
  }

  function reveal(scored, student, wasRight) {
    S.answered = true;
    if (G['answer-input']) G['answer-input'].disabled = true;
    refreshButtons();
    updateReadouts();
    if (G['breakdown']) {
      var b = breakdownLines();
      var head = scored
        ? '<span class="badge ' + (wasRight ? 'badge-ok' : 'badge-plan') + '">' + (wasRight ? 'Correct' : 'Off by ' + U.fmt(Math.abs(student - S.trueValue), 2) + ' ' + UNIT[S.tool]) + '</span> '
        : '<span class="badge badge-info">Revealed (not scored)</span> ';
      if (scored) head += 'your answer: <strong>' + student.toFixed(2) + ' ' + UNIT[S.tool] + '</strong>';
      G['breakdown'].innerHTML = head + b.html;
    }
    draw();
  }

  function breakdownLines() {
    var lines = [], html = '';
    if (S.tool === 'vernier') {
      var p = P.vernierParts(S.raw);
      lines.push('Main-scale mark left of vernier zero: <strong>' + p.main.toFixed(2) + ' cm</strong>');
      lines.push('Coinciding vernier division: <strong>' + p.div + '</strong> × 0.01 cm = ' + (p.div / 100).toFixed(2) + ' cm');
      lines.push('Raw reading = ' + p.main.toFixed(2) + ' + ' + (p.div / 100).toFixed(2) + ' = <strong>' + S.raw.toFixed(2) + ' cm</strong>');
      if (S.zeroError !== 0) {
        lines.push('Zero error (jaws closed): <strong>' + zeStr(S.zeroError, 'cm') + '</strong> — instrument reads ' + (S.zeroError > 0 ? 'high' : 'low'));
        lines.push('True = raw − zero error = ' + S.raw.toFixed(2) + ' − (' + S.zeroError.toFixed(2) + ') = <strong>' + S.trueValue.toFixed(2) + ' cm</strong>');
      } else {
        lines.push('Zero error: <strong>0.00 cm</strong> (clean instrument) — raw reading is already the true value.');
      }
    } else if (S.tool === 'micro') {
      var m = P.microParts(S.raw);
      lines.push('Sleeve mark at the thimble edge: <strong>' + m.sleeve.toFixed(2) + ' mm</strong>');
      lines.push('Thimble division at the reference line: <strong>' + m.thimble + '</strong> × 0.01 mm = ' + (m.thimble / 100).toFixed(2) + ' mm');
      lines.push('Raw reading = ' + m.sleeve.toFixed(2) + ' + ' + (m.thimble / 100).toFixed(2) + ' = <strong>' + S.raw.toFixed(2) + ' mm</strong>');
      if (S.zeroError !== 0) {
        lines.push('Zero error (faces closed): <strong>' + zeStr(S.zeroError, 'mm') + '</strong>');
        lines.push('True = raw − zero error = <strong>' + S.trueValue.toFixed(2) + ' mm</strong>');
      } else {
        lines.push('Zero error: <strong>0.00 mm</strong> — raw reading is already the true value.');
      }
    } else {
      lines.push('Meniscus bottom sits on the <strong>' + S.trueValue.toFixed(0) + ' mL</strong> graduation');
      lines.push('Resolution: 2 mL per graduation, so quote to the nearest 2 mL (± 1 mL).');
    }
    html = '<div class="kv-grid" style="margin-top:10px">' + lines.map(function (l) {
      return '<div class="kv"><div class="v" style="font-size:13px">' + l + '</div></div>';
    }).join('') + '</div>';
    return { lines: lines, html: html };
  }

  function zeStr(ze, unit) {
    return (ze > 0 ? '+' : '\u2212') + Math.abs(ze).toFixed(2) + ' ' + unit;
  }

  /* ---------------- readouts ---------------- */
  function updateReadouts() {
    if (G['m-lc']) G['m-lc'].textContent = S.tool === 'vernier' ? '0.01 cm (= 0.1 mm)'
      : S.tool === 'micro' ? '0.01 mm' : '2 mL';
    if (G['answer-unit']) G['answer-unit'].textContent = UNIT[S.tool];
    if (G['answer-input']) G['answer-input'].placeholder = S.tool === 'cylinder' ? 'e.g. 46' : 'e.g. 2.39';
    var a = S.answered, t = S.tool;
    if (G['m-main']) G['m-main'].textContent = !a ? '— read it yourself' :
      (t === 'vernier' ? P.vernierParts(S.raw).main.toFixed(2) + ' cm' : t === 'micro' ? P.microParts(S.raw).sleeve.toFixed(2) + ' mm' : '—');
    if (G['m-div']) G['m-div'].textContent = !a ? '—' :
      (t === 'vernier' ? P.vernierParts(S.raw).div + ' (× 0.01 cm)' : t === 'micro' ? P.microParts(S.raw).thimble + ' (× 0.01 mm)' : '—');
    if (G['m-raw']) G['m-raw'].textContent = !a ? '—' :
      (t === 'cylinder' ? S.raw.toFixed(0) + ' mL' : S.raw.toFixed(2) + ' ' + UNIT[t]);
    if (G['m-ze']) G['m-ze'].textContent = t === 'cylinder' ? 'n/a (no zero error)'
      : !a ? 'hidden — close the jaws to find it' : zeStr(S.zeroError, UNIT[t]);
    if (G['m-true']) G['m-true'].textContent = !a ? '— type your reading' :
      (t === 'cylinder' ? S.trueValue.toFixed(0) + ' mL' : S.trueValue.toFixed(2) + ' ' + UNIT[t]);
    if (G['m-score']) G['m-score'].textContent = S.correct + ' / ' + S.attempts;
  }

  /* ---------------- dragging ---------------- */
  function canvasPos(e) {
    var r = G['sim-canvas'].getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function inZone(p) {
    if (!S.lay) return false;
    if (S.tool === 'cylinder') return Math.abs(p.x - S.lay.cx) < 130;
    return p.y > 120;
  }
  function applyDrag(p) {
    if (!S.lay) return;
    if (S.tool === 'vernier') {
      var c = (p.x - S.lay.X0) / S.lay.K;
      var lo = Math.max(0, S.zeroError);
      var raw = Math.round(c * 100) / 100;
      raw = Math.min(4.30, Math.max(lo, raw));
      S.raw = raw;
      S.trueValue = Math.round((raw - S.zeroError) * 100) / 100;
    } else if (S.tool === 'micro') {
      var c2 = (p.x - S.lay.X0 - S.lay.C) / S.lay.K;
      var lo2 = Math.max(0, S.zeroError);
      var raw2 = Math.round(c2 * 100) / 100;
      raw2 = Math.min(9.60, Math.max(lo2, raw2));
      S.raw = raw2;
      S.trueValue = Math.round((raw2 - S.zeroError) * 100) / 100;
    } else {
      var ml = (S.lay.y0 - p.y) / S.lay.pxPerMl;
      var v = Math.round(ml / 2) * 2;
      S.trueValue = Math.min(88, Math.max(10, v));
      S.raw = S.trueValue;
    }
    S.answered = false;
    if (G['breakdown']) G['breakdown'].innerHTML = '<span class="muted small">Object changed by your drag — read the new true value, then check.</span>';
    refreshButtons(); updateReadouts(); draw();
  }

  /* ================================================================
     CANVAS
     ================================================================ */
  function draw() {
    var cv = G['sim-canvas'];
    if (!cv) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; roundRect(ctx, 8, 8, W - 16, H - 16, 14); ctx.stroke();
    if (S.tool === 'vernier') drawVernier(ctx, W, H);
    else if (S.tool === 'micro') drawMicro(ctx, W, H);
    else drawCylinder(ctx, W, H);
    if (G['sim-badge']) G['sim-badge'].innerHTML = NAMES[S.tool] + ' · least count ' +
      (S.tool === 'vernier' ? '0.01 cm' : S.tool === 'micro' ? '0.01 mm' : '2 mL');
  }

  /* ---------------- vernier caliper ---------------- */
  function drawVernier(ctx, W, H) {
    var X0 = 58, spanCm = 5.6;
    var K = (W - X0 - 30) / spanCm;
    S.lay = { kind: 'vernier', X0: X0, K: K };
    function x(cm) { return X0 + cm * K; }
    var dTrue = S.closed ? 0 : S.trueValue;
    var dRaw = S.closed ? S.zeroError : S.raw;
    var xf = x(dTrue);                 // jaw face (physical)
    var xv = x(dRaw);                  // printed vernier zero
    var beamTop = 168, beamBot = 186;

    header(ctx, W, 'Vernier caliper · least count 0.01 cm', S.closed ? 'JAWS CLOSED — read the zero error' :
      (S.answered ? 'answered — breakdown below' : 'read the scales'));

    /* main scale (above the beam) */
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.fillStyle = INK; ctx.font = '10.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    for (var mm = 0; mm <= 55; mm++) {
      var cm = mm / 10, xx = x(cm);
      var h = mm % 10 === 0 ? 20 : mm % 5 === 0 ? 14 : 9;
      ctx.beginPath(); ctx.moveTo(xx, beamTop); ctx.lineTo(xx, beamTop - h); ctx.stroke();
      if (mm % 10 === 0) ctx.fillText(String(cm), xx, beamTop - 26);
    }
    ctx.font = '600 10px Segoe UI, system-ui, sans-serif'; ctx.fillStyle = MUT;
    ctx.textAlign = 'left'; ctx.fillText('cm', x(5) + 8, beamTop - 26);

    /* beam */
    ctx.fillStyle = '#E9EEF6'; ctx.strokeStyle = STEEL; ctx.lineWidth = 1.5;
    roundRect(ctx, X0 - 38, beamTop, spanCm * K + 58, beamBot - beamTop, 4); ctx.fill(); ctx.stroke();

    /* fixed jaw */
    ctx.fillStyle = STEEL;
    roundRect(ctx, X0 - 34, beamTop, 26, 140, 4); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 8.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(X0 - 21, 268); ctx.rotate(-Math.PI / 2); ctx.fillText('FIXED JAW', 0, 0); ctx.restore();

    /* object */
    if (dTrue > 0.03) {
      ctx.fillStyle = 'rgba(157, 217, 199, .9)'; ctx.strokeStyle = '#1E9E7B'; ctx.lineWidth = 1.5;
      var ow = xf - X0;
      roundRect(ctx, X0 + 1, 244, ow - 1, 74, 5); ctx.fill(); ctx.stroke();
      if (ow > 54) { ctx.fillStyle = INK; ctx.font = '600 10px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('object', (X0 + xf) / 2, 284); }
    }

    /* slider body + jaw arm */
    var bodL = Math.min(xf, xv) - 16, bodR = xv + 0.9 * K + 16;
    ctx.fillStyle = STEEL;
    roundRect(ctx, bodL, beamBot - 2, bodR - bodL, 86, 6); ctx.fill();
    ctx.fillStyle = '#172747';
    roundRect(ctx, xf - 14, beamBot - 2, 14, 132, 4); ctx.fill();     // jaw arm, face at xf
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4;                  // face mark
    ctx.beginPath(); ctx.moveTo(xf, beamBot + 4); ctx.lineTo(xf, 292); ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 8.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.save(); ctx.translate(bodR - 10, 268); ctx.rotate(-Math.PI / 2); ctx.fillText('SLIDING JAW', 0, 0); ctx.restore();

    /* vernier strip: 10 divisions spanning 0.9 cm */
    ctx.fillStyle = '#F7FAFF';
    ctx.fillRect(xv - 1, beamBot + 2, 0.9 * K + 2, 28);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
    ctx.font = '600 9px ui-monospace, Consolas, monospace';
    for (var k = 0; k <= 10; k++) {
      var kx = xv + k * 0.09 * K;
      var kh = (k % 5 === 0) ? 20 : 12;
      ctx.beginPath(); ctx.moveTo(kx, beamBot + 30); ctx.lineTo(kx, beamBot + 30 - kh); ctx.stroke();
      if (k % 5 === 0) { ctx.fillStyle = STEEL; ctx.textAlign = 'center'; ctx.fillText(String(k), kx, beamBot + 44); }
    }

    /* zero line of the vernier (the pointer) */
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(xv, beamTop - 22); ctx.lineTo(xv, beamBot + 30); ctx.stroke();

    /* reveal the coincidence after answering */
    if (S.answered) {
      var p = P.vernierParts(dRaw);
      var cx2 = xv + p.div * 0.09 * K;
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx2, beamTop - 2); ctx.lineTo(cx2, beamBot + 32); ctx.stroke();
      ctx.fillStyle = CORAL;
      ctx.beginPath(); ctx.arc(cx2, beamTop - 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx2, beamBot + 36, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 11px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
      ctx.fillText('div ' + p.div + ' coincides', cx2, beamTop - 34 > 30 ? beamTop - 36 : 30);
    }

    /* drag hint */
    if (!S.answered && !S.closed && !S.dragging) {
      ctx.fillStyle = CORAL; ctx.font = '700 10.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      var hx = (bodL + bodR) / 2;
      ctx.fillText('drag me', hx, beamBot + 70);
      tri(ctx, hx - 34, beamBot + 67, -1); tri(ctx, hx + 34, beamBot + 67, 1);
    }

    /* magnifier inset */
    if (W >= 640) drawVernierInset(ctx, W, beamTop, beamBot, xv, dRaw);

    /* footer banner */
    footer(ctx, W, H, S.closed ? 'JAWS CLOSED — the vernier shows the zero error: ' + zeStr(S.zeroError, 'cm') :
      S.answered ? 'raw ' + dRaw.toFixed(2) + ' cm · zero error ' + zeStr(S.zeroError, 'cm') + ' · true ' + S.trueValue.toFixed(2) + ' cm'
        : 'reading = main-scale mark + (coinciding division × 0.01 cm)');
  }

  function drawVernierInset(ctx, W, beamTop, beamBot, xv, dRaw) {
    var bw = 226, bh = 122, bx = W - bw - 18, by = 16;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.6; roundRect(ctx, bx, by, bw, bh, 10); ctx.stroke();
    var kI = (bw - 26) / 0.9;                       // px per cm in the inset
    var midCm = dRaw;
    var xi = function (cm) { return bx + bw / 2 + (cm - midCm) * kI; };
    var yMain = by + 34, yBeam = by + 58, yVer = by + 86;
    // beam band
    ctx.fillStyle = '#E9EEF6'; ctx.fillRect(bx + 4, yBeam - 9, bw - 8, 18);
    // main ticks
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.fillStyle = INK; ctx.font = '9.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    for (var mm2 = -60; mm2 <= 60; mm2++) {
      var c2 = (Math.round(dRaw * 10) + mm2) / 10;
      var xx2 = xi(c2);
      if (xx2 < bx + 8 || xx2 > bx + bw - 8) continue;
      var h2 = Math.abs(c2 * 10 - Math.round(c2 * 10)) < 1e-6 ? (Math.round(c2 * 10) % 10 === 0 ? 18 : 12) : 8;
      ctx.beginPath(); ctx.moveTo(xx2, yBeam - 9); ctx.lineTo(xx2, yBeam - 9 - h2); ctx.stroke();
      if (Math.round(c2 * 10) % 10 === 0) ctx.fillText(c2.toFixed(1), xx2, yBeam - 32);
    }
    // vernier ticks
    for (var k2 = 0; k2 <= 10; k2++) {
      var kx2 = xi(dRaw + k2 * 0.09);
      if (kx2 < bx + 8 || kx2 > bx + bw - 8) continue;
      var kh2 = (k2 % 5 === 0) ? 18 : 11;
      ctx.beginPath(); ctx.moveTo(kx2, yVer); ctx.lineTo(kx2, yVer - kh2); ctx.stroke();
      if (k2 % 5 === 0) { ctx.fillStyle = STEEL; ctx.fillText(String(k2), kx2, yVer + 14); }
    }
    // coincidence highlight
    if (S.answered) {
      var p2 = P.vernierParts(dRaw);
      var cxA = xi(dRaw + p2.div * 0.09);
      ctx.strokeStyle = CORAL; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cxA, yBeam - 28); ctx.lineTo(cxA, yVer + 2); ctx.stroke();
    }
    // vernier zero line
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(xi(dRaw), yBeam - 26); ctx.lineTo(xi(dRaw), yVer + 4); ctx.stroke();
    ctx.fillStyle = MUT; ctx.font = '600 9px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('main scale', bx + 8, by + 14);
    ctx.textAlign = 'right';
    ctx.fillText('\u00d72.5 zoom', bx + bw - 8, by + bh - 6);
    ctx.restore();
  }

  /* ---------------- micrometer screw gauge ---------------- */
  function drawMicro(ctx, W, H) {
    var X0 = 96, rangeMm = 10, THW = 116, C = 62;
    var K = Math.max(12, (W - X0 - C - THW - 34) / rangeMm);
    S.lay = { kind: 'micro', X0: X0, K: K, C: C };
    var axisY = 226;
    var dTrue = S.closed ? 0 : S.trueValue;
    var dRaw = S.closed ? S.zeroError : S.raw;
    var face = X0 + dTrue * K;
    var xTh = X0 + C + dRaw * K;
    var xZero = X0 + C;
    var xThMax = X0 + C + 10 * K;
    var xSL = xZero - 10, xSR = xThMax + THW + 12;

    header(ctx, W, 'Micrometer screw gauge · least count 0.01 mm', S.closed ? 'FACES CLOSED — read the zero error' :
      (S.answered ? 'answered — breakdown below' : 'read the scales'));

    /* frame (drawn first, behind) */
    ctx.strokeStyle = STEEL; ctx.lineWidth = 20; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X0 - 14, axisY + 30);
    ctx.bezierCurveTo(X0 - 78, axisY + 128, X0 + 60, axisY + 150, X0 + 190, axisY + 144);
    ctx.lineTo(xSL + 46, axisY + 144);
    ctx.bezierCurveTo(xSL + 74, axisY + 144, xSL + 82, axisY + 116, xSL + 82, axisY + 64);
    ctx.lineTo(xSL + 82, axisY + 26);
    ctx.stroke();
    ctx.lineCap = 'butt';

    /* anvil */
    ctx.fillStyle = STEEL;
    roundRect(ctx, X0 - 30, axisY - 30, 30, 60, 3); ctx.fill();

    /* wire (object) */
    if (dTrue > 0.05) {
      ctx.fillStyle = 'rgba(157, 217, 199, .9)'; ctx.strokeStyle = '#1E9E7B'; ctx.lineWidth = 1.5;
      roundRect(ctx, X0 + 1, axisY - 13, Math.max(2, face - X0 - 2), 26, 4); ctx.fill(); ctx.stroke();
      if (face - X0 > 58) { ctx.fillStyle = INK; ctx.font = '600 10px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('wire', (X0 + face) / 2, axisY - 22); }
    }

    /* spindle rod (visible part) */
    ctx.fillStyle = '#C6CEDC'; ctx.strokeStyle = MUT; ctx.lineWidth = 1;
    ctx.fillRect(face, axisY - 9, Math.max(0, xSL - face + 40), 18);
    ctx.strokeRect(face, axisY - 9, Math.max(0, xSL - face + 40), 18);

    /* sleeve */
    ctx.fillStyle = PALE; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    roundRect(ctx, xSL, axisY - 25, xSR - xSL, 50, 4); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;                      // reference line
    ctx.beginPath(); ctx.moveTo(xSL + 2, axisY); ctx.lineTo(xSR - 4, axisY); ctx.stroke();
    /* sleeve graduations */
    var labEvery = K >= 28 ? 1 : 2;
    ctx.font = '10px ui-monospace, Consolas, monospace';
    for (var mm = 0; mm <= 10; mm++) {
      var sx = xZero + mm * K;
      if (sx > xSR - 6) break;
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(sx, axisY - 2); ctx.lineTo(sx, axisY - 13); ctx.stroke();
      if (mm % labEvery === 0) { ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.fillText(String(mm), sx, axisY - 18); }
      if (mm < 10) {
        var hx = sx + 0.5 * K;
        ctx.beginPath(); ctx.moveTo(hx, axisY + 2); ctx.lineTo(hx, axisY + 11); ctx.stroke();
      }
    }
    ctx.fillStyle = MUT; ctx.font = '600 9.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('mm above · half-mm below', xSL + 4, axisY + 26);

    /* thimble */
    ctx.fillStyle = '#DCE4F0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    roundRect(ctx, xTh, axisY - 32, THW, 64, 7); ctx.fill(); ctx.stroke();
    /* knurl (scrolls with rotation) */
    ctx.strokeStyle = 'rgba(91, 107, 132, .30)'; ctx.lineWidth = 1;
    var off = (dRaw * 60) % 9;
    for (var kx = xTh + 12 + off; kx < xTh + THW - 8; kx += 9) {
      ctx.beginPath(); ctx.moveTo(kx, axisY - 27); ctx.lineTo(kx + 5, axisY + 27); ctx.stroke();
    }
    /* reference line across the thimble */
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(xTh + 4, axisY); ctx.lineTo(xTh + THW - 8, axisY); ctx.stroke();
    /* thimble divisions scrolling past the index (the edge) */
    var mp = P.microParts(dRaw);
    ctx.font = '9px ui-monospace, Consolas, monospace';
    for (var j = mp.thimble - 4; j <= mp.thimble + 9; j++) {
      var wj = ((j % 50) + 50) % 50;
      var jx = xTh + (j - mp.thimble) * 12;
      if (jx < xTh + 6 || jx > xTh + THW - 6) continue;
      var long = wj % 5 === 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(jx, axisY - (long ? 13 : 8)); ctx.lineTo(jx, axisY + (long ? 13 : 8)); ctx.stroke();
      if (long) { ctx.fillStyle = MUT; ctx.textAlign = 'center'; ctx.fillText(String(wj), jx, axisY + 26); }
    }
    /* edge pointer */
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(xTh, axisY - 18); ctx.lineTo(xTh, axisY + 18); ctx.stroke();
    if (S.answered) {
      ctx.fillStyle = CORAL;
      ctx.beginPath(); ctx.arc(xTh, axisY, 6, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 11px ui-monospace, Consolas, monospace'; ctx.textAlign = 'left';
      ctx.fillText('thimble ' + mp.thimble, xTh + 10, axisY - 24);
    }
    /* drag hint */
    if (!S.answered && !S.closed && !S.dragging) {
      ctx.fillStyle = CORAL; ctx.font = '700 10.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      var hx2 = xTh + THW / 2;
      ctx.fillText('drag the thimble', hx2, axisY - 42);
      tri(ctx, hx2 - 56, axisY - 45, -1); tri(ctx, hx2 + 56, axisY - 45, 1);
    }

    /* magnifier inset */
    if (W >= 640) drawMicroInset(ctx, W, xTh, dRaw, axisY);

    footer(ctx, W, H, S.closed ? 'FACES CLOSED — the sleeve shows the zero error: ' + zeStr(S.zeroError, 'mm') :
      S.answered ? 'raw ' + dRaw.toFixed(2) + ' mm · zero error ' + zeStr(S.zeroError, 'mm') + ' · true ' + S.trueValue.toFixed(2) + ' mm'
        : 'reading = sleeve + (thimble division × 0.01 mm)');
  }

  function drawMicroInset(ctx, W, xTh, dRaw, axisY) {
    var bw = 226, bh = 122, bx = W - bw - 18, by = 16;
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.6; roundRect(ctx, bx, by, bw, bh, 10); ctx.stroke();
    var kI = (bw - 40) / 2;                        // 2 mm window
    var midMm = dRaw;
    function xi(mm) { return bx + bw / 2 + (mm - midMm) * kI; }
    var yLine = by + 62;
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(bx + 6, yLine); ctx.lineTo(bx + bw - 6, yLine); ctx.stroke();
    ctx.font = '9.5px ui-monospace, Consolas, monospace'; ctx.textAlign = 'center';
    for (var mm2 = -40; mm2 <= 40; mm2++) {
      var c2 = (Math.round(dRaw * 10) + mm2) / 10;
      var xx2 = xi(c2);
      if (xx2 < bx + 10 || xx2 > bx + bw - 10) continue;
      var isInt = Math.abs(c2 - Math.round(c2)) < 1e-6;
      if (isInt) {
        ctx.beginPath(); ctx.moveTo(xx2, yLine); ctx.lineTo(xx2, yLine - 14); ctx.stroke();
        ctx.fillStyle = INK; ctx.fillText(String(Math.round(c2)), xx2, yLine - 20);
      } else {
        ctx.beginPath(); ctx.moveTo(xx2, yLine); ctx.lineTo(xx2, yLine + 11); ctx.stroke();
      }
    }
    /* thimble edge */
    ctx.strokeStyle = CORAL; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(bx + bw / 2, yLine - 26); ctx.lineTo(bx + bw / 2, yLine + 26); ctx.stroke();
    /* thimble divisions right of the edge */
    var mp = P.microParts(dRaw);
    for (var j = mp.thimble; j <= mp.thimble + 6; j++) {
      var wj = ((j % 50) + 50) % 50;
      var jx = bx + bw / 2 + (j - mp.thimble) * 14;
      if (jx > bx + bw - 8) break;
      var long = wj % 5 === 0;
      ctx.strokeStyle = INK; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(jx, yLine - (long ? 10 : 6)); ctx.lineTo(jx, yLine + (long ? 10 : 6)); ctx.stroke();
      if (long) { ctx.fillStyle = MUT; ctx.fillText(String(wj), jx, yLine + 22); }
    }
    ctx.fillStyle = MUT; ctx.font = '600 9px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.fillText('sleeve (mm)', bx + 8, by + 14);
    ctx.textAlign = 'right'; ctx.fillText('\u00d72 zoom', bx + bw - 8, by + bh - 6);
    ctx.restore();
  }

  /* ---------------- measuring cylinder ---------------- */
  function drawCylinder(ctx, W, H) {
    var cx = Math.max(W * 0.42, 150), wallW = 106;
    var y0 = H - 44, topY = 56;
    var pxPerMl = (y0 - topY - 14) / 100;
    S.lay = { kind: 'cylinder', y0: y0, pxPerMl: pxPerMl, cx: cx };
    function y(ml) { return y0 - ml * pxPerMl; }
    var lvl = S.trueValue;

    header(ctx, W, 'Measuring cylinder · 2 mL per graduation', 'read the bottom of the meniscus');

    /* glass body */
    ctx.fillStyle = 'rgba(141, 181, 244, .10)'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - wallW / 2, topY);
    ctx.lineTo(cx - wallW / 2, y0 + 4);
    ctx.quadraticCurveTo(cx - wallW / 2, y0 + 16, cx - wallW / 2 + 14, y0 + 16);
    ctx.lineTo(cx + wallW / 2 - 14, y0 + 16);
    ctx.quadraticCurveTo(cx + wallW / 2, y0 + 16, cx + wallW / 2, y0 + 4);
    ctx.lineTo(cx + wallW / 2, topY);
    ctx.stroke();

    /* liquid with concave meniscus (edges high, centre low) */
    var yl = y(lvl);
    ctx.fillStyle = 'rgba(141, 181, 244, .42)';
    ctx.beginPath();
    ctx.moveTo(cx - wallW / 2 + 3, y0 + 12);
    ctx.lineTo(cx - wallW / 2 + 3, yl - 5);
    ctx.quadraticCurveTo(cx, yl + 10, cx + wallW / 2 - 3, yl - 5);
    ctx.lineTo(cx + wallW / 2 - 3, y0 + 12);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BLUE; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - wallW / 2 + 3, yl - 5);
    ctx.quadraticCurveTo(cx, yl + 10, cx + wallW / 2 - 3, yl - 5);
    ctx.stroke();

    /* graduations */
    ctx.font = '10px ui-monospace, Consolas, monospace';
    for (var v = 0; v <= 100; v += 2) {
      var yy = y(v);
      var long = v % 10 === 0;
      ctx.strokeStyle = INK; ctx.lineWidth = long ? 1.4 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + wallW / 2 - (long ? 20 : 11), yy);
      ctx.lineTo(cx + wallW / 2 - 3, yy);
      ctx.stroke();
      if (long) { ctx.fillStyle = MUT; ctx.textAlign = 'right'; ctx.fillText(String(v), cx - wallW / 2 - 8, yy + 3); }
    }
    ctx.fillStyle = MUT; ctx.font = '600 10px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('mL', cx - wallW / 2 - 30, topY - 8);

    /* reading line at meniscus bottom */
    ctx.strokeStyle = CORAL; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(cx - wallW / 2 - 34, yl); ctx.lineTo(cx - 6, yl); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = CORAL; ctx.font = '700 10px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('bottom of meniscus', cx - wallW / 2 - 34, yl - 7);

    if (S.answered) {
      ctx.fillStyle = CORAL;
      ctx.beginPath(); ctx.arc(cx + wallW / 2 - 14, y(lvl), 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = '700 12px ui-monospace, Consolas, monospace'; ctx.textAlign = 'left';
      ctx.fillText(lvl.toFixed(0) + ' mL', cx + wallW / 2 + 24, y(lvl) + 4);
    }
    if (!S.answered && !S.dragging) {
      ctx.fillStyle = CORAL; ctx.font = '700 10.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('drag the liquid level', cx + wallW / 2 + 90, (topY + y0) / 2 - 8);
      tri(ctx, cx + wallW / 2 + 90, (topY + y0) / 2 + 26, Math.PI / 2);
      tri(ctx, cx + wallW / 2 + 90, (topY + y0) / 2 - 44, -Math.PI / 2);
    }

    footer(ctx, W, H, 'reading = graduation at the bottom of the meniscus · quote to the nearest 2 mL');
  }

  /* ---------------- shared canvas helpers ---------------- */
  function header(ctx, W, title, status) {
    ctx.fillStyle = INK; ctx.font = '700 13px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(title, 26, 36);
    ctx.fillStyle = MUT; ctx.font = '600 11px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(status, W - 250, 36);
  }
  function footer(ctx, W, H, text) {
    ctx.fillStyle = S.closed ? CORAL : MUT;
    ctx.font = '600 11.5px Segoe UI, system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, H - 18);
  }
  function tri(ctx, x, y, dir) {
    ctx.fillStyle = CORAL;
    ctx.beginPath();
    ctx.moveTo(x + 6 * dir, y);
    ctx.lineTo(x - 3 * dir, y - 5);
    ctx.lineTo(x - 3 * dir, y + 5);
    ctx.closePath(); ctx.fill();
  }
  function roundRect(ctx, x, y, w, h, r) {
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
