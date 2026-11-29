/* Nerdlyy — Gyroscope in 3D: steady precession of a spinning wheel.
   Analytic model (rendering-free; used by labs/gyro-3d.html and tests).

   Setup: a disc rotor of mass m and radius R spins at rate ω about a light
   axle; the axle is horizontal, supported at one end (a pivot) at distance d
   from the rotor's centre. Gravity produces a torque τ = m g d about the
   pivot, perpendicular to the axle — so the angular momentum vector does not
   tip down; it swings sideways: steady precession at

     Ω = τ / L = m g d / (I ω) = 2 g d / (R² ω)     (disc: I = ½ m R²)

   Note the mass cancels — a heavy wheel and a light one with the same shape
   and spin precess at the same rate. Validity is honest: this steady-precession
   formula assumes ω >> Ω; at low spin the motion is dominated by nutation
   (wobble) and the real wheel simply falls — the analysis reports that.

   Angles at time t: precession angle φ(t) = Ω t about the vertical through
   the pivot; the tilt is held constant; the rotor spins ψ(t) = ω t about its
   own axle. */
(function (N) {
  'use strict';
  var P = N.physics = N.physics || {};
  var G = 9.81;

  var gyro3d = {
    G: G,

    analyze: function (params) {
      var m = params.massKg, R = params.radiusCm / 100, d = params.axleCm / 100;
      var rpm = params.spinRpm;
      var tilt = (params.tiltDeg == null ? 4 : params.tiltDeg) * Math.PI / 180;
      var out = { ok: true, reason: '', degenerate: false };
      if (!(m > 0) || !(R > 0) || !(d > 0)) {
        out.ok = false; out.degenerate = true;
        out.reason = 'Mass, rotor radius and axle length must all be positive.';
        return out;
      }
      if (!isFinite(rpm) || rpm < 0) {
        out.ok = false; out.degenerate = true;
        out.reason = 'Spin rate must be a non-negative number.';
        return out;
      }
      var I = 0.5 * m * R * R;          // disc rotor about its symmetry axis
      var omega = rpm * 2 * Math.PI / 60;
      out.inertia = I;
      out.spin = omega;                 // rad/s
      out.axleLength = d;
      out.tilt = tilt;
      out.torque = m * G * Math.sin(tilt) * d;   // gravity torque about the pivot
      if (omega === 0) {
        out.degenerate = true;
        out.reason = 'ω = 0: a non-spinning wheel has no angular momentum to redirect — it just tips over and falls.';
        out.precession = null; out.angularMomentum = null;
        return out;
      }
      out.angularMomentum = I * omega;  // kg m²/s
      out.precession = out.torque / out.angularMomentum; // rad/s
      out.precessionRpm = out.precession * 60 / (2 * Math.PI);
      out.precessionPeriod = 2 * Math.PI / out.precession; // s per full swing
      out.massIndependent = true;
      out.steady = omega > 4 * out.precession;
      if (!out.steady) {
        out.reason = 'Slow-spin regime: Ω = ' + out.precession.toFixed(2) + ' rad/s is not much smaller than ω = ' +
          omega.toFixed(2) + ' rad/s, so real motion would wobble (nutation) heavily — the steady-precession number is only indicative.';
      }
      return out;
    },

    /* Precession angle (rad about vertical) after t seconds. */
    precessionAt: function (params, t) {
      var A = gyro3d.analyze(params);
      if (!A.ok || A.precession == null) return 0;
      return A.precession * t;
    },

    /* Full pose at time t for the 3D scene:
       phi — precession about vertical, psi — rotor spin about its axle. */
    poseAt: function (params, t) {
      var A = gyro3d.analyze(params);
      return {
        phi: A.ok && A.precession != null ? A.precession * t : 0,
        psi: A.ok ? A.spin * t : 0,
        tilt: A.ok ? A.tilt : 0
      };
    }
  };

  P.gyro3d = gyro3d;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
