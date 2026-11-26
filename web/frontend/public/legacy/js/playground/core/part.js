/* Nerdlyy Physics Playground — reusable procedural part builders.
   Every scientific model is assembled from these primitives; all geometry
   is generated at runtime from code. Sizes are in meters.

   Conventions:
   - Shapes are modeled resting on the XZ plane (y = 0 at the base) unless
     the part is inherently centered (springs, discs).
   - PT.mark() registers a connection terminal on a Group: it records the
     exact local position into group.userData.terminalPositions and adds a
     small marker mesh named "term:<id>" used by the editor, the wire
     system and the automated audits. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var TAU = Math.PI * 2;


  /* ---------- geometry helpers ---------- */

  /* Box with rounded horizontal edges (extruded rounded-rect profile).
     The profile is shrunk by the bevel size so the FINAL footprint is
     exactly w x d and the final height is exactly h. */
  function roundedBox(w, h, d, r, bevel) {
    var THREE = P.THREE;
    bevel = bevel != null ? bevel : Math.min(0.004, h * 0.2);
    r = Math.min(r || 0.008, Math.min(w, d) / 2 - bevel - 1e-4);
    var sw = w - 2 * bevel, sd = d - 2 * bevel;
    var shape = new THREE.Shape();
    var x = -sw / 2, z = -sd / 2;
    shape.moveTo(x + r, z);
    shape.lineTo(x + sw - r, z);
    shape.quadraticCurveTo(x + sw, z, x + sw, z + r);
    shape.lineTo(x + sw, z + sd - r);
    shape.quadraticCurveTo(x + sw, z + sd, x + sw - r, z + sd);
    shape.lineTo(x + r, z + sd);
    shape.quadraticCurveTo(x, z + sd, x, z + sd - r);
    shape.lineTo(x, z + r);
    shape.quadraticCurveTo(x, z, x + r, z);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(1e-4, h - 2 * bevel),
      bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: 2, curveSegments: 6
    });
    geo.rotateX(-Math.PI / 2);   // extrusion (+Z, range [-bevel, h-bevel]) becomes height (Y)
    geo.translate(0, bevel, 0);  // shift so the part rests exactly on y = 0
    return geo;
  }
  /* Orientation: THREE.Shape is built in the XY plane (width along X, depth
     along shape-Y), extruded along +Z. rotateX(-PI/2) maps +Z -> +Y so the
     extrusion becomes the box height, and shape-Y becomes the Z depth. */

  /* Helix curve: used by springs, coil windings, threads.
     THREE.Curve is an ES6 class in r149, so subclass with class syntax. */
  function helixCurve(radius, height, coils) {
    var THREE = P.THREE;
    return new (class Helix extends THREE.Curve {
      getPoint(t) {
        var a = TAU * coils * t;
        return new THREE.Vector3(Math.cos(a) * radius, t * height, Math.sin(a) * radius);
      }
    })();
  }

  /* Spring / coil winding: real helical tube along Y. */
  function spring(radius, height, coils, wireR) {
    var THREE = P.THREE;
    return new THREE.TubeGeometry(helixCurve(radius, height, coils), Math.max(48, coils * 10), wireR, 8, false);
  }

  /* Toroidal winding: wire helix wrapped around a torus ring. */
  function toroidWinding(ringR, wireR, turns, ringTubeR) {
    var THREE = P.THREE;
    return new THREE.TubeGeometry(new (class Winding extends THREE.Curve {
      getPoint(t) {
        var a = TAU * t;                       // around the ring
        var b = TAU * turns * t;               // around the wire cross-section
        var rt = ringTubeR != null ? ringTubeR : wireR * 1.6;
        return new THREE.Vector3(
          (ringR + rt * Math.cos(b)) * Math.cos(a),
          rt * Math.sin(b) * 0.9,
          (ringR + rt * Math.cos(b)) * Math.sin(a)
        );
      }
    })(), Math.max(180, turns * 8), wireR, 6, false);
  }

  /* Gear with trapezoidal teeth + center bore. Lies in XY plane, extruded in Z. */
  function gear(r, teeth, thickness, boreR) {
    var THREE = P.THREE;
    var shape = new THREE.Shape();
    var toothH = r * 0.14, toothW = (TAU / teeth) * 0.45;
    for (var i = 0; i < teeth; i++) {
      var a0 = i / teeth * TAU;
      var a1 = a0 + toothW * 0.5, a2 = a0 + toothW, a3 = TAU / teeth;
      var rp = r - toothH * 0.0;
      if (i === 0) shape.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
      var am1 = a0 + toothW * 0.3, am2 = a0 + toothW * 0.7;
      shape.lineTo(Math.cos(am1) * r, Math.sin(am1) * r);
      shape.lineTo(Math.cos(am2) * (r + toothH), Math.sin(am2) * (r + toothH));
      var aw = a0 + TAU / teeth * 0.92;
      shape.lineTo(Math.cos(aw) * (r + toothH), Math.sin(aw) * (r + toothH));
      shape.lineTo(Math.cos(a0 + a3) * r, Math.sin(a0 + a3) * r);
    }
    if (boreR > 0) {
      var hole = new THREE.Path();
      hole.absarc(0, 0, boreR, 0, TAU, true);
      shape.holes.push(hole);
    }
    var geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 4 });
    geo.translate(0, 0, -thickness / 2);
    return geo;
  }

  /* Screw head: cylinder + slot. */
  function screwHead(r, h, slotted) {
    var THREE = P.THREE;
    var g = new THREE.Group();
    var M = P.materials;
    var head = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, h, 14), M.steel());
    g.add(head);
    var slot = new THREE.Mesh(new THREE.BoxGeometry(r * 1.9, h * 0.25, r * 0.28), M.darkSteel());
    if (!slotted) slot.rotation.y = Math.PI / 4;
    slot.position.y = h * 0.42;
    g.add(slot);
    return g;
  }

  /* Knob with pointer mark (rotationally symmetric + indicator). */
  function knob(r, h, markColor) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 28), M.plastic('#23262c', 0.5));
    body.position.y = h / 2;
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.82, r * 0.82, h * 0.22, 28), M.plastic('#33373f', 0.42));
    cap.position.y = h * 0.98;
    var mark = new THREE.Mesh(new THREE.BoxGeometry(r * 0.12, h * 0.06, r * 0.72), M.emissive(markColor || '#f2f2f2', 0.25));
    mark.position.set(0, h * 1.06, r * 0.42);
    g.add(body, cap, mark);
    return g;
  }

  /* Banana socket (recessed jack) + matching plug. colorHex = insulated body. */
  function bananaSocket(colorHex) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.008, 16), M.plastic(colorHex, 0.4));
    var socket = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.012, 12), M.silver());
    socket.position.y = -0.004;
    g.add(ring, socket);
    return g;
  }
  function bananaPlug(colorHex, leadLen) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.0095, 0.03, 14), M.plastic(colorHex, 0.42));
    body.position.y = 0.015;
    var tip = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0035, 0.014, 10), M.brass());
    tip.position.y = 0.037;
    g.add(body, tip);
    if (leadLen > 0) {
      var lead = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, leadLen, 8), M.rubber(colorHex));
      lead.position.y = -leadLen / 2;
      g.add(lead);
    }
    return g;
  }

  /* Binding post: hex base + shaft + threaded cap. */
  function bindingPost(colorHex) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.007, 6), M.plastic(colorHex, 0.4));
    base.position.y = 0.0035;
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 0.028, 10), M.brass());
    shaft.position.y = 0.021;
    var cap = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.006, 18), M.plastic(colorHex, 0.45));
    cap.position.y = 0.034;
    var capSlot = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.002, 0.003), M.darkSteel());
    capSlot.position.y = 0.0365;
    g.add(base, shaft, cap, capSlot);
    return g;
  }

  /* Crocodile (alligator) clip with hinged jaws. */
  function crocClip(colorHex, leadLen) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.026, 12), M.plastic(colorHex, 0.45));
    barrel.position.y = 0.013;
    var jawT = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.004), M.steel());
    jawT.position.set(0, 0.036, 0.0025); jawT.rotation.x = -0.22;
    var jawB = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.024, 0.004), M.steel());
    jawB.position.set(0, 0.036, -0.0025); jawB.rotation.x = 0.22;
    var pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.007, 8), M.steel());
    pivot.rotation.z = Math.PI / 2; pivot.position.y = 0.028;
    g.add(barrel, jawT, jawB, pivot);
    if (leadLen > 0) {
      var lead = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, leadLen, 8), M.rubber(colorHex));
      lead.position.y = -leadLen / 2;
      g.add(lead);
    }
    return g;
  }

  /* Rubber foot. */
  function foot(r) {
    var THREE = P.THREE;
    var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, r * 0.9, 12), P.materials.rubber());
    m.position.y = r * 0.45;
    return m;
  }

  /* Vent grille: rows of dark inset slots (uses small boxes, moderate count). */
  function ventGrid(w, h, rows, cols) {
    var THREE = P.THREE;
    var M = P.materials;
    var g = new THREE.Group();
    var geo = new THREE.BoxGeometry(w / cols * 0.55, 0.002, h / rows * 0.4);
    var mat = M.plastic('#101114', 0.8);
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var m = new THREE.Mesh(geo, mat);
        m.position.set(-w / 2 + (c + 0.5) * w / cols, 0, -h / 2 + (r + 0.5) * h / rows);
        g.add(m);
      }
    }
    return g;
  }

  /* Wire lead between two local points (straight). */
  function lead(a, b, r, mat) {
    var THREE = P.THREE;
    var dir = new THREE.Vector3().subVectors(b, a);
    var len = dir.length();
    var geo = new THREE.CylinderGeometry(r, r, len, 8);
    var m = new THREE.Mesh(geo, mat || P.materials.copperWire());
    m.position.copy(a).addScaledVector(dir, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return m;
  }

  /* Axial component body + leads along X. len = body length. */
  function axialLeads(bodyLen, bodyR, leadLen) {
    var THREE = P.THREE;
    var g = new THREE.Group();
    var M = P.materials;
    var lg = new THREE.CylinderGeometry(bodyR * 0.28, bodyR * 0.28, leadLen, 8);
    var lmat = M.silver();
    var l1 = new THREE.Mesh(lg, lmat);
    l1.rotation.z = Math.PI / 2;
    l1.position.x = -(bodyLen / 2 + leadLen / 2);
    var l2 = new THREE.Mesh(lg, lmat);
    l2.rotation.z = Math.PI / 2;
    l2.position.x = bodyLen / 2 + leadLen / 2;
    g.add(l1, l2);
    return g;
  }

  /* ---------- terminal markers ---------- */

  /* Register a connection point on `group`. Returns marker mesh.
     kind: 'electrical' | 'mechanical' | 'optical' | 'fluid' | 'thermal'
     opts: {polarity:'+'|'-'|'anode'|'cathode'|..., color, visible:false, size} */
  function mark(group, id, kind, x, y, z, opts) {
    var THREE = P.THREE;
    opts = opts || {};
    var ud = group.userData.terminalPositions = group.userData.terminalPositions || {};
    ud[id] = new THREE.Vector3(x, y, z);
    var size = opts.size || 0.006;
    var geo = kind === 'mechanical'
      ? new THREE.OctahedronGeometry(size)
      : new THREE.SphereGeometry(size, 10, 8);
    var color = opts.color || (kind === 'electrical' ? (opts.polarity === '-' ? '#3f7fd6' : opts.polarity === '+' ? '#d64a3f' : '#8a6ff0') : '#f0a63f');
    var mat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, depthTest: false });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.name = 'term:' + id;
    mesh.position.set(x, y, z);
    mesh.visible = !!opts.visible;
    mesh.renderOrder = 20;
    mesh.userData = { terminalId: id, terminalKind: kind, polarity: opts.polarity || null };
    group.add(mesh);
    return mesh;
  }

  /* Named child lookup: first mesh with userData.screen === true. */
  function tag(group, mesh, tag_) {
    mesh.userData[tag_] = true;
    return mesh;
  }

  /* Screen-quad helper: plane carrying a canvas-driven texture (live).
     drawFn(ctx,w,h) must exist; returned object has .update(...args). */
  function liveScreen(w, h, initDraw) {
    var THREE = P.THREE;
    if (!P.textures || typeof document === 'undefined') {
      var dummy = new THREE.Mesh(new THREE.PlaneGeometry(w, h), P.materials.emissive('#0f2a1a', 0.4));
      dummy.userData.screen = true;
      dummy.userData.update = function () {};
      return dummy;
    }
    var canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = Math.max(64, Math.round(512 * h / w));
    var ctx = canvas.getContext('2d');
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    var mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.userData.screen = true;
    mesh.userData.update = function (fn) {
      fn(ctx, canvas.width, canvas.height);
      tex.needsUpdate = true;
    };
    if (initDraw) { initDraw(ctx, canvas.width, canvas.height); tex.needsUpdate = true; }
    return mesh;
  }

  /* Text label plane (static). */
  function textPlate(w, h, lines, opts) {
    var THREE = P.THREE;
    var tex = P.textures.label(lines, opts);
    var mat = tex
      ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.02 })
      : P.materials.plastic('#e8e6df');
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    return m;
  }

  P.part = {
    roundedBox: roundedBox,
    helixCurve: helixCurve,
    spring: spring,
    toroidWinding: toroidWinding,
    gear: gear,
    screwHead: screwHead,
    knob: knob,
    bananaSocket: bananaSocket,
    bananaPlug: bananaPlug,
    bindingPost: bindingPost,
    crocClip: crocClip,
    foot: foot,
    ventGrid: ventGrid,
    lead: lead,
    axialLeads: axialLeads,
    mark: mark,
    tag: tag,
    liveScreen: liveScreen,
    textPlate: textPlate,
    TAU: TAU
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
