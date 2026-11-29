/* Nerdlyy — Seismometer physics (pure, no DOM), Chapter 10.
   A seismic mass m hangs on a spring k inside a case that shakes with the
   ground y_g(t) = A·sin(ωt). Writing the RELATIVE coordinate
   z = y_mass − y_case, the spring and damper forces depend only on z, so

        m·z̈ + c·ż + k·z = −m·ÿ_g = m·A·ω²·sin(ωt)

   The steady-state solution has amplitude

        Z = A·r² / √((1−r²)² + (2ζr)²),   r = ω/ω₀,  ζ = c/(2√(km))

   so the response PEAKS near the natural frequency f₀ = (1/2π)√(k/m):
   for r ≫ 1 the mass stands nearly still in space and z ≈ −y_g (that is
   the recording regime); for r ≪ 1 the mass drifts along with the case and
   the output dies. A coil on the case cutting the magnet’s field turns the
   RELATIVE VELOCITY into voltage: ε = −G·ż (Faraday + Lenz). If the mass
   moves exactly with the case, ż = 0 and nothing is recorded.
   Damping: ζ ≪ 1 rings at f₀; ζ ≈ 0.7 gives the flattest, most faithful
   response; ζ ≫ 1 is sluggish. The integrator is RK4 (analytic ground). */
