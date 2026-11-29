/* Nerdlyy — friction engine (pure, Node-testable).
   Block of mass m on a straight incline of angle theta (degrees, 0 = flat),
   optional push force along the slope (positive = up the slope), gravity g.
   Slope coordinate s: 0 at the bottom of the ramp, positive up the slope.

   Static case (v = 0 and |driving| <= mu_s N): friction adjusts to balance
   exactly, a = 0. Sliding case: kinetic friction mu_k N opposes the motion
   (or the impending motion when v = 0 but the static limit is exceeded).
   The step() clamps a slide-to-rest so the block stays truly at rest. */
(function (N) {
  'use strict';

  var DEG = 180 / Math.PI;

  /** Angle of repose in degrees: tan(theta_c) = mu_s. */
  function reposeDeg(mus) { return Math.atan(mus) * DEG; }

  /**
   * Instantaneous analysis for current speed v (pure).
   * Returns { a, friction, N, fsMax, driving, mode: 'static'|'sliding' }.
   * driving = push - m g sin(theta) is the non-friction force along the slope
   * (positive up-slope). friction is signed along the slope.
   */
  function analyze(v, p) {
    var th = (p.thetaDeg || 0) / DEG;
    var N = p.m * p.g * Math.cos(th);
    var driving = p.push - p.m * p.g * Math.sin(th);
    var fsMax = p.mus * N;

    if (Math.abs(v) < 1e-6 && Math.abs(driving) <= fsMax) {
      return { a: 0, friction: -driving, N: N, fsMax: fsMax, driving: driving, mode: 'static' };
    }
    var dir = Math.abs(v) < 1e-6 ? (driving >= 0 ? 1 : -1) : (v >= 0 ? 1 : -1);
    var fk = p.muk * N;
    return {
      a: (driving - dir * fk) / p.m,
      friction: -dir * fk,
      N: N, fsMax: fsMax, driving: driving,
      mode: 'sliding', dir: dir
    };
  }

  /**
   * Advance {s, v} by dt along a ramp of length rampLen.
   * Returns the analysis for this step; state is mutated.
   */
  function step(state, p, dt) {
    var r = analyze(state.v, p);
    var vNew = state.v + r.a * dt;

    if (state.v !== 0 && state.v * vNew < 0) {
      // crossing zero speed: static friction may hold it at rest
      if (Math.abs(r.driving) <= r.fsMax) {
        state.v = 0;
        var hold = analyze(0, p);
        return hold;
      }
    }

    state.v = vNew;
    state.s += state.v * dt;
    if (state.s < 0) { state.s = 0; if (state.v < 0) state.v = 0; }
    if (state.s > p.rampLen) { state.s = p.rampLen; if (state.v > 0) state.v = 0; }
    return r;
  }

  N.physics = N.physics || {};
  N.physics.friction = {
    reposeDeg: reposeDeg,
    analyze: analyze,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
