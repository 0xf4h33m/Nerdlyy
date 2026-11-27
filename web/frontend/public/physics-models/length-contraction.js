/* Nerdlyy — Length contraction physics (pure, Node-testable).
   An object of proper length L0 slides past a measuring gate at speed v.
   In the gate (ground) frame its length is the contracted L = L0/gamma.

   Measurement protocol: two light-beam gates a distance d apart.
   Gate A (upstream) fires when the object's REAR edge leaves it; gate B
   (downstream) fires when the FRONT edge arrives at it. With the nose at
   gate A's position at t = 0:
     tA = L / v   (rear travels from -L to 0)
     tB = d / v   (nose travels from 0 to d)
   The gates fire SIMULTANEOUSLY exactly when d = L: the two flashes then
   mark where both ends of the object are at one gate-frame instant, which
   is the operational definition of the contracted length. */
(function (N) {
  'use strict';
  var C = 2.998e8;   /* m/s */

  function clampBeta(b) {
    if (!isFinite(b)) return 0;
    return Math.min(0.9999, Math.max(0, b));
  }

  function gamma(beta) {
    var b = clampBeta(beta);
    return 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
  }

  /** Contracted length in the gate frame: L = L0/gamma. */
  function contracted(L0, beta) {
    return L0 / gamma(beta);
  }

  /** Gate separation d that makes both gates fire simultaneously. */
  function simultaneousSeparation(L0, beta) {
    return contracted(L0, beta);
  }

  /** Trigger times (gate frame), nose at gate A at t = 0.
      Returns { tA, tB, dt } with dt = tB - tA; dt = 0 iff d = L. */
  function triggerTimes(L0, d, beta) {
    var b = clampBeta(beta);
    var v = b * C;
    var L = contracted(L0, b);
    if (v <= 0) return { tA: Infinity, tB: Infinity, dt: 0, L: L };
    return { tA: L / v, tB: d / v, dt: (d - L) / v, L: L };
  }

  /** Time for the whole contracted object to pass one fixed point. */
  function passageTime(L0, beta) {
    var b = clampBeta(beta);
    var v = b * C;
    if (v <= 0) return Infinity;
    return contracted(L0, b) / v;
  }

  /** Transverse dimensions are untouched: returns the input height. */
  function transverseHeight(h) { return h; }

  N.physics = N.physics || {};
  N.physics.lengthContraction = {
    C: C,
    gamma: gamma,
    clampBeta: clampBeta,
    contracted: contracted,
    simultaneousSeparation: simultaneousSeparation,
    triggerTimes: triggerTimes,
    passageTime: passageTime,
    transverseHeight: transverseHeight
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