(function (N) {
  'use strict';

  /** Natural frequency f₀ = (1/2π)√(k/m) (Hz). */
  function naturalFreq(m, k) {
    if (!(m > 0) || !(k > 0)) return 0;
    return Math.sqrt(k / m) / (2 * Math.PI);
  }

  /** Natural angular frequency ω₀ = √(k/m) (rad/s). */
  function naturalAngFreq(m, k) {
    if (!(m > 0) || !(k > 0)) return 0;
    return Math.sqrt(k / m);
  }

  /** Critical damping coefficient c_crit = 2√(km) (N·s/m). */
  function criticalDamping(m, k) {
    if (!(m > 0) || !(k > 0)) return 0;
    return 2 * Math.sqrt(k * m);
  }

  /** Damping ratio ζ = c / (2√(km)). */
  function dampingRatio(m, k, c) {
    var cc = criticalDamping(m, k);
    return cc > 0 ? c / cc : 0;
  }

  /** Ground displacement y_g = A·sin(ωt) (m). */
  function groundDisplacement(t, A, f) {
    return A * Math.sin(2 * Math.PI * f * t);
  }

  /** Ground velocity dy_g/dt = A·ω·cos(ωt) (m/s). */
  function groundVelocity(t, A, f) {
    return A * 2 * Math.PI * f * Math.cos(2 * Math.PI * f * t);
  }

  /** Ground acceleration ÿ_g = −A·ω²·sin(ωt) (m/s²). */
  function groundAccel(t, A, f) {
    return -A * Math.pow(2 * Math.PI * f, 2) * Math.sin(2 * Math.PI * f * t);
  }

  /** Steady-state amplitude of the relative coordinate z (m). */
  function relativeResponseAmp(A, fDrive, m, k, c) {
    var w0 = naturalAngFreq(m, k);
    if (!(w0 > 0) || !(fDrive >= 0)) return 0;
    var w = 2 * Math.PI * fDrive, r = w / w0;
    var z = dampingRatio(m, k, c);
    return A * r * r / Math.sqrt((1 - r * r) * (1 - r * r) + (2 * z * r) * (2 * z * r));
  }

  /** Steady-state phase of z relative to the ground displacement (rad):
      z lags y_g by atan2(2ζr, 1−r²). */
  function relativeResponsePhase(fDrive, m, k, c) {
    var w0 = naturalAngFreq(m, k);
    if (!(w0 > 0)) return 0;
    var r = (2 * Math.PI * fDrive) / w0;
    var z = dampingRatio(m, k, c);
    return Math.atan2(2 * z * r, 1 - r * r);
  }

  /** Steady-state amplitude of the RELATIVE VELOCITY ż = ω·Z (m/s). */
  function relativeVelocityAmp(A, fDrive, m, k, c) {
    return 2 * Math.PI * fDrive * relativeResponseAmp(A, fDrive, m, k, c);
  }

  /** Relative velocity from the two absolute velocities (m/s). */
  function relativeVelocity(vMass, vCase) {
    return vMass - vCase;
  }

  /** Coil output: ε = −G·ż (V) — Faraday’s law with Lenz’s minus sign.
      Proportional to the relative velocity; zero when it is zero. */
  function outputVoltage(G, relVel) {
    return -G * relVel;
  }

  /** Steady-state peak output voltage: |ε| = G·ω·Z (V). */
  function peakVoltage(G, A, fDrive, m, k, c) {
    return G * relativeVelocityAmp(A, fDrive, m, k, c);
  }

  /** Advance the seismometer state {t, z, v(=ż)} by dt with RK4 on
        z̈ = A·ω²·sin(ωt) − (c/m)·ż − (k/m)·z .
      Returns the same state object (mutated). */
  function stepSeismo(st, m, k, c, A, fDrive, dt) {
    if (!(m > 0)) return st;
    var w = 2 * Math.PI * fDrive, w2 = w * w;
    function acc(t, z, v) {
      return A * w2 * Math.sin(w * t) - (c / m) * v - (k / m) * z;
    }
    var t = st.t, z = st.z, v = st.v;
    var kz1 = v, kv1 = acc(t, z, v);
    var kz2 = v + dt / 2 * kv1, kv2 = acc(t + dt / 2, z + dt / 2 * kz1, v + dt / 2 * kv1);
    var kz3 = v + dt / 2 * kv2, kv3 = acc(t + dt / 2, z + dt / 2 * kz2, v + dt / 2 * kv2);
    var kz4 = v + dt * kv3, kv4 = acc(t + dt, z + dt * kz3, v + dt * kv3);
    st.z = z + dt / 6 * (kz1 + 2 * kz2 + 2 * kz3 + kz4);
    st.v = v + dt / 6 * (kv1 + 2 * kv2 + 2 * kv3 + kv4);
    st.t = t + dt;
    return st;
  }

  /** Displacement response |z|/A on a frequency grid, for the response
      graph. Returns [{f, ratio}] with n points from fMin to fMax (Hz). */
  function responseSeries(m, k, c, fMin, fMax, n) {
    n = Math.max(2, n || 80);
    var out = [];
    for (var i = 0; i < n; i++) {
      var f = fMin + (fMax - fMin) * i / (n - 1);
      out.push({ f: f, ratio: relativeResponseAmp(1, f, m, k, c) });
    }
    return out;
  }

  /** Frequency of the response maximum on [fMin, fMax] (Hz) — sits at
      f₀·√(1−2ζ²), i.e. essentially at f₀ for light damping. */
  function peakFrequency(m, k, c, fMin, fMax) {
    var best = -1, bf = 0;
    var lo = fMin == null ? 0.05 : fMin, hi = fMax == null ? 5 : fMax;
    for (var f = lo; f <= hi + 1e-9; f += (hi - lo) / 400) {
      var a = relativeResponseAmp(1, f, m, k, c);
      if (a > best) { best = a; bf = f; }
    }
    return { f: bf, amp: best };
  }

  /** Human label for the damping regime. */
  function dampingLabel(zeta) {
    if (zeta < 0.3) return 'too little damping — the trace rings at f₀';
    if (zeta <= 1.05) return 'well damped — faithful recording';
    return 'over-damped — sluggish response';
  }

  N.physics = N.physics || {};
  N.physics.seismo = {
    naturalFreq: naturalFreq,
    naturalAngFreq: naturalAngFreq,
    criticalDamping: criticalDamping,
    dampingRatio: dampingRatio,
    groundDisplacement: groundDisplacement,
    groundVelocity: groundVelocity,
    groundAccel: groundAccel,
    relativeResponseAmp: relativeResponseAmp,
    relativeResponsePhase: relativeResponsePhase,
    relativeVelocityAmp: relativeVelocityAmp,
    relativeVelocity: relativeVelocity,
    outputVoltage: outputVoltage,
    peakVoltage: peakVoltage,
    stepSeismo: stepSeismo,
    responseSeries: responseSeries,
    peakFrequency: peakFrequency,
    dampingLabel: dampingLabel
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
