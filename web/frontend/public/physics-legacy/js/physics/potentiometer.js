/* Nerdlyy — potentiometer physics (pure).
   A driver battery Vd maintains a uniform potential gradient along a wire
   of length L: k = Vd/L (V per metre). A cell of EMF E is connected in
   opposition between the zero end and a sliding contact at distance l.
   Null (zero galvanometer current) when the wire potential k·l equals E.
   Comparing two cells with the same driver: E2/E1 = l2/l1 — the gradient
   cancels, so the comparison needs no calibrated voltmeter.
   With a load R across the cell, the balance length shrinks from l1 to l
   (terminal voltage), giving the internal resistance r = R (l1 − l)/l. */
(function (N) {
  'use strict';

  /** Potential gradient along the driver wire (V/m). */
  function gradient(Vd, L) {
    if (!(L > 0)) return 0;
    return Vd / L;
  }

  /** Balance length for EMF E: l = E/k (Infinity if k = 0). */
  function balanceLength(E, k) {
    if (!(k > 0)) return Infinity;
    return E / k;
  }

  /** EMF implied by a null at length l: E = k·l. */
  function emfFromLength(k, l) {
    return k * l;
  }

  /** Galvanometer current with the jockey at l (rTotal = wire segment +
   *  cell + galvanometer resistance, Ω). Positive = wire pushes current
   *  through the cell loop (jockey potential above E). Zero at null. */
  function galvanometerCurrent(E, k, l, rTotal) {
    if (!(rTotal > 0)) return 0;
    return (k * l - E) / rTotal;
  }

  /** Internal resistance from the loaded balance length:
   *  E = k·l1 unloaded, terminal V = k·l with load R → r = R(l1 − l)/l. */
  function internalResistance(R, l1, l) {
    if (!(l > 0)) return Infinity;
    return R * (l1 - l) / l;
  }

  N.physics = N.physics || {};
  N.physics.potentiometer = {
    gradient: gradient,
    balanceLength: balanceLength,
    emfFromLength: emfFromLength,
    galvanometerCurrent: galvanometerCurrent,
    internalResistance: internalResistance
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
