/* Nerdlyy — conservative vs non-conservative forces (pure).
   A puck loops a "roof" track: apex A at height h, a steep ramp down to B,
   a flat floor, and a shallow ramp back up to A. Gravity's round-trip work
   is exactly zero (conservative); friction's is -f x (distance slid),
   proportional to path length (non-conservative). */
(function (N) {
  'use strict';

  /** Work done by gravity moving from height h0 to h1 (path-independent). */
  function gravityWork(m, g, h0, h1) {
    return -m * g * (h1 - h0);
  }

  /** Kinetic friction force magnitude on a surface inclined at angle alpha
      (cosA = cos of the incline angle; 1 on flat ground). */
  function frictionForce(mu, m, g, cosA) {
    return mu * m * g * cosA;
  }

  /** Work done by kinetic friction over a path length len (always negative). */
  function frictionWorkSegment(mu, m, g, cosA, len) {
    return -mu * m * g * cosA * len;
  }

  /** Geometry of the loop from the two horizontal runs and the height.
      b1: run of the steep ramp (A down to B); b2: run of the shallow ramp
      (A down to B'); the flat floor joins B' to B. */
  function geometry(b1, b2, h) {
    var L1 = Math.sqrt(b1 * b1 + h * h);
    var L2 = Math.sqrt(b2 * b2 + h * h);
    return {
      L1: L1, c1: b1 / L1, s1: h / L1,          // steep ramp (down-leg)
      L2: L2, c2: b2 / L2, s2: h / L2,          // shallow ramp (up-leg)
      flat: b1 + b2,                             // floor B -> B'
      totalPath: L1 + L2 + (b1 + b2),
      horizLoop: 2 * (b1 + b2)                   // total horizontal travel
    };
  }

  /** Analytic summary of the round trip.
      p = {m, g, h, b1, b2, mu, v0}: released from A at speed v0,
      down the steep ramp, across the floor, up the shallow ramp.
      Friction loss over a full loop = mu*m*g*(c1*L1 + flat + c2*L2)
      = mu*m*g*2*(b1+b2) because cos(angle)*length = horizontal run. */
  function analyze(p) {
    var geo = geometry(p.b1, p.b2, p.h);
    /* speed at the bottom of the steep ramp */
    var vB2 = p.v0 * p.v0 + 2 * p.g * p.h - 2 * p.mu * p.g * geo.c1 * geo.L1;
    /* round-trip friction loss per unit mass: 2*mu*g*horizLoop = 2*mu*g*2*(b1+b2)
       (v² loses 2μg per metre of horizontal travel under friction μ) */
    var lossPerMass = 2 * p.mu * p.g * geo.horizLoop;
    var vRet2 = p.v0 * p.v0 - lossPerMass;
    return {
      geo: geo,
      friction: p.mu * p.m * p.g,
      vB: Math.sqrt(Math.max(0, vB2)),
      lossFullLoop: p.mu * p.m * p.g * geo.horizLoop,
      vReturn: Math.sqrt(Math.max(0, vRet2)),
      makesItBack: vRet2 > 0,
      wGravityRoundTrip: 0,                       /* by construction: same height */
      wFrictionRoundTrip: -p.mu * p.m * p.g * geo.horizLoop
    };
  }

  /** Build the leg list for the stepper: down the steep ramp, across the
      floor, up the shallow ramp. Each leg: {len, cos, gComp, dh} with gComp
      the along-path gravity acceleration (positive = speeding up) and dh the
      height change over the whole leg. */
  function loopLegs(p) {
    var geo = geometry(p.b1, p.b2, p.h);
    return [
      { name: 'steep ramp (down)', len: geo.L1, cos: geo.c1, gComp: p.g * geo.s1, dh: -p.h },
      { name: 'flat floor', len: geo.flat, cos: 1, gComp: 0, dh: 0 },
      { name: 'shallow ramp (up)', len: geo.L2, cos: geo.c2, gComp: -p.g * geo.s2, dh: p.h }
    ];
  }

  /** Height above the floor at state st (for the PE readout). */
  function heightAt(st, legs, p) {
    var leg = legs[Math.min(st.leg, legs.length - 1)];
    var frac = Math.min(1, st.s / leg.len);
    if (st.leg === 0) return p.h * (1 - frac);
    if (st.leg === 1) return 0;
    return p.h * frac;
  }

  /** One boundary-clamped exact step. st = {leg, s, v, wG, wF}.
      Returns false when the puck has stopped (and cannot restart on a
      downhill leg) or finished the loop. */
  function step(st, legs, p, dt) {
    if (st.leg >= legs.length) return false;
    var leg = legs[st.leg];
    var a = leg.gComp - p.mu * p.g * leg.cos;    // along-path acceleration
    if (st.v <= 0 && a <= 0) return false;       // parked: no restart possible
    var rem = leg.len - st.s;
    var dtEff = dt;

    if (rem > 1e-15) {
      var tEnd;
      if (Math.abs(a) < 1e-15) {
        if (st.v <= 0) return false;
        tEnd = rem / st.v;
      } else {
        tEnd = (-st.v + Math.sqrt(Math.max(0, st.v * st.v + 2 * a * rem))) / a;
      }
      if (isFinite(tEnd) && tEnd > 0) dtEff = Math.min(dtEff, tEnd);
    }
    if (a < 0 && st.v > 0) dtEff = Math.min(dtEff, st.v / (-a));   // stopping instant

    var vNew = st.v + a * dtEff;
    if (vNew < 0) vNew = 0;
    var dx = (st.v + vNew) / 2 * dtEff;
    if (dx < 0) dx = 0;
    st.wG += -p.m * p.g * (leg.dh * dx / leg.len);
    st.wF += -p.mu * p.m * p.g * leg.cos * dx;
    st.s += dx;
    st.v = vNew;
    if (st.s >= leg.len - 1e-12 || (rem <= 1e-15)) {
      st.leg += 1;
      st.s = 0;
    }
    return st.leg < legs.length && st.v > 0;
  }

  N.physics = N.physics || {};
  N.physics['conservative-forces'] = {
    gravityWork: gravityWork,
    frictionForce: frictionForce,
    frictionWorkSegment: frictionWorkSegment,
    geometry: geometry,
    analyze: analyze,
    loopLegs: loopLegs,
    heightAt: heightAt,
    step: step
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
