/* Nerdlyy — Fluid pressure physics module (pure, Node-testable).
   Pressure as force per area, gauge and absolute pressure at depth
   (P = P0 + ρgh), Pascal's principle for hydraulic machines
   (F2 = F1 A2/A1, with the displacement penalty d2 = d1 A1/A2), and
   manometer/barometer column heights. Idealizations: incompressible
   fluid, constant g, standard atmosphere P0 = 101325 Pa. */
(function (N) {
  'use strict';

  var ATM = 101325; // Pa

  var FLUIDS = {
    water: { id: 'water', name: 'Water', rho: 1000, tint: '#8DB5F4' },
    seawater: { id: 'seawater', name: 'Sea water', rho: 1025, tint: '#7FA8E8' },
    mercury: { id: 'mercury', name: 'Mercury', rho: 13600, tint: '#9AA3B2' }
  };

  function pressure(F, A) { return A > 0 ? F / A : 0; }             // Pa

  /** Gauge pressure at depth h: P = ρ g h (Pa). */
  function gaugePressure(rho, h, g) { return rho * g * Math.max(0, h); }

  /** Absolute pressure at depth h: P = P0 + ρ g h (Pa). */
  function absolutePressure(rho, h, g, P0) {
    return (P0 == null ? ATM : P0) + gaugePressure(rho, h, g);
  }

  /** Depth at which the gauge pressure equals P (m). */
  function depthFromPressure(P, rho, g) { return rho * g > 0 ? P / (rho * g) : 0; }

  /** Pascal's principle: output force of a hydraulic press (N). */
  function hydraulicForce(F1, A1, A2) { return A1 > 0 ? F1 * A2 / A1 : 0; }

  /** Displacement of the output piston when the input moves d1 (m).
      Divided by the same ratio the force is multiplied by — no free work. */
  function hydraulicDistance(d1, A1, A2) { return A2 > 0 ? d1 * A1 / A2 : 0; }

  /** Manometer: liquid-column height for a pressure difference (m). */
  function manometerHeight(dP, rho, g) { return rho * g > 0 ? dP / (rho * g) : 0; }

  N.physics = N.physics || {};
  N.physics.pressure = {
    ATM: ATM, FLUIDS: FLUIDS,
    pressure: pressure, gaugePressure: gaugePressure, absolutePressure: absolutePressure,
    depthFromPressure: depthFromPressure, hydraulicForce: hydraulicForce,
    hydraulicDistance: hydraulicDistance, manometerHeight: manometerHeight
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
