/* Nerdlyy — Lens Ray Tracing 3D scene: a thin lens on an optical bench with the
   three principal rays drawn live. Rendering ONLY — every distance comes from
   N.physics.optics.solve via the app; this file just places geometry.

   Geometry convention:
   - Optical axis along +x, rays drawn in the x–y plane at z = 0 (the "paper").
   - Lens at x = 0; object on the left at x = -d_o. Scale: 0.06 units per cm.
   - f > 0 converging (biconvex mesh), f < 0 diverging (biconcave mesh).
   - Ray 1: parallel to axis, refracted through the far focus F' (f > 0) or
     diverging as if from F (f < 0). Ray 2: straight through the centre.
     Ray 3: through the near focus, emerging parallel to the axis.
   - Virtual images: the outgoing rays diverge, so their backward extensions
     (dashed) meet on the object side at the image arrow. */
(function (N) {
  'use strict';

  var S = 0.06;          // scene units per centimetre
  var X_RIGHT = 7.6;     // draw limit right of the lens (units)
  var X_LEFT = -4.6;     // draw limit left of the lens (units)
  var Y_MAX = 4.6;       // draw limit above/below the axis (units)
  var APER = 1.5;        // lens aperture half-height (units) = 25 cm
  var FPS_SLOP = 0.05;   // |d_o - f| below this (cm) counts as "object at f"

  var COL = {
    coral: 0xE14E36,
    ink: 0x172747,
    mint: 0x1E9E7B,
    gold: 0xC7961F,
    glass: 0x9DBFEE,
    axis: 0x8D99AD
  };

  function create(container, opts) {
    opts = opts || {};
    var userTick = opts.onTick || function () {};
    var base = N.labs.lab3d.create(container, { units: 14, ground: false, axes: false, onTick: function (dt) { userTick(dt); } });
    if (!base) return null;
    var THREE = window.THREE;
    var scene = base.scene;
    base.renderer.setClearColor(0xE2EAF5);
    scene.fog = null;
    scene.traverse(function (c) { if (c.isHemisphereLight) c.intensity = 0.62; });
    var api = {};

    /* ---------- static furniture: optical axis ---------- */
    var axisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(X_LEFT, 0, 0), new THREE.Vector3(X_RIGHT, 0, 0)]),
      new THREE.LineBasicMaterial({ color: COL.axis, transparent: true, opacity: 0.9 })
    );
    scene.add(axisLine);
    var axisLabel = base.label('optical axis', '#8D99AD', 3.4);
    axisLabel.position.set(0.6, -0.75, 0);
    scene.add(axisLabel);

    /* ---------- helpers ---------- */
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
    function v3(x, y) { return new THREE.Vector3(x, y, 0); }

    /* ---------- the lens (rebuilt only when convex/concave flips) ---------- */
    var lensGroup = new THREE.Group();
    scene.add(lensGroup);
    var lensKind = null; // 'convex' | 'concave'
    var glassMat = new THREE.MeshStandardMaterial({
      color: COL.glass, transparent: true, opacity: 0.3, roughness: 0.15,
      metalness: 0.05, side: THREE.DoubleSide, depthWrite: false
    });
    var rimMat = new THREE.MeshBasicMaterial({ color: COL.ink, transparent: true, opacity: 0.55 });

    function lensProfile(convex) {
      var pts = [], i, r, y, NPTS = 12;
      if (convex) {
        var T = 0.34; // centre thickness
        for (i = 0; i <= NPTS; i++) {           // back surface: centre -> edge
          r = APER * i / NPTS;
          y = -T / 2 * Math.cos((r / APER) * Math.PI / 2);
          pts.push(new THREE.Vector2(r, y));
        }
        for (i = NPTS; i >= 0; i--) {           // front surface: edge -> centre
          r = APER * i / NPTS;
          y = T / 2 * Math.cos((r / APER) * Math.PI / 2);
          pts.push(new THREE.Vector2(r, y));
        }
      } else {
        var tc = 0.10, te = 0.42;               // centre / edge thickness
        for (i = 0; i <= NPTS; i++) {
          r = APER * i / NPTS;
          y = -(tc / 2 + (te / 2 - tc / 2) * Math.pow(r / APER, 2));
          pts.push(new THREE.Vector2(r, y));
        }
        for (i = NPTS; i >= 0; i--) {
          r = APER * i / NPTS;
          y = tc / 2 + (te / 2 - tc / 2) * Math.pow(r / APER, 2);
          pts.push(new THREE.Vector2(r, y));
        }
      }
      return pts;
    }

    function buildLens(convex) {
      clearGroup(lensGroup);
      lensKind = convex ? 'convex' : 'concave';
      var mesh = new THREE.Mesh(new THREE.LatheGeometry(lensProfile(convex), 40), glassMat);
      mesh.rotation.z = Math.PI / 2;  // lathe axis (y) -> optical axis (x)
      lensGroup.add(mesh);
      // rim ring at the aperture edge so the glass reads against the sky
      var rim = new THREE.Mesh(new THREE.TorusGeometry(APER, 0.02, 8, 48), rimMat);
      rim.rotation.y = Math.PI / 2;
      lensGroup.add(rim);
      var lbl = base.label(convex ? 'convex lens' : 'concave lens', '#5B6B84', 3.0);
      lbl.position.set(0, APER + 0.55, 0);
      lensGroup.add(lbl);
      lensGroup.userData.label = lbl;
    }

    /* ---------- dynamic content: focal points, object, image, rays ---------- */
    var dyn = new THREE.Group();
    scene.add(dyn);
    var toggles = { showRays: true, showFocal: true, showImage: true, labels: true };

    /* unit arrow built from cylinder shaft + cone tip, pointing +y from origin */
    function arrowMesh(height, color, opacity, dashed) {
      var g = new THREE.Group();
      var tipH = Math.min(0.34, Math.max(0.08, height * 0.3));
      var shaftH = Math.max(0.02, height - tipH);
      var r = 0.055;
      if (dashed) {
        var shaft = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([v3(0, 0), v3(0, shaftH)]),
          new THREE.LineDashedMaterial({ color: color, dashSize: 0.12, gapSize: 0.09, transparent: true, opacity: opacity })
        );
        shaft.computeLineDistances();
        g.add(shaft);
      } else {
        var cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(r, r, shaftH, 10),
          new THREE.MeshStandardMaterial({ color: color, roughness: 0.45, transparent: opacity < 1, opacity: opacity })
        );
        cyl.position.y = shaftH / 2;
        g.add(cyl);
      }
      var cone = new THREE.Mesh(
        new THREE.ConeGeometry(r * 2.6, tipH, 12),
        new THREE.MeshStandardMaterial({ color: color, roughness: 0.45, transparent: opacity < 1, opacity: opacity })
      );
      cone.position.y = shaftH + tipH / 2;
      g.add(cone);
      return g;
    }

    /* clip a parametric ray from p along dir to the drawing box; returns end point */
    function rayEnd(p, dir) {
      var tx = Infinity, ty = Infinity;
      if (dir.x > 1e-9) tx = (X_RIGHT - p.x) / dir.x;
      else if (dir.x < -1e-9) tx = (X_LEFT - p.x) / dir.x;
      if (dir.y > 1e-9) ty = (Y_MAX - p.y) / dir.y;
      else if (dir.y < -1e-9) ty = (-Y_MAX - p.y) / dir.y;
      var t = Math.min(tx, ty);
      if (!isFinite(t) || t <= 0) t = 0.001;
      return v3(p.x + dir.x * t, p.y + dir.y * t);
    }

    function lineThrough(points, mat) {
      var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), mat);
      line.computeLineDistances();
      return line;
    }

    function coralMat(dashed, opacity) {
      return dashed
        ? new THREE.LineDashedMaterial({ color: COL.coral, dashSize: 0.16, gapSize: 0.11, transparent: true, opacity: opacity == null ? 0.85 : opacity })
        : new THREE.LineBasicMaterial({ color: COL.coral, transparent: true, opacity: opacity == null ? 1 : opacity });
    }

    /* ---------- main redraw: s = {uCm, fCm, hCm, ...toggles} ---------- */
    api.setState = function (s) {
      var u = s.uCm, f = s.fCm, h = s.hCm;
      toggles.showRays = s.showRays !== false;
      toggles.showFocal = s.showFocal !== false;
      toggles.showImage = s.showImage !== false;
      toggles.labels = s.labels !== false;

      var convex = f > 0;
      if (lensKind !== (convex ? 'convex' : 'concave')) buildLens(convex);
      if (lensGroup.userData.label) lensGroup.userData.label.visible = toggles.labels;

      clearGroup(dyn);
      var xO = -u * S, yO = h * S;
      var fU = f * S;                       // focal length in scene units (signed)
      var atF = convex && Math.abs(u - f) < FPS_SLOP;
      var sol = N.physics.optics.solve(f, u, h);
      api.lastSolution = sol;
      api.state = { uCm: u, fCm: f, hCm: h };

      /* focal points F (object side) and F' (far side); for f < 0 both foci are virtual */
      if (toggles.showFocal) {
        var fpMat = new THREE.MeshBasicMaterial({ color: COL.ink });
        var fpR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), fpMat);
        fpR.position.set(fU, 0, 0);
        dyn.add(fpR);
        var fpL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), fpMat.clone());
        fpL.position.set(-fU, 0, 0);
        dyn.add(fpL);
        if (toggles.labels) {
          var lbR = base.label(convex ? "F′" : 'F (virtual)', '#172747', 1.7);
          lbR.position.set(fU, 0.55, 0);
          dyn.add(lbR);
          var lbL = base.label(convex ? 'F' : "F′ (virtual)", '#172747', 1.7);
          lbL.position.set(-fU, 0.55, 0);
          dyn.add(lbL);
        }
      }

      /* object arrow (mint) */
      var objArrow = arrowMesh(yO, COL.mint, 1, false);
      objArrow.position.set(xO, 0, 0);
      dyn.add(objArrow);
      if (toggles.labels) {
        var objLbl = base.label('object', '#1E9E7B', 2.2);
        objLbl.position.set(xO - 0.25, yO + 0.5, 0);
        dyn.add(objLbl);
      }

      /* image arrow (gold; dashed translucent when virtual; hidden at infinity) */
      if (!sol.infinity && toggles.showImage) {
        var hiU = Math.max(-3.6, Math.min(3.6, sol.hi * S));   // clamp huge near-f images
        var xI = clampX(sol.di * S);
        var img = arrowMesh(Math.abs(hiU), COL.gold, sol.real ? 1 : 0.55, !sol.real);
        if (hiU < 0) img.rotation.z = Math.PI;
        img.position.set(xI, 0, 0);
        dyn.add(img);
        if (toggles.labels) {
          var imgLbl = base.label(sol.real ? 'image' : 'virtual image', '#A87B00', 2.6);
          imgLbl.position.set(xI, Math.abs(hiU) + 0.55, 0);
          dyn.add(imgLbl);
        }
      } else if (sol.infinity) {
        var inf = base.label('Image at infinity — refracted rays leave parallel', '#A87B00', 6.4);
        inf.position.set(2.4, 2.5, 0);
        dyn.add(inf);
      }

      /* ---------- the three principal rays (coral, x-y plane) ---------- */
      var y3raw = null;
      if (toggles.showRays) {
        var O = v3(xO, yO);                       // object tip
        var A = v3(0, yO);                        // ray 1 meets the lens here
        var solidM = coralMat(false), dashedM = coralMat(true);

        // RAY 1 — parallel to the axis, then refracted at the lens
        dyn.add(lineThrough([O, A], solidM));
        if (convex) {
          var dir1 = v3(fU, -yO).normalize();     // through F' on the far side
          dyn.add(lineThrough([A, rayEnd(A, dir1)], solidM));
        } else {
          var dir1c = v3(-fU, yO).normalize();    // leaves as if from the virtual focus
          dyn.add(lineThrough([A, rayEnd(A, dir1c)], solidM));
          dyn.add(lineThrough([A, v3(fU, 0)], dashedM));   // backward extension -> F
        }

        // RAY 2 — straight through the optical centre, undeviated
        dyn.add(lineThrough([O, rayEnd(O, v3(-xO, -yO).normalize())], solidM));

        // RAY 3 — toward the near focus, emerging parallel to the axis
        if (atF) {
          // object sits on F: the construction degenerates — drop to the axis
          // at F and continue parallel to the axis beyond the lens
          dyn.add(lineThrough([O, v3(xO, 0), v3(X_RIGHT, 0)], solidM));
        } else {
          var xF = -fU;                            // near-focus aim point (units)
          var y3raw = yO * (0 - xF) / (xO - xF);
          var y3 = Math.max(-3.4, Math.min(3.4, y3raw));  // keep inside the view
          var B = v3(0, y3);
          dyn.add(lineThrough([O, B], solidM));
          dyn.add(lineThrough([B, v3(X_RIGHT, y3)], solidM));
          if (convex && u < f) {
            // backward extension of the incident ray reaches F on the object side
            dyn.add(lineThrough([O, v3(xF, 0)], dashedM));
          }
        }

        // virtual image: dashed backward extensions meeting at the image tip
        if (!sol.infinity && !sol.real) {
          var T = v3(clampX(sol.di * S), clampY3(sol.hi * S));
          dyn.add(lineThrough([A, T], dashedM));
          dyn.add(lineThrough([v3(0, y3raw == null ? T.y : clampY3(y3raw)), T], dashedM));
        }
      }
    };

    function clampX(x) { return Math.max(-3.9, Math.min(X_RIGHT - 0.5, x)); }
    function clampY3(y) { return Math.max(-3.4, Math.min(3.4, y)); }

    /* ---------- camera presets ---------- */
    api.cameraPreset = function (mode) {
      if (mode === 'top') base.setOrbit(Math.PI / 2, 0.13, 11.5, [0.6, 0, 0]);
      else if (mode === 'front') base.setOrbit(Math.PI / 2, Math.PI / 2, 9.5, [0.6, 0.5, 0]);
      else base.setOrbit(0.92, 1.22, 11.0, [0.6, 0.4, 0]);   // free / reset
    };

    api.scene = scene;
    api.base = base;
    return api;
  }

  N.labs = N.labs || {};
  N.labs.lens3dScene = { create: create };
})(window.NERDLYY = window.NERDLYY || {});
