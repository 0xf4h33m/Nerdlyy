/* Nerdlyy Physics Playground — Electromagnetism model factories.
   Every model is assembled from procedural geometry with realistic
   proportions (meters). Coils are REAL helical windings (PT.spring) or
   toroidal windings (PT.toroidWinding) — never plain cylinders.
   Magnets carry N (red) / S (blue) pole markings; electrical models expose
   PT.mark() terminals that match def.connectors exactly. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;
  var TAU = PT.TAU;

  /* ---------- local helpers ---------- */

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }
  function v3(x, y, z) { return new (P.THREE.Vector3)(x, y, z); }
  function cyl(rt, rb, h, seg) { return new (P.THREE.CylinderGeometry)(rt, rb, h, seg || 16); }

  /* Material for a canvas texture with an explicit plain-material fallback
     (TX.* return null in Node, so every call site must be null-safe). */
  function mapMat(tex, fallback, rough) {
    return tex
      ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: rough != null ? rough : 0.55 })
      : fallback;
  }

  /* Small pole-letter plate ('N' / 'S'). Sticker texture when available,
     plain plate fallback otherwise (still a visible marking). */
  function polePlate(letter, w, h, bgHex) {
    var tex = TX ? TX.sticker(letter, bgHex, '#f4f4f2') : null;
    return mesh(new (P.THREE.PlaneGeometry)(w, h), mapMat(tex, M.plastic('#f2f2ef', 0.4), 0.5));
  }

  /* Place an N or S marking plate facing +Z. */
  function poleMark(g, letter, x, y, z, size) {
    size = size || 0.016;
    var bg = letter === 'N' ? '#c0392b' : '#2456a8';
    var p = polePlate(letter, size, size, bg);
    p.position.set(x, y, z);
    g.add(p);
    return p;
  }

  /* Binding post + matching PT.mark terminal on the model root group. */
  function post(g, id, polarity, x, y, z) {
    var colorHex = polarity === '-' ? '#22262c' : '#c0392b';
    var p = PT.bindingPost(colorHex);
    p.position.set(x, y, z);
    g.add(p);
    PT.mark(g, id, 'electrical', x, y + 0.036, z, {
      polarity: polarity || null,
      color: polarity === '-' ? '#3f7fd6' : '#d64a3f'
    });
    return p;
  }

  /* Helical coil whose axis lies along world X, CENTERED at (cx, cy, cz).
     Uses PT.spring (real helical winding). Returns the mesh. */
  function coilAlongX(len, ringR, coils, wireR, cx, cy, cz) {
    var c = mesh(PT.spring(ringR, len, coils, wireR), M.copperWire(), cx - len / 2, cy, cz);
    c.rotation.z = -Math.PI / 2;
    return c;
  }

  /* Rubber feet under a box body; returns the raised floor height. */
  function addFeet(g, w, d, r, h) {
    var xs = [-w / 2 + r * 1.6, w / 2 - r * 1.6];
    var zs = [-d / 2 + r * 1.6, d / 2 - r * 1.6];
    for (var i = 0; i < 2; i++)
      for (var k = 0; k < 2; k++) {
        var f = PT.foot(r);
        f.position.set(xs[i], 0, zs[k]);
        f.scale.y = h / (r * 0.9);
        g.add(f);
      }
    return h;
  }

  /* ================= 1. BAR MAGNET ================= */

  R.register({
    id: 'bar-magnet', name: 'Bar magnet', category: 'magnetism',
    description: 'Rectangular classroom bar magnet with red north half marked N and blue south half marked S, chamfered edges and painted finish.',
    tags: ['magnetism', 'magnet', 'poles'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var L = 0.14, H = 0.026, D = 0.026;
      var half = L / 2 - 0.001;
      var red = mesh(PT.roundedBox(half, H, D, 0.004, 0.0018), M.paint('#c0392b'), -L / 4 - 0.0005, 0, 0);
      var blue = mesh(PT.roundedBox(half, H, D, 0.004, 0.0018), M.paint('#2456a8'), L / 4 + 0.0005, 0, 0);
      g.add(red, blue);
      // joint band
      g.add(mesh(new (P.THREE.BoxGeometry)(0.004, H * 1.005, D * 1.005), M.plastic('#d8d8d4', 0.4), 0, H / 2, 0));
      // pole markings on front and back faces
      poleMark(g, 'N', -L / 4, H / 2, D / 2 + 0.0006, 0.017);
      poleMark(g, 'S', L / 4, H / 2, D / 2 + 0.0006, 0.017);
      var bN = poleMark(g, 'N', -L / 4, H / 2, -D / 2 - 0.0006, 0.017); bN.rotation.y = Math.PI;
      var bS = poleMark(g, 'S', L / 4, H / 2, -D / 2 - 0.0006, 0.017); bS.rotation.y = Math.PI;
      return g;
    }
  });

  /* ================= 2. HORSESHOE MAGNET ================= */

  R.register({
    id: 'horseshoe-magnet', name: 'Horseshoe magnet', category: 'magnetism',
    description: 'Classic U-shaped magnet: red north leg and blue south leg under a bent arch, steel pole caps at the tips and N/S letter markings.',
    tags: ['magnetism', 'magnet', 'poles'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var Rr = 0.045, r = 0.014, legH = 0.06;
      // arch: two quarter tori (red right, blue left) meeting at the crown
      var archR = mesh(new (P.THREE.TorusGeometry)(Rr, r, 12, 18, Math.PI / 2), M.paint('#c0392b'), 0, legH, 0);
      var archL = mesh(new (P.THREE.TorusGeometry)(Rr, r, 12, 18, Math.PI / 2), M.paint('#2456a8'), 0, legH, 0);
      archL.rotation.z = Math.PI / 2;
      g.add(archR, archL);
      // legs
      var legR = mesh(cyl(r, r, legH, 18), M.paint('#c0392b'), Rr, legH / 2, 0);
      var legL = mesh(cyl(r, r, legH, 18), M.paint('#2456a8'), -Rr, legH / 2, 0);
      g.add(legR, legL);
      // steel pole caps at the tips
      g.add(mesh(cyl(r * 1.06, r * 1.06, 0.006, 18), M.steel(), Rr, 0.003, 0));
      g.add(mesh(cyl(r * 1.06, r * 1.06, 0.006, 18), M.steel(), -Rr, 0.003, 0));
      // N / S markings on the front faces of both legs
      poleMark(g, 'N', Rr, legH * 0.34, r + 0.0006, 0.014);
      poleMark(g, 'S', -Rr, legH * 0.34, r + 0.0006, 0.014);
      return g;
    }
  });

  /* ================= 3. MAGNETIC COMPASS ================= */

  R.register({
    id: 'magnetic-compass', name: 'Magnetic compass', category: 'magnetism',
    description: 'Portable compass: brass case, graduated card, jeweled pivot and a two-tone magnetic needle (red north tip) under a glass dome.',
    tags: ['magnetism', 'compass', 'needle'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var r = 0.05;
      // brass case + base ring
      g.add(mesh(cyl(r, r * 1.04, 0.012, 28), M.brass(), 0, 0.006, 0));
      // graduated card (dial texture, plain fallback)
      var dialTex = TX ? TX.dialScale({ min: 0, max: 3, majors: 3, title: 'N  E  S  W' }) : null;
      var card = mesh(new (P.THREE.PlaneGeometry)(0.072, 0.036), mapMat(dialTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, 0.0126, 0);
      card.rotation.x = -Math.PI / 2;
      g.add(card);
      // pivot
      g.add(mesh(cyl(0.0012, 0.0016, 0.006, 8), M.steel(), 0, 0.0155, 0));
      // needle: red north cone + ivory south cone on a rotating carrier
      var needle = G();
      needle.name = 'needle';
      var cn = mesh(new (P.THREE.ConeGeometry)(0.005, 0.036, 10), M.paint('#c0392b'), 0.018, 0.003, 0);
      cn.rotation.z = -Math.PI / 2; cn.scale.z = 0.35;
      var cs = mesh(new (P.THREE.ConeGeometry)(0.005, 0.036, 10), M.plastic('#e8e4d8', 0.5), -0.018, 0.003, 0);
      cs.rotation.z = Math.PI / 2; cs.scale.z = 0.35;
      var hub = mesh(cyl(0.0035, 0.0035, 0.0016, 10), M.brass(), 0, 0.003, 0);
      needle.add(cn, cs, hub);
      needle.position.set(0, 0.0125, 0);
      needle.rotation.y = 0.65;
      g.add(needle);
      // glass dome
      var dome = mesh(new (P.THREE.SphereGeometry)(r * 0.97, 24, 12, 0, TAU, 0, Math.PI / 2), M.glass('#dfeef2'), 0, 0.012, 0);
      g.add(dome);
      return g;
    }
  });

  /* ================= 4. IRON FILINGS VIEWER ================= */

  R.register({
    id: 'iron-filings-viewer', name: 'Iron filings viewer', category: 'magnetism',
    description: 'Sealed demonstration cell: iron filings sprinkled between glass plates over a concealed bar magnet, showing schematic field-line arcs.',
    tags: ['magnetism', 'field', 'demonstration'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.17, Dp = 0.11;
      // two end rails carrying the glass plates
      var railGeo = new (P.THREE.BoxGeometry)(W, 0.013, 0.014);
      g.add(mesh(railGeo, M.wood('#8a6a42'), 0, 0.0065, Dp / 2 - 0.007));
      g.add(mesh(railGeo, M.wood('#8a6a42'), 0, 0.0065, -Dp / 2 + 0.007));
      // bar magnet lying under the glass between the rails
      var magY = 0.006, magH = 0.011;
      g.add(mesh(PT.roundedBox(0.048, magH, 0.02, 0.003, 0.0012), M.paint('#c0392b'), -0.0255, magY, 0));
      g.add(mesh(PT.roundedBox(0.048, magH, 0.02, 0.003, 0.0012), M.paint('#2456a8'), 0.0255, magY, 0));
      // glass pane (field plane)
      g.add(mesh(new (P.THREE.BoxGeometry)(W - 0.01, 0.0016, Dp - 0.016), M.glass('#e8f2f4'), 0, 0.0125, 0));
      // filings: instanced chips scattered on schematic field arcs
      var THREE = P.THREE;
      var chipGeo = new (P.THREE.BoxGeometry)(0.0026, 0.0006, 0.0009);
      var chips = new THREE.InstancedMesh(chipGeo, M.darkSteel(), 190);
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s1 = v3(1, 1, 1), pos = v3(0, 0, 0);
      var idx = 0;
      var seed = 7;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      var poles = [-0.025, 0.025];
      for (var p = 0; p < 2 && idx < 190; p++) {
        for (var ring = 0; ring < 5 && idx < 190; ring++) {
          var Rr = 0.011 + ring * 0.0085;
          for (var a = 0; a < 15 && idx < 190; a++) {
            var th = (a / 14 - 0.5) * Math.PI * 0.92;
            var dir = p === 0 ? -1 : 1;
            pos.set(poles[p] + dir * Math.abs(Math.cos(th)) * Rr * 1.35, 0.0135, Math.sin(th) * Rr);
            e.set((rnd() - 0.5) * 0.5, rnd() * TAU, (rnd() - 0.5) * 0.5);
            q.setFromEuler(e);
            m4.compose(pos, q, s1);
            chips.setMatrixAt(idx++, m4);
          }
        }
      }
      // straight bridge rows between the poles
      for (var row = 0; row < 3 && idx < 190; row++) {
        for (var c = 0; c < 16 && idx < 190; c++) {
          pos.set(-0.04 + c * 0.08 / 15, 0.0135, (row - 1) * 0.006);
          e.set(0, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.3);
          q.setFromEuler(e);
          m4.compose(pos, q, s1);
          chips.setMatrixAt(idx++, m4);
        }
      }
      for (var rest = idx; rest < 190; rest++) {
        pos.set(0, -0.05, 0); q.set(0, 0, 0, 1); m4.compose(pos, q, s1);
        chips.setMatrixAt(rest, m4);
      }
      chips.instanceMatrix.needsUpdate = true;
      g.add(chips);
      // top glass + clamp strips
      g.add(mesh(new (P.THREE.BoxGeometry)(W - 0.01, 0.0016, Dp - 0.016), M.glass('#e8f2f4'), 0, 0.0155, 0));
      var clipGeo = new (P.THREE.BoxGeometry)(0.006, 0.004, Dp - 0.012);
      g.add(mesh(clipGeo, M.brass(), -W / 2 + 0.005, 0.014, 0));
      g.add(mesh(clipGeo, M.brass(), W / 2 - 0.005, 0.014, 0));
      return g;
    }
  });

  /* ================= 5. SOLENOID ================= */

  R.register({
    id: 'solenoid', name: 'Solenoid', category: 'magnetism',
    description: 'Lab solenoid: multilayer-free single-layer helical copper winding on a plastic former, pillar-mounted on a base with a/b terminals.',
    tags: ['magnetism', 'inductor', 'coil'],
    connectors: [{ id: 'a', name: 'Coil start (A)' }, { id: 'b', name: 'Coil end (B)' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-5, max: 1, step: 1e-4, default: 0.01, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.17, 0.012, 0.065, 0.006, 0.002), M.plastic('#2a2d33', 0.6), 0, 0, 0);
      g.add(base);
      var axisY = 0.038;
      // former tube
      var former = mesh(cyl(0.014, 0.014, 0.096, 20), M.plastic('#d9d4c8', 0.7), 0, axisY, 0);
      former.rotation.z = Math.PI / 2;
      g.add(former);
      // real helical winding along X
      g.add(coilAlongX(0.088, 0.0168, 62, 0.0016, 0, axisY, 0));
      // pillars
      var pilGeo = new (P.THREE.BoxGeometry)(0.014, 0.026, 0.03);
      g.add(mesh(pilGeo, M.plastic('#33373f', 0.55), -0.038, 0.025, 0));
      g.add(mesh(pilGeo, M.plastic('#33373f', 0.55), 0.038, 0.025, 0));
      // terminals + fly leads from the winding ends
      post(g, 'a', '+', -0.068, 0.012, 0.018);
      post(g, 'b', '-', 0.068, 0.012, 0.018);
      g.add(PT.lead(v3(-0.044, axisY - 0.0168, 0), v3(-0.068, 0.04, 0.016), 0.0011, M.copperWire()));
      g.add(PT.lead(v3(0.044, axisY - 0.0168, 0), v3(0.068, 0.04, 0.016), 0.0011, M.copperWire()));
      return g;
    }
  });

  /* ================= 6. ELECTROMAGNET ================= */

  R.register({
    id: 'electromagnet', name: 'Electromagnet', category: 'magnetism',
    description: 'Strong electromagnet: soft-iron rod core with a close-pitched helical winding, pole face on top, keeper bar and a/b coil terminals.',
    tags: ['magnetism', 'inductor', 'coil'],
    connectors: [{ id: 'a', name: 'Coil start (A)' }, { id: 'b', name: 'Coil end (B)' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-5, max: 1, step: 1e-4, default: 0.05, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      g.add(mesh(cyl(0.055, 0.06, 0.016, 28), M.plastic('#2a2d33', 0.6), 0, 0.008, 0));
      var rodY = 0.016 + 0.048;
      // iron core + pole face
      g.add(mesh(cyl(0.012, 0.012, 0.096, 18), M.ironCore(), 0, rodY, 0));
      g.add(mesh(cyl(0.02, 0.02, 0.006, 18), M.steel(), 0, 0.016 + 0.099, 0));
      // winding (real helix, vertical)
      var wind = mesh(PT.spring(0.0155, 0.072, 44, 0.0015), M.copperWire(), 0, 0.028, 0);
      g.add(wind);
      // keeper bar beside the base
      g.add(mesh(new (P.THREE.BoxGeometry)(0.075, 0.007, 0.018), M.steel(), 0.058, 0.0195, 0));
      // terminals + leads (winding ends exit at x=+0.0155, y=0.028/0.1)
      post(g, 'a', '+', -0.038, 0.016, -0.02);
      post(g, 'b', '-', 0.006, 0.016, -0.038);
      g.add(PT.lead(v3(0.0155, 0.031, 0), v3(-0.038, 0.052, -0.018), 0.0011, M.copperWire()));
      g.add(PT.lead(v3(0.0155, 0.097, 0), v3(0.006, 0.052, -0.036), 0.0011, M.copperWire()));
      return g;
    }
  });

  /* ================= 7. TOROIDAL COIL ================= */

  R.register({
    id: 'toroidal-coil', name: 'Toroidal coil', category: 'magnetism',
    description: 'Iron-ring toroidal inductor with a full toroidal winding (closed magnetic path), mounted on a disc base with a/b terminals.',
    tags: ['magnetism', 'inductor', 'toroid'],
    connectors: [{ id: 'a', name: 'Winding start (A)' }, { id: 'b', name: 'Winding end (B)' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-5, max: 1, step: 1e-4, default: 0.02, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      g.add(mesh(cyl(0.062, 0.068, 0.012, 28), M.plastic('#2a2d33', 0.6), 0, 0.006, 0));
      var ringR = 0.04, coreR = 0.0085;
      var coreY = 0.016 + coreR; // ring bottom rests on three pads
      // ring core (flat)
      var core = mesh(new (P.THREE.TorusGeometry)(ringR, coreR, 12, 40), M.ironCore(), 0, coreY, 0);
      core.rotation.x = Math.PI / 2;
      g.add(core);
      // real toroidal winding around the core cross-section
      var wind = mesh(PT.toroidWinding(ringR, 0.0013, 110, coreR * 0.98), M.copperWire(), 0, coreY, 0);
      g.add(wind);
      // three pads under the ring
      for (var i = 0; i < 3; i++) {
        var a = i / 3 * TAU + 0.5;
        g.add(mesh(cyl(0.005, 0.006, 0.004, 10), M.plastic('#33373f', 0.55), Math.cos(a) * ringR, 0.014, Math.sin(a) * ringR));
      }
      // terminals + fly leads
      post(g, 'a', '+', -0.048, 0.012, 0.03);
      post(g, 'b', '-', 0.048, 0.012, 0.03);
      g.add(PT.lead(v3(-(ringR + coreR + 0.001), coreY, 0), v3(-0.048, 0.046, 0.028), 0.001, M.copperWire()));
      g.add(PT.lead(v3(ringR + coreR + 0.001, coreY, 0), v3(0.048, 0.046, 0.028), 0.001, M.copperWire()));
      return g;
    }
  });

  /* ================= 8. INDUCTION COIL (RUHMKORFF) ================= */

  R.register({
    id: 'induction-coil', name: 'Induction coil (interruptor)', category: 'magnetism',
    description: 'Ruhmkorff induction coil: secondary winding over a primary on an iron core, vibrating-wire interruptor with contact screw, condenser box and HV spark-gap spheres.',
    tags: ['magnetism', 'transformer', 'high-voltage'],
    connectors: [{ id: 'a', name: 'Primary A' }, { id: 'b', name: 'Primary B' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.23, 0.016, 0.09, 0.008, 0.002), M.wood('#7a5a34'), 0, 0, 0));
      var axisY = 0.05;
      // iron core protruding at both ends
      var core = mesh(cyl(0.007, 0.007, 0.132, 14), M.ironCore(), 0, axisY, 0);
      core.rotation.z = Math.PI / 2;
      g.add(core);
      // primary tube + secondary winding (real helix)
      var prim = mesh(cyl(0.0125, 0.0125, 0.1, 16), M.plastic('#d9d4c8', 0.7), 0, axisY, 0);
      prim.rotation.z = Math.PI / 2;
      g.add(prim);
      g.add(coilAlongX(0.096, 0.0185, 56, 0.0012, 0, axisY, 0));
      // support pillars
      var pilGeo = new (P.THREE.BoxGeometry)(0.02, 0.018, 0.034);
      g.add(mesh(pilGeo, M.brass(), -0.046, 0.025, 0));
      g.add(mesh(pilGeo, M.brass(), 0.046, 0.025, 0));
      /* --- interruptor (left end) --- */
      g.add(mesh(new (P.THREE.BoxGeometry)(0.006, 0.026, 0.02), M.brass(), -0.072, 0.029, 0));
      var arm = mesh(new (P.THREE.BoxGeometry)(0.03, 0.0012, 0.008), M.darkSteel(), -0.086, 0.043, 0);
      g.add(arm);
      g.add(mesh(cyl(0.0022, 0.0022, 0.003, 10), M.silver(), -0.099, 0.0405, 0)); // platinum contact
      g.add(mesh(cyl(0.005, 0.005, 0.012, 10), M.brass(), -0.099, 0.008, 0));      // pillar
      var screw = mesh(cyl(0.0014, 0.0014, 0.022, 8), M.brass(), -0.099, 0.026, 0);
      g.add(screw);
      g.add(mesh(cyl(0.004, 0.004, 0.0035, 12), M.brass(), -0.099, 0.0385, 0));    // adjusting knob
      /* --- condenser box --- */
      g.add(mesh(PT.roundedBox(0.05, 0.036, 0.032, 0.004, 0.0012), M.wood('#9a7a4a'), -0.078, 0.016, -0.027));
      /* --- HV discharge spheres --- */
      var hvGeo = cyl(0.0028, 0.0035, 0.026, 10);
      g.add(mesh(hvGeo, M.plastic('#1d1f24', 0.5), 0.086, 0.029, 0.016));
      g.add(mesh(hvGeo, M.plastic('#1d1f24', 0.5), 0.086, 0.029, -0.016));
      g.add(mesh(new (P.THREE.SphereGeometry)(0.008, 14, 10), M.brass(), 0.086, 0.046, 0.016));
      g.add(mesh(new (P.THREE.SphereGeometry)(0.008, 14, 10), M.brass(), 0.086, 0.046, -0.016));
      // primary terminals on the rear edge
      post(g, 'a', '+', -0.03, 0.016, -0.034);
      post(g, 'b', '-', 0.0, 0.016, -0.034);
      return g;
    }
  });

  /* ================= 9. HELMHOLTZ COILS ================= */

  R.register({
    id: 'helmholtz-coils', name: 'Helmholtz coils', category: 'magnetism',
    description: 'Pair of identical coaxial coils on a common bench rail, separated by one coil radius for a uniform central field; series-wired a/b terminals.',
    tags: ['magnetism', 'coil', 'uniform-field'],
    connectors: [{ id: 'a', name: 'Coil start (A)' }, { id: 'b', name: 'Coil end (B)' }],
    params: [{ key: 'inductance', label: 'Inductance (pair, series)', type: 'number', min: 1e-5, max: 1, step: 1e-4, default: 0.02, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.3, 0.014, 0.1, 0.006, 0.002), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      var coilR = 0.066, axisY = 0.088;
      var sep = coilR; // Helmholtz condition: separation = radius
      for (var s = 0; s < 2; s++) {
        var cx = s === 0 ? -sep / 2 : sep / 2;
        // real helical winding, axis along X
        g.add(coilAlongX(0.013, coilR, 14, 0.0014, cx, axisY, 0));
        // pedestal under each coil + clamp collar (lower half ring)
        g.add(mesh(new (P.THREE.BoxGeometry)(0.026, axisY - coilR - 0.014, 0.02), M.plastic('#33373f', 0.55), cx, (axisY - coilR - 0.014) / 2 + 0.014, 0));
        var collarWrap = G();
        collarWrap.position.set(cx, axisY, 0);
        collarWrap.rotation.z = Math.PI;
        var collar = mesh(new (P.THREE.TorusGeometry)(coilR + 0.0005, 0.0022, 8, 20, Math.PI), M.plastic('#33373f', 0.55), 0, 0, 0);
        collar.rotation.y = Math.PI / 2;
        collarWrap.add(collar);
        g.add(collarWrap);
      }
      // series jumper between the coils
      g.add(PT.lead(v3(sep / 2, axisY - coilR, 0.002), v3(-sep / 2, axisY - coilR, 0.002), 0.0011, M.copperWire()));
      // terminals at the rear
      post(g, 'a', '+', -0.06, 0.014, -0.036);
      post(g, 'b', '-', 0.06, 0.014, -0.036);
      g.add(PT.lead(v3(-sep / 2, axisY - coilR, -0.002), v3(-0.06, 0.048, -0.034), 0.0011, M.copperWire()));
      g.add(PT.lead(v3(sep / 2, axisY - coilR, -0.002), v3(0.06, 0.048, -0.034), 0.0011, M.copperWire()));
      return g;
    }
  });

  /* ================= 10. GALVANOMETER ================= */

  R.register({
    id: 'galvanometer', name: 'Galvanometer', category: 'magnetism',
    description: 'Moving-coil galvanometer: bakelite case, graduated microamp dial with zero adjust, jeweled pivot needle, glass window and a/b binding posts.',
    tags: ['magnetism', 'meter', 'measurement'],
    connectors: [{ id: 'a', name: 'Terminal A (+)' }, { id: 'b', name: 'Terminal B (\u2212)' }],
    params: [{ key: 'resistance', label: 'Coil resistance', type: 'number', min: 1, max: 5000, step: 1, default: 100, unit: 'ohm' }],
    sim: { type: 'resistor', rParam: 'resistance', display: 'galvanometer' },
    create: function () {
      var g = G();
      var floorY = addFeet(g, 0.13, 0.09, 0.006, 0.005);
      var H = 0.1;
      g.add(mesh(PT.roundedBox(0.13, H, 0.09, 0.008, 0.002), M.plastic('#23262c', 0.5), 0, floorY, 0));
      // bezel + dial + window on the front face
      var bez = mesh(cyl(0.038, 0.038, 0.006, 26), M.plastic('#3a3e46', 0.4), 0, floorY + 0.062, 0.0455);
      bez.rotation.x = Math.PI / 2;
      g.add(bez);
      var dialTex = TX ? TX.dialScale({ min: -5, max: 5, majors: 2, title: 'uA' }) : null;
      g.add(mesh(new (P.THREE.PlaneGeometry)(0.056, 0.028), mapMat(dialTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, floorY + 0.066, 0.0457));
      // needle on a pivot just behind the window
      var needle = G();
      needle.name = 'needle';
      var blade = mesh(new (P.THREE.BoxGeometry)(0.0016, 0.034, 0.001), M.paint('#c0392b'), 0, 0.016, 0);
      needle.add(blade);
      needle.position.set(0, floorY + 0.04, 0.0468);
      needle.rotation.z = 0.12;
      g.add(needle);
      var glass = mesh(cyl(0.034, 0.034, 0.0012, 26), M.glass('#dfeef2'), 0, floorY + 0.062, 0.048);
      glass.rotation.x = Math.PI / 2;
      g.add(glass);
      // zero adjustor
      var zero = PT.knob(0.006, 0.005, '#d8d4c8');
      zero.rotation.x = Math.PI / 2;
      zero.position.set(0, floorY + 0.018, 0.047);
      g.add(zero);
      // terminals on top
      post(g, 'a', '+', -0.03, floorY + H, -0.018);
      post(g, 'b', '-', 0.03, floorY + H, -0.018);
      return g;
    }
  });

  /* ================= 11. MOVING-COIL METER ================= */

  R.register({
    id: 'moving-coil-meter', name: 'Moving-coil panel meter', category: 'magnetism',
    description: 'Rectangular moving-coil panel meter: cream fascia, chrome bezel, wide scale arc, pivot needle and rear a/b solder posts.',
    tags: ['magnetism', 'meter', 'measurement'],
    connectors: [{ id: 'a', name: 'Terminal A (+)' }, { id: 'b', name: 'Terminal B (\u2212)' }],
    params: [{ key: 'resistance', label: 'Coil resistance', type: 'number', min: 1, max: 5000, step: 1, default: 50, unit: 'ohm' }],
    sim: null,
    create: function () {
      var g = G();
      var floorY = addFeet(g, 0.09, 0.075, 0.005, 0.004);
      var H = 0.082, D = 0.052;
      g.add(mesh(PT.roundedBox(0.09, H, D, 0.006, 0.0016), M.plastic('#e4dfd2', 0.55), 0, floorY, 0));
      // chrome bezel frame around the window
      var bezTop = mesh(new (P.THREE.BoxGeometry)(0.08, 0.006, 0.005), M.metal('#c8ccd2', 0.25), 0, floorY + 0.071, 0.0265);
      var bezBot = mesh(new (P.THREE.BoxGeometry)(0.08, 0.006, 0.005), M.metal('#c8ccd2', 0.25), 0, floorY + 0.013, 0.0265);
      var bezL = mesh(new (P.THREE.BoxGeometry)(0.006, H - 0.02, 0.005), M.metal('#c8ccd2', 0.25), -0.037, floorY + 0.042, 0.0265);
      var bezR = mesh(new (P.THREE.BoxGeometry)(0.006, H - 0.02, 0.005), M.metal('#c8ccd2', 0.25), 0.037, floorY + 0.042, 0.0265);
      g.add(bezTop, bezBot, bezL, bezR);
      // scale plate
      var scaleTex = TX ? TX.dialScale({ min: 0, max: 10, majors: 5, title: 'mA' }) : null;
      g.add(mesh(new (P.THREE.PlaneGeometry)(0.062, 0.031), mapMat(scaleTex, M.plastic('#f6f4ec', 0.6), 0.6), 0, floorY + 0.05, 0.0265));
      // needle pivot at the bottom of the window
      var needle = G();
      needle.name = 'needle';
      var blade = mesh(new (P.THREE.BoxGeometry)(0.0014, 0.03, 0.001), M.paint('#1c1e22'), 0, 0.014, 0);
      needle.add(blade);
      needle.position.set(0, floorY + 0.024, 0.0278);
      needle.rotation.z = -0.1;
      g.add(needle);
      g.add(mesh(cyl(0.004, 0.004, 0.0022, 12), M.metal('#c8ccd2', 0.3), 0, floorY + 0.024, 0.0288));
      // glass
      g.add(mesh(new (P.THREE.PlaneGeometry)(0.068, 0.056), M.glass('#dfeef2'), 0, floorY + 0.042, 0.0292));
      // rear terminals
      post(g, 'a', '+', -0.022, 0, -0.033);
      post(g, 'b', '-', 0.022, 0, -0.033);
      return g;
    }
  });

  /* ================= 12. DC MOTOR MODEL ================= */

  R.register({
    id: 'dc-motor-model', name: 'DC motor model', category: 'magnetism',
    description: 'Open demonstration DC motor: two-pole stator magnets in a steel yoke, wound armature rotor with 3-slot commutator, carbon brushes, shaft and a/b terminals.',
    tags: ['magnetism', 'motor', 'electromagnetism'],
    connectors: [{ id: 'a', name: 'Terminal A (+)' }, { id: 'b', name: 'Terminal B (\u2212)' }],
    params: [{ key: 'resistance', label: 'Armature resistance', type: 'number', min: 0.5, max: 100, step: 0.5, default: 6, unit: 'ohm' }],
    sim: { type: 'resistor', rParam: 'resistance', display: 'motor' },
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.2, 0.014, 0.1, 0.006, 0.002), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      var ax = 0.056; // shaft axis height
      // stator yoke (U channel)
      var yokeSide = new (P.THREE.BoxGeometry)(0.11, 0.088, 0.008);
      g.add(mesh(yokeSide, M.darkSteel(), 0, 0.064, 0.036));
      g.add(mesh(yokeSide, M.darkSteel(), 0, 0.064, -0.036));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.11, 0.008, 0.08), M.darkSteel(), 0, 0.112, 0));
      // stator magnets (red N, blue S) + pole shoes, clear of the winding
      g.add(mesh(new (P.THREE.BoxGeometry)(0.052, 0.04, 0.012), M.paint('#c0392b'), 0, ax, 0.037));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.052, 0.04, 0.012), M.paint('#2456a8'), 0, ax, -0.037));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.052, 0.042, 0.003), M.steel(), 0, ax, 0.0295));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.052, 0.042, 0.003), M.steel(), 0, ax, -0.0295));
      var pmN = poleMark(g, 'N', 0.0265, ax, 0.037, 0.012); pmN.rotation.y = Math.PI / 2;
      var pmS = poleMark(g, 'S', -0.0265, ax, -0.037, 0.012); pmS.rotation.y = Math.PI / 2;
      // end brackets with bushings
      var brGeo = new (P.THREE.BoxGeometry)(0.008, 0.095, 0.09);
      g.add(mesh(brGeo, M.aluminium(), -0.058, 0.0615, 0));
      g.add(mesh(brGeo, M.aluminium(), 0.058, 0.0615, 0));
      var bush = cyl(0.008, 0.008, 0.012, 12);
      var b1 = mesh(bush, M.brass(), -0.058, ax, 0); b1.rotation.z = Math.PI / 2; g.add(b1);
      var b2 = mesh(bush, M.brass(), 0.058, ax, 0); b2.rotation.z = Math.PI / 2; g.add(b2);
      /* --- rotor (spins about X) --- */
      var rotor = G();
      rotor.name = 'rotor';
      var shaft = mesh(cyl(0.0045, 0.0045, 0.145, 10), M.steel(), 0, 0, 0);
      shaft.rotation.z = Math.PI / 2;
      rotor.add(shaft);
      var armCore = mesh(cyl(0.024, 0.024, 0.066, 18), M.darkSteel(), 0, 0, 0);
      armCore.rotation.z = Math.PI / 2;
      rotor.add(armCore);
      // laminated look: shallow groove rings
      for (var lr = 0; lr < 2; lr++) {
        var ring = mesh(new (P.THREE.TorusGeometry)(0.0242, 0.0012, 6, 20), M.steel(), -0.016 + lr * 0.032, 0, 0);
        ring.rotation.y = Math.PI / 2;
        rotor.add(ring);
      }
      // armature windings: three real helical bundles in the slots
      for (var w = 0; w < 3; w++) {
        rotor.add(coilAlongX(0.017, 0.0258, 5, 0.0011, -0.022 + w * 0.022, 0, 0));
      }
      // commutator: copper ring + segment slots
      var comm = mesh(cyl(0.011, 0.011, 0.018, 16), M.copper(), 0.043, 0, 0);
      comm.rotation.z = Math.PI / 2;
      rotor.add(comm);
      for (var sgm = 0; sgm < 4; sgm++) {
        var ang = sgm / 4 * TAU + Math.PI / 4;
        var seg = mesh(new (P.THREE.BoxGeometry)(0.019, 0.003, 0.003), M.darkSteel(), 0.043, Math.cos(ang) * 0.0112, Math.sin(ang) * 0.0112);
        seg.rotation.x = -ang;
        rotor.add(seg);
      }
      rotor.position.set(0, ax, 0);
      g.add(rotor);
      /* --- brushes (press on commutator top/bottom) --- */
      var holder = cyl(0.0055, 0.0055, 0.016, 10);
      var h1 = mesh(holder, M.brass(), 0.043, ax + 0.023, 0); g.add(h1);
      var h2 = mesh(holder, M.brass(), 0.043, ax - 0.023, 0); g.add(h2);
      g.add(mesh(new (P.THREE.BoxGeometry)(0.009, 0.007, 0.008), M.carbon(), 0.043, ax + 0.0145, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.009, 0.007, 0.008), M.carbon(), 0.043, ax - 0.0145, 0));
      // terminals + brush leads
      post(g, 'a', '+', -0.055, 0.014, -0.038);
      post(g, 'b', '-', 0.03, 0.014, -0.038);
      g.add(PT.lead(v3(0.043, ax + 0.03, 0), v3(0.02, 0.05, -0.036), 0.001, M.rubber('#c0392b')));
      g.add(PT.lead(v3(0.043, ax - 0.03, 0), v3(0.03, 0.05, -0.036), 0.001, M.rubber('#22262c')));
      return g;
    }
  });

  /* ================= 13. AC GENERATOR MODEL ================= */

  R.register({
    id: 'ac-generator-model', name: 'AC generator model', category: 'magnetism',
    description: 'Hand-cranked AC generator demonstration: rotating armature with slip rings, curved pole shoes on red/blue stator magnets, brush holders, drive pulley and a/b output terminals.',
    tags: ['magnetism', 'generator', 'electromagnetism'],
    connectors: [{ id: 'a', name: 'Output A (live)' }, { id: 'b', name: 'Output B (return)' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.24, 0.014, 0.11, 0.006, 0.002), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      var ax = 0.07;
      // yoke + curved pole shoes
      var yokeSide = new (P.THREE.BoxGeometry)(0.12, 0.086, 0.008);
      g.add(mesh(yokeSide, M.darkSteel(), 0.01, 0.072, 0.041));
      g.add(mesh(yokeSide, M.darkSteel(), 0.01, 0.072, -0.041));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.12, 0.008, 0.09), M.darkSteel(), 0.01, 0.119, 0));
      // stator magnets with N/S markings on their outer end faces
      g.add(mesh(new (P.THREE.BoxGeometry)(0.055, 0.038, 0.012), M.paint('#c0392b'), 0.01, ax, 0.034));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.055, 0.038, 0.012), M.paint('#2456a8'), 0.01, ax, -0.034));
      poleMark(g, 'N', 0.042, ax + 0.011, 0.0405, 0.011).rotation.y = -Math.PI / 2;
      poleMark(g, 'S', -0.022, ax + 0.011, -0.0405, 0.011).rotation.y = -Math.PI / 2;
      // curved pole shoes (partial cylindrical shells facing the rotor)
      var shoe = new (P.THREE.CylinderGeometry)(0.0305, 0.0305, 0.05, 16, 1, true, -0.7, 1.4);
      var sh1 = mesh(shoe, M.steel(), 0.01, ax, 0); sh1.rotation.z = Math.PI / 2; g.add(sh1);
      var shoe2 = new (P.THREE.CylinderGeometry)(0.0305, 0.0305, 0.05, 16, 1, true, Math.PI - 0.7, 1.4);
      var sh2 = mesh(shoe2, M.steel(), 0.01, ax, 0); sh2.rotation.z = Math.PI / 2; g.add(sh2);
      // end brackets + bushings
      var brGeo = new (P.THREE.BoxGeometry)(0.008, 0.1, 0.1);
      g.add(mesh(brGeo, M.aluminium(), -0.062, 0.064, 0));
      g.add(mesh(brGeo, M.aluminium(), 0.084, 0.064, 0));
      /* --- rotor --- */
      var rotor = G();
      rotor.name = 'rotor';
      var shaft = mesh(cyl(0.0045, 0.0045, 0.19, 10), M.steel(), 0, 0, 0);
      shaft.rotation.z = Math.PI / 2;
      rotor.add(shaft);
      var core = mesh(cyl(0.018, 0.018, 0.05, 16), M.ironCore(), -0.01, 0, 0);
      core.rotation.z = Math.PI / 2;
      rotor.add(core);
      // armature winding bundles
      for (var w = 0; w < 2; w++) {
        rotor.add(coilAlongX(0.016, 0.0205, 5, 0.0011, -0.023 + w * 0.026, 0, 0));
      }
      // two separate slip rings (AC output)
      var slipMat = M.copper();
      var sr1 = mesh(cyl(0.0095, 0.0095, 0.006, 16), slipMat, 0.016, 0, 0);
      sr1.rotation.z = Math.PI / 2; rotor.add(sr1);
      var sr2 = mesh(cyl(0.0095, 0.0095, 0.006, 16), slipMat, 0.028, 0, 0);
      sr2.rotation.z = Math.PI / 2; rotor.add(sr2);
      rotor.position.set(0, ax, 0);
      g.add(rotor);
      // brush holders on top of the slip rings
      var hold = cyl(0.005, 0.005, 0.016, 10);
      g.add(mesh(hold, M.brass(), 0.016, ax + 0.021, 0));
      g.add(mesh(hold, M.brass(), 0.028, ax + 0.021, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.007, 0.006, 0.007), M.carbon(), 0.016, ax + 0.0125, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.007, 0.006, 0.007), M.carbon(), 0.028, ax + 0.0125, 0));
      // drive pulley + crank handle (rear end)
      var pulley = mesh(cyl(0.026, 0.026, 0.012, 22), M.plastic('#33373f', 0.5), -0.075, ax, 0);
      pulley.rotation.z = Math.PI / 2;
      g.add(pulley);
      g.add(mesh(cyl(0.021, 0.021, 0.013, 22), M.plastic('#22262c', 0.5), -0.075, ax, 0));
      var armRod = mesh(new (P.THREE.BoxGeometry)(0.005, 0.03, 0.005), M.steel(), -0.086, ax + 0.014, 0);
      g.add(armRod);
      var crank = mesh(cyl(0.006, 0.006, 0.026, 10), M.wood('#8a6a42'), -0.086, ax + 0.03, 0);
      crank.rotation.z = Math.PI / 2;
      g.add(crank);
      // terminals + brush leads
      post(g, 'a', '+', -0.05, 0.014, -0.044);
      post(g, 'b', '-', 0.06, 0.014, -0.044);
      g.add(PT.lead(v3(0.016, ax + 0.028, 0), v3(-0.05, 0.048, -0.042), 0.001, M.rubber('#c0392b')));
      g.add(PT.lead(v3(0.028, ax + 0.028, 0), v3(0.06, 0.048, -0.042), 0.001, M.rubber('#22262c')));
      return g;
    }
  });

  /* ================= 14. RELAY ================= */

  R.register({
    id: 'relay', name: 'Electromechanical relay', category: 'magnetism',
    description: 'Open-frame relay: wound coil on an L-core, hinged armature with restore spring, COM/NO contact studs and coil terminals a/b.',
    tags: ['magnetism', 'relay', 'switch'],
    connectors: [
      { id: 'com', name: 'Common contact' }, { id: 'no', name: 'Normally open contact' },
      { id: 'a', name: 'Coil A' }, { id: 'b', name: 'Coil B' }
    ],
    params: [{ key: 'coilResistance', label: 'Coil resistance', type: 'number', min: 5, max: 5000, step: 5, default: 120, unit: 'ohm' }],
    sim: { type: 'relay' },
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.12, 0.008, 0.068, 0.005, 0.0016), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      // L-shaped iron core + heel
      g.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.052, 0.02), M.ironCore(), -0.028, 0.034, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.016, 0.008, 0.022), M.ironCore(), -0.028, 0.062, 0));
      // coil (real helix) around the vertical limb
      var coil = mesh(PT.spring(0.0175, 0.038, 20, 0.0012), M.copperWire(), -0.028, 0.012, 0);
      g.add(coil);
      g.add(mesh(cyl(0.0185, 0.0185, 0.04, 16, 1, true), M.plastic('#8a3030', 0.6), -0.028, 0.031, 0)); // bobbin
      // armature: hinged lever above the pole face
      var armature = G();
      armature.name = 'armature';
      var lever = mesh(new (P.THREE.BoxGeometry)(0.056, 0.0035, 0.016), M.darkSteel(), 0.028, 0, 0);
      armature.add(lever);
      armature.add(mesh(new (P.THREE.SphereGeometry)(0.0026, 10, 8), M.silver(), 0.052, -0.0035, 0));
      armature.position.set(-0.028, 0.07, 0);
      armature.rotation.z = 0.07;
      g.add(armature);
      // hinge pin + bracket
      g.add(mesh(cyl(0.0016, 0.0016, 0.024, 8), M.steel(), -0.028, 0.07, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.006, 0.02, 0.03), M.aluminium(), -0.028, 0.078, 0));
      // restore spring from the armature free end down to a base pin
      var spring = mesh(PT.spring(0.0035, 0.05, 10, 0.0005), M.steel(), 0.01, 0.015, 0);
      g.add(spring);
      g.add(mesh(cyl(0.0018, 0.0018, 0.012, 8), M.brass(), 0.01, 0.014, 0));
      // contact studs (COM + NO)
      var stud = cyl(0.0032, 0.0032, 0.01, 10);
      g.add(mesh(stud, M.silver(), 0.02, 0.013, 0));
      g.add(mesh(cyl(0.005, 0.005, 0.002, 10), M.brass(), 0.02, 0.009, 0));
      g.add(mesh(stud, M.silver(), 0.04, 0.013, 0));
      g.add(mesh(cyl(0.005, 0.005, 0.002, 10), M.brass(), 0.04, 0.009, 0));
      // flexible braid from armature to COM stud
      g.add(PT.lead(v3(0.024, 0.064, 0), v3(0.02, 0.018, 0), 0.0009, M.copperWire()));
      // coil terminals at the rear-left, contacts marked at the studs
      post(g, 'a', '+', -0.048, 0.008, -0.024);
      post(g, 'b', '-', -0.008, 0.008, -0.024);
      PT.mark(g, 'com', 'electrical', 0.02, 0.02, 0, {});
      PT.mark(g, 'no', 'electrical', 0.04, 0.02, 0, {});
      g.add(PT.lead(v3(-0.048, 0.03, -0.022), v3(-0.036, 0.014, -0.01), 0.0009, M.rubber('#c0392b')));
      g.add(PT.lead(v3(-0.008, 0.03, -0.022), v3(-0.02, 0.014, -0.008), 0.0009, M.rubber('#22262c')));
      return g;
    }
  });

  /* ================= 15. CATHODE-RAY TUBE ================= */

  R.register({
    id: 'cathode-ray-tube', name: 'Cathode-ray tube', category: 'magnetism',
    description: 'Evacuated CRT demonstration tube: glass neck with electron gun, X/Y deflection plates, flared cone and phosphor screen on a cradle stand with a/b/k1/k2 terminals.',
    tags: ['magnetism', 'electron', 'deflection'],
    connectors: [
      { id: 'a', name: 'Anode (A)' }, { id: 'b', name: 'Cathode/heater (B)' },
      { id: 'k1', name: 'Deflection plate K1 (vertical)' }, { id: 'k2', name: 'Deflection plate K2 (vertical)' }
    ],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.2, 0.02, 0.09, 0.005, 0.0016), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      var ax = 0.095; // envelope axis height
      var glass = M.glass('#dfeef2');
      // neck (gun end, -Z) and flared cone (+Z)
      var neck = mesh(cyl(0.017, 0.017, 0.11, 20, 1, true), glass, 0, ax, -0.06);
      neck.rotation.x = Math.PI / 2;
      g.add(neck);
      var cone = mesh(new (P.THREE.CylinderGeometry)(0.072, 0.017, 0.1, 24, 1, true), glass, 0, ax, -0.01);
      cone.rotation.x = Math.PI / 2;
      g.add(cone);
      // phosphor screen + rim
      var screen = mesh(cyl(0.072, 0.072, 0.004, 26), M.emissive('#39d67a', 0.7), 0, ax, 0.044);
      screen.rotation.x = Math.PI / 2;
      g.add(screen);
      var rim = mesh(new (P.THREE.TorusGeometry)(0.072, 0.0045, 8, 26), M.plastic('#33373f', 0.5), 0, ax, 0.042);
      g.add(rim);
      // neck cap + electron gun
      var cap = mesh(cyl(0.017, 0.017, 0.004, 20), glass, 0, ax, -0.117);
      cap.rotation.x = Math.PI / 2;
      g.add(cap);
      var gun = mesh(cyl(0.007, 0.009, 0.026, 12), M.metal('#b7bcc4', 0.35), 0, ax, -0.098);
      gun.rotation.x = Math.PI / 2;
      g.add(gun);
      g.add(mesh(cyl(0.005, 0.005, 0.002, 10), M.emissive('#7ee2a0', 0.8), 0, ax, -0.084)); // cathode glow dot
      // deflection plates: vertical pair (k1/k2) and horizontal pair
      var plate = new (P.THREE.BoxGeometry)(0.02, 0.011, 0.03);
      g.add(mesh(plate, M.brass(), 0, ax + 0.0095, -0.028));
      g.add(mesh(plate, M.brass(), 0, ax - 0.0095, -0.028));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.011, 0.02, 0.03), M.brass(), 0.0095, ax, -0.028));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.011, 0.02, 0.03), M.brass(), -0.0095, ax, -0.028));
      // cradle: front saddle + rear post with collar ring
      g.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.011, 0.036), M.plastic('#33373f', 0.55), 0, 0.0255, 0.026));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.058, 0.014), M.plastic('#33373f', 0.55), 0, 0.049, -0.09));
      var collar = mesh(new (P.THREE.TorusGeometry)(0.0195, 0.0022, 8, 18), M.plastic('#33373f', 0.55), 0, ax, -0.09);
      g.add(collar);
      // terminals along the front deck: gun a/b, plates k1/k2
      post(g, 'a', '+', -0.072, 0.02, -0.028);
      post(g, 'b', '-', -0.044, 0.02, -0.028);
      post(g, 'k1', null, 0.044, 0.02, -0.028);
      post(g, 'k2', null, 0.072, 0.02, -0.028);
      g.add(PT.lead(v3(-0.072, 0.052, -0.026), v3(-0.006, ax - 0.014, -0.09), 0.0008, M.rubber('#c0392b')));
      g.add(PT.lead(v3(-0.044, 0.052, -0.026), v3(0, ax + 0.0095 - 0.004, -0.043), 0.0008, M.rubber('#22262c')));
      g.add(PT.lead(v3(0.044, 0.052, -0.026), v3(0, ax - 0.0095 + 0.004, -0.043), 0.0008, M.rubber('#8a6ff0')));
      g.add(PT.lead(v3(0.072, 0.052, -0.026), v3(0.0095, ax, -0.043), 0.0008, M.rubber('#8a6ff0')));
      return g;
    }
  });

  /* ================= 16. DEFLECTION TUBE ================= */

  R.register({
    id: 'deflection-tube', name: 'Deflection tube (e/m)', category: 'magnetism',
    description: 'Fine-beam deflection tube: electron gun, parallel deflection plates and an internal fluorescent screen strip in a long glass envelope on a base with a/b/k1/k2 terminals.',
    tags: ['magnetism', 'electron', 'deflection'],
    connectors: [
      { id: 'a', name: 'Anode (A)' }, { id: 'b', name: 'Cathode/heater (B)' },
      { id: 'k1', name: 'Deflection plate K1' }, { id: 'k2', name: 'Deflection plate K2' }
    ],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.27, 0.014, 0.075, 0.006, 0.0018), M.wood('#7a5a34'), 0, 0, 0));
      var ax = 0.047; // tube axis height
      var glass = M.glass('#dfeef2');
      // long glass envelope along X
      var env = mesh(cyl(0.027, 0.027, 0.215, 22, 1, true), glass, 0.005, ax, 0);
      env.rotation.z = Math.PI / 2;
      g.add(env);
      // end caps
      var capL = mesh(cyl(0.027, 0.024, 0.008, 22), glass, -0.105, ax, 0);
      capL.rotation.z = Math.PI / 2; g.add(capL);
      var capR = mesh(cyl(0.027, 0.024, 0.008, 22), glass, 0.115, ax, 0);
      capR.rotation.z = Math.PI / 2; g.add(capR);
      // electron gun (left): cathode disc + anode plate with aperture
      g.add(mesh(cyl(0.008, 0.01, 0.016, 12), M.metal('#b7bcc4', 0.35), -0.085, ax, 0));
      g.add(mesh(cyl(0.005, 0.005, 0.0016, 10), M.emissive('#7ee2a0', 0.8), -0.076, ax, 0));
      var anode = mesh(new (P.THREE.TorusGeometry)(0.009, 0.0018, 6, 14), M.brass(), -0.055, ax, 0);
      anode.rotation.y = Math.PI / 2;
      g.add(anode);
      // deflection plates (vertical pair, k1 above / k2 below)
      var plate = new (P.THREE.BoxGeometry)(0.05, 0.0016, 0.02);
      g.add(mesh(plate, M.brass(), -0.005, ax + 0.0095, 0));
      g.add(mesh(plate, M.brass(), -0.005, ax - 0.0095, 0));
      // fluorescent screen strip (angled inside the envelope)
      var scr = mesh(new (P.THREE.PlaneGeometry)(0.15, 0.028), M.emissive('#6fe0a0', 0.45), 0.02, ax - 0.0135, -0.0125);
      scr.rotation.z = Math.PI / 2;
      scr.rotation.x = Math.PI / 4;
      g.add(scr);
      // beam line: gun -> plates -> screen
      var beamMat = M.emissive('#8affc0', 1.4);
      var bm = mesh(cyl(0.0007, 0.0007, 0.15, 6), beamMat, -0.005, ax, 0);
      bm.rotation.z = Math.PI / 2;
      g.add(bm);
      // saddle stands
      var sadGeo = new (P.THREE.BoxGeometry)(0.02, 0.008, 0.045);
      g.add(mesh(sadGeo, M.plastic('#33373f', 0.55), -0.07, 0.018, 0));
      g.add(mesh(sadGeo, M.plastic('#33373f', 0.55), 0.08, 0.018, 0));
      // terminals on the base front edge
      post(g, 'a', '+', -0.09, 0.014, 0.027);
      post(g, 'b', '-', -0.06, 0.014, 0.027);
      post(g, 'k1', null, 0.03, 0.014, 0.027);
      post(g, 'k2', null, 0.06, 0.014, 0.027);
      g.add(PT.lead(v3(-0.09, 0.05, 0.025), v3(-0.085, ax - 0.006, 0), 0.0008, M.rubber('#c0392b')));
      g.add(PT.lead(v3(-0.06, 0.05, 0.025), v3(-0.055, ax, 0.006), 0.0008, M.rubber('#22262c')));
      g.add(PT.lead(v3(0.03, 0.05, 0.025), v3(-0.005, ax + 0.0095, 0.011), 0.0008, M.rubber('#8a6ff0')));
      g.add(PT.lead(v3(0.06, 0.05, 0.025), v3(-0.005, ax - 0.0095, 0.011), 0.0008, M.rubber('#8a6ff0')));
      return g;
    }
  });

  /* ================= 17. VELOCITY SELECTOR ================= */

  R.register({
    id: 'velocity-selector-apparatus', name: 'Velocity selector', category: 'magnetism',
    description: 'Crossed-field velocity selector: charged particles enter a channel between capacitor plates (E vertical) with transverse magnet poles (B horizontal); only one speed exits the slit.',
    tags: ['magnetism', 'lorentz', 'demonstration'],
    connectors: [{ id: 'a', name: 'Plate supply A (top)' }, { id: 'b', name: 'Plate supply B (bottom)' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.21, 0.018, 0.11, 0.006, 0.0018), M.plastic('#2a2d33', 0.6), 0, 0, 0));
      var midY = 0.061;
      // side frames
      var frameGeo = new (P.THREE.BoxGeometry)(0.014, 0.09, 0.062);
      g.add(mesh(frameGeo, M.aluminium(), -0.068, 0.063, 0));
      g.add(mesh(frameGeo, M.aluminium(), 0.068, 0.063, 0));
      // capacitor plates (E field vertical) + insulating spacer posts outside them
      var plate = new (P.THREE.BoxGeometry)(0.118, 0.005, 0.05);
      g.add(mesh(plate, M.brass(), 0, midY + 0.023, 0));
      g.add(mesh(plate, M.brass(), 0, midY - 0.023, 0));
      var spGeo = cyl(0.0016, 0.0016, 0.0635, 8);
      for (var i = 0; i < 2; i++)
        for (var k = 0; k < 2; k++)
          g.add(mesh(spGeo, M.plastic('#8a3030', 0.6), -0.056 + i * 0.112, 0.018 + 0.03175, -0.028 + k * 0.056));
      // magnet poles front (N, red) and back (S, blue) => B across the channel
      g.add(mesh(new (P.THREE.BoxGeometry)(0.118, 0.086, 0.014), M.paint('#c0392b'), 0, midY, 0.038));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.118, 0.086, 0.014), M.paint('#2456a8'), 0, midY, -0.038));
      poleMark(g, 'N', 0.045, midY + 0.026, 0.0456, 0.013);
      poleMark(g, 'S', -0.045, midY + 0.026, -0.0456, 0.013).rotation.y = Math.PI;
      // entry slit (left frame) + exit slit (right frame): jaws above/below the beam
      var jaw = new (P.THREE.BoxGeometry)(0.006, 0.017, 0.014);
      g.add(mesh(jaw, M.darkSteel(), -0.068, midY + 0.0165, 0));
      g.add(mesh(jaw, M.darkSteel(), -0.068, midY - 0.0165, 0));
      g.add(mesh(jaw, M.darkSteel(), 0.068, midY + 0.0165, 0));
      g.add(mesh(jaw, M.darkSteel(), 0.068, midY - 0.0165, 0));
      // straight particle path through the channel
      var path = mesh(cyl(0.0009, 0.0009, 0.145, 6), M.emissive('#7ee2a0', 1.2), 0, midY, 0);
      path.rotation.z = Math.PI / 2;
      g.add(path);
      // terminals for the plate supply
      post(g, 'a', '+', -0.085, 0.018, -0.04);
      post(g, 'b', '-', 0.085, 0.018, -0.04);
      g.add(PT.lead(v3(-0.085, 0.054, -0.038), v3(-0.05, midY + 0.0255, -0.02), 0.0009, M.rubber('#c0392b')));
      g.add(PT.lead(v3(0.085, 0.054, -0.038), v3(0.05, midY - 0.0255, -0.02), 0.0009, M.rubber('#22262c')));
      return g;
    }
  });

  P.models = P.models || {};
  P.models._magnetismHelpers = { poleMark: poleMark, post: post, coilAlongX: coilAlongX, mapMat: mapMat };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
