/* Nerdlyy — Flagship lab: Three.js 3D scene + custom orbit camera.
   Rendering ONLY — every position comes from the physics module.
   Includes: ground grid, labelled axes, range rings, cannon, projectile,
   dashed predicted trajectory, solid flight trail, landing ring, apex marker,
   velocity vectors, shadows, fog, and a dependency-free orbit control
   (rotate / zoom / pinch / pan) with camera presets. */
(function (N) {
  'use strict';

  function create(container, opts) {
    opts = opts || {};
    var THREE = window.THREE;
    if (!THREE) return null;

    var api = {};
    var renderer, scene, camera, hemi, sun;
    var cannon, barrelPivot, turret;
    var projectile, trailLine, trajLine, landRing, landDot, apexBall, apexLine;
    var velArrow, compArrows = [];
    var rings = [], axisLabels = [];
    var disposed = false;
    var onTick = opts.onTick || function () {};

    /* ---------------- renderer / scene ---------------- */
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (e) {
      container.innerHTML = '<div style="padding:30px;color:#172747;font-family:sans-serif">' +
        'WebGL is not available in this browser, so the 3D view cannot start. ' +
        'The measurements, graph and guided experiment below still work.</div>';
      return null;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0xE2EAF5);
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.setAttribute('aria-label', '3D projectile motion scene. Drag to rotate, scroll to zoom.');
    container.appendChild(renderer.domElement);
    var loading = container.querySelector('.sim-loading');
    if (loading) loading.parentNode.removeChild(loading);

    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xE2EAF5, 0.0021);
    camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 2000);

    hemi = new THREE.HemisphereLight(0xEAF2FE, 0xD8D2C7, 0.70);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xFFF8EC, 0.82);
    sun.position.set(60, 100, 35);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -140; sun.shadow.camera.right = 140;
    sun.shadow.camera.top = 140; sun.shadow.camera.bottom = -140;
    sun.shadow.camera.far = 400;
    scene.add(sun);

    /* ---------------- ground ---------------- */
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.ShadowMaterial({ opacity: 0.24 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    var grid = new THREE.GridHelper(400, 80, 0x7894BD, 0xB1C3DD);
    grid.material.transparent = true;
    grid.material.opacity = 0.9;
    scene.add(grid);

    /* ---------------- axes with labels ---------------- */
    function axis(dir, color) {
      var geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.03, 0),
        dir.clone().multiplyScalar(115)
      ]);
      var line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color }));
      scene.add(line);
      var cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.9, 3, 10),
        new THREE.MeshBasicMaterial({ color: color })
      );
      cone.position.copy(dir.clone().multiplyScalar(115));
      if (dir.y > 0) { /* y-axis cone points up by default */ }
      else cone.rotation.z = dir.x > 0 ? -Math.PI / 2 : Math.PI; // x-axis
      if (dir.z !== 0) cone.rotation.x = dir.z > 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(cone);
      return line;
    }
    axis(new THREE.Vector3(1, 0, 0), 0xFF6B50);
    axis(new THREE.Vector3(0, 1, 0), 0x2FA98C);
    axis(new THREE.Vector3(0, 0, 1), 0x5B8DEF);

    function labelSprite(text, color) {
      var cnv = document.createElement('canvas');
      cnv.width = 128; cnv.height = 64;
      var c = cnv.getContext('2d');
      c.font = '600 30px ui-monospace, Consolas, monospace';
      c.fillStyle = color;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(text, 64, 34);
      var tex = new THREE.CanvasTexture(cnv);
      tex.minFilter = THREE.LinearFilter;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.scale.set(7, 3.5, 1);
      return sp;
    }
    var lx = labelSprite('x (m)', '#E14E36'); lx.position.set(122, 1.5, 0); scene.add(lx); axisLabels.push(lx);
    var ly = labelSprite('y (m)', '#1E9E7B'); ly.position.set(0, 122, 0); scene.add(ly); axisLabels.push(ly);
    var lz = labelSprite('z (m)', '#4A7DE0'); lz.position.set(0, 1.5, 122); scene.add(lz); axisLabels.push(lz);
    [25, 50, 75, 100].forEach(function (d) {
      var t = labelSprite(String(d), '#3E4F6D'); t.scale.set(5.5, 2.75, 1);
      t.position.set(d, 0.6, 3.5); scene.add(t); axisLabels.push(t);
      var t2 = labelSprite(String(d), '#3E4F6D'); t2.scale.set(5.5, 2.75, 1);
      t2.position.set(3.5, 0.6, d); scene.add(t2); axisLabels.push(t2);
    });

    /* ---------------- measurement rings ---------------- */
    [25, 50, 75, 100].forEach(function (r) {
      var pts = [];
      for (var i = 0; i <= 72; i++) {
        var a = i / 72 * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, 0.05, Math.sin(a) * r));
      }
      var ring = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.22 })
      );
      rings.push(ring); scene.add(ring);
    });

    /* ---------------- cannon ---------------- */
    cannon = new THREE.Group();
    var base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.8, 0.55, 20),
      new THREE.MeshStandardMaterial({ color: 0x2B3B5C, roughness: 0.6, metalness: 0.35 })
    );
    base.position.y = -0.32; base.castShadow = true;
    cannon.add(base);
    turret = new THREE.Group(); // rotates by heading (phi)
    cannon.add(turret);
    barrelPivot = new THREE.Group(); // rotates by elevation (theta)
    turret.add(barrelPivot);
    var barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.22, 2.5, 16),
      new THREE.MeshStandardMaterial({ color: 0x41527A, roughness: 0.45, metalness: 0.55 })
    );
    barrel.rotation.z = Math.PI / 2;          // cylinder axis -> +x
    barrel.position.x = -1.25;                // muzzle (origin) to back
    barrel.castShadow = true;
    barrelPivot.add(barrel);
    var muzzle = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.05, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0xFF6B50, roughness: 0.3, metalness: 0.6 })
    );
    muzzle.rotation.y = Math.PI / 2;
    muzzle.position.x = 0.02;
    barrelPivot.add(muzzle);
    scene.add(cannon);

    /* ---------------- projectile & path ---------------- */
    projectile = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 22, 16),
      new THREE.MeshStandardMaterial({ color: 0xFF6B50, emissive: 0x7E2A16, roughness: 0.25, metalness: 0.1 })
    );
    projectile.castShadow = true;
    scene.add(projectile);

    trajLine = new THREE.Line(
      new THREE.BufferGeometry(),
      new THREE.LineDashedMaterial({ color: 0x43537A, dashSize: 1.6, gapSize: 1.1, transparent: true, opacity: 0.55 })
    );
    scene.add(trajLine);

    var MAX_TRAIL = 4000;
    var trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_TRAIL * 3), 3));
    trailGeo.setDrawRange(0, 0);
    trailLine = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xFF6B50 }));
    scene.add(trailLine);

    landRing = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 2.0, 40),
      new THREE.MeshBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    landRing.rotation.x = -Math.PI / 2;
    scene.add(landRing);
    landDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 20),
      new THREE.MeshBasicMaterial({ color: 0xFF6B50, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    landDot.rotation.x = -Math.PI / 2;
    scene.add(landDot);

    apexBall = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xEFA13F, transparent: true, opacity: 0.95 })
    );
    scene.add(apexBall);
    apexLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
      new THREE.LineDashedMaterial({ color: 0xEFA13F, dashSize: 1, gapSize: 0.8, transparent: true, opacity: 0.65 })
    );
    scene.add(apexLine);

    velArrow = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, 0x172747, 1.4, 0.8);
    scene.add(velArrow);
    [[0xE14E36, 'x'], [0x1E9E7B, 'y'], [0x4A7DE0, 'z']].forEach(function (c) {
      var a = new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(), 1, c[0], 1.1, 0.65);
      compArrows.push(a); scene.add(a);
    });

    /* ---------------- orbit camera (custom) ---------------- */
    var orbit = {
      target: new THREE.Vector3(20, 8, 0),
      az: 0.7, pol: 1.12, dist: 80,           // goals (smoothed)
      azC: 0.7, polC: 1.12, distC: 80,        // current
      targetC: new THREE.Vector3(20, 8, 0),
      mode: 'free'
    };
    var pointers = new Map();
    var pinchDist = 0;
    var dom = renderer.domElement;

    dom.addEventListener('pointerdown', function (e) {
      dom.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: e.button, shift: e.shiftKey });
      if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        pinchDist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      }
      if (orbit.mode !== 'follow') orbit.mode = 'free';
      api.onCamMode && api.onCamMode(orbit.mode);
    });
    dom.addEventListener('pointermove', function (e) {
      if (!pointers.has(e.pointerId)) return;
      var prev = pointers.get(e.pointerId);
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, button: prev.button, shift: e.shiftKey });
      if (pointers.size === 1) {
        if (prev.button === 2 || prev.shift) pan(dx, dy);
        else {
          orbit.az -= dx * 0.0055;
          orbit.pol = clamp(orbit.pol - dy * 0.0045, 0.08, 1.53);
        }
      } else if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinchDist > 0) orbit.dist = clamp(orbit.dist * pinchDist / d, 6, 420);
        pinchDist = d;
      }
    });
    function endPointer(e) { pointers.delete(e.pointerId); pinchDist = 0; }
    dom.addEventListener('pointerup', endPointer);
    dom.addEventListener('pointercancel', endPointer);
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.addEventListener('wheel', function (e) {
      e.preventDefault();
      orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY * 0.0012), 6, 420);
    }, { passive: false });

    function pan(dx, dy) {
      var scale = orbit.dist * 0.0016;
      var right = new THREE.Vector3().subVectors(camera.position, orbit.target)
        .cross(camera.up).normalize().multiplyScalar(-dx * scale);
      var up = new THREE.Vector3().subVectors(camera.position, orbit.target)
        .normalize().multiplyScalar(dy * scale);
      orbit.target.add(right).add(up);
      orbit.target.y = clamp(orbit.target.y, 0, 160);
    }

    /* ---------------- animation loop ---------------- */
    var lastT = performance.now();
    var clockMs = 0;
    function frame(now) {
      if (disposed) return;
      var dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now; clockMs = now;
      onTick(dt);

      // smoothing
      var k = 0.16;
      orbit.azC += (orbit.az - orbit.azC) * k;
      orbit.polC += (orbit.pol - orbit.polC) * k;
      orbit.distC += (orbit.dist - orbit.distC) * k;
      orbit.targetC.lerp(orbit.target, 0.2);

      if (orbit.mode === 'follow' && api._followPos) orbit.target.copy(api._followPos);

      camera.position.set(
        orbit.targetC.x + orbit.distC * Math.sin(orbit.polC) * Math.cos(orbit.azC),
        Math.max(0.5, orbit.targetC.y + orbit.distC * Math.cos(orbit.polC)),
        orbit.targetC.z + orbit.distC * Math.sin(orbit.polC) * Math.sin(orbit.azC)
      );
      camera.lookAt(orbit.targetC);

      if (landRing.visible) {
        var pulse = 0.65 + 0.35 * Math.sin(now * 0.004);
        landRing.material.opacity = pulse;
        landDot.material.opacity = pulse;
      }
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    /* ---------------- resize ---------------- */
    function resize() {
      var w = container.clientWidth, h = container.clientHeight;
      if (w < 10 || h < 10) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    var ro = ('ResizeObserver' in window) ? new ResizeObserver(resize) : null;
    if (ro) ro.observe(container); else window.addEventListener('resize', resize);
    resize();

    /* ---------------- public API ---------------- */
    var V = function (x, y, z) { return new THREE.Vector3(x, y, z); };

    api.setCannon = function (p) {
      cannon.position.set(0, p.y0, 0);
      turret.rotation.y = -p.phi * Math.PI / 180;   // heading around vertical
      barrelPivot.rotation.z = p.theta * Math.PI / 180; // elevation
    };

    api.setTrajectory = function (pts) {
      var v = pts.map(function (q) { return V(q.x, q.y, q.z); });
      trajLine.geometry.dispose();
      trajLine.geometry = new THREE.BufferGeometry().setFromPoints(v);
      trajLine.computeLineDistances();
      trajLine.visible = api.showTrajectory !== false;
    };

    api.setLanding = function (x, z, show) {
      landRing.visible = landDot.visible = !!show;
      if (show) { landRing.position.set(x, 0.06, z); landDot.position.set(x, 0.07, z); }
    };

    api.setApex = function (x, y, z, show) {
      apexBall.visible = apexLine.visible = !!show && api.showGuides !== false;
      if (!show) return;
      apexBall.position.set(x, y, z);
      apexLine.geometry.dispose();
      apexLine.geometry = new THREE.BufferGeometry().setFromPoints([V(x, 0, z), V(x, y, z)]);
      apexLine.computeLineDistances();
    };

    api.setProjectile = function (pos, vel, opts2) {
      opts2 = opts2 || {};
      projectile.position.set(pos.x, pos.y, pos.z);
      projectile.visible = true;

      var showV = api.showVelocity !== false && vel && opts2.showVectors !== false;
      velArrow.visible = showV && opts2.flying !== false;
      if (showV && vel) {
        var s = 0.45;
        var dir = V(vel.vx, vel.vy, vel.vz);
        var len = Math.max(2, dir.length() * s);
        if (dir.lengthSq() > 1e-8) {
          velArrow.position.copy(projectile.position);
          velArrow.setDirection(dir.normalize());
          velArrow.setLength(len, Math.min(1.6, len * 0.28), Math.min(0.9, len * 0.16));
        } else velArrow.visible = false;
      }
      var showC = api.showComponents !== false && vel && opts2.flying !== false;
      compArrows.forEach(function (a) { a.visible = false; });
      if (showC && vel) {
        var comps = [[vel.vx, 0xE14E36, 0], [vel.vy, 0x1E9E7B, 1], [vel.vz, 0x4A7DE0, 2]];
        comps.forEach(function (cp) {
          var a = compArrows[cp[2]];
          var mag = Math.abs(cp[0]);
          if (mag * 0.45 < 1.2) return;
          a.visible = true;
          var d = V(cp[2] === 0 ? Math.sign(cp[0]) : 0, cp[2] === 1 ? Math.sign(cp[0]) : 0, cp[2] === 2 ? Math.sign(cp[0]) : 0);
          a.position.copy(projectile.position);
          a.setDirection(d);
          a.setLength(mag * 0.45, 1.0, 0.55);
        });
      }
    };

    api.pushTrail = function (pos) {
      var attr = trailLine.geometry.getAttribute('position');
      var n = trailLine.geometry.drawRange.count;
      if (n >= MAX_TRAIL) return;
      attr.setXYZ(n, pos.x, pos.y, pos.z);
      trailLine.geometry.setDrawRange(0, n + 1);
      attr.needsUpdate = true;
    };
    api.clearTrail = function () {
      trailLine.geometry.setDrawRange(0, 0);
    };

    api.setToggles = function (t) {
      api.showTrajectory = t.trajectory; api.showVelocity = t.velocity;
      api.showComponents = t.components; api.showGuides = t.guides;
      trajLine.visible = !!t.trajectory;
      rings.forEach(function (r) { r.visible = !!t.guides; });
      apexBall.visible = apexLine.visible = !!t.guides && apexBall.userData.on !== false;
      velArrow.visible = !!t.velocity && velArrow.userData.on !== false;
      if (!t.components) compArrows.forEach(function (a) { a.visible = false; });
    };
    apexBall.userData.on = true;

    api.cameraPreset = function (mode, ctx) {
      orbit.mode = mode;
      var heading = (ctx && ctx.headingRad) || 0;
      var range = (ctx && ctx.range) || 60;
      var maxH = (ctx && ctx.maxHeight) || 12;
      var mid = V(Math.cos(heading) * range * 0.5, Math.max(6, maxH * 0.45), Math.sin(heading) * range * 0.5);
      if (mode === 'side') {
        orbit.target.copy(mid);
        orbit.az = heading + Math.PI / 2; orbit.pol = 1.32;
        orbit.dist = range * 1.15 + 22;
      } else if (mode === 'top') {
        orbit.target.set(mid.x, 0, mid.z);
        orbit.az = heading - Math.PI / 2; orbit.pol = 0.14;
        orbit.dist = range * 1.25 + 30;
      } else if (mode === 'follow') {
        orbit.target.copy(api._followPos || mid);
        orbit.az = heading + Math.PI / 2; orbit.pol = 1.15; orbit.dist = 26;
      } else { // free / reset
        orbit.mode = 'free';
        orbit.target.copy(mid);
        orbit.az = heading + 0.85; orbit.pol = 1.05;
        orbit.dist = range * 1.35 + 30;
      }
      api.onCamMode && api.onCamMode(orbit.mode);
    };
    api.setFollowPos = function (p) { api._followPos = p ? V(p.x, p.y, p.z) : null; };
    api.getCameraMode = function () { return orbit.mode; };

    api.dispose = function () {
      disposed = true;
      if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
      scene.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); });
          else o.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    };

    function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
    return api;
  }

  N.labs = N.labs || {};
  N.labs.projectileScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
