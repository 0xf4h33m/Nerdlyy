/* Nerdlyy — angular momentum physics (pure): L = Iω, conservation under
   changing I (skater), the rotating inelastic collision (coupled discs),
   and the kinetic-energy audit. No DOM/canvas. */
(function (N) {
  'use strict';

  /** Angular momentum of a rigid body: L = Iω (kg·m²/s). */
  function momentum(I, w) { return I * w; }

  /** Point mass moving at v perpendicular to the axis at radius r: L = mvr. */
  function pointL(m, v, r) { return m * v * r; }

  /** New angular velocity after I changes from I1 to I2 with no external
      torque:  I1ω1 = I2ω2. */
  function conserveOmega(I1, w1, I2) {
    if (!(I2 > 0)) return NaN;
    return (I1 * w1) / I2;
  }

  /** Rotating inelastic collision (coupled discs): one shared ω from
      conservation of L:  ω' = (I1ω1 + I2ω2)/(I1 + I2). */
  function coupleOmega(I1, w1, I2, w2) {
    var sum = I1 + I2;
    if (!(sum > 0)) return NaN;
    return (I1 * w1 + I2 * (w2 || 0)) / sum;
  }

  /** Rotational kinetic energy: ½Iω². */
  function rotKE(I, w) { return 0.5 * I * w * w; }

  /** Kinetic energy lost when two rotators couple (goes to heat at the
      interface). Positive for passive coupling. */
  function coupleEnergyLost(I1, w1, I2, w2) {
    var before = rotKE(I1, w1) + rotKE(I2, w2 || 0);
    var after = rotKE(I1 + I2, coupleOmega(I1, w1, I2, w2));
    return before - after;
  }

  N.physics = N.physics || {};
  N.physics.angularMomentum = {
    momentum: momentum,
    pointL: pointL,
    conserveOmega: conserveOmega,
    coupleOmega: coupleOmega,
    rotKE: rotKE,
    coupleEnergyLost: coupleEnergyLost
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
