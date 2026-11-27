/* Nerdlyy — Faraday induction (pure physics, Chapter 10).
   Any change of flux linkage induces an EMF: eps = -N dPhi/dt. For a
   magnet on the axis of a coil the flux per turn is modelled as
   Phi(x) = Phi0 a^3 / (a^2 + x^2)^(3/2) — a bell curve peaked when the
   magnet sits at the coil's centre — so one pass of the magnet gives the
   famous two-lobed EMF spike (one lobe as the flux rises, an opposite
   lobe as it falls, zero exactly at the peak of flux). The rod mode uses
   the motional EMF eps = B L v of a conductor sweeping across a field. */
(function (N) {
  'use strict';

  /** Faraday's law: eps = -N dPhi/dt (volts). dPhi and dt must be finite;
      dt <= 0 returns 0 (no time elapsed -> no EMF). */
  function emf(Nturns, dPhi, dt) {
    if (!(dt > 0) || !isFinite(dPhi)) return 0;
    return -Nturns * dPhi / dt;
  }

  /** |eps| = N |dPhi| / dt — the meter magnitude. */
  function emfMag(Nturns, dPhi, dt) {
    return Math.abs(emf(Nturns, dPhi, dt));
  }

  /** Motional EMF of a rod of length L moving at speed v perpendicular
      to a field B: eps = B L v. */
  function motionalEmf(B, L, v) {
    return B * L * v;
  }

  /** Flux change from rotating a loop in a uniform field:
      dPhi = B A (cos theta1 - cos theta0). */
  function fluxChange(B, A, theta0Deg, theta1Deg) {
    var r = Math.PI / 180;
    return B * A * (Math.cos(theta1Deg * r) - Math.cos(theta0Deg * r));
  }

  /** Flux per turn for a magnet at axial distance x from the coil centre:
      Phi(x) = Phi0 a^3 / (a^2 + x^2)^(3/2). Phi0 = flux at x = 0,
      a = characteristic radius. Guarded: a = 0 -> 0. */
  function magnetFlux(peak, a, x) {
    if (!(a > 0)) return 0;
    var d = a * a + x * x;
    return peak * a * a * a / Math.pow(d, 1.5);
  }

  /** dPhi/dx for the magnet model (used for the EMF envelope). */
  function magnetFluxGradient(peak, a, x) {
    if (!(a > 0)) return 0;
    var d = a * a + x * x;
    return -3 * peak * a * a * a * x / Math.pow(d, 2.5);
  }

  /** Rate of change of flux when the magnet moves at speed v:
      dPhi/dt = (dPhi/dx) v. */
  function magnetFluxRate(peak, a, x, v) {
    return magnetFluxGradient(peak, a, x) * v;
  }

  /** Faraday EMF for a magnet passing an N-turn coil at speed v:
      eps(x) = -N dPhi/dt. Zero at the coil centre, opposite-signed lobes
      on either side, extremes near |x| = a/2. */
  function magnetEmf(Nturns, peak, a, x, v) {
    return -Nturns * magnetFluxRate(peak, a, x, v);
  }

  /** Ohmic current driven by an EMF: I = eps / R (R > 0). */
  function inducedCurrent(eps, R) {
    if (!(R > 0)) return 0;
    return eps / R;
  }

  /** Power dissipated in the resistance: P = eps^2 / R. */
  function dissipatedPower(eps, R) {
    if (!(R > 0)) return 0;
    return eps * eps / R;
  }

  /** Magnetic braking force on a rod carrying current I in field B:
      F = B I L — Lenz's law as a force. */
  function rodBrakingForce(B, I, L) {
    return B * I * L;
  }

  N.physics = N.physics || {};
  N.physics.faraday = {
    emf: emf,
    emfMag: emfMag,
    motionalEmf: motionalEmf,
    fluxChange: fluxChange,
    magnetFlux: magnetFlux,
    magnetFluxGradient: magnetFluxGradient,
    magnetFluxRate: magnetFluxRate,
    magnetEmf: magnetEmf,
    inducedCurrent: inducedCurrent,
    dissipatedPower: dissipatedPower,
    rodBrakingForce: rodBrakingForce
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
