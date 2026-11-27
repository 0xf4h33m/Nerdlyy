/* Nerdlyy — ripple tank wave geometry (pure physics): diffraction through a
   slit, two-source interference angles and refraction at a depth change.
   All lengths in metres, angles in radians (helpers return degrees for display). */
(function (N) {
  'use strict';

  var RAD2DEG = 180 / Math.PI;

  /** Diffraction through a slit of width d for wavelength lambda.
      Half-angle of the spread cone: theta = asin(lambda/d) when lambda <= d,
      90 degrees (full hemispherical spread) when lambda >= d.
      Returns { ratio: d/lambda, halfAngle: rad, halfAngleDeg, strong }. */
  function slitSpread(d, lambda) {
    if (!(d > 0) || !(lambda > 0)) return null;
    var s = Math.min(1, lambda / d);
    var half = Math.asin(s);
    return {
      ratio: d / lambda,
      halfAngle: half,
      halfAngleDeg: half * RAD2DEG,
      strong: half * RAD2DEG >= 30   // "noticeable" spread: d within about 2 lambda
    };
  }

  /** Angle (rad) of nodal line m for two in-phase sources separated by d:
      sin(theta) = (m + 1/2) lambda / d.  Returns null when the line does not exist. */
  function nodalAngle(m, lambda, d) {
    if (!(d > 0) || !(lambda > 0)) return null;
    var s = (m + 0.5) * lambda / d;
    if (s > 1) return null;
    return Math.asin(s);
  }

  /** Angle (rad) of antinodal (constructive) line m: sin(theta) = m lambda / d (m = 0, 1, 2...). */
  function antinodalAngle(m, lambda, d) {
    if (!(d > 0) || !(lambda > 0)) return null;
    var s = m * lambda / d;
    if (s > 1) return null;
    return Math.asin(s);
  }

  /** First `count` nodal-line angles in degrees (rounded for display), nulls dropped. */
  function nodalAnglesDeg(lambda, d, count) {
    var out = [], m;
    for (m = 0; m < count; m++) {
      var a = nodalAngle(m, lambda, d);
      if (a == null) break;
      out.push(a * RAD2DEG);
    }
    return out;
  }

  /** Snell's law for waves crossing into a region where the speed changes:
      sin(theta) proportional to speed. vRatio = v2/v1 (< 1 entering shallow water). */
  function snellAngle(thetaInc, vRatio) {
    if (!(vRatio > 0)) return 0;
    var s = Math.sin(thetaInc) * vRatio;
    if (s >= 1) return Math.PI / 2;   // total internal reflection geometry edge case
    if (s <= -1) return -Math.PI / 2;
    return Math.asin(s);
  }

  /** Wavelength in the new region (frequency unchanged): lambda2 = lambda1 * v2/v1. */
  function refractedWavelength(lambda, vRatio) {
    return lambda * vRatio;
  }

  /** |r1 - r2| path difference (m) from (x, y) to two sources s1 = [x, y], s2 = [x, y]. */
  function pathDifference(x, y, s1, s2) {
    var r1 = Math.hypot(x - s1[0], y - s1[1]);
    var r2 = Math.hypot(x - s2[0], y - s2[1]);
    return Math.abs(r1 - r2);
  }

  N.physics = N.physics || {};
  N.physics.rippleTank = {
    slitSpread: slitSpread,
    nodalAngle: nodalAngle,
    antinodalAngle: antinodalAngle,
    nodalAnglesDeg: nodalAnglesDeg,
    snellAngle: snellAngle,
    refractedWavelength: refractedWavelength,
    pathDifference: pathDifference
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
