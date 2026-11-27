/* Nerdlyy — Lorentz force on a moving charge (pure physics, Chapter 10).
   F = q v × B (magnitude |q| v B sin(theta)); the force is always
   perpendicular to v, so it does no work and the speed never changes.
   The trajectory is integrated EXACTLY in speed: the velocity is rotated
   about the field direction by the gyro-angle omega*dt (Rodrigues rotation),
   omega = qB/m. Motion is fully 3D internally; the lab draws the
   projection onto the page. */
(function (N) {
  'use strict';

  var Q_E = 1.602e-19;      // elementary charge (C)
  var M_E = 9.11e-31;       // electron mass (kg)
  var M_P = 1.6726e-27;     // proton mass (kg)
  var M_ALPHA = 6.6447e-27; // alpha particle mass (kg)

  /** Cross product a × b (3-vectors as {x,y,z}). */
  function cross(a, b) {
    return {
      x: a.y * b.z - a.z * b.y,
      y: a.z * b.x - a.x * b.z,
      z: a.x * b.y - a.y * b.x
    };
  }

  /** Lorentz force vector F = q v × B. */
  function forceOnCharge(q, v, B) {
    var c = cross(v, B);
    return { x: q * c.x, y: q * c.y, z: q * c.z };
  }

  /** Force magnitude |q| v B sin(theta) — theta = angle between v and B (deg). */
  function forceMag(q, v, B, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    return Math.abs(q) * v * B * Math.sin(t);
  }

  /** Acceleration a = q v × B / m (zero for m <= 0). */
  function acceleration(q, m, v, B) {
    if (!(m > 0)) return { x: 0, y: 0, z: 0 };
    var f = forceOnCharge(q, v, B);
    return { x: f.x / m, y: f.y / m, z: f.z / m };
  }

  /** Gyro-angular frequency |q|B/m (rad/s) — independent of the speed. */
  function gyroOmega(q, m, Bmag) {
    if (!(m > 0)) return 0;
    return Math.abs(q) * Bmag / m;
  }

  /** Rotate vector v exactly about the UNIT axis u by angle phi (Rodrigues). */
  function rotate(v, u, phi) {
    var c = Math.cos(phi), s = Math.sin(phi);
    var d = u.x * v.x + u.y * v.y + u.z * v.z;
    var cr = cross(u, v);
    return {
      x: v.x * c + cr.x * s + u.x * d * (1 - c),
      y: v.y * c + cr.y * s + u.y * d * (1 - c),
      z: v.z * c + cr.z * s + u.z * d * (1 - c)
    };
  }

  /** Advance the state {x,y,z, vx,vy,vz} by dt in a uniform field B {x,y,z}.
      The velocity is rotated by the exact gyro-angle; the position then uses
      the rotated velocity (midpoint of the arc). Speed is conserved exactly. */
  function stepParticle(st, q, m, B, dt) {
    var Bmag = Math.hypot(B.x, B.y, B.z);
    if (Bmag < 1e-30 || !(m > 0)) {
      st.x += st.vx * dt; st.y += st.vy * dt; st.z += st.vz * dt;
      return st;
    }
    var u = { x: B.x / Bmag, y: B.y / Bmag, z: B.z / Bmag };
    var phi = -(q / m) * Bmag * dt;       // omega dt with sign
    var v0 = { x: st.vx, y: st.vy, z: st.vz };
    var v1 = rotate(v0, u, phi);
    var vxm = (v0.x + v1.x) / 2, vym = (v0.y + v1.y) / 2, vzm = (v0.z + v1.z) / 2;
    st.x += vxm * dt; st.y += vym * dt; st.z += vzm * dt;
    st.vx = v1.x; st.vy = v1.y; st.vz = v1.z;
    return st;
  }

  /** Speed of a state. */
  function speed(st) { return Math.hypot(st.vx, st.vy, st.vz); }

  /** Kinetic energy 1/2 m v^2. */
  function kineticEnergy(m, st) { return 0.5 * m * speed(st) * speed(st); }

  /** Orbit radius of the motion perpendicular to B: r = m v_perp / (|q| B). */
  function orbitRadius(m, v, q, B, thetaDeg) {
    var t = thetaDeg * Math.PI / 180;
    if (!(B > 0)) return Infinity;
    return m * v * Math.sin(t) / (Math.abs(q) * B);
  }

  /** Gyration period T = 2 pi m / (|q| B) — independent of v and of theta. */
  function period(m, q, B) {
    if (!(B > 0)) return Infinity;
    return 2 * Math.PI * m / (Math.abs(q) * B);
  }

  N.physics = N.physics || {};
  N.physics.lorentz = {
    Q_E: Q_E, M_E: M_E, M_P: M_P, M_ALPHA: M_ALPHA,
    cross: cross,
    forceOnCharge: forceOnCharge,
    forceMag: forceMag,
    acceleration: acceleration,
    gyroOmega: gyroOmega,
    rotate: rotate,
    stepParticle: stepParticle,
    speed: speed,
    kineticEnergy: kineticEnergy,
    orbitRadius: orbitRadius,
    period: period
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
