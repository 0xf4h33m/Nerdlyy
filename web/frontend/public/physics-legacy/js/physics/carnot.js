/* Nerdlyy — Carnot cycle physics (pure).
   Four reversible strokes between reservoirs at Th and Tc:
   1 isothermal expansion at Th (V1 → V2 = r·V1),
   2 adiabatic expansion Th → Tc (V2 → V3 = V2·k),
   3 isothermal compression at Tc (V3 → vD = V1·k),
   4 adiabatic compression Tc → Th (vD → V1),
   with k = (Th/Tc)^(1/(γ−1)) so the loop closes exactly.
   Per-step Q/W tallies give η = 1 − Tc/Th independently of the working
   substance. Cv = R/(γ−1) keeps both γ = 5/3 and 7/5 consistent. */
(function (N) {
  'use strict';

  var R = 8.314;

  function carnotEfficiency(Th, Tc) {
    if (Th <= 0) return NaN;
    return Math.max(0, 1 - Tc / Th);
  }

  /** Sample an isotherm P = nRT/V from Va to Vb. */
  function isothermPoints(n, T, Va, Vb, count) {
    var pts = [], c = count || 50;
    for (var i = 0; i <= c; i++) {
      var V = Va + (Vb - Va) * i / c;
      pts.push({ V: V, P: n * R * T / V });
    }
    return pts;
  }

  /** Sample an adiabat P = Pa (Va/V)^γ from Va to Vb. */
  function adiabatPoints(n, Ta, Va, Vb, gamma, count) {
    var Pa = n * R * Ta / Va, pts = [], c = count || 50;
    for (var i = 0; i <= c; i++) {
      var V = Va + (Vb - Va) * i / c;
      pts.push({ V: V, P: Pa * Math.pow(Va / V, gamma) });
    }
    return pts;
  }

  /**
   * Full Carnot cycle. cfg = { n, Th, Tc, V1, ratio, gamma }.
   * Returns { states, steps, totals } where each step carries
   * { type, label, Va, Vb, Ta, Tb, Q, W, dU, points }.
   */
  function carnotCycle(cfg) {
    var n = cfg.n, Th = cfg.Th, Tc = cfg.Tc, V1 = cfg.V1;
    var r = cfg.ratio, gamma = cfg.gamma;
    var Cv = R / (gamma - 1);
    var k = Math.pow(Th / Tc, 1 / (gamma - 1));
    var V2 = V1 * r, V3 = V2 * k, vD = V1 * k;

    var P = function (V, T) { return n * R * T / V; };
    var states = {
      A: { V: V1, T: Th, P: P(V1, Th) },
      B: { V: V2, T: Th, P: P(V2, Th) },
      C: { V: V3, T: Tc, P: P(V3, Tc) },
      D: { V: vD, T: Tc, P: P(vD, Tc) }
    };

    var W1 = n * R * Th * Math.log(r);            // > 0
    var dU2 = n * Cv * (Tc - Th);                 // < 0
    var W2 = -dU2;                                // > 0
    var W3 = n * R * Tc * Math.log(vD / V3);      // < 0 (vD < V3)
    var dU4 = n * Cv * (Th - Tc);                 // > 0
    var W4 = -dU4;                                // < 0

    var steps = [
      {
        type: 'isothermal-exp', label: '1 · Isothermal expansion at T_hot',
        Va: V1, Vb: V2, Ta: Th, Tb: Th, Q: W1, W: W1, dU: 0,
        points: isothermPoints(n, Th, V1, V2)
      },
      {
        type: 'adiabatic-exp', label: '2 · Adiabatic expansion (Th → Tc)',
        Va: V2, Vb: V3, Ta: Th, Tb: Tc, Q: 0, W: W2, dU: dU2,
        points: adiabatPoints(n, Th, V2, V3, gamma)
      },
      {
        type: 'isothermal-comp', label: '3 · Isothermal compression at T_cold',
        Va: V3, Vb: vD, Ta: Tc, Tb: Tc, Q: W3, W: W3, dU: 0,
        points: isothermPoints(n, Tc, V3, vD)
      },
      {
        type: 'adiabatic-comp', label: '4 · Adiabatic compression (Tc → Th)',
        Va: vD, Vb: V1, Ta: Tc, Tb: Th, Q: 0, W: W4, dU: dU4,
        points: adiabatPoints(n, Tc, vD, V1, gamma)
      }
    ];

    var Qh = 0, Qc = 0, Wnet = 0, dUnet = 0;
    steps.forEach(function (s) {
      Wnet += s.W; dUnet += s.dU;
      if (s.Q > 0) Qh += s.Q; else Qc += -s.Q;
    });

    // closure check: adiabatic compression must land exactly on state A
    var Tclose = Tc * Math.pow(vD / V1, gamma - 1);

    return {
      n: n, Th: Th, Tc: Tc, V1: V1, ratio: r, gamma: gamma, k: k,
      states: states, steps: steps,
      totals: {
        Qh: Qh, Qc: Qc, Wnet: Wnet, dUnet: dUnet,
        eta: Qh > 0 ? Wnet / Qh : NaN,
        etaCarnot: carnotEfficiency(Th, Tc),
        Tclose: Tclose
      }
    };
  }

  N.physics = N.physics || {};
  N.physics.carnot = {
    R: R,
    carnotEfficiency: carnotEfficiency,
    isothermPoints: isothermPoints,
    adiabatPoints: adiabatPoints,
    carnotCycle: carnotCycle
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
