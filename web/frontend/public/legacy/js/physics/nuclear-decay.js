/* Nerdlyy — Radioactive decay physics (pure, no DOM). Shared engine for
   the Radioactive Decay Simulator (mode 'decay') and the Half-Life Lab
   (mode 'halflife').

   Each nucleus carries a fixed decay probability per unit time (the decay
   constant lambda). In one interval dt a surviving nucleus decays with
   probability p = 1 - e^(-lambda dt). The ensemble then obeys
   N = N0 e^(-lambda t), A = lambda N, t_half = ln2 / lambda. */
(function (N) {
  'use strict';

  var LN2 = Math.LN2;

  /* ---------- analytic relations ---------- */

  /** Probability that a surviving nucleus decays within dt. */
  function decayProbability(lambda, dt) {
    if (!(lambda > 0) || !(dt > 0)) return 0;
    return 1 - Math.exp(-lambda * dt);
  }

  /** N(t) = N0 e^(-lambda t). */
  function remaining(N0, lambda, t) {
    return N0 * Math.exp(-lambda * t);
  }

  /** Surviving fraction e^(-lambda t). */
  function fraction(lambda, t) {
    return Math.exp(-lambda * t);
  }

  /** Activity A = lambda N (decays per second, becquerel). */
  function activity(lambda, N) {
    return lambda * N;
  }

  /** Half-life from the decay constant: t_half = ln2 / lambda. */
  function halfLife(lambda) {
    if (!(lambda > 0)) return Infinity;
    return LN2 / lambda;
  }

  /** Decay constant from a half-life. */
  function lambdaFromHalfLife(t12) {
    if (!(t12 > 0)) return 0;
    return LN2 / t12;
  }

  /** Fraction remaining after n half-lives: (1/2)^n. */
  function fractionAfterHalfLives(n) {
    return Math.pow(0.5, n);
  }

  /** How many half-lives leave a surviving fraction f: n = ln(1/f)/ln2. */
  function halfLivesIn(f) {
    if (!(f > 0) || f > 1) return NaN;
    return Math.log(1 / f) / LN2;
  }

  /** Radiometric age: t = (t_half / ln2) ln(N0/N) = (t_half/ln2) ln(1/f). */
  function ageFromFraction(t12, f) {
    if (!(t12 > 0) || !(f > 0) || f > 1) return NaN;
    return t12 / LN2 * Math.log(1 / f);
  }

  /* ---------- stochastic simulation ---------- */

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * createSim(cfg): cfg = { N0, lambda, dt (s, default 1), seed }.
   * State: alive[i] flags, history [{t, N}], flash[] emission events.
   */
  function createSim(cfg) {
    var n = Math.max(1, Math.round(cfg.N0));
    var sim = {
      N0: n,
      lambda: cfg.lambda,
      dt: cfg.dt || 1,
      t: 0,
      N: n,
      decayedTotal: 0,
      lastDecays: 0,
      alive: new Array(n),
      /* Keep an ordered index of only the surviving nuclei. Without this list,
         every interval scans all N0 slots even after almost all have decayed.
         That makes long, large-population runs needlessly O(N0 × steps).
         The survivors list preserves nucleus order and the seeded RNG sequence. */
      survivors: new Array(n),
      history: [{ t: 0, N: n }],
      flash: [],
      rng: mulberry32(cfg.seed == null ? 42 : cfg.seed)
    };
    for (var i = 0; i < n; i++) { sim.alive[i] = true; sim.survivors[i] = i; }
    return sim;
  }

  /** Advance one interval: only surviving nuclei need another decay roll. */
  function stepInterval(sim) {
    var p = decayProbability(sim.lambda, sim.dt);
    var d = 0, i, nucleus;
    var survivors = sim.survivors || [];
    var nextSurvivors = [];
    for (i = 0; i < survivors.length; i++) {
      nucleus = survivors[i];
      if (sim.rng() < p) {
        sim.alive[nucleus] = false;
        d++;
        sim.flash.push({ i: nucleus, angle: sim.rng() * 2 * Math.PI, born: sim.t });
      } else {
        nextSurvivors.push(nucleus);
      }
    }
    sim.survivors = nextSurvivors;
    sim.N -= d;
    sim.decayedTotal += d;
    sim.lastDecays = d;
    sim.t += sim.dt;
    sim.history.push({ t: sim.t, N: sim.N });
    /* keep only recent emission events for rendering */
    var keep = [];
    for (i = 0; i < sim.flash.length; i++) {
      if (sim.t - sim.flash[i].born <= 2.5 * sim.dt) keep.push(sim.flash[i]);
    }
    sim.flash = keep;
    return d;
  }

  /** Smooth theory curve points N0 e^(-lambda t) from 0 to tMax. */
  function theoryCurve(N0, lambda, tMax, n) {
    n = n || 120;
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var t = tMax * i / n;
      pts.push({ t: t, N: remaining(N0, lambda, t) });
    }
    return pts;
  }

  /**
   * Times at which the simulation first crosses N0/2, N0/4, N0/8 ...
   * Returns [{ n, t }] for n = 1..maxN (t = null if never crossed).
   */
  function halfLifeCrossings(sim, maxN) {
    maxN = maxN || 6;
    var out = [];
    for (var n = 1; n <= maxN; n++) {
      var level = sim.N0 * fractionAfterHalfLives(n);
      var hit = null;
      for (var i = 0; i < sim.history.length; i++) {
        if (sim.history[i].N <= level) { hit = sim.history[i].t; break; }
      }
      out.push({ n: n, t: hit });
    }
    return out;
  }

  N.physics = N.physics || {};
  N.physics.nuclearDecay = {
    LN2: LN2,
    decayProbability: decayProbability,
    remaining: remaining,
    fraction: fraction,
    activity: activity,
    halfLife: halfLife,
    lambdaFromHalfLife: lambdaFromHalfLife,
    fractionAfterHalfLives: fractionAfterHalfLives,
    halfLivesIn: halfLivesIn,
    ageFromFraction: ageFromFraction,
    createSim: createSim,
    stepInterval: stepInterval,
    theoryCurve: theoryCurve,
    halfLifeCrossings: halfLifeCrossings
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
