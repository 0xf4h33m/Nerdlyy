/* Nerdlyy — driven damped oscillator / resonance (pure physics).
   Model: m x'' + c x' + k x = F0 cos(omega t).
   Natural frequency f0 = (1/2pi) sqrt(k/m).
   Steady state: x = A cos(omega t - phi),
     A = F0 / sqrt((k - m omega^2)^2 + (c omega)^2),  tan phi = c omega / (k - m omega^2). */
(function (N) {
  'use strict';

  /** Natural (free) frequency f0 = (1/2pi) sqrt(k/m) in Hz. */
  function naturalFrequency(k, m) {
    if (!(k > 0) || !(m > 0)) return 0;
    return Math.sqrt(k / m) / (2 * Math.PI);
  }

  /** Steady-state amplitude (m) when driven at frequency fd (Hz). */
  function steadyAmplitude(fd, F0, k, m, c) {
    if (!(m > 0) || !(k > 0) || !(c >= 0)) return 0;
    var w = 2 * Math.PI * fd;
    var denom = Math.sqrt((k - m * w * w) * (k - m * w * w) + (c * w) * (c * w));
    return denom > 0 ? F0 / denom : 0;
  }

  /** Phase lag phi (rad) of the displacement behind the drive, in [0, pi]. */
  function phaseLag(fd, k, m, c) {
    var w = 2 * Math.PI * fd;
    var phi = Math.atan2(c * w, k - m * w * w);
    if (phi < 0) phi += Math.PI;
    return phi;
  }

  /** Frequency (Hz) at which the amplitude curve actually peaks:
      f_r = (1/2pi) sqrt(k/m - c^2/(2 m^2)); 0 when damping is so heavy there is no peak. */
  function peakFrequency(k, m, c) {
    if (!(m > 0) || !(k > 0)) return 0;
    var w2 = k / m - (c * c) / (2 * m * m);
    return w2 > 0 ? Math.sqrt(w2) / (2 * Math.PI) : 0;
  }

  /** Theoretical amplitude-vs-frequency response curve, n points from fMin to fMax. */
  function responseCurve(F0, k, m, c, fMin, fMax, n) {
    var pts = [], i;
    n = n || 80;
    for (i = 0; i <= n; i++) {
      var f = fMin + (fMax - fMin) * i / n;
      pts.push({ f: f, A: steadyAmplitude(f, F0, k, m, c) });
    }
    return pts;
  }

  /** One RK4 step of the driven damped oscillator. state = {x, v, t}; mutates state. */
  function step(state, p, dt) {
    function acc(x, v, t) {
      return (p.F0 * Math.cos(p.w * t) - p.k * x - p.c * v) / p.m;
    }
    var x = state.x, v = state.v, t = state.t;
    var k1x = v,                 k1v = acc(x, v, t);
    var k2x = v + dt / 2 * k1v,  k2v = acc(x + dt / 2 * k1x, v + dt / 2 * k1v, t + dt / 2);
    var k3x = v + dt / 2 * k2v,  k3v = acc(x + dt / 2 * k2x, v + dt / 2 * k2v, t + dt / 2);
    var k4x = v + dt * k3v,      k4v = acc(x + dt * k3x, v + dt * k3v, t + dt);
    state.x = x + dt / 6 * (k1x + 2 * k2x + 2 * k3x + k4x);
    state.v = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
    state.t = t + dt;
    return state;
  }

  N.physics = N.physics || {};
  N.physics.resonance = {
    naturalFrequency: naturalFrequency,
    steadyAmplitude: steadyAmplitude,
    phaseLag: phaseLag,
    peakFrequency: peakFrequency,
    responseCurve: responseCurve,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
