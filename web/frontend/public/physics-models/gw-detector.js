/* Nerdlyy — Michelson interferometer as a gravitational-wave detector MODEL
   (pure physics). A scaled teaching model, NOT a real detector: LIGO and
   Virgo are the real observatories.
   A passing strain h stretches one arm by +h L/2 and squeezes the other by
   -h L/2, so each mirror moves by dL = h L / 2 and the round-trip path
   difference changes by 4 dL = 2 h L. The photodetector sees
       I = I0 / 2 * (1 + cos(2 pi * 4 dL / lambda)).
   The fringe shift (in fringes) is 4 dL / lambda. */
(function (N) {
  'use strict';

  /** Mirror displacement per arm for strain h on arm length L: dL = h*L/2 (m). */
  function armDisplacement(h, L) {
    if (!(L > 0)) return 0;
    return h * L / 2;
  }

  /** Strain from a measured per-arm displacement: h = 2*dL/L (dimensionless). */
  function strainFromDisplacement(dL, L) {
    if (!(L > 0)) return 0;
    return 2 * dL / L;
  }

  /** Round-trip optical path difference between the arms: 4*dL (m). */
  function opticalPathDifference(dL) {
    return 4 * dL;
  }

  /** Fringe shift in units of one interference fringe: 4*dL/lambda. */
  function fringeShift(dL, lambda) {
    if (!(lambda > 0)) return 0;
    return 4 * dL / lambda;
  }

  /** Photodetector intensity: I0/2 * (1 + cos(2 pi * 4 dL / lambda)).
      dL = 0 -> I0 (bright); dL = lambda/8 -> 0 (dark). */
  function detectorIntensity(dL, lambda, I0) {
    if (!(lambda > 0)) return 0;
    var d = 2 * Math.PI * 4 * dL / lambda;
    return 0.5 * I0 * (1 + Math.cos(d));
  }

  /** Signal-to-noise ratio |h| / h_noise (>= 1 counts as detectable). */
  function snr(h, noiseFloor) {
    if (!(noiseFloor > 0)) return Infinity;
    return Math.abs(h) / noiseFloor;
  }

  /** True when the injected strain rises above the noise floor. */
  function isDetectable(h, noiseFloor) {
    return Math.abs(h) >= noiseFloor;
  }

  /** Mirror displacement expressed in proton radii (proton radius 0.841e-15 m). */
  function protonRadii(dL) {
    var RP = 0.841e-15;
    return dL / RP;
  }

  N.physics = N.physics || {};
  N.physics.gwDetector = {
    armDisplacement: armDisplacement,
    strainFromDisplacement: strainFromDisplacement,
    opticalPathDifference: opticalPathDifference,
    fringeShift: fringeShift,
    detectorIntensity: detectorIntensity,
    snr: snr,
    isDetectable: isDetectable,
    protonRadii: protonRadii
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
