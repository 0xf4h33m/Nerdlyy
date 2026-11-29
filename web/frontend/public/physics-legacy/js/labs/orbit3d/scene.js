/* Nerdlyy — Orbit 3D scene: satellite circling a planet on an inclined orbit.
   Rendering ONLY — positions come from N.physics.orbit3d. Planet radius maps
   to 6 scene units; the orbit ring and satellite follow exactly. */
(function (N) {
  'use strict';

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};
    var spinAcc = 0;
    var apiSpin = { _spin: true };
    var base = N.labs.lab3d.create(container, {
      units: 16, ground: false, axes: false,
      onTick: function (dt) {
        if (apiSpin._spin) { spinAcc += dt * 0.05; if (planet) planet.rotation.y = spinAcc; }
        userTick(dt);
      }
    });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    scene.fog = null;                       // space is clear
    base.renderer.setClearColor(0x0B1220);  // deep space ink
    var api = {};
    var R_UNITS = 6;

    /* ---------- starfield ---------- */
    var starGeo = new THREE.BufferGeometry();
    var starPos = new Float32Array(900 * 3);
    for (var i = 0; i < 900; i++) {
      var th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      var rr = 300 + Math.random() * 200;
      starPos[i * 3] = rr * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = rr * Math.cos(ph);
      starPos[i * 3 + 2] = rr * Math.sin(ph) * Math.sin(th);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xCBD8EE, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.8 })));

    /* relight for space: harsh sun + faint blue fill */
    scene.children.forEach(function (c) { if (c.isHemisphereLight) c.intensity = 0.25; });
    var sunLight = null;
    scene.traverse(function (c) { if (c.isDirectionalLight) sunLight = c; });
    if (sunLight) { sunLight.intensity = 1.35; sunLight.position.set(80, 30, 40); }

    /* ---------- planet (procedural texture) ---------- */
    function planetTexture() {
      var c = document.createElement('canvas');
      c.width = 512; c.height = 256;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#1B6BB8';
      ctx.fillRect(0, 0, 512, 256);
      // oceans shading
      var g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, 'rgba(230,242,255,0.5)');
      g.addColorStop(0.5, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(230,242,255,0.5)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 256);
      // continents (seeded blobs so it is stable between renders)
      var seed = 7;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      ctx.fillStyle = '#3E9B5F';
      for (var b = 0; b < 26; b++) {
        var x = rnd() * 512, y = 60 + rnd() * 136, w = 20 + rnd() * 70, h = 12 + rnd() * 34;
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, rnd() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      // ice caps
      ctx.fillStyle = '#EDF6FF';
      ctx.fillRect(0, 0, 512, 14);
      ctx.fillRect(0, 242, 512, 14);
      var tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }
    var planet = new THREE.Mesh(
      new THREE.SphereGeometry(R_UNITS, 48, 32),
      new THREE.MeshStandardMaterial({ map: planetTexture(), roughness: 0.85, metalness: 0 })
    );
    scene.add(planet);
    var atmo = new THREE.Mesh(
      new THREE.SphereGeometry(R_UNITS * 1.03, 40, 28),
      new THREE.MeshBasicMaterial({ color: 0x8DB5F4, transparent: true, opacity: 0.14, side: THREE.BackSide })
    );
    scene.add(atmo);
    // polar axis + equator ring
    var axisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -R_UNITS * 1.35, 0), new THREE.Vector3(0, R_UNITS * 1.35, 0)]),
      new THREE.LineDashedMaterial({ color: 0x9DD9C7, dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.7 })
    );
    axisLine.computeLineDistances();
    scene.add(axisLine);
    var eqRing = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints((function () {
        var pts = [];
        for (var k = 0; k <= 96; k++) {
          var a = k / 96 * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * R_UNITS * 1.001, 0, Math.sin(a) * R_UNITS * 1.001));
        }
        return pts;
      })()),
      new THREE.LineBasicMaterial({ color: 0x9DD9C7, transparent: true, opacity: 0.5 })
    );
    scene.add(eqRing);

    /* ---------- orbit ring ---------- */
    var orbitRing = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.9 })
    );
    scene.add(orbitRing);
    var orbitFill = new THREE.LineLoop(   // faint node line (equatorial projection)
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-60, 0, 0), new THREE.Vector3(60, 0, 0)]),
      new THREE.LineDashedMaterial({ color: 0x8DB5F4, dashSize: 1.4, gapSize: 1, transparent: true, opacity: 0.35 })
    );
    orbitFill.computeLineDistances();
    scene.add(orbitFill);

    /* ---------- satellite ---------- */
    var sat = new THREE.Group();
    var body = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.55, 0.5),
      new THREE.MeshStandardMaterial({ color: 0xD7DEE9, roughness: 0.4, metalness: 0.6 })
    );
    body.castShadow = false;
    sat.add(body);
    var panelMat = new THREE.MeshStandardMaterial({ color: 0x2B4C9B, roughness: 0.3, metalness: 0.4, emissive: 0x12275A, emissiveIntensity: 0.4 });
    var p1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.02, 0.6), panelMat);
    p1.position.x = 1.2;
    sat.add(p1);
    var p2 = p1.clone(); p2.position.x = -1.2;
    sat.add(p2);
    var dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xE8EDF5, roughness: 0.5, side: THREE.DoubleSide })
    );
    dish.position.set(0, 0.36, 0);
    dish.rotation.x = Math.PI;
    sat.add(dish);
    scene.add(sat);

    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 3), 3));
    trailGeo.setDrawRange(0, 0);
    var trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xFFD166, transparent: true, opacity: 0.85 }));
    scene.add(trail);

    var radiusLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineBasicMaterial({ color: 0xFFD166, transparent: true, opacity: 0.5 })
    );
    scene.add(radiusLine);

    var rLabel = base.label('r', '#FFD166', 4);
    scene.add(rLabel);
    var iLabel = base.label('i', '#8DB5F4', 4);
    scene.add(iLabel);

    api.setPlanetSpin = function (on) { apiSpin._spin = !!on; };

    api.setOrbitRing = function (pts, inclinationRad) {
      var v = pts.map(function (q) { return new THREE.Vector3(q.x, q.y, q.z); });
      orbitRing.geometry.dispose();
      orbitRing.geometry = new THREE.BufferGeometry().setFromPoints(v);
      iLabel.visible = Math.abs(inclinationRad || 0) > 0.02;
      iLabel.position.set(-R_UNITS * 1.6, -R_UNITS * 0.9 * Math.sin(inclinationRad || 0), R_UNITS * 1.1);
    };

    api.setSatellite = function (pos, vel, opts2) {
      opts2 = opts2 || {};
      sat.position.set(pos.x, pos.y, pos.z);
      if (vel) {
        // orient: dish toward planet, panels along velocity
        var out = new THREE.Vector3(pos.x, pos.y, pos.z).normalize();
        sat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
        var fwd = new THREE.Vector3(vel.vx, vel.vy, vel.vz).normalize();
        var right = new THREE.Vector3().crossVectors(fwd, out).normalize();
        var fwd2 = new THREE.Vector3().crossVectors(out, right).normalize();
        var m = new THREE.Matrix4().makeBasis(right, out, fwd2);
        sat.quaternion.setFromRotationMatrix(m);
      }
      radiusLine.visible = api.showGuides !== false;
      if (radiusLine.visible) {
        radiusLine.geometry.dispose();
        radiusLine.geometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0), sat.position
        ]);
        rLabel.position.copy(sat.position).multiplyScalar(0.55).add(new THREE.Vector3(0, 1.2, 0));
      }
    };

    api.pushTrail = function (pos) {
      var attr = trailGeo.getAttribute('position');
      var n = trailGeo.drawRange.count;
      if (n >= 400) {
        // shift left by one to keep the last 400 samples
        for (var k = 0; k < 399; k++) {
          attr.setXYZ(k, attr.getX(k + 1), attr.getY(k + 1), attr.getZ(k + 1));
        }
        n = 399;
      }
      attr.setXYZ(n, pos.x, pos.y, pos.z);
      trailGeo.setDrawRange(0, n + 1);
      attr.needsUpdate = true;
    };
    api.clearTrail = function () { trailGeo.setDrawRange(0, 0); };

    api.setToggles = function (t) {
      api.showGuides = !!t.guides;
      api.showTrail = !!t.trail;
      eqRing.visible = axisLine.visible = orbitFill.visible = !!t.guides;
      radiusLine.visible = rLabel.visible = iLabel.visible = !!t.guides;
      trail.visible = !!t.trail;
      if (!t.guides) iLabel.visible = false;
    };
    api.showTrail = true;

    api.cameraPreset = function (mode, ctx) {
      var dist = (ctx && ctx.dist) || 40;
      if (mode === 'top') base.setOrbit(-Math.PI / 2, 0.1, dist, [0, 0, 0]);
      else if (mode === 'equatorial') base.setOrbit(0.05, 1.52, dist * 0.9, [0, 0, 0]);
      else if (mode === 'follow') {
        base.orbit.mode = 'follow';
        api.onCamMode && api.onCamMode('follow');
        return;
      } else base.setOrbit(0.85, 1.0, dist, [0, 0, 0]);
    };
    api.setFollowPos = function (p) { base.orbit.target.set(p.x, p.y, p.z); };

    api.dispose = base.dispose;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.orbitScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
