/* Nerdlyy — Kinetic Gas Simulator physics (pure, no DOM).
   Hard-sphere molecules in a 2D box that represents a slice of a 3D
   container (depth d). Each molecule carries a full 3D velocity
   (vx, vy, vz) but moves in the projected (x, y) plane; wall collisions
   flip the perpendicular component, exactly as a 3D molecule would.
   With <vx^2> = kT/m the counted wall impulses therefore reproduce the
   ideal-gas pressure P = NkT/V, and the 3D speeds obey v_rms = sqrt(3kT/m).
   Model assumptions (disclosed in the lab): ideal hard spheres, elastic
   collisions, no intermolecular forces, thermostatted temperature. */
(function (N) {
  'use strict';

  var R = 8.314;                    // J/(mol·K) — textbook value used throughout
  var N_A = 6.02214076e23;          // 1/mol
  /* K_B is DERIVED as R/N_A so every relation in this module is internally
     consistent (kB·NA = R exactly). Deriving from the rounded textbook R keeps
     the molar and molecular formulas from disagreeing in the 5th digit. */
  var K_B = R / N_A;                // J/K (≈ 1.3806e-23)

  /* ---------- pure analytic relations ---------- */

  /** Molar-mass rms speed: v_rms = sqrt(3RT/M), M in kg/mol. */
  function vrms(T, M) { return Math.sqrt(3 * R * T / M); }

  /** Mean-square molecular speed <v^2> = 3RT/M (m^2/s^2). */
  function meanSquareSpeed(T, M) { return 3 * R * T / M; }

  /** Kinetic-theory pressure P = (1/3) rho <v^2>, rho in kg/m^3. */
  function pressureKinetic(rho, v2mean) { return rho * v2mean / 3; }

  /** Ideal-gas pressure from particle count: P = N k T / V. */
  function idealPressure(count, T, V) {
    if (V <= 0) return NaN;
    return count * K_B * T / V;
  }

  /** Mass of one molecule of molar mass M (kg/mol). */
  function moleculeMass(M) { return M / N_A; }

  /* ---------- seeded RNG + gaussian sampling ---------- */

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function gauss(rng) {
    var u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /* ---------- simulation core (pure state object) ---------- */

  /**
   * createSim(cfg): cfg = { N, Lx, Ly, depth (m), M (kg/mol), T (K), seed }
   * Box volume V = Lx*Ly*depth. Velocities drawn so that each component has
   * variance kT/m (3D Maxwell-Boltzmann); positions uniform in the box.
   */
  function createSim(cfg) {
    var n = cfg.N, m = moleculeMass(cfg.M), rng = mulberry32(cfg.seed || 42);
    var sim = {
      N: n, Lx: cfg.Lx, Ly: cfg.Ly, depth: cfg.depth,
      M: cfg.M, m: m, T: cfg.T, time: 0,
      x: new Array(n), y: new Array(n),
      vx: new Array(n), vy: new Array(n), vz: new Array(n),
      radius: cfg.radius || 0.15e-9,
      // wall-impulse bookkeeping (pressure measured by real counting)
      impulseTotal: 0,      // kg·m/s accumulated since creation
      collisionsMW: 0,      // molecule–molecule collision count
      wallHits: 0,          // molecule–wall collision count
      Psmooth: null,        // exponentially smoothed measured pressure (Pa)
      rng: rng
    };
    var varC = K_B * cfg.T / m;                 // variance per component
    var sd = Math.sqrt(varC);
    for (var i = 0; i < n; i++) {
      sim.x[i] = rng() * sim.Lx;
      sim.y[i] = rng() * sim.Ly;
      sim.vx[i] = sd * gauss(rng);
      sim.vy[i] = sd * gauss(rng);
      sim.vz[i] = sd * gauss(rng);
    }
    return sim;
  }

  /** Thermostat: rescale all three velocity components to a new T. */
  function setTemperature(sim, Tnew) {
    if (Tnew <= 0 || !isFinite(Tnew)) return;
    var f = Math.sqrt(Tnew / sim.T);
    for (var i = 0; i < sim.N; i++) {
      sim.vx[i] *= f; sim.vy[i] *= f; sim.vz[i] *= f;
    }
    sim.T = Tnew;
    sim.Psmooth = null; // re-converge the gauge
  }

  /** Change the box length Lx (piston wall). Positions are clamped inside. */
  function setVolumeLength(sim, LxNew) {
    sim.Lx = Math.max(2e-9, LxNew);
    for (var i = 0; i < sim.N; i++) sim.x[i] = Math.min(sim.x[i], sim.Lx - sim.radius);
    sim.Psmooth = null;
  }

  /**
   * Advance by dt (seconds of simulated time). Wall reflections record the
   * delivered impulse 2*m*|v_perp|; molecule pairs within 2r collide
   * elastically (equal masses exchange the normal components of their 2D
   * velocity; vz is untouched, conserving total energy).
   */
  function step(sim, dt) {
    var n = sim.N, m = sim.m, r = sim.radius, d = 2 * r, d2 = d * d;
    var Jstep = 0, hits = 0;
    var i, j, dx, dy, dist2;

    for (i = 0; i < n; i++) {
      sim.x[i] += sim.vx[i] * dt;
      sim.y[i] += sim.vy[i] * dt;
      // walls perpendicular to x
      if (sim.x[i] < r) {
        sim.x[i] = r + (r - sim.x[i]);
        Jstep += 2 * m * Math.abs(sim.vx[i]); sim.vx[i] = -sim.vx[i]; hits++;
      } else if (sim.x[i] > sim.Lx - r) {
        sim.x[i] = (sim.Lx - r) - (sim.x[i] - (sim.Lx - r));
        Jstep += 2 * m * Math.abs(sim.vx[i]); sim.vx[i] = -sim.vx[i]; hits++;
      }
      // walls perpendicular to y
      if (sim.y[i] < r) {
        sim.y[i] = r + (r - sim.y[i]);
        Jstep += 2 * m * Math.abs(sim.vy[i]); sim.vy[i] = -sim.vy[i]; hits++;
      } else if (sim.y[i] > sim.Ly - r) {
        sim.y[i] = (sim.Ly - r) - (sim.y[i] - (sim.Ly - r));
        Jstep += 2 * m * Math.abs(sim.vy[i]); sim.vy[i] = -sim.vy[i]; hits++;
      }
    }

    // pairwise elastic collisions (2D normal, equal masses)
    for (i = 0; i < n; i++) {
      for (j = i + 1; j < n; j++) {
        dx = sim.x[j] - sim.x[i]; dy = sim.y[j] - sim.y[i];
        dist2 = dx * dx + dy * dy;
        if (dist2 < d2 && dist2 > 1e-30) {
          var dist = Math.sqrt(dist2), nx = dx / dist, ny = dy / dist;
          var rvx = sim.vx[i] - sim.vx[j], rvy = sim.vy[i] - sim.vy[j];
          var rel = rvx * nx + rvy * ny;
          if (rel > 0) { // approaching along n
            var ex = rel * nx, ey = rel * ny;
            sim.vx[i] -= ex; sim.vy[i] -= ey;
            sim.vx[j] += ex; sim.vy[j] += ey;
            sim.collisionsMW++;
            // positional separation to avoid sticking
            var overlap = (d - dist) / 2;
            sim.x[i] -= overlap * nx; sim.y[i] -= overlap * ny;
            sim.x[j] += overlap * nx; sim.y[j] += overlap * ny;
          }
        }
      }
    }

    // pressure from counted impulses: P = J / (dt * total wall area)
    var area = 2 * (sim.Lx + sim.Ly) * sim.depth;   // four walls, depth d
    var Pinst = Jstep / (dt * area);
    // exponential smoothing, tau = 2 ps of simulated time
    var tau = 2e-12, alpha = Math.min(1, dt / tau);
    if (sim.Psmooth == null || !isFinite(sim.Psmooth)) sim.Psmooth = Pinst;
    else sim.Psmooth += alpha * (Pinst - sim.Psmooth);

    sim.impulseTotal += Jstep;
    sim.wallHits += hits;
    sim.time += dt;
  }

  /** Volume of the box (m^3). */
  function volume(sim) { return sim.Lx * sim.Ly * sim.depth; }

  /** Measured (counted) pressure, smoothed. */
  function measuredPressure(sim) { return sim.Psmooth || 0; }

  /** Mean-square speed of the current 3D velocities. */
  function simMeanSquare(sim) {
    var s = 0;
    for (var i = 0; i < sim.N; i++) s += sim.vx[i] * sim.vx[i] + sim.vy[i] * sim.vy[i] + sim.vz[i] * sim.vz[i];
    return s / sim.N;
  }

  /** Simulated v_rms = sqrt(<v^2>) of the molecules. */
  function simVrms(sim) { return Math.sqrt(simMeanSquare(sim)); }

  /** Total kinetic energy of all molecules (J). */
  function totalKE(sim) { return 0.5 * sim.m * sim.N * simMeanSquare(sim); }

  /** Speed histogram: counts of 3D speeds in [0, vmax], nbins bins. */
  function histogram(sim, nbins, vmax) {
    var bins = new Array(nbins).fill(0);
    for (var i = 0; i < sim.N; i++) {
      var v = Math.sqrt(sim.vx[i] * sim.vx[i] + sim.vy[i] * sim.vy[i] + sim.vz[i] * sim.vz[i]);
      var b = Math.floor(v / vmax * nbins);
      if (b >= 0 && b < nbins) bins[b]++;
      else if (b >= nbins) bins[nbins - 1]++;
    }
    return bins;
  }

  N.physics = N.physics || {};
  N.physics.kineticGas = {
    R: R, K_B: K_B, N_A: N_A,
    vrms: vrms,
    meanSquareSpeed: meanSquareSpeed,
    pressureKinetic: pressureKinetic,
    idealPressure: idealPressure,
    moleculeMass: moleculeMass,
    createSim: createSim,
    setTemperature: setTemperature,
    setVolumeLength: setVolumeLength,
    step: step,
    volume: volume,
    measuredPressure: measuredPressure,
    simMeanSquare: simMeanSquare,
    simVrms: simVrms,
    totalKE: totalKE,
    histogram: histogram
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
