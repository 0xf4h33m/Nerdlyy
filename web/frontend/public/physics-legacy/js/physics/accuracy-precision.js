/* Nerdlyy — accuracy & precision physics (pure).
   Target-shooting model: systematic bias (cm) + Gaussian random scatter (sigma),
   repeated-readings statistics: mean and spread Δx ≈ (xmax − xmin)/2.
   No DOM, no canvas. */
(function (N) {
  'use strict';

  /* ---------- deterministic RNG + Gaussian (Box–Muller) ---------- */
  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    var r = rng || Math.random;
    var u = 0, v = 0;
    while (u === 0) u = r();
    while (v === 0) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ---------- shot generation ----------
     Each shot lands at (biasX, biasY) + Gaussian scatter of sigma in each axis. */
  function genShots(n, biasX, biasY, sigma, rng) {
    var sg = Math.max(0, sigma || 0);
    var out = [];
    for (var i = 0; i < n; i++) {
      out.push({ x: biasX + gauss(rng) * sg, y: biasY + gauss(rng) * sg });
    }
    return out;
  }

  /* ---------- statistics of a 1-D reading list ---------- */
  function mean(xs) {
    if (!xs || !xs.length) return NaN;
    var s = 0;
    for (var i = 0; i < xs.length; i++) s += xs[i];
    return s / xs.length;
  }
  function minOf(xs) {
    var m = Infinity;
    for (var i = 0; i < xs.length; i++) if (xs[i] < m) m = xs[i];
    return m;
  }
  function maxOf(xs) {
    var m = -Infinity;
    for (var i = 0; i < xs.length; i++) if (xs[i] > m) m = xs[i];
    return m;
  }
  /** Random uncertainty (spread) of repeated readings: Δx ≈ (xmax − xmin)/2. */
  function spread(xs) {
    if (!xs || xs.length < 2) return 0;
    return (maxOf(xs) - minOf(xs)) / 2;
  }
  function stats(xs) {
    return { n: (xs || []).length, mean: mean(xs), min: minOf(xs || []), max: maxOf(xs || []), spread: spread(xs) };
  }

  /* ---------- classification ----------
     accurate: the mean lands within tolAcc of the true value (target centre).
     precise:  the spread of the readings is within tolPrec. */
  function classify(meanX, spreadX, tolAcc, tolPrec, trueVal) {
    var tv = trueVal == null ? 0 : trueVal;
    var accurate = Math.abs(meanX - tv) <= (tolAcc == null ? 0.5 : tolAcc);
    var precise = spreadX <= (tolPrec == null ? 0.3 : tolPrec);
    var label;
    if (accurate && precise) label = 'Accurate and precise';
    else if (!accurate && precise) label = 'Precise, not accurate — systematic error';
    else if (accurate && !precise) label = 'Accurate on average, not precise — random error';
    else label = 'Neither accurate nor precise';
    return { accurate: accurate, precise: precise, label: label };
  }

  /* ---------- target scoring ---------- */
  function distanceFromCentre(shot) { return Math.hypot(shot.x, shot.y); }
  function ringScore(d, ringStep) {
    var rs = ringStep || 0.75;
    if (d <= rs) return 10;
    if (d <= 2 * rs) return 8;
    if (d <= 3 * rs) return 6;
    if (d <= 4 * rs) return 4;
    return 2;
  }

  /* ---------- textbook example data (matches the lesson) ---------- */
  var EXAMPLE_READINGS = [12.1, 12.3, 12.2, 12.4];  // mean 12.25 cm, spread 0.15 cm

  N.physics = N.physics || {};
  N.physics.accuracy = {
    makeRng: makeRng, gauss: gauss,
    genShots: genShots,
    mean: mean, spread: spread, stats: stats, classify: classify,
    distanceFromCentre: distanceFromCentre, ringScore: ringScore,
    EXAMPLE_READINGS: EXAMPLE_READINGS
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
