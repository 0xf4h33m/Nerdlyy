/* Nerdlyy — Elasticity physics module (pure, Node-testable).
   Shared by the four Chapter 5 elasticity labs via per-page modes:
     'deform'    — load and unload a wire: elastic recovery vs permanent set
     'curve'     — full engineering stress–strain curve to fracture
     'determine' — Young's modulus determination, Y = F L / (A ΔL)
     'energy'    — stored elastic energy (spring and wire), yield clipping
   Model: piecewise-linear stress–strain response. Below the yield stress σy
   the material obeys Hooke's law (slope Y). Beyond yield a plastic strain
   grows with hardening slope H; unloading from any point recovers along the
   elastic slope and leaves a permanent set. Disclosed simplification: real
   curves are smooth and material-specific — this piecewise model keeps the
   physics of the four regimes (elastic / plastic / necking / fracture) exact
   while the exact curve shapes are illustrative. Rubber is modelled as
   linear-elastic to fracture (real elastomers have an S-shaped curve). */
(function (N) {
  'use strict';

  var MATERIALS = {
    steel: {
      id: 'steel', name: 'Steel', Y: 2.0e11,
      yieldStress: 2.5e8, ultimateStress: 4.0e8, fractureStrain: 0.20,
      hardening: 8.0e9, ductile: true
    },
    aluminium: {
      id: 'aluminium', name: 'Aluminium', Y: 7.0e10,
      yieldStress: 1.0e8, ultimateStress: 2.0e8, fractureStrain: 0.30,
      hardening: 4.0e9, ductile: true
    },
    copper: {
      id: 'copper', name: 'Copper', Y: 1.1e11,
      yieldStress: 7.0e7, ultimateStress: 2.2e8, fractureStrain: 0.35,
      hardening: 5.0e9, ductile: true
    },
    rubber: {
      id: 'rubber', name: 'Rubber', Y: 5.0e6,
      yieldStress: Infinity, ultimateStress: 2.0e7, fractureStrain: 4.0,
      hardening: 0, ductile: false
    }
  };

  /* ---------- basic definitions (guard every division) ---------- */

  function stress(F, A) { return A > 0 ? F / A : 0; }                    // Pa
  function strain(dL, L) { return L > 0 ? dL / L : 0; }                  // dimensionless
  function area(d) { return Math.PI * d * d / 4; }                       // diameter -> m^2
  function youngsModulus(F, L, A, dL) { return (A > 0 && dL > 0) ? F * L / (A * dL) : 0; }
  function elasticExtension(F, L, A, Y) { return (A > 0 && Y > 0) ? F * L / (A * Y) : 0; }
  function stiffness(A, Y, L) { return L > 0 ? A * Y / L : 0; }          // k = A Y / L (N/m)

  /* ---------- mode 'deform': load / unload a wire ---------- */

  /** Response of a VIRGIN wire to load F (the loading path). */
  function loadingResponse(F, L, A, mat) {
    var s = stress(F, A);
    var eE = Math.max(0, s) / mat.Y;
    var eP = (s > mat.yieldStress) ? (s - mat.yieldStress) / mat.hardening : 0;
    return {
      stress: s, strain: eE + eP, extension: (eE + eP) * L,
      elasticExtension: eE * L, plasticExtension: eP * L,
      yielded: s > mat.yieldStress
    };
  }

  /** Unload from maxLoad down to current load F: elastic part recovers
      along slope Y, the plastic part remains as a permanent set. */
  function unloadingResponse(F, maxLoad, L, A, mat) {
    var peak = loadingResponse(Math.max(F, maxLoad), L, A, mat);
    var set = peak.plasticExtension;
    var s = Math.max(0, stress(F, A));
    var eE = s / mat.Y;
    return {
      extension: set + eE * L, permanentSet: set, elasticExtension: eE * L,
      stress: stress(F, A), yieldedEver: peak.yielded
    };
  }

  /* ---------- mode 'curve': stress–strain to fracture ---------- */

  /** Key strain points of the model curve for a material. */
  function keyStrains(mat) {
    if (!isFinite(mat.yieldStress)) {
      return { eYield: Infinity, eUltimate: mat.fractureStrain };
    }
    return {
      eYield: mat.yieldStress / mat.Y,
      eUltimate: mat.yieldStress / mat.Y + (mat.ultimateStress - mat.yieldStress) / mat.hardening
    };
  }

  /** Full engineering stress–strain curve.
      Returns { points:[{x,y}], markers:{yield, ultimate, fracture} }. */
  function stressStrainCurve(mat) {
    var pts = [], markers = {};
    if (!isFinite(mat.yieldStress)) {
      var fr = { x: mat.fractureStrain, y: mat.Y * mat.fractureStrain };
      pts.push({ x: 0, y: 0 }, fr);
      markers.fracture = fr;
      markers.ultimate = fr;
      return { points: pts, markers: markers, material: mat };
    }
    var k = keyStrains(mat);
    markers.yield = { x: k.eYield, y: mat.yieldStress };
    markers.ultimate = { x: k.eUltimate, y: mat.ultimateStress };
    markers.fracture = { x: mat.fractureStrain, y: 0.8 * mat.ultimateStress };
    pts.push({ x: 0, y: 0 });
    pts.push(markers.yield);
    pts.push(markers.ultimate);
    pts.push(markers.fracture);
    return { points: pts, markers: markers, material: mat };
  }

  /** Stress at a given strain (piecewise inverse of the curve). 0 once fractured. */
  function stressAtStrain(e, mat) {
    if (e < 0 || e > mat.fractureStrain) return 0;
    if (!isFinite(mat.yieldStress)) return e * mat.Y;
    var k = keyStrains(mat);
    if (e <= k.eYield) return e * mat.Y;
    if (e <= k.eUltimate) return mat.yieldStress + (e - k.eYield) * mat.hardening;
    if (e < mat.fractureStrain) {
      var f = (e - k.eUltimate) / (mat.fractureStrain - k.eUltimate);
      return mat.ultimateStress - f * 0.2 * mat.ultimateStress;
    }
    return 0;
  }

  /** Region label at a given strain. */
  function regionAtStrain(e, mat) {
    if (!isFinite(mat.yieldStress)) return e < mat.fractureStrain ? 'elastic' : 'fractured';
    var k = keyStrains(mat);
    if (e <= k.eYield) return 'elastic';
    if (e <= k.eUltimate) return 'plastic';
    if (e < mat.fractureStrain) return 'necking';
    return 'fractured';
  }

  /* ---------- mode 'determine': least-squares gradient ---------- */

  /** Least-squares straight-line fit y = m x + c through points [{x,y}]. */
  function leastSquares(points) {
    var n = points.length;
    if (n < 2) return { m: 0, c: 0, n: n };
    var sx = 0, sy = 0, sxx = 0, sxy = 0;
    points.forEach(function (p) { sx += p.x; sy += p.y; sxx += p.x * p.x; sxy += p.x * p.y; });
    var d = n * sxx - sx * sx;
    if (Math.abs(d) < 1e-30) return { m: 0, c: 0, n: n };
    return { m: (n * sxy - sx * sy) / d, c: (sy - ((n * sxy - sx * sy) / d) * sx) / n, n: n };
  }

  /* ---------- mode 'energy': stored energy ---------- */

  function springEnergy(k, x) { return 0.5 * k * x * x; }               // U = 1/2 k x^2 (J)
  function wireEnergy(F, dL) { return 0.5 * F * dL; }                   // U = 1/2 F ΔL (J, Hooke region)
  function resilience(mat) { return 0.5 * mat.yieldStress * mat.yieldStress / mat.Y; } // max elastic energy density (J/m^3)
  function energyDensity(s, mat) { return 0.5 * s * (s / mat.Y); }      // elastic energy per volume at stress s

  /** Total work done by the load stretching a wire to force F
      (area under the loading curve), in joules. */
  function loadingWork(F, L, A, mat) {
    var V = A * L, s = stress(F, A);
    if (!isFinite(mat.yieldStress) || s <= mat.yieldStress) return 0.5 * s * s / mat.Y * V;
    var eY = mat.yieldStress / mat.Y;
    var eP = (s - mat.yieldStress) / mat.hardening;
    return 0.5 * mat.yieldStress * eY * V + 0.5 * (mat.yieldStress + s) * eP * V;
  }

  /** Recoverable (stored) energy after loading to F: the triangle under the
      unloading line, 1/2 σ (σ/Y) V. Beyond yield the remainder of the work
      done has been dissipated (heat). */
  function storedEnergy(F, L, A, mat) {
    var s = stress(F, A);
    return 0.5 * s * (s / mat.Y) * (A * L);
  }

  N.physics = N.physics || {};
  N.physics.elasticity = {
    MATERIALS: MATERIALS,
    stress: stress, strain: strain, area: area,
    youngsModulus: youngsModulus, elasticExtension: elasticExtension, stiffness: stiffness,
    loadingResponse: loadingResponse, unloadingResponse: unloadingResponse,
    keyStrains: keyStrains, stressStrainCurve: stressStrainCurve,
    stressAtStrain: stressAtStrain, regionAtStrain: regionAtStrain,
    leastSquares: leastSquares,
    springEnergy: springEnergy, wireEnergy: wireEnergy, resilience: resilience,
    energyDensity: energyDensity, loadingWork: loadingWork, storedEnergy: storedEnergy
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
