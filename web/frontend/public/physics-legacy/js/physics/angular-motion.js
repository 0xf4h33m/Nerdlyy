/* Nerdlyy — angular motion physics (pure): radian conversions, ω from T/f,
   the v = ωr bridge and arc lengths. No DOM, no canvas. */
(function (N) {
  'use strict';
  var TWO_PI = 2 * Math.PI;

  /* angle conversions */
  function degToRad(d) { return d * Math.PI / 180; }
  function radToDeg(r) { return r * 180 / Math.PI; }
  function revToRad(rev) { return rev * TWO_PI; }
  function radToRev(rad) { return rad / TWO_PI; }

  /* rotation-rate conversions (guards: zero period/ω never completes/starts) */
  function omegaFromPeriod(T) { return T > 0 ? TWO_PI / T : Infinity; }
  function periodFromOmega(w) { return w > 0 ? TWO_PI / w : Infinity; }
  function omegaFromFrequency(f) { return TWO_PI * f; }
  function frequencyFromOmega(w) { return w / TWO_PI; }
  function rpmToOmega(rpm) { return rpm * TWO_PI / 60; }

  /* linear–angular bridges */
  function linearSpeed(w, r) { return w * r; }          /* v = ωr  (m/s) */
  function omegaFromLinear(v, r) { return r > 0 ? v / r : NaN; }
  function arcLength(theta, r) { return theta * r; }    /* s = rθ  (m)  */
  function thetaAfter(w, t, theta0) { return (theta0 || 0) + w * t; }

  N.physics = N.physics || {};
  N.physics.angularMotion = {
    degToRad: degToRad,
    radToDeg: radToDeg,
    revToRad: revToRad,
    radToRev: radToRev,
    omegaFromPeriod: omegaFromPeriod,
    periodFromOmega: periodFromOmega,
    omegaFromFrequency: omegaFromFrequency,
    frequencyFromOmega: frequencyFromOmega,
    rpmToOmega: rpmToOmega,
    linearSpeed: linearSpeed,
    omegaFromLinear: omegaFromLinear,
    arcLength: arcLength,
    thetaAfter: thetaAfter
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
