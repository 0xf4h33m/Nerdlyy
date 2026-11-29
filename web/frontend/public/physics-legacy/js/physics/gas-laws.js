/* Nerdlyy — Gas Laws physics (pure).
   Boyle (T fixed), Charles (P fixed), Gay-Lussac (V fixed), the combined
   law and the ideal-gas equation PV = nRT, with the absolute-zero
   extrapolation of the Charles (V–T) line. */
(function (N) {
  'use strict';

  var R = 8.314;
  var ABSOLUTE_ZERO_C = -273.15;

  function toKelvin(celsius) { return celsius + 273.15; }
  function toCelsius(kelvin) { return kelvin - 273.15; }

  /** Boyle: P1 V1 = P2 V2 at fixed T. Solve for P2. */
  function boylePressure(P1, V1, V2) {
    if (V2 <= 0) return NaN;
    return P1 * V1 / V2;
  }

  /** Charles: V1/T1 = V2/T2 at fixed P (T in K). Solve for V2. */
  function charlesVolume(V1, T1, T2) {
    if (T1 <= 0) return NaN;
    return V1 * T2 / T1;
  }

  /** Gay-Lussac: P1/T1 = P2/T2 at fixed V (T in K). Solve for P2. */
  function gayLussacPressure(P1, T1, T2) {
    if (T1 <= 0) return NaN;
    return P1 * T2 / T1;
  }

  /**
   * Combined law P1V1/T1 = P2V2/T2. Give exactly two of {P2, V2, T2};
   * the missing one (null) is solved for and returned.
   */
  function combined(P1, V1, T1, P2, V2, T2) {
    if (P2 == null) return { P2: P1 * V1 * T2 / (T1 * V2), V2: V2, T2: T2 };
    if (V2 == null) return { P2: P2, V2: P1 * V1 * T2 / (T1 * P2), T2: T2 };
    if (T2 == null) return { P2: P2, V2: V2, T2: P2 * V2 * T1 / (P1 * V1) };
    return { P2: P2, V2: V2, T2: T2 };
  }

  /* Ideal-gas equation rearrangements (n in mol). */
  function idealPressure(n, T, V) { return V > 0 ? n * R * T / V : NaN; }
  function idealVolume(n, T, P) { return P > 0 ? n * R * T / P : NaN; }
  function idealTemperature(n, P, V) { return n * V > 0 ? P * V / (n * R) : NaN; }
  function moles(P, V, T) { return T > 0 ? P * V / (R * T) : NaN; }

  /**
   * Charles-law line: volume at Celsius temperature tC for a gas that has
   * volume V1 at T1 (K): V(tC) = V1 * (tC + 273.15) / T1. The line crosses
   * V = 0 at tC = -273.15 for every gas — the absolute-zero extrapolation.
   */
  function charlesVolumeAtCelsius(V1, T1, tC) {
    return V1 * (tC + 273.15) / T1;
  }
  function absoluteZeroCelsius() { return ABSOLUTE_ZERO_C; }

  N.physics = N.physics || {};
  N.physics.gasLaws = {
    R: R,
    toKelvin: toKelvin,
    toCelsius: toCelsius,
    boylePressure: boylePressure,
    charlesVolume: charlesVolume,
    gayLussacPressure: gayLussacPressure,
    combined: combined,
    idealPressure: idealPressure,
    idealVolume: idealVolume,
    idealTemperature: idealTemperature,
    moles: moles,
    charlesVolumeAtCelsius: charlesVolumeAtCelsius,
    absoluteZeroCelsius: absoluteZeroCelsius
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
