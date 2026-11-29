/* Nerdlyy — energy dissipation physics (pure): frictionless hill + rough
   flat track with the dissipation ledger E_diss = μmg·d, and the
   quadratic-drag terminal-velocity fall. No DOM/canvas. */
(function (N) {
  'use strict';
  var G0 = 9.8;

  /* ---------- track mode: hill then flat ---------- */

  /** Speed at the bottom of a frictionless drop of height h: v = √(2gh). */
  function bottomSpeed(h, g) { return Math.sqrt(2 * (g || G0) * h); }

  /** Kinetic energy at the bottom: KE = mgh (all the PE converts). */
  function bottomKE(m, h, g) { return m * (g || G0) * h; }

  /** Friction force on the flat: f = μmg. */
  function frictionForce(mu, m, g) { return mu * m * (g || G0); }

  /** Flat slide distance until rest: mgh = μmg·d  →  d = h/μ (mass cancels). */
  function flatDistance(h, mu) {
    if (!(mu > 0)) return Infinity;
    return h / mu;
  }

  /** Energy dissipated after sliding distance d on the flat: E_diss = μmg·d. */
  function dissipated(mu, m, g, d) { return frictionForce(mu, m, g) * d; }

  /** Full track state after travelling sTotal from the top of the slope.
      Hill: frictionless incline of angle thetaDeg and height h; flat: friction μ.
      Returns {phase, y, v, ke, pe, thermal, flat} — all exact from energy. */
  function trackState(params, sTotal) {
    var g = params.g || G0, m = params.m, h = params.h;
    var sinT = Math.sin(params.thetaDeg * Math.PI / 180);
    var slopeLen = h / sinT;
    var s = Math.max(0, sTotal);
    if (s <= slopeLen) {
      var y = h - s * sinT;
      var ke = m * g * (h - y);
      return { phase: 'slope', y: y, v: Math.sqrt(2 * g * (h - y)), ke: ke, pe: m * g * y, thermal: 0, flat: 0 };
    }
    var flat = s - slopeLen;
    var dStop = flatDistance(h, params.mu);
    if (params.mu > 0 && flat >= dStop) {
      return {
        phase: 'stopped', y: 0, v: 0, ke: 0, pe: 0,
        thermal: m * g * h, flat: dStop
      };
    }
    var ke2 = Math.max(0, m * g * (h - params.mu * flat));
    return {
      phase: 'flat', y: 0, v: Math.sqrt(2 * g * (h - params.mu * flat)),
      ke: ke2, pe: 0, thermal: params.mu * m * g * flat, flat: flat
    };
  }

  /* ---------- skydiver mode: quadratic drag, terminal velocity ---------- */

  /** Terminal velocity with drag F = kv²: mg = k·v_t² → v_t = √(mg/k). */
  function vTerm(m, k, g) {
    if (!(k > 0)) return Infinity;
    return Math.sqrt((m * (g || G0)) / k);
  }

  /** Speed during the fall (exact solution): v(t) = v_t · tanh(g t / v_t). */
  function vAt(m, k, g, t) {
    var vt = vTerm(m, k, g);
    if (!isFinite(vt)) return (g || G0) * t;                       // free fall
    return vt * Math.tanh((g || G0) * t / vt);
  }

  /** Distance fallen (exact): y(t) = (v_t²/g) · ln(cosh(g t / v_t)). */
  function yAt(m, k, g, t) {
    var gg = g || G0, vt = vTerm(m, k, gg);
    if (!isFinite(vt)) return 0.5 * gg * t * t;
    return (vt * vt / gg) * Math.log(Math.cosh(gg * t / vt));
  }

  /** Energy audit after time t of the fall from height H:
      PE lost = mgy, KE = ½mv², thermal = difference (all drag work → heat). */
  function fallEnergies(m, k, g, t) {
    var y = yAt(m, k, g, t), v = vAt(m, k, g, t);
    var peLost = m * (g || G0) * y;
    var ke = 0.5 * m * v * v;
    return { y: y, v: v, peLost: peLost, ke: ke, thermal: Math.max(0, peLost - ke) };
  }

  N.physics = N.physics || {};
  N.physics.dissipation = {
    G: G0,
    bottomSpeed: bottomSpeed,
    bottomKE: bottomKE,
    frictionForce: frictionForce,
    flatDistance: flatDistance,
    dissipated: dissipated,
    trackState: trackState,
    vTerm: vTerm,
    vAt: vAt,
    yAt: yAt,
    fallEnergies: fallEnergies
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
