/* Nerdlyy — Standing Waves 3D scene: a string pinned between two posts,
   vibrating in its n-th harmonic.
   Rendering ONLY — every displacement, node position, frequency and speed
   comes from N.physics.standingWaves. The scene only converts metres to
   scene units (4 units per metre) and exaggerates the drawn amplitude so
   centimetre-scale motion is visible (disclosed in the assumptions modal). */
(function (N) {
  'use strict';

  var UPM = 4;        // scene units per metre
  var AMP_EXAG = 12;  // visual exaggeration of the drawn swing (display only)
  var SEG = 160;      // string segments (SEG + 1 vertices)

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};
    var P = N.physics.standingWaves;
    var t = 0; // model time (s), advanced at quarter speed so the pattern is watchable

    var base = N.labs.lab3d.create(container, {
      units: 14, ground: false, axes: false,
      onTick: function (dt) {
        t += dt * 0.25;
        updateString();
        userTick(dt);
      }
    });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    base.renderer.setClearColor(0xE2EAF5);
    scene.fog = null;
    var api = {};

    scene.traverse(function (c) { if (c.isHemisphereLight) c.intensity = 0.62; });

    /* ---------- materials ---------- */
    var navyMat = new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.55, metalness: 0.25 });
    var woodMat = new THREE.MeshStandardMaterial({ color: 0xb98a54, roughness: 0.7 });
    var nodeMat = new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.4, metalness: 0.3 });

    /* bench board */
    var board = new THREE.Mesh(new THREE.BoxGeometry(17, 0.4, 5.2), woodMat);
    board.position.y = -0.2;
    board.receiveShadow = true;
    scene.add(board);

    /* ---------- end posts (rebuilt when L changes) ---------- */
    var posts = new THREE.Group();
    scene.add(posts);

    function buildPosts(halfLen) {
      while (posts.children.length) posts.remove(posts.children[0]);
      [-1, 1].forEach(function (side) {
        var post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.4, 14), navyMat);
        post.position.set(side * halfLen, 2.2, 0);
        post.castShadow = true;
        posts.add(post);
        var foot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.18, 18), navyMat);
        foot.position.set(side * halfLen, 0.09, 0);
        posts.add(foot);
      });
    }

    /* ---------- the string (coral line, updated every frame) ---------- */
    var strGeo = new THREE.BufferGeometry();
    var strPos = new Float32Array((SEG + 1) * 3);
    strGeo.setAttribute('position', new THREE.BufferAttribute(strPos, 3));
    var strLine = new THREE.Line(strGeo, new THREE.LineBasicMaterial({ color: 0xFF6B50 }));
    strLine.frustumCulled = false;
    scene.add(strLine);

    /* ---------- node markers (ink spheres at node x positions) ---------- */
    var nodeGroup = new THREE.Group();
    scene.add(nodeGroup);

    /* ---------- envelope curves ±2A sin(kx), dashed mint ---------- */
    var envMat = function (op) {
      return new THREE.LineDashedMaterial({ color: 0x1E9E7B, dashSize: 0.24, gapSize: 0.16, transparent: true, opacity: op });
    };
    var envTop = new THREE.Line(new THREE.BufferGeometry(), envMat(0.85));
    var envBot = new THREE.Line(new THREE.BufferGeometry(), envMat(0.5));
    envTop.frustumCulled = false;
    envBot.frustumCulled = false;
    scene.add(envTop);
    scene.add(envBot);

    /* ---------- labels ---------- */
    var modeLabel = base.label('mode n = 1', '#172747', 3.4);
    scene.add(modeLabel);
    var nodeLabel = base.label('node', '#172747', 2.0);
    scene.add(nodeLabel);

    /* ---------- state + API ---------- */
    var cur = { n: 1, T: 5, mu: 0.0008, A: 0.01, L: 1, v: 0, h: null, halfLen: UPM / 2 };
    var toggles = { showNodes: true, showEnvelope: true, labels: true };

    function setModeLabel() {
      scene.remove(modeLabel);
      if (modeLabel.material) {
        if (modeLabel.material.map) modeLabel.material.map.dispose();
        modeLabel.material.dispose();
      }
      modeLabel = base.label('mode n = ' + cur.n, '#172747', 3.4);
      scene.add(modeLabel);
    }

    function rebuildStatic() {
      var half = cur.L * UPM / 2;
      var moved = Math.abs(half - cur.halfLen) > 1e-9;
      cur.halfLen = half;
      if (moved || !posts.children.length) buildPosts(half);
      cur.v = P.waveSpeed(cur.T, cur.mu);
      cur.h = P.harmonic(cur.n, cur.L, cur.v);

      // node markers at each node x (metres → scene x)
      while (nodeGroup.children.length) {
        var old = nodeGroup.children[0];
        nodeGroup.remove(old);
        old.geometry.dispose();
      }
      if (cur.h) {
        cur.h.nodes.forEach(function (xm) {
          var s = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), nodeMat);
          s.position.set((xm - cur.L / 2) * UPM, 0, 0);
          nodeGroup.add(s);
        });
      }

      // envelope curves from the physics module's own envelope()
      var pts = [], pts2 = [], i, xm, amp;
      for (i = 0; i <= 80; i++) {
        xm = cur.L * i / 80;
        amp = P.envelope(xm, cur.n, cur.L, cur.A) * UPM * AMP_EXAG;
        pts.push(new THREE.Vector3((xm - cur.L / 2) * UPM, amp, 0));
        pts2.push(new THREE.Vector3((xm - cur.L / 2) * UPM, -amp, 0));
      }
      envTop.geometry.dispose();
      envTop.geometry = new THREE.BufferGeometry().setFromPoints(pts);
      envTop.computeLineDistances();
      envBot.geometry.dispose();
      envBot.geometry = new THREE.BufferGeometry().setFromPoints(pts2);
      envBot.computeLineDistances();

      setModeLabel();
      modeLabel.position.set(0, Math.max(1.6, 2 * cur.A * UPM * AMP_EXAG + 1.1), 0);
      var nodeXm = cur.h && cur.h.nodes.length > 2 ? cur.h.nodes[1] : 0;
      nodeLabel.position.set((nodeXm - cur.L / 2) * UPM, -0.85, 0);
      applyVisibility();
    }

    /* the only per-frame work: string displacement from the physics module */
    function updateString() {
      if (!cur.h) return;
      var half = cur.halfLen, i, xm, X;
      for (i = 0; i <= SEG; i++) {
        X = -half + (2 * half) * i / SEG;           // scene x
        xm = X / UPM + cur.L / 2;                    // string coordinate in [0, L]
        strPos[i * 3] = X;
        strPos[i * 3 + 1] = P.displacement(xm, t, cur.n, cur.L, cur.v, cur.A) * UPM * AMP_EXAG;
        strPos[i * 3 + 2] = 0;
      }
      strGeo.attributes.position.needsUpdate = true;
    }

    function applyVisibility() {
      nodeGroup.visible = toggles.showNodes;
      nodeLabel.visible = toggles.showNodes && toggles.labels;
      envTop.visible = envBot.visible = toggles.showEnvelope;
      modeLabel.visible = toggles.labels;
    }

    /* setParams: { n, T, mu, A (m), L, showNodes, showEnvelope, labels } */
    api.setParams = function (p) {
      if (!p) return;
      if (p.n != null) cur.n = p.n;
      if (p.T != null) cur.T = p.T;
      if (p.mu != null) cur.mu = p.mu;
      if (p.A != null) cur.A = p.A;
      if (p.L != null) cur.L = p.L;
      if (p.showNodes != null) toggles.showNodes = !!p.showNodes;
      if (p.showEnvelope != null) toggles.showEnvelope = !!p.showEnvelope;
      if (p.labels != null) toggles.labels = !!p.labels;
      rebuildStatic();
      updateString();
    };

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(0.001, 0.12, 16, [0, 0, 0]);
      else if (mode === 'side') base.setOrbit(Math.PI / 2, 1.45, 13, [0, 0.4, 0]);
      else base.setOrbit(0.9, 1.2, 15, [0, 0.4, 0]);
    };

    api.scene = scene;
    api.base = base;
    rebuildStatic();
    updateString();
    return api;
  }

  N.labs = N.labs || {};
  N.labs.swaves3dScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
