/* Nerdlyy — Projectile Motion physics module.
   PURE calculation code: no DOM, no THREE, no rendering. Unit-testable with Node
   (see test/projectile.test.js).

   MODEL & ASSUMPTIONS (disclosed on the lab page):
   - Uniform gravitational field, constant g directed along -y.
   - No air resistance, no wind, no spin (Magnus) effects.
   - The projectile is a point mass; launch point is (0, y0, 0).
   - Landing plane is the horizontal plane y = 0.
   - Analytic solutions are used everywhere (not numerical integration), so the
     3D positions, the graph, and every displayed number come from one model.

   Coordinates: x and z horizontal (z is depth), y is height (SI units:
   m, m/s, s, m/s^2). Heading phi is measured from +x toward +z (compass-like). */
(function (N) {
  'use strict';

  var DEG = Math.PI / 180;
  var G_EPS = 0.05;    // below this, treat gravity as "off"
  var V_EPS = 1e-9;

  /** Validate & normalise input parameters (clamps, sane ranges). */
  function normalize(p) {
    var v0 = Math.max(0, +p.v0 || 0);
    var theta = Math.min(90, Math.max(-10, +p.theta || 0));
    var phi = isFinite(+p.phi) ? +p.phi : 0;
    var g = Math.max(0, +p.g || 0);
    var y0 = Math.max(0, +p.y0 || 0);
    return { v0: v0, theta: theta, phi: phi, g: g, y0: y0 };
  }

  /** Launch velocity components for the given parameters. */
  function launch(p) {
    var th = p.theta * DEG, ph = p.phi * DEG;
    var vH = p.v0 * Math.cos(th);
    return {
      vx: vH * Math.cos(ph),
      vy: p.v0 * Math.sin(th),
      vz: vH * Math.sin(ph),
      vH: vH
    };
  }

  /** Position at time t (seconds) — analytic. */
  function positionAt(p, t) {
    var v = launch(p);
    return {
      x: v.vx * t,
      y: Math.max(0, p.y0 + v.vy * t - 0.5 * p.g * t * t),
      z: v.vz * t
    };
  }

  /** Velocity at time t — analytic. Acceleration is (0, -g, 0), constant. */
  function velocityAt(p, t) {
    var v = launch(p);
    return {
      vx: v.vx,
      vy: v.vy - p.g * t,
      vz: v.vz
    };
  }

  /**
   * Full flight analysis. Handles every edge case explicitly:
   *  - v0 = 0            -> pure drop (or immediate rest if y0 = 0)
   *  - theta = 90 deg    -> vertical shot, zero range
   *  - theta = 0, y0 = 0 -> never leaves the ground: tFlight = 0
   *  - g ~ 0             -> "no landing" (escape) unless already descending;
   *                         callers must cap the simulated time
   *  - y0 > 0            -> longer flight, larger range than level formula
   */
  function analyze(raw) {
    var p = normalize(raw);
    var v = launch(p);
    var out = {
      params: p,
      vx: v.vx, vy: v.vy, vz: v.vz, vH: v.vH,
      lands: true, reason: '',
      tFlight: 0, range: 0, xLand: 0, zLand: 0,
      maxHeight: p.y0, tApex: 0, xApex: 0, zApex: 0,
      degenerate: false
    };

    // Case 1: essentially no gravity.
    if (p.g < G_EPS) {
      if (v.vy < -V_EPS && p.y0 > 0) {
        // descending in a straight line; reaches y = 0 at t = -y0 / vy
        out.tFlight = -p.y0 / v.vy;
        out.maxHeight = p.y0; out.tApex = 0;
      } else if (p.v0 < V_EPS && p.y0 < V_EPS) {
        out.degenerate = true; out.reason = 'Nothing to launch: zero speed at ground level.';
      } else {
        out.lands = false;
        out.reason = 'Gravity is (near) zero — the projectile never returns to the ground.';
        out.tFlight = Infinity;
      }
    // Case 2: normal gravity — solve y(t) = 0 for the positive root.
    } else {
      var disc = v.vy * v.vy + 2 * p.g * p.y0;  // always >= 0 for y0 >= 0
      out.tFlight = (v.vy + Math.sqrt(disc)) / p.g;
      if (out.tFlight === 0) {
        out.degenerate = true;
        out.reason = p.v0 > 0
          ? 'Launch angle 0° from ground level — the projectile slides, it never flies. Raise the angle or the launch height.'
          : 'Nothing to launch: zero speed at ground level.';
      }
      out.maxHeight = v.vy > 0 ? p.y0 + (v.vy * v.vy) / (2 * p.g) : p.y0;
      out.tApex = v.vy > 0 ? v.vy / p.g : 0;
    }

    if (out.lands && isFinite(out.tFlight)) {
      var land = positionAt(p, out.tFlight);
      out.xLand = land.x; out.zLand = land.z;
      out.range = Math.sqrt(land.x * land.x + land.z * land.z);
      var apex = positionAt(p, out.tApex);
      out.xApex = apex.x; out.zApex = apex.z;
    }
    return out;
  }

  /**
   * Trajectory samples for drawing (graph & 3D line).
   * If the flight never lands, samples up to maxT seconds instead.
   */
  function sampleTrajectory(raw, n, maxT) {
    var p = normalize(raw);
    var a = analyze(p);
    var count = Math.max(2, n || 60);
    var tEnd = a.lands && isFinite(a.tFlight) ? a.tFlight : (maxT || 30);
    var pts = [];
    for (var i = 0; i < count; i++) {
      var t = tEnd * i / (count - 1);
      var pos = positionAt(p, t);
      pts.push({ t: t, x: pos.x, y: pos.y, z: pos.z });
    }
    if (a.lands && isFinite(a.tFlight)) {
      // guarantee the exact landing point is the last sample
      var last = pts[pts.length - 1];
      last.x = a.xLand; last.y = 0; last.z = a.zLand; last.t = a.tFlight;
    }
    return { points: pts, analysis: a };
  }

  /** Horizontal distance along the flight for the height-vs-distance graph. */
  function horizDistance(p, t) {
    var pos = positionAt(p, t);
    return Math.sqrt(pos.x * pos.x + pos.z * pos.z);
  }

  N.physics = N.physics || {};
  N.physics.projectile = {
    normalize: normalize,
    launch: launch,
    positionAt: positionAt,
    velocityAt: velocityAt,
    analyze: analyze,
    sampleTrajectory: sampleTrajectory,
    horizDistance: horizDistance
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
