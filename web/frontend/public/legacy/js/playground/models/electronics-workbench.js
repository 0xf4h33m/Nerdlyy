/* Nerdlyy Physics Playground — Electronics model factories (part 3: workbench).
   Breadboards, boards, connectors, tools and power sources. Mechanical-only
   models carry no sim metadata; the circuit builder reports them honestly. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;
  var H = P.models._electronicsHelpers;

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }

  /* Solderless breadboard 830: base, colored rails, socket field texture, power-stripe posts. */
  function breadboard(cols, rows, railRows) {
    var g = G();
    var W = 0.165, D = 0.056, Hh = 0.0095;
    if (cols === 400) { W = 0.083; D = 0.055; }
    var base = mesh(PT.roundedBox(W, Hh, D, 0.0015, 0.0008), M.plastic('#f2efe6', 0.6), 0, 0, 0);
    g.add(base);
    var faceTex = TX.breadboardFace(cols === 400 ? 20 : 30, rows, railRows);
    if (faceTex) {
      var face = mesh(new (P.THREE.PlaneGeometry)(W * 0.98, D * 0.9), new (P.THREE.MeshStandardMaterial)({ map: faceTex, roughness: 0.62, metalness: 0 }), 0, Hh + 0.0002, 0);
      face.rotation.x = -Math.PI / 2;
      g.add(face);
    }
    // raised center channel + rail strips
    var channel = mesh(PT.roundedBox(W * 0.9, 0.0012, D * 0.09, 0.0004, 0.0002), M.plastic('#e0dcd0', 0.6), 0, Hh + 0.0006, 0);
    g.add(channel);
    if (railRows) {
      var red = mesh(PT.roundedBox(W * 0.92, 0.0008, D * 0.045, 0.0003, 0.0002), M.paint('#b03028'), 0, Hh + 0.0004, D * 0.36);
      var blue = mesh(PT.roundedBox(W * 0.92, 0.0008, D * 0.045, 0.0003, 0.0002), M.paint('#2456a8'), 0, Hh + 0.0004, -D * 0.36);
      g.add(red, blue);
    }
    // corner mounting posts
    var postGeo = new (P.THREE.CylinderGeometry)(0.002, 0.0025, 0.003, 10);
    [[-W / 2 + 0.006, -D / 2 + 0.006], [W / 2 - 0.006, -D / 2 + 0.006], [-W / 2 + 0.006, D / 2 - 0.006], [W / 2 - 0.006, D / 2 - 0.006]].forEach(function (p) {
      g.add(mesh(postGeo, M.plastic('#d9d5c9', 0.6), p[0], 0.0015, p[1]));
    });
    return g;
  }

  R.register({
    id: 'breadboard-830', name: 'Solderless breadboard 830', category: 'electronics',
    description: '830-point solderless breadboard: two 30x5 terminal strips with center channel and dual power rails.',
    tags: ['equipment', 'breadboard', 'construction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return breadboard(830, 30, 2); }
  });

  R.register({
    id: 'breadboard-400', name: 'Solderless breadboard 400', category: 'electronics',
    description: 'Compact 400-point breadboard with 20-column field and power rails.',
    tags: ['equipment', 'breadboard', 'construction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () { return breadboard(400, 20, 2); }
  });

  R.register({
    id: 'perfboard', name: 'Perfboard', category: 'electronics',
    description: 'Phenolic perfboard with isolated copper pads on a 2.54 mm grid.',
    tags: ['equipment', 'board', 'construction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.07, D = 0.05, Hh = 0.0016;
      var tex = TX.pcbFace('perf', 26, 18);
      var mat = tex ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.7 }) : M.plastic('#d8cfa8', 0.7);
      var board = mesh(new (P.THREE.BoxGeometry)(W, Hh, D), mat, 0, Hh / 2, 0);
      g.add(board);
      return g;
    }
  });

  R.register({
    id: 'pcb-prototype', name: 'Prototype PCB', category: 'electronics',
    description: 'Double-sided prototype PCB with pad grid and silkscreen border.',
    tags: ['equipment', 'board', 'construction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.06, D = 0.04, Hh = 0.0016;
      var tex = TX.pcbFace('green', 22, 14);
      var mat = tex ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.5, metalness: 0.05 }) : M.pcbGreen();
      var board = mesh(new (P.THREE.BoxGeometry)(W, Hh, D), mat, 0, Hh / 2, 0);
      g.add(board);
      // four mounting holes
      var holeGeo = new (P.THREE.CylinderGeometry)(0.0015, 0.0015, Hh * 1.2, 12);
      [[-W / 2 + 0.004, -D / 2 + 0.004], [W / 2 - 0.004, -D / 2 + 0.004], [-W / 2 + 0.004, D / 2 - 0.004], [W / 2 - 0.004, D / 2 - 0.004]].forEach(function (p) {
        g.add(mesh(holeGeo, M.plastic('#0d0e10', 0.6), p[0], Hh / 2, p[1]));
      });
      return g;
    }
  });

  R.register({
    id: 'ic-socket-8', name: 'IC socket 8-pin', category: 'electronics',
    description: 'DIP-8 machined-pin socket with dual rows and polarized notch.',
    tags: ['component', 'socket', 'construction'],
    connectors: (function () {
      var out = [];
      for (var i = 1; i <= 8; i++) out.push({ id: 'pin' + i, name: 'Pin ' + i });
      return out;
    })(),
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.0104, L = 0.0102, Hh = 0.0025;
      var body = mesh(PT.roundedBox(W, Hh, L, 0.0006, 0.0003), M.plastic('#111214', 0.6), 0, 0, 0);
      g.add(body);
      var notch = mesh(new (P.THREE.BoxGeometry)(0.0016, 0.0008, 0.0008), M.plastic('#111214', 0.6), 0, Hh, -L / 2 + 0.0008);
      g.add(notch);
      var pinGeo = new (P.THREE.BoxGeometry)(0.0006, 0.0012, 0.0006);
      for (var i = 0; i < 4; i++) {
        var z = -0.00381 + i * 0.00254;
        g.add(mesh(pinGeo, M.silver(), -W / 2 + 0.0009, -0.0006, z));
        g.add(mesh(pinGeo, M.silver(), W / 2 - 0.0009, -0.0006, z));
        PT.mark(g, 'pin' + (i + 1), 'electrical', -W / 2 + 0.0009, -0.0018, z, { size: 0.0022 });
        PT.mark(g, 'pin' + (8 - i), 'electrical', W / 2 - 0.0009, -0.0018, z, { size: 0.0022 });
      }
      return g;
    }
  });

  R.register({
    id: 'pin-header-8', name: 'Pin header 1x8', category: 'electronics',
    description: 'Single-row 2.54 mm pin header with black base and gold-plated pins.',
    tags: ['component', 'header', 'connector'],
    connectors: (function () {
      var out = [];
      for (var i = 1; i <= 8; i++) out.push({ id: 'pin' + i, name: 'Pin ' + i });
      return out;
    })(),
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.0203, 0.0025, 0.00254, 0.0004, 0.0002), M.plastic('#111214', 0.6), 0, 0.00125, 0);
      g.add(base);
      for (var i = 0; i < 8; i++) {
        var x = -0.00889 + i * 0.00254;
        var pin = mesh(new (P.THREE.CylinderGeometry)(0.0003, 0.0003, 0.006, 8), M.gold(), x, 0.005, 0);
        g.add(pin);
        var tail = mesh(new (P.THREE.BoxGeometry)(0.0005, 0.004, 0.0006), M.gold(), x, 0.0012, 0.001);
        g.add(tail);
        PT.mark(g, 'pin' + (i + 1), 'electrical', x, -0.0008, 0.001, { size: 0.0022 });
      }
      return g;
    }
  });

  R.register({
    id: 'jumper-wire', name: 'Jumper wire (M-M)', category: 'electronics',
    description: 'Flexible breadboard jumper with molded ends and visible sag.',
    tags: ['equipment', 'wire', 'connector'],
    connectors: [{ id: 'endA', name: 'End A' }, { id: 'endB', name: 'End B' }],
    params: [{ key: 'color', label: 'Color', type: 'color', default: '#d64a3f' }],
    sim: null,
    create: function (o) {
      var g = G();
      var color = (o && o.color) || '#d64a3f';
      var THREE = P.THREE;
      var a = new THREE.Vector3(-0.05, 0, 0), b = new THREE.Vector3(0.05, 0, 0);
      var curve = new THREE.QuadraticBezierCurve3(a, new THREE.Vector3(0, -0.02, 0.008), b);
      var wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.0006, 8, false), M.rubber(color));
      g.add(wire);
      var head = mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.004, 10), M.plastic(color, 0.5));
      head.position.copy(a); head.position.x -= 0.002; head.rotation.z = Math.PI / 2;
      var head2 = head.clone(); head2.position.copy(b); head2.position.x += 0.002;
      g.add(head, head2);
      PT.mark(g, 'endA', 'electrical', -0.052, 0, 0, { size: 0.003 });
      PT.mark(g, 'endB', 'electrical', 0.052, 0, 0, { size: 0.003 });
      return g;
    }
  });

  R.register({
    id: 'banana-plug-leads', name: 'Banana plug lead', category: 'electronics',
    description: 'Stackable 4 mm banana plug with flexible silicone lead.',
    tags: ['equipment', 'wire', 'connector'],
    connectors: [{ id: 'plug', name: 'Plug end' }, { id: 'tip', name: 'Bare tip' }],
    params: [{ key: 'color', label: 'Color', type: 'color', default: '#c0392b' }],
    sim: null,
    create: function (o) {
      var g = G();
      var color = (o && o.color) || '#c0392b';
      var THREE = P.THREE;
      var plug = PT.bananaPlug(color, 0);
      plug.position.y = 0;
      plug.rotation.z = Math.PI; // plug points down
      g.add(plug);
      var len = 0.09;
      var curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.03, 0), new THREE.Vector3(0.02, 0.05, 0), new THREE.Vector3(0.05, 0.02, 0));
      var wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.0011, 8, false), M.rubber(color));
      g.add(wire);
      var tip = mesh(new THREE.CylinderGeometry(0.0004, 0.0004, 0.012, 8), M.silver(), 0.052, 0.015, 0);
      tip.rotation.z = 0.4;
      g.add(tip);
      PT.mark(g, 'plug', 'electrical', 0, -0.038, 0, { size: 0.003 });
      PT.mark(g, 'tip', 'electrical', 0.057, 0.019, 0, { size: 0.003 });
      return g;
    }
  });

  R.register({
    id: 'croc-clip-lead', name: 'Alligator clip lead', category: 'electronics',
    description: 'Insulated alligator clip on a test lead for quick bench connections.',
    tags: ['equipment', 'wire', 'connector'],
    connectors: [{ id: 'clip', name: 'Clip jaws' }, { id: 'banana', name: 'Banana end' }],
    params: [{ key: 'color', label: 'Color', type: 'color', default: '#2456a8' }],
    sim: null,
    create: function (o) {
      var g = G();
      var color = (o && o.color) || '#2456a8';
      var THREE = P.THREE;
      var clip = PT.crocClip(color, 0);
      clip.position.set(0, 0, 0);
      clip.rotation.z = -0.4;
      g.add(clip);
      var len = 0.1;
      var curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.012, 0.028, 0), new THREE.Vector3(-0.05, 0.06, 0), new THREE.Vector3(-0.08, 0.03, 0));
      var wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.0011, 8, false), M.rubber(color));
      g.add(wire);
      var plug = PT.bananaPlug(color, 0);
      plug.position.set(-0.082, 0.012, 0);
      plug.rotation.z = 0.5;
      g.add(plug);
      PT.mark(g, 'clip', 'electrical', 0.014, 0.05, 0, { size: 0.003 });
      PT.mark(g, 'banana', 'electrical', -0.088, 0.005, 0, { size: 0.003 });
      return g;
    }
  });

  R.register({
    id: 'binding-post', name: 'Binding post', category: 'electronics',
    description: '4 mm panel binding post with color-coded insulator, shaft and threaded cap.',
    tags: ['equipment', 'connector', 'panel'],
    connectors: [{ id: 'post', name: 'Post top' }, { id: 'solder', name: 'Solder lug' }],
    params: [{ key: 'color', label: 'Color', type: 'color', default: '#c0392b' }],
    sim: null,
    create: function (o) {
      var g = G();
      var post = PT.bindingPost((o && o.color) || '#c0392b');
      g.add(post);
      var lug = mesh(new (P.THREE.BoxGeometry)(0.006, 0.0008, 0.004), M.brass(), 0, 0.004, -0.011);
      g.add(lug);
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.0008, 0.0008, 0.008, 8), M.brass(), 0, 0.008, -0.011);
      stem.rotation.x = Math.PI / 2;
      g.add(stem);
      PT.mark(g, 'post', 'electrical', 0, 0.037, 0, { size: 0.0032 });
      PT.mark(g, 'solder', 'electrical', 0, 0.004, -0.012, { size: 0.0032 });
      return g;
    }
  });

  R.register({
    id: 'screw-terminal-2', name: 'Screw terminal block', category: 'electronics',
    description: '2-position screw terminal with brass clamps, cage slots and printed numbers.',
    tags: ['component', 'terminal', 'connector'],
    connectors: [{ id: 't1', name: 'Terminal 1' }, { id: 't2', name: 'Terminal 2' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.0128, Hh = 0.011, D = 0.010;
      var body = mesh(PT.roundedBox(W, Hh, D, 0.0006, 0.0003), M.plastic('#1e6e46', 0.55), 0, 0, 0);
      g.add(body);
      var screwGeo = new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.0012, 12);
      var slotGeo = new (P.THREE.BoxGeometry)(0.0036, 0.0004, 0.0005);
      for (var i = 0; i < 2; i++) {
        var x = i === 0 ? -W * 0.25 : W * 0.25;
        var sc = mesh(screwGeo, M.silver(), x, Hh + 0.0004, 0);
        var sl = mesh(slotGeo, M.darkSteel(), x, Hh + 0.0009, 0);
        sl.rotation.y = i * 1.2;
        g.add(sc, sl);
        var wireHole = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, 0.001, 10), M.plastic('#0d0e10', 0.8), x, 0.002, -D / 2 + 0.001);
        g.add(wireHole);
        PT.mark(g, 't' + (i + 1), 'electrical', x, 0.0015, -D / 2 - 0.002, { size: 0.0028 });
      }
      return g;
    }
  });

  R.register({
    id: 'battery-9v', name: '9V battery (PP3)', category: 'electronics',
    description: 'PP3 alkaline battery with snap terminals and protective sleeve print.',
    tags: ['component', 'battery', 'power'],
    connectors: [{ id: 'plus', name: '+ snap', polarity: '+' }, { id: 'minus', name: '− snap', polarity: '-' }],
    params: [{ key: 'voltage', label: 'EMF', type: 'number', min: 1, max: 9.6, step: 0.1, default: 9, unit: 'V' },
             { key: 'internalResistance', label: 'Internal resistance', type: 'number', min: 0.05, max: 20, step: 0.05, default: 1.5, unit: 'ohm' }],
    sim: { type: 'voltage-source', vParam: 'voltage', rParam: 'internalResistance' },
    create: function () {
      var g = G();
      var W = 0.0265, D = 0.0175, Hh = 0.0485;
      var body = mesh(PT.roundedBox(W, Hh, D, 0.002, 0.0008), M.plastic('#1b1d22', 0.5), 0, 0, 0);
      g.add(body);
      var tex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#1b1d22'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#e8b23a'; ctx.fillRect(0, h * 0.28, w, h * 0.2);
        ctx.fillStyle = '#f4f4f0'; ctx.font = '800 ' + (h * 0.16) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center'; ctx.fillText('9V', w / 2, h * 0.42);
        ctx.font = '600 ' + (h * 0.08) + 'px "Arial",sans-serif';
        ctx.fillText('ALKALINE', w / 2, h * 0.56);
      }, { w: 128, h: 256, key: 'pp3-face' });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(W * 0.96, Hh * 0.9), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.55 }), 0, Hh * 0.5, D / 2 + 0.0005);
        g.add(plate);
      }
      // terminal snap housing
      var snap = mesh(PT.roundedBox(0.012, 0.004, 0.006, 0.0008, 0.0004), M.plastic('#2c2f35', 0.5), 0, Hh + 0.002, 0);
      g.add(snap);
      var termGeo = new (P.THREE.CylinderGeometry)(0.001, 0.001, 0.004, 10);
      var plus = mesh(termGeo, M.brass(), -0.0035, Hh + 0.005, 0);
      var minus = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.003, 10), M.brass(), 0.0035, Hh + 0.004, 0);
      g.add(plus, minus);
      PT.mark(g, 'plus', 'electrical', -0.0035, Hh + 0.008, 0, { polarity: '+', color: '#d64a3f', size: 0.0032 });
      PT.mark(g, 'minus', 'electrical', 0.0035, Hh + 0.007, 0, { polarity: '-', color: '#3f7fd6', size: 0.0032 });
      return g;
    }
  });

  R.register({
    id: 'battery-aa', name: 'AA battery', category: 'electronics',
    description: 'AA cell with steel jacket, positive nub and negative cap.',
    tags: ['component', 'battery', 'power'],
    connectors: [{ id: 'plus', name: '+ terminal', polarity: '+' }, { id: 'minus', name: '− terminal', polarity: '-' }],
    params: [{ key: 'voltage', label: 'EMF', type: 'number', min: 0.9, max: 1.65, step: 0.05, default: 1.5, unit: 'V' },
             { key: 'internalResistance', label: 'Internal resistance', type: 'number', min: 0.05, max: 5, step: 0.05, default: 0.3, unit: 'ohm' }],
    sim: { type: 'voltage-source', vParam: 'voltage', rParam: 'internalResistance' },
    create: function () {
      var g = G();
      var r = 0.0071, Hh = 0.0505;
      var body = mesh(new (P.THREE.CylinderGeometry)(r, r, Hh, 22), M.metal('#9fa6ae', 0.32), 0, Hh / 2, 0);
      body.rotation.x = Math.PI / 2;
      g.add(body);
      var nub = mesh(new (P.THREE.CylinderGeometry)(r * 0.45, r * 0.55, 0.001, 14), M.metal('#c8ccd2', 0.3), 0, Hh + 0.0005, 0);
      nub.rotation.x = Math.PI / 2;
      var cap = mesh(new (P.THREE.CylinderGeometry)(r * 0.92, r * 0.92, 0.0008, 18), M.metal('#8a9099', 0.35), 0, -0.0004, 0);
      cap.rotation.x = Math.PI / 2;
      g.add(nub, cap);
      var band = mesh(new (P.THREE.CylinderGeometry)(r * 1.005, r * 1.005, 0.004, 22, 1, true), M.plastic('#c0392b', 0.5), 0, Hh * 0.62, 0);
      band.rotation.x = Math.PI / 2;
      g.add(band);
      PT.mark(g, 'plus', 'electrical', 0, Hh + 0.002, 0, { polarity: '+', color: '#d64a3f', size: 0.0032 });
      PT.mark(g, 'minus', 'electrical', 0, -0.0015, 0, { polarity: '-', color: '#3f7fd6', size: 0.0032 });
      return g;
    }
  });

  R.register({
    id: 'battery-holder-aa', name: 'AA battery holder (x2)', category: 'electronics',
    description: 'Two-cell AA holder with series contacts, wire leads and mounting feet.',
    tags: ['equipment', 'battery', 'power'],
    connectors: [{ id: 'plus', name: 'Red lead (+)', polarity: '+' }, { id: 'minus', name: 'Black lead (−)', polarity: '-' }],
    params: [{ key: 'voltage', label: 'Total EMF (2 cells)', type: 'number', min: 1, max: 3.3, step: 0.05, default: 3, unit: 'V' }],
    sim: { type: 'voltage-source', vParam: 'voltage' },
    create: function () {
      var g = G();
      var W = 0.058, D = 0.032, Hh = 0.015;
      var box = mesh(PT.roundedBox(W, Hh, D, 0.0015, 0.0006), M.plastic('#181a1e', 0.55), 0, 0, 0);
      g.add(box);
      // cell slots
      for (var i = 0; i < 2; i++) {
        var x = i === 0 ? -W * 0.22 : W * 0.22;
        var slot = mesh(new (P.THREE.CylinderGeometry)(0.0075, 0.0075, D * 0.85, 16, 1, true), M.plastic('#0e0f12', 0.7), x, Hh * 0.62, 0);
        slot.rotation.z = Math.PI / 2;
        g.add(slot);
      }
      var contactGeo = new (P.THREE.BoxGeometry)(0.004, 0.0025, 0.008);
      [-W * 0.44, 0, W * 0.44].forEach(function (x, i) {
        g.add(mesh(contactGeo, M.brass(), x, Hh * 0.55, 0));
      });
      // leads
      g.add(PT.lead(new (P.THREE.Vector3)(-W * 0.44, Hh * 0.4, -D / 2 + 0.002), new (P.THREE.Vector3)(-W * 0.5, 0.002, -D - 0.02), 0.0006, M.rubber('#c0392b')));
      g.add(PT.lead(new (P.THREE.Vector3)(W * 0.44, Hh * 0.4, -D / 2 + 0.002), new (P.THREE.Vector3)(W * 0.5, 0.002, -D - 0.02), 0.0006, M.rubber('#17181c')));
      PT.mark(g, 'plus', 'electrical', -W * 0.5, 0.002, -D - 0.02, { polarity: '+', color: '#d64a3f', size: 0.003 });
      PT.mark(g, 'minus', 'electrical', W * 0.5, 0.002, -D - 0.02, { polarity: '-', color: '#3f7fd6', size: 0.003 });
      return g;
    }
  });

  R.register({
    id: 'soldering-iron', name: 'Soldering iron', category: 'electronics',
    description: 'Pencil soldering iron with ribbed grip, heating collar and chisel tip; bench stand included.',
    tags: ['tool', 'soldering'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // handle along X
      var handle = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.013, 0.09, 18), M.plastic('#23262c', 0.5), 0, 0.013, 0);
      handle.rotation.z = Math.PI / 2;
      g.add(handle);
      var grip = mesh(new (P.THREE.CylinderGeometry)(0.0135, 0.0135, 0.035, 18), M.rubber('#3a3f46'), -0.045, 0.013, 0);
      grip.rotation.z = Math.PI / 2;
      g.add(grip);
      var cord = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.05, 10), M.rubber('#17181c'), -0.09, 0.013, 0);
      cord.rotation.z = Math.PI / 2;
      g.add(cord);
      var collar = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.011, 0.014, 16), M.steel(), 0.052, 0.013, 0);
      collar.rotation.z = Math.PI / 2;
      g.add(collar);
      var sheath = mesh(new (P.THREE.CylinderGeometry)(0.0045, 0.0055, 0.03, 14), M.metal('#8f959d', 0.4), 0.075, 0.013, 0);
      sheath.rotation.z = Math.PI / 2;
      g.add(sheath);
      var tip = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0035, 0.018, 10), M.copper(), 0.098, 0.013, 0);
      tip.rotation.z = -Math.PI / 2;
      g.add(tip);
      // stand
      var standBase = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.05, 0.008, 20), M.metal('#4a4e55', 0.5), 0.05, 0.004, 0.06);
      g.add(standBase);
      var spring = mesh(PT.spring(0.028, 0.05, 5, 0.0015), M.steel(), 0.05, 0.01, 0.06);
      g.add(spring);
      return g;
    }
  });

  R.register({
    id: 'wire-strippers', name: 'Wire strippers', category: 'electronics',
    description: 'Self-adjusting wire stripper with ergonomic handles and cutting notch.',
    tags: ['tool', 'wire'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var THREE = P.THREE;
      // two crossing arms
      function arm(flip) {
        var a = new THREE.Group();
        var handle = mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.075, 12), M.plastic(flip ? '#c0392b' : '#2456a8', 0.45), 0, -0.037, 0);
        var steel = mesh(new THREE.BoxGeometry(0.004, 0.05, 0.01), M.steel(), 0, 0.03, 0);
        a.add(handle, steel);
        return a;
      }
      var a1 = arm(false), a2 = arm(true);
      a1.position.set(0, 0.045, 0); a1.rotation.z = 0.22;
      a2.position.set(0, 0.045, 0); a2.rotation.z = -0.22 + Math.PI;
      a2.rotation.z = Math.PI - 0.22;
      g.add(a1, a2);
      var pivot = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.012, 10), M.darkSteel(), 0, 0.045, 0);
      pivot.rotation.x = Math.PI / 2;
      g.add(pivot);
      // jaws with stripping notches
      var jaw = mesh(new THREE.BoxGeometry(0.009, 0.012, 0.006), M.steel(), 0, 0.088, 0);
      g.add(jaw);
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
