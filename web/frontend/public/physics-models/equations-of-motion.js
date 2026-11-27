/* Nerdlyy — equations of motion for constant acceleration (pure, Node-testable).
   SUVAT: S = v0*t + (1/2)*a*t^2, v = v0 + a*t, v^2 = v0^2 + 2*a*S.
   The step() below is EXACT for constant a (per-step kinematic increment,
   not Euler), so the rider stops at the wall to full float precision. */
(function (N) {
  'use strict';

  function finalV(v0, a, t) { return v0 + a * t; }

  function displacement(v0, a, t) { return v0 * t + 0.5 * a * t * t; }

  /** v^2 = v0^2 + 2 a S (third equation, squared form). */
  function vSquared(v0, a, S) { return v0 * v0 + 2 * a * S; }

  /** Distance travelled before coming to rest; Infinity when it never stops. */
  function stopDistance(v0, a) {
    if (a === 0 || v0 * a >= 0) return Infinity;
    return -(v0 * v0) / (2 * a);
  }

  /** Time at which the body is momentarily at rest; Infinity when never. */
  function stopTime(v0, a) {
    if (a === 0 || v0 * a >= 0) return Infinity;
    return -v0 / a;
  }

  /**
   * Advance state {t, x, v, maxS, stopped} by dt with constant acceleration.
   * p = { a: m/s^2, wall: number|null }. x is measured from the start (0 m).
   * If a wall is set and the rider reaches it this step, the exact crossing
   * time is solved (quadratic) and the rider freezes AT the wall with its
   * speed at that instant. Returns false once stopped (end of run).
   */
  function step(state, p, dt) {
    if (state.stopped) return false;
    var v0 = state.v, a = p.a, x0 = state.x, t0 = state.t;
    var v1 = v0 + a * dt;
    var x1 = x0 + v0 * dt + 0.5 * a * dt * dt;

    if (p.wall != null && x1 >= p.wall && x0 <= p.wall) {
      // exact time tau in [0, dt] at which x0 + v0*tau + a*tau^2/2 = wall
      var A = 0.5 * a, B = v0, C = x0 - p.wall;
      var tau;
      if (Math.abs(A) < 1e-12) tau = (C === 0 ? 0 : -C / B);
      else {
        var disc = B * B - 4 * A * C;
        disc = Math.max(0, disc);
        var r1 = (-B - Math.sqrt(disc)) / (2 * A), r2 = (-B + Math.sqrt(disc)) / (2 * A);
        var cands = [r1, r2].filter(function (r) { return r >= -1e-9 && r <= dt + 1e-9; });
        tau = cands.length ? Math.min.apply(null, cands) : 0;
        tau = Math.max(0, Math.min(dt, tau));
      }
      state.t = t0 + tau;
      state.x = p.wall;
      state.v = v0 + a * tau;
      state.maxS = Math.max(state.maxS, state.x);
      state.stopped = true;
      state.stopReason = 'wall';
      return false;
    }

    state.t = t0 + dt;
    state.v = v1;
    state.x = x1;
    state.maxS = Math.max(state.maxS, x1);

    // run off the visible track (no wall): end the run rather than drift forever
    if (x1 > 150 || x1 < -60) {
      state.stopped = true;
      state.stopReason = 'offtrack';
      return false;
    }
    return true;
  }

  N.physics = N.physics || {};
  N.physics.eom = {
    finalV: finalV,
    displacement: displacement,
    vSquared: vSquared,
    stopDistance: stopDistance,
    stopTime: stopTime,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
