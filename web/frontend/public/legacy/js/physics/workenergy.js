/* Nerdlyy — shared work/kinetic-energy engine (pure).
   Two lab modes share this module (window.LAB_CONFIG selects in the app):
   'ke'  — Kinetic Energy Lab: push a cart with force F over distance d on a
           frictionless track; W = F d, v = √(2W/m), K = ½mv².
   'wet' — Work–Energy Theorem Lab: push zone (F over d1), friction zone
           (μ m g over d2), then a free zone. Ledger: W_app + W_fric = ΔK,
           stopping distance d_stop = v²/(2μg).
   No DOM, no canvas. */
(function (N) {
  'use strict';

  function kinetic(m, v) { return 0.5 * m * v * v; }

  /** Speed reached from rest after net work W on mass m (W clamped at 0). */
  function speedFromWork(W, m) {
    if (!(m > 0)) return 0;
    return Math.sqrt(Math.max(0, 2 * W) / m);
  }

  function workByForce(F, d) { return F * d; }
  function frictionForce(mu, m, g) { return mu * m * g; }
  function frictionWork(mu, m, g, d) { return -mu * m * g * d; }
  function netWork(wApp, wFric) { return wApp + wFric; }

  /** Braking/stopping distance for speed v under friction coefficient mu.
      Infinity when there is no friction to stop the body. */
  function stoppingDistance(v, mu, g) {
    if (!(mu > 0) || !(g > 0)) return Infinity;
    return (v * v) / (2 * mu * g);
  }

  /** Full analytic audit of the push-then-friction track.
      p = {m, F, d1, mu, g, d2}: push force F over d1 metres, then a friction
      zone of length d2, then free coasting. Returns the ledger and outcomes. */
  function audit(p) {
    var wApp = p.F * p.d1;
    var v1 = speedFromWork(wApp, p.m);
    var dStop = stoppingDistance(v1, p.mu, p.g);
    var dSlide = Math.min(p.d2, dStop);
    var wFric = frictionWork(p.mu, p.m, p.g, dSlide);
    var vEnd = Math.sqrt(Math.max(0, v1 * v1 - 2 * p.mu * p.g * dSlide));
    return {
      wApp: wApp,
      v1: v1,
      dStop: dStop,
      dSlide: dSlide,
      wFric: wFric,
      vEnd: vEnd,
      dK: wApp + wFric,
      kEnd: kinetic(p.m, vEnd),
      stoppedInZone: isFinite(dStop) && dStop <= p.d2 + 1e-12
    };
  }

  /** One fixed-step integration advance.
      st = {x, v, wApp, wF}. Works for both modes: with mu = 0 and d2 = 0
      it is the pure 'ke' push-and-coast. Steps are clamped so they never
      cross a zone boundary or the stopping instant, which keeps the
      integration exact for the piecewise-constant acceleration.
      Returns false once the cart has stopped (v = 0 after the push). */
  function step(st, p, dt) {
    var B1 = p.d1, B2 = p.d1 + p.d2;
    if (st.v <= 0 && st.x >= B1) return false;
    var inPush = st.x < B1 - 1e-12;
    var inFric = !inPush && st.x < B2 - 1e-12;
    var a = 0, bound = Infinity;
    if (inPush) { a = p.F / p.m; bound = B1; }
    else if (inFric && st.v > 0) { a = -p.mu * p.g; bound = B2; }

    var dtEff = dt;
    if (isFinite(bound)) {
      var rem = bound - st.x;
      if (rem > 1e-15) {
        var tB;
        if (Math.abs(a) < 1e-15) tB = st.v > 0 ? rem / st.v : Infinity;
        else tB = (-st.v + Math.sqrt(Math.max(0, st.v * st.v + 2 * a * rem))) / a;
        if (isFinite(tB) && tB > 0) dtEff = Math.min(dtEff, tB);
      }
    }
    if (a < 0 && st.v > 0) dtEff = Math.min(dtEff, st.v / (-a)); // stop instant

    var vNew = st.v + a * dtEff;
    if (vNew < 0) vNew = 0;
    var dx = (st.v + vNew) / 2 * dtEff;
    if (dx < 0) dx = 0;
    if (inPush) st.wApp += p.F * dx;
    else if (inFric) st.wF += -p.mu * p.m * p.g * dx;
    st.x += dx;
    st.v = vNew;
    return st.v > 0 || st.x < B1;
  }

  N.physics = N.physics || {};
  N.physics.workenergy = {
    kinetic: kinetic,
    speedFromWork: speedFromWork,
    workByForce: workByForce,
    frictionForce: frictionForce,
    frictionWork: frictionWork,
    netWork: netWork,
    stoppingDistance: stoppingDistance,
    audit: audit,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
