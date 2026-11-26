/* Nerdlyy — Entropy Lab. Part 1: a two-chamber lattice gas — 200 particles
   (100 red + 100 blue), all red starting left and all blue right; open the
   partition and watch them mix (and never spontaneously unmix); the
   microstate counter W and S = k ln W track the slide toward the
   overwhelmingly likely mixed state. A clearly-labelled “reverse time”
   toggle replays the recorded random walk backward — a time-reversal
   demonstration showing that every microscopic step is reversible while
   the second law is statistical. Part 2: the reversible-step calculator
   ΔS = Q/T, with the melting-ice classic as the prediction challenge.
   Physics (pure) in js/physics/entropy.js. */
(function (N) {
  'use strict';
  var U = N.utils, E = N.physics.entropy, K = N.labkit;
  var LAB = 'entropy';
  var KB = E.K_B;

  var INK = '#172747', CORAL = '#FF6B50', BLUE = '#5B8DEF', MINT = '#1E9E7B',
    YELLOW = '#A87B00', MUTED = '#4A5A75';

  var COLS = 24, ROWS = 12, NPART = 100;   // nRed = nBlue = 100 → N = 200 total
  var HIST_CAP = 4500;                     // recorded rounds kept for the reversal demo

  var S = {
    lat: null, open: false, rounds: 0, unmixEvents: 0,
    speed: 8, mode: 'idle',
    reversing: false, history: [],
    // calculator
    Qc: 33400, Tc: 273, iceM: 0.1
  };
  var G = {}, loop, sStart = null, lnWstart = null;

  document.addEventListener('DOMContentLoaded', function () {
    ['sim-canvas', 'open-btn', 'reverse-btn', 'SPEED', 'run', 'pause', 'reset', 'sim-badge',
      'm-rr', 'm-rb', 'm-w', 'm-s', 'm-ds', 'm-odds', 'm-rounds', 'm-status',
      'QM', 'TM', 'ICEM', 'm-ds-q', 'm-ds-melt',
      'predict-input', 'predict-btn', 'predict-result', 'quiz-box', 'complete-btn'
    ].forEach(function (id) { G[id] = document.getElementById(id); });

    rebuild();
    K.bindSlider('SPEED', function (v) { S.speed = v; }, function (v) { return U.fmt(v, 0) + ' rounds/frame'; });
    K.bindSlider('QM', function (v) { S.Qc = v; updateCalc(); }, function (v) { return U.fmt(v, 0) + ' J'; });
    K.bindSlider('TM', function (v) { S.Tc = v; updateCalc(); }, function (v) { return U.fmt(v, 0) + ' K'; });
    K.bindSlider('ICEM', function (v) { S.iceM = v; updateCalc(); }, function (v) { return U.fmt(v * 1000, 0) + ' g of ice'; });

    if (G['open-btn']) G['open-btn'].addEventListener('click', function () {
      if (!S.lat) return;
      if (S.open) {
        U.toast('The partition is already open — watch the mixing proceed (and never reverse).', 'info');
        return;
      }
      S.open = true;
      S.lat.open = true;
      U.toast('Partition open: each particle now random-walks through both chambers.', 'ok');
    });

    /* Time-reversal demonstration: replays the recorded random walk backward.
       Clearly labelled — this steers the system; it never happens spontaneously. */
    if (G['reverse-btn']) G['reverse-btn'].addEventListener('click', function () {
      if (!S.lat) return;
      if (S.reversing) {
        S.reversing = false;
        G['reverse-btn'].classList.remove('btn-danger');
        G['reverse-btn'].innerHTML = 'Reverse time — demonstration';
        U.toast('Forward time resumed: ordinary random walking continues.', 'info');
        draw();
        return;
      }
      if (!S.open || !S.history.length) {
        U.toast('Nothing to reverse yet — open the partition and let the gas mix first.', 'warn');
        return;
      }
      S.reversing = true;
      S.mode = 'running';
      loop.start(); btns.set('running');
      G['reverse-btn'].classList.add('btn-danger');
      G['reverse-btn'].innerHTML = 'Resume forward time';
      U.toast('TIME REVERSED (demonstration): replaying every recorded move backward — watch the gases unmix.', 'warn');
      draw();
    });

    loop = K.makeLoop({
      subDt: 1 / 60,
      step: function (dt) {
        if (!S.lat) return true;
        if (S.reversing) {
          // pop recorded states: the walk runs backward through its own history
          var n = Math.min(S.speed, S.history.length);
          for (var i = 0; i < n; i++) {
            restoreSnapshot(S.history.pop());
            S.rounds = Math.max(0, S.rounds - 1);
          }
          if (!S.history.length) {
            S.reversing = false;
            S.mode = 'paused';
            loop.stop(); btns.set('paused');
            if (G['reverse-btn']) {
              G['reverse-btn'].classList.remove('btn-danger');
              G['reverse-btn'].innerHTML = 'Reverse time — demonstration';
            }
            U.toast('Replay finished — back at the separated start. We had to steer every move; nature never does.', 'info');
          }
          return true;
        }
        if (S.open) {
          for (var j = 0; j < S.speed; j++) {
            S.history.push(snapshot());
            if (S.history.length > HIST_CAP) S.history.shift();
            E.stepLattice(S.lat);
            S.rounds++;
          }
          // check for a spontaneous return to the fully separated macrostate
          var c = E.countLeft(S.lat);
          if ((c.kRed === NPART && c.kBlue === 0) && S.rounds > 10) S.unmixEvents++;
        }
        return true;
      },
      draw: draw
    });
    var btns = K.runButtons({
      onRun: function () { S.mode = 'running'; loop.start(); btns.set('running'); },
      onPause: function () {
        if (S.mode === 'running') { S.mode = 'paused'; loop.stop(); }
        else if (S.mode === 'paused') { S.mode = 'running'; loop.start(); }
        btns.set(S.mode); draw();
      },
      onReset: function () { rebuild(); btns.set('idle'); }
    });
    btns.set('idle');

    K.completeButton(LAB);
    K.prediction({
      inputId: 'predict-input', btnId: 'predict-btn', resultId: 'predict-result', labId: LAB,
      compute: function () {
        return {
          actual: E.meltEntropy(0.1, 3.34e5, 273), unit: 'J/K', digits: 0,
          note: 'ΔS = Q_rev/T = m L_f / T = 0.1 × 3.34 × 10⁵ / 273 = 122 J/K. Melting is irreversible in daily life, but the heat is exchanged at one fixed temperature, so the reversible formula applies exactly.'
        };
      }
    });
    if (G['quiz-box']) N.quiz.render(G['quiz-box'], {
      labId: LAB,
      title: 'Entropy — check your understanding',
      questions: [
        {
          q: 'Melting 0.1 kg of ice at 273 K (L_f = 3.34 × 10⁵ J/kg) changes the entropy of the ice by',
          options: ['−122 J/K', '+122 J/K', '+33,400 J/K', '0 J/K'],
          answer: 1,
          explain: 'ΔS = Q_rev/T = mL_f/T = 0.1 × 3.34 × 10⁵ / 273 = +122 J/K. The lake-ice gains entropy; the warmer surroundings that supplied the heat lose a smaller amount.'
        },
        {
          q: 'The second law of thermodynamics says that for the universe as a whole',
          options: ['energy always increases', 'entropy never decreases (constant only for reversible processes)', 'entropy always stays constant', 'heat flows from cold to hot'],
          answer: 1,
          explain: 'ΔS_universe ≥ 0, with equality only in the idealized reversible limit. Energy is already conserved by the first law — the second law is about which way processes run.'
        },
        {
          q: 'Why does the lattice gas never unmix?',
          options: ['a force pushes particles apart', 'the mixed macrostate has overwhelmingly more microstates, so random walks almost never find the separated one', 'particles remember where they started', 'red and blue repel each other'],
          answer: 1,
          explain: 'Nothing forbids unmixing — it is just astronomically improbable: W_mixed/W_separated is of order 10³⁰ here. Watch the odds readout; \u201cnever\u201d really means \u201cnot in the lifetime of the universe\u201d.'
        }
      ],
      onPass: function () { N.progress.markLabComplete(LAB); }
    });

    window.addEventListener('pagehide', function () { loop.stop(); });
    updateCalc();
    draw();
  });

  function rebuild() {
    if (loop) loop.stop();
    S.lat = E.createLattice({ cols: COLS, rows: ROWS, nRed: NPART, nBlue: NPART, seed: 7 + Math.floor(Math.random() * 1000) });
    S.open = false; S.rounds = 0; S.unmixEvents = 0; S.mode = 'idle';
    S.reversing = false; S.history = [];
    if (G['reverse-btn']) {
      G['reverse-btn'].classList.remove('btn-danger');
      G['reverse-btn'].innerHTML = 'Reverse time — demonstration';
    }
    lnWstart = lnW(S.lat);
    draw();
  }

  /** Flat snapshot of every particle position (for the time-reversal replay). */
  function snapshot() {
    var a = new Uint8Array(S.lat.particles.length * 2);
    S.lat.particles.forEach(function (p, i) { a[2 * i] = p.col; a[2 * i + 1] = p.row; });
    return a;
  }

  /** Restore a snapshot: positions back, occupancy grid rebuilt. */
  function restoreSnapshot(a) {
    var cells = S.lat.cells;
    cells.fill(0);
    S.lat.particles.forEach(function (p, i) {
      p.col = a[2 * i]; p.row = a[2 * i + 1];
      cells[p.row * S.lat.cols + p.col] = p.kind;
    });
  }

  /** ln W for the current macrostate of both species. */
  function lnW(lat) {
    var c = E.countLeft(lat);
    var nL = lat.nL, nR = lat.nR;
    return E.lnChoose(nL, c.kRed) + E.lnChoose(nR, NPART - c.kRed) +
      E.lnChoose(nL, c.kBlue) + E.lnChoose(nR, NPART - c.kBlue);
  }

  function updateCalc() {
    if (G['m-ds-q']) {
      G['m-ds-q'].innerHTML = U.fmt(E.entropyChange(S.Qc, S.Tc), 2) + ' <span class="unit">J/K</span>';
      G['m-ds-melt'].innerHTML = U.fmt(E.meltEntropy(S.iceM, 3.34e5, 273), 1) + ' <span class="unit">J/K</span>';
    }
  }

  function draw() {
    var cv = G['sim-canvas']; if (!cv || !S.lat) return;
    var F = U.fitCanvas(cv), ctx = F.ctx, W = F.w, H = F.h;
    ctx.clearRect(0, 0, F.w, F.h);

    var padX = 26, padY = 34;
    var gridW = F.w - 2 * padX, gridH = F.h - 2 * padY;
    var cw = gridW / COLS, ch = gridH / ROWS;
    var r = Math.max(3, Math.min(cw, ch) * 0.32);

    /* chamber backgrounds */
    ctx.fillStyle = 'rgba(255,107,80,.05)';
    ctx.fillRect(padX, padY, gridW / 2, gridH);
    ctx.fillStyle = 'rgba(141,181,244,.08)';
    ctx.fillRect(padX + gridW / 2, padY, gridW / 2, gridH);
    /* border */
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.strokeRect(padX, padY, gridW, gridH);
    /* partition */
    var px = padX + gridW / 2;
    ctx.strokeStyle = S.open ? 'rgba(23,39,71,.18)' : INK;
    ctx.lineWidth = S.open ? 3 : 6;
    if (S.open) ctx.setLineDash([4, 6]);
    ctx.beginPath(); ctx.moveTo(px, padY); ctx.lineTo(px, padY + gridH); ctx.stroke();
    ctx.setLineDash([]);
    if (!S.open) {
      ctx.fillStyle = INK;
      ctx.font = '700 10px Segoe UI, sans-serif'; ctx.textAlign = 'center';
      ctx.save(); ctx.translate(px - 8, padY + gridH / 2); ctx.rotate(-Math.PI / 2);
      ctx.fillText('PARTITION (closed)', 0, 0); ctx.restore();
    }

    /* particles */
    var cellW = gridW / COLS, cellH = gridH / ROWS;
    S.lat.particles.forEach(function (p) {
      var x = padX + (p.col + 0.5) * cellW;
      var y = padY + (p.row + 0.5) * cellH;
      ctx.fillStyle = p.kind === 1 ? CORAL : BLUE;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });

    /* labels */
    ctx.fillStyle = CORAL; ctx.font = '700 11px Segoe UI, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('RED starts here', padX + 6, padY - 12);
    ctx.fillStyle = BLUE; ctx.textAlign = 'right';
    ctx.fillText('BLUE starts here', padX + gridW - 6, padY - 12);
    ctx.fillStyle = MUTED; ctx.font = '10.5px Segoe UI, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(S.reversing ? 'time running BACKWARD — replaying the recorded walk (demonstration)'
      : S.open ? 'partition open — random walk through both chambers' : 'partition closed — press Open partition, then Run',
      padX + gridW / 2, padY + gridH + 18);

    /* time-reversal banner */
    if (S.reversing) {
      ctx.fillStyle = 'rgba(255,107,80,.92)';
      var bw2 = Math.min(F.w - 2 * padX, 360), bx2 = (F.w - bw2) / 2, by2 = 10;
      ctx.fillRect(bx2, by2, bw2, 24);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('TIME REVERSED — demonstration only', F.w / 2, by2 + 12);
      ctx.textBaseline = 'alphabetic';
    }

    /* readouts */
    var c = E.countLeft(S.lat);
    var lw = lnW(S.lat);
    var W = Math.exp(lw);
    var dsMix = KB * (lw - (lnWstart || lw));
    var odds = Math.exp((lnWstart || lw) - lw);   // P(separated)/P(current)
    if (G['m-rr']) {
      G['m-rr'].innerHTML = c.kRed + ' <span class="unit">of ' + NPART + ' red left</span>';
      G['m-rb'].innerHTML = c.kBlue + ' <span class="unit">of ' + NPART + ' blue left</span>';
      G['m-w'].innerHTML = U.sci(W, 2);
      G['m-s'].innerHTML = U.sci(KB * lw, 2) + ' <span class="unit">J/K</span>';
      G['m-ds'].innerHTML = U.sci(dsMix, 2) + ' <span class="unit">J/K</span>';
      G['m-odds'].innerHTML = odds < 1e-6 ? '1 in ' + U.sci(1 / odds, 1) : '1 in ' + U.fmt(Math.max(1, 1 / odds), 0);
      G['m-rounds'].innerHTML = U.fmt(S.rounds, 0) + ' <span class="unit">walk rounds</span>';
      if (G['m-status']) {
        G['m-status'].innerHTML = S.reversing
          ? 'TIME REVERSED (demonstration): replaying recorded moves backward, entropy sliding down. Each microscopic step is reversible — but only because we steer every one. Nobody steers nature.'
          : S.open
          ? 'Macrostate: ' + c.kRed + '/' + NPART + ' red and ' + c.kBlue + '/' + NPART + ' blue on the left. S = k ln W keeps climbing toward the mixed maximum — the odds of wandering back to the separated start are 1 in ' +
            (odds < 1e-6 ? U.sci(1 / odds, 1) : U.fmt(Math.max(1, 1 / odds), 0)) + ' per round. Unmixing events so far: ' + S.unmixEvents + '.'
          : 'Both species confined. W counts every arrangement consistent with the macrostate; opening the partition multiplies the accessible arrangements — watch W jump and then grow.';
      }
    }
    if (G['sim-badge']) {
      G['sim-badge'].innerHTML = (S.reversing ? 'TIME REVERSED (demo)' : S.open ? 'Partition open' : 'Partition closed') + ' · ' +
        (S.mode === 'running' ? (S.reversing ? 'replaying' : 'walking') : 'paused') + ' · W = ' + U.sci(W, 1) + ' microstates';
    }
  }
})(window.NERDLYY = window.NERDLYY || {});
