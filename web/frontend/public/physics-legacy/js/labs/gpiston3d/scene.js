/* Nerdlyy — Gas Piston PV 3D scene: an ideal gas in a glass cylinder under a
   metal piston, with bouncing particles whose speed tracks √T.
   Rendering ONLY — pressure, volume and temperature come from
   N.physics.gasLaws in the app; the scene only maps litres → scene units
   (V 5–50 L → gas height 1.5–6 units) and animates the particle motion. */
(function (N) {
  'use strict';

  var R = 1.5;          // cylinder radius (scene units)
  var TUBE_H = 7.4;     // glass tube height
  var N_PARTICLES = 120;
  var P_R = 0.06;       // particle radius
  var SPEED_K = 0.055;  // particle speed = SPEED_K·√T (scene units/s)
  var RLIM = R - 0.12;  // radial wall limit for particle centres

  /* litres → gas-column height in scene units */
  function heightOf(V) { return 1.5 + (Math.min(50, Math.max(5, V)) - 5) * (4.5 / 45); }

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};

    var base = N.labs.lab3d.create(container, {
      units: 14, ground: false, axes: false,
      onTick: function (dt) {
        stepParticles(dt);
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
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0x9DB4D8, transparent: true, opacity: 0.25, roughness: 0.12,
      metalness: 0, side: THREE.DoubleSide, depthWrite: false
    });
    var coralMat = new THREE.MeshStandardMaterial({ color: 0xFF6B50, roughness: 0.35, metalness: 0.3 });
    var inkMat = new THREE.MeshStandardMaterial({ color: 0x172747, roughness: 0.35, metalness: 0.75 });
    var rodMat = new THREE.MeshStandardMaterial({ color: 0x2A3A5C, roughness: 0.4, metalness: 0.7 });
    var woodMat = new THREE.MeshStandardMaterial({ color: 0xb98a54, roughness: 0.7 });

    /* bench board */
    var board = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), woodMat);
    board.position.y = -0.42;
    board.receiveShadow = true;
    scene.add(board);

    /* ---------- glass cylinder: open tube + coral rims + solid base ---------- */
    var tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, TUBE_H, 40, 1, true), glassMat);
    tube.position.y = TUBE_H / 2;
    scene.add(tube);

    function rim(y) {
      var t = new THREE.Mesh(new THREE.TorusGeometry(R + 0.03, 0.06, 12, 48), coralMat);
      t.rotation.x = Math.PI / 2;
      t.position.y = y;
      scene.add(t);
    }
    rim(0);
    rim(TUBE_H);

    var bottom = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.14, 40), inkMat);
    bottom.position.y = 0.07;
    scene.add(bottom);

    /* ---------- piston: ink metal head + rod (position follows V) ---------- */
    var head = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.03, R - 0.03, 0.35, 40), inkMat);
    head.castShadow = true;
    scene.add(head);
    var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.6, 12), rodMat);
    rod.castShadow = true;
    scene.add(rod);

    /* ---------- gas particles ---------- */
    var pGroup = new THREE.Group();
    scene.add(pGroup);
    var pGeo = new THREE.SphereGeometry(P_R, 10, 8);
    var mats = [
      new THREE.MeshStandardMaterial({ color: 0x1E9E7B, roughness: 0.4 }),
      new THREE.MeshStandardMaterial({ color: 0x5B8DEF, roughness: 0.4 })
    ];
    var parts = [];
    (function buildParticles() {
      for (var i = 0; i < N_PARTICLES; i++) {
        var m = new THREE.Mesh(pGeo, mats[i % 2]);
        var ang = Math.random() * Math.PI * 2;
        var rad = Math.sqrt(Math.random()) * (RLIM - P_R);
        m.position.set(Math.cos(ang) * rad, 0.1 + Math.random() * 4, Math.sin(ang) * rad);
        pGroup.add(m);
        var th = Math.random() * Math.PI * 2;
        var ph = Math.acos(2 * Math.random() - 1);
        var sp = SPEED_K * Math.sqrt(300);
        parts.push({
          mesh: m,
          vx: sp * Math.sin(ph) * Math.cos(th),
          vy: sp * Math.cos(ph),
          vz: sp * Math.sin(ph) * Math.sin(th)
        });
      }
    })();

    /* current ceiling (piston face) — kept in sync by setState */
    var ceil = heightOf(24.6) - P_R - 0.02;

    function stepParticles(dt) {
      var floorY = P_R + 0.02;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i], m = p.mesh;
        m.position.x += p.vx * dt;
        m.position.y += p.vy * dt;
        m.position.z += p.vz * dt;
        /* radial wall bounce (elastic: flips the radial velocity component) */
        var r = Math.sqrt(m.position.x * m.position.x + m.position.z * m.position.z);
        if (r > RLIM) {
          var nx = m.position.x / r, nz = m.position.z / r;
          var vr = p.vx * nx + p.vz * nz;
          if (vr > 0) { p.vx -= 2 * vr * nx; p.vz -= 2 * vr * nz; }
          m.position.x = nx * RLIM;
          m.position.z = nz * RLIM;
        }
        /* floor + piston-face bounces */
        if (m.position.y < floorY) { m.position.y = floorY; p.vy = Math.abs(p.vy); }
        else if (m.position.y > ceil) { m.position.y = ceil; p.vy = -Math.abs(p.vy); }
      }
    }

    /* ---------- labels ---------- */
    var pistonLabel = base.label('piston', '#172747', 2.4);
    pistonLabel.position.set(0, TUBE_H + 1.0, 0);
    scene.add(pistonLabel);
    var gasLabel = base.label('gas', '#1E9E7B', 2.0);
    gasLabel.position.set(0, 0.55, R + 0.7);
    scene.add(gasLabel);

    /* ---------- state + API ---------- */
    var cur = { V: 24.6, T: 300 };
    var toggles = { showParticles: true, labels: true };

    function applyPiston() {
      var h = heightOf(cur.V);
      head.position.y = h + 0.175;
      rod.position.y = h + 0.35 + 1.3;
      ceil = h - P_R - 0.02;
    }

    api.setState = function (s) {
      if (!s) return;
      var Told = cur.T;
      if (s.V != null) { cur.V = s.V; applyPiston(); }
      if (s.T != null) {
        cur.T = s.T;
        /* speed ∝ √T — rescale every particle's velocity magnitude */
        var f = Math.sqrt(Math.max(1, cur.T) / Math.max(1, Told));
        parts.forEach(function (p) { p.vx *= f; p.vy *= f; p.vz *= f; });
      }
      if (s.showParticles != null) toggles.showParticles = !!s.showParticles;
      if (s.labels != null) toggles.labels = !!s.labels;
      applyVisibility();
    };

    api.setParticles = function (visible) {
      toggles.showParticles = !!visible;
      applyVisibility();
    };

    function applyVisibility() {
      pGroup.visible = toggles.showParticles;
      pistonLabel.visible = gasLabel.visible = toggles.labels;
    }

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(0.001, 0.15, 14, [0, 1.6, 0]);
      else if (mode === 'front') base.setOrbit(Math.PI / 2, 1.3, 13.5, [0, 2.2, 0]);
      else base.setOrbit(0.85, 1.15, 14.5, [0, 2.2, 0]);
    };

    api.scene = scene;
    api.base = base;
    applyPiston();
    return api;
  }

  N.labs = N.labs || {};
  N.labs.gpiston3dScene = { create: create, heightOf: heightOf };
})(window.NERDLYY = window.NERDLYY || {});
