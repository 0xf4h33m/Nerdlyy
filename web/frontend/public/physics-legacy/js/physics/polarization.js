/* Nerdlyy — polarization of light (pure physics).
   Unpolarized light through an ideal polarizer -> exactly 50%.
   Analyzer at angle theta to the polarization plane -> cos^2(theta) (Malus).
   Chains are worked sheet by sheet; the famous three-polarizer case
   (middle sheet at theta between a crossed pair) gives 0.5*cos^2*sin^2. */
(function (N) {
  'use strict';
  var D2R = Math.PI / 180;

  /** Unpolarized intensity after one ideal polarizer: I/2. */
  function polarizerOnUnpolarized(I) {
    if (!(I > 0)) return 0;
    return 0.5 * I;
  }

  /** Already-polarized light through an analyzer at theta deg: I*cos^2(theta). */
  function analyzerTransmission(Ip, thetaDeg) {
    if (!(Ip > 0)) return 0;
    var c = Math.cos(thetaDeg * D2R);
    return Ip * c * c;
  }

  /** Unpolarized light through polarizer + analyzer at theta deg: 0.5*I*cos^2(theta). */
  function twoPolarizerChain(Iun, thetaDeg) {
    return analyzerTransmission(polarizerOnUnpolarized(Iun), thetaDeg);
  }

  /** Unpolarized light through crossed pair with a middle sheet at thetaDeg from the first:
      0.5 * I * cos^2(theta) * sin^2(theta). thetaDeg = 45 -> 12.5% of the original. */
  function threePolarizerChain(Iun, thetaMidDeg) {
    var half = polarizerOnUnpolarized(Iun);
    var c = Math.cos(thetaMidDeg * D2R), s = Math.sin(thetaMidDeg * D2R);
    return half * c * c * s * s;
  }

  /** General chain: axes[] in degrees. First sheet halves unpolarized input;
      each later sheet multiplies by cos^2(angle to previous axis). */
  function chainTransmission(Iun, axesDeg) {
    if (!axesDeg || !axesDeg.length) return 0;
    var I = polarizerOnUnpolarized(Iun);
    for (var i = 1; i < axesDeg.length; i++) {
      var d = axesDeg[i] - axesDeg[i - 1];
      var c = Math.cos(d * D2R);
      I = I * c * c;
      if (I <= 0) return 0;
    }
    return I;
  }

  /** True when the analyzer is crossed with the polarizer (within +-0.5 deg of 90 or 270). */
  function isCrossed(thetaDeg) {
    var m = Math.abs(thetaDeg % 180);
    return Math.abs(m - 90) <= 0.5;
  }

  /** Fraction of the incident unpolarized intensity transmitted by the current bench.
      Without the middle sheet: axes [0, theta]. With it: [0, 45, theta]. */
  function benchFraction(thetaDeg, middleSheet) {
    return middleSheet
      ? chainTransmission(1, [0, 45, thetaDeg])
      : twoPolarizerChain(1, thetaDeg);
  }

  N.physics = N.physics || {};
  N.physics.polarization = {
    polarizerOnUnpolarized: polarizerOnUnpolarized,
    analyzerTransmission: analyzerTransmission,
    twoPolarizerChain: twoPolarizerChain,
    threePolarizerChain: threePolarizerChain,
    chainTransmission: chainTransmission,
    isCrossed: isCrossed,
    benchFraction: benchFraction
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
