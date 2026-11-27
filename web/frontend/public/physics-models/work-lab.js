/* Nerdlyy — work by a constant force at an angle (pure).
   W = F d cos θ for a rope dragging a box; components, signed work,
   instantaneous power of the pull. No DOM, no canvas. */
(function (N) {
  'use strict';

  var D2R = Math.PI / 180;

  /** Work done by a constant force F acting through displacement d,
      with theta the angle between force and displacement, in degrees. */
  function work(F, d, thetaDeg) {
    return F * d * Math.cos(thetaDeg * D2R);
  }

  /** Rectangular components of a force pointing theta degrees above
      the direction of motion. fx is the working component. */
  function components(F, thetaDeg) {
    var r = thetaDeg * D2R;
    return { fx: F * Math.cos(r), fy: F * Math.sin(r) };
  }

  /** cos(theta) — the fraction of the force that works. */
  function cosTheta(thetaDeg) { return Math.cos(thetaDeg * D2R); }

  /** Instantaneous power delivered by the pull while dragging at speed v. */
  function power(F, v, thetaDeg) {
    return F * v * Math.cos(thetaDeg * D2R);
  }

  /** Distance travelled after time t at constant dragging speed v,
      clamped to the target distance d. */
  function positionAt(v, d, t) {
    return Math.min(d, Math.max(0, v * t));
  }

  /** Work accumulated after the box has been dragged distance x. */
  function workSoFar(F, x, thetaDeg) {
    return work(F, x, thetaDeg);
  }

  N.physics = N.physics || {};
  N.physics['work-lab'] = {
    work: work,
    components: components,
    cosTheta: cosTheta,
    power: power,
    positionAt: positionAt,
    workSoFar: workSoFar
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
