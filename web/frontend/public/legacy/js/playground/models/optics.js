/* Nerdlyy Physics Playground — Optics model factories.
   Lenses are true surfaces of revolution (LatheGeometry spherical caps,
   never flat discs), mirrors are curved shells with painted backing,
   prisms are extruded optical-glass profiles on the real glass material.
   Optical-axis elements (lenses, mirrors, prisms, slits, grating,
   polarizer) are separate named groups centered on a horizontal axis
   (beam along +X) so the editor can line them up on the bench.
   Sizes in meters; every model rests on y = 0. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;

  /* ---------- local helpers ---------- */

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }
  function cyl(rTop, rBot, h, seg) { return new (P.THREE.CylinderGeometry)(rTop, rBot, h, seg || 16); }
  function box(w, h, d) { return new (P.THREE.BoxGeometry)(w, h, d); }

  /* Cast foot + slim post mount for standalone optics. topY = post collar top. */
  function standMount(g, topY, footW, footD, postR) {
    g.add(mesh(PT.roundedBox(footW, 0.009, footD, 0.0035, 0.0012), M.metal('#2c2f34', 0.5), 0, 0, 0));
    var h = Math.max(0.004, topY - 0.009);
    g.add(mesh(cyl(postR, postR * 1.2, h, 14), M.metal('#3a3e45', 0.45), 0, 0.009 + h / 2, 0));
    g.add(mesh(cyl(postR * 1.7, postR * 1.7, 0.006, 14), M.darkSteel(), 0, topY - 0.001, 0));
  }

  /* Optional engraved label on the stand post (texture is null-safe). */
  function standLabel(g, y, text) {
    var m = PT.textPlate(0.05, 0.012, [{ t: text, size: 0.55, color: '#dfe3e8' }], { bg: '#2c2f34', w: 256, h: 64 });
    m.position.set(0.0, y, 0.0);
    m.rotation.y = 0;
    g.add(m);
    return m;
  }

  /* ---------- lens surfaces of revolution ---------- */

  /* Spherical sag of a cap of radius Rc over aperture radius a. */
  function capSag(Rc, a) { return Rc - Math.sqrt(Rc * Rc - a * a); }

  /* Lathe profile for biconvex / plano-convex lenses (axis = Y pre-rotation).
     edgeHalf: half thickness at the rim. */
  function lensGeoConvex(kind, a, Rc, edgeHalf) {
    var THREE = P.THREE, pts = [], i, r, N = 14;
    for (i = 0; i <= N; i++) {           // bottom face, center -> rim
      r = a * i / N;
      var yb = kind === 'planoconvex' ? -edgeHalf : -(edgeHalf + capSag(Rc, a) - capSag(Rc, r));
      if (kind === 'biconvex') yb = -(edgeHalf + (Math.sqrt(Rc * Rc - r * r) - Math.sqrt(Rc * Rc - a * a)));
      pts.push(new THREE.Vector2(r, yb));
    }
    pts.push(new THREE.Vector2(a, edgeHalf)); // cylindrical rim
    for (i = N; i >= 0; i--) {           // top face, rim -> center
      r = a * i / N;
      pts.push(new THREE.Vector2(r, edgeHalf + (Math.sqrt(Rc * Rc - r * r) - Math.sqrt(Rc * Rc - a * a))));
    }
    var geo = new THREE.LatheGeometry(pts, 44);
    geo.rotateZ(-Math.PI / 2);           // lathe axis Y -> optical axis X
    return geo;
  }

  /* Biconcave: thin center (centerHalf), thick rim (centerHalf + sag). */
  function lensGeoConcave(a, Rc, centerHalf) {
    var THREE = P.THREE, pts = [], i, r, N = 14;
    var sag = capSag(Rc, a);
    for (i = 0; i <= N; i++) {           // bottom, center -> rim
      r = a * i / N;
      var s = Math.sqrt(Rc * Rc - r * r) - Math.sqrt(Rc * Rc - a * a);
      pts.push(new THREE.Vector2(r, -(centerHalf + sag - s)));
    }
    pts.push(new THREE.Vector2(a, centerHalf + sag));
    for (i = N; i >= 0; i--) {           // top, rim -> center
      r = a * i / N;
      var s2 = Math.sqrt(Rc * Rc - r * r) - Math.sqrt(Rc * Rc - a * a);
      pts.push(new THREE.Vector2(r, centerHalf + sag - s2));
    }
    var geo = new THREE.LatheGeometry(pts, 44);
    geo.rotateZ(-Math.PI / 2);
    return geo;
  }

  /* Standalone lens on a stand: named group 'lens' centered on the axis. */
  function lensModel(kind, o) {
    o = o || {};
    var g = G();
    var dia = o.diameter || 0.048;
    var a = dia / 2;
    var Rc = a * 2.2;
    var axisY = 0.095;
    var el = G(); el.name = 'lens'; el.position.set(0, axisY, 0);
    var geo = kind === 'biconcave'
      ? lensGeoConcave(a, Rc, 0.0012)
      : lensGeoConvex(kind, a, Rc, 0.0015);
    el.add(mesh(geo, M.opticalGlass(), 0, 0, 0));
    var ring = mesh(new (P.THREE.TorusGeometry)(a + 0.0012, 0.0035, 10, 40), M.metal('#2e3238', 0.5), 0, 0, 0);
    ring.rotation.y = Math.PI / 2;
    el.add(ring);
    var stubLen = a + 0.0047;            // ring stem down to the post collar
    el.add(mesh(cyl(0.005, 0.006, stubLen, 12), M.metal('#3a3e45', 0.45), 0, -stubLen / 2, 0));
    g.add(el);
    standMount(g, axisY - stubLen, 0.075, 0.055, 0.005);
    return g;
  }

  /* ---------- curved mirror shells (face + painted backing) ---------- */

  /* Mirror dish opening toward +Y before rotation; t = glass thickness. */
  function mirrorShell(aperture, Rc, t, faceInner) {
    var THREE = P.THREE, NA = 9, i, th, thMax = Math.asin(aperture / Rc);
    var inner = [], outer = [];
    for (i = 0; i <= NA; i++) {
      th = thMax * i / NA;
      inner.push(new THREE.Vector2(Rc * Math.sin(th), Rc * (1 - Math.cos(th))));
      outer.push(new THREE.Vector2((Rc + t) * Math.sin(th), (Rc + t) * (1 - Math.cos(th)) - t));
    }
    var facePts = inner.slice();
    var backPts = [inner[NA]].concat(outer.slice().reverse());
    backPts.push(new THREE.Vector2(0, 0)); // close across the vertex face
    var faceMat = faceInner ? M.mirror() : M.paint('#23262b');
    var backMat = faceInner ? M.paint('#23262b') : M.mirror();
    var face = new THREE.LatheGeometry(facePts, 44);
    var back = new THREE.LatheGeometry(backPts, 44);
    face.translate(0, t, 0);
    back.translate(0, t, 0);
    return { face: face, back: back, faceMat: faceMat, backMat: backMat };
  }

  /* Curved mirror on a stand: named group 'mirror' centered on the axis.
     dir = +1 -> concave opens toward +X; dir = -1 -> convex dome toward +X. */
  function curvedMirrorModel(dir) {
    var g = G();
    var a = 0.032, Rc = 0.11, t = 0.006;
    var axisY = 0.09;
    var el = G(); el.name = 'mirror'; el.position.set(0, axisY, 0);
    var sh = mirrorShell(a, Rc, t, dir > 0);
    var rot = dir > 0 ? -Math.PI / 2 : Math.PI / 2;   // dish +Y -> +/-X
    var face = mesh(sh.face, sh.faceMat); face.geometry.rotateZ(rot);
    var back = mesh(sh.back, sh.backMat); back.geometry.rotateZ(rot);
    el.add(face, back);
    var rimR = a + 0.0015;
    var ring = mesh(new (P.THREE.TorusGeometry)(rimR, 0.0032, 10, 36), M.metal('#2e3238', 0.5), 0, 0, 0);
    ring.rotation.y = Math.PI / 2;
    el.add(ring);
    var stubLen = rimR + 0.0047;
    el.add(mesh(cyl(0.005, 0.006, stubLen, 12), M.metal('#3a3e45', 0.45), 0, -stubLen / 2, 0));
    g.add(el);
    standMount(g, axisY - stubLen, 0.075, 0.055, 0.005);
    return g;
  }

  /* ---------- registrations ---------- */

  R.register({
    id: 'convex-lens', name: 'Convex lens (biconvex)', category: 'optics',
    description: 'Biconvex demo lens as a true surface of revolution: two spherical caps of optical glass in a ring mount on a cast stand.',
    tags: ['optics', 'lens', 'converging'],
    connectors: [],
    params: [{ key: 'diameter', label: 'Lens diameter', type: 'number', min: 0.03, max: 0.08, step: 0.002, default: 0.048, unit: 'm' }],
    sim: null,
    create: function (o) { return lensModel('biconvex', o); }
  });

  R.register({
    id: 'concave-lens', name: 'Concave lens (biconcave)', category: 'optics',
    description: 'Biconcave diverging lens: thin center, thick rim, generated from real spherical concave surfaces on an optical stand.',
    tags: ['optics', 'lens', 'diverging'],
    connectors: [],
    params: [{ key: 'diameter', label: 'Lens diameter', type: 'number', min: 0.03, max: 0.08, step: 0.002, default: 0.044, unit: 'm' }],
    sim: null,
    create: function (o) { return lensModel('biconcave', o); }
  });

  R.register({
    id: 'plano-convex-lens', name: 'Plano-convex lens', category: 'optics',
    description: 'Plano-convex lens: one flat face and one spherical cap of optical glass, ring-mounted on a stand.',
    tags: ['optics', 'lens', 'converging'],
    connectors: [],
    params: [{ key: 'diameter', label: 'Lens diameter', type: 'number', min: 0.03, max: 0.08, step: 0.002, default: 0.046, unit: 'm' }],
    sim: null,
    create: function (o) { return lensModel('planoconvex', o); }
  });

  R.register({
    id: 'concave-mirror', name: 'Concave mirror', category: 'optics',
    description: 'Concave spherical mirror: polished front surface, painted backing, glass thickness modeled, on an adjustable stand.',
    tags: ['optics', 'mirror', 'converging'],
    connectors: [],
    params: [{ key: 'radius', label: 'Radius of curvature', type: 'number', min: 0.06, max: 0.5, step: 0.01, default: 0.11, unit: 'm' }],
    sim: null,
    create: function () { return curvedMirrorModel(1); }
  });

  R.register({
    id: 'convex-mirror', name: 'Convex mirror', category: 'optics',
    description: 'Convex spherical mirror: the polished dome faces the beam, painted glass backing behind, on a stand.',
    tags: ['optics', 'mirror', 'diverging'],
    connectors: [],
    params: [{ key: 'radius', label: 'Radius of curvature', type: 'number', min: 0.06, max: 0.5, step: 0.01, default: 0.11, unit: 'm' }],
    sim: null,
    create: function () { return curvedMirrorModel(-1); }
  });

  R.register({
    id: 'plane-mirror', name: 'Plane mirror', category: 'optics',
    description: 'Plane mirror strip: front-silvered glass plate with painted backing and aluminium frame on a stand.',
    tags: ['optics', 'mirror', 'plane'],
    connectors: [],
    params: [{ key: 'width', label: 'Mirror width', type: 'number', min: 0.03, max: 0.15, step: 0.005, default: 0.065, unit: 'm' }],
    sim: null,
    create: function () {
      var g = G();
      var axisY = 0.095;
      var el = G(); el.name = 'mirror'; el.position.set(0, axisY, 0);
      var glass = mesh(box(0.004, 0.09, 0.065), M.glass('#e8f0f4'), 0, 0, 0);
      var backing = mesh(box(0.0025, 0.086, 0.061), M.paint('#23262b'), -0.0033, 0, 0);
      el.add(glass, backing);
      var fm = M.aluminium();
      el.add(mesh(box(0.007, 0.096, 0.004), fm, 0, 0, 0.0335));
      el.add(mesh(box(0.007, 0.096, 0.004), fm, 0, 0, -0.0335));
      el.add(mesh(box(0.007, 0.004, 0.071), fm, 0, 0.048, 0));
      el.add(mesh(box(0.007, 0.004, 0.071), fm, 0, -0.048, 0));
      el.add(mesh(cyl(0.005, 0.006, 0.048, 12), M.metal('#3a3e45', 0.45), 0, -0.024 - 0.002, 0));
      g.add(el);
      standMount(g, axisY - 0.048, 0.075, 0.055, 0.005);
      return g;
    }
  });

  /* ---------- prisms ---------- */

  function prismModel(shapeKind) {
    var THREE = P.THREE;
    var g = G();
    var el = G(); el.name = 'prism';
    var shape = new THREE.Shape();
    var h, depth = 0.036;
    if (shapeKind === 'equilateral') {
      var s = 0.055;
      h = s * Math.sqrt(3) / 2;
      shape.moveTo(-s / 2, -h / 2);
      shape.lineTo(s / 2, -h / 2);
      shape.lineTo(0, h / 2);
      shape.lineTo(-s / 2, -h / 2);
      el.position.y = h / 2;
    } else {                              // right angle: legs 0.05
      h = 0.05;
      shape.moveTo(-0.025, -0.025);
      shape.lineTo(0.025, -0.025);
      shape.lineTo(0.025, 0.025);
      shape.lineTo(-0.025, -0.025);
      el.position.y = 0.025;
    }
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth, bevelEnabled: true, bevelThickness: 0.0006,
      bevelSize: 0.0006, bevelSegments: 1
    });
    geo.translate(0, 0, -depth / 2);      // centered across the beam axis
    el.add(mesh(geo, M.opticalGlass(), 0, 0, 0));
    g.add(el);
    return g;
  }

  R.register({
    id: 'glass-prism', name: 'Triangular glass prism', category: 'optics',
    description: 'Equilateral dispersing prism of optical glass, apex up, resting directly on the bench with faces normal to the beam.',
    tags: ['optics', 'prism', 'dispersion'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return prismModel('equilateral'); }
  });

  R.register({
    id: 'right-angle-prism', name: 'Right-angle prism', category: 'optics',
    description: '90-degree total-internal-reflection prism with hypotenuse face up, extruded from optical glass.',
    tags: ['optics', 'prism', 'reflection'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return prismModel('right'); }
  });

  /* ---------- optical bench ---------- */

  /* Graduated 1 m optical bench: black-anodized extruded rail with a real
     T-slot, rubber feet, end stops, a cm ruler (canvas texture with plain
     fallback) and three sliding carriers with posts and knobs. */
  R.register({
    id: 'optical-bench', name: 'Optical bench (1 m, graduated)', category: 'optics',
    description: 'Extruded aluminium T-slot optical bench with cm-graduated ruler scale, rubber feet, end stops and three sliding carriers with mounting posts.',
    tags: ['optics', 'bench', 'equipment'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var L = 1.0, footH = 0.0072, railBase = footH;
      // T-slot cross-section (x = across, y = up), extruded along X below.
      var shape = new THREE.Shape();
      var W = 0.055, H = 0.028, slotW = 0.006, cavW = 0.010, cavD = 0.012;
      shape.moveTo(-W / 2, 0);
      shape.lineTo(W / 2, 0);
      shape.lineTo(W / 2, H);
      shape.lineTo(slotW, H);
      shape.lineTo(cavW, H - cavD);
      shape.lineTo(-cavW, H - cavD);
      shape.lineTo(-slotW, H);
      shape.lineTo(-W / 2, H);
      shape.lineTo(-W / 2, 0);
      var railGeo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false });
      railGeo.rotateY(Math.PI / 2);       // extrusion +Z -> -X ... center it
      railGeo.translate(L / 2, 0, 0);
      var rail = mesh(railGeo, M.metal('#3d4046', 0.55), 0, railBase, 0);
      g.add(rail);
      // graduated ruler on the front face (texture may be null in Node)
      var rulerTex = TX.build(function (ctx, w, hh) {
        ctx.fillStyle = '#e8e6df'; ctx.fillRect(0, 0, w, hh);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 100; i++) {
          var x = 12 + (i / 100) * (w - 24);
          var major = i % 10 === 0, mid = i % 5 === 0;
          ctx.fillRect(x - (major ? 1.6 : 0.8), 0, major ? 3.2 : 1.6, major ? hh * 0.52 : (mid ? hh * 0.38 : hh * 0.24));
          if (major) {
            ctx.font = '600 ' + Math.round(hh * 0.26) + 'px Arial, sans-serif';
            ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.fillText(String(i), x, hh * 0.6);
          }
        }
      }, { w: 1024, h: 64, key: 'optics-bench-ruler' });
      var rulerMat = rulerTex
        ? new (THREE.MeshStandardMaterial)({ map: rulerTex, roughness: 0.6, metalness: 0 })
        : M.plastic('#e8e6df');
      var ruler = mesh(new THREE.PlaneGeometry(L * 0.995, 0.013), rulerMat, 0, railBase + H * 0.55, W / 2 + 0.0004);
      g.add(ruler);
      // brand plate on top surface (textPlate falls back internally)
      var plate = PT.textPlate(0.16, 0.015, [{ t: 'NERDLYY OPTICS BENCH  100 cm', size: 0.42, color: '#cfd3d8' }], { bg: '#3d4046', w: 512, h: 64 });
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(0.38, railBase + H + 0.0003, 0.0185);
      g.add(plate);
      // rubber feet
      var fx = L / 2 - 0.05;
      var f1 = PT.foot(0.008), f2 = PT.foot(0.008), f3 = PT.foot(0.008), f4 = PT.foot(0.008);
      f1.position.set(-fx, 0, 0.018); f2.position.set(fx, 0, 0.018);
      f3.position.set(-fx, 0, -0.018); f4.position.set(fx, 0, -0.018);
      g.add(f1, f2, f3, f4);
      // end stops
      var stopMat = M.darkSteel();
      g.add(mesh(box(0.012, 0.034, W * 0.9), stopMat, -L / 2 + 0.006, railBase + 0.017, 0));
      g.add(mesh(box(0.012, 0.034, W * 0.9), stopMat, L / 2 - 0.006, railBase + 0.017, 0));
      // three carriers: saddle + T-nut knob + post + top plate
      var cxs = [-0.3, 0.0, 0.3];
      for (var i = 0; i < cxs.length; i++) {
        var c = G(); c.name = 'carrier' + (i + 1); c.position.set(cxs[i], 0, 0);
        c.add(mesh(box(0.034, 0.02, W + 0.008), M.metal('#2e3238', 0.5), 0, railBase + 0.01, 0));
        var kn = PT.knob(0.008, 0.008, '#e8e6df');
        kn.position.set(0.012, railBase + 0.02, 0);
        c.add(kn);
        var post = mesh(cyl(0.0045, 0.0055, 0.055, 12), M.steel(), -0.008, railBase + 0.02 + 0.0275, 0);
        c.add(post);
        c.add(mesh(cyl(0.011, 0.011, 0.004, 16), M.darkSteel(), -0.008, railBase + 0.077, 0));
        g.add(c);
      }
      return g;
    }
  });

  /* ---------- lens holder / mirror mount ---------- */

  R.register({
    id: 'lens-holder', name: 'Lens holder (open ring)', category: 'optics',
    description: 'Open ring lens holder on a cast base: spring ring grips up to 60 mm lenses, thumbscrew clamp, post with collar.',
    tags: ['optics', 'mount', 'equipment'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var axisY = 0.105;
      standMount(g, axisY - 0.03, 0.075, 0.055, 0.006);
      var el = G(); el.name = 'lensMount'; el.position.set(0, axisY, 0);
      var ring = mesh(new (P.THREE.TorusGeometry)(0.031, 0.0035, 10, 40), M.metal('#2e3238', 0.5), 0, 0, 0);
      ring.rotation.y = Math.PI / 2;
      el.add(ring);
      var stubLen = 0.0355;
      el.add(mesh(cyl(0.005, 0.006, stubLen, 12), M.metal('#3a3e45', 0.45), 0, -stubLen / 2, 0));
      var scr = PT.screwHead(0.0035, 0.0035, true);
      scr.rotation.z = Math.PI / 2;
      scr.position.set(0.036, 0, 0);
      el.add(scr);
      g.add(el);
      return g;
    }
  });

  R.register({
    id: 'mirror-mount', name: 'Mirror mount (kinematic)', category: 'optics',
    description: 'Kinematic two-axis mirror mount: gimbal ring with push-pull adjustment screws on a heavy base and post.',
    tags: ['optics', 'mount', 'equipment'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var axisY = 0.1;
      standMount(g, axisY - 0.03, 0.08, 0.06, 0.006);
      var el = G(); el.name = 'mirrorMount'; el.position.set(0, axisY, 0);
      var ring = mesh(new (P.THREE.TorusGeometry)(0.026, 0.0038, 10, 36), M.metal('#2e3238', 0.5), 0, 0, 0);
      ring.rotation.y = Math.PI / 2;
      el.add(ring);
      // disc inside the gimbal (mirror sold separately -> blank plate)
      var disc = mesh(cyl(0.0245, 0.0245, 0.004, 30), M.steel(), 0, 0, 0);
      disc.rotation.z = Math.PI / 2;
      el.add(disc);
      // two tilt adjusters (front push, back pull)
      var s1 = PT.screwHead(0.0035, 0.004, true);
      s1.rotation.z = Math.PI / 2;
      s1.position.set(0.028, 0.012, 0.012);
      var s2 = PT.screwHead(0.0035, 0.004, true);
      s2.rotation.z = Math.PI / 2;
      s2.position.set(-0.028, 0.012, 0.012);
      el.add(s1, s2);
      var stubLen = 0.0305;
      el.add(mesh(cyl(0.005, 0.006, stubLen, 12), M.metal('#3a3e45', 0.45), 0, -stubLen / 2, 0));
      g.add(el);
      return g;
    }
  });

  /* ---------- laser module ---------- */

  R.register({
    id: 'laser-module', name: 'Laser module (diode, bench)', category: 'optics',
    description: 'Heatsunk laser-diode module in a cradle on a base plate: front aperture, finned barrel, rear red/black supply terminals for circuit wiring.',
    tags: ['optics', 'laser', 'source', 'electrical'],
    connectors: [{ id: 'a', name: 'Laser + (anode)', polarity: '+' }, { id: 'b', name: 'Laser − (cathode)', polarity: '-' }],
    params: [{ key: 'wavelength', label: 'Wavelength', type: 'number', min: 405, max: 670, step: 1, default: 650, unit: 'nm' }],
    sim: { type: 'laser' },
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.09, 0.007, 0.036, 0.003, 0.001), M.metal('#2c2f34', 0.5), 0, 0, 0);
      g.add(base);
      var body = G(); body.name = 'laserBody'; body.position.set(0.004, 0.021, 0);
      var barrel = mesh(cyl(0.011, 0.011, 0.062, 20), M.metal('#5a5f66', 0.4), 0, 0, 0);
      barrel.rotation.z = Math.PI / 2;
      body.add(barrel);
      for (var f = 0; f < 3; f++) {        // heatsink fins
        var fin = mesh(new (P.THREE.TorusGeometry)(0.0125, 0.0016, 8, 22), M.darkSteel(), -0.008 + f * 0.008, 0, 0);
        fin.rotation.y = Math.PI / 2;
        body.add(fin);
      }
      var nose = mesh(cyl(0.007, 0.011, 0.008, 16), M.metal('#3d4046', 0.4), 0.035, 0, 0);
      nose.rotation.z = -Math.PI / 2;
      body.add(nose);
      var dot = mesh(cyl(0.0028, 0.0028, 0.0016, 12), M.emissive('#ff3520', 2.2), 0.0392, 0, 0);
      dot.rotation.z = Math.PI / 2;
      body.add(dot);
      var cap = mesh(cyl(0.011, 0.011, 0.006, 16), M.plastic('#23262c', 0.5), -0.034, 0, 0);
      cap.rotation.z = Math.PI / 2;
      body.add(cap);
      // cradle posts down to the base
      body.add(mesh(cyl(0.003, 0.003, 0.0105, 8), M.steel(), -0.022, -0.0157, 0));
      body.add(mesh(cyl(0.003, 0.003, 0.0105, 8), M.steel(), 0.022, -0.0157, 0));
      g.add(body);
      // supply terminals on the rear of the base
      var p1 = PT.bindingPost('#c0392b'); p1.position.set(-0.034, 0.007, -0.009); g.add(p1);
      var p2 = PT.bindingPost('#22262c'); p2.position.set(-0.034, 0.007, 0.009); g.add(p2);
      PT.mark(g, 'a', 'electrical', -0.034, 0.007 + 0.036, -0.009, { polarity: '+', color: '#d64a3f' });
      PT.mark(g, 'b', 'electrical', -0.034, 0.007 + 0.036, 0.009, { polarity: '-', color: '#3f7fd6' });
      return g;
    }
  });

  /* ---------- slit plates, grating ---------- */

  function slitPlateBase(g, plateW, plateH) {
    // holder: base + backing plate + two edge clamps; plate bottom sits in it
    g.add(mesh(PT.roundedBox(0.07, 0.007, 0.045, 0.003, 0.001), M.metal('#2c2f34', 0.5), 0, 0, 0));
    g.add(mesh(box(plateW + 0.004, 0.014, 0.003), M.darkSteel(), 0, 0.007 + 0.007, -0.004));
    g.add(mesh(box(0.006, 0.016, 0.006), M.darkSteel(), -(plateW / 2 + 0.002), 0.012, 0.004));
    g.add(mesh(box(0.006, 0.016, 0.006), M.darkSteel(), plateW / 2 + 0.002, 0.012, 0.004));
  }

  R.register({
    id: 'slit-plate', name: 'Single slit plate', category: 'optics',
    description: 'Metal slit plate with a precision single slit cut through, spring-clamped in a bench holder; the slit is centered on the beam axis.',
    tags: ['optics', 'slit', 'diffraction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var axisY = 0.043;
      var el = G(); el.name = 'slits'; el.position.set(0, axisY, 0);
      var shape = new THREE.Shape();
      shape.moveTo(-0.026, -0.02); shape.lineTo(0.026, -0.02);
      shape.lineTo(0.026, 0.02); shape.lineTo(-0.026, 0.02); shape.lineTo(-0.026, -0.02);
      var slit = new THREE.Path();
      slit.moveTo(-0.00045, -0.007); slit.lineTo(0.00045, -0.007);
      slit.lineTo(0.00045, 0.007); slit.lineTo(-0.00045, 0.007); slit.lineTo(-0.00045, -0.007);
      shape.holes.push(slit);
      var geo = new THREE.ExtrudeGeometry(shape, { depth: 0.0012, bevelEnabled: false });
      geo.translate(0, 0, -0.0006);
      el.add(mesh(geo, M.metal('#4a4e55', 0.45), 0, 0, 0));
      g.add(el);
      slitPlateBase(g, 0.052, 0.04);
      return g;
    }
  });

  R.register({
    id: 'double-slit-plate', name: 'Double slit plate', category: 'optics',
    description: 'Metal plate with three double-slit pairs of different spacings cut through, clamped on a bench holder for Young interference.',
    tags: ['optics', 'slit', 'interference'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var axisY = 0.043;
      var el = G(); el.name = 'slits'; el.position.set(0, axisY, 0);
      var shape = new THREE.Shape();
      shape.moveTo(-0.026, -0.02); shape.lineTo(0.026, -0.02);
      shape.lineTo(0.026, 0.02); shape.lineTo(-0.026, 0.02); shape.lineTo(-0.026, -0.02);
      var centers = [-0.012, 0, 0.012];     // three double-slit pairs
      for (var p = 0; p < centers.length; p++) {
        for (var s = -1; s <= 1; s += 2) {
          var hole = new THREE.Path();
          var x = centers[p] + s * 0.0014;
          hole.moveTo(x - 0.00035, -0.006);
          hole.lineTo(x + 0.00035, -0.006);
          hole.lineTo(x + 0.00035, 0.006);
          hole.lineTo(x - 0.00035, 0.006);
          hole.lineTo(x - 0.00035, -0.006);
          shape.holes.push(hole);
        }
      }
      var geo = new THREE.ExtrudeGeometry(shape, { depth: 0.0012, bevelEnabled: false });
      geo.translate(0, 0, -0.0006);
      el.add(mesh(geo, M.metal('#4a4e55', 0.45), 0, 0, 0));
      g.add(el);
      slitPlateBase(g, 0.052, 0.04);
      return g;
    }
  });

  R.register({
    id: 'diffraction-grating', name: 'Diffraction grating', category: 'optics',
    description: 'Transmission grating: ruled glass plate with fine line replica in a square frame on a bench stand.',
    tags: ['optics', 'grating', 'diffraction'],
    connectors: [],
    params: [{ key: 'linesPerMm', label: 'Lines per mm', type: 'number', min: 100, max: 1200, step: 50, default: 600, unit: 'lines/mm' }],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var axisY = 0.09;
      var el = G(); el.name = 'grating'; el.position.set(0, axisY, 0);
      // frame
      var fm = M.metal('#2e3238', 0.5);
      el.add(mesh(box(0.004, 0.056, 0.004), fm, 0, 0, 0.026));
      el.add(mesh(box(0.004, 0.056, 0.004), fm, 0, 0, -0.026));
      el.add(mesh(box(0.004, 0.004, 0.056), fm, 0, 0.026, 0));
      el.add(mesh(box(0.004, 0.004, 0.056), fm, 0, -0.026, 0));
      // ruled face (canvas texture, plain fallback in Node)
      var gratingTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#39424c'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(225,235,245,0.85)';
        ctx.lineWidth = 1.2;
        for (var x = 2; x < w; x += 4) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
      }, { w: 256, h: 256, key: 'diffraction-grating-lines' });
      var ruledMat = gratingTex
        ? new (THREE.MeshStandardMaterial)({ map: gratingTex, roughness: 0.35, metalness: 0.15 })
        : M.plastic('#5a6a78', 0.4);
      var ruled = mesh(new THREE.PlaneGeometry(0.048, 0.048), ruledMat, 0.0025, 0, 0);
      ruled.rotation.y = Math.PI / 2;
      el.add(ruled);
      var glass = mesh(box(0.0015, 0.05, 0.05), M.glass('#e8f0f4'), -0.0005, 0, 0);
      el.add(glass);
      el.add(mesh(cyl(0.005, 0.006, 0.031, 12), M.metal('#3a3e45', 0.45), 0, -0.031, 0));
      g.add(el);
      standMount(g, axisY - 0.062, 0.07, 0.05, 0.005);
      return g;
    }
  });

  /* ---------- polarizer / analyzer ---------- */

  function polarizerModel(labelText) {
    var g = G();
    var axisY = 0.09;
    var el = G(); el.name = 'polarizer'; el.position.set(0, axisY, 0);
    var ring = mesh(new (P.THREE.TorusGeometry)(0.028, 0.0038, 10, 36), M.plastic('#2a2d33', 0.45), 0, 0, 0);
    ring.rotation.y = Math.PI / 2;
    el.add(ring);
    var film = mesh(cyl(0.027, 0.027, 0.0009, 32), M.plastic('#191c22', 0.35), 0, 0, 0);
    film.rotation.z = Math.PI / 2;
    el.add(film);
    var idx = mesh(box(0.0022, 0.0022, 0.008), M.emissive('#f2f2f2', 0.4), 0.031, 0, 0);
    el.add(idx);                          // transmission axis index
    var stubLen = 0.0325;
    el.add(mesh(cyl(0.005, 0.006, stubLen, 12), M.metal('#3a3e45', 0.45), 0, -stubLen / 2, 0));
    g.add(el);
    standMount(g, axisY - stubLen, 0.07, 0.05, 0.005);
    var lbl = PT.textPlate(0.036, 0.011, [{ t: labelText, size: 0.5, color: '#dfe3e8' }], { bg: '#2c2f34', w: 256, h: 64 });
    lbl.position.set(0, 0.028, 0.0262);
    g.add(lbl);
    return g;
  }

  R.register({
    id: 'polarizer', name: 'Polarizer (polarizing film)', category: 'optics',
    description: 'Polaroid sheet in a ring mount with transmission-axis index and label, on a bench stand.',
    tags: ['optics', 'polarizer', 'polarization'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return polarizerModel('POLARIZER'); }
  });

  R.register({
    id: 'analyzer', name: 'Analyzer (rotating mount)', category: 'optics',
    description: 'Second polarizing film used as analyzer: ring mount with axis index and ANALYZER label on a bench stand.',
    tags: ['optics', 'polarizer', 'analyzer'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return polarizerModel('ANALYZER'); }
  });

  /* ---------- photodetector ---------- */

  R.register({
    id: 'photodetector', name: 'Photodetector (bench head)', category: 'optics',
    description: 'Bench photodetector head: baffled sensor window facing the beam, level indicator LED, rear red/black output terminals.',
    tags: ['optics', 'detector', 'electrical'],
    connectors: [{ id: 'a', name: 'Signal out (+)', polarity: '+' }, { id: 'b', name: 'Signal return (−)', polarity: '-' }],
    params: [],
    sim: { type: 'photodetector' },
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.075, 0.008, 0.05, 0.003, 0.001), M.metal('#2c2f34', 0.5), 0, 0, 0));
      var body = mesh(PT.roundedBox(0.055, 0.034, 0.042, 0.002, 0.0008), M.metal('#3d4046', 0.45), 0.004, 0.008, 0);
      g.add(body);
      var sensor = G(); sensor.name = 'sensor'; sensor.position.set(0.041, 0.025, 0);
      var head = mesh(cyl(0.016, 0.016, 0.018, 22), M.darkSteel(), 0, 0, 0);
      head.rotation.z = Math.PI / 2;
      sensor.add(head);
      var window_ = mesh(cyl(0.0125, 0.0125, 0.0015, 18), M.glass('#20262c'), 0.0095, 0, 0);
      window_.rotation.z = Math.PI / 2;
      sensor.add(window_);
      for (var b = 0; b < 3; b++) {        // baffles
        var ring = mesh(new (P.THREE.TorusGeometry)(0.015, 0.0011, 8, 20), M.plastic('#17181c', 0.6), -0.004 - b * 0.004, 0, 0);
        ring.rotation.y = Math.PI / 2;
        sensor.add(ring);
      }
      g.add(sensor);
      var led = mesh(cyl(0.0022, 0.0022, 0.0016, 10), M.emissive('#3fff7a', 1.6), -0.016, 0.0425, 0.014);
      g.add(led);
      var p1 = PT.bindingPost('#c0392b'); p1.position.set(-0.022, 0.042, -0.01); g.add(p1);
      var p2 = PT.bindingPost('#22262c'); p2.position.set(-0.022, 0.042, 0.01); g.add(p2);
      PT.mark(g, 'a', 'electrical', -0.022, 0.042 + 0.036, -0.01, { polarity: '+', color: '#d64a3f' });
      PT.mark(g, 'b', 'electrical', -0.022, 0.042 + 0.036, 0.01, { polarity: '-', color: '#3f7fd6' });
      return g;
    }
  });

  /* ---------- spectrometer ---------- */

  R.register({
    id: 'spectrometer', name: 'Spectrometer (college)', category: 'optics',
    description: 'Classical spectrometer: cast base with leveling feet, prism stage with engraved scale, fixed collimator with slit jaws and pivoting telescope with eyepiece.',
    tags: ['optics', 'spectrometer', 'instrument'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // base on three leveling feet
      var base = mesh(cyl(0.095, 0.105, 0.02, 36), M.paint('#3a3d44'), 0, 0.006 + 0.01, 0);
      g.add(base);
      var fa = Math.PI / 2, rF = 0.088;
      for (var f = 0; f < 3; f++) {
        var foot = PT.foot(0.007);
        foot.position.set(Math.cos(fa + f * 2.0944) * rF, 0, Math.sin(fa + f * 2.0944) * rF);
        g.add(foot);
      }
      // central column + stage
      g.add(mesh(cyl(0.013, 0.016, 0.06, 16), M.metal('#55595f', 0.4), 0, 0.036, 0));
      var stage = G(); stage.name = 'stage'; stage.position.set(0, 0.086, 0);
      stage.add(mesh(cyl(0.055, 0.055, 0.006, 32), M.metal('#7d8288', 0.35), 0, 0, 0));
      stage.add(mesh(new (P.THREE.TorusGeometry)(0.058, 0.0028, 8, 40), M.darkSteel(), 0, -0.004, 0));
      for (var s = 0; s < 4; s++) {        // prism clamp springs
        var spring = mesh(box(0.03, 0.002, 0.005), M.steel(), Math.cos(s * 1.5708) * 0.03, 0.004, Math.sin(s * 1.5708) * 0.03);
        spring.rotation.y = -s * 1.5708;
        stage.add(spring);
      }
      g.add(stage);
      // collimator on its own pillar, pointing along +X toward the stage
      var col = G(); col.name = 'collimator'; col.position.set(-0.105, 0.115, 0);
      col.add(mesh(cyl(0.011, 0.011, 0.15, 18), M.metal('#55595f', 0.4), 0.045, 0, 0));
      col.add(mesh(cyl(0.0115, 0.0115, 0.012, 18), M.darkSteel(), 0.115, 0, 0));
      col.add(mesh(cyl(0.0115, 0.0115, 0.012, 18), M.darkSteel(), -0.022, 0, 0));
      var jaws = mesh(box(0.004, 0.016, 0.006), M.steel(), -0.031, 0, 0);
      col.add(jaws);
      col.add(mesh(box(0.004, 0.016, 0.006), M.steel(), -0.031, 0, 0.0035));
      col.add(mesh(box(0.004, 0.016, 0.006), M.steel(), -0.031, 0, -0.0035));
      var colPost = mesh(cyl(0.01, 0.013, 0.085, 14), M.metal('#4a4e55', 0.45), 0, -0.045, 0);
      col.add(colPost);
      g.add(col);
      // telescope on a rotating arm (posed 40 degrees off axis)
      var tel = G(); tel.name = 'telescope'; tel.position.set(0, 0.132, 0); tel.rotation.y = 0.7;
      tel.add(mesh(box(0.13, 0.012, 0.018), M.metal('#4a4e55', 0.45), 0.065, -0.008, 0));
      tel.add(mesh(cyl(0.014, 0.014, 0.13, 18), M.metal('#55595f', 0.4), 0.085, 0, 0));
      tel.add(mesh(cyl(0.014, 0.014, 0.014, 18), M.darkSteel(), 0.022, 0, 0));
      var eye = mesh(cyl(0.01, 0.012, 0.035, 16), M.plastic('#191c22', 0.5), 0.165, 0, 0);
      eye.rotation.z = Math.PI / 2;
      tel.add(eye);
      tel.add(mesh(cyl(0.0095, 0.0095, 0.004, 14), M.emissive('#20242c', 0.2), 0.183, 0, 0));
      g.add(tel);
      return g;
    }
  });

  /* ---------- Michelson interferometer ---------- */

  R.register({
    id: 'michelson-interferometer', name: 'Michelson interferometer', category: 'optics',
    description: 'Tabletop Michelson: heavy base, 45-degree beamsplitter with compensation plate, fixed mirror, mirror on micrometer carriage and viewing screen.',
    tags: ['optics', 'interferometer', 'instrument'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var baseTop = 0.006 + 0.014;
      g.add(mesh(PT.roundedBox(0.3, 0.014, 0.22, 0.004, 0.001), M.paint('#3a3d44'), 0, 0.006, 0));
      for (var i = 0; i < 4; i++) {
        var foot = PT.foot(0.007);
        foot.position.set(i % 2 ? 0.13 : -0.13, 0, i < 2 ? 0.09 : -0.09);
        g.add(foot);
      }
      // beamsplitter + compensation plate at 45 degrees (named group)
      var bs = G(); bs.name = 'beamsplitter'; bs.position.set(0, 0.09, 0);
      bs.add(mesh(cyl(0.005, 0.007, 0.058, 12), M.metal('#3a3e45', 0.45), 0, -0.04, 0));
      var holder = mesh(box(0.03, 0.036, 0.005), M.metal('#2e3238', 0.5), 0, 0.008, 0);
      holder.rotation.y = Math.PI / 4;
      bs.add(holder);
      var plate = mesh(box(0.024, 0.024, 0.0022), M.opticalGlass(), 0, 0.008, 0);
      plate.rotation.y = Math.PI / 4;
      bs.add(plate);
      var comp = mesh(box(0.02, 0.02, 0.0018), M.opticalGlass(), -0.028, 0.008, 0.014);
      comp.rotation.y = Math.PI / 4;
      bs.add(comp);
      g.add(bs);
      // fixed mirror on the +X arm
      var m1 = G(); m1.name = 'mirrorFixed'; m1.position.set(0.1, 0.09, 0);
      m1.add(mesh(cyl(0.005, 0.007, 0.05, 12), M.metal('#3a3e45', 0.45), 0.014, -0.028, 0));
      var mir1 = mesh(cyl(0.016, 0.016, 0.005, 24), M.mirror(), -0.004, 0, 0);
      mir1.rotation.z = Math.PI / 2;
      m1.add(mir1);
      m1.add(mesh(box(0.014, 0.034, 0.004), M.metal('#2e3238', 0.5), 0.008, 0, 0));
      var k1 = PT.knob(0.006, 0.006, '#e8e6df'); k1.rotation.z = Math.PI / 2; k1.position.set(0.016, 0.008, 0.01); m1.add(k1);
      var k2 = PT.knob(0.006, 0.006, '#e8e6df'); k2.rotation.z = Math.PI / 2; k2.position.set(0.016, 0.008, -0.01); m1.add(k2);
      g.add(m1);
      // movable mirror on the +Z arm with micrometer carriage
      var m2 = G(); m2.name = 'mirrorMovable'; m2.position.set(0, 0.09, 0.1);
      m2.add(mesh(box(0.05, 0.006, 0.05), M.metal('#3a3e45', 0.45), 0, -0.04, 0.004));
      m2.add(mesh(box(0.014, 0.034, 0.004), M.metal('#2e3238', 0.5), 0, 0, 0.008));
      var mir2 = mesh(cyl(0.016, 0.016, 0.005, 24), M.mirror(), 0, 0, -0.004);
      mir2.rotation.x = Math.PI / 2;
      m2.add(mir2);
      m2.add(mesh(cyl(0.0022, 0.0022, 0.03, 8), M.steel(), 0, 0, 0.019));
      m2.add(mesh(cyl(0.0075, 0.0075, 0.008, 16), M.brass(), 0, 0, 0.035));
      g.add(m2);
      // small viewing screen on the output arm
      var scr = G(); scr.name = 'screen'; scr.position.set(-0.105, 0.09, 0);
      scr.add(mesh(cyl(0.004, 0.005, 0.03, 10), M.metal('#3a3e45', 0.45), 0, -0.02, 0));
      scr.add(mesh(box(0.0022, 0.052, 0.052), M.paint('#f2f1ea'), 0, 0, 0));
      scr.add(mesh(box(0.004, 0.056, 0.004), M.metal('#2e3238', 0.5), 0, 0, 0.026));
      scr.add(mesh(box(0.004, 0.056, 0.004), M.metal('#2e3238', 0.5), 0, 0, -0.026));
      g.add(scr);
      return g;
    }
  });

  /* ---------- sensor screen ---------- */

  R.register({
    id: 'optical-sensor-screen', name: 'Observation screen', category: 'optics',
    description: 'Matte white observation card in a slim frame on a stand, for viewing interference and diffraction patterns.',
    tags: ['optics', 'screen', 'equipment'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var axisY = 0.105;
      var el = G(); el.name = 'screen'; el.position.set(0, axisY, 0);
      var card = mesh(box(0.0015, 0.085, 0.11), M.paint('#f2f1ea'), 0, 0, 0);
      el.add(card);
      var fm = M.metal('#2e3238', 0.5);
      el.add(mesh(box(0.004, 0.09, 0.004), fm, 0, 0, 0.057));
      el.add(mesh(box(0.004, 0.09, 0.004), fm, 0, 0, -0.057));
      el.add(mesh(box(0.004, 0.004, 0.118), fm, 0, 0.047, 0));
      el.add(mesh(box(0.004, 0.004, 0.118), fm, 0, -0.047, 0));
      el.add(mesh(cyl(0.005, 0.006, 0.061, 12), M.metal('#3a3e45', 0.45), 0, -0.033, -0.006));
      g.add(el);
      standMount(g, axisY - 0.064, 0.075, 0.05, 0.005);
      return g;
    }
  });

  P.models = P.models || {};
  P.models._opticsHelpers = {
    lensGeoConvex: lensGeoConvex, lensGeoConcave: lensGeoConcave,
    mirrorShell: mirrorShell, capSag: capSag, standMount: standMount,
    G: G, mesh: mesh
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
