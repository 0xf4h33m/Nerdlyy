/* Nerdlyy — standing waves on a string fixed at both ends (pure physics).
   Ideal flexible string, rigid fixed ends, no damping (disclosed in the UI).
   Harmonic n: y(x,t) = 2A sin(n*pi*x/L) cos(2*pi*f_n*t), f_n = n*v/(2L). */
(function (N) {
  'use strict';

  /** Transverse wave speed on a stretched string: v = sqrt(Tension / mass-per-length). */
  function waveSpeed(T, mu) {
    if (!(T > 0) || !(mu > 0)) return 0;
    return Math.sqrt(T / mu);
  }

  /** n-th harmonic of a string of length L fixed at both ends.
      Returns { n, f, lambda, k, omega, nodes[], antinodes[], nodeSpacing } or null. */
  function harmonic(n, L, v) {
    n = Math.round(n);
    if (n < 1 || !(L > 0) || !(v > 0)) return null;
    var f = n * v / (2 * L);          // f_n = n v / 2L
    var lambda = 2 * L / n;           // lambda_n = 2L / n
    var k = n * Math.PI / L;          // sin(kx) = 0 at x = 0 and x = L
    var omega = 2 * Math.PI * f;
    var nodes = [], antinodes = [], i;
    for (i = 0; i <= n; i++) nodes.push(i * L / n);        // n+1 nodes
    for (i = 0; i < n; i++) antinodes.push((i + 0.5) * L / n); // n antinodes
    return { n: n, f: f, lambda: lambda, k: k, omega: omega,
             nodes: nodes, antinodes: antinodes, nodeSpacing: lambda / 2 };
  }

  /** Instantaneous string displacement y(x,t) = 2A sin(kx) cos(omega t). */
  function displacement(x, t, n, L, v, A) {
    var h = harmonic(n, L, v);
    if (!h) return 0;
    return 2 * A * Math.sin(h.k * x) * Math.cos(h.omega * t);
  }

  /** Amplitude envelope |2A sin(kx)| (the lobes the string fills as it oscillates). */
  function envelope(x, n, L, A) {
    var h = harmonic(n, L, 1); // k depends only on n and L
    if (!h) return 0;
    return 2 * A * Math.abs(Math.sin(h.k * x));
  }

  /** Frequency ladder f_1 ... f_count for the current string. */
  function frequencyLadder(v, L, count) {
    var out = [], n;
    for (n = 1; n <= count; n++) {
      var h = harmonic(n, L, v);
      if (h) out.push(h);
    }
    return out;
  }

  N.physics = N.physics || {};
  N.physics.standingWaves = {
    waveSpeed: waveSpeed,
    harmonic: harmonic,
    displacement: displacement,
    envelope: envelope,
    frequencyLadder: frequencyLadder
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
