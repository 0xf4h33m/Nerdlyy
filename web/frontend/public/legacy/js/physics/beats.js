/* Nerdlyy — beats of two close frequencies (pure physics).
   y = A sin(2 pi f1 t) + A sin(2 pi f2 t)
     = 2A cos(pi (f1-f2) t) * sin(pi (f1+f2) t)
   Loudness (intensity) pulses at f_beat = |f1 - f2|; T_beat = 1/f_beat. */
(function (N) {
  'use strict';

  var TAU = 2 * Math.PI;

  /** Beat frequency (Hz): |f1 - f2|. */
  function beatFrequency(f1, f2) {
    return Math.abs(f1 - f2);
  }

  /** Beat period (s): 1/|f1 - f2|. Infinity at exact unison (guarded). */
  function beatPeriod(f1, f2) {
    var d = Math.abs(f1 - f2);
    return d > 1e-9 ? 1 / d : Infinity;
  }

  /** Sum of the two tones at time t (m, with amplitude A each). */
  function sumWave(f1, f2, A, t) {
    return A * (Math.sin(TAU * f1 * t) + Math.sin(TAU * f2 * t));
  }

  /** Envelope amplitude |2A cos(pi (f1-f2) t)|: the loud-soft-loud modulation. */
  function envelope(f1, f2, A, t) {
    return 2 * A * Math.abs(Math.cos(Math.PI * (f1 - f2) * t));
  }

  /** Signed modulation 2A cos(pi (f1-f2) t) (no absolute value). */
  function modulation(f1, f2, A, t) {
    return 2 * A * Math.cos(Math.PI * (f1 - f2) * t);
  }

  /** Normalised intensity 0..1: cos^2(pi (f1-f2) t). Peaks f_beat times per second. */
  function intensity(f1, f2, t) {
    var c = Math.cos(Math.PI * (f1 - f2) * t);
    return c * c;
  }

  /** Average (carrier) frequency (f1 + f2)/2 — what you hear as the pitch. */
  function averageFrequency(f1, f2) {
    return (f1 + f2) / 2;
  }

  /** Tuning check: within tol Hz (default 0.1 Hz) counts as "in tune". */
  function inTune(f1, f2, tol) {
    return Math.abs(f1 - f2) <= (tol == null ? 0.1 : tol);
  }

  N.physics = N.physics || {};
  N.physics.beats = {
    beatFrequency: beatFrequency,
    beatPeriod: beatPeriod,
    sumWave: sumWave,
    envelope: envelope,
    modulation: modulation,
    intensity: intensity,
    averageFrequency: averageFrequency,
    inTune: inTune
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
