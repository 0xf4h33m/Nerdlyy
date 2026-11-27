/* Nerdlyy — vector algebra engine (pure, Node-testable).
   Shared by the three Chapter 2 vector labs (addition / components / products),
   selected via window.LAB_CONFIG = { mode: 'add' | 'components' | 'products' }.
   Conventions: a vector is {x, y} in a right-handed xy frame (+x east, +y north).
   Angles are in degrees, measured counter-clockwise from +x, reported in [0, 360).
   No DOM, no canvas — rendering lives in js/labs/vectors.js. */
(function (N) {
  'use strict';

  var DEG = 180 / Math.PI;
  var EPS = 1e-9;

  /** Polar -> components. mag in the vector's unit, deg CCW from +x. */
  function fromPolar(mag, deg) {
    var r = deg / DEG;
    return { x: mag * Math.cos(r), y: mag * Math.sin(r) };
  }

  /** Magnitude (hypotenuse), always >= 0. */
  function mag(v) { return Math.hypot(v.x, v.y); }

  /** Direction in degrees CCW from +x, in [0, 360). Zero vector -> 0 deg. */
  function angleOf(v) {
    if (mag(v) < EPS) return 0;
    return (Math.atan2(v.y, v.x) * DEG + 360) % 360;
  }

  function toPolar(v) { return { mag: mag(v), deg: angleOf(v) }; }

  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }

  /** Sum of an array of vectors (empty -> zero vector). */
  function addAll(list) {
    var s = { x: 0, y: 0 };
    (list || []).forEach(function (v) { s.x += v.x; s.y += v.y; });
    return s;
  }

  /** Scalar (dot) product: A.B = Ax*Bx + Ay*By = |A||B| cos(theta). */
  function dot(a, b) { return a.x * b.x + a.y * b.y; }

  /** z-component of the vector (cross) product of 2D vectors embedded in 3D:
      (A x B)_z = Ax*By - Ay*Bx. Sign gives the right-hand-rule direction. */
  function crossZ(a, b) { return a.x * b.y - a.y * b.x; }

  /** 'out' when A x B points out of the screen (+z), 'into' when it points in (-z). */
  function crossDir(a, b) { return crossZ(a, b) >= 0 ? 'out' : 'into'; }

  /** Cross-product magnitude |A x B| = |A||B| sin(theta) (area of the parallelogram). */
  function crossMag(a, b) { return Math.abs(crossZ(a, b)); }

  /** Scalar projection of a onto b: (A.B)/|B|. Zero when b is zero (guarded). */
  function scalarProjection(a, b) {
    var m = mag(b);
    if (m < EPS) return 0;
    return dot(a, b) / m;
  }

  /** Unsigned angle between a and b in degrees [0, 180]. 0 if either is zero. */
  function angleBetween(a, b) {
    var ma = mag(a), mb = mag(b);
    if (ma < EPS || mb < EPS) return 0;
    var c = dot(a, b) / (ma * mb);
    c = Math.max(-1, Math.min(1, c));
    return Math.acos(c) * DEG;
  }

  function unit(v) {
    var m = mag(v);
    if (m < EPS) return { x: 0, y: 0 };
    return { x: v.x / m, y: v.y / m };
  }

  /** Perpendicularity test: A.B = 0 <=> A perpendicular B (for non-zero vectors). */
  function isPerpendicular(a, b) { return Math.abs(dot(a, b)) < 1e-9; }

  /**
   * Resultant of a list of polar vectors (mode 'add'):
   * returns component arithmetic + magnitude/direction of the sum.
   */
  function resultant(list) {
    var comps = (list || []).map(function (p) { return fromPolar(p.mag, p.deg); });
    var r = addAll(comps);
    return {
      components: comps,
      sum: r,
      rx: r.x, ry: r.y,
      mag: mag(r),
      deg: angleOf(r)
    };
  }

  N.physics = N.physics || {};
  N.physics.vectors = {
    fromPolar: fromPolar,
    mag: mag,
    angleOf: angleOf,
    toPolar: toPolar,
    add: add,
    addAll: addAll,
    dot: dot,
    crossZ: crossZ,
    crossDir: crossDir,
    crossMag: crossMag,
    scalarProjection: scalarProjection,
    angleBetween: angleBetween,
    unit: unit,
    isPerpendicular: isPerpendicular,
    resultant: resultant
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
