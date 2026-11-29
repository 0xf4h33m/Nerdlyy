/* Nerdlyy — shared base for the 3D laboratories (lorentz-3d, orbit-3d, gyro-3d).
   Provides the renderer, brand-styled lighting, ground, a dependency-free
   orbit camera (drag / pinch / wheel / pan, camera presets) and small scene
   helpers. Rendering ONLY — every position comes from the physics modules. */
(function (N) {
  'use strict';

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function labelSprite(text, color, wUnits) {
    var THREE = window.THREE;
    var cnv = document.createElement('canvas');
    cnv.width = 256; cnv.height = 96;
    var c = cnv.getContext('2d');
    c.font = '600 44px ui-monospace, Consolas, monospace';
    c.fillStyle = color;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, 128, 50);
    var tex = new THREE.CanvasTexture(cnv);
    tex.minFilter = THREE.LinearFilter;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    var w = wUnits || 10;
    sp.scale.set(w, w * 0.375, 1);
    return sp;
  }

  function arrow(color, dir, origin, len) {
    var THREE = window.THREE;
    var a = new THREE.ArrowHelper(
      dir ? new THREE.Vector3(dir[0], dir[1], dir[2]).normalize() : new THREE.Vector3(0, 1, 0),
      origin ? new THREE.Vector3(origin[0], origin[1], origin[2]) : new THREE.Vector3(),
      len || 1, color, (len || 1) * 0.22, (len || 1) * 0.12);
    return a;
  }

  /* Base scene. opts: { units: approx scene radius for camera framing,
     ground (bool), axes (bool), onTick(dt) } */
  function create(container, opts) {
    opts = opts || {};
    var THREE = window.THREE;
    if (!THREE) return null;
    var units = opts.units || 20;

    var api = {};
    var disposed = false;
    var onTick = opts.onTick || function () {};

    try {
      api.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch (e) {
      container.innerHTML = '<div style="padding:30px;color:#172747;font-family:sans-serif">' +
        'WebGL is not available in this browser, so the 3D view cannot start. ' +
        'The measurements and guided experiment below still work.</div>';
      return null;
    }
    var renderer = api.renderer;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.setClearColor(0xE2EAF5);
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);
    var loading = container.querySelector('.sim-loading');
    if (loading) loading.parentNode.removeChild(loading);

    var scene = api.scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xE2EAF5, 0.82 / (units * 60));
    var camera = api.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.01, units * 400);

    scene.add(new THREE.HemisphereLight(0xEAF2FE, 0xD8D2C7, 0.70));
    var sun = new THREE.DirectionalLight(0xFFF8EC, 0.82);
    sun.position.set(units, units * 1.6, units * 0.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -units * 1.2; sun.shadow.camera.right = units * 1.2;
    sun.shadow.camera.top = units * 1.2; sun.shadow.camera.bottom = -units * 1.2;
    sun.shadow.camera.far = units * 8;
    scene.add(sun);

    /* ground + grid */
    if (opts.ground !== false) {
      var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(units * 20, units * 20),
        new THREE.ShadowMaterial({ opacity: 0.23 })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.02 * units;
      ground.receiveShadow = true;
      scene.add(ground);
      var grid = new THREE.GridHelper(units * 8, 32, 0x7894BD, 0xB1C3DD);
      grid.material.transparent = true;
      grid.material.opacity = 0.9;
      scene.add(grid);
    }

    /* brand axes with labels */
    if (opts.axes !== false) {
      function axis(dir, color) {
        var geo = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          dir.clone().multiplyScalar(units * 1.15)
        ]);
        scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color })));
        var cone = new THREE.Mesh(
          new THREE.ConeGeometry(units * 0.018, units * 0.06, 10),
          new THREE.MeshBasicMaterial({ color: color })
        );
        cone.position.copy(dir.clone().multiplyScalar(units * 1.15));
        if (dir.y > 0) { /* cone points up by default */ }
        else if (dir.x !== 0) cone.rotation.z = dir.x > 0 ? -Math.PI / 2 : Math.PI;
        else cone.rotation.x = dir.z > 0 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(cone);
      }
      axis(new THREE.Vector3(1, 0, 0), 0xFF6B50);
      axis(new THREE.Vector3(0, 1, 0), 0x2FA98C);
      axis(new THREE.Vector3(0, 0, 1), 0x5B8DEF);
      var lx = labelSprite('x', '#E14E36', units * 0.16); lx.position.set(units * 1.25, 0.02 * units, 0); scene.add(lx);
      var ly = labelSprite('y', '#1E9E7B', units * 0.16); ly.position.set(0, units * 1.25, 0); scene.add(ly);
      var lz = labelSprite('z', '#4A7DE0', units * 0.16); lz.position.set(0, 0.02 * units, units * 1.25); scene.add(lz);
    }

    /* ---------- orbit camera (custom, dependency-free) ---------- */
    var orbit = {
      target: new THREE.Vector3(0, units * 0.15, 0),
      az: 0.8, pol: 1.1, dist: units * 3.2,
      azC: 0.8, polC: 1.1, distC: units * 3.2,
      targetC: new THREE.Vector3(0, units * 0.15, 0),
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
      orbit.mode = 'free';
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
          orbit.pol = clamp(orbit.pol - dy * 0.0045, 0.05, Math.PI - 0.05);
        }
      } else if (pointers.size === 2) {
        var p = Array.from(pointers.values());
        var d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (pinchDist > 0) orbit.dist = clamp(orbit.dist * pinchDist / d, units * 0.2, units * 12);
        pinchDist = d;
      }
    });
    function endPointer(e) { pointers.delete(e.pointerId); pinchDist = 0; }
    dom.addEventListener('pointerup', endPointer);
    dom.addEventListener('pointercancel', endPointer);
    dom.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    dom.addEventListener('wheel', function (e) {
      e.preventDefault();
      orbit.dist = clamp(orbit.dist * Math.exp(e.deltaY * 0.0012), units * 0.2, units * 12);
    }, { passive: false });

    function pan(dx, dy) {
      var scale = orbit.dist * 0.0016;
      var right = new THREE.Vector3().subVectors(camera.position, orbit.target)
        .cross(camera.up).normalize().multiplyScalar(-dx * scale);
      var up = new THREE.Vector3().subVectors(camera.position, orbit.target)
        .normalize().multiplyScalar(dy * scale);
      orbit.target.add(right).add(up);
    }

    /* ---------- animation loop ---------- */
    var lastT = performance.now();
    function frame(now) {
      if (disposed) return;
      var dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      onTick(dt);
      var k = 0.16;
      orbit.azC += (orbit.az - orbit.azC) * k;
      orbit.polC += (orbit.pol - orbit.polC) * k;
      orbit.distC += (orbit.dist - orbit.distC) * k;
      orbit.targetC.lerp(orbit.target, 0.2);
      camera.position.set(
        orbit.targetC.x + orbit.distC * Math.sin(orbit.polC) * Math.cos(orbit.azC),
        Math.max(units * 0.02, orbit.targetC.y + orbit.distC * Math.cos(orbit.polC)),
        orbit.targetC.z + orbit.distC * Math.sin(orbit.polC) * Math.sin(orbit.azC)
      );
      camera.lookAt(orbit.targetC);
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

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

    /* ---------- shared scene toolbar (photo + fullscreen) ----------
       One consistent control strip for every 3D laboratory: a one-tap PNG
       snapshot for lab reports and a distraction-free fullscreen mode. */
    (function addToolbar() {
      var bar = document.createElement('div');
      bar.className = 'lab3d-toolbar';
      bar.innerHTML =
        '<button type="button" class="lab3d-tool" data-tool="photo" title="Save a PNG snapshot of the 3D view (great for lab reports)" aria-label="Save snapshot">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>' +
          '<span>Photo</span></button>' +
        '<button type="button" class="lab3d-tool" data-tool="fs" title="Fullscreen (Esc to exit)" aria-label="Toggle fullscreen">' +
          '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>' +
          '<span>Fullscreen</span></button>';
      container.appendChild(bar);
      bar.querySelector('[data-tool="photo"]').addEventListener('click', function () {
        try {
          renderer.render(scene, camera);   // fresh frame, then read pixels
          var url = renderer.domElement.toDataURL('image/png');
          var a = document.createElement('a');
          a.href = url;
          a.download = 'nerdlyy-3d-lab.png';
          a.click();
        } catch (e) { /* preserveDrawingBuffer off — ignore gracefully */ }
      });
      bar.querySelector('[data-tool="fs"]').addEventListener('click', function () {
        try {
          var el = container;
          if (document.fullscreenElement || document.webkitFullscreenElement) {
            (document.exitFullscreen || document.webkitExitFullscreen).call(document);
          } else {
            (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
          }
          setTimeout(resize, 150);
        } catch (e) { /* fullscreen may be blocked */ }
      });
    })();

    /* ---------- public api ---------- */
    api.setOrbit = function (az, pol, dist, target) {
      if (az != null) orbit.az = az;
      if (pol != null) orbit.pol = pol;
      if (dist != null) orbit.dist = dist;
      if (target) orbit.target.set(target[0], target[1], target[2]);
    };
    api.getCameraMode = function () { return orbit.mode; };
    api.orbit = orbit;
    api.label = function (text, color, wUnits) { return labelSprite(text, color, wUnits); };
    api.arrow = arrow;
    api.units = units;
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
    return api;
  }

  N.labs = N.labs || {};
  N.labs.lab3d = { create: create, label: labelSprite, arrow: arrow, clamp: clamp };
})(window.NERDLYY = window.NERDLYY || {});
