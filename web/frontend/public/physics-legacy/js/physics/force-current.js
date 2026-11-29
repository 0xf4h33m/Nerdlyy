/* Nerdlyy — force on a current-carrying conductor (pure physics, Ch. 10).
   A wire of length L carrying current I at angle theta to a field B feels
   F = B I L sin(theta), direction given by F = I L x B (right-hand rule;
   Fleming's left-hand rule for the motor effect). A current loop in the
   field feels a torque tau = N B I A sin(phi) (phi between the coil normal
   and B); with a split-ring commutator the current reverses every half
   turn so the torque never changes sense and the loop spins continuously.

   Disclosed idealization: a ONE-coil commutated motor has zero drive torque
   exactly at phi = k*pi. With light damping (the lab's default) rotor
   momentum carries it through; with very heavy damping the rotor creeps
   into the dead zone and stalls — the textbook model's honest behaviour. */
(function (N) {
  'use strict';

  /** Force magnitude on a straight wire: F = B I L sin(theta). */
  function wireForce(B, I, L, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    return Math.abs(B) * Math.abs(I) * Math.abs(L) * Math.sin(t);
  }

  /** Vertical sense of the force for the pole-gap geometry used in the lab:
      wire along z (out of page), B along +x when bSign > 0 (N pole on the left).
      F = I L (zHat x B) = I L B sin(theta) yHat, so the sense is sign(I)*bSign:
      +1 = up, -1 = down, 0 = no current or no perpendicular field. */
  function wireForceSense(currentSign, bSign, thetaDeg) {
    if (currentSign === 0 || bSign === 0) return 0;
    var t = thetaDeg * Math.PI / 180;
    if (Math.abs(Math.sin(t)) < 1e-12) return 0;
    return (currentSign > 0 ? 1 : -1) * (bSign > 0 ? 1 : -1);
  }

  /** Torque on a current loop (coil): tau = N B I A sin(phi), where phi is the
      angle between the coil's normal and B. Max when the coil plane is
      parallel to B (phi = 90°), zero at phi = 0. */
  function motorTorque(turns, I, B, A, phiRad) {
    return turns * B * Math.abs(I) * A * Math.sin(phiRad);
  }

  /** Torque with a split-ring commutator: the current reverses every half
      turn, so the torque always acts in the rotation direction `dir`. */
  function commutatedTorque(turns, I, B, A, phiRad, dir) {
    return (dir >= 0 ? 1 : -1) * turns * B * Math.abs(I) * A * Math.abs(Math.sin(phiRad));
  }

  /** Advance a motor state {phi, omega, dir} by dt.
      I_rot = moment of inertia of the coil about its axis, c = damping
      constant (N·m·s/rad). Returns the same state object.
      The damping term is integrated IMPLICITLY (unconditionally stable for
      any dt); the drive torque is explicit. Steady state is unchanged:
      omega_ss = <tau_drive>/c. */
  function stepMotor(st, turns, I, B, A, Irot, c, dt) {
    if (!(Irot > 0)) return st;
    var tauDrive = commutatedTorque(turns, I, B, A, st.phi, st.dir);
    st.omega = (st.omega + (tauDrive / Irot) * dt) / (1 + (c * dt) / Irot);
    // keep the declared rotation direction honest
    if (st.dir > 0 && st.omega < 0) st.omega = 0;
    if (st.dir < 0 && st.omega > 0) st.omega = 0;
    st.phi += st.omega * dt;
    return st;
  }

  /** Magnetic flux through the rotating coil: Phi = B A cos(phi). */
  function coilFlux(B, A, phiRad) {
    return B * A * Math.cos(phiRad);
  }

  /** Steady-state angular speed of the commutated motor: the damping torque
      c*omega balances the average drive <tau> = dir*N*B*I*A*(2/pi). */
  function motorSteadyOmega(turns, I, B, A, c) {
    if (!(c > 0)) return Infinity;
    return (turns * B * Math.abs(I) * A * 2 / Math.PI) / c;
  }

  N.physics = N.physics || {};
  N.physics.forceCurrent = {
    wireForce: wireForce,
    wireForceSense: wireForceSense,
    motorTorque: motorTorque,
    commutatedTorque: commutatedTorque,
    stepMotor: stepMotor,
    coilFlux: coilFlux,
    motorSteadyOmega: motorSteadyOmega
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
