/* Nerdlyy — flywheel & gyroscope physics (pure): stored energy E = ½Iω²,
   constant-power charge, constant-torque discharge with live output power,
   and the simplified gyroscope precession rate Ω = τ/L. No DOM/canvas. */
(function (N) {
  'use strict';
  var G0 = 9.8;

  /** Rotational kinetic energy stored in a flywheel: E = ½Iω² (J). */
  function energy(I, w) { return 0.5 * I * w * w; }

  /** Flywheel moment of inertia of a rim-weighted wheel: I = c m r²
      (c = 1 hoop-like rim, 0.5 solid disc). */
  function inertia(m, r, c) { return (c == null ? 1 : c) * m * r * r; }

  /** Spin-up from rest at constant motor power P (W): ω(t) = √(2Pt/I). */
  function spinUpOmega(I, P, t) {
    if (!(I > 0) || P <= 0 || t <= 0) return 0;
    return Math.sqrt((2 * P * t) / I);
  }

  /** Time to charge from rest to wTarget at constant power P: t = ½Iω²/P. */
  function chargeTime(I, P, wTarget) {
    if (!(P > 0)) return Infinity;
    return energy(I, wTarget) / P;
  }

  /** Discharge under a constant braking torque tau (N·m): ω decays linearly,
      ω(t) = ω₀ − (τ/I) t, clamped at zero (the load stalls). */
  function dischargeOmega(w0, tau, I, t) {
    if (!(I > 0) || tau <= 0) return w0;
    return Math.max(0, w0 - (tau / I) * t);
  }

  /** Time for the load to bring the wheel from w0 to rest: t = Iω₀/τ. */
  function dischargeTime(w0, tau, I) {
    if (!(tau > 0) || !(I > 0)) return Infinity;
    return (I * w0) / tau;
  }

  /** Instantaneous mechanical power delivered to the load: P = τω. */
  function powerOut(tau, w) { return tau * w; }

  /** Gyroscope: torque from supporting a wheel of weight mg at axle
      offset d from the pivot (axle horizontal): τ = mgd. */
  function gyroTorque(m, d, g) { return m * (g || G0) * d; }

  /** Simplified uniform precession rate: Ω = τ/L = mgd/(Iω).
      Faster spin (bigger L) means slower precession. */
  function precessionRate(I, w, m, d, g) {
    if (!(I > 0) || w <= 0) return Infinity;
    return gyroTorque(m, d, g) / (I * w);
  }

  N.physics = N.physics || {};
  N.physics.flywheel = {
    G: G0,
    energy: energy,
    inertia: inertia,
    spinUpOmega: spinUpOmega,
    chargeTime: chargeTime,
    dischargeOmega: dischargeOmega,
    dischargeTime: dischargeTime,
    powerOut: powerOut,
    gyroTorque: gyroTorque,
    precessionRate: precessionRate
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
