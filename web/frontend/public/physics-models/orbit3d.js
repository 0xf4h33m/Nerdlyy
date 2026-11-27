/* Nerdlyy — Orbits in 3D: circular satellite orbit around a planet.
   Analytic model (rendering-free; used by labs/orbit-3d.html and tests).

   Frame: the planet sits at the origin; the equatorial plane is the xz-plane
   and +y is celestial north. The orbit is a circle of radius r = R + h,
   inclined by angle i about the x-axis. At t = 0 the satellite crosses the
   ascending node at (r, 0, 0).

     speed v = √(G M / r)          (circular orbit, vis-viva with a = r)
     period T = 2π √(r³ / (G M))   (Kepler's third law, T² ∝ r³)

   Position at time t — circle in the orbital plane, then inclined:
     base      p = (r cos θ, 0, r sin θ),   θ = 2π t / T
     rotated   y' = −r sin θ · sin i,  z' = r sin θ · cos i            */
(function (N) {
  'use strict';
  var P = N.physics = N.physics || {};

  var orbit3d = {
    /* standard gravitational parameter GM (m³/s²) and mean radius R (m) */
    BODIES: {
      earth: { name: 'Earth', GM: 3.986004418e14, R: 6371e3, atmosphereKm: 100, daySeconds: 86164.1 },
      mars: { name: 'Mars', GM: 4.282837362069904e13, R: 3389.5e3, atmosphereKm: 100, daySeconds: 88642.7 },
      moon: { name: 'Moon', GM: 4.9048695e12, R: 1737.4e3, atmosphereKm: 0, daySeconds: 2360591.5 }
    },

    analyze: function (params) {
      var body = orbit3d.BODIES[params.body] || orbit3d.BODIES.earth;
      var altKm = params.altitudeKm;
      var inc = (params.inclinationDeg || 0) * Math.PI / 180;
      var out = {
        ok: true, reason: '', degenerate: false, body: body.name,
        inclinationDeg: params.inclinationDeg || 0
      };
      if (!isFinite(altKm) || altKm <= 0) {
        out.ok = false; out.degenerate = true;
        out.reason = 'Altitude must be a positive number — at or below the surface the satellite is on the ground, not in orbit.';
        return out;
      }
      if (body.atmosphereKm && altKm < body.atmosphereKm) {
        out.ok = false; out.degenerate = true;
        out.reason = body.name + '\'s atmosphere reaches roughly ' + body.atmosphereKm + ' km: below that, drag decays the orbit within days. Raise the altitude for a sustainable orbit.';
        return out;
      }
      var r = body.R + altKm * 1000;
      out.orbitRadius = r;                       // m, from planet centre
      out.altitude = altKm * 1000;               // m
      out.speed = Math.sqrt(body.GM / r);        // m/s
      out.period = 2 * Math.PI * Math.sqrt(r * r * r / body.GM); // s
      out.inclination = inc;
      out.revsPerDay = body.daySeconds / out.period;
      out.geostationary = Math.abs(out.period - body.daySeconds) < 600;
      out.orbitalEnergy = -body.GM / (2 * r);    // J/kg (specific)
      return out;
    },

    positionAt: function (params, t) {
      var A = orbit3d.analyze(params);
      if (!A.ok) return { x: 0, y: 0, z: 0 };
      var th = 2 * Math.PI * t / A.period;
      var r = A.orbitRadius, si = Math.sin(A.inclination), ci = Math.cos(A.inclination);
      return { x: r * Math.cos(th), y: -r * Math.sin(th) * si, z: r * Math.sin(th) * ci };
    },

    velocityAt: function (params, t) {
      var A = orbit3d.analyze(params);
      if (!A.ok) return { vx: 0, vy: 0, vz: 0 };
      var w = 2 * Math.PI / A.period;
      var th = w * t;
      var r = A.orbitRadius, si = Math.sin(A.inclination), ci = Math.cos(A.inclination);
      return { vx: -r * w * Math.sin(th), vy: -r * w * Math.cos(th) * si, vz: r * w * Math.cos(th) * ci };
    },

    /* Sample one full orbit for drawing the ring: n points (default 128). */
    sampleOrbit: function (params, n) {
      var A = orbit3d.analyze(params);
      var pts = [];
      if (!A.ok) return pts;
      n = n || 128;
      for (var i = 0; i <= n; i++) pts.push(orbit3d.positionAt(params, A.period * i / n));
      return pts;
    }
  };

  P.orbit3d = orbit3d;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
