/* Nerdlyy — mass–spring simple harmonic motion physics (pure).
   The exact linear oscillator x'' = −(k/m) x integrated with semi-implicit
   (symplectic) Euler at the lab timestep dt = 1/240 s, the analytic
   solutions x = A sin(ωt + φ) and v = Aω cos(ωt + φ), the energy
   bookkeeping K = ½k(A² − x²), U = ½kx², E = ½kA², and a viscous damper
   for the energy lab. No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var DT = 1 / 240;              // integration timestep used by the labs (s)

  /* ---------------- oscillator parameters ---------------- */

  /** Angular frequency ω = √(k/m) (rad/s). */
  function omega(k, m) { return m > 0 ? Math.sqrt(k / m) : 0; }

  /** Period T = 2π√(m/k) (s). */
  function period(k, m) { var w = omega(k, m); return w > 0 ? 2 * Math.PI / w : Infinity; }

  /** Frequency f = 1/T (Hz). */
  function frequency(k, m) { var T = period(k, m); return isFinite(T) ? 1 / T : 0; }

  /** Maximum speed v_max = Aω (m/s), reached at the equilibrium position. */
  function vMax(A, w) { return A * w; }

  /* ---------------- analytic solutions ---------------- */

  /** x(t) = A sin(ωt + φ) (m). */
  function xAt(A, w, t, phi) { return A * Math.sin(w * t + (phi || 0)); }

  /** v(t) = Aω cos(ωt + φ) (m/s). */
  function vAt(A, w, t, phi) { return A * w * Math.cos(w * t + (phi || 0)); }

  /** Speed at displacement x, either direction of travel:
      v = ω √(A² − x²); returns 0 outside |x| ≤ A. */
  function vFromX(A, w, x) {
    var s2 = A * A - x * x;
    return s2 > 0 ? w * Math.sqrt(s2) : 0;
  }

  /* ---------------- integration (semi-implicit / symplectic Euler) ---------------- */

  /** One step of x'' = −(k/m) x: update v first, then x with the new v. */
  function step(state, k, m, dt) {
    state.v += -(k / m) * state.x * dt;
    state.x += state.v * dt;
    return state;
  }

  /** One step with a viscous damper: x'' = −(k/m) x − (b/m) v. */
  function stepDamped(state, k, m, b, dt) {
    state.v += (-(k / m) * state.x - (b / m) * state.v) * dt;
    state.x += state.v * dt;
    return state;
  }

  /* ---------------- energy ---------------- */

  /** K = ½mv², U = ½kx², total = K + U (J). */
  function energies(state, k, m) {
    var ke = 0.5 * m * state.v * state.v;
    var pe = 0.5 * k * state.x * state.x;
    return { ke: ke, pe: pe, total: ke + pe };
  }

  /** Total energy from the amplitude: E = ½kA² (J). */
  function energyFromAmplitude(k, A) { return 0.5 * k * A * A; }

  /** KE / PE split at displacement x when the total is E:
      U = ½kx², K = E − U (clamped at 0). */
  function splitAtX(k, E, x) {
    var pe = 0.5 * k * x * x;
    return { ke: Math.max(0, E - pe), pe: pe };
  }

  /* ---------------- period measurement ---------------- */

  /** Mean spacing of positive-going zero crossings in [{t, x}] samples (s),
      or null while fewer than two crossings exist. */
  function periodFromCrossings(samples) {
    var up = [], i;
    for (i = 1; i < samples.length; i++) {
      if (samples[i - 1].x <= 0 && samples[i].x > 0) up.push(samples[i].t);
    }
    if (up.length < 2) return null;
    var sum = 0;
    for (i = 1; i < up.length; i++) sum += up[i] - up[i - 1];
    return sum / (up.length - 1);
  }

  /** Release from rest at x = A and integrate for `seconds` at dt = 1/240;
      returns the period measured from the zero crossings (s). */
  function measurePeriod(k, m, seconds, A) {
    var st = { x: A == null ? 1 : A, v: 0 }, samples = [];
    var n = Math.max(1, Math.round(seconds / DT));
    for (var i = 1; i <= n; i++) {
      step(st, k, m, DT);
      samples.push({ t: i * DT, x: st.x });
    }
    return periodFromCrossings(samples);
  }

  N.physics = N.physics || {};
  N.physics.shm = {
    DT: DT,
    omega: omega,
    period: period,
    frequency: frequency,
    vMax: vMax,
    xAt: xAt,
    vAt: vAt,
    vFromX: vFromX,
    step: step,
    stepDamped: stepDamped,
    energies: energies,
    energyFromAmplitude: energyFromAmplitude,
    splitAtX: splitAtX,
    periodFromCrossings: periodFromCrossings,
    measurePeriod: measurePeriod
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
