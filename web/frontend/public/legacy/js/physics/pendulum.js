/* Nerdlyy — pendulum physics (pure).
   Exact nonlinear pendulum integrated with RK4; small-angle and
   series-corrected periods; max speed at the bottom of the swing. */
(function (N) {
  'use strict';
  var DEG = Math.PI / 180;

  /** Small-angle period T0 = 2π√(L/g). */
  function periodSmall(L, g) { return 2 * Math.PI * Math.sqrt(L / g); }

  /** Series-corrected period for initial amplitude θ0 (degrees):
      T ≈ T0 (1 + θ0²/16 + 11 θ0⁴/3072), θ0 in radians. */
  function periodSeries(L, g, theta0deg) {
    var t0 = periodSmall(L, g);
    var a = theta0deg * DEG;
    return t0 * (1 + a * a / 16 + 11 * a * a * a * a / 3072);
  }

  function frequency(L, g) { return 1 / periodSmall(L, g); }

  /** One RK4 step of θ'' = -(g/L) sin θ. state = {th, w} (rad, rad/s). */
  function stepRK4(state, p, dt) {
    function acc(th) { return -(p.g / p.L) * Math.sin(th); }
    var th = state.th, w = state.w;
    var k1th = w,            k1w = acc(th);
    var k2th = w + 0.5 * dt * k1w, k2w = acc(th + 0.5 * dt * k1th);
    var k3th = w + 0.5 * dt * k2w, k3w = acc(th + 0.5 * dt * k2th);
    var k4th = w + dt * k3w,       k4w = acc(th + dt * k3th);
    state.th = th + dt / 6 * (k1th + 2 * k2th + 2 * k3th + k4th);
    state.w  = w  + dt / 6 * (k1w + 2 * k2w + 2 * k3w + k4w);
    return state;
  }

  /** Specific energy (per unit mass): ½L²ω² + gL(1 − cos θ). */
  function energy(state, p) {
    return 0.5 * p.L * p.L * state.w * state.w + p.g * p.L * (1 - Math.cos(state.th));
  }

  /** Max speed at the lowest point from amplitude θ0 (degrees). */
  function vMax(L, g, theta0deg) {
    return Math.sqrt(2 * g * L * (1 - Math.cos(theta0deg * DEG)));
  }

  N.physics = N.physics || {};
  N.physics.pendulum = {
    periodSmall: periodSmall,
    periodSeries: periodSeries,
    frequency: frequency,
    stepRK4: stepRK4,
    energy: energy,
    vMax: vMax
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
