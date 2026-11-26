/* Nerdlyy — Simultaneity physics (pure, Node-testable).
   Einstein's train: lightning strikes hit both ends of a moving train
   SIMULTANEOUSLY in the GROUND frame, at the instant the train's midpoint
   passes the mid-track ground observer. Sign convention: train moves +x.

   Ground frame (strikes simultaneous, train contracted to L = L0/gamma):
     - front flash meets the mid-train rider at tF = (L/2)/(c + v)
     - rear  flash meets the mid-train rider at tR = (L/2)/(c - v)
     - ground observer (equidistant) receives both at  tG = (L/2)/c
     - ground-frame arrival gap: dT = tR - tF = L*v/(c^2 - v^2)
   Train frame (rider equidistant from both ends, distance L0/2 each way):
     - rider's own clock (proper time between arrivals) shows v*L0/c^2
     - the strikes themselves are offset by v*L0/c^2 (front earlier) */
(function (N) {
  'use strict';
  var C = 2.998e8;   /* m/s */

  function clampBeta(b) {
    if (!isFinite(b)) return 0;
    return Math.min(0.99, Math.max(0, b));
  }

  function gamma(beta) {
    var b = clampBeta(beta);
    return 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
  }

  /** Contracted train length seen from the ground: L = L0/gamma. */
  function contractedLength(L0, beta) {
    return L0 / gamma(beta);
  }

  /** Ground frame: time the front flash needs to meet the mid-train rider. */
  function frontArrival(beta, L) {
    return (L / 2) / (C * (1 + clampBeta(beta)));
  }

  /** Ground frame: time the rear flash needs to meet the mid-train rider. */
  function rearArrival(beta, L) {
    var b = clampBeta(beta);
    if (b >= 0.99) return Infinity;   /* guarded: light can barely catch up */
    return (L / 2) / (C * (1 - b));
  }

  /** Ground observer (mid-track, equidistant from both strikes): arrival time. */
  function groundObserverArrival(L) {
    return (L / 2) / C;
  }

  /** Ground-frame gap between the rider's two arrivals: L*v/(c^2 - v^2). */
  function groundArrivalGap(beta, L) {
    var b = clampBeta(beta);
    return (L * b) / (C * (1 - b * b));
  }

  /** Train frame: gap between arrivals on the rider's own clock = v*L0/c^2.
      (The two arrival events happen at one place in the train frame, so this
      is the proper time; it is also the offset between the strikes there,
      the front strike happening EARLIER by this amount.) */
  function trainArrivalGap(beta, L0) {
    return clampBeta(beta) * L0 / C;
  }

  N.physics = N.physics || {};
  N.physics.simultaneity = {
    C: C,
    gamma: gamma,
    clampBeta: clampBeta,
    contractedLength: contractedLength,
    frontArrival: frontArrival,
    rearArrival: rearArrival,
    groundObserverArrival: groundObserverArrival,
    groundArrivalGap: groundArrivalGap,
    trainArrivalGap: trainArrivalGap
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
