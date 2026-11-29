/* Nerdlyy — rocket propulsion engine (pure, Node-testable).
   Variable-mass rocket in deep space (NO gravity, NO drag — disclosed
   idealization). params = { u: exhaust speed (m/s), burn: |dm/dt| (kg/s),
   m0: initial total mass (kg), mFuel: fuel mass (kg) }, so the dry+payload
   mass after burnout is mf = m0 - mFuel.

   Thrust:  F = u * burn                (constant while fuel lasts)
   Tsiolkovsky:  dv_total = u ln(m0/mf)
   step(): forward-Euler integration  dv = u * dm / m  in small steps, so the
   simulated dv can be honestly compared with the analytic rocket equation. */
(function (N) {
  'use strict';

  /** Thrust in newtons: F = u |dm/dt|. */
  function thrust(u, burn) { return u * burn; }

  /** Dry + payload mass after burnout. */
  function finalMass(p) { return Math.max(1e-9, p.m0 - p.mFuel); }

  /** Seconds of burning: fuel / burn rate. */
  function burnTime(p) { return p.burn > 1e-12 ? p.mFuel / p.burn : Infinity; }

  /** Mass at time t (clamped at mf after burnout). */
  function massAt(p, t) { return Math.max(finalMass(p), p.m0 - p.burn * t); }

  /** Tsiolkovsky ideal rocket equation: dv = u ln(m0/mf). */
  function tsiolkovsky(u, m0, mf) { return mf > 1e-12 ? u * Math.log(m0 / mf) : Infinity; }

  /**
   * Advance state {t, m, v, x, burnout} by dt (Euler on dv = u dm / m).
   * After burnout the rocket coasts at constant v. Returns true always;
   * the caller decides when the show is over.
   */
  function step(state, p, dt) {
    var mf = finalMass(p);
    if (state.m <= mf + 1e-12) {
      state.m = mf;
      state.burnout = true; // no (more) fuel: coast
    } else {
      var dm = Math.min(p.burn * dt, state.m - mf);
      state.v += (p.u * dm) / state.m;  // Euler: uses mass before ejection
      state.m -= dm;
      if (state.m <= mf + 1e-12) { state.m = mf; state.burnout = true; }
    }
    state.x += state.v * dt;
    state.t += dt;
    return true;
  }

  N.physics = N.physics || {};
  N.physics.rocket = {
    thrust: thrust,
    finalMass: finalMass,
    burnTime: burnTime,
    massAt: massAt,
    tsiolkovsky: tsiolkovsky,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
