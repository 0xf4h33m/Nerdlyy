/* Nerdlyy — sensor components physics (pure).
   NTC thermistor: R(T) = R25 · exp[β(1/T − 1/T25)] with T in kelvin.
   Model constants are chosen so the lab's two anchor points are exact:
   R = 10 kΩ at 25 °C and R = 5 kΩ at 60 °C (resistance halves),
   giving β = ln2 / (1/298.15 − 1/333.15) ≈ 1967 K.
   Hand points: R(0 °C) ≈ 18.29 kΩ, R(100 °C) ≈ 2.655 kΩ.
   LDR: power law R = R_ref · (lux/lux_ref)^(−γ) with R_ref = 100 kΩ at
   10 lux and γ = 0.8: each decade of light divides R by 10^0.8 ≈ 6.31.
   Hand points: R(100 lux) ≈ 15.85 kΩ, R(1000 lux) ≈ 2.512 kΩ.
   Potential divider: V_out = V · R2/(R1 + R2). */
(function (N) {
  'use strict';

  var T0 = 273.15;                 // 0 °C in kelvin
  var R25 = 10000;                 // thermistor resistance at 25 °C (Ω)
  var T_HALF = 60;                 // °C at which R = R25 / 2
  var BETA = Math.log(2) / (1 / (T0 + 25) - 1 / (T0 + T_HALF));  // ≈ 1967 K

  /** NTC thermistor resistance at temperature tc (°C). */
  function thermistorR(tc) {
    return R25 * Math.exp(BETA * (1 / (tc + T0) - 1 / (T0 + 25)));
  }

  var LDR_REF_LUX = 10;            // reference light level (lux)
  var LDR_REF_R = 100000;          // resistance at the reference lux (Ω)
  var LDR_GAMMA = 0.8;             // sensitivity exponent

  /** LDR resistance at light level lux (lux). */
  function ldrR(lux) {
    if (!(lux > 0)) return Infinity;
    return LDR_REF_R * Math.pow(lux / LDR_REF_LUX, -LDR_GAMMA);
  }

  /** Potential divider output: V across R1 (top) and R2 (bottom, sensed). */
  function dividerV(V, R1, R2) {
    var s = R1 + R2;
    if (!(s > 0)) return 0;
    return V * R2 / s;
  }

  N.physics = N.physics || {};
  N.physics.components = {
    T0: T0, R25: R25, T_HALF: T_HALF, BETA: BETA,
    LDR_REF_LUX: LDR_REF_LUX, LDR_REF_R: LDR_REF_R, LDR_GAMMA: LDR_GAMMA,
    thermistorR: thermistorR,
    ldrR: ldrR,
    dividerV: dividerV
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
