/* Nerdlyy — Electric Field Lines 3D scene: point charges, field lines integrated
   through real 3D space, translucent potential slices and a droppable test charge.
   Rendering-side field sampling — the 3D Coulomb sums below are DISPLAY helpers
   (unit = 1 metre, q in µC → C); the pure 2D physics lives in N.physics.efield
   and N.physics.epot and is used by the app for graphs and measurements.

   Geometry convention:
   - Charges sit in the y = 0 plane; 1 scene unit = 1 metre.
   - Field lines: 16 fibonacci-sphere start directions per charge, integrated
     with RK2 (step 0.12 units, max 220 steps); stop 0.25 units from any charge
     or when leaving radius 16. Coral = seeded from positive, blue = negative.
   - Test charge: yellow sphere drifting along the local field with damping —
     a direction visualiser, not a Newtonian qE/m trajectory (see assumptions). */
(function (N) {
  'use strict';

  var K = 8.99e9;              // N m^2 / C^2
  var UQ = 1e-6;               // micro -> coulomb
  var CHARGE_R = 0.4;          // sphere radius (display only)
  var GUARD_LINE = 0.25;       // lines stop this close to a charge centre
  var GUARD_TEST = 0.45;       // test charge freezes this close
  var STEP = 0.12;             // integration step (units = m)
  var MAX_STEPS = 220;
  var BOUND = 16;              // integration boundary radius
  var LINES_PER_CHARGE = 16;
  var LINES_TOTAL_CAP = 128;
  var TRAIL_MAX = 240;
  var SLICES = [-1.7, 0, 1.7]; // heights of the potential sampling planes
  var SLICE_SIZE = 22, SLICE_RES = 24;

  var COL = {
    coral: 0xE14E36,
    blue: 0x4A7DE0,
    ink: 0x172747,
    gold: 0xD9A62E,
    neutral: 0x8D99AD,
    green: [0.184, 0.663, 0.549],   // #2FA98C
    yellow: [0.910, 0.765, 0.290],  // #E8C34A
    red: [0.882, 0.306, 0.212]      // #E14E36
  };

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};
    var onTestMove = opts.onTestMove || function () {};
    var base = N.labs.lab3d.create(container, { units: 14, ground: false, axes: false, onTick: function (dt) { tick(dt); userTick(dt); } });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    base.renderer.setClearColor(0xE2EAF5);
    scene.fog = null;
    scene.traverse(function (c) { if (c.isHemisphereLight) c.intensity = 0.62; });
    var api = {};

    /* ---------- state ---------- */
    var charges = [];            // [{x,y,z,qC}] q in coulombs
    var preset = 'single';
    var params = { q1: 3, q2: 3, showLines: true, showSlices: true, labels: true };
    var test = null;             // {pos:THREE.Vector3, vel:THREE.Vector3, frozen:bool}
    var moveClock = 0;
    api.lineCount = 0;

    /* ---------- display-layer Coulomb sampling (1 unit = 1 m) ---------- */
    function fieldAt3(x, y, z) {
      var ex = 0, ey = 0, ez = 0;
      for (var i = 0; i < charges.length; i++) {
        var c = charges[i];
        var dx = x - c.x, dy = y - c.y, dz = z - c.z;
        var r2 = dx * dx + dy * dy + dz * dz;
        if (r2 < GUARD_LINE * GUARD_LINE) continue;   // guard radius
        var r = Math.sqrt(r2);
        var e = K * c.qC / (r2 * r);                  // magnitude * unit vector
        ex += e * dx; ey += e * dy; ez += e * dz;
      }
      var mag = Math.sqrt(ex * ex + ey * ey + ez * ez);
      return { x: ex, y: ey, z: ez, mag: mag };
    }
    api.fieldAt = fieldAt3;   // public: {x,y,z,mag} summed Coulomb field

    function potentialAt3(x, y, z) {
      var v = 0;
      for (var i = 0; i < charges.length; i++) {
        var c = charges[i];
        var r = Math.sqrt((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) + (z - c.z) * (z - c.z));
        if (r < 0.35) r = 0.35;                        // display guard
        v += K * c.qC / r;
      }
      return v;
    }

    function nearAnyCharge(x, y, z, rad) {
      for (var i = 0; i < charges.length; i++) {
        var c = charges[i];
        var d2 = (x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) + (z - c.z) * (z - c.z);
        if (d2 < rad * rad) return true;
      }
      return false;
    }

    /* ---------- geometry helpers ---------- */
    function disposeDeep(o) {
      o.traverse(function (n) {
        if (n.geometry) n.geometry.dispose();
        if (n.material) {
          if (Array.isArray(n.material)) n.material.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
          else { if (n.material.map) n.material.map.dispose(); n.material.dispose(); }
        }
      });
    }
    function clearGroup(g) {
      for (var i = g.children.length - 1; i >= 0; i--) {
        var c = g.children[i];
        g.remove(c);
        disposeDeep(c);
      }
    }

    /* 16 evenly spread directions on a sphere (fibonacci lattice) */
    function fibonacciDirections(n) {
      var out = [], ga = Math.PI * (3 - Math.sqrt(5));
      for (var i = 0; i < n; i++) {
        var yy = 1 - 2 * (i + 0.5) / n;
        var rad = Math.sqrt(Math.max(0, 1 - yy * yy));
        var th = ga * i;
        out.push([Math.cos(th) * rad, yy, Math.sin(th) * rad]);
      }
      return out;
    }

    /* ---------- scene groups ---------- */
    var linesGroup = new THREE.Group();
    var slicesGroup = new THREE.Group();
    var chargeGroup = new THREE.Group();
    scene.add(linesGroup); scene.add(slicesGroup); scene.add(chargeGroup);

    /* ---------- field lines ---------- */
    function buildLines() {
      clearGroup(linesGroup);
      var total = 0;
      for (var i = 0; i < charges.length && total < LINES_TOTAL_CAP; i++) {
        var c = charges[i];
        if (Math.abs(c.qC) < 1e-15) continue;
        var sign = c.qC > 0 ? 1 : -1;
        var dirs = fibonacciDirections(LINES_PER_CHARGE);
        for (var d = 0; d < dirs.length && total < LINES_TOTAL_CAP; d++) {
          var pts = integrate(c, dirs[d], sign);
          if (pts.length < 2) continue;
          total++;
          var arr = new Float32Array(pts.length * 3);
          for (var p = 0; p < pts.length; p++) { arr[p * 3] = pts[p][0]; arr[p * 3 + 1] = pts[p][1]; arr[p * 3 + 2] = pts[p][2]; }
          var geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
          var mat = new THREE.LineBasicMaterial({
            color: sign > 0 ? COL.coral : COL.blue, transparent: true, opacity: 0.85
          });
          linesGroup.add(new THREE.Line(geo, mat));
        }
      }
      linesGroup.visible = params.showLines;
      api.lineCount = total;
    }

    /* RK2 integration of the unit field through 3D space */
    function integrate(seed, dir, sign) {
      var pts = [];
      var x = seed.x + dir[0] * 0.45, y = seed.y + dir[1] * 0.45, z = seed.z + dir[2] * 0.45;
      pts.push([x, y, z]);
      for (var s = 0; s < MAX_STEPS; s++) {
        var e1 = fieldAt3(x, y, z);
        if (e1.mag < 1e-9) break;
        var k1x = sign * e1.x / e1.mag, k1y = sign * e1.y / e1.mag, k1z = sign * e1.z / e1.mag;
        var mx = x + k1x * STEP / 2, my = y + k1y * STEP / 2, mz = z + k1z * STEP / 2;
        var e2 = fieldAt3(mx, my, mz);
        if (e2.mag < 1e-9) break;
        x += sign * e2.x / e2.mag * STEP;
        y += sign * e2.y / e2.mag * STEP;
        z += sign * e2.z / e2.mag * STEP;
        pts.push([x, y, z]);
        if (nearAnyCharge(x, y, z, GUARD_LINE)) break;
        if (x * x + y * y + z * z > BOUND * BOUND) break;
      }
      return pts;
    }

    /* ---------- potential slices (24x24 vertex-coloured grids) ---------- */
    function buildSlices() {
      clearGroup(slicesGroup);
      var VMAX = 1e-9, planes = [];
      // pass 1: sample potentials, find the normalisation maximum
      for (var si = 0; si < SLICES.length; si++) {
        var geo = new THREE.PlaneGeometry(SLICE_SIZE, SLICE_SIZE, SLICE_RES, SLICE_RES);
        geo.rotateX(-Math.PI / 2);
        var pos = geo.attributes.position;
        var vals = new Float32Array(pos.count);
        for (var v = 0; v < pos.count; v++) {
          vals[v] = potentialAt3(pos.getX(v), SLICES[si], pos.getZ(v));
          var a = Math.abs(vals[v]);
          if (a > VMAX) VMAX = a;
        }
        planes.push({ geo: geo, vals: vals });
      }
      // pass 2: colour green -> yellow -> red by |V| / VMAX
      for (si = 0; si < planes.length; si++) {
        var pl = planes[si];
        var colors = new Float32Array(pl.vals.length * 3);
        for (var v2 = 0; v2 < pl.vals.length; v2++) {
          var t = Math.min(1, Math.abs(pl.vals[v2]) / VMAX);
          var rgb = t < 0.5 ? lerp3(COL.green, COL.yellow, t * 2) : lerp3(COL.yellow, COL.red, (t - 0.5) * 2);
          colors[v2 * 3] = rgb[0]; colors[v2 * 3 + 1] = rgb[1]; colors[v2 * 3 + 2] = rgb[2];
        }
        pl.geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        var mesh = new THREE.Mesh(pl.geo, new THREE.MeshBasicMaterial({
          vertexColors: true, transparent: true, opacity: 0.3,
          side: THREE.DoubleSide, depthWrite: false
        }));
        mesh.position.y = SLICES[si];
        slicesGroup.add(mesh);
      }
      slicesGroup.visible = params.showSlices;
    }
    function lerp3(a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }

    /* ---------- charges (spheres + ink ring bases + labels) ---------- */
    function buildCharges() {
      clearGroup(chargeGroup);
      for (var i = 0; i < charges.length; i++) {
        var c = charges[i];
        var color = Math.abs(c.qC) < 1e-15 ? COL.neutral : (c.qC > 0 ? COL.coral : COL.blue);
        var sph = new THREE.Mesh(
          new THREE.SphereGeometry(CHARGE_R, 24, 18),
          new THREE.MeshStandardMaterial({ color: color, roughness: 0.35, metalness: 0.05 })
        );
        sph.position.set(c.x, c.y, c.z);
        sph.castShadow = true;
        chargeGroup.add(sph);
        var ring = new THREE.Mesh(
          new THREE.RingGeometry(CHARGE_R + 0.1, CHARGE_R + 0.24, 32),
          new THREE.MeshBasicMaterial({ color: COL.ink, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(c.x, 0.012, c.z);
        chargeGroup.add(ring);
        if (params.labels) {
          var lbl = base.label(c.name, c.qC > 0 ? '#E14E36' : '#4A7DE0', 2.0);
          lbl.position.set(c.x, c.y + CHARGE_R + 0.55, c.z);
          chargeGroup.add(lbl);
        }
      }
    }

    /* ---------- test charge + trail ---------- */
    var testGroup = new THREE.Group();
    scene.add(testGroup);
    var testSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 14),
      new THREE.MeshStandardMaterial({ color: COL.gold, roughness: 0.35, emissive: 0x553F0A })
    );
    testGroup.add(testSphere);
    var trailArr = new Float32Array(TRAIL_MAX * 3);
    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailArr, 3));
    trailGeo.setDrawRange(0, 0);
    var trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: COL.gold, transparent: true, opacity: 0.8 }));
    trailLine.frustumCulled = false;
    testGroup.add(trailLine);
    var testLabel = base.label('q = +1 µC', '#A87B00', 2.2);
    testGroup.add(testLabel);
    testGroup.visible = false;

    function resetTrail() {
      trailGeo.setDrawRange(0, 0);
      trailGeo.attributes.position.needsUpdate = true;
    }

    api.dropTestCharge = function (pos) {
      var p;
      if (pos && isFinite(pos.x) && isFinite(pos.y) && isFinite(pos.z)) {
        p = { x: pos.x, y: pos.y, z: pos.z };
      } else {
        // random offset near the first source charge, nudged off the y=0 plane
        var c0 = charges[0] || { x: 0, y: 0, z: 0 };
        var ang = Math.random() * Math.PI * 2;
        var r = 1.6 + Math.random() * 0.8;
        p = { x: c0.x + Math.cos(ang) * r, y: 0.3 + Math.random() * 0.9, z: c0.z + Math.sin(ang) * r };
      }
      test = { pos: new THREE.Vector3(p.x, p.y, p.z), vel: new THREE.Vector3(), frozen: false };
      testGroup.visible = params.showTest !== false;
      resetTrail();
      pushTrail(true);
      onTestMove();
    };

    api.clearTrails = function () { resetTrail(); };

    function pushTrail(force) {
      var n = trailGeo.drawRange.count;
      if (!force && n > 0) {
        var lx = trailArr[(n - 1) * 3], ly = trailArr[(n - 1) * 3 + 1], lz = trailArr[(n - 1) * 3 + 2];
        if (Math.abs(lx - test.pos.x) + Math.abs(ly - test.pos.y) + Math.abs(lz - test.pos.z) < 0.015) return;
      }
      if (n >= TRAIL_MAX) {
        trailArr.copyWithin(0, 3);           // drop the oldest point
        n = TRAIL_MAX - 1;
      }
      trailArr[n * 3] = test.pos.x; trailArr[n * 3 + 1] = test.pos.y; trailArr[n * 3 + 2] = test.pos.z;
      trailGeo.setDrawRange(0, n + 1);
      trailGeo.attributes.position.needsUpdate = true;
    }

    /* drift along the local field with damping (visualiser, not qE/m) */
    function tick(dt) {
      if (test && !test.frozen) {
        var e = fieldAt3(test.pos.x, test.pos.y, test.pos.z);
        if (e.mag < 1e-9 || nearAnyCharge(test.pos.x, test.pos.y, test.pos.z, GUARD_TEST)) {
          test.frozen = true;
        } else {
          var vx = test.vel.x + e.x / e.mag * 2.4 * dt;
          var vy = test.vel.y + e.y / e.mag * 2.4 * dt;
          var vz = test.vel.z + e.z / e.mag * 2.4 * dt;
          var damp = 0.985;
          test.vel.set(vx * damp, vy * damp, vz * damp);
          if (test.vel.length() > 3.5) test.vel.setLength(3.5);
          test.pos.addScaledVector(test.vel, dt);
          if (test.pos.length() > BOUND) { test.pos.setLength(BOUND); test.frozen = true; }
          pushTrail(false);
        }
        testSphere.position.copy(test.pos);
        testLabel.position.set(0, 0.55, 0).add(test.pos);
        moveClock += dt;
        if (moveClock > 0.12) { moveClock = 0; onTestMove(); }
      }
    }

    /* ---------- public API ---------- */
    function chargeList() {
      var q1 = params.q1 * UQ, q2 = params.q2 * UQ, a = Math.abs(params.q1) * UQ;
      if (preset === 'dipole') {
        return [
          { x: -2, y: 0, z: 0, qC: a, name: '+q' },
          { x: 2, y: 0, z: 0, qC: -a, name: '\u2212q' }
        ];
      }
      if (preset === 'like') {
        return [
          { x: -2, y: 0, z: 0, qC: q1, name: 'q\u2081' },
          { x: 2, y: 0, z: 0, qC: q2, name: 'q\u2082' }
        ];
      }
      if (preset === 'quad') {
        return [
          { x: -1.6, y: 0, z: -1.6, qC: a, name: '+q' },
          { x: 1.6, y: 0, z: -1.6, qC: -a, name: '\u2212q' },
          { x: 1.6, y: 0, z: 1.6, qC: a, name: '+q' },
          { x: -1.6, y: 0, z: 1.6, qC: -a, name: '\u2212q' }
        ];
      }
      return [{ x: 0, y: 0, z: 0, qC: q1, name: 'q' }];
    }

    /* setScene(preset, {q1,q2,showLines,showSlices,labels}) — rebuilds everything */
    api.setScene = function (p, s) {
      preset = p || preset;
      if (s) {
        if (s.q1 != null) params.q1 = s.q1;
        if (s.q2 != null) params.q2 = s.q2;
        if (s.showLines != null) params.showLines = !!s.showLines;
        if (s.showSlices != null) params.showSlices = !!s.showSlices;
        if (s.labels != null) params.labels = !!s.labels;
        if (s.showTest != null) params.showTest = !!s.showTest;
      }
      charges = chargeList();
      buildCharges();
      buildLines();
      buildSlices();
      if (test) {
        test.frozen = false;
        testSphere.position.copy(test.pos);
        testLabel.position.set(0, 0.55, 0).add(test.pos);
      }
      testGroup.visible = !!test && params.showTest !== false;
    };

    api.getState = function () {
      if (!test) return { test: null, e: null, fMag: null, potential: null, lines: api.lineCount || 0 };
      var e = fieldAt3(test.pos.x, test.pos.y, test.pos.z);
      return {
        test: { x: test.pos.x, y: test.pos.y, z: test.pos.z, frozen: test.frozen },
        e: e,
        fMag: 1 * UQ * e.mag,               // force on q = 1 µC (N)
        potential: potentialAt3(test.pos.x, test.pos.y, test.pos.z),
        lines: api.lineCount || 0
      };
    };

    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(0.55, 0.1, 16.5, [0, 0, 0]);
      else if (mode === 'front') base.setOrbit(Math.PI / 2, Math.PI / 2, 13.5, [0, 0, 0]);
      else base.setOrbit(0.9, 1.12, 15.5, [0, 0, 0]);       // free / reset
    };

    api.scene = scene;
    api.base = base;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.efield3dScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
