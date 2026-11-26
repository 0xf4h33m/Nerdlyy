/* Nerdlyy — magnetic field sources (pure physics, Chapter 10).
   Sources: long straight wire (B = mu0 I / 2 pi r), circular loop and
   solenoid (Biot–Savart superposition, on-axis checks against the exact
   closed forms mu0 I/2R and mu0 n I), and a bar magnet (Coulomb pole model,
   B = mu0 p / 4 pi r^2). All fields are evaluated in the plane of the page;
   the wire and the loop/solenoid cross-sections are drawn perpendicular to
   that plane. Idealised: thin wires, infinitely long straight wire, long
   solenoid approximated by superposed loops. */
(function (N) {
  'use strict';

  var MU0 = 4 * Math.PI * 1e-7;          // T·m/A
  var K_MU0_4PI = 1e-7;                  // mu0/4pi

  /* ---------- long straight wire ---------- */

  /** Field magnitude of an infinitely long straight wire: B = mu0 I / (2 pi r). */
  function wireField(I, r) {
    if (!(r > 0) || !isFinite(I)) return 0;
    return MU0 * I / (2 * Math.PI * r);
  }

  /** In-plane field {x, y} of a wire perpendicular to the page at (xw, yw),
      current out of the page when I > 0. B circles the wire (right-hand rule). */
  function wireFieldAt(I, xw, yw, x, y) {
    var dx = x - xw, dy = y - yw;
    var r2 = dx * dx + dy * dy;
    if (r2 < 1e-12 || !isFinite(I)) return { x: 0, y: 0, mag: 0 };
    var r = Math.sqrt(r2);
    var B = MU0 * I / (2 * Math.PI * r);
    // phi-hat = (-sin phi, cos phi) = (-dy/r, dx/r) for current along +z
    return { x: -B * dy / r, y: B * dx / r, mag: Math.abs(B) };
  }

  /* ---------- circular loop (Biot–Savart, numeric) ---------- */

  /** Exact on-axis field of a circular loop radius R: B = mu0 I R^2 / (2(R^2+z^2)^{3/2}). */
  function loopAxisField(I, R, z) {
    if (!(R > 0)) return 0;
    return MU0 * I * R * R / (2 * Math.pow(R * R + z * z, 1.5));
  }

  /** In-plane field {x, y} at page point (x, y) of a loop whose axis lies
      along x, centred at (xc, yc), radius R, current circulating so that the
      field inside the loop points along +x when I > 0.
      Numeric Biot–Savart over `segs` straight elements (segs = 32 default). */
  function loopFieldAt(I, R, xc, yc, x, y, segs) {
    segs = segs || 32;
    if (!(R > 0) || !isFinite(I)) return { x: 0, y: 0, mag: 0 };
    var Bx = 0, By = 0;
    var C = MU0 * I / (4 * Math.PI);
    for (var k = 0; k < segs; k++) {
      var p1 = k * 2 * Math.PI / segs, p2 = (k + 1) * 2 * Math.PI / segs;
      // element on the ring (axis = x): p(phi) = (0, R cos, R sin), dl = (0, -sin, cos) R dphi
      var y1 = yc + R * Math.cos(p1), z1 = R * Math.sin(p1);
      var y2 = yc + R * Math.cos(p2), z2 = R * Math.sin(p2);
      var dlx = 0, dly = (y2 - y1), dlz = (z2 - z1);    // chord ~ arc, CCW for +x moment
      // field point is in the ring's z = 0 plane (the page)
      var rx = (x - xc), ry = (y - y1), rz = (0 - z1);
      var r2 = rx * rx + ry * ry + rz * rz;
      if (r2 < 1e-14) continue;
      // cross product dl x r
      var cx = dly * rz - dlz * ry;
      var cy = dlz * rx - dlx * rz;
      var cz = dlx * ry - dly * rx;
      var f = C / (r2 * Math.sqrt(r2));
      Bx += cx * f; By += cy * f;
    }
    return { x: Bx, y: By, mag: Math.hypot(Bx, By) };
  }

  /* ---------- solenoid ---------- */

  /** Centre field of a long solenoid: B = mu0 n I (n = turns per metre). */
  function solenoidField(I, n) {
    if (!isFinite(I) || !isFinite(n)) return 0;
    return MU0 * n * I;
  }

  /** On-axis field of a FINITE solenoid (length L, radius R, turn density n)
      at axial distance x from its centre: B = (mu0 n I / 2)(cos a1 + cos a2),
      where the angles are subtended by the two ends. */
  function solenoidAxis(I, n, L, R, x) {
    if (!(L > 0) || !(R > 0)) return 0;
    var a = L / 2;
    var t1 = x + a, t2 = x - a;
    var cos1 = t1 / Math.sqrt(R * R + t1 * t1);
    var cos2 = -t2 / Math.sqrt(R * R + t2 * t2);
    return MU0 * n * I / 2 * (cos1 + cos2);
  }

  /** In-plane field of a finite solenoid drawn as `macro` macro-loops along
      the axis (each macro-loop carries the current of n*L/macro real turns).
      Axis along x, centred at (xc, yc). */
  function solenoidFieldAt(I, n, L, R, xc, yc, x, y, macro, segs) {
    macro = macro || 40; segs = segs || 16;
    if (!(L > 0) || !(R > 0) || !(n > 0)) return { x: 0, y: 0, mag: 0 };
    var turnsPerMacro = n * L / macro;
    var Bx = 0, By = 0;
    for (var i = 0; i < macro; i++) {
      var xl = xc - L / 2 + (i + 0.5) * L / macro;
      var b = loopFieldAt(I * turnsPerMacro, R, xl, yc, x, y, segs);
      Bx += b.x; By += b.y;
    }
    return { x: Bx, y: By, mag: Math.hypot(Bx, By) };
  }

  /* ---------- bar magnet (Coulomb pole model) ---------- */

  /** Field magnitude of a single pole (strength p in A·m) at distance d. */
  function poleField(p, d) {
    if (!(d > 0)) return 0;
    return K_MU0_4PI * Math.abs(p) / (d * d);
  }

  /** In-plane field of a bar magnet: N pole (+p) at (xn, yn), S pole (−p) at
      (xs, ys). Field lines leave N and enter S (monopole model — a standard
      simplification for sketching bar-magnet fields). */
  function magnetFieldAt(p, xn, yn, xs, ys, x, y) {
    var bx = 0, by = 0, i;
    var poles = [[p, xn, yn], [-p, xs, ys]];
    for (i = 0; i < 2; i++) {
      var q = poles[i][0];
      var dx = x - poles[i][1], dy = y - poles[i][2];
      var r2 = dx * dx + dy * dy;
      if (r2 < 1e-12) continue;
      var r = Math.sqrt(r2);
      var B = K_MU0_4PI * q / (r2 * r);   // magnitude with direction along r (q<0 flips)
      bx += B * dx; by += B * dy;
    }
    return { x: bx, y: by, mag: Math.hypot(bx, by) };
  }

  /* ---------- generic dispatch used by the lab ---------- */

  /** Field at (x, y) for a source descriptor:
      { kind: 'wire'|'loop'|'solenoid'|'magnet', I, x, y, R, n, L, p, len } */
  function fieldAt(src, x, y) {
    if (!src) return { x: 0, y: 0, mag: 0 };
    switch (src.kind) {
      case 'wire':      return wireFieldAt(src.I, src.x, src.y, x, y);
      case 'loop':      return loopFieldAt(src.I, src.R, src.x, src.y, x, y, 36);
      case 'solenoid':  return solenoidFieldAt(src.I, src.n, src.L, src.R, src.x, src.y, x, y, 36, 14);
      case 'magnet':    return magnetFieldAt(src.p, src.x + src.len / 2, src.y, src.x - src.len / 2, src.y, x, y);
      default:          return { x: 0, y: 0, mag: 0 };
    }
  }

  /** Trace a field line from a seed point by RK2 steps along the unit field
      vector. Returns an array of {x, y} points (length maxSteps*step pixels
      are in world units). */
  function traceLine(src, x0, y0, step, maxSteps, dir) {
    dir = dir || 1;
    var pts = [{ x: x0, y: y0 }], x = x0, y = y0, i;
    for (i = 0; i < maxSteps; i++) {
      var b1 = fieldAt(src, x, y);
      var m = b1.mag;
      if (!(m > 0)) break;
      var mx = x + dir * step * 0.5 * b1.x / m, my = y + dir * step * 0.5 * b1.y / m;
      var b2 = fieldAt(src, mx, my);
      var m2 = b2.mag;
      if (!(m2 > 0)) break;
      x += dir * step * b2.x / m2; y += dir * step * b2.y / m2;
      pts.push({ x: x, y: y });
    }
    return pts;
  }

  N.physics = N.physics || {};
  N.physics.bfield = {
    MU0: MU0,
    wireField: wireField,
    wireFieldAt: wireFieldAt,
    loopAxisField: loopAxisField,
    loopFieldAt: loopFieldAt,
    solenoidField: solenoidField,
    solenoidAxis: solenoidAxis,
    solenoidFieldAt: solenoidFieldAt,
    poleField: poleField,
    magnetFieldAt: magnetFieldAt,
    fieldAt: fieldAt,
    traceLine: traceLine
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
