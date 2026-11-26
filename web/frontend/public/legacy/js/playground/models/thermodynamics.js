/* Nerdlyy Physics Playground — Thermodynamics model factories.
   Calorimetry, thermometry, heat transfer, gas laws and heat engines.
   Liquid contents are separate meshes named 'liquid' where applicable. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }

  /* Open glass vessel with wall thickness + liquid mesh named 'liquid'. */
  function glassVessel(o) {
    var g = G();
    var outer = mesh(new (P.THREE.CylinderGeometry)(o.r, o.rBottom != null ? o.rBottom : o.r, o.h, 26, 1, true), M.glass(o.tint), 0, o.y || o.h / 2, 0);
    outer.material.side = P.THREE.DoubleSide;
    g.add(outer);
    var bottom = mesh(new (P.THREE.CylinderGeometry)(o.rBottom != null ? o.rBottom : o.r, o.rBottom != null ? o.rBottom : o.r, 0.0012, 26), M.glass(o.tint), 0, 0.0006, 0);
    g.add(bottom);
    if (o.liquid !== false) {
      var lr = o.r * 0.94;
      var liquid = mesh(new (P.THREE.CylinderGeometry)(lr, o.rBottom != null ? o.rBottom * 0.94 : lr, (o.h - 0.004) * (o.fill != null ? o.fill : 0.6), 24), o.liquidMat || M.water(), 0, 0.002, 0);
      liquid.name = 'liquid';
      liquid.scale.y = 1; // height set by geometry; editor animates geometry/scale
      g.add(liquid);
    }
    return g;
  }

  /* ---------- calorimeter ---------- */
  R.register({
    id: 'calorimeter', name: 'Calorimeter', category: 'thermodynamics',
    description: 'Copper calorimeter can inside an insulated jacket with lid, stirrer and thermometer port.',
    tags: ['apparatus', 'heat', 'calorimetry'],
    connectors: [],
    params: [{ key: 'fill', label: 'Water fill level', type: 'number', min: 0.1, max: 0.95, step: 0.05, default: 0.6, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var jacket = mesh(new (P.THREE.CylinderGeometry)(0.052, 0.052, 0.09, 28), M.plastic('#c8ccd2', 0.5), 0, 0.045, 0);
      g.add(jacket);
      var inner = mesh(new (P.THREE.CylinderGeometry)(0.044, 0.044, 0.082, 26), M.copper(), 0, 0.045, 0);
      g.add(inner);
      var liq = mesh(new (P.THREE.CylinderGeometry)(0.04, 0.04, 0.082 * ((o && o.fill) || 0.6) - 0.004, 24), M.water(), 0, 0.008, 0);
      liq.name = 'liquid';
      g.add(liq);
      var lid = mesh(new (P.THREE.CylinderGeometry)(0.055, 0.055, 0.008, 28), M.plastic('#e8e6df', 0.6), 0, 0.094, 0);
      g.add(lid);
      // stirrer (loop handle)
      var stir = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, 0.12, 8), M.steel(), 0.02, 0.1, 0);
      stir.name = 'stirrer';
      g.add(stir);
      var loop = mesh(new (P.THREE.TorusGeometry)(0.008, 0.0012, 8, 16), M.steel(), 0.02, 0.163, 0);
      loop.rotation.x = Math.PI / 2;
      g.add(loop);
      // thermometer port
      var port = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.012, 14), M.rubber('#3a3f46'), -0.02, 0.096, 0);
      g.add(port);
      return g;
    }
  });

  /* ---------- liquid thermometer ---------- */
  R.register({
    id: 'liquid-thermometer', name: 'Liquid-in-glass thermometer', category: 'thermodynamics',
    description: 'Glass thermometer with bulb, capillary column and Celsius scale plate (−10 to 110 °C).',
    tags: ['instrument', 'temperature'],
    connectors: [],
    params: [{ key: 'temperature', label: 'Displayed temperature', type: 'number', min: -10, max: 110, step: 1, default: 22, unit: 'degC' }],
    sim: null,
    create: function (o) {
      var g = G();
      var t = ((o && o.temperature) != null ? o.temperature : 22);
      var L = 0.24;
      // stand mount: rests on a small block
      var block = mesh(PT.roundedBox(0.03, 0.006, 0.012, 0.001, 0.0004), M.plastic('#e8e6df', 0.6), 0, 0, 0);
      g.add(block);
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, L, 14), M.glass('#eef4f8'), 0, L / 2 + 0.006, 0);
      tube.material.side = P.THREE.DoubleSide;
      g.add(tube);
      var bulb = mesh(new (P.THREE.SphereGeometry)(0.008, 16, 12), M.glass('#eef4f8'), 0, 0.008, 0);
      g.add(bulb);
      // column height: from −10..110 mapped over upper 70% of length
      var frac = Math.min(1, Math.max(0, (t + 10) / 120));
      var colH = 0.02 + frac * (L * 0.62);
      var col = mesh(new (P.THREE.CylinderGeometry)(0.0011, 0.0011, colH, 8), M.paint('#c0392b'), 0, 0.012 + colH / 2, 0);
      col.name = 'column';
      g.add(col);
      // scale plate
      var plate = PT.textPlate(0.012, L * 0.9, [{ t: '°C', size: 0.12 }, { t: '110 —', size: 0.09 }, { t: '50 —', size: 0.09 }, { t: '0 —', size: 0.09 }, { t: '−10 —', size: 0.09 }], { align: 'left', bg: '#f4f2ea' });
      plate.position.set(0.0062, L / 2 + 0.006, 0);
      g.add(plate);
      return g;
    }
  });

  /* ---------- digital thermometer probe ---------- */
  R.register({
    id: 'digital-thermometer-probe', name: 'Digital thermometer + probe', category: 'thermodynamics',
    description: 'Handheld digital thermometer with steel stem probe and LCD readout.',
    tags: ['instrument', 'temperature', 'digital'],
    connectors: [],
    params: [{ key: 'temperature', label: 'Displayed temperature', type: 'number', min: -50, max: 300, step: 0.1, default: 22, unit: 'degC' }],
    sim: null,
    create: function (o) {
      var g = G();
      var body = mesh(PT.roundedBox(0.045, 0.09, 0.016, 0.004, 0.0015), M.plastic('#e8e9ec', 0.45), 0, 0.045, 0);
      g.add(body);
      var screen = PT.liveScreen(0.036, 0.02, function (ctx, w, h) {
        ctx.fillStyle = '#9fb8a0'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#12251a';
        ctx.font = '700 ' + (h * 0.66) + 'px "Consolas",monospace';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillText((((o && o.temperature) != null ? o.temperature : 22).toFixed(1)) + ' C', w * 0.94, h * 0.5);
      });
      screen.position.set(0, 0.065, 0.0085);
      g.add(screen);
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.1, 10), M.steel(), 0, -0.05, 0);
      g.add(stem);
      var tip = mesh(new (P.THREE.SphereGeometry)(0.0022, 10, 8), M.steel(), 0, -0.1, 0);
      g.add(tip);
      return g;
    }
  });

  /* ---------- hotplate ---------- */
  R.register({
    id: 'hotplate-heater', name: 'Laboratory hotplate', category: 'thermodynamics',
    description: 'Bench hotplate with ceramic top, indicator lamp and dual control knobs; heating element electrically sim-able.',
    tags: ['apparatus', 'heat', 'electrical'],
    connectors: [{ id: 'a', name: 'Line', polarity: null }, { id: 'b', name: 'Neutral', polarity: null }],
    params: [{ key: 'resistance', label: 'Element resistance', type: 'number', min: 5, max: 500, step: 5, default: 60, unit: 'ohm' },
             { key: 'power', label: 'Rated power', type: 'number', min: 100, max: 2000, step: 50, default: 1000, unit: 'W' }],
    sim: { type: 'resistor', rParam: 'resistance', display: 'heater' },
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.2, 0.05, 0.16, 0.008, 0.003), M.plastic('#3a3f46', 0.5), 0, 0, 0);
      g.add(base);
      var top = mesh(PT.roundedBox(0.17, 0.008, 0.13, 0.004, 0.002), M.ceramic('#2b2e33'), 0, 0.054, 0);
      g.add(top);
      var knob1 = PT.knob(0.016, 0.014, '#f2f2f2');
      knob1.position.set(-0.06, 0.05, 0.055);
      g.add(knob1);
      var knob2 = PT.knob(0.016, 0.014, '#f2f2f2');
      knob2.position.set(-0.015, 0.05, 0.055);
      g.add(knob2);
      var lamp = mesh(new (P.THREE.SphereGeometry)(0.005, 12, 8), M.emissive('#ff3520', 0.6), 0.035, 0.056, 0.058);
      lamp.name = 'indicatorLamp';
      g.add(lamp);
      var plate = PT.textPlate(0.05, 0.02, [{ t: 'HEAT PLATE 1000W', size: 0.4, color: '#d8dbe0' }], { bg: '#3a3f46', w: 256, h: 96 });
      plate.position.set(0.055, 0.0512, 0.058);
      plate.rotation.x = -Math.PI / 2;
      g.add(plate);
      PT.mark(g, 'a', 'electrical', -0.08, 0.001, -0.06, { size: 0.004 });
      PT.mark(g, 'b', 'electrical', -0.05, 0.001, -0.06, { size: 0.004 });
      return g;
    }
  });

  /* ---------- heat sink ---------- */
  R.register({
    id: 'heat-sink', name: 'Heat sink', category: 'thermodynamics',
    description: 'Extruded aluminum finned heat sink with base plate and mounting holes.',
    tags: ['component', 'heat', 'passive'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(new (P.THREE.BoxGeometry)(0.08, 0.008, 0.06), M.aluminium(), 0, 0.004, 0);
      g.add(base);
      var finGeo = new (P.THREE.BoxGeometry)(0.075, 0.032, 0.0022);
      var finMat = M.aluminium();
      for (var i = 0; i < 14; i++) {
        var fin = mesh(finGeo, finMat, 0, 0.024, -0.026 + i * 0.004);
        g.add(fin);
      }
      var holeGeo = new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.0016, 10);
      [-0.025, 0.025].forEach(function (x) {
        g.add(mesh(holeGeo, M.darkSteel(), x, 0.0088, 0));
      });
      return g;
    }
  });

  /* ---------- thermal conductivity apparatus ---------- */
  R.register({
    id: 'thermal-conductivity-apparatus', name: 'Thermal conductivity apparatus', category: 'thermodynamics',
    description: 'Composite bar conduction rig: steam chest, test rods of different metals, water-jacket cups with thermometers.',
    tags: ['apparatus', 'heat', 'conduction'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // steam chest (left)
      var chest = mesh(PT.roundedBox(0.07, 0.1, 0.1, 0.004, 0.002), M.copper(), -0.14, 0, 0);
      g.add(chest);
      var lid = mesh(PT.roundedBox(0.075, 0.012, 0.105, 0.004, 0.002), M.brass(), -0.14, 0.104, 0);
      g.add(lid);
      // three rods of different metals
      var mats = [M.copper(), M.brass(), M.steel()];
      for (var i = 0; i < 3; i++) {
        var y = 0.02 + i * 0.03;
        var rod = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.16, 12), mats[i], -0.025, y, 0);
        rod.rotation.z = Math.PI / 2;
        g.add(rod);
        // wax dots along rod
        for (var d = 0; d < 4; d++) {
          var dot = mesh(new (P.THREE.SphereGeometry)(0.004, 8, 6), M.paint('#d9b12b'), 0.01 + d * 0.035, y, 0);
          dot.scale.y = 0.35;
          g.add(dot);
        }
        // collection cup
        var cup = mesh(new (P.THREE.CylinderGeometry)(0.02, 0.017, 0.024, 16), M.glass('#eef4f8'), 0.075, y - 0.008, 0);
        cup.material.side = P.THREE.DoubleSide;
        g.add(cup);
      }
      // feet
      [[-0.17, 0.04], [-0.11, 0.04]].forEach(function (p) {
        g.add(PT.foot(0.01));
        g.children[g.children.length - 1].position.set(p[0], 0, 0.04);
        g.add(PT.foot(0.01));
        g.children[g.children.length - 1].position.set(p[0], 0, -0.04);
      });
      return g;
    }
  });

  /* ---------- vacuum flask ---------- */
  R.register({
    id: 'vacuum-flask', name: 'Vacuum flask (Dewar)', category: 'thermodynamics',
    description: 'Double-walled Dewar with silvered walls, cork stopper and protective base.',
    tags: ['apparatus', 'insulation'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var shell = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.038, 0.22, 26, 1, true), M.plastic('#c8ccd2', 0.35), 0, 0.11, 0);
      shell.material.side = P.THREE.DoubleSide;
      g.add(shell);
      var base = mesh(new (P.THREE.CylinderGeometry)(0.042, 0.046, 0.02, 26), M.plastic('#3a3f46', 0.55), 0, 0.01, 0);
      g.add(base);
      // silvered inner wall glimpse at the open mouth
      var innerGlimpse = mesh(new (P.THREE.CylinderGeometry)(0.038, 0.033, 0.01, 24, 1, true), M.mirror(), 0, 0.216, 0);
      innerGlimpse.material.side = P.THREE.DoubleSide;
      g.add(innerGlimpse);
      var cork = mesh(new (P.THREE.CylinderGeometry)(0.036, 0.032, 0.025, 22), M.wood('#c8a86a'), 0, 0.23, 0);
      cork.name = 'stopper';
      g.add(cork);
      var neck = mesh(new (P.THREE.TorusGeometry)(0.041, 0.0035, 10, 24), M.plastic('#3a3f46', 0.5), 0, 0.223, 0);
      neck.rotation.x = Math.PI / 2;
      g.add(neck);
      return g;
    }
  });

  /* ---------- piston-cylinder ---------- */
  R.register({
    id: 'piston-cylinder', name: 'Piston-cylinder', category: 'thermodynamics',
    description: 'Glass cylinder with sliding piston, sealed gas volume and attached pressure gauge.',
    tags: ['apparatus', 'gas-laws'],
    connectors: [],
    params: [{ key: 'pistonPosition', label: 'Piston position (0..1)', type: 'number', min: 0.1, max: 0.95, step: 0.01, default: 0.5, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var pos = o && o.pistonPosition != null ? o.pistonPosition : 0.5;
      var Hh = 0.2, r = 0.025;
      var cyl = mesh(new (P.THREE.CylinderGeometry)(r, r, Hh, 24, 1, true), M.glass('#eef4f8'), 0, 0.03 + Hh / 2, 0);
      cyl.material.side = P.THREE.DoubleSide;
      g.add(cyl);
      var bottom = mesh(new (P.THREE.CylinderGeometry)(r, r, 0.008, 24), M.steel(), 0, 0.026, 0);
      g.add(bottom);
      var trapped = mesh(new (P.THREE.CylinderGeometry)(r * 0.93, r * 0.93, (Hh - 0.02) * pos, 22), M.water(), 0, 0.032, 0);
      trapped.name = 'liquid';
      g.add(trapped);
      var py = 0.032 + (Hh - 0.02) * pos;
      var piston = mesh(new (P.THREE.CylinderGeometry)(r * 0.96, r * 0.96, 0.014, 22), M.plastic('#3a3f46', 0.4), 0, py, 0);
      piston.name = 'piston';
      g.add(piston);
      var rod = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.1, 10), M.steel(), 0, py + 0.05, 0);
      rod.name = 'pistonRod';
      g.add(rod);
      var handle = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.05, 12), M.plastic('#c0392b', 0.45), 0, py + 0.1, 0);
      handle.rotation.x = Math.PI / 2;
      handle.name = 'pistonHandle';
      g.add(handle);
      // pressure gauge on side
      var gp = G();
      var dial = mesh(new (P.THREE.CylinderGeometry)(0.018, 0.018, 0.008, 20), M.brass(), 0, 0, 0);
      dial.rotation.x = Math.PI / 2;
      var face = mesh(new (P.THREE.CircleGeometry)(0.016, 20), M.plastic('#f4f2ea', 0.5), 0, 0, 0.0042);
      var needle = mesh(new (P.THREE.BoxGeometry)(0.0012, 0.012, 0.0008), M.paint('#c0392b'), 0, 0.004, 0.005);
      needle.name = 'needle';
      var scaleTex = TX.dialScale({ min: 0, max: 400, title: 'kPa', majors: 4 });
      if (scaleTex) {
        var scalePlate = mesh(new (P.THREE.PlaneGeometry)(0.028, 0.014), new (P.THREE.MeshStandardMaterial)({ map: scaleTex, roughness: 0.5 }), 0, 0, 0.0043);
        gp.add(scalePlate);
      }
      gp.add(dial, face, needle);
      gp.position.set(r + 0.02, 0.08, 0);
      gp.rotation.y = Math.PI / 2;
      g.add(gp);
      // stand feet
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.03, 0.035, 0.01, 18), M.darkSteel(), 0, 0.005, 0));
      return g;
    }
  });

  /* ---------- gas syringe chamber ---------- */
  R.register({
    id: 'gas-syringe-chamber', name: 'Gas syringe', category: 'thermodynamics',
    description: 'Large-barrel gas syringe with plunger, volume scale and luer nozzle.',
    tags: ['apparatus', 'gas-laws'],
    connectors: [],
    params: [{ key: 'volumeFraction', label: 'Plunger position (0..1)', type: 'number', min: 0.05, max: 0.98, step: 0.01, default: 0.6, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var f = o && o.volumeFraction != null ? o.volumeFraction : 0.6;
      var L = 0.13, r = 0.014;
      var barrel = mesh(new (P.THREE.CylinderGeometry)(r, r, L, 20, 1, true), M.glass('#eef4f8'), 0, L / 2 + 0.008, 0);
      barrel.rotation.x = Math.PI / 2;
      barrel.material.side = P.THREE.DoubleSide;
      barrel.position.z = 0;
      barrel.position.y = 0.014;
      g.add(barrel);
      // horizontal barrel: rotate group convention — place along +X instead
      barrel.rotation.x = 0;
      barrel.rotation.z = Math.PI / 2;
      barrel.position.set(L / 2 + 0.014, 0.018, 0);
      var liquid = mesh(new (P.THREE.CylinderGeometry)(r * 0.9, r * 0.9, L * f, 18), M.glass('#dbe9f2'), 0.014 + L * f / 2, 0.018, 0);
      liquid.rotation.z = Math.PI / 2;
      liquid.name = 'liquid';
      g.add(liquid);
      var py = 0.014 + L * f;
      var plunger = mesh(new (P.THREE.CylinderGeometry)(r * 0.96, r * 0.96, 0.012, 18), M.rubber('#3a3f46'), py, 0.018, 0);
      plunger.rotation.z = Math.PI / 2;
      plunger.name = 'piston';
      g.add(plunger);
      var rod = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.05, 10), M.steel(), py + 0.03, 0.018, 0);
      rod.rotation.z = Math.PI / 2;
      g.add(rod);
      var thumb = mesh(new (P.THREE.BoxGeometry)(0.008, 0.004, 0.03), M.plastic('#c0392b', 0.45), py + 0.055, 0.018, 0);
      g.add(thumb);
      var nozzle = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.005, 0.016, 10), M.plastic('#e8e9ec', 0.5), 0.006, 0.018, 0);
      nozzle.rotation.z = Math.PI / 2;
      g.add(nozzle);
      var tip = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, 0.02, 8), M.plastic('#c8ccd2', 0.4), 0.022, 0.018, 0);
      tip.rotation.z = Math.PI / 2;
      g.add(tip);
      return g;
    }
  });

  /* ---------- Boyle's law PV apparatus ---------- */
  R.register({
    id: 'pv-apparatus', name: "Boyle's law apparatus", category: 'thermodynamics',
    description: 'Vertical glass column with trapped air column, oil reservoir and calibrated scale on a board.',
    tags: ['apparatus', 'gas-laws'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var board = mesh(PT.roundedBox(0.09, 0.5, 0.014, 0.003, 0.001), M.wood('#a0763f'), 0, 0.25, -0.012);
      g.add(board);
      var col = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.4, 14), M.glass('#eef4f8'), 0, 0.26, 0);
      col.material.side = P.THREE.DoubleSide;
      g.add(col);
      // trapped air at top, oil below
      var air = mesh(new (P.THREE.CylinderGeometry)(0.0068, 0.0068, 0.1, 12), M.glass('#dbe9f2'), 0, 0.41, 0);
      air.name = 'trappedAir';
      g.add(air);
      var oil = mesh(new (P.THREE.CylinderGeometry)(0.0068, 0.0068, 0.14, 12), M.oil(), 0, 0.29, 0);
      oil.name = 'liquid';
      g.add(oil);
      // reservoir bulb at base
      var bulb = mesh(new (P.THREE.SphereGeometry)(0.03, 18, 14), M.glass('#eef4f8'), 0, 0.045, 0);
      bulb.material.side = P.THREE.DoubleSide;
      g.add(bulb);
      var oilRes = mesh(new (P.THREE.SphereGeometry)(0.026, 16, 12), M.oil(), 0, 0.045, 0);
      oilRes.name = 'reservoirLiquid';
      g.add(oilRes);
      // scale strips
      var s1 = PT.textPlate(0.016, 0.4, [{ t: '0.45', size: 0.06 }, { t: '0.40', size: 0.06 }, { t: '0.35', size: 0.06 }, { t: '0.30', size: 0.06 }, { t: '0.25', size: 0.06 }, { t: '0.20', size: 0.06 }, { t: '0.15', size: 0.06 }], { align: 'left', bg: '#f4f2ea' });
      s1.position.set(-0.022, 0.26, -0.003);
      g.add(s1);
      // feet
      [[-0.03], [0.03]].forEach(function (xp) {
        g.add(PT.foot(0.008));
        g.children[g.children.length - 1].position.set(xp[0], 0, 0.01);
      });
      return g;
    }
  });

  /* ---------- Stirling engine ---------- */
  R.register({
    id: 'stirling-engine', name: 'Stirling engine model', category: 'thermodynamics',
    description: 'Beta-type Stirling: displacer + power pistons, flywheel, hot end above burner cup.',
    tags: ['engine', 'heat'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.14, 0.014, 0.1, 0.004, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.007, 0);
      g.add(base);
      // main cylinder
      var cyl = mesh(new (P.THREE.CylinderGeometry)(0.022, 0.022, 0.09, 20), M.aluminium(), -0.02, 0.06, 0);
      g.add(cyl);
      var hotCap = mesh(new (P.THREE.CylinderGeometry)(0.023, 0.023, 0.014, 20), M.copper(), -0.02, 0.112, 0);
      g.add(hotCap);
      // flywheel
      var fw = mesh(PT.gear(0.04, 28, 0.008, 0.003), M.brass(), 0.035, 0.075, 0);
      fw.rotation.y = Math.PI / 2;
      fw.name = 'flywheel';
      g.add(fw);
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.07, 10), M.steel(), 0.035, 0.075, 0);
      g.add(axle);
      // connecting rods
      var rod1 = mesh(new (P.THREE.CylinderGeometry)(0.0015, 0.0015, 0.05, 8), M.steel(), -0.008, 0.08, 0);
      rod1.name = 'connectingRod';
      g.add(rod1);
      // displacer piston
      var disp = mesh(new (P.THREE.CylinderGeometry)(0.019, 0.019, 0.03, 16), M.plastic('#c8ccd2', 0.4), -0.02, 0.06, 0);
      disp.name = 'displacer';
      g.add(disp);
      // burner cup
      var cup = mesh(new (P.THREE.CylinderGeometry)(0.018, 0.014, 0.016, 14), M.brass(), -0.02, 0.016, 0);
      g.add(cup);
      var flame = mesh(new (P.THREE.ConeGeometry)(0.008, 0.02, 10), M.emissive('#ff8c1f', 1.4), -0.02, 0.032, 0);
      flame.name = 'flame';
      g.add(flame);
      // support pillars
      [[-0.05, 0.03], [-0.05, -0.03], [0.055, 0.03], [0.055, -0.03]].forEach(function (p) {
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.13, 8), M.steel(), p[0], 0.075, p[1]));
      });
      return g;
    }
  });

  /* ---------- steam turbine model ---------- */
  R.register({
    id: 'steam-turbine-model', name: 'Steam turbine model', category: 'thermodynamics',
    description: 'Impulse turbine: steam nozzle, bladed rotor, casing window, shaft and generator coupling.',
    tags: ['engine', 'heat'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var bed = mesh(PT.roundedBox(0.2, 0.014, 0.12, 0.005, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.007, 0);
      g.add(bed);
      var casing = mesh(new (P.THREE.CylinderGeometry)(0.05, 0.05, 0.07, 24, 1, false, 0, Math.PI), M.plastic('#c8ccd2', 0.4), 0, 0.07, 0);
      casing.rotation.z = Math.PI / 2;
      casing.rotation.y = Math.PI / 2;
      g.add(casing);
      // rotor with blades
      var rotor = G();
      rotor.name = 'rotor';
      var disc = mesh(new (P.THREE.CylinderGeometry)(0.04, 0.04, 0.02, 24), M.steel(), 0, 0, 0);
      disc.rotation.z = Math.PI / 2;
      rotor.add(disc);
      for (var i = 0; i < 18; i++) {
        var a = i / 18 * Math.PI * 2;
        var blade = mesh(new (P.THREE.BoxGeometry)(0.004, 0.014, 0.018), M.brass(), 0, Math.cos(a) * 0.047, Math.sin(a) * 0.047);
        blade.rotation.x = -a;
        rotor.add(blade);
      }
      rotor.position.set(0, 0.07, 0);
      g.add(rotor);
      var shaft = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.1, 10), M.steel(), 0.06, 0.07, 0);
      shaft.rotation.z = Math.PI / 2;
      g.add(shaft);
      // boiler drum
      var boiler = mesh(new (P.THREE.CylinderGeometry)(0.03, 0.03, 0.09, 18), M.copper(), -0.06, 0.045, 0);
      boiler.rotation.z = Math.PI / 2;
      g.add(boiler);
      var stack = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.012, 0.05, 10), M.brass(), -0.085, 0.085, 0);
      g.add(stack);
      // nozzle to rotor
      var nozzle = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.007, 0.04, 10), M.brass(), -0.035, 0.07, 0);
      nozzle.rotation.z = Math.PI / 2;
      g.add(nozzle);
      return g;
    }
  });

  /* ---------- refrigeration unit ---------- */
  R.register({
    id: 'refrigeration-unit', name: 'Refrigeration cycle trainer', category: 'thermodynamics',
    description: 'Compressor, condenser coil with fan, capillary tube and evaporator coil mounted on a panel.',
    tags: ['apparatus', 'heat', 'cycle'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var panel = mesh(PT.roundedBox(0.35, 0.4, 0.03, 0.006, 0.002), M.paint('#e8e9ec'), 0, 0.2, 0);
      g.add(panel);
      // compressor dome
      var comp = mesh(new (P.THREE.SphereGeometry)(0.045, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.paint('#1f2328'), 0.1, 0.09, 0.02);
      comp.scale.y = 1.2;
      g.add(comp);
      var compBody = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.045, 0.05, 20), M.paint('#1f2328'), 0.1, 0.07, 0.02);
      g.add(compBody);
      // condenser: coil of copper tube
      var cond = mesh(PT.spring(0.03, 0.12, 9, 0.0022), M.copper(), -0.09, 0.2, 0.02);
      cond.rotation.x = Math.PI / 2;
      cond.name = 'condenser';
      g.add(cond);
      // fan behind condenser
      var fan = G();
      fan.name = 'fan';
      for (var i = 0; i < 5; i++) {
        var bl = mesh(new (P.THREE.BoxGeometry)(0.004, 0.024, 0.008), M.plastic('#3a3f46', 0.4), 0, 0, 0);
        bl.rotation.z = i / 5 * Math.PI * 2;
        bl.position.set(Math.cos(i / 5 * Math.PI * 2) * 0.014, Math.sin(i / 5 * Math.PI * 2) * 0.014, 0);
        fan.add(bl);
      }
      fan.position.set(-0.09, 0.2, 0.04);
      g.add(fan);
      // evaporator coil
      var evap = mesh(PT.spring(0.026, 0.1, 8, 0.002), M.aluminium(), 0.1, 0.28, 0.02);
      evap.rotation.x = Math.PI / 2;
      evap.name = 'evaporator';
      g.add(evap);
      // capillary + pipes
      g.add(PT.lead(new (P.THREE.Vector3)(0.1, 0.07, 0.02), new (P.THREE.Vector3)(0.02, 0.12, 0.02), 0.002, M.copperWire()));
      g.add(PT.lead(new (P.THREE.Vector3)(-0.09, 0.14, 0.02), new (P.THREE.Vector3)(0.09, 0.28, 0.02), 0.002, M.copperWire()));
      // labels
      var lbl = PT.textPlate(0.09, 0.024, [{ t: 'CONDENSER', size: 0.5, color: '#20242c' }], { bg: '#e8e9ec' });
      lbl.position.set(-0.09, 0.12, 0.037);
      g.add(lbl);
      var lbl2 = PT.textPlate(0.09, 0.024, [{ t: 'EVAPORATOR', size: 0.5, color: '#20242c' }], { bg: '#e8e9ec' });
      lbl2.position.set(0.1, 0.34, 0.037);
      g.add(lbl2);
      // feet
      [[-0.15, 0.012], [0.15, 0.012], [-0.15, -0.012], [0.15, -0.012]].forEach(function (p) {
        var f = PT.foot(0.012);
        f.position.set(p[0], 0, p[1]);
        g.add(f);
      });
      return g;
    }
  });

  /* ---------- convection tube apparatus ---------- */
  R.register({
    id: 'convection-tube-apparatus', name: 'Convection tube (Ringsdall)', category: 'thermodynamics',
    description: 'Closed rectangular glass water loop with a burner under one limb to demonstrate convection circulation.',
    tags: ['apparatus', 'heat', 'convection'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.14, Hh = 0.18, r = 0.008;
      var pts = [
        new (P.THREE.Vector3)(-W / 2 + r, r, 0),
        new (P.THREE.Vector3)(-W / 2 + r, Hh - r, 0),
        new (P.THREE.Vector3)(W / 2 - r, Hh - r, 0),
        new (P.THREE.Vector3)(W / 2 - r, r, 0),
        new (P.THREE.Vector3)(-W / 2 + r, r, 0)
      ];
      var curve = new (P.THREE.CatmullRomCurve3)(pts, true);
      var tube = mesh(new (P.THREE.TubeGeometry)(curve, 64, r, 12, true), M.glass('#eef4f8'), 0, 0, 0);
      tube.material.side = P.THREE.DoubleSide;
      g.add(tube);
      var water = mesh(new (P.THREE.TubeGeometry)(curve, 48, r * 0.8, 10, true), M.water(), 0, 0, 0);
      water.name = 'liquid';
      g.add(water);
      // stand posts
      [[-W / 2 + 0.02], [W / 2 - 0.02]].forEach(function (xp) {
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, Hh, 8), M.steel(), xp[0], Hh / 2, 0.02));
      });
      g.add(mesh(PT.roundedBox(W, 0.008, 0.05, 0.002, 0.001), M.wood('#a0763f'), 0, 0.004, 0.01));
      // burner under right limb
      var cup = mesh(new (P.THREE.CylinderGeometry)(0.014, 0.011, 0.014, 12), M.brass(), W / 2 - r, 0.011, 0);
      g.add(cup);
      var flame = mesh(new (P.THREE.ConeGeometry)(0.007, 0.016, 10), M.emissive('#4f8cff', 1.3), W / 2 - r, 0.026, 0);
      flame.name = 'flame';
      g.add(flame);
      return g;
    }
  });

  /* ---------- bimetallic strip ---------- */
  R.register({
    id: 'bimetallic-strip', name: 'Bimetallic strip', category: 'thermodynamics',
    description: 'Copper/brass laminated strip on a handle; bends when heated (strip mesh named "strip" can be animated).',
    tags: ['apparatus', 'heat'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var handle = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.01, 0.05, 12), M.wood('#a0763f'), 0, 0.025, -0.01);
      handle.rotation.x = Math.PI / 2;
      g.add(handle);
      var post = mesh(new (P.THREE.BoxGeometry)(0.012, 0.012, 0.012), M.plastic('#3a3f46', 0.5), 0, 0.035, -0.012);
      g.add(post);
      var stripCu = mesh(new (P.THREE.BoxGeometry)(0.1, 0.0016, 0.012), M.copper(), 0.05, 0.043, 0);
      stripCu.name = 'stripLayerA';
      var stripBr = mesh(new (P.THREE.BoxGeometry)(0.1, 0.0016, 0.012), M.brass(), 0.05, 0.0412, 0);
      stripBr.name = 'stripLayerB';
      var strip = G();
      strip.name = 'strip';
      strip.add(stripCu, stripBr);
      g.add(strip);
      // rivets
      for (var i = 0; i < 4; i++) {
        var rv = mesh(new (P.THREE.CylinderGeometry)(0.001, 0.001, 0.004, 8), M.steel(), 0.02 + i * 0.02, 0.042, 0);
        rv.rotation.x = Math.PI / 2;
        g.add(rv);
      }
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
