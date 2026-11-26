/* Nerdlyy — electric field engine (pure). ONE engine, TWO lab pages:
   labs/efield.html (mode 'field': draggable charges, field-vector grid,
   test-charge launcher) and labs/field-superposition.html (mode
   'superposition': three charges, per-charge contributions, neutral point).
   E = k q / r^2 away from positive charge, superposition as a vector sum,
   dipole on-axis formula, neutral-point search and test-charge dynamics
   a = qE/m. SI units (N/C). No DOM, no canvas — Node-testable. */
(function (N) {
  'use strict';

  var K = 8.99e9;        // N m^2 / C^2
  var RMIN = 1e-3;       // m, guard radius around a point charge (1 mm)

  /** Field vector of one point charge q at (sx, sy), evaluated at (x, y):
      E = k q / r^2 in the direction away from a positive charge.
      Returns {x, y, mag} in N/C; zero inside the guard radius. */
  function fieldOfCharge(q, sx, sy, x, y) {
    var dx = x - sx, dy = y - sy;
    var r2 = dx * dx + dy * dy;
    if (r2 < RMIN * RMIN) return { x: 0, y: 0, mag: 0 };
    var r = Math.sqrt(r2);
    var e = K * q / (r2 * r);
    return { x: e * dx, y: e * dy, mag: Math.abs(K * q / r2) };
  }

  /** Net field at (x, y) from charges [{q, x, y}, ...] — the vector sum.
      With wantContributions, also return each individual term. */
  function fieldAt(charges, x, y, wantContributions) {
    var ex = 0, ey = 0, contrib = [];
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i];
      var e = fieldOfCharge(c.q, c.x, c.y, x, y);
      ex += e.x; ey += e.y;
      contrib.push({ x: e.x, y: e.y, mag: Math.hypot(e.x, e.y) });
    }
    var out = { x: ex, y: ey, mag: Math.hypot(ex, ey) };
    if (wantContributions) out.contributions = contrib;
    return out;
  }

  /** Exact on-axis field of a dipole: +q at x = -d/2, -q at x = +d/2.
      On the axis (|x| > d/2) the field is parallel to the dipole moment
      p = qd(-x-hat) (pointing from the -q at +d/2 toward the +q at -d/2),
      so E_x = -k q [1/(|x|-d/2)^2 - 1/(|x|+d/2)^2] on BOTH sides of the
      dipole; for |x| >> d this approaches -2 k q d / |x|^3.
      Returns the signed x-component E_x. */
  function dipoleOnAxis(q, d, x) {
    if (!(d > 0) || Math.abs(x) <= d / 2) return 0;
    var ax = Math.abs(x);
    var near = ax - d / 2, far = ax + d / 2;
    var mag = K * q * (1 / (near * near) - 1 / (far * far));
    return -mag;   // E_x < 0 on both sides for q > 0 (E parallel to p)
  }

  /** Search the box [x0,y0]-[x1,y1] for the point of weakest field
      (the neutral point). Coarse grid scan, then Newton refinement
      (solve E_x = E_y = 0) from a seed grid, with every evaluated point
      scored. Points within a few guard radii of a charge are ignored
      (the field engine reports 0 there by convention, not physics).
      Returns {x, y, mag} of the best candidate found. */
  function neutralPoint(charges, x0, y0, x1, y1, res) {
    var best = null;
    function nearCharge(x, y) {
      for (var i = 0; i < charges.length; i++) {
        if (Math.hypot(x - charges[i].x, y - charges[i].y) < 3 * RMIN) return true;
      }
      return false;
    }
    function consider(x, y) {
      if (x < x0 || x > x1 || y < y0 || y > y1) return;
      if (nearCharge(x, y)) return;
      var e = fieldAt(charges, x, y);
      if (!isFinite(e.mag)) return;
      if (!best || e.mag < best.mag) best = { x: x, y: y, mag: e.mag };
    }
    var n = Math.max(4, res || 40);
    var i, j;
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= n; j++) {
        consider(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n);
      }
    }
    // Newton on the vector field E(x, y) = 0 from a coarse seed grid
    var seeds = [], m = 10;
    for (i = 0; i <= m; i++) {
      for (j = 0; j <= m; j++) {
        seeds.push({ x: x0 + (x1 - x0) * i / m, y: y0 + (y1 - y0) * j / m });
      }
    }
    for (i = 0; i < charges.length; i++) {
      for (j = i + 1; j < charges.length; j++) {
        seeds.push({ x: (charges[i].x + charges[j].x) / 2, y: (charges[i].y + charges[j].y) / 2 });
      }
    }
    var h = 1e-3, maxStep = Math.max(x1 - x0, y1 - y0) / 2;
    seeds.forEach(function (s) {
      var x = s.x, y = s.y;
      for (var it = 0; it < 30; it++) {
        consider(x, y);
        var exy = fieldAt(charges, x, y);
        if (exy.mag < 1e-9) break;
        var exx = fieldAt(charges, x + h, y), exy2 = fieldAt(charges, x, y + h);
        var jxx = (exx.x - exy.x) / h, jxy = (exy2.x - exy.x) / h;
        var jyx = (exx.y - exy.y) / h, jyy = (exy2.y - exy.y) / h;
        var det = jxx * jyy - jxy * jyx;
        if (!isFinite(det) || Math.abs(det) < 1e-30) break;
        var dx = -(jyy * exy.x - jxy * exy.y) / det;
        var dy = -(-jyx * exy.x + jxx * exy.y) / det;
        if (!isFinite(dx) || !isFinite(dy)) break;
        var dl = Math.hypot(dx, dy);
        if (dl > maxStep) { dx *= maxStep / dl; dy *= maxStep / dl; }
        x += dx; y += dy;
        if (x < x0 || x > x1 || y < y0 || y > y1) break;
      }
      consider(x, y);
    });
    if (!best) best = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, mag: Infinity };
    return best;
  }

  /** Advance a test charge one small time step under a = q E / m.
      state: {x, y, vx, vy, q, m}; uses semi-implicit Euler on the current
      field. Returns a NEW state (pure). */
  function stepTestCharge(state, charges, dt) {
    var e = fieldAt(charges, state.x, state.y);
    var m = state.m > 0 ? state.m : 1;
    var ax = state.q * e.x / m, ay = state.q * e.y / m;
    var vx = state.vx + ax * dt, vy = state.vy + ay * dt;
    return {
      x: state.x + vx * dt, y: state.y + vy * dt,
      vx: vx, vy: vy, q: state.q, m: m
    };
  }

  N.physics = N.physics || {};
  N.physics.efield = {
    K: K, RMIN: RMIN,
    fieldOfCharge: fieldOfCharge,
    fieldAt: fieldAt,
    dipoleOnAxis: dipoleOnAxis,
    neutralPoint: neutralPoint,
    stepTestCharge: stepTestCharge
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
