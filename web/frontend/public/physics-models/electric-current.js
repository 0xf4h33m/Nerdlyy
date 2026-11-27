/* Nerdlyy — electric current / drift-velocity physics (pure).
   I = n q A v_d for a conductor of carrier density n, free charge q,
   cross-section A and drift speed v_d. No DOM, no canvas. */
(function (N) {
  'use strict';

  var ELECTRON_CHARGE = 1.602e-19;   // C

  /* Free-electron densities (m^-3), standard values. */
  var MATERIALS = {
    copper:    { id: 'copper',    name: 'Copper',    n: 8.5e28 },
    aluminium: { id: 'aluminium', name: 'Aluminium', n: 6.03e28 },
    silver:    { id: 'silver',    name: 'Silver',    n: 5.86e28 },
    sodium:    { id: 'sodium',    name: 'Sodium',    n: 2.65e28 }
  };

  /** Current in amperes: I = n q A v_d. */
  function current(n, q, A, vd) {
    return n * q * A * vd;
  }

  /** Charge transported in time t: Q = I t (coulombs). */
  function charge(I, t) {
    return I * t;
  }

  /** Electrons passing a cross-section per second: I / q. */
  function electronsPerSecond(I, q) {
    if (!(q > 0)) return 0;
    return I / q;
  }

  /** Free carriers contained in a wire of length L: n A L. */
  function carriersInWire(n, A, L) {
    return n * A * L;
  }

  /** Time for one electron to drift the whole wire length (s); Infinity when v_d = 0. */
  function crossingTime(L, vd) {
    if (!(vd > 0)) return Infinity;
    return L / vd;
  }

  N.physics = N.physics || {};
  N.physics.electricCurrent = {
    ELECTRON_CHARGE: ELECTRON_CHARGE,
    MATERIALS: MATERIALS,
    current: current,
    charge: charge,
    electronsPerSecond: electronsPerSecond,
    carriersInWire: carriersInWire,
    crossingTime: crossingTime
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
