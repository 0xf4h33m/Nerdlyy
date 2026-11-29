/* Nerdlyy — Light-clock time-dilation physics (pure, Node-testable).
   A light clock: two mirrors separated by D (measured at rest on the cart),
   a photon bouncing between them. Proper tick (cart frame): dTau = 2D/c.
   Ground frame: the photon traces diagonals; Pythagoras on the half-tick
   gives (c*dt/2)^2 = D^2 + (v*dt/2)^2, hence dt = gamma * dTau. */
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

  /** Proper tick: round-trip time of the photon in the cart (clock) frame. */
  function properTick(D) {
    return 2 * D / C;
  }

  /** Ground-frame tick: dt = gamma * dTau. Moving clocks run slow by gamma. */
  function groundTick(beta, D) {
    return gamma(beta) * properTick(D);
  }

  /** Ground-frame half-tick (one mirror-to-mirror diagonal). */
  function halfTickGround(beta, D) {
    return gamma(beta) * D / C;
  }

  /** Path length of one diagonal as seen from the ground: gamma * D. */
  function diagonalLength(beta, D) {
    return gamma(beta) * D;
  }

  /** Photon position (cart frame): y' oscillates between +D/2 and -D/2. */
  function photonY(t, D) {
    var tau = properTick(D);
    return (D / 2) * Math.cos(2 * Math.PI * t / tau);
  }

  /** Number of proper ticks completed by time t (cart clock reading). */
  function cartTicks(t, D) {
    return t / properTick(D);
  }

  /** Ground clock reading: in the ground frame the cart clock advances t/gamma. */
  function groundSeesCartTicks(t, beta, D) {
    return t / groundTick(beta, D);
  }

  N.physics = N.physics || {};
  N.physics.lightClock = {
    C: C,
    gamma: gamma,
    clampBeta: clampBeta,
    properTick: properTick,
    groundTick: groundTick,
    halfTickGround: halfTickGround,
    diagonalLength: diagonalLength,
    photonY: photonY,
    cartTicks: cartTicks,
    groundSeesCartTicks: groundSeesCartTicks
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
