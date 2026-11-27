/* Nerdlyy — vertical motion & energy physics (pure).
   1-D vertical flight from height h with initial upward speed v0,
   uniform g, no air resistance. Analytic solutions; PE reference at y=0. */
(function (N) {
  'use strict';

  function flightTime(p) { return (p.v0 + Math.sqrt(p.v0 * p.v0 + 2 * p.g * p.h)) / p.g; }
  function positionAt(p, t) {
    var T = flightTime(p);
    var tt = Math.min(t, T);
    return Math.max(0, p.h + p.v0 * tt - 0.5 * p.g * tt * tt);
  }
  function velocityAt(p, t) {
    var T = flightTime(p);
    var tt = Math.min(t, T);
    return p.v0 - p.g * tt;
  }
  function landingSpeed(p) { return Math.sqrt(p.v0 * p.v0 + 2 * p.g * p.h); }
  function kinetic(m, v) { return 0.5 * m * v * v; }
  function potential(m, g, y) { return m * g * y; }
  function total(m, g, y, v) { return kinetic(m, v) + potential(m, g, y); }

  N.physics = N.physics || {};
  N.physics.energy = {
    flightTime: flightTime,
    positionAt: positionAt,
    velocityAt: velocityAt,
    landingSpeed: landingSpeed,
    kinetic: kinetic,
    potential: potential,
    total: total
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
