/* Nerdlyy — Brewster's law and reflection polarization (pure physics).
   Polarizing angle: tan(theta_p) = n2/n1 (from air: tan(theta_p) = n).
   Snell refraction; Fresnel intensity reflectances Rs, Rp for dielectrics;
   degree of polarization of the reflected light P = (Rs - Rp)/(Rs + Rp),
   which reaches exactly 1 at theta_p where Rp -> 0 and reflected ⊥ refracted. */
(function (N) {
  'use strict';
  var D2R = Math.PI / 180, R2D = 180 / Math.PI;

  /** Polarizing (Brewster) angle in degrees: arctan(n2/n1). */
  function brewsterAngle(n2, n1) {
    var na = (n1 == null ? 1 : n1), nb = n2;
    if (!(na > 0) || !(nb > 0)) return 0;
    return Math.atan(nb / na) * R2D;
  }

  /** Snell's law: refraction angle in degrees, or null for total internal reflection. */
  function refractionAngle(thetaIncDeg, n1, n2) {
    if (!(n1 > 0) || !(n2 > 0)) return null;
    var s = n1 * Math.sin(thetaIncDeg * D2R) / n2;
    if (s > 1 || s < -1) return null;           // total internal reflection
    return Math.asin(s) * R2D;
  }

  /** Angle between the reflected and refracted rays: 180 - theta_i - theta_t (degrees).
      Exactly 90 at the Brewster angle. Returns null when there is no refracted ray. */
  function reflectedRefractedAngle(thetaIncDeg, thetaRefrDeg) {
    if (thetaRefrDeg == null || !isFinite(thetaRefrDeg)) return null;
    return 180 - thetaIncDeg - thetaRefrDeg;
  }

  /** Fresnel intensity reflectances for unpolarized components at an interface.
      Returns { Rs, Rp } (fractions of the incident intensity in each polarization).
      Normal incidence uses the limit ((n1-n2)/(n1+n2))^2; TIR reflects fully. */
  function fresnelReflectances(thetaIncDeg, n1, n2) {
    function clamp01(v) { return Math.min(1, Math.max(0, v)); }
    if (!(n1 > 0) || !(n2 > 0)) return { Rs: 0, Rp: 0 };
    var ti = thetaIncDeg * D2R;
    var st = n1 * Math.sin(ti) / n2;
    if (st >= 1) return { Rs: 1, Rp: 1 };       // total internal reflection
    var tt = Math.asin(Math.min(1, st));
    if (Math.abs(ti) < 1e-9) {                  // normal incidence limit
      var r0 = (n1 - n2) / (n1 + n2);
      return { Rs: r0 * r0, Rp: r0 * r0 };
    }
    // Rs = [sin(ti - tt)/sin(ti + tt)]^2,  Rp = [tan(ti - tt)/tan(ti + tt)]^2
    var sinm = Math.sin(ti - tt), sinp = Math.sin(ti + tt);
    var cosm = Math.cos(ti - tt), cosp = Math.cos(ti + tt);
    var Rs, Rp;
    if (Math.abs(sinp) < 1e-12) { Rs = 0; Rp = 0; }
    else {
      Rs = (sinm / sinp) * (sinm / sinp);
      if (Math.abs(cosp) < 1e-12 || Math.abs(cosm) < 1e-12) Rp = 0;  // ti + tt = 90 deg: Rp = 0
      else Rp = Math.pow((sinm * cosp) / (cosm * sinp), 2);
    }
    return { Rs: clamp01(Rs), Rp: clamp01(Rp) };
  }

  /** Degree of polarization of the reflected ray: (Rs - Rp)/(Rs + Rp).
      0 at normal incidence, exactly 1 at the Brewster angle. Returns 0 if nothing reflects. */
  function reflectedPolarization(thetaIncDeg, n1, n2) {
    var F = fresnelReflectances(thetaIncDeg, n1, n2);
    var sum = F.Rs + F.Rp;
    if (sum <= 0) return 0;
    return (F.Rs - F.Rp) / sum;
  }

  /** Refractive index from a measured polarizing angle: n = tan(theta_p). */
  function indexFromAngle(thetaPDeg) {
    return Math.tan(thetaPDeg * D2R);
  }

  /** True when theta_inc sits within tol degrees of the medium's polarizing angle. */
  function isBrewster(thetaIncDeg, n2, n1, tol) {
    return Math.abs(thetaIncDeg - brewsterAngle(n2, n1)) <= (tol == null ? 0.5 : tol);
  }

  N.physics = N.physics || {};
  N.physics.brewster = {
    brewsterAngle: brewsterAngle,
    refractionAngle: refractionAngle,
    reflectedRefractedAngle: reflectedRefractedAngle,
    fresnelReflectances: fresnelReflectances,
    reflectedPolarization: reflectedPolarization,
    indexFromAngle: indexFromAngle,
    isBrewster: isBrewster
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
