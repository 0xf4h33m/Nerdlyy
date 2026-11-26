/* Nerdlyy Physics Playground — transform gizmo.
   Professional in-scene manipulator: translate arrows + plane handles,
   rotate rings, scale handles. Constant screen size, hover/active feedback,
   numeric snapping with visible values. Pure Three.js, no addons. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var AXIS_COLORS = { x: 0xe8574f, y: 0x7ac74f, z: 0x4f8fe8 };
  var AXIS_COLORS_ACTIVE = { x: 0xff887f, y: 0xb2f288, z: 0x8ab8ff };
  var CENTER_COLOR = 0xd8dbe0;

  function Gizmo(camera, domElement, opts) {
    opts = opts || {};
    var THREE = P.THREE;
    this.camera = camera;
    this.dom = domElement;
    this.object = null;
    this.mode = 'translate';        // 'translate' | 'rotate' | 'scale'
    this.enabled = true;
    this.snapTranslate = 0;         // meters (0 = off)
    this.snapRotateDeg = 0;         // degrees (0 = off)
    this.snapScale = 0;             // 0 = off
    this.space = 'world';
    this.dragging = false;
    this.hoverAxis = null;
    this.activeAxis = null;
    this.onDragStart = null;
    this.onDrag = null;
    this.onDragEnd = null;
    this.onSnapValue = null;        // (text) => void — UI feedback

    var gizmo = this._group = new THREE.Group();
    gizmo.renderOrder = 999;
    gizmo.visible = false;   // hidden until an object is attached
    gizmo.userData.isGizmo = true;
    this._pickMeshes = [];
    this._buildTranslate();
    this._buildRotate();
    this._buildScale();
    this._syncModeVisibility();

    this._ray = new THREE.Raycaster();
    this._ray.params.Points = { threshold: 0.01 };
    this._pointerNDC = new THREE.Vector2();
    this._dragPlane = new THREE.Plane();
    this._startWorld = new THREE.Vector3();
    this._startPos = new THREE.Vector3();
    this._startRot = new THREE.Euler();
    this._startScale = new THREE.Vector3();
    this._axisDir = new THREE.Vector3();
    this._lastAngle = 0;
    this._lastSnapText = '';

    this._onPointerDown = this._pointerDown.bind(this);
    this._onPointerMove = this._pointerMove.bind(this);
    this._onPointerUp = this._pointerUp.bind(this);
    domElement.addEventListener('pointerdown', this._onPointerDown);
    domElement.addEventListener('pointermove', this._onPointerMove);
    domElement.addEventListener('pointerup', this._onPointerUp);
    domElement.addEventListener('pointerleave', this._onPointerUp);
  }

  Gizmo.prototype.dispose = function () {
    this.dom.removeEventListener('pointerdown', this._onPointerDown);
    this.dom.removeEventListener('pointermove', this._onPointerMove);
    this.dom.removeEventListener('pointerup', this._onPointerUp);
    this.dom.removeEventListener('pointerleave', this._onPointerUp);
  };

  /* ---------- construction ---------- */

  Gizmo.prototype._mat = function (color, opacity) {
    return new (P.THREE.MeshBasicMaterial)({ color: color, transparent: true, opacity: opacity != null ? opacity : 0.95, depthTest: false });
  };

  Gizmo.prototype._reg = function (mesh, axis, role) {
    mesh.userData.gizmo = { axis: axis, role: role };
    mesh.renderOrder = 999;
    this._pickMeshes.push(mesh);
    this._group.add(mesh);
    return mesh;
  };

  Gizmo.prototype._buildTranslate = function () {
    var THREE = P.THREE;
    var L = 0.55, coneL = 0.14, coneR = 0.055;
    this._tHandles = { x: [], y: [], z: [] };
    var dirs = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    var self = this;
    Object.keys(dirs).forEach(function (ax) {
      var d = dirs[ax];
      var dir = new THREE.Vector3(d[0], d[1], d[2]);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, L, 10), self._mat(AXIS_COLORS[ax]));
      shaft.position.copy(dir).multiplyScalar(L / 2 + 0.05);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(coneR, coneL, 12), self._mat(AXIS_COLORS[ax]));
      cone.position.copy(dir).multiplyScalar(L + 0.05 + coneL / 2);
      cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      self._reg(shaft, ax, 'axis');
      self._reg(cone, ax, 'axis');
      self._tHandles[ax].push(shaft, cone);
    });
    // plane handles (small quads at axis tips)
    var pq = 0.09;
    this._planeXY = this._reg(new THREE.Mesh(new THREE.PlaneGeometry(pq, pq), this._mat(AXIS_COLORS.z, 0.35)), 'xy', 'plane');
    this._planeXY.position.set(pq * 0.9, pq * 0.9, 0);
    this._planeYZ = this._reg(new THREE.Mesh(new THREE.PlaneGeometry(pq, pq), this._mat(AXIS_COLORS.x, 0.35)), 'yz', 'plane');
    this._planeYZ.rotation.y = Math.PI / 2;
    this._planeYZ.position.set(0, pq * 0.9, pq * 0.9);
    this._planeXZ = this._reg(new THREE.Mesh(new THREE.PlaneGeometry(pq, pq), this._mat(AXIS_COLORS.y, 0.35)), 'xz', 'plane');
    this._planeXZ.rotation.x = -Math.PI / 2;
    this._planeXZ.position.set(pq * 0.9, 0, pq * 0.9);
    // center free-move sphere
    this._center = this._reg(new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), this._mat(CENTER_COLOR, 0.85)), 'xyz', 'center');
  };

  Gizmo.prototype._buildRotate = function () {
    var THREE = P.THREE;
    var R = 0.62, T = 0.012;
    this._rHandles = { x: [], y: [], z: [] };
    var self = this;
    // rings lie in the plane perpendicular to their axis
    var rings = {
      x: { rot: [0, Math.PI / 2, 0] },
      y: { rot: [Math.PI / 2, 0, 0] },
      z: { rot: [0, 0, 0] }
    };
    Object.keys(rings).forEach(function (ax) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(R, T, 8, 48), self._mat(AXIS_COLORS[ax], 0.55));
      ring.rotation.set(rings[ax].rot[0], rings[ax].rot[1], rings[ax].rot[2]);
      self._reg(ring, ax, 'ring');
      self._rHandles[ax].push(ring);
    });
    // screen-space outer ring
    this._screenRing = this._reg(new THREE.Mesh(new THREE.TorusGeometry(R + 0.1, 0.006, 6, 48), this._mat(CENTER_COLOR, 0.4)), 'screen', 'ring');
  };

  Gizmo.prototype._buildScale = function () {
    var THREE = P.THREE;
    var L = 0.55;
    this._sHandles = { x: [], y: [], z: [] };
    var dirs = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
    var self = this;
    Object.keys(dirs).forEach(function (ax) {
      var d = dirs[ax];
      var dir = new THREE.Vector3(d[0], d[1], d[2]);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, L, 8), self._mat(AXIS_COLORS[ax], 0.7));
      shaft.position.copy(dir).multiplyScalar(L / 2 + 0.05);
      shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      var cube = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), self._mat(AXIS_COLORS[ax]));
      cube.position.copy(dir).multiplyScalar(L + 0.05);
      self._reg(shaft, ax, 'axisS');
      self._reg(cube, ax, 'cube');
      self._sHandles[ax].push(shaft, cube);
    });
    this._scaleCenter = this._reg(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), this._mat(CENTER_COLOR, 0.85)), 'xyz', 'cubeCenter');
  };

  Gizmo.prototype._syncModeVisibility = function () {
    var m = this.mode;
    var showT = m === 'translate', showR = m === 'rotate', showS = m === 'scale';
    // Physics-bench placement is constrained to X/Z; hide handles that could lift parts into air.
    if (this._planeXY) this._planeXY.visible = false;
    if (this._planeYZ) this._planeYZ.visible = false;
    if (this._planeXZ) this._planeXZ.visible = showT;
    if (this._center) this._center.visible = showT;
    Object.keys(this._tHandles).forEach(function (ax) {
      this._tHandles[ax].forEach(function (o) { o.visible = showT && ax !== 'y'; });
    }, this);
    Object.keys(this._rHandles).forEach(function (ax) {
      this._rHandles[ax].forEach(function (o) { o.visible = showR; });
    }, this);
    if (this._screenRing) this._screenRing.visible = showR;
    Object.keys(this._sHandles).forEach(function (ax) {
      this._sHandles[ax].forEach(function (o) { o.visible = showS && this.scaleAllowed; });
    }, this);
    if (this._scaleCenter) this._scaleCenter.visible = showS && !!this.scaleAllowed;
  };

  /* ---------- attach ---------- */

  Gizmo.prototype.attach = function (object, scaleAllowed) {
    this.object = object;
    this.scaleAllowed = scaleAllowed !== false;
    this._group.visible = !!object;
    this._syncModeVisibility();
    this.updateMatrixWorld();
  };

  Gizmo.prototype.detach = function () {
    this.object = null;
    this._group.visible = false;
  };

  Gizmo.prototype.setMode = function (m) {
    this.mode = m;
    this._syncModeVisibility();
  };

  Gizmo.prototype.updateMatrixWorld = function () {
    if (this.object) {
      this._group.position.copy(this.object.position);
      this._group.quaternion.copy(this.object.quaternion);
      if (this.mode !== 'scale') {
        // orientation: world-aligned for translate, object-aligned for rotate
        if (this.space === 'world' || this.mode === 'translate') this._group.quaternion.identity();
      }
    }
    this._group.updateMatrixWorld(true);
  };

  Gizmo.prototype.update = function (camera) {
    // constant screen size: scale gizmo by distance
    if (!this.object) return;
    var d = camera.position.distanceTo(this._group.position);
    var s = Math.max(0.4, d * 0.16);
    this._group.scale.setScalar(s);
    this.updateMatrixWorld();
  };

  /* ---------- picking + dragging ---------- */

  Gizmo.prototype._setPointer = function (ev) {
    var rect = this.dom.getBoundingClientRect();
    this._pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this._pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this._ray.setFromCamera(this._pointerNDC, this.camera);
  };

  Gizmo.prototype._pick = function () {
    var hits = this._ray.intersectObjects(this._pickMeshes, false);
    for (var i = 0; i < hits.length; i++) {
      if (hits[i].object.visible) return hits[i].object;
    }
    return null;
  };

  Gizmo.prototype._axisVector = function (ax) {
    var THREE = P.THREE;
    if (ax === 'x') return new THREE.Vector3(1, 0, 0);
    if (ax === 'y') return new THREE.Vector3(0, 1, 0);
    if (ax === 'z') return new THREE.Vector3(0, 0, 1);
    return new THREE.Vector3(0, 1, 0);
  };

  Gizmo.prototype._pointerDown = function (ev) {
    if (!this.enabled || !this.object || ev.button !== 0) return;
    this._setPointer(ev);
    var hit = this._pick();
    if (!hit) return;
    ev.stopPropagation();
    var info = hit.userData.gizmo;
    this.activeAxis = info.axis;
    this.dragging = true;
    this.dom.style.cursor = 'grabbing';
    this._highlight(info.axis, true);
    var obj = this.object;
    this._startPos.copy(obj.position);
    this._startRot.copy(obj.rotation);
    this._startScale.copy(obj.scale);
    this._startWorld = obj.position.clone();
    this._lastAngle = 0;
    // drag setup per role
    if (info.role === 'axis' || info.role === 'axisS') {
      var axv = this._axisVector(info.axis);
      if (this.mode === 'rotate') {
        axv = axv.applyQuaternion(this._group.quaternion);
      } else {
        // world-aligned axes for translate/scale (gizmo group is world-aligned)
        axv = axv.applyQuaternion(this._group.quaternion);
      }
      this._axisDir = axv.normalize();
      // TransformControls-style: use the camera-facing plane through the
      // object and project the in-plane drag onto the axis. Intuitive for
      // every camera angle except exact edge-on (same tradeoff as TC).
      this._dragPlane.setFromNormalAndCoplanarPoint(
        this._ray.ray.direction.clone().negate(), obj.position);
      this._startHit = this._rayRayPlane();
    } else if (info.role === 'plane') {
      var n = new (P.THREE.Vector3)();
      if (info.axis === 'xy') n.set(0, 0, 1);
      else if (info.axis === 'yz') n.set(1, 0, 0);
      else n.set(0, 1, 0);
      n.applyQuaternion(this._group.quaternion);
      this._dragPlane.setFromNormalAndCoplanarPoint(n, obj.position);
      this._startHit = this._rayRayPlane();
    } else if (info.role === 'center') {
      this._dragPlane.setFromNormalAndCoplanarPoint(
        this._ray.ray.direction.clone().negate(), obj.position);
      this._startHit = this._rayRayPlane();
    } else if (info.role === 'cubeCenter') {
      this._dragPlane.setFromNormalAndCoplanarPoint(
        this._ray.ray.direction.clone().negate(), obj.position);
      this._startHit = this._rayRayPlane();
    } else if (info.role === 'ring') {
      this._rotateCenter = obj.position.clone();
      this._rotateNormal = this._axisVector(info.axis).applyQuaternion(this._group.quaternion);
      if (info.axis === 'screen') {
        this._rotateNormal = this._ray.ray.direction.clone().negate();
      }
      this._startVec = this._rayDirOnPlane(this._rotateCenter, this._rotateNormal);
      this._startObjAngle = 0;
      this._accumAngle = 0;
    }
    if (this.onDragStart) this.onDragStart(this.mode, info.axis);
  };

  Gizmo.prototype._rayRayPlane = function () {
    var pt = new (P.THREE.Vector3)();
    return this._ray.ray.intersectPlane(this._dragPlane, pt) ? pt : null;
  };

  Gizmo.prototype._rayDirOnPlane = function (center, normal) {
    var plane = new (P.THREE.Plane)().setFromNormalAndCoplanarPoint(normal, center);
    var pt = new (P.THREE.Vector3)();
    if (!this._ray.ray.intersectPlane(plane, pt)) return null;
    return pt.sub(center).normalize();
  };

  Gizmo.prototype._snap = function (v, step) {
    if (!step) return v;
    return Math.round(v / step) * step;
  };

  Gizmo.prototype._showSnap = function (text) {
    if (text !== this._lastSnapText) {
      this._lastSnapText = text;
      if (this.onSnapValue) this.onSnapValue(text);
    }
  };

  Gizmo.prototype._pointerMove = function (ev) {
    if (!this.enabled || !this.object) return;
    this._setPointer(ev);
    if (!this.dragging) {
      var hit = this._pick();
      var ax = hit ? hit.userData.gizmo.axis : null;
      if (ax !== this.hoverAxis) {
        this.hoverAxis = ax;
        this._highlight(ax, false);
        this.dom.style.cursor = ax ? 'grab' : '';
      }
      return;
    }
    ev.stopPropagation();
    var obj = this.object;
    var info = { axis: this.activeAxis };
    var THREE = P.THREE;

    if (this.mode === 'translate') {
      if (this.activeAxis === 'xyz') {
        // free move on camera plane
        var pt = this._rayRayPlane();
        if (pt && this._startHit) {
          var d = pt.clone().sub(this._startHit);
          var np = this._startPos.clone().add(d);
          np.y = this._startPos.y;
          if (this.snapTranslate) {
            np.x = this._snap(np.x, this.snapTranslate);
            np.z = this._snap(np.z, this.snapTranslate);
          }
          obj.position.copy(np);
          this._showSnap(np.x.toFixed(2) + ', ' + np.y.toFixed(2) + ', ' + np.z.toFixed(2));
        }
      } else if (this.activeAxis.length === 2) {
        // plane handle
        var pt2 = this._rayRayPlane();
        if (pt2 && this._startHit) {
          var d2 = pt2.clone().sub(this._startHit);
          var np2 = this._startPos.clone().add(d2);
          if (this.activeAxis === 'xz') np2.y = this._startPos.y;
          if (this.activeAxis === 'xy') np2.z = this._startPos.z;
          if (this.activeAxis === 'yz') np2.x = this._startPos.x;
          if (this.snapTranslate) {
            np2.x = this._snap(np2.x, this.snapTranslate);
            np2.y = this._snap(np2.y, this.snapTranslate);
            np2.z = this._snap(np2.z, this.snapTranslate);
          }
          obj.position.copy(np2);
          this._showSnap(np2.x.toFixed(2) + ', ' + np2.y.toFixed(2) + ', ' + np2.z.toFixed(2));
        }
      } else {
        // single axis: slide the ray across the axis-containing plane and
        // project the movement onto the axis
        var pt4 = this._rayRayPlane();
        if (pt4 && this._startHit) {
          var delta4 = pt4.clone().sub(this._startHit);
          var np3 = this._startPos.clone();
          var amount = delta4.dot(this._axisDir);
          if (this.snapTranslate) amount = this._snap(amount, this.snapTranslate);
          np3.addScaledVector(this._axisDir, amount);
          obj.position.copy(np3);
          this._showSnap(amount.toFixed(2) + ' m along ' + this.activeAxis.toUpperCase());
        }
      }
    } else if (this.mode === 'rotate') {
      var dirNow = this._rayDirOnPlane(this._rotateCenter, this._rotateNormal);
      if (dirNow && this._startVec) {
        var ang = this._signedAngle(this._startVec, dirNow, this._rotateNormal);
        var total = this._accumAngle + ang;
        var deg = total * 180 / Math.PI;
        if (this.snapRotateDeg) deg = this._snap(deg, this.snapRotateDeg);
        this._showSnap(deg.toFixed(1) + '° around ' + this.activeAxis.toUpperCase());
        // apply: rotation around the gizmo axis relative to start rotation
        var q = new THREE.Quaternion().setFromAxisAngle(this._rotateNormal, this._snap(deg, this.snapRotateDeg) * Math.PI / 180);
        var startQ = new THREE.Quaternion().setFromEuler(this._startRot);
        var newQ = q.multiply(startQ);
        obj.quaternion.copy(newQ);
        obj.rotation.setFromQuaternion(obj.quaternion);
      }
    } else if (this.mode === 'scale') {
      if (this.activeAxis === 'xyz') {
        var pt3 = this._rayRayPlane();
        if (pt3 && this._startHit) {
          var f = 1 + (pt3.y - this._startHit.y) * 2;
          f = Math.max(0.05, f);
          if (this.snapScale) f = this._snap(f, this.snapScale);
          obj.scale.setScalar(f);
          this._showSnap('uniform ×' + f.toFixed(2));
        }
      } else {
        var pt5 = this._rayRayPlane();
        if (pt5 && this._startHit) {
          var amount5 = pt5.clone().sub(this._startHit).dot(this._axisDir);
          var f2 = Math.max(0.05, 1 + amount5 / (0.55 * this._group.scale.x));
          if (this.snapScale) f2 = this._snap(f2, this.snapScale);
          var comp = this.activeAxis;
          obj.scale[comp] = this._startScale[comp] * f2;
          this._showSnap(comp.toUpperCase() + ' ×' + f2.toFixed(2));
        }
      }
    }
    this.updateMatrixWorld();
    if (this.onDrag) this.onDrag(this.mode, this.activeAxis);
  };

  Gizmo.prototype._pointerUp = function (ev) {
    if (!this.dragging) return;
    this.dragging = false;
    this.dom.style.cursor = '';
    this._highlight(null, false);
    if (this.onDragEnd) this.onDragEnd(this.mode, this.activeAxis);
    this.activeAxis = null;
    this._showSnap('');
  };

  Gizmo.prototype._closestPointOnAxis = function (linePoint, lineDir) {
    // closest point between camera ray and the axis line
    var ro = this._ray.ray.origin, rd = this._ray.ray.direction;
    var a = lineDir.dot(lineDir);
    var b = lineDir.dot(rd);
    var c = rd.dot(rd);
    var d = lineDir.dot(ro.clone().sub(linePoint).negate()); // (ro - p)·u? compute properly
    var w0 = ro.clone().sub(linePoint);
    var b2 = lineDir.dot(w0);
    var c2 = rd.dot(w0);
    var denom = a * c - b * b;
    if (Math.abs(denom) < 1e-8) return null;
    var sc = (b * c2 - c * b2) / denom;
    return linePoint.clone().addScaledVector(lineDir, sc);
  };

  Gizmo.prototype._signedAngle = function (v1, v2, normal) {
    var cross = new (P.THREE.Vector3)().crossVectors(v1, v2);
    var sign = cross.dot(normal) >= 0 ? 1 : -1;
    var clampedDot = Math.max(-1, Math.min(1, v1.dot(v2)));
    return sign * Math.acos(clampedDot);
  };

  Gizmo.prototype._highlight = function (ax, dragging) {
    var self = this;
    function paint(handles, roleColors) {
      Object.keys(handles).forEach(function (k) {
        handles[k].forEach(function (mesh) {
          var active = ax === k && (dragging || self.hoverAxis === k);
          var base = roleColors[k];
          mesh.material.color.setHex(active ? AXIS_COLORS_ACTIVE[k] : base);
          if (mesh.material.opacity < 0.9 && !active) mesh.material.opacity = ax === k ? 0.7 : 0.35;
          else if (mesh.material.opacity <= 0.7) mesh.material.opacity = active ? 0.95 : 0.35;
        });
      });
    }
    paint(this._tHandles, AXIS_COLORS);
    paint(this._rHandles, AXIS_COLORS);
    paint(this._sHandles, AXIS_COLORS);
  };

  /* Attach the gizmo group to a scene. */
  Gizmo.prototype.addTo = function (scene) {
    scene.add(this._group);
  };

  P.Gizmo = Gizmo;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
