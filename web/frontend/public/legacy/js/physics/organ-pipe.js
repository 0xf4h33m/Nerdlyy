/* Nerdlyy — organ pipe / air-column standing waves (pure physics).
   Closed end: displacement node, pressure antinode.
   Open end: displacement antinode, pressure node (end correction ignored).
   Open-open pipe:   f_n = n v /(2L)        all harmonics, lambda_n = 2L/n
   Closed-open pipe: f_n = (2n-1) v /(4L)   odd harmonics only, lambda_n = 4L/(2n-1) */
(function (N) {
  'use strict';

  var GASES = { air: 343, helium: 999 }; // m/s, room temperature

  /** Frequency of resonant mode n (n = 1,2,3... counts modes; closed pipes ring at odd harmonics). */
  function harmonicFrequency(n, v, L, closed) {
    n = Math.round(n);
    if (n < 1 || !(v > 0) || !(L > 0)) return NaN;
    return closed ? (2 * n - 1) * v / (4 * L) : n * v / (2 * L);
  }

  /** First `count` resonant modes: [{ n, harmonic, f, lambda }]. */
  function harmonicList(v, L, closed, count) {
    var out = [], n;
    for (n = 1; n <= count; n++) {
      if (!(v > 0) || !(L > 0)) break;
      out.push({
        n: n,
        harmonic: closed ? 2 * n - 1 : n,
        f: harmonicFrequency(n, v, L, closed),
        lambda: closed ? 4 * L / (2 * n - 1) : 2 * L / n
      });
    }
    return out;
  }

  /** Angular frequency of mode n. */
  function omega(n, L, v, closed) {
    return 2 * Math.PI * harmonicFrequency(n, v, L, closed);
  }

  /** Air displacement s(x,t); x measured from the LEFT end (the closed end when closed=true).
      Closed-open: s = A sin(kx) cos(wt),   k = (2n-1)pi/(2L) -> node at 0, antinode at L.
      Open-open:   s = A cos(kx) cos(wt),   k = n pi / L      -> antinodes at 0 and L. */
  function displacement(x, t, n, L, v, closed, A) {
    n = Math.round(n);
    if (n < 1 || !(L > 0) || !(v > 0)) return 0;
    var w = omega(n, L, v, closed);
    if (closed) {
      var kc = (2 * n - 1) * Math.PI / (2 * L);
      return A * Math.sin(kc * x) * Math.cos(w * t);
    }
    var ko = n * Math.PI / L;
    return A * Math.cos(ko * x) * Math.cos(w * t);
  }

  /** Gauge pressure p(x,t) proportional to -ds/dx (scaled by P0 for display).
      Closed-open: p = P0 cos(kx) cos(wt)  -> antinode at closed end, node at open end.
      Open-open:   p = P0 sin(kx) cos(wt)  -> nodes at both open ends. */
  function pressure(x, t, n, L, v, closed, P0) {
    n = Math.round(n);
    if (n < 1 || !(L > 0) || !(v > 0)) return 0;
    var w = omega(n, L, v, closed);
    if (closed) {
      var kc = (2 * n - 1) * Math.PI / (2 * L);
      return P0 * Math.cos(kc * x) * Math.cos(w * t);
    }
    var ko = n * Math.PI / L;
    return P0 * Math.sin(ko * x) * Math.cos(w * t);
  }

  /** Water-column resonance: lengths (m) at which a pipe resonates with a fork of
      frequency f.  Closed: L = (2m+1) v/(4f).  Open: L = m v/(2f), m = 1,2,...
      Only lengths <= maxL are returned. */
  function resonanceLengths(f, v, closed, maxL) {
    var out = [];
    if (!(f > 0) || !(v > 0) || !(maxL > 0)) return out;
    if (closed) {
      for (var m = 0; ; m++) {
        var L = (2 * m + 1) * v / (4 * f);
        if (L > maxL) break;
        out.push(L);
      }
    } else {
      for (var k = 1; ; k++) {
        var L2 = k * v / (2 * f);
        if (L2 > maxL) break;
        out.push(L2);
      }
    }
    return out;
  }

  /** How close the pipe's modes come to a fork frequency (Hz). 0 = perfect resonance. */
  function resonanceMismatch(fork, v, L, closed, modes) {
    var list = harmonicList(v, L, closed, modes || 4);
    var best = Infinity;
    list.forEach(function (h) {
      var d = Math.abs(h.f - fork);
      if (d < best) best = d;
    });
    return isFinite(best) ? best : NaN;
  }

  N.physics = N.physics || {};
  N.physics.organPipe = {
    GASES: GASES,
    harmonicFrequency: harmonicFrequency,
    harmonicList: harmonicList,
    omega: omega,
    displacement: displacement,
    pressure: pressure,
    resonanceLengths: resonanceLengths,
    resonanceMismatch: resonanceMismatch
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
