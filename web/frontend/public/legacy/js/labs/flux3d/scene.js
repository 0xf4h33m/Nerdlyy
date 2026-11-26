/* Nerdlyy — Magnetic Flux 3D scene: a rectangular coil tilting in a uniform field.
   Rendering ONLY — flux values come from N.physics.magflux.

   Geometry convention:
   - B points along +x (a block of field arrows inside a wireframe region).
   - The coil's normal starts along +x (θ = 0 → maximum flux); the coil rotates
     about the vertical y axis, so the normal–field angle equals the rotation φ.
   - A translucent "projection window" beside the coil shows A·cos θ — the area
     the field actually sees. */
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

    scene.traverse(function (c) { if (c.isHemisphereLight) c.intensity = 0.62; });

    /* ---------- materials ---------- */
    var blueMat = new THREE.MeshStandardMaterial({ color: 0x4A7DE0, roughness: 0.5, metalness: 0.1 });
    var steelMat = new THREE.MeshStandardMaterial({ color: 0xb9c2cf, roughness: 0.35, metalness: 0.85 });
    var copperMat = new THREE.MeshStandardMaterial({ color: 0xc47a3a, roughness: 0.4, metalness: 0.7 });
    var woodMat = new THREE.MeshStandardMaterial({ color: 0xb98a54, roughness: 0.7 });

    /* ---------- field region: wireframe box + arrow grid along +x ---------- */
    var REGION = { x0: -6.5, x1: 6.5, hw: 4.4, hh: 3.4 };
    var regionBox = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(REGION.x1 - REGION.x0, REGION.hh * 2, REGION.hw * 2)),
      new THREE.LineBasicMaterial({ color: 0x9db4d8, transparent: true, opacity: 0.5 })
    );
    regionBox.position.y = 0;
    scene.add(regionBox);

    var bGroup = new THREE.Group();
    (function buildB() {
      var rows = [-2.6, -1.3, 0, 1.3, 2.6];
      var colsZ = [-3.4, -1.7, 0, 1.7, 3.4];
      rows.forEach(function (y) {
        colsZ.forEach(function (z) {
          var a = base.arrow(0x4A7DE0, [1, 0, 0], [REGION.x0 + 0.6, y, z], 3.4);
          bGroup.add(a);
        });
      });
    })();
    scene.add(bGroup);
    var bLabel = base.label('B', '#4A7DE0', 2.2);
    bLabel.position.set(0, REGION.hh + 0.9, -REGION.hw);
    scene.add(bLabel);

    /* bench board */
    var board = new THREE.Mesh(new THREE.BoxGeometry(16, 0.5, 11), woodMat);
    board.position.y = -5.6;
    board.receiveShadow = true;
    scene.add(board);

    /* ---------- the coil (rotates about y) ---------- */
    var coilGroup = new THREE.Group();
    var turnsVis = null;          // rebuilt when N changes
    var coilDims = { w: 4.6, h: 3.0 };   // scene units, mapped from SI by the app
    function buildTurns(n) {
      if (turnsVis) coilGroup.remove(turnsVis);
      turnsVis = new THREE.Group();
      var shown = Math.max(2, Math.min(6, Math.round(n / 8) + 2));
      for (var t = 0; t < shown; t++) {
        var off = (t - (shown - 1) / 2) * 0.22;
        var pts = rectPoints(coilDims.h / 2, coilDims.w / 2, off);
        var geo = new THREE.BufferGeometry().setFromPoints(pts);
        turnsVis.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xc47a3a })));
      }
      // thick edge tubes so the loop reads as wire, not graph paper
      var mat = new THREE.MeshStandardMaterial({ color: 0xc47a3a, roughness: 0.4, metalness: 0.7 });
      var ys = coilDims.h / 2, zs = coilDims.w / 2;
      var bars = [
        [[-ys, -zs], [ys, -zs]], [[-ys, zs], [ys, zs]],
        [[-ys, -zs], [-ys, zs]], [[ys, -zs], [ys, zs]]
      ];
      bars.forEach(function (b) {
        var a = new THREE.Vector3(0, b[0][0], b[0][1]);
        var c = new THREE.Vector3(0, b[1][0], b[1][1]);
        var len = a.distanceTo(c);
        var tube = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 8), mat);
        tube.position.copy(a).add(c).multiplyScalar(0.5);
        tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.clone().sub(a).normalize());
        turnsVis.add(tube);
      });
      coilGroup.add(turnsVis);
    }
    function rectPoints(hy, hz, off) {
      return [
        new THREE.Vector3(off, -hy, -hz), new THREE.Vector3(off, hy, -hz),
        new THREE.Vector3(off, hy, hz), new THREE.Vector3(off, -hy, hz),
        new THREE.Vector3(off, -hy, -hz)
      ];
    }
    buildTurns(24);
    // stand
    var stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 5.2, 10), steelMat);
    stand.position.y = -(coilDims.h / 2) - 2.6 - 0.9;
    coilGroup.add(stand);
    var foot = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.15, 0.28, 18), woodMat);
    foot.position.y = -(coilDims.h / 2) - 5.2 - 0.9;
    coilGroup.add(foot);
    scene.add(coilGroup);

    /* ---------- normal vector (coral) riding on the coil ---------- */
    var nArrow = base.arrow(0xE14E36, [1, 0, 0], [0, 0, 0], 3.6);
    coilGroup.add(nArrow);
    var nLabel = base.label('normal', '#E14E36', 1.9);
    nLabel.position.set(4.6, 0.4, 0);
    coilGroup.add(nLabel);

    /* ---------- projection window (A·cos θ) beside the coil ---------- */
    var projMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: 0x4A7DE0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    scene.add(projMesh);
    var projEdge = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(1, 1)),
      new THREE.LineBasicMaterial({ color: 0x4A7DE0 })
    );
    scene.add(projEdge);
    var projLabel = base.label('A · cos θ', '#4A7DE0', 1.9);
    scene.add(projLabel);

    /* ---------- API ---------- */
    var toggles = { showB: true, showNormal: true, showProjected: true, labels: true };

    api.setToggles = function (t) {
      toggles.showB = t.showB !== false;
      toggles.showNormal = t.showNormal !== false;
      toggles.showProjected = t.showProjected !== false;
      toggles.labels = t.labels !== false;
      applyVisibility();
    };

    function applyVisibility() {
      bGroup.visible = toggles.showB;
      bLabel.visible = toggles.labels && toggles.showB;
      nArrow.visible = toggles.showNormal;
      nLabel.visible = toggles.showNormal && toggles.labels;
    }

    /* s: {phi (rad), bMag, nTurns, wUnits, hUnits, fracLines (0..1)} */
    api.setCoil = function (s) {
      var phi = s.phi || 0;
      coilGroup.rotation.y = phi;
      nArrow.setDirection(new THREE.Vector3(Math.cos(phi), 0, -Math.sin(phi)));
      nArrow.setLength(3.6, 0.8, 0.45);
      if (s.nTurns != null && s._lastN !== s.nTurns) { buildTurns(s.nTurns); s._lastN = s.nTurns; }
      var bNorm = Math.max(0.12, Math.min(1, (s.bMag || 0) / 1.0));
      bGroup.children.forEach(function (a) { a.line.material.transparent = true; a.line.material.opacity = bNorm; });
      // projection window beside the coil (fixed in the y–z plane): h tall × w·cosφ wide
      var wProj = Math.max(0.05, (s.wUnits || coilDims.w)) * Math.abs(Math.cos(phi));
      var h = (s.hUnits || coilDims.h);
      projMesh.scale.set(wProj, h, 1);
      projEdge.scale.set(wProj, h, 1);
      var px = coilDims.w / 2 + 1.6;
      projMesh.position.set(px, 0, 0);
      projEdge.position.set(px, 0, 0);
      projMesh.visible = projEdge.visible = toggles.showProjected;
      projLabel.visible = toggles.showProjected && toggles.labels;
      projLabel.position.set(px + 0.4, h / 2 + 0.9, 0);
      // field arrows that thread the loop: subset inside |z| ≤ w·cosφ/2
      var halfW = wProj / 2;
      var zCols = [-3.4, -1.7, 0, 1.7, 3.4];
      var through = Math.round(9 * Math.max(0, Math.min(1, s.fracLines != null ? s.fracLines : 1)));
      var idx = 0;
      bGroup.children.forEach(function (a, i) {
        var z = zCols[Math.floor(i / 5)];
        var inLoop = Math.abs(z) <= halfW + 0.01;
        a.line.material.opacity = inLoop && idx < through ? bNorm : bNorm * 0.25;
        if (inLoop) idx++;
      });
      applyVisibility();
    };

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(0.001, 0.14, 19, [0, 0, 0]);
      else if (mode === 'side') base.setOrbit(Math.PI / 2, 1.32, 15, [0, 0, 0]);
      else if (mode === 'alongb') base.setOrbit(0.001, 1.45, 13.5, [0, 0, 0]);
      else base.setOrbit(0.85, 1.15, 17.5, [0, 0, 0]);
    };

    api.scene = scene;
    api.base = base;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.flux3dScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
