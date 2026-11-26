/* Nerdlyy — magnetic flux and flux linkage (pure physics, Chapter 10).
   Flux = field × area × cosine of the angle between B and the loop's
   normal: Phi = B A cos(theta). Multiply by N turns for the flux linkage
   N Phi — the quantity whose rate of change will become an EMF in
   Faraday's law. */
(function (N) {
  'use strict';

  /** Magnetic flux through a loop: Phi = B A cos(theta),
      theta = angle between B and the loop's area vector (normal). */
  function flux(B, A, thetaDeg) {
    return B * A * Math.cos(thetaDeg * Math.PI / 180);
  }

  /** Flux linkage of an N-turn coil: N Phi. */
  function linkage(B, A, thetaDeg, N) {
    return N * flux(B, A, thetaDeg);
  }

  /** Projected (effective) area seen by the field: A cos(theta). */
  function projectedArea(A, thetaDeg) {
    return A * Math.cos(thetaDeg * Math.PI / 180);
  }

  /** Rectangle area helper. */
  function rectArea(w, h) {
    return Math.max(0, w) * Math.max(0, h);
  }

  /** How many of `total` evenly spaced field lines thread a loop whose
      perpendicular extent is frac = |cos(theta)| of the lined region. */
  function linesThrough(total, thetaDeg) {
    var f = Math.abs(Math.cos(thetaDeg * Math.PI / 180));
    return Math.round(total * f);
  }

  N.physics = N.physics || {};
  N.physics.magflux = {
    flux: flux,
    linkage: linkage,
    projectedArea: projectedArea,
    rectArea: rectArea,
    linesThrough: linesThrough
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
