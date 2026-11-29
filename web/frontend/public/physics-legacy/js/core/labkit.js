/* Nerdlyy — shared lab toolkit: slider binding, run buttons, animation loop
   with fixed substeps, prediction flow, completion button. Used by all
   supporting labs so each lab file stays focused on its own physics/rendering. */
(function (N) {
  'use strict';
  var U = N.utils;

  /** Bind a range slider with live label. Calls onParam(v) on input and once at init. */
  function bindSlider(id, onParam, labelFn) {
    var sl = document.getElementById(id);
    if (!sl) return null;
    var lab = document.getElementById(id + '-val');
    function h() {
      var v = parseFloat(sl.value);
      if (lab && labelFn) lab.innerHTML = labelFn(v);
      onParam(v);
    }
    sl.addEventListener('input', h);
    h();
    return { el: sl, refresh: h };
  }

  /** Standard Run / Pause / Reset button wiring. cfg: {onRun, onPause, onReset} */
  function runButtons(cfg) {
    var run = document.getElementById('run');
    var pause = document.getElementById('pause');
    var reset = document.getElementById('reset');
    if (run) run.addEventListener('click', cfg.onRun);
    if (pause) pause.addEventListener('click', cfg.onPause);
    if (reset) reset.addEventListener('click', cfg.onReset);
    return {
      set: function (state) { // 'idle' | 'running' | 'paused' | 'done'
        if (run) run.disabled = (state === 'running');
        if (pause) {
          pause.disabled = !(state === 'running' || state === 'paused');
          pause.innerHTML = (state === 'paused' ? 'Resume ' : 'Pause ') + U.icon(state === 'paused' ? 'play' : 'pause');
        }
        if (reset) reset.disabled = (state === 'idle');
      }
    };
  }

  /** rAF loop with fixed-substep physics. step(dt) returns false to stop.
      draw() renders after stepping. subDt default 1/120 s. */
  function makeLoop(cfg) {
    var running = false, raf = 0, last = 0, acc = 0;
    var sub = cfg.subDt || 1 / 120;
    function frame(now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += dt;
      var alive = true;
      while (acc >= sub) { alive = cfg.step(sub); acc -= sub; if (!alive) break; }
      cfg.draw();
      if (!alive) { running = false; if (cfg.onDone) cfg.onDone(); return; }
      raf = requestAnimationFrame(frame);
    }
    return {
      start: function () { if (running) return; running = true; last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      isRunning: function () { return running; },
      drawOnce: function () { cfg.draw(); }
    };
  }

  /** Completion toggle button wired to local progress. */
  function completeButton(labId) {
    var btn = document.getElementById('complete-btn');
    if (!btn) return;
    function refresh() {
      var done = N.progress.isLabComplete(labId);
      btn.className = 'btn ' + (done ? 'btn-ok' : 'btn-ghost');
      btn.innerHTML = done ? U.icon('check') + ' Completed — tap to undo' : 'Mark this experiment as completed';
    }
    btn.addEventListener('click', function () {
      if (N.progress.isLabComplete(labId)) N.progress.unmarkLab(labId);
      else N.progress.markLabComplete(labId);
      refresh();
    });
    refresh();
  }

  /** Numeric prediction flow: input + button + comparison + progress record.
      cfg: {inputId, btnId, resultId, labId, compute(pred) -> {actual, unit, digits, note}} */
  function prediction(cfg) {
    var input = document.getElementById(cfg.inputId);
    var btn = document.getElementById(cfg.btnId);
    var out = document.getElementById(cfg.resultId);
    if (!input || !btn) return;
    function run() {
      var v = parseFloat(input.value);
      if (!isFinite(v)) { input.classList.add('err'); U.toast('Enter a number first.', 'warn'); return; }
      input.classList.remove('err');
      var r = cfg.compute(v);
      var pct = Math.abs(r.actual - v) / Math.max(Math.abs(r.actual), 1e-12) * 100;
      N.progress.recordPrediction(cfg.labId, { predicted: v, actual: r.actual });
      if (out) {
        out.innerHTML =
          '<span class="badge ' + (pct < 10 ? 'badge-ok' : 'badge-plan') + '">' +
          (pct < 10 ? 'Within ' : 'Off by ') + U.fmt(pct, 1) + '%</span> ' +
          'Your prediction: <strong>' + U.fmt(v, r.digits == null ? 1 : r.digits) + ' ' + r.unit + '</strong> · ' +
          'calculated: <strong>' + U.fmt(r.actual, r.digits == null ? 2 : r.digits) + ' ' + r.unit + '</strong>' +
          (r.note ? '<br><span class="muted small">' + r.note + '</span>' : '');
      }
      U.toast(pct < 10 ? 'Good prediction — within 10%.' : 'Prediction recorded — compare it with the physics!', pct < 10 ? 'ok' : 'info');
    }
    btn.addEventListener('click', run);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
  }

  N.labkit = {
    bindSlider: bindSlider,
    runButtons: runButtons,
    makeLoop: makeLoop,
    completeButton: completeButton,
    prediction: prediction
  };
})(window.NERDLYY = window.NERDLYY || {});
