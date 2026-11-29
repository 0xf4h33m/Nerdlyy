/* Nerdlyy — Spacetime (Minkowski) diagram physics (pure, Node-testable).
   Events are points {ct, x} in metres of light-travel (ct = c*t), which is
   the natural unit for a ct-x diagram. The Lorentz boost to the frame
   moving at +beta is  ct' = gamma*(ct - beta*x),  x' = gamma*(x - beta*ct).
   Key geometry: light worldlines keep slope 1 in every frame; the moving
   frame's ct' and x' axes tilt by theta = atan(beta) toward the light line;
   lines of constant ct' (simultaneity slices) are parallel to the x' axis;
   the interval s^2 = (ct)^2 - x^2 is invariant. */
(function (N) {
  'use strict';
  var C = 2.998e8;   /* m/s */

  function clampBeta(b) {
    if (!isFinite(b)) return 0;
    return Math.min(0.9999, Math.max(0, b));
  }

  function gamma(beta) {
    var b = clampBeta(beta);
    return 1 / Math.sqrt(Math.max(1e-12, 1 - b * b));
  }

  /** Angle by which the moving frame's axes tilt: tan(theta) = beta = v/c. Degrees. */
  function axisTiltDeg(beta) {
    var b = clampBeta(beta);
    return Math.atan(b) * 180 / Math.PI;
  }

  /** Light worldline: ct at position x. dir = +1 (future, +x) or -1 (future, -x). */
  function lightCT(x, dir) {
    return (dir >= 0 ? 1 : -1) * x;
  }

  /** Slope d(ct)/dx of a light worldline on a ct-x diagram: locked at 1. */
  function lightSlope() { return 1; }

  /** Lorentz boost of an event {ct (m), x (m)} to the frame moving at +beta. */
  function boost(ev, beta) {
    var b = clampBeta(beta), g = gamma(b);
    return { ct: g * (ev.ct - b * ev.x), x: g * (ev.x - b * ev.ct) };
  }

  /** Inverse boost: event given in the moving frame -> lab coordinates. */
  function inverse(ev, beta) {
    var b = clampBeta(beta), g = gamma(b);
    return { ct: g * (ev.ct + b * ev.x), x: g * (ev.x + b * ev.ct) };
  }

  /** Invariant interval s^2 = (ct)^2 - x^2 in m^2. */
  function interval2(ev) {
    return ev.ct * ev.ct - ev.x * ev.x;
  }

  /** The same interval computed after boosting to the moving frame. */
  function interval2Prime(ev, beta) {
    return interval2(boost(ev, beta));
  }

  /** 'timelike' (s^2 > 0), 'lightlike' (s^2 = 0), 'spacelike' (s^2 < 0). */
  function classify(ev) {
    var s2 = interval2(ev);
    var eps = 1e-9;
    if (s2 > eps) return 'timelike';
    if (s2 < -eps) return 'spacelike';
    return 'lightlike';
  }

  /** Worldline of an observer passing x0 at ct = 0, moving at beta: x = x0 + beta*ct. */
  function worldlineX(ct, x0, beta) {
    return x0 + clampBeta(beta) * ct;
  }

  /** Time axis of the moving frame (its worldline through the origin): x = beta*ct. */
  function ctPrimeX(ct, beta) {
    return clampBeta(beta) * ct;
  }

  /** x' axis of the moving frame (events with ct' = 0): ct = beta*x. */
  function xPrimeCT(x, beta) {
    return clampBeta(beta) * x;
  }

  /** Simultaneity slice ct' = ctp (a line parallel to the x' axis):
      ct = beta*x + ctp/gamma. The intercept is Lorentz-contracted. */
  function sliceCT(x, ctp, beta) {
    return clampBeta(beta) * x + ctp / gamma(beta);
  }

  /** Time dilation off the diagram: the moving clock reads ct' = ctp when
      the lab diagram says ct = gamma*ctp (follow the worldline, read the ct axis). */
  function dilationCT(ctp, beta) {
    return gamma(beta) * ctp;
  }

  /** Length contraction off the diagram: a rod of proper length L0 moving at
      beta occupies L0/gamma of any horizontal (ct = const) slice. */
  function contractionL(L0, beta) {
    return L0 / gamma(beta);
  }

  /** Front-end worldline of that rod (x' = L0): x = beta*ct + L0/gamma. */
  function rodFrontX(ct, L0, beta) {
    return clampBeta(beta) * ct + L0 / gamma(beta);
  }

  /** Unit calibration hyperbolae (where the prime unit ticks land):
      timelike branch ct = sqrt(1 + x^2); spacelike branch ct = sqrt(x^2 - 1)
      (NaN for |x| < 1, where the branch does not exist). */
  function hyperbolaTimelikeCT(x) {
    return Math.sqrt(1 + x * x);
  }
  function hyperbolaSpacelikeCT(x) {
    var v = x * x - 1;
    return v < 0 ? NaN : Math.sqrt(v);
  }

  /** Helper: ordinary (t [s], x [m]) -> diagram event {ct (m), x (m)}. */
  function eventFromTime(t, x) {
    return { ct: t * C, x: x };
  }

  N.physics = N.physics || {};
  N.physics.spacetimeDiagram = {
    C: C,
    clampBeta: clampBeta,
    gamma: gamma,
    axisTiltDeg: axisTiltDeg,
    lightCT: lightCT,
    lightSlope: lightSlope,
    boost: boost,
    inverse: inverse,
    interval2: interval2,
    interval2Prime: interval2Prime,
    classify: classify,
    worldlineX: worldlineX,
    ctPrimeX: ctPrimeX,
    xPrimeCT: xPrimeCT,
    sliceCT: sliceCT,
    dilationCT: dilationCT,
    contractionL: contractionL,
    rodFrontX: rodFrontX,
    hyperbolaTimelikeCT: hyperbolaTimelikeCT,
    hyperbolaSpacelikeCT: hyperbolaSpacelikeCT,
    eventFromTime: eventFromTime
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
