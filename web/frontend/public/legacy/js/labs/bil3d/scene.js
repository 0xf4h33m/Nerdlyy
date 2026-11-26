/* Nerdlyy — Wire & Motor 3D scene: a current-carrying conductor in the gap of a
   magnet, plus a commutated motor coil. Rendering ONLY — force magnitudes and
   the motor state come from N.physics.forceCurrent.

   Geometry convention (matches the physics module):
   - B points along +x (N pole on the left, S pole on the right).
   - The straight wire tilts in the x–z plane; thetaDeg is the wire–field angle.
   - F = I L × B is always vertical (±y) for this geometry, magnitude B I L sin θ.
   Scene units are arbitrary; the app maps readouts to SI. */
(function (N) {
  'use strict';

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};
    var base = N.labs.lab3d.create(container, { units: 14, ground: false, axes: false, onTick: function (dt) { userTick(dt); } });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    base.renderer.setClearColor(0xE2EAF5);
    scene.fog = null;
    var api = {};

    /* slightly calmer hemisphere light than the default rig */
    scene.traverse(function (c) { if (c.isHemisphereLight) c.intensity = 0.62; });

    /* ---------- materials ---------- */
    var coralMat = new THREE.MeshStandardMaterial({ color: 0xE14E36, roughness: 0.5, metalness: 0.1 });
    var blueMat = new THREE.MeshStandardMaterial({ color: 0x4A7DE0, roughness: 0.5, metalness: 0.1 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cf, roughness: 0.35, metalness: 0.85 });
    var copperMat = new THREE.MeshStandardMaterial({ color: 0xc47a3a, roughness: 0.4, metalness: 0.7 });
    var inkMat = new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.6, metalness: 0.2 });
    var woodMat = new THREE.MeshStandardMaterial({ color: 0xb98a54, roughness: 0.7 });

    /* ---------- magnet poles: N (left, coral) and S (right, blue) ---------- */
    function pole(x, mat, letter, color) {
      var g = new THREE.Group();
      var block = new THREE.Mesh(new THREE.BoxGeometry(3.4, 9, 9), mat);
      block.castShadow = true;
      g.add(block);
      var tip = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.4, 5.4), mat);
      tip.position.x = (x < 0 ? 1 : -1) * 2.4;
      tip.castShadow = true;
      g.add(tip);
      var lbl = base.label(letter, color, 2.6);
      lbl.position.set((x < 0 ? 1 : -1) * 2.0, 5.6, 0);
      g.add(lbl);
      g.position.set(x, 0, 0);
      return g;
    }
    scene.add(pole(-9.5, coralMat, 'N', '#E14E36'));
    scene.add(pole(9.5, blueMat, 'S', '#4A7DE0'));

    /* bench board under the action (visual grounding) */
    var board = new THREE.Mesh(new THREE.BoxGeometry(17, 0.5, 11), woodMat);
    board.position.y = -6.4;
    board.receiveShadow = true;
    scene.add(board);

    /* ---------- field arrows between the poles (along +x) ---------- */
    var bGroup = new THREE.Group();
    (function buildB() {
      var rows = [-3, -1.5, 0, 1.5, 3], cols = [-3.4, -1.7, 0, 1.7, 3.4];
      rows.forEach(function (z) {
        cols.forEach(function (y) {
          var a = base.arrow(0x4A7DE0, [1, 0, 0], [-5.2, y, z], 3.2);
          bGroup.add(a);
        });
      });
    })();
    scene.add(bGroup);
    var bLabel = base.label('B', '#4A7DE0', 2.2);
    bLabel.position.set(0, 5.2, -4.4);
    scene.add(bLabel);

    /* ---------- straight wire (tilts in the x–z plane) ---------- */
    var WIRE_LEN = 11;
    var wireGroup = new THREE.Group();
    var wireMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, WIRE_LEN, 14), copperMat);
    wireMesh.rotation.x = Math.PI / 2;         // cylinder axis → world z inside the group
    wireMesh.castShadow = true;
    wireGroup.add(wireMesh);
    var leadL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 10), inkMat);
    var leadR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 10), inkMat);
    leadL.position.set(0, 0, WIRE_LEN / 2 + 2.2);
    leadR.position.set(0, 0, -(WIRE_LEN / 2 + 2.2));
    wireGroup.add(leadL, leadR);
    var iArrow = base.arrow(0x172747, [0, 0, 1], [0, 0, 3.2], 3.4);
    wireGroup.add(iArrow);
    var iLabel = base.label('I', '#172747', 2.0);
    iLabel.position.set(0, 0.4, 6.8);
    wireGroup.add(iLabel);
    scene.add(wireGroup);

    /* ---------- force arrow (vertical, coral) + dotted rail ---------- */
    var fArrow = base.arrow(0xE14E36, [0, 1, 0], [0, 0, 0], 4);
    scene.add(fArrow);
    var fLabel = base.label('F', '#E14E36', 2.2);
    scene.add(fLabel);
    var railGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -5.6, 0), new THREE.Vector3(0, 5.6, 0)
    ]);
    var rail = new THREE.Line(railGeo, new THREE.LineDashedMaterial({ color: 0xE14E36, dashSize: 0.5, gapSize: 0.4, transparent: true, opacity: 0.5 }));
    rail.computeLineDistances();
    scene.add(rail);

    /* ---------- motor coil (second mode), rotates about the z axle ---------- */
    var motorGroup = new THREE.Group();
    var coilHalfW = 3.4, coilHalfH = 2.4, COIL_SIDES = 2.2;
    (function buildCoil() {
      var turns = 3;
      for (var t = 0; t < turns; t++) {
        var off = (t - (turns - 1) / 2) * 0.34;
        var pts = [
          new THREE.Vector3(-coilHalfW, -coilHalfH, -COIL_SIDES + off),
          new THREE.Vector3(-coilHalfW, coilHalfH, -COIL_SIDES + off),
          new THREE.Vector3(coilHalfW, coilHalfH, -COIL_SIDES + off),
          new THREE.Vector3(coilHalfW, -coilHalfH, -COIL_SIDES + off),
          new THREE.Vector3(-coilHalfW, -coilHalfH, -COIL_SIDES + off)
        ];
        var geo = new THREE.BufferGeometry().setFromPoints(pts);
        motorGroup.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xc47a3a })));
      }
      var axle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 12, 10), steelMat);
      axle.rotation.x = Math.PI / 2;
      motorGroup.add(axle);
      var seg = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.5, 12, 1, false, 0, Math.PI), copperMat);
      seg.rotation.x = Math.PI / 2;
      seg.position.z = 5.4;
      var seg2 = seg.clone();
      seg2.rotation.z = Math.PI;
      motorGroup.add(seg, seg2);
      var brushL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.5), inkMat);
      brushL.position.set(-0.62, 0, 5.4);
      var brushR = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.4, 0.5), inkMat);
      brushR.position.set(0.62, 0, 5.4);
      motorGroup.add(brushL, brushR);
    })();
    var fSide1 = base.arrow(0xE14E36, [0, 1, 0], [0, 0, 0], 3);
    var fSide2 = base.arrow(0xE14E36, [0, -1, 0], [0, 0, 0], 3);
    motorGroup.visible = false;
    scene.add(fSide1, fSide2, motorGroup);

    /* ---------- state application ---------- */
    var toggles = { showB: true, showF: true, labels: true };

    function applyVisibility() {
      bGroup.visible = toggles.showB;
      bLabel.visible = toggles.labels && toggles.showB;
      var wireMode = wireGroup.visible;
      iArrow.visible = wireMode && toggles.labels && api._iSign !== 0;
      iLabel.visible = wireMode && toggles.labels && api._iSign !== 0;
      rail.visible = toggles.showF && wireMode;
    }

    api.setToggles = function (t) {
      toggles.showB = t.showB !== false;
      toggles.showF = t.showF !== false;
      toggles.labels = t.labels !== false;
      applyVisibility();
    };

    /* straight-wire mode update. s: {thetaDeg, currentSign, bMag, fUnits, forceSense} */
    api.setWire = function (s) {
      api._iSign = s.currentSign || 0;
      wireGroup.visible = true;
      motorGroup.visible = false;
      fSide1.visible = fSide2.visible = false;
      var th = (s.thetaDeg || 0) * Math.PI / 180;
      // wire direction is (cos θ, 0, sin θ) measured from +x (B): the cylinder's
      // local axis is z, so rotation.y = θ − 90° maps local z onto that direction.
      wireGroup.rotation.y = th - Math.PI / 2;
      var sgn = s.currentSign || 0;
      iArrow.visible = sgn !== 0 && toggles.labels;
      iArrow.setDirection(new THREE.Vector3(0, 0, sgn >= 0 ? 1 : -1));
      iArrow.position.set(0, 0, sgn >= 0 ? 3.2 : -3.2);
      iLabel.visible = sgn !== 0 && toggles.labels;
      iLabel.position.set(0, 0.4, sgn >= 0 ? 6.9 : -6.9);
      var bNorm = Math.max(0.12, Math.min(1, (s.bMag || 0) / 0.8));
      bGroup.children.forEach(function (a) { a.line.material.transparent = true; a.line.material.opacity = bNorm; });
      var fLen = Math.max(0.001, (s.fUnits || 0)) * 5.4;
      var sense = s.forceSense || 0;
      fArrow.visible = toggles.showF && (s.fUnits || 0) > 0.02;
      fArrow.setDirection(new THREE.Vector3(0, sense >= 0 ? 1 : -1, 0));
      fArrow.setLength(Math.max(0.9, fLen), Math.max(0.5, fLen * 0.22), Math.max(0.25, fLen * 0.12));
      fLabel.visible = fArrow.visible && toggles.labels;
      fLabel.position.set(0.5, (sense >= 0 ? 1 : -1) * (Math.max(0.9, fLen) + 1.0), 0);
      applyVisibility();
    };

    /* motor mode update. s: {phi (rad), bMag, fUnits} */
    api.setMotor = function (s) {
      api._iSign = 1;
      wireGroup.visible = false;
      motorGroup.visible = true;
      var phi = s.phi || 0;
      motorGroup.rotation.z = phi;
      var fLen = Math.max(0.9, (s.fUnits || 0) * 5.4);
      var show = toggles.showF && (s.fUnits || 0) > 0.02;
      fSide1.visible = fSide2.visible = show;
      var wx = -coilHalfW * Math.cos(phi);
      var wy = -coilHalfW * Math.sin(phi);
      // torque sense held by the commutator: force on the left side flips with cos φ
      var flip = Math.cos(phi) >= 0 ? 1 : -1;
      fSide1.position.set(wx, wy, 0);
      fSide1.setDirection(new THREE.Vector3(0, flip >= 0 ? 1 : -1, 0));
      fSide1.setLength(fLen, fLen * 0.22, fLen * 0.12);
      fSide2.position.set(-wx, -wy, 0);
      fSide2.setDirection(new THREE.Vector3(0, flip >= 0 ? -1 : 1, 0));
      fSide2.setLength(fLen, fLen * 0.22, fLen * 0.12);
      var bNorm = Math.max(0.12, Math.min(1, (s.bMag || 0) / 0.8));
      bGroup.children.forEach(function (a) { a.line.material.transparent = true; a.line.material.opacity = bNorm; });
      fArrow.visible = false;
      fLabel.visible = false;
      rail.visible = false;
      applyVisibility();
    };

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(0.001, 0.14, 21, [0, 0, 0]);
      else if (mode === 'side') base.setOrbit(Math.PI / 2, 1.32, 17, [0, 0, 0]);
      else if (mode === 'field') base.setOrbit(0.001, 1.42, 15.5, [0, 0, 0]);
      else base.setOrbit(0.85, 1.15, 19.5, [0, 0, 0]);
    };

    api.scene = scene;
    api.base = base;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.bil3dScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
