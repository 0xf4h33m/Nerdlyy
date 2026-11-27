/* Nerdlyy — motion graph engine (pure, Node-testable).
   A journey is a list of phases; each phase is {dur (s), v0, v1 (m/s)}:
   velocity ramps LINEARLY from v0 to v1 over dur seconds (constant
   acceleration within the phase, continuity of velocity between phases).
   Derived quantities: a = (v1-v0)/dur (v-t slope), disp = (v0+v1)/2*dur
   (v-t trapezium area), x(t) piecewise quadratic. */
(function (N) {
  'use strict';

  function phaseAccel(p) {
    return p.dur > 1e-9 ? (p.v1 - p.v0) / p.dur : 0;
  }

  function phaseDisp(p) { return 0.5 * (p.v0 + p.v1) * p.dur; }

  /** Journey totals: duration, net displacement, average velocity. */
  function totals(phases) {
    var T = 0, D = 0;
    (phases || []).forEach(function (p) { T += p.dur; D += phaseDisp(p); });
    return { T: T, disp: D, avgV: T > 1e-9 ? D / T : 0 };
  }

  /** Locate the phase containing time t. Returns {i, t0, p} or null. */
  function locate(phases, t) {
    var t0 = 0;
    for (var i = 0; i < phases.length; i++) {
      if (t < t0 + phases[i].dur || i === phases.length - 1) return { i: i, t0: t0, p: phases[i] };
      t0 += phases[i].dur;
    }
    return null;
  }

  function vAt(phases, t) {
    var L = locate(phases, Math.max(0, t));
    if (!L) return 0;
    var tau = Math.max(0, Math.min(L.p.dur, t - L.t0));
    return L.p.v0 + phaseAccel(L.p) * tau;
  }

  function aAt(phases, t) {
    var L = locate(phases, Math.max(0, t));
    return L ? phaseAccel(L.p) : 0;
  }

  function xAt(phases, t) {
    var L = locate(phases, Math.max(0, t));
    if (!L) return 0;
    var x = 0;
    for (var i = 0; i < L.i; i++) x += phaseDisp(phases[i]);
    var tau = Math.max(0, Math.min(L.p.dur, t - L.t0));
    var a = phaseAccel(L.p);
    return x + L.p.v0 * tau + 0.5 * a * tau * tau;
  }

  /** Sample the whole journey for plotting. dt in seconds. */
  function samples(phases, dt) {
    var tt = totals(phases).T, out = [];
    for (var t = 0; t <= tt + 1e-9; t += dt) {
      out.push({ t: t, v: vAt(phases, t), x: xAt(phases, t), a: aAt(phases, t) });
    }
    return out;
  }

  N.physics = N.physics || {};
  N.physics.motionGraphs = {
    phaseAccel: phaseAccel,
    phaseDisp: phaseDisp,
    totals: totals,
    vAt: vAt,
    aAt: aAt,
    xAt: xAt,
    samples: samples
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
