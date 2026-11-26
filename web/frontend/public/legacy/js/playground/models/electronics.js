/* Nerdlyy Physics Playground — Electronics model factories (part 1: passives).
   Every component is assembled from procedural geometry with realistic
   proportions (meters), correctly positioned terminals, and material
   properties per part. Terminal markers are recorded by PT.mark() so the
   registry metadata, the wire system and the audits always agree. */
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

  /* Resistor-style color band palette (E12 code). */
  var BAND = {
    black: '#111111', brown: '#6b3f22', red: '#c0392b', orange: '#d35400',
    yellow: '#d9b12b', green: '#2e8b57', blue: '#2456a8', violet: '#7d5bb7',
    grey: '#8d9199', white: '#ececec', gold: '#b5985a', silver: '#c0c4cc'
  };

  function bandRing(r, colorHex, x) {
    var m = mesh(new (P.THREE.CylinderGeometry)(r * 1.04, r * 1.04, r * 0.55, 14), M.plastic(colorHex, 0.5), x, 0, 0);
    m.rotation.z = Math.PI / 2;
    return m;
  }

  /* Axial component: body along X lying at height bodyR; leads reach x=±leadSpan. */
  function axialComponent(o) {
    var g = G();
    var bodyR = o.bodyR, bodyLen = o.bodyLen, leadSpan = o.leadSpan;
    var leadR = bodyR * 0.22;
    // leads: from body end to ±leadSpan
    var leadLen = leadSpan - bodyLen / 2;
    var leadGeo = new (P.THREE.CylinderGeometry)(leadR, leadR, leadLen, 8);
    var l1 = mesh(leadGeo, M.silver(), -(bodyLen / 2 + leadLen / 2), bodyR * 0.9, 0);
    var l2 = mesh(leadGeo, M.silver(), bodyLen / 2 + leadLen / 2, bodyR * 0.9, 0);
    l1.rotation.z = Math.PI / 2; l2.rotation.z = Math.PI / 2;
    g.add(l1, l2);
    if (o.bend) { // bend leads down to reach ground plane at outer ends
      var footGeo = new (P.THREE.CylinderGeometry)(leadR, leadR, bodyR * 0.9, 8);
      var f1 = mesh(footGeo, M.silver(), -leadSpan, bodyR * 0.45, 0);
      var f2 = mesh(footGeo, M.silver(), leadSpan, bodyR * 0.45, 0);
      g.add(f1, f2);
    }
    var idA = (o.terminalNames && o.terminalNames[0]) || 'a';
    var idB = (o.terminalNames && o.terminalNames[1]) || 'b';
    PT.mark(g, idA, 'electrical', -leadSpan, 0.001, 0, { polarity: o.polarityA || null });
    PT.mark(g, idB, 'electrical', leadSpan, 0.001, 0, { polarity: o.polarityB || null });
    return { group: g, bodyR: bodyR, bodyLen: bodyLen, leadSpan: leadSpan };
  }

  /* Radial component: cylindrical body standing on two legs to ground. */
  function radialComponent(o) {
    var g = G();
    var r = o.bodyR, h = o.bodyH;
    var legH = o.legH != null ? o.legH : h * 0.9;
    var legGeo = new (P.THREE.CylinderGeometry)(r * 0.14, r * 0.14, legH, 8);
    var dx = o.legSpread != null ? o.legSpread : r * 0.7;
    var l1 = mesh(legGeo, M.silver(), -dx, legH / 2, 0);
    var l2 = mesh(legGeo, M.silver(), dx, legH / 2, 0);
    g.add(l1, l2);
    var total = legH + h;
    var body = o.bodyMesh || mesh(new (P.THREE.CylinderGeometry)(r, r, h, 20), o.bodyMat, 0, legH + h / 2, 0);
    g.add(body);
    PT.mark(g, o.terminalA || 'a', 'electrical', -dx, 0.001, 0, { polarity: o.polarityA || null });
    PT.mark(g, o.terminalB || 'b', 'electrical', dx, 0.001, 0, { polarity: o.polarityB || null });
    return { group: g, body: body, bodyTop: total };
  }

  /* LED 5mm: dome + flange + flat cathode side + long/short legs. */
  function led5mm(colorHex) {
    var g = G();
    var r = 0.0025, legH = 0.014;
    var legGeo = new (P.THREE.CylinderGeometry)(0.00025, 0.00025, legH, 8);
    var a = mesh(legGeo, M.silver(), -r * 0.75, legH / 2, 0);
    var k = mesh(new (P.THREE.CylinderGeometry)(0.00025, 0.00025, legH * 0.8, 8), M.silver(), r * 0.75, legH * 0.4, 0);
    g.add(a, k);
    var flange = mesh(new (P.THREE.CylinderGeometry)(r * 1.3, r * 1.3, 0.0008, 20), M.ledLens(colorHex), 0, legH + 0.0004, 0);
    var body = mesh(new (P.THREE.CylinderGeometry)(r, r, 0.0038, 20), M.ledLens(colorHex), 0, legH + 0.0027, 0);
    var dome = mesh(new (P.THREE.SphereGeometry)(r, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.ledLens(colorHex), 0, legH + 0.0046, 0);
    // cathode flat side: thin dark box intersecting the body edge
    var flat = mesh(new (P.THREE.BoxGeometry)(0.0006, 0.0038, r * 1.1), M.plastic('#dfeef2', 0.3), r * 0.985, legH + 0.0027, 0);
    g.add(flange, body, dome, flat);
    PT.mark(g, 'anode', 'electrical', -r * 0.75, 0.001, 0, { polarity: 'anode' });
    PT.mark(g, 'cathode', 'electrical', r * 0.75, 0.001, 0, { polarity: 'cathode' });
    g.userData.ledMaterials = [M.ledLens(colorHex)];
    return g;
  }

  /* DIP package: body + two pin rows. pins: count per row. label texture optional. */
  function dipPackage(pinsPerRow, opts) {
    opts = opts || {};
    var g = G();
    var pitch = 0.00254;
    var rowGap = 0.00762;
    var len = (pinsPerRow - 1) * pitch + 0.004;
    var w = rowGap + 0.003;
    var h = 0.0022;
    var body = mesh(PT.roundedBox(w, h, len, 0.0008, 0.0002), M.plastic('#26282c', 0.55), 0, 0, 0);
    g.add(body);
    var notch = mesh(new (P.THREE.CylinderGeometry)(0.0009, 0.0009, 0.0012, 12), M.plastic('#17181b', 0.6), 0, h + 0.0004, -len / 2 + 0.0012);
    g.add(notch);
    var pinGeo = new (P.THREE.BoxGeometry)(0.0005, 0.0005, 0.0016);
    var pinMat = M.silver();
    for (var i = 0; i < pinsPerRow; i++) {
      var z = -len / 2 + 0.003 + i * pitch;
      var p1 = mesh(pinGeo, pinMat, -rowGap / 2 + 0.0013, -0.0009, z);
      var p2 = mesh(pinGeo, pinMat, rowGap / 2 - 0.0013, -0.0009, z);
      g.add(p1, p2);
    }
    if (opts.label) {
      var tex = TX.icTop(opts.label, opts.sub);
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(w * 0.86, len * 0.7), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.6 }), 0, h + 0.0011, 0);
        plate.rotation.x = -Math.PI / 2;
        g.add(plate);
      }
    }
    var terminals = [];
    for (var s = 0; s < 2; s++) {
      for (var q = 0; q < pinsPerRow; q++) {
        var id = s === 0 ? 'pin' + (q + 1) : 'pin' + (2 * pinsPerRow - q);
        if (opts.dropPins && opts.dropPins.indexOf(id) !== -1) continue;
        if (opts.pinMap && opts.pinMap[id]) id = opts.pinMap[id];
        var x = s === 0 ? -rowGap / 2 + 0.0013 : rowGap / 2 - 0.0013;
        var zz = -len / 2 + 0.003 + q * pitch;
        PT.mark(g, id, 'electrical', x, -0.0018, zz, { size: 0.0022 });
        terminals.push(id);
      }
    }
    return g;
  }

  /* TO-92: half-cylinder flat face, 3 leads. marking text optional. */
  function to92(marking) {
    var g = G();
    var r = 0.0023, legH = 0.011;
    var body = mesh(new (P.THREE.CylinderGeometry)(r, r, r * 1.9, 20, 1, false, 0, Math.PI), M.plastic('#1d1f24', 0.55), 0, legH + r * 0.95, 0);
    body.rotation.y = Math.PI / 2;
    var flat = mesh(new (P.THREE.BoxGeometry)(r * 1.9, r * 1.86, 0.0004), M.plastic('#1d1f24', 0.5), -r * 0.02, legH + r * 0.95, -r * 0.001);
    var legGeo = new (P.THREE.CylinderGeometry)(0.00028, 0.00028, legH, 8);
    var xs = [-0.00127, 0, 0.00127];
    for (var i = 0; i < 3; i++) g.add(mesh(legGeo, M.silver(), xs[i], legH / 2, 0.0006));
    if (marking && TX) {
      var tex = TX.label([{ t: marking, size: 0.4, color: '#e8e8e8' }], { bg: '#1d1f24', w: 128, h: 64 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(r * 1.5, r * 0.9), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.6 }), 0, legH + r, -r * 0.012);
        plate.rotation.y = Math.PI;
        body.add(plate);
        plate.position.set(0, 0, -r);
      }
    }
    g.add(body, flat);
    PT.mark(g, 'pin1', 'electrical', xs[0], 0.001, 0.0006, { size: 0.0022 });
    PT.mark(g, 'pin2', 'electrical', xs[1], 0.001, 0.0006, { size: 0.0022 });
    PT.mark(g, 'pin3', 'electrical', xs[2], 0.001, 0.0006, { size: 0.0022 });
    return g;
  }

  /* TO-220: tab package with metal tab + 3 leads. pinMap renames pin1..3. */
  function to220(labelText, tabColor, pinMap) {
    var g = G();
    var w = 0.01, h = 0.009, t = 0.0046;
    var body = mesh(PT.roundedBox(w, h, t, 0.001, 0.0004), M.plastic('#1a1c20', 0.5), 0, 0.008, 0);
    var tab = mesh(new (P.THREE.BoxGeometry)(w, 0.009, 0.0014), tabColor ? M.plastic(tabColor, 0.4) : M.aluminium(), 0, 0.017, 0);
    var hole = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.0016, 12), M.darkSteel(), 0, 0.0175, 0);
    hole.rotation.x = Math.PI / 2;
    var leadGeo = new (P.THREE.CylinderGeometry)(0.0004, 0.0004, 0.012, 8);
    var xs = [-0.0026, 0, 0.0026];
    for (var i = 0; i < 3; i++) g.add(mesh(leadGeo, M.silver(), xs[i], 0.006, 0));
    if (labelText && TX) {
      var tex = TX.label([{ t: labelText, size: 0.42, color: '#e8e8e8' }], { bg: '#1a1c20', w: 256, h: 128 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(w * 0.9, h * 0.7), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.6 }), 0, 0.008, t / 2 + 0.0004);
        body.add(plate);
        plate.position.set(0, 0, t / 2 + 0.0002);
      }
    }
    g.add(body, tab, hole);
    var names = ['pin1', 'pin2', 'pin3'];
    if (pinMap) names = names.map(function (n) { return pinMap[n] || n; });
    for (var k = 0; k < 3; k++) {
      PT.mark(g, names[k], 'electrical', xs[k], 0.001, 0, { size: 0.0026 });
    }
    return g;
  }

  /* Toggle switch: base + threaded bushing + lever (animated param). */
  function toggleSwitch() {
    var g = G();
    var bush = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, 0.008, 16), M.brass(), 0, 0.004, 0);
    var leverSeat = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.005, 0.003, 12), M.darkSteel(), 0, 0.0095, 0);
    var lever = mesh(P.THREE.CapsuleGeometry ? new (P.THREE.CapsuleGeometry)(0.0013, 0.011, 4, 8) : new (P.THREE.CylinderGeometry)(0.0013, 0.0013, 0.012, 8), M.silver(), 0, 0.017, 0);
    lever.name = 'lever';
    lever.rotation.x = 0.5;
    lever.position.y = 0.017; lever.position.z = -0.003;
    var leverPivot = G();
    leverPivot.position.set(0, 0.012, 0);
    lever.position.set(0, 0.005, -0.003);
    leverPivot.add(lever);
    // terminals
    var tg = new (P.THREE.CylinderGeometry)(0.0008, 0.0008, 0.006, 8);
    var t1 = mesh(tg, M.brass(), -0.005, 0.003, -0.004);
    var t2 = mesh(tg, M.brass(), 0.005, 0.003, -0.004);
    var t3 = mesh(tg, M.brass(), 0, 0.003, 0.005);
    g.add(bush, leverSeat, leverPivot, t1, t2, t3);
    PT.mark(g, 'com', 'electrical', 0, 0.001, 0.005, {});
    PT.mark(g, 'no', 'electrical', 0.005, 0.001, -0.004, {});
    PT.mark(g, 'nc', 'electrical', -0.005, 0.001, -0.004, {});
    g.userData.lever = leverPivot;
    return g;
  }

  /* ---------- registrations: passive components ---------- */

  R.register({
    id: 'resistor-axial', name: 'Axial resistor', category: 'electronics',
    description: 'Carbon-film axial resistor with rounded body, color bands at correct positions and tinned axial leads.',
    tags: ['component', 'resistor', 'passive'],
    connectors: [{ id: 'a', name: 'Terminal A' }, { id: 'b', name: 'Terminal B' }],
    params: [{ key: 'resistance', label: 'Resistance', type: 'number', min: 0.1, max: 1e7, step: 0.1, default: 1000, unit: 'ohm' },
             { key: 'bands', label: 'Band colors', type: 'bands', default: ['brown', 'black', 'red', 'gold'] }],
    sim: { type: 'resistor', rParam: 'resistance' },
    create: function (o) {
      var g = G();
      var bodyR = 0.0013, bodyLen = 0.0062, leadSpan = 0.012;
      var ax = axialComponent({ bodyR: bodyR, bodyLen: bodyLen, leadSpan: leadSpan, bend: true });
      g.add(ax.group);
      // ceramic body with rounded ends (lathe profile)
      var pts = [];
      var prof = [[0, 0.75], [0.12, 0.95], [0.3, 1.0], [0.7, 1.0], [0.88, 0.95], [1, 0.75]];
      for (var i = 0; i < prof.length; i++) pts.push(new (P.THREE.Vector2)(bodyR * prof[i][1], (i / (prof.length - 1) - 0.5) * bodyLen));
      var body = mesh(new (P.THREE.LatheGeometry)(pts, 18), M.ceramic('#cfc49a'), 0, bodyR * 0.9, 0);
      body.rotation.z = Math.PI / 2;
      body.rotation.y = Math.PI / 2;
      g.add(body);
      // color bands (positions in body-local X, mapped around cylinder axis)
      var bands = (o && o.bands) || ['brown', 'black', 'red', 'gold'];
      var bandX = [-bodyLen * 0.3, -bodyLen * 0.1, bodyLen * 0.1, bodyLen * 0.32];
      for (var b = 0; b < bands.length && b < bandX.length; b++) {
        var ring = bandRing(bodyR, BAND[bands[b]] || BAND.brown, 0);
        ring.rotation.z = Math.PI / 2;
        ring.position.set(bandX[b], bodyR * 0.9, 0);
        g.add(ring);
      }
      return g;
    }
  });

  R.register({
    id: 'capacitor-ceramic', name: 'Ceramic capacitor', category: 'electronics',
    description: 'Disc ceramic capacitor with coated body, radial leads and value marking.',
    tags: ['component', 'capacitor', 'passive'],
    connectors: [{ id: 'a', name: 'Lead 1' }, { id: 'b', name: 'Lead 2' }],
    params: [{ key: 'capacitance', label: 'Capacitance', type: 'number', min: 1e-12, max: 1e-4, step: 1e-9, default: 1e-7, unit: 'F' }],
    sim: { type: 'capacitor', cParam: 'capacitance' },
    create: function (o) {
      var rd = radialComponent({
        bodyR: 0.0028, bodyH: 0.0032, legH: 0.008,
        bodyMat: M.ceramic('#c8a86a')
      });
      rd.group.add(rd.body);
      // marking: value text
      var tex = TX.label([{ t: '104', size: 0.5, color: '#3a2f1c' }], { bg: '#c8a86a', w: 96, h: 64 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(0.004, 0.004), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.55 }), 0, 0.0096, 0.0029);
        rd.body.add(plate);
        plate.position.set(0, 0, 0);
      }
      return rd.group;
    }
  });

  R.register({
    id: 'capacitor-electrolytic', name: 'Electrolytic capacitor', category: 'electronics',
    description: 'Aluminum electrolytic can with heat-shrink sleeve, polarity stripe and scored vent top.',
    tags: ['component', 'capacitor', 'polarized'],
    connectors: [{ id: 'plus', name: 'Positive lead', polarity: '+' }, { id: 'minus', name: 'Negative lead', polarity: '-' }],
    params: [{ key: 'capacitance', label: 'Capacitance', type: 'number', min: 1e-7, max: 1e-2, step: 1e-6, default: 4.7e-4, unit: 'F' },
             { key: 'ratedV', label: 'Rated voltage', type: 'number', min: 6.3, max: 450, step: 1, default: 25, unit: 'V' }],
    sim: { type: 'capacitor', cParam: 'capacitance', polar: true },
    create: function () {
      var r = 0.004, h = 0.011, legH = 0.007;
      var g = G();
      var legGeo = new (P.THREE.CylinderGeometry)(0.0005, 0.0005, legH, 8);
      g.add(mesh(legGeo, M.silver(), -0.0015, legH / 2, 0));
      g.add(mesh(legGeo, M.silver(), 0.0015, legH / 2, 0));
      // can
      var can = mesh(new (P.THREE.CylinderGeometry)(r, r, h, 24), M.aluminium(), 0, legH + h / 2, 0);
      g.add(can);
      // sleeve with polarity stripe (canvas texture)
      var sleeveTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#22262e'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#4b5361'; ctx.fillRect(0, 0, w * 0.12, h);           // stripe zone
        ctx.fillStyle = '#cfd3da'; ctx.font = '700 ' + (h * 0.16) + 'px "Arial",sans-serif';
        ctx.save(); ctx.translate(w * 0.4, h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center';
        ctx.fillText('470µF 25V', 0, 0); ctx.restore();
        ctx.fillStyle = '#8a9099';
        ctx.font = '700 ' + (h * 0.14) + 'px "Arial",sans-serif';
        ctx.fillText('−', w * 0.06, h * 0.2);
      }, { w: 256, h: 128, key: 'elcap-sleeve' });
      var sleeveMat = sleeveTex ? new (P.THREE.MeshStandardMaterial)({ map: sleeveTex, roughness: 0.5, metalness: 0.05 }) : M.plastic('#22262e', 0.5);
      var sleeve = mesh(new (P.THREE.CylinderGeometry)(r * 1.005, r * 1.005, h * 0.96, 24, 1, true), sleeveMat, 0, legH + h / 2, 0);
      g.add(sleeve);
      // vent top: cross-score
      var top = mesh(new (P.THREE.CylinderGeometry)(r * 0.99, r * 0.99, 0.0006, 24), M.aluminium(), 0, legH + h + 0.0002, 0);
      var score1 = mesh(new (P.THREE.BoxGeometry)(r * 1.4, 0.0004, 0.0004), M.darkSteel(), 0, legH + h + 0.0006, 0);
      var score2 = mesh(new (P.THREE.BoxGeometry)(0.0004, 0.0004, r * 1.4), M.darkSteel(), 0, legH + h + 0.0006, 0);
      g.add(top, score1, score2);
      PT.mark(g, 'plus', 'electrical', -0.0015, 0.001, 0, { polarity: '+', color: '#d64a3f' });
      PT.mark(g, 'minus', 'electrical', 0.0015, 0.001, 0, { polarity: '-', color: '#3f7fd6' });
      return g;
    }
  });

  R.register({
    id: 'capacitor-film', name: 'Film capacitor', category: 'electronics',
    description: 'Boxed polyester film capacitor with epoxy-sealed ends and printed value.',
    tags: ['component', 'capacitor', 'passive'],
    connectors: [{ id: 'a', name: 'Lead 1' }, { id: 'b', name: 'Lead 2' }],
    params: [{ key: 'capacitance', label: 'Capacitance', type: 'number', min: 1e-10, max: 1e-5, step: 1e-9, default: 1e-7, unit: 'F' }],
    sim: { type: 'capacitor', cParam: 'capacitance' },
    create: function () {
      var w = 0.0072, h = 0.005, d = 0.0028, legH = 0.005;
      var g = G();
      var legGeo = new (P.THREE.CylinderGeometry)(0.0004, 0.0004, legH, 8);
      g.add(mesh(legGeo, M.silver(), -0.002, legH / 2, 0));
      g.add(mesh(legGeo, M.silver(), 0.002, legH / 2, 0));
      var body = mesh(PT.roundedBox(w, h, d, 0.0006, 0.0003), M.plastic('#0f6e4f', 0.42), 0, legH, 0);
      g.add(body);
      var tex = TX.label([{ t: '105J 400V', size: 0.34, color: '#f2f2e9' }], { bg: '#0f6e4f', w: 256, h: 96 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(w * 0.85, h * 0.5), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.5 }), 0, legH + h * 0.5, d / 2 + 0.0002);
        g.add(plate);
      }
      PT.mark(g, 'a', 'electrical', -0.002, 0.001, 0, {});
      PT.mark(g, 'b', 'electrical', 0.002, 0.001, 0, {});
      return g;
    }
  });

  R.register({
    id: 'inductor-axial', name: 'Axial inductor', category: 'electronics',
    description: 'Axial choke with visible copper winding over a rod core.',
    tags: ['component', 'inductor', 'passive'],
    connectors: [{ id: 'a', name: 'Terminal A' }, { id: 'b', name: 'Terminal B' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-7, max: 10, step: 1e-6, default: 1e-3, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      var bodyR = 0.0022, bodyLen = 0.008, leadSpan = 0.013;
      var ax = axialComponent({ bodyR: bodyR, bodyLen: bodyLen, leadSpan: leadSpan, bend: true });
      g.add(ax.group);
      // winding: several turned rings of copper
      var turns = 11;
      for (var i = 0; i < turns; i++) {
        var x = -bodyLen * 0.38 + i * (bodyLen * 0.76 / (turns - 1));
        var ring = mesh(new (P.THREE.TorusGeometry)(bodyR * 0.92, bodyR * 0.16, 8, 16), M.copperWire(), x, bodyR * 0.9, 0);
        ring.rotation.y = Math.PI / 2;
        g.add(ring);
      }
      return g;
    }
  });

  R.register({
    id: 'inductor-toroidal', name: 'Toroidal inductor', category: 'electronics',
    description: 'Ferrite toroid core with a full helical winding and two fly leads.',
    tags: ['component', 'inductor', 'magnetic'],
    connectors: [{ id: 'a', name: 'Winding start' }, { id: 'b', name: 'Winding end' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-6, max: 1, step: 1e-5, default: 1e-2, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      var ringR = 0.011, coreR = 0.0035;
      var core = mesh(new (P.THREE.TorusGeometry)(ringR, coreR, 12, 32), M.ferrite(), 0, 0.006, 0);
      core.rotation.x = Math.PI / 2;
      g.add(core);
      var winding = mesh(PT.toroidWinding(ringR, 0.0007, 46, coreR * 0.92), M.copperWire(), 0, 0.006, 0);
      winding.rotation.x = Math.PI / 2;
      g.add(winding);
      // fly leads
      g.add(PT.lead(new (P.THREE.Vector3)(ringR + coreR, 0.006, 0), new (P.THREE.Vector3)(ringR + 0.008, 0.0012, 0.004), 0.0005));
      g.add(PT.lead(new (P.THREE.Vector3)(-(ringR + coreR), 0.006, 0), new (P.THREE.Vector3)(-(ringR + 0.008), 0.0012, -0.004), 0.0005));
      PT.mark(g, 'a', 'electrical', ringR + 0.008, 0.0012, 0.004, {});
      PT.mark(g, 'b', 'electrical', -(ringR + 0.008), 0.0012, -0.004, {});
      return g;
    }
  });

  R.register({
    id: 'inductor-ferrite-rod', name: 'Ferrite rod antenna', category: 'electronics',
    description: 'Ferrite rod with lattice-wound coil, used in tuned LC circuits.',
    tags: ['component', 'inductor', 'magnetic'],
    connectors: [{ id: 'a', name: 'Coil start' }, { id: 'b', name: 'Coil end' }],
    params: [{ key: 'inductance', label: 'Inductance', type: 'number', min: 1e-5, max: 0.1, step: 1e-4, default: 6e-4, unit: 'H' }],
    sim: { type: 'inductor', lParam: 'inductance' },
    create: function () {
      var g = G();
      var rodLen = 0.07, rodR = 0.004;
      var rod = mesh(new (P.THREE.CylinderGeometry)(rodR, rodR, rodLen, 16), M.ferrite(), 0, rodR + 0.002, 0);
      rod.rotation.z = Math.PI / 2;
      g.add(rod);
      var coil = mesh(PT.spring(rodR * 1.18, rodLen * 0.55, 60, 0.0005), M.copperWire(), -rodLen * 0.2, rodR + 0.002, 0);
      coil.rotation.z = Math.PI / 2;
      g.add(coil);
      // paper spacer between rod and coil ends
      var sp1 = mesh(new (P.THREE.CylinderGeometry)(rodR * 1.25, rodR * 1.25, 0.004, 16), M.plastic('#e6dcc3', 0.8), -rodLen * 0.42, rodR + 0.002, 0);
      sp1.rotation.z = Math.PI / 2;
      g.add(sp1);
      PT.mark(g, 'a', 'electrical', -rodLen * 0.2, 0.0012, 0, {});
      PT.mark(g, 'b', 'electrical', rodLen * 0.35, 0.0012, 0, {});
      return g;
    }
  });

  R.register({
    id: 'transformer-core', name: 'Laminated transformer', category: 'electronics',
    description: 'EI-core mains transformer with visible laminations, primary and secondary windings and solder tabs.',
    tags: ['component', 'transformer', 'magnetic'],
    connectors: [
      { id: 'p1', name: 'Primary 1' }, { id: 'p2', name: 'Primary 2' },
      { id: 's1', name: 'Secondary 1' }, { id: 's2', name: 'Secondary 2' }
    ],
    params: [{ key: 'ratio', label: 'Turns ratio Np:Ns', type: 'number', min: 0.1, max: 100, step: 0.1, default: 4, unit: '' }],
    sim: { type: 'transformer', ratioParam: 'ratio' },
    create: function () {
      var g = G();
      var W = 0.042, H = 0.036, D = 0.035;
      // laminated E-I stack: thin dark steel plates
      var lam = new (P.THREE.BoxGeometry)(W * 0.72, H * 0.5, D);
      var lamMat = M.darkSteel();
      var n = 14;
      for (var i = 0; i < n; i++) {
        var plate = mesh(lam, lamMat, 0, H * 0.5, -D / 2 + (i + 0.5) * (D / n));
        g.add(plate);
      }
      // winding bobbins left and right of center leg
      var bw = W * 0.24, bh = H * 0.46, bd = D * 0.9;
      var bob1 = mesh(PT.roundedBox(bw, bh, bd, 0.002, 0.001), M.plastic('#8a3030', 0.6), -W * 0.235, 0.004, 0);
      var bob2 = mesh(PT.roundedBox(bw, bh, bd, 0.002, 0.001), M.plastic('#2e4a8a', 0.6), W * 0.235, 0.004, 0);
      g.add(bob1, bob2);
      // exposed winding turns on the outside faces
      for (var s = 0; s < 2; s++) {
        var cx = s === 0 ? -W * 0.235 : W * 0.235;
        for (var t = 0; t < 7; t++) {
          var ring = mesh(new (P.THREE.TorusGeometry)(bd * 0.5 + 0.0006, 0.0005, 6, 18), M.copperWire(), cx, 0.004 + bh * 0.5, -bd / 2 - 0.0008 - t * 0.0011);
          g.add(ring);
        }
      }
      // solder tabs
      var tabGeo = new (P.THREE.BoxGeometry)(0.003, 0.0012, 0.005);
      var tabs = [[-W * 0.3, -0.006], [-W * 0.17, -0.006], [W * 0.17, -0.006], [W * 0.3, -0.006]];
      var ids = ['p1', 'p2', 's1', 's2'];
      for (var k = 0; k < 4; k++) {
        g.add(mesh(tabGeo, M.brass(), tabs[k][0], 0.0008, tabs[k][1]));
        PT.mark(g, ids[k], 'electrical', tabs[k][0], 0.0015, tabs[k][1] - 0.003, { size: 0.0035 });
      }
      return g;
    }
  });

  R.register({
    id: 'crystal-hc49', name: 'Quartz crystal (HC-49)', category: 'electronics',
    description: 'HC-49/S quartz crystal can with rounded metal case and frequency marking.',
    tags: ['component', 'crystal', 'oscillator'],
    connectors: [{ id: 'a', name: 'Lead 1' }, { id: 'b', name: 'Lead 2' }],
    params: [{ key: 'frequency', label: 'Frequency', type: 'number', min: 1e3, max: 5e7, step: 1e3, default: 8e6, unit: 'Hz' }],
    sim: null,
    create: function () {
      var g = G();
      var r = 0.0025, len = 0.011, legH = 0.006;
      var legGeo = new (P.THREE.CylinderGeometry)(0.00045, 0.00045, legH, 8);
      g.add(mesh(legGeo, M.silver(), -0.0025, legH / 2, 0));
      g.add(mesh(legGeo, M.silver(), 0.0025, legH / 2, 0));
      var can = mesh(new (P.THREE.CylinderGeometry)(r, r, len, 20), M.metal('#b7bcc4', 0.3), 0, legH + r, 0);
      can.rotation.z = Math.PI / 2;
      g.add(can);
      var dome1 = mesh(new (P.THREE.SphereGeometry)(r, 18, 10, 0, Math.PI / 2), M.metal('#b7bcc4', 0.3), -len / 2, legH + r, 0);
      dome1.rotation.z = -Math.PI / 2;
      var dome2 = mesh(new (P.THREE.SphereGeometry)(r, 18, 10, 0, Math.PI / 2), M.metal('#b7bcc4', 0.3), len / 2, legH + r, 0);
      dome2.rotation.z = Math.PI / 2;
      g.add(dome1, dome2);
      var tex = TX.label([{ t: '8.000', size: 0.4, color: '#26282c' }], { bg: '#b7bcc4', w: 128, h: 64 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(0.007, 0.003), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.4, metalness: 0.6 }), 0, legH + r, r + 0.0002);
        g.add(plate);
      }
      PT.mark(g, 'a', 'electrical', -0.0025, 0.001, 0, {});
      PT.mark(g, 'b', 'electrical', 0.0025, 0.001, 0, {});
      return g;
    }
  });

  R.register({
    id: 'fuse-cartridge', name: 'Cartridge fuse', category: 'electronics',
    description: 'Glass cartridge fuse with metal end caps; visible element and rating print.',
    tags: ['component', 'fuse', 'protection'],
    connectors: [{ id: 'a', name: 'Cap A' }, { id: 'b', name: 'Cap B' }],
    params: [{ key: 'rating', label: 'Current rating', type: 'number', min: 0.05, max: 20, step: 0.05, default: 2, unit: 'A' },
             { key: 'resistance', label: 'Cold resistance', type: 'number', min: 0.001, max: 10, step: 0.001, default: 0.05, unit: 'ohm' }],
    sim: { type: 'fuse', rParam: 'resistance', iMaxParam: 'rating' },
    create: function () {
      var g = G();
      var r = 0.0026, len = 0.02;
      var tube = mesh(new (P.THREE.CylinderGeometry)(r, r, len * 0.7, 18), M.glass('#e8f2f4'), 0, r + 0.002, 0);
      tube.rotation.z = Math.PI / 2;
      g.add(tube);
      var capGeo = new (P.THREE.CylinderGeometry)(r * 1.06, r * 1.06, len * 0.15, 18);
      var c1 = mesh(capGeo, M.brass(), -len * 0.425, r + 0.002, 0); c1.rotation.z = Math.PI / 2;
      var c2 = mesh(capGeo, M.brass(), len * 0.425, r + 0.002, 0); c2.rotation.z = Math.PI / 2;
      g.add(c1, c2);
      // fusible element: wavy wire
      var el = mesh(PT.spring(0.0008, len * 0.62, 6, 0.00025), M.silver(), 0, r + 0.002, 0);
      el.rotation.z = Math.PI / 2;
      g.add(el);
      PT.mark(g, 'a', 'electrical', -len * 0.52, r * 0.5 + 0.002, 0, {});
      PT.mark(g, 'b', 'electrical', len * 0.52, r * 0.5 + 0.002, 0, {});
      return g;
    }
  });

  R.register({
    id: 'switch-toggle', name: 'Toggle switch', category: 'electronics',
    description: 'SPDT panel toggle with threaded bushing, lever and three solder tags.',
    tags: ['component', 'switch', 'control'],
    connectors: [{ id: 'com', name: 'Common' }, { id: 'no', name: 'Normally open' }, { id: 'nc', name: 'Normally closed' }],
    params: [{ key: 'closed', label: 'State', type: 'select', default: 'com-no', options: [{ value: 'com-no', label: 'COM→NO closed' }, { value: 'com-nc', label: 'COM→NC closed' }, { value: 'open', label: 'Open' }] }],
    sim: { type: 'switch', stateParam: 'closed', poles: { 'com-no': ['com', 'no'], 'com-nc': ['com', 'nc'] } },
    create: function () { return toggleSwitch(); }
  });

  R.register({
    id: 'switch-rocker', name: 'Rocker switch', category: 'electronics',
    description: 'Mains rocker switch with I/O markings and snap-action rocker plate.',
    tags: ['component', 'switch', 'control'],
    connectors: [{ id: 'a', name: 'Line in' }, { id: 'b', name: 'Switched out' }],
    params: [{ key: 'closed', label: 'State', type: 'toggle', default: true }],
    sim: { type: 'switch', stateParam: 'closed', poles: { 'on': ['a', 'b'] } },
    create: function () {
      var g = G();
      var W = 0.019, H = 0.015, D = 0.013;
      g.add(mesh(PT.roundedBox(W, H, D, 0.0012, 0.0006), M.plastic('#1c1e22', 0.55), 0, 0, 0));
      var plate = mesh(PT.roundedBox(W * 0.72, H * 0.62, 0.0035, 0.001, 0.0005), M.plastic('#e8e9ec', 0.4), 0, H * 0.42, D * 0.18);
      plate.rotation.x = 0.12;
      plate.name = 'rocker';
      g.add(plate);
      var dot = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.0008, 14), M.emissive('#f2f2f2', 0.15), 0, H * 0.56, D * 0.34);
      dot.rotation.x = Math.PI / 2;
      plate.add(dot);
      var tg = new (P.THREE.CylinderGeometry)(0.0008, 0.0008, 0.008, 8);
      g.add(mesh(tg, M.brass(), -W * 0.28, 0.004, -D * 0.4));
      g.add(mesh(tg, M.brass(), W * 0.28, 0.004, -D * 0.4));
      PT.mark(g, 'a', 'electrical', -W * 0.28, 0.0012, -D * 0.42, {});
      PT.mark(g, 'b', 'electrical', W * 0.28, 0.0012, -D * 0.42, {});
      return g;
    }
  });

  R.register({
    id: 'button-push', name: 'Push button', category: 'electronics',
    description: 'Momentary push button with plunger and SPST contact pair.',
    tags: ['component', 'switch', 'control'],
    connectors: [{ id: 'a', name: 'Contact A' }, { id: 'b', name: 'Contact B' }],
    params: [{ key: 'closed', label: 'Pressed', type: 'toggle', default: false }],
    sim: { type: 'switch', stateParam: 'closed', poles: { 'on': ['a', 'b'] } },
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.012, 0.007, 0.012, 0.001, 0.0005), M.plastic('#20242c', 0.5), 0, 0, 0);
      g.add(base);
      var plunger = mesh(new (P.THREE.CylinderGeometry)(0.0032, 0.0038, 0.004, 16), M.plastic('#c0392b', 0.4), 0, 0.0085, 0);
      plunger.name = 'plunger';
      g.add(plunger);
      var ring = mesh(new (P.THREE.CylinderGeometry)(0.0042, 0.0046, 0.0012, 16), M.plastic('#2c3038', 0.5), 0, 0.0072, 0);
      g.add(ring);
      var tg = new (P.THREE.CylinderGeometry)(0.0005, 0.0005, 0.005, 8);
      g.add(mesh(tg, M.silver(), -0.004, 0.0025, -0.005));
      g.add(mesh(tg, M.silver(), 0.004, 0.0025, -0.005));
      PT.mark(g, 'a', 'electrical', -0.004, 0.0012, -0.005, {});
      PT.mark(g, 'b', 'electrical', 0.004, 0.0012, -0.005, {});
      return g;
    }
  });

  R.register({
    id: 'potentiometer-panel', name: 'Panel potentiometer', category: 'electronics',
    description: 'Rotary pot with knurled knob, shaft, threaded bushing and three lugs.',
    tags: ['component', 'potentiometer', 'variable'],
    connectors: [{ id: 'a', name: 'End 1' }, { id: 'w', name: 'Wiper' }, { id: 'b', name: 'End 2' }],
    params: [{ key: 'resistance', label: 'Track resistance', type: 'number', min: 100, max: 1e6, step: 100, default: 10000, unit: 'ohm' },
             { key: 'position', label: 'Wiper position', type: 'number', min: 0, max: 1, step: 0.01, default: 0.5, unit: '' }],
    sim: { type: 'potentiometer', rParam: 'resistance', posParam: 'position' },
    create: function () {
      var g = G();
      var body = mesh(new (P.THREE.CylinderGeometry)(0.0075, 0.0075, 0.006, 20), M.plastic('#8a6d3b', 0.55), 0, 0.003, 0);
      g.add(body);
      var bush = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.005, 14), M.brass(), 0, 0.0085, 0);
      g.add(bush);
      var shaft = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.008, 10), M.steel(), 0, 0.013, 0);
      g.add(shaft);
      var knur = mesh(new (P.THREE.CylinderGeometry)(0.0058, 0.0062, 0.0035, 24), M.plastic('#23262c', 0.5), 0, 0.0185, 0);
      knur.name = 'knob';
      g.add(knur);
      var mark = mesh(new (P.THREE.BoxGeometry)(0.0007, 0.0006, 0.005), M.emissive('#f2f2f2', 0.3), 0, 0.0198, 0.0036);
      knur.add(mark); mark.position.set(0, 0.0012, 0.0042);
      var lugGeo = new (P.THREE.BoxGeometry)(0.0012, 0.0012, 0.005);
      var lugs = [[-0.005, 0.004], [0, 0.006], [0.005, 0.004]];
      var ids = ['a', 'w', 'b'];
      for (var i = 0; i < 3; i++) {
        var lug = mesh(lugGeo, M.brass(), lugs[i][0], 0.0012, -0.007);
        lug.rotation.x = 0.4;
        g.add(lug);
        PT.mark(g, ids[i], 'electrical', lugs[i][0], 0.0015, -0.0095, { size: 0.0028 });
      }
      return g;
    }
  });

  R.register({
    id: 'potentiometer-trimmer', name: 'Trimmer resistor', category: 'electronics',
    description: 'Single-turn trimmer with ceramic substrate and brass adjuster screw.',
    tags: ['component', 'potentiometer', 'variable'],
    connectors: [{ id: 'a', name: 'End 1' }, { id: 'w', name: 'Wiper' }, { id: 'b', name: 'End 2' }],
    params: [{ key: 'resistance', label: 'Track resistance', type: 'number', min: 100, max: 1e6, step: 100, default: 100000, unit: 'ohm' },
             { key: 'position', label: 'Wiper position', type: 'number', min: 0, max: 1, step: 0.01, default: 0.5, unit: '' }],
    sim: { type: 'potentiometer', rParam: 'resistance', posParam: 'position' },
    create: function () {
      var g = G();
      var base = mesh(new (P.THREE.CylinderGeometry)(0.0045, 0.0045, 0.0025, 16), M.ceramic('#2f6e8f'), 0, 0.00125, 0);
      g.add(base);
      var screw = mesh(new (P.THREE.CylinderGeometry)(0.0011, 0.0011, 0.004, 10), M.brass(), 0, 0.004, 0);
      screw.name = 'screw';
      var slot = mesh(new (P.THREE.BoxGeometry)(0.0018, 0.0004, 0.0004), M.darkSteel(), 0, 0.0058, 0);
      g.add(screw, slot);
      var legGeo = new (P.THREE.CylinderGeometry)(0.0003, 0.0003, 0.004, 8);
      var xs = [-0.0028, 0, 0.0028];
      for (var i = 0; i < 3; i++) g.add(mesh(legGeo, M.silver(), xs[i], 0.002, 0));
      PT.mark(g, 'a', 'electrical', xs[0], 0.001, 0, { size: 0.0025 });
      PT.mark(g, 'w', 'electrical', xs[1], 0.001, 0, { size: 0.0025 });
      PT.mark(g, 'b', 'electrical', xs[2], 0.001, 0, { size: 0.0025 });
      return g;
    }
  });

  R.register({
    id: 'ldr', name: 'Photoresistor (LDR)', category: 'electronics',
    description: 'Light-dependent resistor: ceramic disc with serpentine CdS track under clear lacquer.',
    tags: ['component', 'sensor', 'passive'],
    connectors: [{ id: 'a', name: 'Lead 1' }, { id: 'b', name: 'Lead 2' }],
    params: [{ key: 'darkResistance', label: 'Dark resistance', type: 'number', min: 1e4, max: 1e8, step: 1e4, default: 2e5, unit: 'ohm' },
             { key: 'brightness', label: 'Light level (0..1)', type: 'number', min: 0, max: 1, step: 0.01, default: 0.5, unit: '' }],
    sim: { type: 'ldr', darkParam: 'darkResistance', lightParam: 'brightness' },
    create: function () {
      var g = G();
      var r = 0.004, legH = 0.007;
      var legGeo = new (P.THREE.CylinderGeometry)(0.00035, 0.00035, legH, 8);
      g.add(mesh(legGeo, M.silver(), -0.0025, legH / 2, 0));
      g.add(mesh(legGeo, M.silver(), 0.0025, legH / 2, 0));
      var disc = mesh(new (P.THREE.CylinderGeometry)(r, r, 0.0016, 20), M.ceramic('#c8b98a'), 0, legH + 0.0008, 0);
      g.add(disc);
      // serpentine track texture on top
      var ldrTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#c8b98a'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#3a2f20'; ctx.lineWidth = w * 0.045;
        ctx.beginPath();
        for (var i = 0; i <= 12; i++) {
          var x = w * (0.12 + 0.76 * i / 12);
          var y = i % 2 === 0 ? h * 0.22 : h * 0.78;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, i % 2 === 0 ? h * 0.22 : h * 0.78);
        }
        ctx.stroke();
      }, { w: 128, h: 128, key: 'ldr-track' });
      var faceMat = ldrTex ? new (P.THREE.MeshStandardMaterial)({ map: ldrTex, roughness: 0.35 }) : M.ceramic('#c8b98a');
      var face = mesh(new (P.THREE.CylinderGeometry)(r * 0.94, r * 0.94, 0.0004, 20), faceMat, 0, legH + 0.0019, 0);
      g.add(face);
      PT.mark(g, 'a', 'electrical', -0.0025, 0.001, 0, {});
      PT.mark(g, 'b', 'electrical', 0.0025, 0.001, 0, {});
      return g;
    }
  });

  R.register({
    id: 'thermistor-bead', name: 'Thermistor bead', category: 'electronics',
    description: 'NTC thermistor: glass-coated bead on fine leads with sleeve.',
    tags: ['component', 'sensor', 'passive'],
    connectors: [{ id: 'a', name: 'Lead 1' }, { id: 'b', name: 'Lead 2' }],
    params: [{ key: 'r25', label: 'Resistance at 25C', type: 'number', min: 100, max: 1e6, step: 100, default: 10000, unit: 'ohm' },
             { key: 'temperature', label: 'Temperature', type: 'number', min: -40, max: 150, step: 1, default: 25, unit: 'degC' }],
    sim: { type: 'thermistor', r25Param: 'r25', tempParam: 'temperature' },
    create: function () {
      var g = G();
      var legGeo = new (P.THREE.CylinderGeometry)(0.00028, 0.00028, 0.014, 8);
      g.add(mesh(legGeo, M.silver(), -0.0016, 0.007, 0));
      g.add(mesh(legGeo, M.silver(), 0.0016, 0.007, 0));
      var bead = mesh(new (P.THREE.SphereGeometry)(0.0016, 14, 10), M.glass('#2c3438'), 0, 0.0075, 0);
      g.add(bead);
      var sleeve = mesh(new (P.THREE.CylinderGeometry)(0.0005, 0.0005, 0.004, 8), M.rubber('#3a3f46'), 0, 0.008, 0.0014);
      sleeve.rotation.x = 0.3;
      g.add(sleeve);
      PT.mark(g, 'a', 'electrical', -0.0016, 0.001, 0, {});
      PT.mark(g, 'b', 'electrical', 0.0016, 0.001, 0, {});
      return g;
    }
  });

  /* LEDs: one factory, multiple color ids. */
  var LED_COLORS = { red: '#ff3520', green: '#2bff62', blue: '#3f6fff', yellow: '#ffd21f', white: '#f4f7ff' };
  Object.keys(LED_COLORS).forEach(function (c) {
    R.register({
      id: 'led-' + c + '-5mm', name: 'LED 5mm ' + c, category: 'electronics',
      description: '5mm through-hole LED with dome lens, flange, flat cathode side, longer anode leg.',
      tags: ['component', 'led', 'semiconductor', 'polarized'],
      connectors: [{ id: 'anode', name: 'Anode (+)', polarity: 'anode' }, { id: 'cathode', name: 'Cathode (−)', polarity: 'cathode' }],
      params: [{ key: 'forwardVoltage', label: 'Forward voltage', type: 'number', min: 1.2, max: 3.6, step: 0.05, default: c === 'blue' || c === 'white' ? 3.0 : (c === 'yellow' ? 2.1 : 1.9), unit: 'V' },
               { key: 'currentMax', label: 'Max current', type: 'number', min: 0.001, max: 0.05, step: 0.001, default: 0.02, unit: 'A' }],
      sim: { type: 'diode', led: true, vfParam: 'forwardVoltage', iMaxParam: 'currentMax', color: LED_COLORS[c] },
      create: function () { return led5mm(LED_COLORS[c]); }
    });
  });

  R.register({
    id: 'diode-signal', name: 'Signal diode (1N4148)', category: 'electronics',
    description: 'Fast switching diode: glass DO-35 body with black cathode band.',
    tags: ['component', 'diode', 'semiconductor', 'polarized'],
    connectors: [{ id: 'anode', name: 'Anode', polarity: 'anode' }, { id: 'cathode', name: 'Cathode', polarity: 'cathode' }],
    params: [{ key: 'forwardVoltage', label: 'Forward voltage', type: 'number', min: 0.4, max: 1.2, step: 0.01, default: 0.7, unit: 'V' }],
    sim: { type: 'diode', vfParam: 'forwardVoltage' },
    create: function () {
      var ax = axialComponent({ bodyR: 0.0013, bodyLen: 0.0038, leadSpan: 0.011, bend: true, polarityA: 'anode', polarityB: 'cathode', terminalNames: ['anode', 'cathode'] });
      var g = ax.group;
      var body = mesh(P.THREE.CapsuleGeometry ? new (P.THREE.CapsuleGeometry)(0.0013, 0.0024, 4, 12) : new (P.THREE.CylinderGeometry)(0.0013, 0.0013, 0.0038, 12), M.glass('#2b2219'), 0, 0.0013 * 0.9, 0);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      var bandM = bandRing(0.0013, '#1a1a1a', 0);
      bandM.rotation.z = Math.PI / 2;
      bandM.position.set(0.0011, 0.0013 * 0.9, 0);
      g.add(bandM);
      return g;
    }
  });

  R.register({
    id: 'diode-zener', name: 'Zener diode', category: 'electronics',
    description: 'Zener reference diode with grey body and cathode band; clamps at Vz in reverse.',
    tags: ['component', 'diode', 'zener', 'polarized'],
    connectors: [{ id: 'anode', name: 'Anode', polarity: 'anode' }, { id: 'cathode', name: 'Cathode', polarity: 'cathode' }],
    params: [{ key: 'forwardVoltage', label: 'Forward voltage', type: 'number', min: 0.4, max: 1.2, step: 0.01, default: 0.7, unit: 'V' },
             { key: 'zenerVoltage', label: 'Zener voltage', type: 'number', min: 1.8, max: 100, step: 0.1, default: 5.1, unit: 'V' }],
    sim: { type: 'zener', vfParam: 'forwardVoltage', vzParam: 'zenerVoltage' },
    create: function () {
      var ax = axialComponent({ bodyR: 0.0013, bodyLen: 0.0038, leadSpan: 0.011, bend: true, polarityA: 'anode', polarityB: 'cathode', terminalNames: ['anode', 'cathode'] });
      var g = ax.group;
      var body = mesh(P.THREE.CapsuleGeometry ? new (P.THREE.CapsuleGeometry)(0.0013, 0.0024, 4, 12) : new (P.THREE.CylinderGeometry)(0.0013, 0.0013, 0.0038, 12), M.plastic('#5a5e66', 0.4), 0, 0.0013 * 0.9, 0);
      body.rotation.z = Math.PI / 2;
      g.add(body);
      var bandM = bandRing(0.0013, '#1a1a1a', 0);
      bandM.rotation.z = Math.PI / 2;
      bandM.position.set(0.0011, 0.0013 * 0.9, 0);
      g.add(bandM);
      return g;
    }
  });

  R.register({
    id: 'rectifier-bridge', name: 'Bridge rectifier', category: 'electronics',
    description: 'DIP-4 bridge rectifier block with ~, + and − corner markings.',
    tags: ['component', 'rectifier', 'semiconductor'],
    connectors: [{ id: 'ac1', name: 'AC ~' }, { id: 'ac2', name: 'AC ~' }, { id: 'plus', name: 'DC +', polarity: '+' }, { id: 'minus', name: 'DC −', polarity: '-' }],
    params: [{ key: 'forwardVoltage', label: 'Forward voltage (per diode)', type: 'number', min: 0.4, max: 1.2, step: 0.01, default: 0.8, unit: 'V' }],
    sim: { type: 'bridge', vfParam: 'forwardVoltage' },
    create: function () {
      var g = G();
      var s = 0.011, h = 0.0045;
      var body = mesh(PT.roundedBox(s, h, s, 0.0008, 0.0004), M.plastic('#1b1d22', 0.5), 0, 0, 0);
      g.add(body);
      var tex = TX.build(function (ctx, w, hh) {
        ctx.fillStyle = '#1b1d22'; ctx.fillRect(0, 0, w, hh);
        ctx.fillStyle = '#d8dbe0'; ctx.font = '700 ' + (hh * 0.3) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('~', w * 0.2, hh * 0.25);
        ctx.fillText('~', w * 0.8, hh * 0.25);
        ctx.fillText('+', w * 0.8, hh * 0.78);
        ctx.fillText('−', w * 0.2, hh * 0.78);
      }, { w: 128, h: 128, key: 'bridge-face' });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(s * 0.9, s * 0.9), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.55 }), 0, h + 0.0002, 0);
        plate.rotation.x = -Math.PI / 2;
        g.add(plate);
      }
      var leadGeo = new (P.THREE.CylinderGeometry)(0.00045, 0.00045, 0.005, 8);
      var ps = [[-s * 0.3, -s * 0.3, 'ac1'], [s * 0.3, -s * 0.3, 'ac2'], [s * 0.3, s * 0.3, 'plus'], [-s * 0.3, s * 0.3, 'minus']];
      for (var i = 0; i < 4; i++) {
        g.add(mesh(leadGeo, M.silver(), ps[i][0], -0.0015, ps[i][1]));
        PT.mark(g, ps[i][2], 'electrical', ps[i][0], -0.004, ps[i][1], {
          size: 0.0026, polarity: ps[i][2] === 'plus' ? '+' : (ps[i][2] === 'minus' ? '-' : null)
        });
      }
      return g;
    }
  });

  P.models = P.models || {};
  P.models._electronicsHelpers = { dipPackage: dipPackage, to92: to92, to220: to220, BAND: BAND, G: G, mesh: mesh, led5mm: led5mm };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
