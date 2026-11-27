/* Nerdlyy — free fall engine (pure, Node-testable).
   Vertical motion near a planet's surface. State {t, y, v, landed, maxY}:
   y in metres above the ground (up positive), v in m/s (up positive).
   params = { g: m/s^2 (positive number), m: kg, drag: bool, k: N.s/m }.

   Vacuum case: closed forms fallTime/impactSpeed/apex and an EXACT
   per-step kinematic integrator, so t and v at landing are exact.
   Drag case: LINEAR drag F = -k*v (a disclosed simplification of the real
   quadratic law), integrated with the exact exponential solution
   v(t+dt) = vT + (v - vT) e^(-dt/tau), tau = m/k, vT = -g*tau (terminal). */
(function (N) {
  'use strict';

  /** Time to fall h metres from rest in vacuum. */
  function fallTime(h, g) { return Math.sqrt(2 * h / g); }

  /** Impact speed after falling h metres from rest in vacuum. */
  function impactSpeed(h, g) { return Math.sqrt(2 * g * h); }

  /** Apex of an upward throw: {h, t} (vacuum). */
  function apex(v0, g) { return { h: (v0 * v0) / (2 * g), t: v0 / g }; }

  /** Terminal speed magnitude for linear drag. Infinity when k = 0. */
  function terminalSpeed(m, g, k) { return k > 1e-12 ? (m * g) / k : Infinity; }

  /**
   * Advance the state by dt. Returns false once the ball has landed
   * (y = 0 exactly; landing time/speed interpolated within the step).
   */
  function step(state, p, dt) {
    if (state.landed) return false;
    var g = p.g, v0 = state.v, y0 = state.y;
    var v1, y1;

    if (p.drag && p.k > 1e-12) {
      var tau = p.m / p.k, vT = -g * tau;
      var e = Math.exp(-dt / tau);
      v1 = vT + (v0 - vT) * e;
      y1 = y0 + vT * dt + (v0 - vT) * tau * (1 - e);
    } else {
      v1 = v0 - g * dt;
      y1 = y0 + v0 * dt - 0.5 * g * dt * dt;
    }

    if (y1 <= 0 && y0 >= 0) {
      var frac;
      if (p.drag && p.k > 1e-12) {
        // linear interpolation of the crossing (drag has no closed form)
        frac = y0 > 1e-12 ? (y0 / Math.max(1e-12, y0 - y1)) : 0;
        frac = Math.max(0, Math.min(1, frac));
        state.t += dt * frac;
        state.v = v0 + (v1 - v0) * frac;
      } else {
        // vacuum: solve y0 + v0*tau - g*tau^2/2 = 0 exactly
        var disc = v0 * v0 + 2 * g * y0;
        var tau = (v0 + Math.sqrt(Math.max(0, disc))) / g;
        tau = Math.max(0, Math.min(dt, tau));
        state.t += tau;
        state.v = v0 - g * tau;
      }
      state.y = 0;
      state.maxY = Math.max(state.maxY, 0);
      state.landed = true;
      return false;
    }

    state.t += dt;
    state.v = v1;
    state.y = y1;
    state.maxY = Math.max(state.maxY, y1);
    return true;
  }

  N.physics = N.physics || {};
  N.physics.freeFall = {
    fallTime: fallTime,
    impactSpeed: impactSpeed,
    apex: apex,
    terminalSpeed: terminalSpeed,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
