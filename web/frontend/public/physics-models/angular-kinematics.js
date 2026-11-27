/* Nerdlyy — angular kinematics physics (pure): constant-α equations of motion
   and the two rim accelerations (tangential and centripetal). No DOM/canvas. */
(function (N) {
  'use strict';
  var TWO_PI = 2 * Math.PI;

  /* constant-α equations of motion */
  function omegaAt(w0, alpha, t) { return w0 + alpha * t; }
  function thetaAt(w0, alpha, t) { return w0 * t + 0.5 * alpha * t * t; }
  function omegaSquaredFromTheta(w0, alpha, theta) { return w0 * w0 + 2 * alpha * theta; }
  function omegaFromTheta(w0, alpha, theta) {
    var v = omegaSquaredFromTheta(w0, alpha, theta);
    return v >= 0 ? Math.sqrt(v) : NaN;          /* unreachable combination */
  }
  function avgOmega(w0, w) { return 0.5 * (w0 + w); }
  function thetaFromAvg(w0, w, t) { return avgOmega(w0, w) * t; }
  function spinUpTime(w0, wTarget, alpha) {
    return alpha !== 0 ? (wTarget - w0) / alpha : Infinity;
  }

  /* rpm convenience */
  function rpmToOmega(rpm) { return rpm * TWO_PI / 60; }
  function omegaToRpm(w) { return w * 60 / TWO_PI; }

  /* the two accelerations of a rim point at radius r */
  function aTangential(alpha, r) { return alpha * r; }          /* a_t = αr, along the motion */
  function aCentripetal(w, r) { return w * w * r; }             /* a_c = ω²r, toward the axis */
  function totalAcceleration(aT, aC) { return Math.hypot(aT, aC); }

  N.physics = N.physics || {};
  N.physics.angularKinematics = {
    omegaAt: omegaAt,
    thetaAt: thetaAt,
    omegaSquaredFromTheta: omegaSquaredFromTheta,
    omegaFromTheta: omegaFromTheta,
    avgOmega: avgOmega,
    thetaFromAvg: thetaFromAvg,
    spinUpTime: spinUpTime,
    rpmToOmega: rpmToOmega,
    omegaToRpm: omegaToRpm,
    aTangential: aTangential,
    aCentripetal: aCentripetal,
    totalAcceleration: totalAcceleration
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
