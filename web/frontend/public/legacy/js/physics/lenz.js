/* Nerdlyy — Lenz's law (pure physics, Chapter 10).
   The induced current always opposes the CHANGE in flux that made it:
   an approaching north pole meets a north face (repulsion), a retreating
   north pole is chased by a south face (attraction). The opposing force
   follows from energy conservation: with F = I d(NPhi)/dx the mechanical
   power Fv feeds the electrical power eps^2/R exactly, so the coil acts
   as a magnetic brake. In the eddy-current rail the same physics becomes
   a drag F = -k v on a magnet falling through a copper pipe, giving a
   terminal velocity v_t = m g / k. */
(function (N) {
  'use strict';

  /** 'N' <-> 'S'. */
  function flipPole(p) {
    return p === 'N' ? 'S' : 'N';
  }

  /** Pole induced on the coil face the magnet looks at.
      approaching  -> SAME pole (repels the change: flux is growing)
      retreating  -> OPPOSITE pole (attracts: flux is falling). */
  function facingPole(approaching, magnetPole) {
    return approaching ? magnetPole : flipPole(magnetPole);
  }

  /** Current direction on the NEAR (front) strand of a coil face in side
      view, given which face ('left' | 'right') carries which pole.
      left face N -> up; left face S -> down; right face N -> down; right
      face S -> up (right-hand grip rule, front strand drawn towards the
      viewer). */
  function frontCurrentDir(face, pole) {
    return ((face === 'right') === (pole === 'N')) ? 'down' : 'up';
  }

  /** Flux through the loop from an axial magnet at distance x:
      Phi(x) = Phi0 a^3 / (a^2 + x^2)^(3/2) (bell curve). */
  function loopFlux(peak, a, x) {
    if (!(a > 0)) return 0;
    var d = a * a + x * x;
    return peak * a * a * a / Math.pow(d, 1.5);
  }

  /** dPhi/dx for the same model (zero at the centre, extremes at |x| = a/2). */
  function loopFluxGradient(peak, a, x) {
    if (!(a > 0)) return 0;
    var d = a * a + x * x;
    return -3 * peak * a * a * a * x / Math.pow(d, 2.5);
  }

  /** Faraday EMF: eps = -N dPhi/dt (dt <= 0 -> 0). */
  function inducedEmf(Nturns, dPhi, dt) {
    if (!(dt > 0) || !isFinite(dPhi)) return 0;
    return -Nturns * dPhi / dt;
  }

  /** Ohmic current I = eps / R (R <= 0 -> 0). */
  function inducedCurrent(eps, R) {
    if (!(R > 0)) return 0;
    return eps / R;
  }

  /** Force on the magnet from the induced current (energy method):
      F = I d(N Phi)/dx = -N^2 (dPhi/dx)^2 v / R — always opposing v.
      fluxGradient = dPhi/dx per turn. */
  function dragForce(Nturns, fluxGradient, v, R) {
    if (!(R > 0)) return 0;
    return -Nturns * Nturns * fluxGradient * fluxGradient * v / R;
  }

  /** Mechanical power dissipated in the coil: P = N^2 (dPhi/dx)^2 v^2 / R,
      identical to eps^2/R with eps = N (dPhi/dx) v. */
  function dissipatedPower(Nturns, fluxGradient, v, R) {
    if (!(R > 0)) return 0;
    var g = fluxGradient;
    return Nturns * Nturns * g * g * v * v / R;
  }

  /** Eddy-current drag in a conducting pipe: F = -k v. */
  function eddyDrag(k, v) {
    return -k * v;
  }

  /** Terminal velocity of a magnet in the pipe: v_t = m g / k (k > 0). */
  function terminalVelocity(m, g, k) {
    if (!(k > 0)) return Infinity;
    return m * g / k;
  }

  /** Free-fall speed after time t from v0: v = v0 + g t. */
  function freeFallVelocity(v0, g, t) {
    return v0 + g * t;
  }

  /** Free-fall distance after time t from rest: y = g t^2 / 2. */
  function freeFallDistance(g, t) {
    return 0.5 * g * t * t;
  }

  /** Advance a falling magnet {y (fallen, m), v (m/s)} by dt with drag:
      a = g - (k/m) v (semi-implicit Euler; k = 0 -> exact parabola). */
  function stepFall(st, m, g, k, dt) {
    if (!(m > 0)) return st;
    var a = g - (k / m) * st.v;
    st.v += a * dt;
    st.y += st.v * dt;
    return st;
  }

  N.physics = N.physics || {};
  N.physics.lenz = {
    flipPole: flipPole,
    facingPole: facingPole,
    frontCurrentDir: frontCurrentDir,
    loopFlux: loopFlux,
    loopFluxGradient: loopFluxGradient,
    inducedEmf: inducedEmf,
    inducedCurrent: inducedCurrent,
    dragForce: dragForce,
    dissipatedPower: dissipatedPower,
    eddyDrag: eddyDrag,
    terminalVelocity: terminalVelocity,
    freeFallVelocity: freeFallVelocity,
    freeFallDistance: freeFallDistance,
    stepFall: stepFall
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
