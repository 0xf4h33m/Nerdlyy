/* Nerdlyy — Ohm's law V-I characterization physics (pure).
   Three component models (disclosed simplifications):
   - Ohmic resistor: fixed R = 300 Ω, I = V/R exactly (straight V-I line).
   - Filament lamp: resistance rises with |V| (hot filament),
     R(V) = R0 (1 + β|V|) with R0 = 10 Ω, β = 0.5 /V.
     Hand points: R(2 V) = 20 Ω, R(6 V) = 40 Ω, R(12 V) = 70 Ω.
   - Semiconductor diode: piecewise-linear model, knee 0.7 V, dynamic
     resistance 10 Ω, reverse direction ideally open. */
(function (N) {
  'use strict';

  var RESISTOR_OHMS = 300;
  var LAMP_R0 = 10;      // cold resistance (Ω)
  var LAMP_BETA = 0.5;   // per volt
  var DIODE_KNEE = 0.7;  // V
  var DIODE_RDYN = 10;   // Ω

  /** Ohmic resistor: I = V / R. */
  function resistorCurrent(V) {
    return V / RESISTOR_OHMS;
  }

  /** Lamp resistance at terminal voltage V (symmetric — AC filament). */
  function lampResistance(V) {
    return LAMP_R0 * (1 + LAMP_BETA * Math.abs(V));
  }

  /** Lamp current: V / R(V). Flattening V-I curve (R rises when hot). */
  function lampCurrent(V) {
    return V / lampResistance(V);
  }

  /** Diode current: zero below the knee and in reverse; (V - knee)/Rdyn above. */
  function diodeCurrent(V) {
    if (V < DIODE_KNEE) return 0;
    return (V - DIODE_KNEE) / DIODE_RDYN;
  }

  /** Dispatch by component type: 'resistor' | 'lamp' | 'diode'. */
  function componentCurrent(type, V) {
    if (type === 'lamp') return lampCurrent(V);
    if (type === 'diode') return diodeCurrent(V);
    return resistorCurrent(V);
  }

  /** R = V / I from a data pair; NaN when I is (numerically) zero. */
  function resistanceFromVI(V, I) {
    if (Math.abs(I) < 1e-12) return NaN;
    return V / I;
  }

  N.physics = N.physics || {};
  N.physics.ohmsLaw = {
    RESISTOR_OHMS: RESISTOR_OHMS,
    LAMP_R0: LAMP_R0,
    LAMP_BETA: LAMP_BETA,
    DIODE_KNEE: DIODE_KNEE,
    DIODE_RDYN: DIODE_RDYN,
    resistorCurrent: resistorCurrent,
    lampResistance: lampResistance,
    lampCurrent: lampCurrent,
    diodeCurrent: diodeCurrent,
    componentCurrent: componentCurrent,
    resistanceFromVI: resistanceFromVI
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
