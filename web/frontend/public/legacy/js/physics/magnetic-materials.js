/* Nerdlyy — Magnetic materials physics (pure, no DOM), Chapter 10.
   Three material classes, one domain model:
   - diamagnetic (bismuth-like): mu_r slightly < 1, induced moment OPPOSES
     the applied field -> weakly repelled; M = chi * B / mu0 (linear, tiny).
   - paramagnetic (aluminum-like): mu_r slightly > 1, weakly attracted;
     the same linear law with a positive chi.
   - ferromagnetic (iron): mu_r >> 1. The sample splits into domains whose
     moments line up with an external field. Each domain keeps its alignment
     until the reversed field passes its own coercive threshold bc, which
     produces saturation, remanence and a hysteresis loop. Heating towards
     the Curie point Tc kills the saturation magnetization as
     Ms(T) = Ms0 * (1 - T/Tc)^0.365, reaching ZERO at Tc: above it the
     material is merely paramagnetic (thermal agitation has dissolved the
     domain order).
   Forces in a field gradient: linear materials F = chi V B (dB/dx) / mu0
   (sign follows chi); a saturated ferro feels F = V M (dB/dx) instead. */
(function (N) {
  'use strict';

  var MU0 = 4 * Math.PI * 1e-7;   // T·m/A

  /* chiV = volume susceptibility; muR = 1 + chiV for the linear classes. */
  var MATERIALS = {
    diamagnetic: {
      key: 'diamagnetic', label: 'Diamagnetic (bismuth-like)',
      muR: 0.999834, chiV: -1.66e-4, domains: false,
      note: 'induced moments oppose the field — slightly repelled'
    },
    paramagnetic: {
      key: 'paramagnetic', label: 'Paramagnetic (aluminum-like)',
      muR: 1.000022, chiV: 2.2e-5, domains: false,
      note: 'weak permanent moments partially align — weakly attracted'
    },
    ferromagnetic: {
      key: 'ferromagnetic', label: 'Ferromagnetic (iron)',
      muR: 5000, chiV: null, domains: true,
      curieC: 770,            // iron’s Curie point (°C)
      ms0: 1.70e6,            // saturation magnetization at 0 K (A/m)
      mRem: 0.42,             // remanent fraction of each domain at B = 0
      bSat: 0.15,             // field scale for domain growth (T)
      bcMin: 0.02, bcMax: 0.15, // spread of per-domain coercive thresholds (T)
      chiAboveCurie: 2.2e-5   // hot iron behaves like a weak paramagnet
    }
  };

  function celsiusToKelvin(c) { return c + 273.15; }

  /** Weiss-type reduced magnetization: Ms(T)/Ms0 = (1 - T/Tc)^0.365 for
      T < Tc, exactly 0 at and above Tc (the critical exponent 0.365 is the
      measured value for iron). */
  function curieFactor(tempC, curieC) {
    var tK = celsiusToKelvin(tempC), tcK = celsiusToKelvin(curieC);
    if (!(tcK > 0)) return 0;
    return tK < tcK ? Math.pow(1 - tK / tcK, 0.365) : 0;
  }

  /** Saturation magnetization at temperature tempC (A/m). */
  function saturationM(tempC, curieC, ms0) {
    return ms0 * curieFactor(tempC, curieC);
  }

  /** Linear (dia/para) magnetization: M = chi·B/mu0 (A/m). */
  function linearMagnetization(chiV, B) {
    return chiV * B / MU0;
  }

  /** Force on a linear material in a field gradient:
      F = chi·V·B·(dB/dx)/mu0 — negative chi repels, positive attracts. */
  function forceOnSample(chiV, volume, B, gradB) {
    return chiV * volume * B * gradB / MU0;
  }

  /** Force on a magnetized ferro sample: F = V·M·(dB/dx) (M along B). */
  function ferroForce(volume, M, gradB) {
    return volume * M * gradB;
  }

  /** Domain orientation: flips to follow the field only once |B| passes
      the domain’s own coercive threshold bc (T). B = 0 never flips. */
  function domainFlipSigma(sigma, B, bc) {
    if (Math.abs(B) >= bc && bc > 0) return B > 0 ? 1 : -1;
    return sigma;
  }

  /** Domain moment magnitude along its axis: mRem at B = 0, growing towards
      1 as |B| >> bSat (domain-wall growth). Symmetric in the field sign. */
  function domainMagnitude(B, mRem, bSat) {
    if (!(bSat > 0)) return 1;
    var a = Math.abs(B);
    return mRem + (1 - mRem) * (1 - Math.exp(-a / bSat));
  }

  /** Mean signed moment of a domain grid (−1 … +1, normalized to the
      saturation magnetization at the current temperature). */
  function meanDomainMoment(domains, B, mRem, bSat) {
    if (!domains || !domains.length) return 0;
    var s = 0;
    for (var i = 0; i < domains.length; i++) {
      s += domains[i].sigma * domainMagnitude(B, mRem, bSat);
    }
    return s / domains.length;
  }

  /** Fraction of domains pointing along their majority direction (0 … 1). */
  function alignmentFraction(domains) {
    if (!domains || !domains.length) return 0;
    var s = 0;
    for (var i = 0; i < domains.length; i++) s += domains[i].sigma;
    return Math.abs(s / domains.length);
  }

  /** Net magnetization of the whole sample (A/m).
      Ferro below Tc: Ms0 · curieFactor · mean domain moment.
      Ferro at/above Tc: tiny paramagnetic tail chi·B/mu0 (~ 10⁻⁶ of Ms0).
      Dia/para: the linear law M = chi·B/mu0. */
  function netMagnetization(domains, B, tempC, mat) {
    if (!mat) return 0;
    if (!mat.domains) return linearMagnetization(mat.chiV || 0, B);
    var cf = curieFactor(tempC, mat.curieC);
    if (cf === 0) return linearMagnetization(mat.chiAboveCurie || 0, B);
    return mat.ms0 * cf * meanDomainMoment(domains, B, mat.mRem, mat.bSat);
  }

  /** Force on a 1-sample of material in a gradient, dispatching by class. */
  function sampleForce(domains, B, tempC, mat, volume, gradB) {
    if (!mat) return 0;
    if (!mat.domains) return forceOnSample(mat.chiV || 0, volume, B, gradB);
    var cf = curieFactor(tempC, mat.curieC);
    if (cf === 0) return forceOnSample(mat.chiAboveCurie || 0, volume, B, gradB);
    return ferroForce(volume, netMagnetization(domains, B, tempC, mat), gradB);
  }

  /** Deterministic PRNG (mulberry32) so grids and loops are reproducible. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /** Fresh domain grid: random orientations, coercive thresholds spread
      over [bcMin, bcMax], plus a per-domain wobble phase for drawing. */
  function makeDomainGrid(rows, cols, seed) {
    var rnd = mulberry32(seed == null ? 42 : seed);
    var out = [];
    for (var i = 0; i < rows * cols; i++) {
      out.push({
        sigma: rnd() < 0.5 ? -1 : 1,
        bc: 0.02 + rnd() * 0.13,
        phase: rnd() * Math.PI * 2
      });
    }
    return out;
  }

  /** One animation step for the grid: field flips (threshold rule) plus
      thermal agitation, which randomly reverses domains ever more often as
      T approaches Tc (0.5/s at and above Tc = fully scrambled order). */
  function thermalFlipProb(tempC, curieC) {
    var tK = celsiusToKelvin(tempC), tcK = celsiusToKelvin(curieC);
    if (!(tcK > 0)) return 0.5;
    if (tK >= tcK) return 0.5;
    return 0.5 * Math.pow(tK / tcK, 8);
  }

  function stepDomains(domains, B, tempC, mat, dt, rnd) {
    if (!domains || !mat || !mat.domains) return domains;
    rnd = rnd || Math.random;
    var p = thermalFlipProb(tempC, mat.curieC) * dt;
    for (var i = 0; i < domains.length; i++) {
      var d = domains[i];
      d.sigma = domainFlipSigma(d.sigma, B, d.bc);
      if (p > 0 && rnd() < p) d.sigma = -d.sigma;
    }
    return domains;
  }

  /** Full hysteresis loop, computed on a COPY of the grid (pure):
      saturate at +bMax, sweep down to −bMax, back up to +bMax.
      Returns {points:[{B, M, branch}], remanence, coerciveT} where
      remanence is M at B = 0 on the descending branch and coerciveT is the
      interpolated |B| where the descending branch crosses zero. */
  function hysteresisLoop(domains, tempC, mat, bMax, nSteps) {
    nSteps = Math.max(16, nSteps || 120);
    var grid = domains.map(function (d) { return { sigma: d.sigma, bc: d.bc }; });
    var points = [], remanence = 0, coerciveT = null, prev = null;

    function Mof(b) {
      for (var i = 0; i < grid.length; i++) grid[i].sigma = domainFlipSigma(grid[i].sigma, b, grid[i].bc);
      return netMagnetization(grid, b, tempC, mat);
    }
    /* saturate positive first */
    Mof(bMax);

    var b, m, i;
    for (i = 0; i <= nSteps; i++) {           // descending: +bMax -> -bMax
      b = bMax - 2 * bMax * i / nSteps;
      m = Mof(b);
      points.push({ B: b, M: m, branch: 'down' });
      if (prev && prev.M > 0 && m <= 0 && coerciveT == null) {
        coerciveT = Math.abs(prev.B + (b - prev.B) * (prev.M / (prev.M - m)));
      }
      if (b === 0 || Math.abs(b) < bMax / nSteps) remanence = m;
      prev = { B: b, M: m };
    }
    for (i = 0; i <= nSteps; i++) {           // ascending: -bMax -> +bMax
      b = -bMax + 2 * bMax * i / nSteps;
      m = Mof(b);
      points.push({ B: b, M: m, branch: 'up' });
    }
    return { points: points, remanence: remanence, coerciveT: coerciveT };
  }

  /** Stylized ferrofluid spike count (illustrative display only):
      spikes appear above |B| = 0.6 T and grow with the field, capped at 7. */
  function spikeCount(B) {
    var a = Math.abs(B);
    if (a < 0.6) return 0;
    return Math.min(7, 1 + Math.floor((a - 0.6) / 0.08));
  }

  /** Effective relative permeability for display: muR = 1 + mu0·M/B
      (undefined as B -> 0; the caller guards). */
  function muEffective(M, B) {
    if (Math.abs(B) < 1e-4) return Infinity;
    return 1 + MU0 * M / B;
  }

  N.physics = N.physics || {};
  N.physics.magMaterials = {
    MU0: MU0,
    MATERIALS: MATERIALS,
    celsiusToKelvin: celsiusToKelvin,
    curieFactor: curieFactor,
    saturationM: saturationM,
    linearMagnetization: linearMagnetization,
    forceOnSample: forceOnSample,
    ferroForce: ferroForce,
    domainFlipSigma: domainFlipSigma,
    domainMagnitude: domainMagnitude,
    meanDomainMoment: meanDomainMoment,
    alignmentFraction: alignmentFraction,
    netMagnetization: netMagnetization,
    sampleForce: sampleForce,
    mulberry32: mulberry32,
    makeDomainGrid: makeDomainGrid,
    thermalFlipProb: thermalFlipProb,
    stepDomains: stepDomains,
    hysteresisLoop: hysteresisLoop,
    spikeCount: spikeCount,
    muEffective: muEffective
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
