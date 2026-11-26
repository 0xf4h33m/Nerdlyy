/* Nerdlyy Physics Playground — scene engine.
   Owns the renderer, scene, camera, lighting, ground and grid; manages
   placed objects, selection, transform application, the wire system and
   terminal connectivity; builds circuit netlists from the scene graph,
   runs experiments through the solver and applies results back onto the
   3D models (LED glow, motor spin, meter displays, scope traces).

   Public API (used by ui.js, terminal.js, gallery):
     addObject / deleteObject / duplicateObject / renameObject
     moveObject / rotateObject / scaleObject / setParam
     getObject / listObjects / listWires / connect / disconnect
     buildNetlist / runExperiment / lastResults
     save / load / exportJSON / importJSON / undo / redo
     select / getSelected / screenshot */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};

  function Engine(canvas, opts) {
    opts = opts || {};
    var THREE = P.THREE;
    var self = this;
    this.canvas = canvas;
    this.objects = [];              // placed THREE.Groups
    this.objectById = {};
    this.wires = [];
    this.wireById = {};
    this._counter = {};             // per-modelId counters for stable ids
    this.selected = null;
    this.listeners = {};
    this.snapTranslate = 0.05;
    this.snapRotateDeg = 15;
    this.snapScale = 0;
    this.dragSnap = 0.01;           // finer grid for direct dragging
    this.gridVisible = false;
    this.benchId = null;
    this.fps = 0;
    this.hovered = null;
    this.undoStack = [];
    this.redoStack = [];
    this.lastResults = null;
    this.lastNetlist = null;
    this.dirtyWires = true;
    this._animClock = new THREE.Clock();
    this._spinners = [];            // {mesh, rate}
    this._leds = [];                // {mats, value, target}
    this._lampMats = [];

    /* ---------- renderer / scene ---------- */
    // 1080p+ sharp rendering: dedicated high-performance GPU context,
    // antialiasing on, and the drawing buffer rendered at the display's TRUE
    // pixel density up to 3x (2.5 was still soft on 150–250 % scaled HiDPI
    // screens; on a 1080p fullscreen view this makes the buffer ≥ 1920 wide).
    this.renderer = new THREE.WebGLRenderer({
      canvas: canvas, antialias: true, alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 3));
    // use the GPU's best anisotropic filtering for every procedural texture
    try {
      var maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      if (P.textures && P.textures.setMaxAnisotropy) P.textures.setMaxAnisotropy(maxAniso);
    } catch (e) { /* capabilities unavailable — keep the default */ }
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.9;    // preserve warm material colour and keep pale surfaces out of white-out

    this.scene = new THREE.Scene();
    // soft sky tone visible above the room walls — warm, never black, no fog indoors
    this.scene.background = new THREE.Color(0xcbd7e6);

    this.camera = new THREE.PerspectiveCamera(45, 1, 0.01, 100);
    this.camera.position.set(0.95, 0.75, 1.2);
    this.camera.lookAt(0, 0.1, 0);

    // the lab room: workbench (top = y 0), walls, lights, PMREM reflections
    if (P.environment) P.environment.build(this, { grid: false });

    // High-contrast object outlines in Nerdlyy's existing coral/ink palette.
    // A dark outer edge plus a bright inner edge stays visible on pale glass,
    // metallic objects and the light lab scene without changing the theme.
    var outlineGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this._outlineHalo = new THREE.LineSegments(outlineGeometry,
      new THREE.LineBasicMaterial({ color: 0x172747, transparent: true, opacity: 0.98, depthTest: true }));
    this._outlineHalo.visible = false;
    this._outlineHalo.renderOrder = 998;
    this.scene.add(this._outlineHalo);
    this._outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0xff6b50, transparent: true, opacity: 0.98, depthTest: true }));
    this._outline.visible = false;
    this._outline.renderOrder = 999;
    this.scene.add(this._outline);
    this._hoverHalo = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0x172747, transparent: true, opacity: 0.9, depthTest: true }));
    this._hoverHalo.visible = false;
    this._hoverHalo.renderOrder = 996;
    this.scene.add(this._hoverHalo);
    this._hoverOutline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
      new THREE.LineBasicMaterial({ color: 0x3976d4, transparent: true, opacity: 0.98, depthTest: true }));
    this._hoverOutline.visible = false;
    this._hoverOutline.renderOrder = 997;
    this.scene.add(this._hoverOutline);

    // gizmo
    this.gizmo = new P.Gizmo(this.camera, canvas);
    this.gizmo.addTo(this.scene);
    var self2 = this;
    this.gizmo.onDragStart = function () {
      if (self2.selected) self2._placementDragY = self2.selected.position.y;
      self2._pushUndo('transform ' + (self2.selected ? self2.selected.userData.objectId : ''));
    };
    this.gizmo.onDrag = function (mode) {
      var obj = self2.selected;
      if (!obj || mode !== 'translate') return;
      // The lab is a physical workbench: translation may change X/Z, never lift an object into air.
      if (self2._placementDragY != null) obj.position.y = self2._placementDragY;
      self2._constrainToBench(obj);
      self2.dirtyWires = true;
    };
    this.gizmo.onDragEnd = function () {
      if (self2.selected) {
        self2._constrainToBench(self2.selected);
        self2._snapObjectToSupport(self2.selected);
      }
      self2._placementDragY = null;
      self2.dirtyWires = true;
      self2._justDragged = true;
      setTimeout(function () { self2._justDragged = false; }, 0);
      self2._emit('change');
    };

    // camera orbit controls: damped orbit + pan + zoom + touch + direct object drag
    this._orbit = { theta: 0.65, phi: 1.18, radius: 2.5, target: new THREE.Vector3(0, 0.18, 0) };
    this._orbitCur = { theta: this._orbit.theta, phi: this._orbit.phi, radius: this._orbit.radius, target: this._orbit.target.clone() };
    this._camAnim = null;
    this._bindCameraControls();
    this._updateCamera();
    this._updateCamera(0, true);

    this._raycaster = new THREE.Raycaster();
    this.wireMode = false;
    this._pendingTerm = null;

    this._resize();
    window.addEventListener('resize', this._resize.bind(this));
    // containers change size without a window resize (fullscreen, drawers, devtools)
    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () { self._resize(); });
      ro.observe(canvas.parentElement || canvas);
    }
    this.animate = this._animate.bind(this);
    this._running = true;
    requestAnimationFrame(this.animate);
  }

  Engine.prototype.on = function (ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); return this; };
  Engine.prototype._emit = function (ev, data) {
    (this.listeners[ev] || []).forEach(function (fn) { fn(data); });
  };

  Engine.prototype._resize = function () {
    var w = this.canvas.clientWidth || this.canvas.parentElement.clientWidth || 800;
    var h = this.canvas.clientHeight || this.canvas.parentElement.clientHeight || 600;
    if (w < 2 || h < 2) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  /* ---------- camera controls (damped, touch-aware, direct drag) ---------- */

  Engine.prototype._pointerNDC = function (ev) {
    var rect = this.canvas.getBoundingClientRect();
    return new (P.THREE.Vector2)(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
  };

  /* intersect the ray through the pointer with the horizontal plane y = h */
  Engine.prototype._rayToPlane = function (ev, h) {
    this._raycaster.setFromCamera(this._pointerNDC(ev), this.camera);
    var o = this._raycaster.ray.origin, d = this._raycaster.ray.direction;
    if (Math.abs(d.y) < 1e-6) return null;
    var t = (h - o.y) / d.y;
    if (t < 0) return null;
    return o.clone().addScaledVector(d, t);
  };

  Engine.prototype._bindCameraControls = function () {
    var self = this;
    var dom = this.canvas;
    var state = { drag: false, pan: false, lx: 0, ly: 0, pointers: new Map(), pinch0: 0, rad0: 0, obj: null };

    /* orbit limits keep the camera inside the open front of the lab room:
       three lit walls (back/left/right) mean a free orbit would show their
       unlit backsides, so azimuth stays in the front ±66° and radius under 3.4 m. */
    var THETA_LIM = 1.15, RADIUS_MAX = 3.4;
    function clampOrbit() {
      self._orbit.theta = Math.max(-THETA_LIM, Math.min(THETA_LIM, self._orbit.theta));
      self._orbit.radius = Math.max(0.18, Math.min(RADIUS_MAX, self._orbit.radius));
    }
    function camDrag(dx, dy) {
      self._orbit.theta -= dx * 0.0055;
      self._orbit.phi = Math.max(0.14, Math.min(1.5, self._orbit.phi - dy * 0.0045));
      clampOrbit();
      self._camAnim = null;
    }
    function camPan(dx, dy) {
      var right = new (P.THREE.Vector3)().setFromMatrixColumn(self.camera.matrix, 0);
      var up = new (P.THREE.Vector3)().setFromMatrixColumn(self.camera.matrix, 1);
      var k = self._orbit.radius * 0.0016;
      self._orbit.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
      self._orbit.target.x = Math.max(-1.8, Math.min(1.8, self._orbit.target.x));
      self._orbit.target.z = Math.max(-1.4, Math.min(1.8, self._orbit.target.z));
      self._camAnim = null;
    }

    dom.addEventListener('pointerdown', function (ev) {
      if (ev.button === 0 && self.gizmo.dragging) return;
      dom.setPointerCapture && dom.setPointerCapture(ev.pointerId);
      state.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      state.lx = ev.clientX; state.ly = ev.clientY;
      if (ev.button === 1 || (ev.button === 0 && ev.altKey)) { state.pan = true; return; }
      if (ev.button === 2) { state.drag = true; return; }
      if (ev.button !== 0) return;
      if (ev.shiftKey || self.wireMode) { state.drag = true; return; }
      var hit = self.gizmoHover() ? null : self._pickObjectAt(ev);
      if (hit && hit.object) {
        var y = hit.object.position.y;
        state.obj = { obj: hit.object, y: y, p0: self._rayToPlane(ev, y), pos0: hit.object.position.clone(), moved: false };
      } else state.drag = true;
    });

    dom.addEventListener('pointermove', function (ev) {
      if (state.pointers.has(ev.pointerId)) state.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

      // two-finger pinch zoom + pan (touch)
      if (state.pointers.size === 2) {
        var pts = Array.from(state.pointers.values());
        var dxp = pts[0].x - pts[1].x, dyp = pts[0].y - pts[1].y;
        var pinch = Math.sqrt(dxp * dxp + dyp * dyp);
        if (!state.pinch0) { state.pinch0 = pinch; state.rad0 = self._orbit.radius; }
        else {
          self._orbit.radius = Math.max(0.18, Math.min(3.4, state.rad0 * state.pinch0 / Math.max(12, pinch)));
          camPan(ev.movementX || 0, ev.movementY || 0);
        }
        state.obj = null; state.drag = false; state.pan = false;
        return;
      }

      // direct object dragging on the bench plane
      if (state.obj) {
        var p = self._rayToPlane(ev, state.obj.y);
        if (p && state.obj.p0) {
          var dxm = p.x - state.obj.p0.x, dzm = p.z - state.obj.p0.z;
          if (!state.obj.moved && dxm * dxm + dzm * dzm > 0.000016) state.obj.moved = true;
          if (state.obj.moved) {
            var nx = state.obj.pos0.x + dxm, nz = state.obj.pos0.z + dzm;
            if (self.dragSnap) { nx = Math.round(nx / self.dragSnap) * self.dragSnap; nz = Math.round(nz / self.dragSnap) * self.dragSnap; }
            state.obj.obj.position.set(nx, state.obj.pos0.y, nz);
            self.dirtyWires = true;
            var s = state.obj.obj;
            if (self.selected === s) self._fitOutline(s);
          }
        }
        return;
      }

      if (!state.drag && !state.pan) { self._hover(ev); return; }
      var dx = ev.clientX - state.lx, dy = ev.clientY - state.ly;
      state.lx = ev.clientX; state.ly = ev.clientY;
      if (state.pan) camPan(dx, dy); else camDrag(dx, dy);
    });

    function endPointer(ev) {
      state.pointers.delete(ev && ev.pointerId);
      if (state.pointers.size < 2) state.pinch0 = 0;
      if (state.obj && state.obj.moved) {
        self._constrainToBench(state.obj.obj);
        self._snapObjectToSupport(state.obj.obj);
        self.dirtyWires = true;
        self._pushUndo('drag move ' + state.obj.obj.userData.objectId);
        self._emit('change');
        self._justDragged = true;
        setTimeout(function () { self._justDragged = false; }, 0);
      }
      state.obj = null; state.drag = false; state.pan = false;
    }
    window.addEventListener('pointerup', endPointer);
    window.addEventListener('pointercancel', endPointer);

    dom.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      self._camAnim = null;
      self._orbit.radius = Math.max(0.18, Math.min(3.4, self._orbit.radius * (1 + Math.sign(ev.deltaY) * (ev.deltaMode === 1 ? 0.2 : 0.09))));
    }, { passive: false });
    dom.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });

    // double-click: frame the object under the cursor
    dom.addEventListener('dblclick', function (ev) {
      var hit = self._pickObjectAt(ev);
      if (hit && hit.object) self.focusOn(hit.object);
    });
  };

  Engine.prototype.gizmoHover = function () { return this.gizmo.hoverAxis != null; };

  /* hover highlight — throttled by the animation loop */
  Engine.prototype._hover = function (ev) {
    this._hoverEvent = ev;
  };

  Engine.prototype._hoverStep = function () {
    var ev = this._hoverEvent;
    if (!ev || this.wireMode || this.gizmoHover()) { this._setHover(null); return; }
    var hit = null;
    try { hit = this._pickObjectAt(ev); } catch (e) { /* leave hover unchanged */ }
    this._setHover(hit && hit.object ? hit.object : null);
  };

  Engine.prototype._setHover = function (obj) {
    if (obj === this.hovered) return;
    this.hovered = obj || null;
    if (obj && obj !== this.selected) {
      this._fitOutline(obj, this._hoverHalo);
      this._fitOutline(obj, this._hoverOutline);
      this._hoverHalo.visible = true;
      this._hoverOutline.visible = true;
    } else {
      this._hoverHalo.visible = false;
      this._hoverOutline.visible = false;
    }
    this.canvas.style.cursor = obj ? 'pointer' : '';
  };

  Engine.prototype._fitOutline = function (obj, outline) {
    outline = outline || this._outline;
    var box = new (P.THREE.Box3)().setFromObject(obj);
    var size = box.getSize(new (P.THREE.Vector3)());
    var center = box.getCenter(new (P.THREE.Vector3)());
    var factor = 1.06;
    if (outline === this._outlineHalo) factor = 1.105;
    else if (outline === this._outline) factor = 1.06;
    else if (outline === this._hoverHalo) factor = 1.095;
    else if (outline === this._hoverOutline) factor = 1.055;
    outline.scale.copy(size).multiplyScalar(factor);
    outline.position.copy(center);
  };

  Engine.prototype._updateCamera = function (dt, snap) {
    // ease the current view toward the target orbit (smooth damped feel)
    var o = this._orbit, c = this._orbitCur;
    if (snap || dt == null) {
      c.theta = o.theta; c.phi = o.phi; c.radius = o.radius; c.target.copy(o.target);
    } else {
      var k = 1 - Math.exp(-dt * 14);
      c.theta += (o.theta - c.theta) * k;
      c.phi += (o.phi - c.phi) * k;
      c.radius += (o.radius - c.radius) * k;
      c.target.lerp(o.target, k);
    }
    var sp = Math.sin(c.phi), cp = Math.cos(c.phi);
    this.camera.position.set(
      c.target.x + c.radius * sp * Math.sin(c.theta),
      c.target.y + c.radius * cp,
      c.target.z + c.radius * sp * Math.cos(c.theta)
    );
    this.camera.lookAt(c.target);
  };

  /* animated camera preset: { theta, phi, radius, target:[x,y,z] } */
  Engine.prototype.setCameraPreset = function (preset, ms) {
    if (!preset) return;
    this._orbit.theta = preset.theta != null ? preset.theta : this._orbit.theta;
    this._orbit.phi = preset.phi != null ? preset.phi : this._orbit.phi;
    this._orbit.radius = preset.radius != null ? preset.radius : this._orbit.radius;
    if (preset.target) this._orbit.target.set(preset.target[0], preset.target[1], preset.target[2]);
    this._camAnim = { t0: performance.now(), ms: ms || 950,
      from: { theta: this._orbitCur.theta, phi: this._orbitCur.phi, radius: this._orbitCur.radius, target: this._orbitCur.target.clone() } };
  };

  Engine.prototype._camAnimStep = function (now) {
    var a = this._camAnim;
    if (!a) return;
    var t = Math.min(1, (now - a.t0) / a.ms);
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad
    var o = this._orbit;
    // shortest angular path
    var dTheta = o.theta - a.from.theta;
    while (dTheta > Math.PI) dTheta -= 2 * Math.PI;
    while (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    this._orbitCur.theta = a.from.theta + dTheta * e;
    this._orbitCur.phi = a.from.phi + (o.phi - a.from.phi) * e;
    this._orbitCur.radius = a.from.radius + (o.radius - a.from.radius) * e;
    this._orbitCur.target.lerpVectors(a.from.target, o.target, e);
    if (t >= 1) this._camAnim = null;
  };

  Engine.prototype.focusOn = function (obj) {
    if (!obj) return;
    var box = new (P.THREE.Box3)().setFromObject(obj);
    var size = box.getSize(new (P.THREE.Vector3)());
    var center = box.getCenter(new (P.THREE.Vector3)());
    var radius = Math.max(0.28, Math.max(size.x, Math.max(size.y, size.z)) * 2.1);
    this.setCameraPreset({ phi: Math.min(1.35, this._orbit.phi + 0.12), radius: radius, target: [center.x, Math.max(0.02, center.y), center.z] }, 650);
  };

  Engine.prototype.viewHome = function () {
    var b = this.benchId && P.benches ? P.benches.get(this.benchId) : null;
    var cam = (b && b.camera) || { theta: 0.65, phi: 1.05, radius: 1.6, target: [0, 0.05, 0] };
    this.setCameraPreset(cam, 700);
  };

  /* ---------- experiment benches ---------- */

  Engine.prototype.loadBench = function (id) {
    var def = P.benches ? P.benches.get(id) : null;
    if (!def) return { error: 'Unknown bench "' + id + '".' };
    if (P.experiments && P.experiments.stop) P.experiments.stop(this);
    this.clearScene(true);
    this.benchId = id;
    this.gridVisible = !!def.grid;
    if (this.grid) this.grid.visible = this.gridVisible;
    var self = this;
    var errors = [];
    (def.objects || []).forEach(function (o) {
      var r = self.addObject(o.model, {
        id: o.id, name: o.name,
        position: [o.position[0], o.position[1] || 0, o.position[2]],
        rotation: [0, o.rotationY || 0, 0],
        params: o.params || {}
      });
      if (r.error) errors.push(r.error);
    });
    (def.wires || []).forEach(function (w) {
      var r = self.connect(w[0], w[1], w[2]);
      if (r.error) errors.push(r.error);
    });
    // staging is not undoable history — start clean
    this.undoStack.length = 0;
    this.redoStack.length = 0;
    if (def.camera) this.setCameraPreset(def.camera, 1);
    this._emit('bench', id);
    this._emit('change');
    return { ok: true, errors: errors };
  };

  /* ---------- object management ---------- */

  Engine.prototype._nextId = function (modelId) {
    this._counter[modelId] = (this._counter[modelId] || 0) + 1;
    return modelId + '_' + this._counter[modelId];
  };

  Engine.prototype.addObject = function (modelId, opts) {
    opts = opts || {};
    var obj;
    try {
      obj = P.registry.createModel(modelId, opts.params || {});
    } catch (e) {
      return { error: 'Model "' + modelId + '" failed to build: ' + e.message };
    }
    obj.userData.objectId = opts.id || this._nextId(modelId);
    if (opts.name) obj.userData.name = opts.name;
    if (opts.position) obj.position.set(opts.position[0], opts.position[1], opts.position[2]);
    else obj.position.set(0, 0, 0);
    if (opts.rotation) obj.rotation.set(opts.rotation[0], opts.rotation[1], opts.rotation[2]);
    obj.traverse(function (o) { if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
    // hide terminal markers by default (they render on demand)
    this._setTerminalsVisible(obj, false);
    this.scene.add(obj);
    this.objects.push(obj);
    this.objectById[obj.userData.objectId] = obj;
    this._prepareLiveBehaviors(obj);
    this._constrainToBench(obj);
    this._snapObjectToSupport(obj);
    this.dirtyWires = true;
    this._pushUndo('add ' + obj.userData.objectId);
    this._emit('change');
    return { object: obj, id: obj.userData.objectId };
  };

  /* ---------- physical placement constraints ---------- */

  // The tabletop is 2.4 × 1.1 m. Keep a small inset so parts do not teeter over its edge.
  Engine.prototype._constrainToBench = function (obj) {
    if (!obj || !P.THREE) return;
    var THREE = P.THREE;
    var limitX = 1.16, limitZ = 0.515;
    obj.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    var width = box.max.x - box.min.x, depth = box.max.z - box.min.z;
    var dx = 0, dz = 0;
    if (width > limitX * 2) dx = -(box.min.x + box.max.x) / 2;
    else if (box.min.x < -limitX) dx = -limitX - box.min.x;
    else if (box.max.x > limitX) dx = limitX - box.max.x;
    if (depth > limitZ * 2) dz = -(box.min.z + box.max.z) / 2;
    else if (box.min.z < -limitZ) dz = -limitZ - box.min.z;
    else if (box.max.z > limitZ) dz = limitZ - box.max.z;
    if (dx || dz) {
      obj.position.x += dx;
      obj.position.z += dz;
      obj.updateMatrixWorld(true);
    }
  };

  // Find the highest real support beneath the item's footprint. The bench top is y=0;
  // the other placed models are additional possible supports, so stacking remains natural.
  Engine.prototype._supportHeightAt = function (obj, box) {
    var THREE = P.THREE;
    var supports = [];
    this.objects.forEach(function (candidate) {
      if (!candidate || candidate === obj || candidate.visible === false) return;
      candidate.traverse(function (node) {
        if (!node.isMesh || node.visible === false || (node.name && node.name.indexOf('term:') === 0)) return;
        var ancestor = node.parent, visible = true;
        while (ancestor && ancestor !== candidate) {
          if (ancestor.visible === false) { visible = false; break; }
          ancestor = ancestor.parent;
        }
        if (visible) supports.push(node);
      });
    });
    // The mat is 6 mm thick above the bench top. It is the default support.
    var best = 0.006;
    if (!supports.length) return best;
    if (!this._supportRaycaster) this._supportRaycaster = new THREE.Raycaster();
    var ray = this._supportRaycaster;
    var x = (box.min.x + box.max.x) / 2;
    var z = (box.min.z + box.max.z) / 2;
    // Center-support snapping is predictable: an item's centre must be over another
    // object before the whole item is lifted onto it (a stray corner cannot make it float).
    var originY = Math.max(2, box.max.y + 0.5);
    ray.set(new THREE.Vector3(x, originY, z), new THREE.Vector3(0, -1, 0));
    var hits = ray.intersectObjects(supports, false);
    for (var h = 0; h < hits.length; h++) {
      var y = hits[h].point.y;
      // Reject below-bench geometry and wall/fixture-scale accidental hits.
      if (y > best + 0.002 && y <= 1.35) {
        best = y;
        break;
      }
    }
    return best;
  };

  Engine.prototype._snapObjectToSupport = function (obj) {
    if (!obj) return;
    var THREE = P.THREE;
    this._constrainToBench(obj);
    obj.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    var supportY = this._supportHeightAt(obj, box);
    var deltaY = supportY - box.min.y;
    // Avoid tiny numerical jitter when the model is already resting on the support.
    if (Math.abs(deltaY) > 0.0015) {
      obj.position.y += deltaY;
      obj.updateMatrixWorld(true);
    }
    obj.userData.supportY = supportY;
  };

  Engine.prototype._prepareLiveBehaviors = function (obj) {
    var ud = obj.userData;
    var sim = ud.sim;
    // LED glow: clone lens materials per instance
    var mats = [];
    if (sim && sim.type === 'diode' && sim.led) {
      obj.traverse(function (o) {
        if (o.isMesh && o.material && o.material.emissive && o.material.transparent) {
          o.material = o.material.clone();
          o.castShadow = false;
          mats.push(o.material);
        }
      });
    }
    // lamp glow
    if (sim && sim.type === 'resistor' && sim.display === 'lamp') {
      obj.traverse(function (o) {
        if (o.isMesh && o.material && o.material.emissive) {
          o.material = o.material.clone();
          mats.push(o.material);
        }
      });
    }
    if (mats.length) this._leds.push({ id: ud.objectId, mats: mats, value: 0, target: 0 });
    // rotor spinner
    var rotor = obj.getObjectByName('rotor') || obj.getObjectByName('flywheel');
    if (rotor) this._spinners.push({ id: ud.objectId, mesh: rotor, angle: 0, rate: 0 });
  };

  Engine.prototype.deleteObject = function (id) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    // remove wires attached to it
    for (var i = this.wires.length - 1; i >= 0; i--) {
      var w = this.wires[i];
      if (w.a.objectId === id || w.b.objectId === id) this._removeWireMesh(w, i);
    }
    this.scene.remove(obj);
    this.objects.splice(this.objects.indexOf(obj), 1);
    delete this.objectById[id];
    this._leds = this._leds.filter(function (l) { return l.id !== id; });
    this._spinners = this._spinners.filter(function (s) { return s.id !== id; });
    if (this.selected === obj) this.select(null);
    this._disposeTree(obj);
    this.dirtyWires = true;
    this._pushUndo('delete ' + id);
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype._disposeTree = function (obj) {
    obj.traverse(function (o) {
      if (o.isMesh) {
        if (o.geometry && !o.geometry.__shared) o.geometry.dispose();
        // shared cached materials are NOT disposed
      }
    });
  };

  Engine.prototype.duplicateObject = function (id) {
    var src = this.objectById[id];
    if (!src) return { error: 'No object named "' + id + '".' };
    var res = this.addObject(src.userData.modelId, {
      params: JSON.parse(JSON.stringify(src.userData.params)),
      position: [src.position.x + 0.08, src.position.y, src.position.z + 0.08],
      rotation: [src.rotation.x, src.rotation.y, src.rotation.z]
    });
    if (res.object) res.object.userData.name = src.userData.name + ' copy';
    return res;
  };

  Engine.prototype.renameObject = function (id, name) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    obj.userData.name = String(name);
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype.moveObject = function (id, x, y, z) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    if (this.snapTranslate) {
      var s = this.snapTranslate;
      obj.position.set(Math.round(x / s) * s, isFinite(y) ? y : obj.position.y, Math.round(z / s) * s);
    } else obj.position.set(x, isFinite(y) ? y : obj.position.y, z);
    this._constrainToBench(obj);
    this._snapObjectToSupport(obj);
    this.dirtyWires = true;
    this._pushUndo('move ' + id);
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype.rotateObject = function (id, x, y, z) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    var d = Math.PI / 180;
    obj.rotation.set(x * d, y * d, z * d);
    this._constrainToBench(obj);
    this._snapObjectToSupport(obj);
    this.dirtyWires = true;
    this._pushUndo('rotate ' + id);
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype.scaleObject = function (id, sx, sy, sz) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    if (!obj.userData.def.scalable) return { error: obj.userData.name + ' cannot be scaled (physical size is meaningful).' };
    if (sy == null) { sy = sx; sz = sx; }
    obj.scale.set(sx, sy, sz);
    this._constrainToBench(obj);
    this._snapObjectToSupport(obj);
    this.dirtyWires = true;
    this._pushUndo('scale ' + id);
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype.setParam = function (id, key, value) {
    var obj = this.objectById[id];
    if (!obj) return { error: 'No object named "' + id + '".' };
    var def = obj.userData.def;
    var pm = null;
    for (var i = 0; i < def.params.length; i++) if (def.params[i].key === key) pm = def.params[i];
    if (!pm) return { error: 'Object "' + id + '" has no parameter "' + key + '". Available: ' + (def.params.map(function (p) { return p.key; }).join(', ') || 'none') + '.' };
    if (pm.type === 'number') {
      var v = parseFloat(value);
      if (!isFinite(v)) return { error: 'Parameter "' + key + '" needs a number, got "' + value + '".' };
      if (pm.min != null && v < pm.min) v = pm.min;
      if (pm.max != null && v > pm.max) v = pm.max;
      obj.userData.params[key] = v;
    } else if (pm.type === 'toggle') {
      obj.userData.params[key] = !!value && value !== 'false' && value !== 'off' && value !== '0';
    } else if (pm.type === 'select') {
      var okOpt = (pm.options || []).some(function (o) { return o.value === value; });
      if (!okOpt) return { error: '"' + value + '" is not valid for ' + key + '. Options: ' + pm.options.map(function (o) { return o.value; }).join(', ') + '.' };
      obj.userData.params[key] = value;
    } else {
      obj.userData.params[key] = value;
    }
    // special visual params
    if (key === 'color' && typeof value === 'string') this._recolor(obj, value);
    this.dirtyWires = true;
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype._recolor = function (obj, hex) {
    obj.traverse(function (o) {
      if (o.isMesh && o.userData.recolorable) o.material = o.material.clone(), o.material.color.set(hex);
    });
  };

  Engine.prototype.getObject = function (id) { return this.objectById[id] || null; };
  Engine.prototype.getSelected = function () { return this.selected; };

  Engine.prototype.listObjects = function () {
    return this.objects.map(function (o) {
      return {
        id: o.userData.objectId, name: o.userData.name, model: o.userData.modelId,
        category: o.userData.category,
        position: [o.position.x, o.position.y, o.position.z],
        rotation: [o.rotation.x, o.rotation.y, o.rotation.z],
        scale: [o.scale.x, o.scale.y, o.scale.z],
        params: o.userData.params,
        sim: o.userData.sim,
        terminals: (o.userData.terminals || []).map(function (t) { return t.id; })
      };
    });
  };

  /* ---------- picking ---------- */

  Engine.prototype._pickObjectAt = function (ev) {
    var rect = this.canvas.getBoundingClientRect();
    var ndc = new (P.THREE.Vector2)(
      ((ev.clientX - rect.left) / rect.width) * 2 - 1,
      -((ev.clientY - rect.top) / rect.height) * 2 + 1
    );
    this._raycaster.setFromCamera(ndc, this.camera);
    var targets = [];
    if (this.wireMode) {
      // pick terminal markers
      this.objects.forEach(function (o) {
        o.traverse(function (n) { if (n.name && n.name.indexOf('term:') === 0) targets.push(n); });
      });
      var hits = this._raycaster.intersectObjects(targets, false);
      if (hits.length) {
        var m = hits[0].object;
        return { terminal: { objectId: m.userData.objectId || this._ownerId(m), terminalId: m.userData.terminalId }, marker: m };
      }
      return null;
    }
    this.objects.forEach(function (o) { targets.push(o); });
    var hits2 = this._raycaster.intersectObjects(targets, true);
    for (var i = 0; i < hits2.length; i++) {
      var n = hits2[i].object;
      while (n && !n.userData.objectId) n = n.parent;
      if (n) return { object: n, mesh: hits2[i].object };
    }
    return null;
  };

  Engine.prototype._ownerId = function (marker) {
    var n = marker;
    while (n && !n.userData.objectId) n = n.parent;
    return n ? n.userData.objectId : null;
  };

  Engine.prototype._setTerminalsVisible = function (obj, vis) {
    obj.traverse(function (n) {
      if (n.name && n.name.indexOf('term:') === 0) {
        n.visible = vis;
        n.material.opacity = vis ? 0.95 : 0;
      }
    });
  };

  Engine.prototype.setWireMode = function (on) {
    this.wireMode = !!on;
    this._pendingTerm = null;
    var self = this;
    this.objects.forEach(function (o) { self._setTerminalsVisible(o, this.wireMode); }, this);
    this._emit('wiremode', this.wireMode);
  };

  Engine.prototype.clickAt = function (ev) {
    var hit = this._pickObjectAt(ev);
    if (this.wireMode) {
      if (!hit || !hit.terminal) { this._pendingTerm = null; this._emit('wirepending', null); return null; }
      if (!this._pendingTerm) {
        this._pendingTerm = hit.terminal;
        this._emit('wirepending', hit.terminal);
        return { pending: hit.terminal };
      }
      var a = this._pendingTerm, b = hit.terminal;
      this._pendingTerm = null;
      this._emit('wirepending', null);
      if (a.objectId === b.objectId && a.terminalId === b.terminalId) return null;
      return this.connect(a.objectId + '.' + a.terminalId, b.objectId + '.' + b.terminalId);
    }
    this.select(hit && hit.object ? hit.object : null);
    return { selected: this.selected ? this.selected.userData.objectId : null };
  };

  Engine.prototype.select = function (obj) {
    this.selected = obj || null;
    if (obj) {
      this._fitOutline(obj, this._outlineHalo);
      this._fitOutline(obj, this._outline);
      this._outlineHalo.visible = true;
      this._outline.visible = true;
      this._outline.userData.t0 = performance.now();
      this.gizmo.attach(obj, obj.userData.def.scalable);
    } else {
      this._outlineHalo.visible = false;
      this._outline.visible = false;
      this.gizmo.detach();
    }
    if (this.hovered === obj) this._setHover(null);
    this._emit('selection', this.selected ? this.selected.userData.objectId : null);
  };

  /* ---------- wires ---------- */

  Engine.prototype._terminalWorld = function (objectId, terminalId) {
    var obj = this.objectById[objectId];
    if (!obj) return null;
    var t = null;
    for (var i = 0; i < (obj.userData.terminals || []).length; i++) {
      if (obj.userData.terminals[i].id === terminalId) t = obj.userData.terminals[i];
    }
    if (!t) return null;
    return obj.localToWorld(t.local.clone());
  };

  Engine.prototype.connect = function (aRef, bRef, color) {
    var pa = String(aRef).split('.');
    var pb = String(bRef).split('.');
    if (pa.length !== 2 || pb.length !== 2) return { error: 'Terminal references look like "resistor_1.a", got "' + aRef + '", "' + bRef + '".' };
    var A = this._terminalWorld(pa[0], pa[1]);
    var B = this._terminalWorld(pb[0], pb[1]);
    if (!A) return { error: 'Unknown terminal "' + aRef + '".' };
    if (!B) return { error: 'Unknown terminal "' + bRef + '".' };
    var id = 'w' + (this.wires.length + 1) + '_' + Math.random().toString(36).slice(2, 6);
    var wire = { id: id, a: { objectId: pa[0], terminalId: pa[1] }, b: { objectId: pb[0], terminalId: pb[1] }, color: color || '#d8b23a' };
    this.wires.push(wire);
    this.wireById[id] = wire;
    this._buildWireMesh(wire);
    this.dirtyWires = true;
    this._pushUndo('wire ' + aRef + '->' + bRef);
    this._emit('change');
    return { wire: wire };
  };

  Engine.prototype.disconnect = function (wireId) {
    var idx = this.wires.findIndex(function (w) { return w.id === wireId; });
    if (idx === -1) return { error: 'No wire "' + wireId + '".' };
    this._removeWireMesh(this.wires[idx], idx);
    this.dirtyWires = true;
    this._pushUndo('unwire');
    this._emit('change');
    return { ok: true };
  };

  Engine.prototype._removeWireMesh = function (wire, idx) {
    if (wire.mesh) { this.scene.remove(wire.mesh); wire.mesh.geometry.dispose(); }
    this.wires.splice(idx, 1);
    delete this.wireById[wire.id];
  };

  Engine.prototype._buildWireMesh = function (wire) {
    var THREE = P.THREE;
    var A = this._terminalWorld(wire.a.objectId, wire.a.terminalId);
    var B = this._terminalWorld(wire.b.objectId, wire.b.terminalId);
    if (!A || !B) return;
    var mid = A.clone().add(B).multiplyScalar(0.5);
    var dist = A.distanceTo(B);
    mid.y -= Math.min(0.12, dist * 0.18) + 0.004;
    var curve = new THREE.QuadraticBezierCurve3(A, mid, B);
    var geo = new THREE.TubeGeometry(curve, Math.max(10, Math.min(28, Math.round(dist * 120))), 0.0022, 6, false);
    if (wire.mesh) { this.scene.remove(wire.mesh); wire.mesh.geometry.dispose(); }
    var mat = new THREE.MeshStandardMaterial({ color: wire.color, roughness: 0.55, metalness: 0.1 });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.userData.wireId = wire.id;
    wire.mesh = mesh;
    this.scene.add(mesh);
  };

  Engine.prototype.listWires = function () {
    return this.wires.map(function (w) {
      return { id: w.id, a: w.a.objectId + '.' + w.a.terminalId, b: w.b.objectId + '.' + w.b.terminalId, color: w.color };
    });
  };

  Engine.prototype.refreshWires = function () {
    for (var i = 0; i < this.wires.length; i++) this._buildWireMesh(this.wires[i]);
    this.dirtyWires = false;
  };

  /* ---------- connectivity: union-find over terminals ---------- */

  Engine.prototype._nets = function () {
    var parent = {};
    function find(x) { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; }
    function union(a, b) { a = find(a); b = find(b); if (a !== b) parent[a] = b; }
    var self = this;
    this.objects.forEach(function (o) {
      (o.userData.terminals || []).forEach(function (t) {
        var key = o.userData.objectId + '.' + t.id;
        if (!(key in parent)) parent[key] = key;
      });
    });
    this.wires.forEach(function (w) {
      var ka = w.a.objectId + '.' + w.a.terminalId;
      var kb = w.b.objectId + '.' + w.b.terminalId;
      if (parent[ka] != null && parent[kb] != null) union(ka, kb);
    });
    var groups = {};
    Object.keys(parent).forEach(function (key) {
      var root = find(key);
      (groups[root] = groups[root] || []).push(key);
    });
    // name each net after its alphabetically-first terminal; ground detection
    var netName = {};
    var netList = [];
    Object.keys(groups).forEach(function (root) {
      var members = groups[root].slice().sort();
      var name = members[0];
      netList.push({ name: name, members: members });
      members.forEach(function (mKey) { netName[mKey] = name; });
    });
    return { nets: netList, netOf: netName };
  };

  /* ---------- netlist building ---------- */

  Engine.prototype.buildNetlist = function () {
    var conn = this._nets();
    var netOf = conn.netOf;
    var comps = [];
    var self = this;
    var groundSet = null;

    function nodeFor(objectId, terminalId) {
      var key = objectId + '.' + terminalId;
      if (netOf[key] == null) return null;
      return netOf[key];
    }

    this.objects.forEach(function (o) {
      var ud = o.userData;
      var sim = ud.sim;
      if (!sim) return; // mechanical / non-electrical: honestly excluded
      var p = ud.params;
      var id = ud.objectId;
      function n(term) { return nodeFor(id, term); }
      function need(nodes) {
        for (var i = 0; i < nodes.length; i++) if (nodes[i] == null) return false;
        return true;
      }
      var T = sim.type;
      if (T === 'resistor' || T === 'lamp' || T === 'motor' || T === 'speaker' || T === 'heater') {
        var nodes = [n('a'), n('b')];
        if (T === 'lamp') nodes = [n('a'), n('b')];
        if (!need(nodes)) return;
        comps.push({ id: id, type: sim.display === 'lamp' ? 'lamp' : (sim.display === 'motor' ? 'motor' : sim.display === 'speaker' ? 'speaker' : sim.display === 'heater' ? 'heater' : 'resistor'), nodes: nodes, r: p[sim.rParam] });
        if (T === 'lamp') comps[comps.length - 1].rCold = p[sim.rParam];
      } else if (T === 'voltage-source') {
        var plusTerm = sim.terminalMap ? sim.terminalMap.plus : (ud.terminals.some(function (t) { return t.id === 'plus'; }) ? 'plus' : '+');
        var minusTerm = sim.terminalMap ? sim.terminalMap.minus : (ud.terminals.some(function (t) { return t.id === 'minus'; }) ? 'minus' : '-');
        var nodesV = [n(plusTerm), n(minusTerm)];
        if (!need(nodesV)) return;
        var c = { id: id, type: 'voltage-source', nodes: nodesV, v: p[sim.vParam] };
        if (sim.rParam && p[sim.rParam] != null) c.internalR = p[sim.rParam];
        if (sim.enableParam) c.enabled = p[sim.enableParam] !== false;
        if (sim.iMaxParam) c.iMax = p[sim.iMaxParam];
        comps.push(c);
      } else if (T === 'ac-source') {
        var on = [n('out'), n('gnd')];
        if (!need(on)) return;
        var ac = { id: id, type: 'ac-source', nodes: on };
        if (sim.waveParam) ac.waveform = p[sim.waveParam];
        if (sim.freqParam) ac.freq = p[sim.freqParam];
        if (sim.ampParam) ac.amp = p[sim.ampParam];
        if (sim.offsetParam) ac.offset = p[sim.offsetParam] || 0;
        if (sim.fixedWave) ac.waveform = sim.fixedWave;
        if (sim.fixedFreq) ac.freq = sim.fixedFreq;
        if (sim.enableParam) ac.enabled = p[sim.enableParam] !== false;
        comps.push(ac);
      } else if (T === 'capacitor') {
        var nc = [n('a'), n('b')];
        if (!need(nc)) return;
        comps.push({ id: id, type: 'capacitor', nodes: nc, c: p[sim.cParam] });
      } else if (T === 'inductor') {
        var nl = [n('a'), n('b')];
        if (!need(nl)) return;
        comps.push({ id: id, type: 'inductor', nodes: nl, l: p[sim.lParam] });
      } else if (T === 'diode' || T === 'zener') {
        var nd = [n('anode'), n('cathode')];
        if (!need(nd)) return;
        var dz = { id: id, type: T, nodes: nd, vf: p[sim.vfParam] };
        if (sim.led) { dz.led = true; dz.iMax = p[sim.iMaxParam]; }
        if (T === 'zener') dz.vz = p[sim.vzParam];
        comps.push(dz);
      } else if (T === 'bjt') {
        var nb = [n('b'), n('c'), n('e')];
        if (!need(nb)) return;
        comps.push({ id: id, type: 'bjt', nodes: nb, polarity: sim.polarity, beta: p.beta, vbe: p.vbeOn });
      } else if (T === 'mosfet') {
        var nm = [n('g'), n('d'), n('s')];
        if (!need(nm)) return;
        comps.push({ id: id, type: 'mosfet', nodes: nm, vto: p.vto, k: p.k });
      } else if (T === 'jfet') {
        var nj = [n('g'), n('d'), n('s')];
        if (!need(nj)) return;
        comps.push({ id: id, type: 'jfet', nodes: nj, vto: p.vto });
      } else if (T === 'opamp') {
        var no = [n('in1+'), n('in1-'), n('out1'), n('v+'), n('v-')];
        if (!need(no)) return;
        comps.push({ id: id, type: 'opamp', nodes: no, av: 1e5, ro: 100, vpos: p.vcc, vneg: p.vee });
      } else if (T === 'regulator') {
        var nr = [n('in'), n('gnd'), n('out')];
        if (!need(nr)) return;
        comps.push({ id: id, type: 'regulator', nodes: nr, vout: p.vout });
      } else if (T === 'switch') {
        var closed;
        if (sim.stateParam && typeof p[sim.stateParam] === 'string') {
          var poles = sim.poles && sim.poles[p[sim.stateParam]];
          if (poles) {
            var ns2 = [n(poles[0]), n(poles[1])];
            if (need(ns2)) comps.push({ id: id, type: 'switch', nodes: ns2, closed: p[sim.stateParam] !== 'open' });
            return;
          }
          closed = p[sim.stateParam] !== 'open';
        } else {
          closed = !!p[sim.stateParam || 'closed'];
        }
        var nsw = [n('a'), n('b')];
        if (nsw[0] == null && sim.poles) { }
        if (!need(nsw)) {
          // toggle switch: use com/no
          nsw = [n('com'), n('no')];
        }
        if (!need(nsw)) return;
        comps.push({ id: id, type: 'switch', nodes: nsw, closed: closed !== false && closed !== 'open' });
      } else if (T === 'potentiometer') {
        var np = [n('a'), n('w'), n('b')];
        if (!need(np)) return;
        comps.push({ id: id, type: 'potentiometer', nodes: np, r: p[sim.rParam], pos: p[sim.posParam] });
      } else if (T === 'transformer') {
        var nt = [n('p1'), n('p2'), n('s1'), n('s2')];
        if (!need(nt)) return;
        comps.push({ id: id, type: 'transformer', nodes: nt, ratio: p[sim.ratioParam] });
      } else if (T === 'fuse') {
        var nf = [n('a'), n('b')];
        if (!need(nf)) return;
        comps.push({ id: id, type: 'fuse', nodes: nf, r: p[sim.rParam], iMax: p[sim.iMaxParam] });
      } else if (T === 'ldr') {
        var nldr = [n('a'), n('b')];
        if (!need(nldr)) return;
        comps.push({ id: id, type: 'ldr', nodes: nldr, rDark: p[sim.darkParam], brightness: p[sim.lightParam] });
      } else if (T === 'thermistor') {
        var nth = [n('a'), n('b')];
        if (!need(nth)) return;
        comps.push({ id: id, type: 'thermistor', nodes: nth, r25: p[sim.r25Param], temperature: p[sim.tempParam] });
      } else if (T === 'meter') {
        var nme = [n('v'), n('com')];
        if (nme[0] == null) nme = [n('plus'), n('minus')];
        if (!need(nme)) return;
        var mode = sim.modeParam ? p[sim.modeParam] : 'V';
        comps.push({ id: id, type: 'meter', nodes: nme, mode: mode, rMeter: mode === 'A' ? 0.01 : 1e7 });
      } else if (T === 'bridge') {
        var b1 = n('ac1'), b2 = n('ac2'), bp = n('plus'), bm = n('minus');
        if (b1 == null || b2 == null || bp == null || bm == null) return;
        var vf = p[sim.vfParam] || 0.8;
        comps.push({ id: id + '_d1', type: 'diode', nodes: [b1, bp], vf: vf });
        comps.push({ id: id + '_d2', type: 'diode', nodes: [b2, bp], vf: vf });
        comps.push({ id: id + '_d3', type: 'diode', nodes: [bm, b1], vf: vf });
        comps.push({ id: id + '_d4', type: 'diode', nodes: [bm, b2], vf: vf });
      } else if (T === 'load') {
        var nld = [n('plus'), n('minus')];
        if (!need(nld)) return;
        comps.push({ id: id, type: 'load', nodes: nld, mode: p.mode, setpoint: p.setpoint, r: p.resistance });
      } else if (T === 'relay') {
        var nry = [n('a'), n('b'), n('com'), n('no')];
        if (!need(nry)) return;
        comps.push({ id: id, type: 'relay', nodes: nry, coilR: 100, pullIn: 3 });
      }
    });

    // A component that is COMPLETELY unwired (every terminal on a singleton
    // net) is not part of the circuit — exclude it instead of reporting it
    // as floating. Partially-wired components stay in and surface honest
    // floating-node diagnostics from the solver.
    var multiNets = {};
    conn.nets.forEach(function (nn) { if (nn.members.length > 1) multiNets[nn.name] = true; });
    comps = comps.filter(function (c) {
      return c.nodes.some(function (nn) { return multiNets[nn]; });
    });

    // ground selection: negative terminal of the first voltage source;
    // if none, the negative terminal of the first diode/LED; else first net.
    var netNames = conn.nets.map(function (nn) { return nn.name; });
    var groundNet = null;
    for (var i = 0; i < comps.length; i++) {
      var c = comps[i];
      if (c.type === 'voltage-source') { groundNet = c.nodes[1]; break; }
    }
    if (groundNet == null) {
      for (var j = 0; j < comps.length; j++) {
        if (comps[j].type === 'ac-source') { groundNet = comps[j].nodes[1]; break; }
      }
    }
    if (groundNet == null && netNames.length) groundNet = netNames[0];
    var gndAlias = 'gnd';
    if (groundNet != null) {
      comps.forEach(function (cc) {
        cc.nodes = cc.nodes.map(function (x) { return x === groundNet ? gndAlias : x; });
      });
    }
    this.lastNetlist = { components: comps, _netNames: netNames, _groundNet: groundNet };
    return this.lastNetlist;
  };

  /* ---------- experiments ---------- */

  Engine.prototype.runExperiment = function (opts) {
    opts = opts || {};
    var netlist = this.buildNetlist();
    if (!netlist.components.length) {
      return { ok: false, error: { code: 'empty', message: 'No electrically sim-able components wired in the scene.', hint: 'Place components and connect terminals with wires (wire mode, or wire.connect in the terminal).' } };
    }
    // internalR support: expand voltage-source internalR into series resistor
    var comps = [];
    netlist.components.forEach(function (c) {
      if (c.type === 'voltage-source' && c.internalR != null) {
        var mid = c.id + '__ri';
        comps.push({ id: c.id, type: 'voltage-source', nodes: [c.nodes[0], mid], v: c.v, enabled: c.enabled });
        comps.push({ id: mid, type: 'resistor', nodes: [mid, c.nodes[1]], r: c.internalR });
      } else comps.push(c);
    });
    var net = { components: comps };
    var C = P.circuit;
    var result;
    var mode = opts.type || this.analysisMode || 'dc';
    if (mode === 'tran') {
      var probes = opts.probes || this._autoProbes(netlist);
      net._probeNames = probes;
      result = C.transient(net, { dt: opts.dt || this.tranDt || 1e-4, tStop: opts.tStop || this.tranStop || 0.05, probes: probes });
      if (result.ok) result._probes = probes;
    } else if (mode === 'ac') {
      result = C.acSweep(net, { fStart: opts.fStart || 10, fStop: opts.fStop || 100000, pointsPerDecade: opts.pointsPerDecade || 10, probe: opts.probe || this.acProbe || null });
    } else {
      result = C.solve(net);
      result._groundNet = netlist._groundNet;
    }
    this.lastResults = result;
    this.lastMode = mode;
    if (result.ok) {
      // transient results carry the final step under .final — displays and
      // needles read that snapshot
      var view = result.analysis === 'tran' ? (result.final || result) : result;
      if (view.branch) this.applyResults(view);
    }
    this._emit('results', result);
    return result;
  };

  Engine.prototype._autoProbes = function (netlist) {
    var probes = ['t'];
    netlist._netNames.forEach(function (nn) { probes.push('v(' + nn + ')'); });
    netlist.components.forEach(function (c) {
      if (c.type !== 'voltage-source' && c.type !== 'ac-source') probes.push('i(' + c.id + ')');
    });
    return probes;
  };

  /* Apply solved values onto live model behaviors. */
  Engine.prototype.applyResults = function (result) {
    var self = this;
    // LEDs & lamps
    this._leds.forEach(function (l) {
      var b = result.branch[l.id];
      var i = b ? Math.abs(b.i || 0) : 0;
      var target = 0;
      var ud = self.objectById[l.id] && self.objectById[l.id].userData;
      var iMax = (ud && ud.params && ud.params.currentMax) || 0.02;
      target = Math.min(3.2, (i / iMax) * 2.2);
      l.target = target;
    });
    // motors
    this._spinners.forEach(function (s) {
      var b = result.branch[s.id];
      var i = b ? Math.abs(b.i || 0) : 0;
      s.rate = Math.min(24, i * 3.2);
    });
    // PSU displays
    this.objects.forEach(function (o) {
      var ud = o.userData;
      var b = result.branch[ud.objectId];
      if (ud.liveV && b && typeof b.v === 'number') ud.liveV.draw(b.v, 'V', 'V SET');
      if (ud.liveA && b && typeof b.i === 'number') ud.liveA.draw(Math.abs(b.i), 'A', 'CURRENT');
      if (ud.liveDisplay && b) {
        var sim = ud.sim;
        if (sim && sim.type === 'meter') {
          var mode = ud.params.mode || 'V';
          if (mode === 'V') ud.liveDisplay.draw(Math.abs(b.v || 0).toFixed(2), 'V', 'DC');
          else if (mode === 'A') ud.liveDisplay.draw(Math.abs(b.i || 0).toFixed(3), 'A', 'DC');
          else ud.liveDisplay.draw('----', '', 'OHM');
        } else if (sim && sim.type === 'load' && typeof b.i === 'number') {
          ud.liveDisplay.draw(Math.abs(b.i).toFixed(3), 'A', 'LOAD');
        }
      }
      // galvanometer / analog needles
      var needle = o.getObjectByName('needle');
      if (needle && b && typeof b.i === 'number') {
        var full = 0.001; // 1 mA full scale for galvanometer-style
        var frac = Math.max(-1, Math.min(1, b.i / full));
        needle.rotation.z = 1.95 - frac * 1.55;
      }
      // relay armature
      var arm = o.getObjectByName('armature');
      if (arm && b && b.pulled != null) arm.rotation.z = b.pulled ? -0.5 : 0;
    });
  };

  /* ---------- animation loop ---------- */

  Engine.prototype._animate = function () {
    if (!this._running) return;
    requestAnimationFrame(this.animate);
    var dt = Math.min(0.05, this._animClock.getDelta());
    if (dt > 0) this.fps = this.fps * 0.9 + (1 / dt) * 0.1;
    var now = performance.now();
    if (this._camAnim) this._camAnimStep(now);
    this._updateCamera(dt);
    this._hoverStep();
    if (this._outline.visible) {
      this._outline.material.opacity = 0.62 + 0.3 * Math.sin((now - (this._outline.userData.t0 || 0)) * 0.004);
    }
    if (this.dirtyWires) this.refreshWires();
    // LED/lamp glow easing
    for (var i = 0; i < this._leds.length; i++) {
      var l = this._leds[i];
      l.value += (l.target - l.value) * Math.min(1, dt * 8);
      for (var m = 0; m < l.mats.length; m++) {
        l.mats[m].emissiveIntensity = 0.25 + l.value;
      }
    }
    // rotors
    for (var s = 0; s < this._spinners.length; s++) {
      var sp = this._spinners[s];
      if (sp.rate) {
        sp.angle += sp.rate * dt;
        sp.mesh.rotation.y = sp.angle;
      }
    }
    // Guided apparatus animations are updated by the same frame clock as the scene.
    if (P.experiments && P.experiments.update) P.experiments.update(this, dt);
    this.gizmo.update(this.camera);
    this.renderer.render(this.scene, this.camera);
  };

  Engine.prototype.setGridVisible = function (v) { this.grid.visible = !!v; };
  Engine.prototype.setShadows = function (v) {
    this.renderer.shadowMap.enabled = !!v;
    this.scene.traverse(function (o) { if (o.material) o.material.needsUpdate = true; });
  };

  Engine.prototype.screenshot = function () {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  };

  /* ---------- undo / redo / persistence ---------- */

  Engine.prototype.serialize = function () {
    var self = this;
    return {
      version: 1,
      counter: this._counter,
      objects: this.objects.map(function (o) {
        return {
          id: o.userData.objectId, model: o.userData.modelId, name: o.userData.name,
          position: [o.position.x, o.position.y, o.position.z],
          rotation: [o.rotation.x, o.rotation.y, o.rotation.z],
          scale: [o.scale.x, o.scale.y, o.scale.z],
          params: JSON.parse(JSON.stringify(o.userData.params))
        };
      }),
      wires: this.wires.map(function (w) {
        return { a: w.a.objectId + '.' + w.a.terminalId, b: w.b.objectId + '.' + w.b.terminalId, color: w.color };
      })
    };
  };

  Engine.prototype.clearScene = function (skipUndo) {
    if (P.experiments && P.experiments.stop) P.experiments.stop(this);
    var self = this;
    this.objects.slice().forEach(function (o) { self.deleteObject(o.userData.objectId); });
    this._counter = {};
    this.wires.slice().forEach(function (w) { self._removeWireMesh(w, 0); });
    if (!skipUndo) { this._pushUndo('clear'); this._emit('change'); }
  };

  Engine.prototype.importJSON = function (data, skipUndo) {
    var self = this;
    this.clearScene(true);
    this._counter = data.counter || {};
    var errors = [];
    (data.objects || []).forEach(function (o) {
      var r = self.addObject(o.model, { id: o.id, name: o.name, position: o.position, rotation: o.rotation, params: o.params });
      if (r.error) errors.push(r.error);
      else {
        var obj = r.object;
        if (o.scale) obj.scale.set(o.scale[0], o.scale[1], o.scale[2]);
      }
    });
    (data.wires || []).forEach(function (w) {
      var r = self.connect(w.a, w.b, w.color);
      if (r.error) errors.push(r.error);
    });
    if (!skipUndo) this._pushUndo('import');
    this._emit('change');
    return { ok: errors.length === 0, errors: errors };
  };

  Engine.prototype.save = function (slot) {
    try {
      localStorage.setItem('nerdlyy.playground.' + (slot || 'default'), JSON.stringify(this.serialize()));
      return { ok: true };
    } catch (e) {
      return { error: 'Save failed: ' + e.message };
    }
  };

  Engine.prototype.load = function (slot) {
    try {
      var raw = localStorage.getItem('nerdlyy.playground.' + (slot || 'default'));
      if (!raw) return { error: 'No saved scene in slot "' + (slot || 'default') + '".' };
      var r = this.importJSON(JSON.parse(raw));
      this._pushUndo('load');
      return r;
    } catch (e) {
      return { error: 'Load failed: ' + e.message };
    }
  };

  Engine.prototype._pushUndo = function (label) {
    this.undoStack.push({ label: label, data: JSON.stringify(this.serialize()) });
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack.length = 0;
  };

  Engine.prototype._restore = function (snap) {
    var data = JSON.parse(snap.data);
    this.importJSON(data, true);
  };

  Engine.prototype.undo = function () {
    if (this.undoStack.length < 2) return { error: 'Nothing to undo.' };
    var cur = this.undoStack.pop();
    this.redoStack.push(cur);
    this._restore(this.undoStack[this.undoStack.length - 1]);
    this._emit('change');
    return { ok: true, label: cur.label };
  };

  Engine.prototype.redo = function () {
    if (!this.redoStack.length) return { error: 'Nothing to redo.' };
    var snap = this.redoStack.pop();
    this.undoStack.push(snap);
    this._restore(snap);
    this._emit('change');
    return { ok: true, label: snap.label };
  };

  /* ---------- measurement helpers (terminal + UI) ---------- */

  Engine.prototype.measure = function (what, a, b) {
    if (!this.lastResults || !this.lastResults.ok) {
      return { error: 'Run the experiment first (experiment.run).' };
    }
    var r = this.lastResults;
    if (what === 'voltage') {
      var va = this._netVoltage(a), vb = b ? this._netVoltage(b) : 0;
      if (va == null) return { error: 'Unknown node/terminal "' + a + '".' };
      return { value: va - (vb || 0), unit: 'V' };
    }
    if (what === 'current') {
      var b2 = r.branch[a];
      if (!b2 || typeof b2.i !== 'number') return { error: 'No current for "' + a + '" (it may not be electrically simulated).' };
      return { value: b2.i, unit: 'A' };
    }
    if (what === 'power') {
      var b3 = r.branch[a];
      if (!b3 || typeof b3.p !== 'number') return { error: 'No power for "' + a + '".' };
      return { value: b3.p, unit: 'W' };
    }
    return { error: 'measure.voltage / measure.current / measure.power.' };
  };

  Engine.prototype._netVoltage = function (ref) {
    var r = this.lastResults;
    var nv = r.nodeVoltages;
    if (Object.prototype.hasOwnProperty.call(nv, ref)) return nv[ref];
    // "obj.term" → net name
    var netlist = this.lastNetlist;
    if (netlist && netlist._netOfCache == null) {
      netlist._netOfCache = this._nets().netOf;
    }
    var key = ref;
    if (netlist && netlist._netOfCache && netlist._netOfCache[key] != null) {
      var nn = netlist._netOfCache[key];
      var groundNet = netlist._groundNet;
      return nn === groundNet ? 0 : (nv[nn] != null ? nv[nn] : 0);
    }
    return null;
  };

  P.Engine = Engine;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
