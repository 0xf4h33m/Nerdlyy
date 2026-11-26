/* Nerdlyy — Reference Frames physics (pure, Node-testable).
   Galilean velocity addition vs Einstein velocity addition for 1D motion.
   Sign convention: the TRAIN frame moves at +v relative to the GROUND frame.
   u' = velocity measured in the train frame; u = velocity measured in the
   ground frame. Galileo: u = u' + v (fails near c). Einstein:
   u = (u' + v) / (1 + u'v/c^2) which never reaches c for inputs below c. */
(function (N) {
  'use strict';
  var C = 2.998e8;   /* m/s, speed of light in vacuum */

  function clampBeta(b) {
    if (!isFinite(b)) return 0;
    return Math.min(0.999999, Math.max(-0.999999, b));
  }

  /** Lorentz factor gamma = 1/sqrt(1 - beta^2), beta = v/c. Guarded at |beta|->1. */
  function gamma(beta) {
    var b = clampBeta(beta);
    return 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
  }

  /** Galilean transform: velocity u' (train frame) -> u (ground frame). */
  function galileanToGround(uPrime, v) { return uPrime + v; }

  /** Galilean transform: velocity u (ground frame) -> u' (train frame). */
  function galileanToTrain(u, v) { return u - v; }

  /** Einstein velocity addition: u' (train frame) -> u (ground frame).
      u = (u' + v) / (1 + u'v/c^2). Reduces to u'+v when both << c. */
  function einsteinToGround(uPrime, v) {
    return (uPrime + v) / (1 + (uPrime * v) / (C * C));
  }

  /** Einstein inverse: u (ground frame) -> u' (train frame).
      u' = (u - v) / (1 - uv/c^2). */
  function einsteinToTrain(u, v) {
    return (u - v) / (1 - (u * v) / (C * C));
  }

  /** Relative error of the Galilean rule: |uGal - uEins| / |uEins|. */
  function galileanError(uPrime, v) {
    var uE = einsteinToGround(uPrime, v);
    if (uE === 0) return 0;
    return Math.abs((uPrime + v) - uE) / Math.abs(uE);
  }

  N.physics = N.physics || {};
  N.physics.referenceFrames = {
    C: C,
    gamma: gamma,
    clampBeta: clampBeta,
    galileanToGround: galileanToGround,
    galileanToTrain: galileanToTrain,
    einsteinToGround: einsteinToGround,
    einsteinToTrain: einsteinToTrain,
    galileanError: galileanError
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
