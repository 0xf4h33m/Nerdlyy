/* Nerdlyy — centripetal force physics (pure): F = mv²/r and the classic
   scenario limits (flat-curve friction, vertical-circle minimum, string
   breaking). No DOM/canvas. g defaults to 9.8 m/s². */
(function (N) {
  'use strict';
  var G0 = 9.8;

  /* the demand: net inward force required for a circle */
  function fCentripetal(m, v, r) { return r > 0 ? m * v * v / r : Infinity; }

  /* flat (unbanked) curve: friction μmg must supply it */
  function muRequired(v, r, g) { return r > 0 ? v * v / ((g || G0) * r) : Infinity; }
  function vMaxFlat(mu, r, g) { return Math.sqrt(mu * (g || G0) * r); }

  /* vertical circle (constant-speed idealization) */
  function vMinTop(r, g) { return Math.sqrt((g || G0) * r); }
  /* tension at angle φ measured from the top of the loop:
     T = mv²/r − mg cos φ (top: φ=0 → T = mv²/r − mg; bottom: φ=π → +mg) */
  function tensionAt(m, v, r, phi, g) {
    var gg = g || G0;
    return m * v * v / r - m * gg * Math.cos(phi);
  }
  function tensionTop(m, v, r, g) { return tensionAt(m, v, r, 0, g); }
  function tensionBottom(m, v, r, g) { return tensionAt(m, v, r, Math.PI, g); }

  /* string strength: speed at which the demanded force reaches F_max */
  function breakSpeed(fMax, m, r) { return m > 0 ? Math.sqrt(fMax * r / m) : Infinity; }

  N.physics = N.physics || {};
  N.physics.centripetalForce = {
    G: G0,
    fCentripetal: fCentripetal,
    muRequired: muRequired,
    vMaxFlat: vMaxFlat,
    vMinTop: vMinTop,
    tensionAt: tensionAt,
    tensionTop: tensionTop,
    tensionBottom: tensionBottom,
    breakSpeed: breakSpeed
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
