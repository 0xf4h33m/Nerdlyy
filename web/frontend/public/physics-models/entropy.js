/* Nerdlyy — Entropy & Second Law physics (pure).
   Part 1: reversible entropy changes ΔS = Q_rev/T (J/K), melting
   (ΔS = m·L_f/T) and heating (ΔS = m·c·ln(T2/T1)).
   Part 2: a two-chamber lattice gas — microstate counting W = C(nL,k)·C(nR,N−k)
   with S = k·ln W, plus a random-walk mixing simulation that shows why
   mixed macrostates outnumber unmixed ones and never unmix spontaneously. */
(function (N) {
  'use strict';

  var K_B = 1.380649e-23; // J/K

  /* ---------- reversible-step calculator ---------- */

  /** ΔS = Q_rev/T for isothermal reversible exchange (J/K). */
  function entropyChange(Q, T) {
    if (T <= 0) return NaN;
    return Q / T;
  }

  /** Melting (or freezing) at constant T: ΔS = m L_f / T (J/K). */
  function meltEntropy(m, Lf, T) {
    if (T <= 0) return NaN;
    return m * Lf / T;
  }

  /** Heating a substance from T1 to T2 (K): ΔS = m c ln(T2/T1) (J/K). */
  function heatingEntropy(m, c, T1, T2) {
    if (T1 <= 0 || T2 <= 0) return NaN;
    return m * c * Math.log(T2 / T1);
  }

  /* ---------- microstate counting ---------- */

  /** ln C(n, k) via a sum of logs — exact and overflow-free. */
  function lnChoose(n, k) {
    if (k < 0 || k > n) return -Infinity;
    k = Math.min(k, n - k);
    var s = 0;
    for (var i = 1; i <= k; i++) s += Math.log((n - k + i) / i);
    return s;
  }

  /** C(n, k) as a float (fine up to ~1e300). */
  function choose(n, k) { return Math.exp(lnChoose(n, k)); }

  /**
   * Number of microstates for one species with k of N particles in the left
   * chamber (nL cells) and N−k in the right (nR cells):
   * W(k) = C(nL, k) · C(nR, N−k).
   */
  function microstates(nL, nR, N, k) {
    return Math.exp(lnChoose(nL, k) + lnChoose(nR, N - k));
  }

  /** Entropy of that macrostate: S = k ln W (J/K). */
  function entropyOfState(nL, nR, N, k) {
    return K_B * (lnChoose(nL, k) + lnChoose(nR, N - k));
  }

  /**
   * Mixing entropy for one species of N particles, nCells cells per chamber,
   * starting all-left and equilibrating half-half:
   * ΔS = k [ 2 ln C(nCells, N/2) − ln C(nCells, N) ].
   */
  function mixingDeltaS(nCells, N) {
    var lnWi = lnChoose(nCells, N);            // all N on the left
    var lnWf = 2 * lnChoose(nCells, N / 2);    // half and half
    return K_B * (lnWf - lnWi);
  }

  /** Odds of a spontaneous return to the all-left macrostate: Wi/Wf. */
  function returnProbability(nCells, N) {
    return Math.exp(lnChoose(nCells, N) - 2 * lnChoose(nCells, N / 2));
  }

  /* ---------- lattice-gas mixing simulation ---------- */

  /**
   * createLattice(cfg): cfg = { cols, rows, nRed, nBlue, seed }.
   * Grid of cells (at most one particle per cell); the left chamber is
   * columns [0, cols/2), the right [cols/2, cols). Red starts left,
   * blue starts right. The partition starts closed.
   */
  function createLattice(cfg) {
    var cols = cfg.cols, rows = cfg.rows;
    var half = Math.floor(cols / 2);
    var rngSeed = cfg.seed || 7;
    function rng() {
      rngSeed |= 0; rngSeed = (rngSeed + 0x6D2B79F5) | 0;
      var t = Math.imul(rngSeed ^ (rngSeed >>> 15), 1 | rngSeed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    var cells = new Int8Array(cols * rows);   // 0 empty, 1 red, 2 blue
    var particles = [];                        // {id, col, row, kind}
    function place(kind, colLo, colHi, count) {
      var placed = 0, guard = 0;
      while (placed < count && guard < 10000) {
        guard++;
        var c = colLo + Math.floor(rng() * (colHi - colLo));
        var r = Math.floor(rng() * rows);
        if (cells[r * cols + c] === 0) {
          cells[r * cols + c] = kind;
          particles.push({ id: particles.length, col: c, row: r, kind: kind });
          placed++;
        }
      }
    }
    place(1, 0, half, cfg.nRed);
    place(2, half, cols, cfg.nBlue);
    return {
      cols: cols, rows: rows, half: half,
      nRed: cfg.nRed, nBlue: cfg.nBlue,
      cells: cells, particles: particles,
      open: false, steps: 0, rng: rng,
      nL: half * rows, nR: (cols - half) * rows
    };
  }

  /** One random-walk round: every particle attempts one move. */
  function stepLattice(s) {
    var order = s.particles.slice();
    // shuffle attempt order so no particle always moves first
    for (var i = order.length - 1; i > 0; i--) {
      var j = Math.floor(s.rng() * (i + 1));
      var t = order[i]; order[i] = order[j]; order[j] = t;
    }
    var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    order.forEach(function (p) {
      var d = DIRS[Math.floor(s.rng() * 4)];
      var nc = p.col + d[0], nr = p.row + d[1];
      if (nc < 0 || nc >= s.cols || nr < 0 || nr >= s.rows) return;
      // partition blocks moves between chambers while closed
      if (!s.open && ((p.col < s.half && nc >= s.half) || (p.col >= s.half && nc < s.half))) return;
      if (s.cells[nr * s.cols + nc] !== 0) return;   // occupied
      s.cells[p.row * s.cols + p.col] = 0;
      s.cells[nr * s.cols + nc] = p.kind;
      p.col = nc; p.row = nr;
    });
    s.steps++;
  }

  /** Counts of each species in the LEFT chamber. */
  function countLeft(s) {
    var kr = 0, kb = 0;
    s.particles.forEach(function (p) {
      if (p.col < s.half) { if (p.kind === 1) kr++; else kb++; }
    });
    return { kRed: kr, kBlue: kb };
  }

  N.physics = N.physics || {};
  N.physics.entropy = {
    K_B: K_B,
    entropyChange: entropyChange,
    meltEntropy: meltEntropy,
    heatingEntropy: heatingEntropy,
    lnChoose: lnChoose,
    choose: choose,
    microstates: microstates,
    entropyOfState: entropyOfState,
    mixingDeltaS: mixingDeltaS,
    returnProbability: returnProbability,
    createLattice: createLattice,
    stepLattice: stepLattice,
    countLeft: countLeft
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
