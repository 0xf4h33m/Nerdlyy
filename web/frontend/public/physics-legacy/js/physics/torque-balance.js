/* Nerdlyy — torque balance physics (pure): τ = rF sin θ, signed torques of
   hanging masses about a pivot, second condition of equilibrium, the unknown-
   mass solver, and the beam tilt dynamics. No DOM/canvas. */
(function (N) {
  'use strict';
  var G0 = 9.8;
  var D2R = Math.PI / 180;

  /** Torque magnitude of a force F at distance r from the axis, theta the
      angle between force and radius line (degrees, 90 = perpendicular). */
  function torque(r, F, thetaDeg) {
    var th = thetaDeg == null ? 90 : thetaDeg;
    return r * F * Math.sin(th * D2R);
  }

  /** Lever arm (perpendicular distance from axis to line of action). */
  function leverArm(r, thetaDeg) {
    var th = thetaDeg == null ? 90 : thetaDeg;
    return r * Math.sin(th * D2R);
  }

  /** Signed torque of a hanging mass about the pivot. r is the position
      relative to the pivot in metres (positive = right of pivot).
      Convention: anticlockwise positive, so a left-side mass gives +, right-side −. */
  function massTorque(m, r, g) {
    return -r * m * (g || G0);
  }

  /** Net torque of a list of hanging masses [{m, r}] about the pivot (N·m). */
  function netTorque(masses, g) {
    var gg = g || G0, sum = 0;
    for (var i = 0; i < masses.length; i++) {
      if (masses[i].m > 0) sum += massTorque(masses[i].m, masses[i].r, gg);
    }
    return sum;
  }

  /** Second condition of equilibrium: |Στ| below tolerance. */
  function isBalanced(net, tol) {
    return Math.abs(net) <= (tol == null ? 1e-9 : tol);
  }

  /** Mass that must hang at signed position r (m) to zero the net torque of
      the other masses:  m = Στ_others / (r g).  Sign of r picks the side. */
  function balanceMass(masses, r, g) {
    var gg = g || G0;
    if (r === 0) return NaN;
    return netTorque(masses, gg) / (r * gg);
  }

  /** Moment of inertia of the loaded beam about the pivot:
      uniform beam (mass beamM, length beamL in m) + point masses at r. */
  function beamInertia(masses, beamM, beamL) {
    var I = (beamM * beamL * beamL) / 12;
    for (var i = 0; i < masses.length; i++) {
      if (masses[i].m > 0) I += masses[i].m * masses[i].r * masses[i].r;
    }
    return I;
  }

  /** Advance the beam tilt one step (semi-implicit Euler).
      state = {theta, omega}; net in N·m; I in kg·m²; maxAngle caps the tilt
      (end stops, inelastic: omega zeroed at the stop). Returns the state. */
  function stepTilt(state, net, I, dt, maxAngle) {
    var alpha = I > 0 ? net / I : 0;
    state.omega += alpha * dt;
    state.theta += state.omega * dt;
    var cap = maxAngle == null ? 0.42 : maxAngle;
    if (state.theta > cap) { state.theta = cap; if (state.omega > 0) state.omega = 0; }
    if (state.theta < -cap) { state.theta = -cap; if (state.omega < 0) state.omega = 0; }
    return state;
  }

  N.physics = N.physics || {};
  N.physics.torqueBalance = {
    G: G0,
    torque: torque,
    leverArm: leverArm,
    massTorque: massTorque,
    netTorque: netTorque,
    isBalanced: isBalanced,
    balanceMass: balanceMass,
    beamInertia: beamInertia,
    stepTilt: stepTilt
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
