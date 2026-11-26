/* Nerdlyy — momentum & impulse engine (pure, Node-testable).
   1D cart pushed by a force pulse of duration T:
     - 'constant'  : F(t) = F for 0 <= t < T        -> J = F T
     - 'half-sine' : F(t) = F sin(pi t / T)          -> J = 2 F T / pi
   Impulse-momentum theorem: J = delta-p = m v - m v0.
   step() integrates the pulse EXACTLY per step (not Euler), so the final
   velocity matches the closed form to float precision. */
(function (N) {
  'use strict';

  function momentum(m, v) { return m * v; }

  function kineticEnergy(m, v) { return 0.5 * m * v * v; }

  function impulseRect(F, T) { return F * T; }

  function impulseHalfSine(Fpeak, T) { return (2 * Fpeak * T) / Math.PI; }

  /** Total impulse of the chosen pulse shape (area under F-t). */
  function impulseOf(shape, F, T) {
    return shape === 'half-sine' ? impulseHalfSine(F, T) : impulseRect(F, T);
  }

  /** Instantaneous force of the pulse at time t (0 outside the pulse). */
  function forceAt(shape, F, T, t) {
    if (t < 0 || t >= T) return 0;
    return shape === 'half-sine' ? F * Math.sin((Math.PI * t) / T) : F;
  }

  /** Velocity after an impulse J: v = v0 + J/m (m guarded against 0). */
  function velocityAfter(m, v0, J) { return v0 + J / Math.max(1e-9, m); }

  /** Average force needed to deliver momentum change dp over time dt. */
  function avgForce(dp, dt) { return Math.abs(dt) < 1e-12 ? 0 : dp / dt; }

  /**
   * Advance {t, x, v} by dt. p = {m, F, T, shape}.
   * Returns {F: force now, J: impulse added this step, done: pulse over}.
   */
  function step(state, p, dt) {
    var t0 = state.t, t1 = t0 + dt;
    var crossing = t0 < p.T && t1 >= p.T;
    var end = crossing ? p.T : t1; // snap time to the exact pulse end (no drift)
    var a = t0, b = Math.min(t1, p.T);
    var J = 0;
    if (b > a) {
      if (p.shape === 'half-sine') {
        var w = Math.PI / Math.max(1e-9, p.T);
        J = p.F * (Math.cos(w * a) - Math.cos(w * b)) / w;
      } else {
        J = p.F * (b - a);
      }
    }
    state.v += J / Math.max(1e-9, p.m);
    state.x += state.v * (end - t0);
    state.t = end;
    return { F: forceAt(p.shape, p.F, p.T, state.t), J: J, done: state.t >= p.T - 1e-12 };
  }

  N.physics = N.physics || {};
  N.physics.momentumImpulse = {
    momentum: momentum,
    kineticEnergy: kineticEnergy,
    impulseRect: impulseRect,
    impulseHalfSine: impulseHalfSine,
    impulseOf: impulseOf,
    forceAt: forceAt,
    velocityAfter: velocityAfter,
    avgForce: avgForce,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
