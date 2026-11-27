/* Nerdlyy — Newton's laws physics module (pure, Node-testable).
   Model: block on a flat horizontal track, applied force F (signed),
   mass m, single friction coefficient mu (static = kinetic, disclosed
   simplification), gravity g. Track walls at x = 0 and x = 50 m.
   Semi-implicit Euler with an explicit static-friction clamp so a
   block at rest under a small applied force stays truly at rest. */
(function (N) {
  'use strict';

  var TRACK_MIN = 0, TRACK_MAX = 50;

  function normal(m, g) { return m * g; }
  function frictionMax(mu, m, g) { return mu * m * g; }

  /**
   * Instantaneous acceleration for current speed v.
   * Returns { a, mode: 'static' | 'moving' } — pure function.
   */
  function acceleration(v, p) {
    var m = p.m, F = p.F, mu = p.mu, g = p.g;
    var fsMax = mu * m * g;
    if (Math.abs(v) < 1e-6) {
      if (Math.abs(F) <= fsMax) return { a: 0, mode: 'static' };
      return { a: (F - fsMax * Math.sign(F)) / m, mode: 'moving' };
    }
    var dir = Math.sign(v);
    var a = (F - fsMax * dir) / m;
    return { a: a, mode: 'moving' };
  }

  /**
   * Advance state {x, v} by dt (use small dt, <= 1/240 s).
   * Handles the "slides to a stop" clamp: if velocity changes sign this
   * step and the applied force cannot overcome static friction, the
   * block comes to rest exactly (no jitter).
   */
  function step(state, p, dt) {
    var res = acceleration(state.v, p);
    var vNew = state.v + res.a * dt;
    if (state.v !== 0 && state.v * vNew < 0) {
      // crossing zero: check whether static friction can hold it
      var fsMax = p.mu * p.m * p.g;
      if (Math.abs(p.F) <= fsMax) {
        state.v = 0;
        state.x = state.x; // stay
        return { a: 0, mode: 'static' };
      }
      // otherwise it genuinely reverses; step through the crossing
      vNew = state.v + res.a * dt;
    }
    state.v = vNew;
    state.x += state.v * dt;
    if (state.x < TRACK_MIN) { state.x = TRACK_MIN; if (state.v < 0) state.v = 0; }
    if (state.x > TRACK_MAX) { state.x = TRACK_MAX; if (state.v > 0) state.v = 0; }
    return res;
  }

  N.physics = N.physics || {};
  N.physics.newton = {
    normal: normal,
    frictionMax: frictionMax,
    acceleration: acceleration,
    step: step,
    TRACK_MIN: TRACK_MIN,
    TRACK_MAX: TRACK_MAX
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
