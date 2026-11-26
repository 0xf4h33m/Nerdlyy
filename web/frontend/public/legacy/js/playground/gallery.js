/* Nerdlyy Physics Playground — model gallery.
   Renders every registered model as a live snapshot from an offscreen
   WebGL renderer (shared, memory-friendly), runs the full registry audit
   in-browser, and opens an interactive 3D modal per model. */
(function (N) {
  'use strict';
  var P = N.playground = N.playground || {};
  if (!window.THREE) return;
  P.THREE = window.THREE;

  var reg = P.registry;
  var models = reg.all();
  document.getElementById('gal-count').textContent = models.length + ' procedural models · 10 categories';

  /* ---------- offscreen snapshot renderer ---------- */
  /* HiDPI previews: 400×300 CSS drawn on an 800×600 buffer (pixelRatio 2),
     so thumbnails stay crisp on retina / scaled displays — cards show at
     ~210–260 CSS px, giving ≥3x oversampling. */
  var snapRenderer = null, snapScene = null, snapCamera = null, snapLights = null;
  var SNAP_W = 400, SNAP_H = 300, SNAP_DPR = 2;
  function ensureRenderer() {
    if (snapRenderer) return;
    var THREE = P.THREE;
    snapRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    snapRenderer.setSize(SNAP_W, SNAP_H, false);
    snapRenderer.setPixelRatio(SNAP_DPR);
    snapRenderer.outputColorSpace = THREE.SRGBColorSpace;
    snapRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    snapScene = new THREE.Scene();
    snapCamera = new THREE.PerspectiveCamera(38, SNAP_W / SNAP_H, 0.001, 20);
    snapLights = new THREE.Group();
    var hemi = new THREE.HemisphereLight(0xcfe0f0, 0x35302a, 0.9);
    var key = new THREE.DirectionalLight(0xfff2e0, 2.4);
    key.position.set(1.6, 2.4, 1.4);
    var fill = new THREE.DirectionalLight(0x9fb8d8, 0.7);
    fill.position.set(-1.6, 1, -1.4);
    snapLights.add(hemi, key, fill);
  }

  function snapshot(def) {
    ensureRenderer();
    var THREE = P.THREE;
    var obj;
    try { obj = reg.createModel(def.id); } catch (e) { return null; }
    // fresh scene each time to avoid matrix pollution
    while (snapScene.children.length) snapScene.remove(snapScene.children[0]);
    snapScene.add(snapLights);
    snapScene.add(obj);
    var box = new THREE.Box3().setFromObject(obj);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());
    var radius = Math.max(size.x, size.y, size.z) * 0.62 + 0.001;
    var d = radius / Math.tan(snapCamera.fov * Math.PI / 360) * 1.25;
    snapCamera.position.set(center.x + d * 0.72, center.y + d * 0.55, center.z + d * 0.9);
    snapCamera.lookAt(center);
    snapCamera.near = d * 0.01;
    snapCamera.far = d * 20;
    snapCamera.updateProjectionMatrix();
    // ground shadow hint disc
    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.15, 32),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(center.x, box.min.y + 0.0005, center.z);
    snapScene.add(disc);
    snapRenderer.render(snapScene, snapCamera);
    var url = snapRenderer.domElement.toDataURL('image/png');
    snapScene.remove(obj);
    return url;
  }

  /* ---------- audit ---------- */
  function runAudit() {
    var host = document.getElementById('gal-audit');
    host.innerHTML = '<span class="pg-dim">Running model audit…</span>';
    // yield so the message paints before the synchronous audit
    setTimeout(function () {
      var rep = reg.audit();
      var dupNote = rep.dupIds.length ? ' · ' + rep.dupIds.length + ' duplicate id(s)' : '';
      host.innerHTML = rep.pass && !rep.dupIds.length
        ? '<span class="pass">✓ Audit passed:</span> ' + rep.total + ' models instantiated — geometry, materials, transforms, bounding boxes and connector metadata all valid.' + dupNote
        : '<span class="fail">✗ Audit found ' + rep.failedCount + ' problem model(s)</span>' + dupNote;
      if (!rep.pass || rep.dupIds.length) {
        var det = document.createElement('details');
        var sum = document.createElement('summary');
        sum.textContent = 'Show failures';
        det.appendChild(sum);
        var ul = document.createElement('ul');
        rep.results.filter(function (r) { return !r.ok; }).forEach(function (r) {
          var li = document.createElement('li');
          li.textContent = r.id + ': ' + r.problems.join(' | ');
          ul.appendChild(li);
        });
        det.appendChild(ul);
        host.appendChild(det);
      }
      // also expose for automated browser checks
      window.__nerdlyyAudit = rep;
    }, 30);
  }

  /* ---------- grid ---------- */
  var grid = document.getElementById('gal-grid');
  var search = document.getElementById('gal-search');
  var catsHost = document.getElementById('gal-cats');
  var activeCat = null;
  var shown = 0;

  var catBtns = {};
  Object.keys(reg.CATEGORIES).forEach(function (cid) {
    var b = document.createElement('button');
    b.className = 'pg-chip';
    b.type = 'button';
    b.textContent = reg.CATEGORIES[cid];
    b.addEventListener('click', function () {
      activeCat = activeCat === cid ? null : cid;
      Object.keys(catBtns).forEach(function (k) { catBtns[k].style.opacity = (!activeCat || k === activeCat) ? '1' : '0.4'; });
      render();
    });
    catBtns[cid] = b;
    catsHost.appendChild(b);
  });

  var queue = [];
  var pumping = false;
  function pump() {
    if (pumping) return;
    pumping = true;
    function next() {
      var job = queue.shift();
      if (!job) { pumping = false; return; }
      var url = snapshot(job.def);
      if (url) {
        var img = document.createElement('img');
        img.src = url;
        img.alt = job.def.name;
        img.loading = 'lazy';
        job.thumb.innerHTML = '';
        job.thumb.appendChild(img);
      } else {
        job.thumb.textContent = 'preview failed';
      }
      requestAnimationFrame(next);
    }
    requestAnimationFrame(next);
  }

  function card(def) {
    var c = document.createElement('article');
    c.className = 'gal-card';
    c.dataset.id = def.id;
    var thumb = document.createElement('div');
    thumb.className = 'gal-thumb';
    thumb.textContent = 'rendering…';
    c.appendChild(thumb);
    var meta = document.createElement('div');
    meta.className = 'gal-meta';
    var terms = def.connectors.length;
    meta.innerHTML = '<h3 class="gal-name">' + def.name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</h3>' +
      '<div class="gal-id">' + def.id + '</div>' +
      '<div class="gal-badges">' +
        '<span class="gal-badge">' + reg.CATEGORIES[def.category].split(' ')[0] + '</span>' +
        (def.sim ? '<span class="gal-badge sim">sim: ' + def.sim.type + '</span>' : '') +
        (terms ? '<span class="gal-badge terms">' + terms + ' terminal' + (terms > 1 ? 's' : '') + '</span>' : '') +
      '</div>';
    c.appendChild(meta);
    c.addEventListener('click', function () { openModal(def); });
    queue.push({ def: def, thumb: thumb });
    return c;
  }

  function render() {
    var f = (search.value || '').toLowerCase();
    grid.innerHTML = '';
    queue.length = 0;
    shown = 0;
    models.forEach(function (def) {
      if (activeCat && def.category !== activeCat) return;
      if (f && def.id.indexOf(f) === -1 && def.name.toLowerCase().indexOf(f) === -1 && (def.tags || []).indexOf(f) === -1) return;
      grid.appendChild(card(def));
      shown++;
    });
    if (!shown) {
      grid.innerHTML = '<p class="pg-dim">No models match.</p>';
      return;
    }
    pump();
  }
  search.addEventListener('input', render);
  render();
  runAudit();

  /* ---------- modal with live 3D ---------- */
  function openModal(def) {
    var THREE = P.THREE;
    var root = document.getElementById('gal-modal-root');
    root.innerHTML = '';
    var backdrop = document.createElement('div');
    backdrop.className = 'gal-modal';
    var card = document.createElement('div');
    card.className = 'gal-modal-card';
    var close = document.createElement('button');
    close.className = 'gal-close';
    close.textContent = '✕';
    close.setAttribute('aria-label', 'Close preview');
    close.addEventListener('click', closeModal);
    card.appendChild(close);
    var canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.aspectRatio = '4 / 3';
    canvas.style.display = 'block';
    card.appendChild(canvas);
    var terms = def.connectors.map(function (t) { return t.id + (t.polarity ? ' (' + t.polarity + ')' : ''); }).join(', ');
    var params = def.params.map(function (p) { return p.key; }).join(', ') || 'none';
    var info = document.createElement('div');
    info.innerHTML = '<h3>' + def.name + '</h3>' +
      '<dl>' +
      '<dt>Registry ID</dt><dd>' + def.id + '</dd>' +
      '<dt>Category</dt><dd>' + reg.CATEGORIES[def.category] + '</dd>' +
      '<dt>Description</dt><dd>' + def.description + '</dd>' +
      '<dt>Simulation</dt><dd>' + (def.sim ? def.sim.type : 'visual model only') + '</dd>' +
      '<dt>Terminals</dt><dd>' + (terms || 'none') + '</dd>' +
      '<dt>Parameters</dt><dd>' + params + '</dd>' +
      '<dt>Tags</dt><dd>' + (def.tags.join(', ') || '—') + '</dd>' +
      '</dl>';
    card.appendChild(info);
    backdrop.appendChild(card);
    root.appendChild(backdrop);
    backdrop.addEventListener('click', function (ev) { if (ev.target === backdrop) closeModal(); });
    document.addEventListener('keydown', escClose);

    // live renderer — crisp: canvas sized to its real CSS box × device pixel ratio
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    var modalDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    renderer.setPixelRatio(modalDpr);
    var modalW = Math.max(320, Math.round(canvas.clientWidth || 560));
    var modalH = Math.round(modalW * 3 / 4);
    renderer.setSize(modalW, modalH, false);
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, modalW / modalH, 0.001, 20);
    scene.add(new THREE.HemisphereLight(0xcfe0f0, 0x35302a, 0.9));
    var key = new THREE.DirectionalLight(0xfff2e0, 2.4);
    key.position.set(1.6, 2.4, 1.4);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0x9fb8d8, 0.7);
    fill.position.set(-1.6, 1, -1.4);
    scene.add(fill);
    var obj;
    try { obj = reg.createModel(def.id); } catch (e) { obj = null; }
    if (obj) {
      // show terminal markers in the modal (they are the connective metadata)
      obj.traverse(function (n) {
        if (n.name && n.name.indexOf('term:') === 0) n.visible = true;
      });
      scene.add(obj);
      var box = new THREE.Box3().setFromObject(obj);
      var size = box.getSize(new THREE.Vector3());
      var center = box.getCenter(new THREE.Vector3());
      var radius = Math.max(size.x, size.y, size.z) * 0.62 + 0.001;
      var d = radius / Math.tan(camera.fov * Math.PI / 360) * 1.3;
      var state = { theta: 0.65, phi: 1.1, r: d, target: center };
      function updateCam() {
        camera.position.set(
          state.target.x + state.r * Math.sin(state.phi) * Math.sin(state.theta),
          state.target.y + state.r * Math.cos(state.phi),
          state.target.z + state.r * Math.sin(state.phi) * Math.cos(state.theta)
        );
        camera.lookAt(state.target);
        camera.near = state.r * 0.01;
        camera.far = state.r * 20;
        camera.updateProjectionMatrix();
      }
      updateCam();
      // orbit + zoom
      var drag = null;
      canvas.addEventListener('pointerdown', function (ev) { drag = { x: ev.clientX, y: ev.clientY }; });
      window.addEventListener('pointermove', function (ev) {
        if (!drag) return;
        state.theta -= (ev.clientX - drag.x) * 0.008;
        state.phi = Math.max(0.15, Math.min(1.5, state.phi - (ev.clientY - drag.y) * 0.006));
        drag = { x: ev.clientX, y: ev.clientY };
        updateCam();
      });
      window.addEventListener('pointerup', function () { drag = null; });
      canvas.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        state.r = Math.max(d * 0.4, Math.min(d * 4, state.r * (1 + Math.sign(ev.deltaY) * 0.1)));
        updateCam();
      }, { passive: false });
      var raf;
      (function loop() {
        if (!root.contains(canvas)) return;
        // gentle auto-rotate until user interacts
        if (!drag) state.theta += 0.0025;
        updateCam();
        renderer.render(scene, camera);
        raf = requestAnimationFrame(loop);
      })();
      modalCleanup = function () { cancelAnimationFrame(raf); renderer.dispose(); };
    }
  }
  var modalCleanup = null;
  function closeModal() {
    if (modalCleanup) { modalCleanup(); modalCleanup = null; }
    document.getElementById('gal-modal-root').innerHTML = '';
    document.removeEventListener('keydown', escClose);
  }
  function escClose(ev) { if (ev.key === 'Escape') closeModal(); }
})(window.NERDLYY = window.NERDLYY || {});
