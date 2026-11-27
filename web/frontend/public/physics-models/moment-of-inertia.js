/* Nerdlyy — moment of inertia physics (pure): standard shapes, custom mass
   distributions, rolling-race dynamics from energy conservation, and the
   fixed translational/rotational energy split. No DOM/canvas. */
(function (N) {
  'use strict';
  var G0 = 9.8;

  /* shape factor c = I / (m r²) about the rolling axis */
  var SHAPES = {
    hoop: { c: 1, label: 'hoop (I = mr²)' },
    disc: { c: 0.5, label: 'disc (I = ½mr²)' },
    sphere: { c: 0.4, label: 'solid sphere (I = ⅖mr²)' }
  };

  function inertiaOfShape(kind, m, r) {
    var s = SHAPES[kind];
    return s ? s.c * m * r * r : NaN;
  }

  /* build-your-own: point masses on a (massless) rod, r from the centre */
  function customInertia(masses) {
    var I = 0;
    for (var i = 0; i < masses.length; i++) I += masses[i].m * masses[i].r * masses[i].r;
    return I;
  }
  function customC(masses, rollRadius) {
    var mTot = 0, i;
    for (i = 0; i < masses.length; i++) mTot += masses[i].m;
    if (mTot <= 0 || rollRadius <= 0) return NaN;
    return customInertia(masses) / (mTot * rollRadius * rollRadius);
  }

  /* rolling without slipping down an incline (from energy conservation):
     mgh = ½mv² + ½Iω² with v = ωr  →  v² = 2gh/(1+c),  a = g sinθ/(1+c) */
  function rollingAcceleration(thetaDeg, c, g) {
    return (g || G0) * Math.sin(thetaDeg * Math.PI / 180) / (1 + c);
  }
  function rollingSpeed(h, c, g) {
    return Math.sqrt(2 * (g || G0) * h / (1 + c));
  }
  function timeAlongTrack(trackLength, thetaDeg, c, g) {
    var a = rollingAcceleration(thetaDeg, c, g);
    return a > 0 ? Math.sqrt(2 * trackLength / a) : Infinity;
  }

  /* the energy split is fixed by shape alone */
  function energyFractions(c) {
    return { rotational: c / (1 + c), translational: 1 / (1 + c) };
  }

  /* no-slip link */
  function omegaFromSpeed(v, r) { return r > 0 ? v / r : NaN; }

  /* race order: smaller c reaches the bottom sooner (any mass, any radius) */
  function raceOrder(kinds) {
    return kinds.slice().sort(function (a, b) { return SHAPES[a].c - SHAPES[b].c; });
  }

  N.physics = N.physics || {};
  N.physics.momentOfInertia = {
    G: G0,
    SHAPES: SHAPES,
    inertiaOfShape: inertiaOfShape,
    customInertia: customInertia,
    customC: customC,
    rollingAcceleration: rollingAcceleration,
    rollingSpeed: rollingSpeed,
    timeAlongTrack: timeAlongTrack,
    energyFractions: energyFractions,
    omegaFromSpeed: omegaFromSpeed,
    raceOrder: raceOrder
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
