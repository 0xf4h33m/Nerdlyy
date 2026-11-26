/* Nerdlyy — Gauss's law physics (pure).
   Electric flux through ANY closed surface: Phi = q_enclosed / eps0 —
   charges inside count in full, charges outside contribute exactly zero.
   Closed surfaces supported: sphere (radius R), cube (side a) and a blob
   (wobbly but convex-ish, radius R with a fixed sinusoidal ripple).
   Symmetric solutions: E(r) of a charged conducting sphere (kQ/r^2
   outside, zero inside) and of a uniformly charged INSULATING sphere
   (kQ r / R^3 inside). eps0 = 8.854e-12 C^2/(N m^2). No DOM, no canvas
   — Node-testable. */
(function (N) {
  'use strict';

  var EPS0 = 8.854e-12;  // permittivity of free space, C^2 / (N m^2)
  var K = 8.99e9;        // = 1/(4 pi eps0), N m^2 / C^2

  /** Gauss's law: flux through any closed surface. */
  function flux(qEnclosed) {
    return qEnclosed / EPS0;
  }

  /** Blob boundary radius at polar angle theta (fixed wobble, 2D surface). */
  function blobRadius(theta) {
    return 1 + 0.22 * Math.sin(3 * theta + 0.9) + 0.10 * Math.cos(2 * theta - 0.4);
  }

  /** Is the point (x, y) inside the closed surface?
      surface = {type:'sphere', R} | {type:'cube', a} | {type:'blob', R}
      (all centred on the origin, in metres). */
  function pointInside(surface, x, y) {
    if (!surface) return false;
    if (surface.type === 'cube') {
      var h = surface.a / 2;
      return Math.abs(x) <= h && Math.abs(y) <= h;
    }
    var r = Math.hypot(x, y);
    if (surface.type === 'blob') {
      var theta = Math.atan2(y, x);
      return r <= surface.R * blobRadius(theta);
    }
    return r <= surface.R;    // sphere
  }

  /** Total charge enclosed by the surface: sum of the q of every charge
      [{q, x, y}, ...] that lies inside. */
  function enclosedCharge(charges, surface) {
    var s = 0;
    for (var i = 0; i < charges.length; i++) {
      var c = charges[i];
      if (pointInside(surface, c.x, c.y)) s += c.q;
    }
    return s;
  }

  /** Flux through the closed surface due to all charges (Gauss's law:
      outside charges cancel pairwise, inside charges count in full). */
  function fluxThrough(charges, surface) {
    return flux(enclosedCharge(charges, surface));
  }

  /** Field of a charged CONDUCTING sphere of radius R carrying Q:
      E = kQ/r^2 outside, exactly ZERO inside (all charge resides on the
      surface; a Gaussian sphere inside encloses no charge). */
  function conductorSphereField(r, Q, R) {
    if (!(r > 0) || !(R > 0)) return 0;
    if (r >= R) return K * Math.abs(Q) / (r * r);
    return 0;
  }

  /** Field of a uniformly charged INSULATING sphere of radius R carrying
      Q: outside E = kQ/r^2; inside the enclosed charge grows as r^3 so
      E = kQ r / R^3, rising LINEARLY from zero at the centre. */
  function insulatorSphereField(r, Q, R) {
    if (!(r > 0) || !(R > 0)) return 0;
    if (r >= R) return K * Math.abs(Q) / (r * r);
    return K * Math.abs(Q) * r / (R * R * R);
  }

  /** Field at radius r for the chosen sphere model
      ('conductor' | 'insulator'). */
  function sphereField(r, Q, R, type) {
    return type === 'insulator' ? insulatorSphereField(r, Q, R) : conductorSphereField(r, Q, R);
  }

  /** Sample E(r) from 0 to rMax for the graph: [{r, E}, ...], n points. */
  function sphereFieldProfile(Q, R, type, rMax, n) {
    var pts = [], nx = Math.max(2, n | 0);
    for (var i = 1; i <= nx; i++) {
      var r = rMax * i / nx;
      pts.push({ r: r, e: sphereField(r, Q, R, type) });
    }
    return pts;
  }

  N.physics = N.physics || {};
  N.physics.gauss = {
    EPS0: EPS0, K: K,
    flux: flux,
    blobRadius: blobRadius,
    pointInside: pointInside,
    enclosedCharge: enclosedCharge,
    fluxThrough: fluxThrough,
    conductorSphereField: conductorSphereField,
    insulatorSphereField: insulatorSphereField,
    sphereField: sphereField,
    sphereFieldProfile: sphereFieldProfile
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
