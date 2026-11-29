/* Nerdlyy — Lorentz-force 3D scene: charge moving in a uniform magnetic field.
   Rendering ONLY — every position/radius comes from N.physics.lorentz3d.
   The real gyroradius of a laboratory particle is sub-millimetre, so the
   scene applies an explicit, labelled visual scale (same shape, enlarged). */
(function (N) {
  'use strict';

  function create(container, opts) {
    opts = opts || {};
    var base = N.labs.lab3d.create(container, { units: 16, ground: true, axes: true, onTick: opts.onTick });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    var api = {};

    /* ---------- field volume: B along +z, drawn as arrows in a box ---------- */
    var fieldGroup = new THREE.Group();
    var box = new THREE.Mesh(
      new THREE.BoxGeometry(26, 12, 30),
      new THREE.MeshStandardMaterial({ color: 0x8DB5F4, transparent: true, opacity: 0.06, depthWrite: false })
    );
    box.position.set(0, 3, 4);
    fieldGroup.add(box);
    var boxEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(26, 12, 30)),
      new THREE.LineBasicMaterial({ color: 0x5B8DEF, transparent: true, opacity: 0.35 })
    );
    boxEdge.position.copy(box.position);
    fieldGroup.add(boxEdge);
    // 4 × 3 × 1 grid of cyan B arrows along +z (B exits the screen toward the viewer)
    var bMat = new THREE.MeshBasicMaterial({ color: 0x4A7DE0 });
    for (var ix = -1.5; ix <= 1.5; ix++) {
      for (var iy = 0; iy <= 2; iy++) {
        var a = new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), new THREE.Vector3(ix * 6.5, 1 + iy * 4, -12), 30, 0x5B8DEF, 1.6, 0.9);
        a.line.material = new THREE.LineBasicMaterial({ color: 0x5B8DEF, transparent: true, opacity: 0.55 });
        a.cone.material = bMat.clone();
        fieldGroup.add(a);
      }
    }
    var bLabel = base.label('B', '#4A7DE0', 6);
    bLabel.position.set(-11, 11, -14);
    fieldGroup.add(bLabel);
    scene.add(fieldGroup);

    /* ---------- helix path + trail ---------- */
    var trajLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineDashedMaterial({ color: 0x43537A, dashSize: 1.2, gapSize: 0.8, transparent: true, opacity: 0.55 })
    );
    scene.add(trajLine);

    var MAX_TRAIL = 6000;
    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRAIL * 3), 3));
    trailGeo.setDrawRange(0, 0);
    var trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xFF6B50 }));
    scene.add(trailLine);

    /* ---------- the charge + vectors ---------- */
    var charge = new THREE.Mesh(
      new THREE.SphereGeometry(0.7, 24, 18),
      new THREE.MeshStandardMaterial({ color: 0xFF6B50, emissive: 0x7E2A16, roughness: 0.25, metalness: 0.1 })
    );
    charge.castShadow = true;
    scene.add(charge);
    var chargeGlow = new THREE.Mesh(
      new THREE.SphereGeometry(1.05, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.18 })
    );
    scene.add(chargeGlow);

    var velArrow = base.arrow(0x172747, [1, 0, 0], [0, 0, 0], 6);
    scene.add(velArrow);
    var compArrows = [
      base.arrow(0xE14E36, [1, 0, 0], [0, 0, 0], 4),  // v⊥ (x)
      base.arrow(0x1E9E7B, [0, 1, 0], [0, 0, 0], 4),  // (y)
      base.arrow(0x4A7DE0, [0, 0, 1], [0, 0, 0], 4)   // v∥ (z)
    ];
    compArrows.forEach(function (a) { scene.add(a); });

    /* ---------- radius marker (circle centre → charge) ---------- */
    var radiusLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0x1E9E7B, dashSize: 0.7, gapSize: 0.45, transparent: true, opacity: 0.8 })
    );
    scene.add(radiusLine);
    var rLabel = base.label('r', '#1E9E7B', 4.5);
    scene.add(rLabel);

    /* ---------- start marker at the origin ---------- */
    var startDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 20),
      new THREE.MeshBasicMaterial({ color: 0x172747, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    startDot.rotation.x = -Math.PI / 2;
    startDot.position.set(0, 0.02, 0);
    scene.add(startDot);

    /* ---------- visual scale badge (honesty) ---------- */
    var scaleLabel = base.label('scene scale ×1', '#3E4F6D', 12);
    scaleLabel.position.set(9, 12, 8);
    scene.add(scaleLabel);

    /* ---------- camera presets ---------- */
    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(-Math.PI / 2, 0.12, 34, [0, 2, 2]);
      else if (mode === 'side') base.setOrbit(0.02, 1.35, 36, [0, 4, 2]);
      else if (mode === 'field') base.setOrbit(0.0, 1.5708 - 0.28, 26, [0, 3, 2]); // nearly along +z: see the circle
      else base.setOrbit(0.85, 1.05, 34, [0, 3, 2]);
      api.onCamMode && api.onCamMode(api.getCameraMode ? api.getCameraMode() : 'free');
    };

    /* ---------- per-frame data ---------- */
    api.setCharge = function (pos, vel, opts2) {
      opts2 = opts2 || {};
      charge.position.set(pos.x, pos.y, pos.z);
      chargeGlow.position.copy(charge.position);
      chargeGlow.visible = api.showGlow !== false;
      var showV = api.showVelocity !== false && vel && opts2.flying !== false;
      velArrow.visible = showV;
      if (showV) {
        var len = 3 + Math.min(6, 0.00004 * Math.hypot(vel.vx, vel.vy, vel.vz) * (api._vScale || 1));
        velArrow.position.copy(charge.position);
        velArrow.setDirection(new THREE.Vector3(vel.vx, vel.vy, vel.vz).normalize());
        velArrow.setLength(len, len * 0.25, len * 0.14);
      }
      compArrows.forEach(function (a) { a.visible = false; });
      if (api.showComponents && vel && opts2.flying !== false) {
        var comps = [[vel.vx, 0], [vel.vy, 1], [vel.vz, 2]];
        comps.forEach(function (cp) {
          var a = compArrows[cp[1]];
          var mag = Math.abs(cp[0]);
          if (mag < 1e-12) return;
          a.visible = true;
          var d = cp[1] === 0 ? [Math.sign(cp[0]), 0, 0] : cp[1] === 1 ? [0, Math.sign(cp[0]), 0] : [0, 0, Math.sign(cp[0])];
          a.position.copy(charge.position);
          a.setDirection(new THREE.Vector3(d[0], d[1], d[2]));
          a.setLength(2.4 + Math.min(4, mag / (api._vRef || 1) * 2.4), 0.9, 0.5);
        });
      }
    };

    api.pushTrail = function (pos) {
      var attr = trailGeo.getAttribute('position');
      var n = trailGeo.drawRange.count;
      if (n >= MAX_TRAIL) return;
      attr.setXYZ(n, pos.x, pos.y, pos.z);
      trailGeo.setDrawRange(0, n + 1);
      attr.needsUpdate = true;
    };
    api.clearTrail = function () { trailGeo.setDrawRange(0, 0); };

    api.setPath = function (pts) {
      var v = pts.map(function (q) { return new THREE.Vector3(q.x, q.y, q.z); });
      trajLine.geometry.dispose();
      trajLine.geometry = new THREE.BufferGeometry().setFromPoints(v);
      trajLine.computeLineDistances();
      trajLine.visible = api.showTrajectory !== false;
    };

    api.setRadiusMarker = function (centre, pos, show) {
      radiusLine.visible = rLabel.visible = !!show && api.showGuides !== false;
      if (!show) return;
      radiusLine.geometry.dispose();
      radiusLine.geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(centre.x, centre.y, centre.z),
        new THREE.Vector3(pos.x, pos.y, pos.z)
      ]);
      radiusLine.computeLineDistances();
      rLabel.position.set((centre.x + pos.x) / 2, (centre.y + pos.y) / 2 + 0.9, (centre.z + pos.z) / 2);
    };

    api.setScaleLabel = function (text) {
      var cnv = scaleLabel.material.map.image;
      var c = cnv.getContext('2d');
      c.clearRect(0, 0, cnv.width, cnv.height);
      c.font = '600 44px ui-monospace, Consolas, monospace';
      c.fillStyle = '#3E4F6D';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 128, 50);
      scaleLabel.material.map.needsUpdate = true;
    };

    api.setFieldVisible = function (on) { fieldGroup.visible = !!on; };

    api.setToggles = function (t) {
      api.showTrajectory = !!t.trajectory;
      api.showVelocity = !!t.velocity;
      api.showComponents = !!t.components;
      api.showGuides = !!t.guides;
      trajLine.visible = !!t.trajectory;
      fieldGroup.visible = !!t.guides;
      startDot.visible = !!t.guides;
      scaleLabel.visible = !!t.guides;
      if (!t.guides) { radiusLine.visible = rLabel.visible = false; }
    };
    api.showGlow = true;

    api._setVelocityScale = function (vRef) { api._vRef = vRef; api._vScale = vRef; };

    api.dispose = base.dispose;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.lorentzScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
