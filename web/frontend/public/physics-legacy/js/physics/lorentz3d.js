/* Nerdlyy — Lorentz force in 3D: charged particle in a uniform magnetic field.
   Analytic helix model (rendering-free; used by labs/lorentz-3d.html and tests).

   Frame: B points along +z. The particle starts at the origin with speed v0
   at angle α from B (α = 90° → pure circle, α = 0° → straight line).
     v⊥ = v0 sin α (circles in the xy-plane),  v∥ = v0 cos α (drifts along z)
     radius r = m v⊥ / (|q| B),  gyrofrequency ω = |q| B / m,
     period T = 2π m / (|q| B),  pitch (z gain per turn) = v∥ T.

   The turning direction follows the sign of q: for q > 0 the particle first
   curves toward −y (F = qv×B with v = +x, B = +z gives F = −ŷ), for q < 0
   toward +y. All returned quantities are SI: metres, seconds, Tesla, kg, C. */
(function (N) {
  'use strict';
  var P = N.physics = N.physics || {};

  var lorentz3d = {
    CHARGE_E: 1.602176634e-19,   // C, exact (2019 SI)
    MASS_E: 9.1093837015e-31,    // kg
    MASS_P: 1.67262192369e-27,   // kg

    /* Full analysis. Returns { ok, reason, degenerate, vPerp, vPar, radius,
       omega, period, pitch, turns, turning } — radius/period/pitch are null
       when the motion is a straight line (no circle exists). */
    analyze: function (params) {
      var q = params.q, m = params.m, v0 = params.speed, B = params.bField;
      var a = (params.angleDeg || 0) * Math.PI / 180;
      var out = {
        ok: true, reason: '', degenerate: false,
        vPerp: v0 * Math.sin(a), vPar: v0 * Math.cos(a),
        radius: null, omega: null, period: null, pitch: null,
        turns: null, turning: null
      };
      if (!(m > 0)) { out.ok = false; out.degenerate = true; out.reason = 'Mass must be positive.'; return out; }
      if (v0 < 0 || !isFinite(v0)) { out.ok = false; out.degenerate = true; out.reason = 'Speed must be a finite non-negative number.'; return out; }
      if (B < 0 || !isFinite(B)) { out.ok = false; out.degenerate = true; out.reason = 'Field strength must be a finite non-negative number.'; return out; }
      if (q === 0) {
        out.degenerate = true; out.reason = 'q = 0: no magnetic force acts, so the particle moves in a straight line at constant speed.';
        return out;
      }
      if (B === 0) {
        out.degenerate = true; out.reason = 'B = 0: no magnetic force acts, so the particle moves in a straight line at constant speed.';
        return out;
      }
      var qabs = Math.abs(q);
      out.turning = q > 0 ? -1 : 1;              // initial y-direction of curvature
      out.omega = qabs * B / m;                  // rad/s (magnitude)
      if (out.vPerp === 0) {
        out.degenerate = true;
        out.reason = 'v is parallel to B: the magnetic force is zero (sin α = 0), so the particle moves in a straight line along the field.';
        return out;
      }
      out.radius = m * out.vPerp / qabs / B;     // metres
      out.period = 2 * Math.PI / out.omega;      // seconds (independent of speed!)
      out.pitch = out.vPar * out.period;         // metres per turn
      out.turns = out.pitch === 0 ? Infinity : null;
      return out;
    },

    /* Position at time t (seconds). Straight-line cases still resolve. */
    positionAt: function (params, t) {
      var A = lorentz3d.analyze(params);
      var s = params.q >= 0 ? -1 : 1;
      if (A.radius == null) {
        // straight line: v∥ along z, plus v⊥ carried in +x when B is absent/zero
        var vPerp = A.vPerp, vPar = A.vPar;
        if (params.q === 0 || params.bField === 0) {
          var ang = (params.angleDeg || 0) * Math.PI / 180;
          return { x: params.speed * Math.sin(ang) * t, y: 0, z: params.speed * Math.cos(ang) * t };
        }
        return { x: vPerp * t, y: 0, z: vPar * t };
      }
      var phi = A.omega * t, r = A.radius;
      return { x: r * Math.sin(phi), y: s * r * (1 - Math.cos(phi)), z: A.vPar * t };
    },

    /* Velocity components at time t. */
    velocityAt: function (params, t) {
      var A = lorentz3d.analyze(params);
      var s = params.q >= 0 ? -1 : 1;
      if (A.radius == null) {
        if (params.q === 0 || params.bField === 0) {
          var ang = (params.angleDeg || 0) * Math.PI / 180;
          return { vx: params.speed * Math.sin(ang), vy: 0, vz: params.speed * Math.cos(ang) };
        }
        return { vx: A.vPerp, vy: 0, vz: A.vPar };
      }
      var phi = A.omega * t;
      return { vx: A.radius * A.omega * Math.cos(phi), vy: s * A.radius * A.omega * Math.sin(phi), vz: A.vPar };
    },

    /* Sample the helix for plotting/paths: n points over `turnsShown` turns. */
    samplePath: function (params, turnsShown, n) {
      var A = lorentz3d.analyze(params);
      var pts = [];
      if (!A.ok) return pts;
      var tEnd = (A.period != null) ? A.period * turnsShown : 10 / Math.max(1e-9, Math.abs(params.speed) || 1);
      if (A.radius == null) tEnd = 10; // straight segment
      n = n || 240;
      for (var i = 0; i <= n; i++) pts.push(lorentz3d.positionAt(params, tEnd * i / n));
      return pts;
    }
  };

  P.lorentz3d = lorentz3d;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
