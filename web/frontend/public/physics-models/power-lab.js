/* Nerdlyy — power lab physics (pure): P = Fv, horsepower, efficiency,
   stair-climbing power and the kWh. No DOM/canvas. */
(function (N) {
  'use strict';
  var G0 = 9.8;
  var HP_W = 746;                          // 1 hp = 746 W

  /** Instantaneous power: P = F v (force along the motion). */
  function power(F, v) { return F * v; }

  /** Watts to horsepower. */
  function hp(watts) { return watts / HP_W; }

  /** Electrical input power for a machine of efficiency eta delivering
      pOut: P_in = P_out / η. */
  function inputPower(pOut, eta) {
    if (!(eta > 0)) return Infinity;
    return pOut / eta;
  }

  /** Weight of a crate: F = m g. */
  function weight(m, g) { return m * (g || G0); }

  /** Work lifting a mass through height h: W = m g h. */
  function liftWork(m, g, h) { return m * (g || G0) * h; }

  /** Useful power of a stair climb: P = m g h / t. */
  function stairPower(m, g, h, t) {
    if (!(t > 0)) return Infinity;
    return liftWork(m, g, h) / t;
  }

  /** Joules to kilowatt-hours: 1 kWh = 3.6 × 10⁶ J. */
  function kWh(joules) { return joules / 3.6e6; }

  N.physics = N.physics || {};
  N.physics.powerLab = {
    G: G0,
    HP_W: HP_W,
    power: power,
    hp: hp,
    inputPower: inputPower,
    weight: weight,
    liftWork: liftWork,
    stairPower: stairPower,
    kWh: kWh
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
