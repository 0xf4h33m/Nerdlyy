/* Nerdlyy Physics Playground — Waves & sound model factories.
   Acoustics bench equipment: tuning fork, resonance tube, organ pipes,
   speaker woofer with real cone driver, microphone, ripple tank with
   overhead lamp and water surface, string apparatus, AF generator with
   real output terminals, wooden resonance box, standing-wave driver,
   sonometer and a long helical slinky. Sizes in meters; every model
   rests on y = 0. Electrical models carry a/b terminals via PT.mark(). */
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
  function cyl(rTop, rBot, h, seg) { return new (P.THREE.CylinderGeometry)(rTop, rBot, h, seg || 16); }
  function box(w, h, d) { return new (P.THREE.BoxGeometry)(w, h, d); }
  function v3(x, y, z) { return new (P.THREE.Vector3)(x, y, z); }

  /* Four rubber feet under a body; returns the body floor height. */
  function addFeet(g, halfW, halfD, r, inset) {
    var pts = [
      [-(halfW - inset), -(halfD - inset)], [halfW - inset, -(halfD - inset)],
      [-(halfW - inset), halfD - inset], [halfW - inset, halfD - inset]
    ];
    for (var i = 0; i < 4; i++) {
      var f = PT.foot(r);
      f.position.set(pts[i][0], 0, pts[i][1]);
      g.add(f);
    }
    return r * 0.9;
  }

  /* Vertical ruler strip (cm ticks) as a canvas texture; plain fallback. */
  function rulerStrip(w, h, maxCm) {
    var THREE = P.THREE;
    var tex = TX.build(function (ctx, ww, hh) {
      ctx.fillStyle = '#e8e6df'; ctx.fillRect(0, 0, ww, hh);
      ctx.fillStyle = '#20242c';
      var n = Math.round(maxCm * 10);
      for (var i = 0; i <= n; i++) {
        var y = 8 + (i / n) * (hh - 16);
        var cm = i % 10 === 0, mm5 = i % 5 === 0;
        var wide = cm ? 10 : (mm5 ? 6 : 3);
        ctx.fillRect(ww - wide - 4, y - 0.8, wide, 1.6);
        if (cm) {
          ctx.save();
          ctx.translate(ww - 18, y);
          ctx.rotate(-Math.PI / 2);
          ctx.font = '600 ' + Math.round(ww * 0.14) + 'px Arial, sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(i / 10), 0, 0);
          ctx.restore();
        }
      }
    }, { w: 64, h: 512, key: 'wave-ruler-' + maxCm });
    var mat = tex
      ? new (THREE.MeshStandardMaterial)({ map: tex, roughness: 0.6, metalness: 0 })
      : M.plastic('#e8e6df');
    return mesh(new (THREE.PlaneGeometry)(w, h), mat, 0, 0, 0);
  }

  /* ---------- tuning fork ---------- */

  R.register({
    id: 'tuning-fork', name: 'Tuning fork', category: 'waves',
    description: 'Steel tuning fork: two matched prongs joined by a yoke on a turned handle, standing upright; frequency is the fundamental mode.',
    tags: ['waves', 'sound', 'fork'],
    connectors: [],
    params: [{ key: 'frequency', label: 'Frequency', type: 'number', min: 128, max: 4096, step: 1, default: 440, unit: 'Hz' }],
    sim: null,
    create: function () {
      var g = G();
      var fork = G(); fork.name = 'fork';
      var steel = M.metal('#aeb4bc', 0.3);
      var prongL = 0.128, yokeY = 0.075;
      fork.add(mesh(PT.roundedBox(0.009, prongL, 0.0055, 0.0018, 0.0005), steel, -0.012, yokeY + prongL / 2, 0));
      fork.add(mesh(PT.roundedBox(0.009, prongL, 0.0055, 0.0018, 0.0005), steel, 0.012, yokeY + prongL / 2, 0));
      var yoke = mesh(new (P.THREE.TorusGeometry)(0.012, 0.0042, 10, 22, Math.PI), steel, 0, yokeY, 0);
      yoke.rotation.z = Math.PI;            // lower half of the ring joins the prongs
      fork.add(yoke);
      fork.add(mesh(cyl(0.0042, 0.0042, 0.045, 14), steel, 0, yokeY - 0.012 - 0.0225, 0));
      fork.add(mesh(cyl(0.0062, 0.007, 0.022, 16), M.plastic('#1d2026', 0.5), 0, 0.011, 0));
      fork.add(mesh(cyl(0.0064, 0.0064, 0.003, 16), M.brass(), 0, 0.0235, 0));
      g.add(fork);
      return g;
    }
  });

  /* ---------- resonance tube ---------- */

  R.register({
    id: 'resonance-tube', name: 'Resonance tube (piston type)', category: 'waves',
    description: 'Glass resonance tube on a stand with an internal piston: the rod and knob set the closed air-column length, cm scale alongside.',
    tags: ['waves', 'sound', 'resonance'],
    connectors: [],
    params: [{ key: 'pistonPosition', label: 'Piston depth (0..1)', type: 'number', min: 0.05, max: 0.95, step: 0.01, default: 0.3, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var tubeL = 0.72, tubeR = 0.019, baseY = 0.03;
      g.add(mesh(PT.roundedBox(0.16, 0.014, 0.11, 0.004, 0.001), M.metal('#2c2f34', 0.5), 0, 0, 0));
      g.add(mesh(cyl(0.005, 0.006, tubeL * 0.85, 12), M.metal('#3a3e45', 0.45), -0.05, baseY + tubeL * 0.425, -0.03));
      g.add(mesh(cyl(0.005, 0.006, tubeL * 0.85, 12), M.metal('#3a3e45', 0.45), 0.05, baseY + tubeL * 0.425, -0.03));
      var tube = G(); tube.name = 'tube'; tube.position.set(0, baseY + tubeL / 2, 0);
      tube.add(mesh(new (P.THREE.CylinderGeometry)(tubeR, tubeR, tubeL, 26, 1, true), M.glass('#dfeef2'), 0, 0, 0));
      tube.add(mesh(new (P.THREE.TorusGeometry)(tubeR, 0.0016, 8, 26), M.brass(), 0, tubeL / 2, 0));
      tube.add(mesh(new (P.THREE.TorusGeometry)(tubeR, 0.0016, 8, 26), M.brass(), 0, -tubeL / 2, 0));
      var pos = (o && o.pistonPosition != null ? o.pistonPosition : 0.3);
      var py = -tubeL / 2 + pos * tubeL;
      tube.add(mesh(cyl(0.0175, 0.0175, 0.014, 22), M.ceramic('#b98d4f'), 0, py, 0));
      var rodLen = tubeL / 2 - py + 0.05;
      tube.add(mesh(cyl(0.0028, 0.0028, rodLen, 10), M.steel(), 0, py + rodLen / 2, 0));
      var kn = PT.knob(0.011, 0.012, '#e8e6df');
      kn.position.set(0, tubeL / 2 + 0.052, 0);
      tube.add(kn);
      g.add(tube);
      var scale = rulerStrip(0.014, tubeL * 0.98, 70);
      scale.position.set(tubeR + 0.016, baseY + tubeL / 2, 0.012);
      scale.rotation.y = 0.35;
      g.add(scale);
      return g;
    }
  });

  /* ---------- organ pipes ---------- */

  function organPipe(open, o) {
    var g = G();
    var len = (o && o.length) || (open ? 0.3 : 0.34);
    var w = 0.042, d = 0.042;
    var pipe = G(); pipe.name = 'pipe';
    var wood = M.wood('#8a5a2e'), woodDark = M.wood('#6e4622');
    pipe.add(mesh(box(w, len, d), wood, 0, len / 2 + 0.012, 0));
    pipe.add(mesh(box(w * 0.72, 0.022, 0.002), M.plastic('#100d0a', 0.8), 0, 0.055, d / 2 + 0.0012));
    var lip = mesh(box(w * 0.72, 0.004, 0.008), woodDark, 0, 0.07, d / 2 + 0.002);
    lip.rotation.x = -0.35;
    pipe.add(lip);
    if (open) {
      pipe.add(mesh(cyl(w * 0.34, w * 0.34, 0.014, 20), M.plastic('#100d0a', 0.8), 0, len + 0.006, 0));
      pipe.add(mesh(cyl(w * 0.56, w * 0.56, 0.012, 20), M.brass(), 0, len + 0.008, 0));
    } else {
      pipe.add(mesh(box(w + 0.004, 0.008, d + 0.004), woodDark, 0, len + 0.016, 0));
    }
    pipe.add(mesh(PT.roundedBox(w + 0.03, 0.012, d + 0.03, 0.003, 0.001), woodDark, 0, 0, 0));
    g.add(pipe);
    return g;
  }

  R.register({
    id: 'organ-pipe-closed', name: 'Organ pipe (closed)', category: 'waves',
    description: 'Square wooden organ pipe stopped at the top: odd harmonics only, fundamental an octave below an open pipe of equal length.',
    tags: ['waves', 'sound', 'organ-pipe'],
    connectors: [],
    params: [{ key: 'length', label: 'Pipe length', type: 'number', min: 0.15, max: 0.6, step: 0.01, default: 0.34, unit: 'm' }],
    sim: null,
    create: function (o) { return organPipe(false, o); }
  });

  R.register({
    id: 'organ-pipe-open', name: 'Organ pipe (open)', category: 'waves',
    description: 'Open wooden organ pipe with a brass tuning collar at the top: full harmonic series, mouth and lip cut at the base.',
    tags: ['waves', 'sound', 'organ-pipe'],
    connectors: [],
    params: [{ key: 'length', label: 'Pipe length', type: 'number', min: 0.15, max: 0.6, step: 0.01, default: 0.3, unit: 'm' }],
    sim: null,
    create: function (o) { return organPipe(true, o); }
  });

  /* ---------- speaker woofer ---------- */

  R.register({
    id: 'speaker-woofer', name: 'Speaker (woofer in cabinet)', category: 'waves',
    description: 'Wood cabinet with a real cone driver: lathe-formed paper cone, rubber surround and dust cap over the magnet; rear red/black terminals, modeled electrically as its impedance.',
    tags: ['waves', 'sound', 'speaker', 'electrical'],
    connectors: [{ id: 'a', name: 'Speaker +', polarity: '+' }, { id: 'b', name: 'Speaker −', polarity: '-' }],
    params: [{ key: 'impedance', label: 'Impedance', type: 'number', min: 2, max: 32, step: 1, default: 8, unit: 'ohm' }],
    sim: { type: 'resistor', rParam: 'impedance', display: 'speaker' },
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var floorY = addFeet(g, 0.1, 0.08, 0.0075, 0.012);
      g.add(mesh(PT.roundedBox(0.2, 0.24, 0.16, 0.006, 0.002), M.wood('#4c3320'), 0, floorY, 0));
      // baffle with a real cut hole for the driver
      var shape = new THREE.Shape();
      shape.moveTo(-0.1, -0.12); shape.lineTo(0.1, -0.12);
      shape.lineTo(0.1, 0.12); shape.lineTo(-0.1, 0.12); shape.lineTo(-0.1, -0.12);
      var hole = new THREE.Path();
      hole.absarc(0, 0.03, 0.078, 0, TAU, true);
      shape.holes.push(hole);
      var baffleGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false });
      var baffle = mesh(baffleGeo, M.wood('#5a3d26'), 0, floorY + 0.12, 0.08);
      g.add(baffle);
      // driver (named group) centered on its axis
      var driverY = floorY + 0.15;
      var drv = G(); drv.name = 'driver'; drv.position.set(0, driverY, 0.087);
      var frame = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.012, 28, 1, true), M.darkSteel(), 0, 0, 0);
      frame.rotation.x = Math.PI / 2;
      drv.add(frame);
      var surround = mesh(new THREE.TorusGeometry(0.075, 0.0055, 10, 30), M.rubber('#17181c'), 0, 0, 0.005);
      drv.add(surround);
      var conePts = [
        new THREE.Vector2(0.014, 0.024), new THREE.Vector2(0.03, 0.017),
        new THREE.Vector2(0.05, 0.01), new THREE.Vector2(0.072, 0.004)
      ];
      var coneGeo = new THREE.LatheGeometry(conePts, 28);
      coneGeo.rotateX(Math.PI / 2);
      drv.add(mesh(coneGeo, M.plastic('#2e2a26', 0.65), 0, 0, 0));
      var cap = mesh(new THREE.SphereGeometry(0.017, 16, 10, 0, TAU, 0, Math.PI / 2), M.plastic('#26221e', 0.5), 0, 0, 0.024);
      cap.rotation.x = Math.PI / 2;
      drv.add(cap);
      var magnet = mesh(cyl(0.034, 0.034, 0.032, 22), M.darkSteel(), 0, 0, -0.022);
      magnet.rotation.x = Math.PI / 2;
      drv.add(magnet);
      var pole = mesh(cyl(0.012, 0.012, 0.012, 14), M.steel(), 0, 0, -0.042);
      pole.rotation.x = Math.PI / 2;
      drv.add(pole);
      g.add(drv);
      // terminals on the rear face (posts point backward)
      var p1 = PT.bindingPost('#c0392b');
      p1.rotation.x = -Math.PI / 2;
      p1.position.set(-0.06, driverY - 0.08, -0.08);
      var p2 = PT.bindingPost('#22262c');
      p2.rotation.x = -Math.PI / 2;
      p2.position.set(-0.04, driverY - 0.08, -0.08);
      g.add(p1, p2);
      PT.mark(g, 'a', 'electrical', -0.06, driverY - 0.08, -0.114, { polarity: '+', color: '#d64a3f' });
      PT.mark(g, 'b', 'electrical', -0.04, driverY - 0.08, -0.114, { polarity: '-', color: '#3f7fd6' });
      return g;
    }
  });

  /* ---------- microphone ---------- */

  R.register({
    id: 'microphone', name: 'Microphone (desktop)', category: 'waves',
    description: 'Dynamic desktop microphone: weighted round base, flexible gooseneck and mesh grill capsule; acoustic input for the bench.',
    tags: ['waves', 'sound', 'microphone'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      g.add(mesh(cyl(0.055, 0.062, 0.014, 28), M.plastic('#1d2026', 0.5), 0, 0.007, 0));
      g.add(mesh(cyl(0.05, 0.05, 0.004, 28), M.rubber('#17181c'), 0, 0.016, 0));
      var curve = new THREE.CatmullRomCurve3([
        v3(0, 0.018, 0), v3(0, 0.1, 0.012), v3(0, 0.2, 0.002), v3(0, 0.262, -0.012)
      ]);
      g.add(mesh(new THREE.TubeGeometry(curve, 24, 0.004, 8, false), M.metal('#3a3e45', 0.4)));
      var grillTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#26292e'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#0e1013';
        for (var y = 6; y < h; y += 12) {
          for (var x = 6 + (y % 24 === 6 ? 0 : 6); x < w; x += 12) {
            ctx.beginPath(); ctx.arc(x, y, 2.6, 0, TAU); ctx.fill();
          }
        }
      }, { w: 128, h: 128, key: 'mic-grill' });
      var grillMat = grillTex
        ? new (THREE.MeshStandardMaterial)({ map: grillTex, roughness: 0.5, metalness: 0.5 })
        : M.metal('#26292e', 0.5);
      var mic = G(); mic.name = 'mic'; mic.position.set(0, 0.292, -0.017);
      mic.add(mesh(new THREE.SphereGeometry(0.026, 20, 14), grillMat, 0, 0, 0));
      var band = mesh(new THREE.TorusGeometry(0.02, 0.0035, 8, 20), M.metal('#55595f', 0.4), 0, -0.024, 0);
      band.rotation.x = Math.PI / 2;
      mic.add(band);
      g.add(mic);
      return g;
    }
  });

  /* ---------- ripple tank ---------- */

  R.register({
    id: 'ripple-tank', name: 'Ripple tank (with lamp)', category: 'waves',
    description: 'Legged ripple tank: glass-bottomed tray with water surface, wave-generator bar and an overhead lamp on an arm for shadow projection.',
    tags: ['waves', 'water', 'ripple'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // legs
      var lx = 0.2, lz = 0.155;
      var legPts = [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]];
      for (var i = 0; i < 4; i++) {
        g.add(mesh(cyl(0.005, 0.006, 0.13, 10), M.metal('#3a3e45', 0.45), legPts[i][0], 0.065, legPts[i][1]));
      }
      // frame walls
      var frameMat = M.metal('#4a4e55', 0.45);
      g.add(mesh(box(0.45, 0.045, 0.012), frameMat, 0, 0.1525, -lz));
      g.add(mesh(box(0.45, 0.045, 0.012), frameMat, 0, 0.1525, lz));
      g.add(mesh(box(0.012, 0.045, 0.31), frameMat, -0.219, 0.1525, 0));
      g.add(mesh(box(0.012, 0.045, 0.31), frameMat, 0.219, 0.1525, 0));
      // glass tray bottom + water surface
      g.add(mesh(box(0.42, 0.004, 0.31), M.glass('#dfeef2'), 0, 0.132, 0));
      var water = mesh(new (P.THREE.PlaneGeometry)(0.4, 0.29), M.water(), 0, 0.156, 0);
      water.rotation.x = -Math.PI / 2;
      water.name = 'water';
      g.add(water);
      // wave generator: motor box + driving bar dipping into the water
      var gen = G(); gen.name = 'generator';
      gen.add(mesh(box(0.04, 0.03, 0.03), M.plastic('#23262c', 0.5), -0.2, 0.19, 0));
      gen.add(mesh(cyl(0.003, 0.003, 0.02, 8), M.steel(), -0.185, 0.183, 0));
      gen.add(mesh(box(0.006, 0.004, 0.28), M.steel(), -0.176, 0.166, 0));
      g.add(gen);
      // overhead lamp on a rod arm
      var lamp = G(); lamp.name = 'lamp';
      lamp.add(mesh(cyl(0.004, 0.005, 0.37, 10), M.metal('#3a3e45', 0.45), -0.24, 0.315, -0.19));
      lamp.add(PT.lead(v3(-0.24, 0.495, -0.19), v3(0, 0.495, -0.03), 0.0035, M.metal('#3a3e45', 0.45)));
      var shade = mesh(new (P.THREE.ConeGeometry)(0.05, 0.045, 20, 1, true), M.metal('#2c2f34', 0.5), 0, 0.452, -0.01);
      shade.rotation.x = Math.PI;
      lamp.add(shade);
      lamp.add(mesh(new (P.THREE.SphereGeometry)(0.011, 12, 10), M.emissive('#ffd9a0', 1.8), 0, 0.432, -0.01));
      g.add(lamp);
      return g;
    }
  });

  /* ---------- vibrating string apparatus (Melde) ---------- */

  R.register({
    id: 'vibrating-string-apparatus', name: 'Vibrating string apparatus (Melde)', category: 'waves',
    description: 'Melde bench rig: electric vibrator with eccentric drive, cord running over a pulley to a slotted mass hanger for driven standing waves.',
    tags: ['waves', 'standing-waves', 'string'],
    connectors: [],
    params: [{ key: 'mass', label: 'Hanger load', type: 'number', min: 0.02, max: 0.5, step: 0.01, default: 0.1, unit: 'kg' }],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.85, 0.018, 0.1, 0.004, 0.001), M.wood('#8a5a2e'), 0, 0, 0));
      // vibrator unit
      var vib = G(); vib.name = 'vibrator'; vib.position.set(-0.35, 0.018, 0);
      vib.add(mesh(box(0.09, 0.07, 0.07), M.metal('#3a3e45', 0.45), 0, 0.035, 0));
      vib.add(mesh(cyl(0.004, 0.004, 0.047, 10), M.steel(), 0.02, 0.0935, 0));
      var ecc = mesh(cyl(0.012, 0.012, 0.006, 16), M.darkSteel(), 0.02, 0.094, 0.005);
      ecc.rotation.x = Math.PI / 2;
      vib.add(ecc);
      g.add(vib);
      // pulley bracket + wheel
      g.add(mesh(box(0.014, 0.095, 0.03), M.metal('#3a3e45', 0.45), 0.33, 0.0655, 0));
      var wheel = mesh(new (P.THREE.TorusGeometry)(0.022, 0.005, 10, 24), M.plastic('#2a2d33', 0.5), 0.33, 0.108, 0);
      g.add(wheel);
      var axle = mesh(cyl(0.003, 0.003, 0.034, 8), M.steel(), 0.33, 0.108, 0);
      axle.rotation.x = Math.PI / 2;
      g.add(axle);
      // string: vibrator arm to pulley top, then down to the hanger
      var str = G(); str.name = 'string';
      str.add(PT.lead(v3(-0.33, 0.135, 0), v3(0.33, 0.135, 0), 0.0009, M.rubber('#d8d4c8')));
      str.add(PT.lead(v3(0.33, 0.135, 0), v3(0.33, 0.052, 0), 0.0009, M.rubber('#d8d4c8')));
      g.add(str);
      // slotted mass hanger
      var hang = G(); hang.name = 'hanger'; hang.position.set(0.33, 0, 0);
      hang.add(mesh(cyl(0.002, 0.002, 0.08, 8), M.steel(), 0, 0.092, 0));
      hang.add(mesh(cyl(0.024, 0.024, 0.004, 18), M.brass(), 0, 0.047, 0));
      for (var m = 0; m < 3; m++) {
        hang.add(mesh(cyl(0.02, 0.02, 0.007, 18), M.brass(), 0, 0.056 + m * 0.009, 0));
      }
      g.add(hang);
      // cm scale on the base top
      var scale = rulerStrip(0.6, 0.014, 80);
      scale.rotation.x = -Math.PI / 2;
      scale.rotation.z = Math.PI / 2;
      scale.position.set(0, 0.0185, 0.035);
      g.add(scale);
      return g;
    }
  });

  /* ---------- string pulley bracket ---------- */

  R.register({
    id: 'string-pulley-bracket', name: 'String pulley bracket (clamp-on)', category: 'waves',
    description: 'Clamp-on pulley bracket: C-clamp base, vertical rod and low-friction pulley wheel for string tensioning experiments.',
    tags: ['waves', 'string', 'pulley'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(box(0.055, 0.01, 0.04), M.darkSteel(), 0, 0.005, 0));
      g.add(mesh(box(0.01, 0.05, 0.04), M.darkSteel(), -0.022, 0.035, 0));
      var screw = mesh(cyl(0.005, 0.005, 0.05, 10), M.steel(), 0.004, 0.036, 0);
      screw.rotation.z = Math.PI / 2;
      g.add(screw);
      var knob = mesh(cyl(0.011, 0.011, 0.005, 12), M.steel(), 0.031, 0.036, 0);
      knob.rotation.z = Math.PI / 2;
      g.add(knob);
      g.add(mesh(cyl(0.005, 0.006, 0.1, 12), M.metal('#3a3e45', 0.45), 0, 0.06, 0));
      g.add(mesh(box(0.03, 0.012, 0.016), M.metal('#3a3e45', 0.45), 0.008, 0.116, 0));
      var wheel = mesh(new (P.THREE.TorusGeometry)(0.018, 0.005, 10, 24), M.plastic('#2a2d33', 0.5), 0.012, 0.132, 0);
      wheel.rotation.y = Math.PI / 2;
      g.add(wheel);
      var axle = mesh(cyl(0.003, 0.003, 0.03, 8), M.steel(), 0.012, 0.132, 0);
      axle.rotation.z = Math.PI / 2;
      g.add(axle);
      return g;
    }
  });

  /* ---------- audio frequency generator ---------- */

  R.register({
    id: 'audio-frequency-generator', name: 'Audio frequency generator', category: 'waves',
    description: 'Bench AF signal generator: frequency dial with vernier knob, waveform selector (sine/square/triangle), amplitude control and red/black output terminals.',
    tags: ['waves', 'sound', 'signal-generator', 'electrical'],
    connectors: [{ id: 'a', name: 'Output +', polarity: '+' }, { id: 'b', name: 'Output −', polarity: '-' }],
    params: [
      { key: 'waveform', label: 'Waveform', type: 'select', default: 'sine', options: [{ value: 'sine', label: 'Sine' }, { value: 'square', label: 'Square' }, { value: 'triangle', label: 'Triangle' }] },
      { key: 'frequency', label: 'Frequency', type: 'number', min: 1, max: 20000, step: 1, default: 440, unit: 'Hz' },
      { key: 'amplitude', label: 'Amplitude', type: 'number', min: 0, max: 10, step: 0.1, default: 0.5, unit: 'V' }
    ],
    sim: { type: 'ac-source', waveParam: 'waveform', freqParam: 'frequency', ampParam: 'amplitude' },
    create: function () {
      var g = G();
      var floorY = addFeet(g, 0.13, 0.085, 0.006, 0.01);
      var bodyTop = floorY + 0.1;
      g.add(mesh(PT.roundedBox(0.26, 0.1, 0.17, 0.005, 0.0015), M.plastic('#d5d2c8', 0.55), 0, floorY, 0));
      g.add(mesh(PT.roundedBox(0.24, 0.082, 0.006, 0.002, 0.0006), M.plastic('#2a2d33', 0.5), 0, floorY + 0.052, 0.081));
      // frequency dial (texture may be null in Node)
      var dialTex = TX.dialScale({ min: 20, max: 20000, majors: 10, title: 'FREQUENCY Hz' });
      var dialMat = dialTex
        ? new (P.THREE.MeshStandardMaterial)({ map: dialTex, roughness: 0.55 })
        : M.plastic('#f4f2ea');
      g.add(mesh(new (P.THREE.PlaneGeometry)(0.088, 0.044), dialMat, -0.06, floorY + 0.064, 0.0845));
      var fk = PT.knob(0.016, 0.013, '#f2f2f2');
      fk.rotation.x = Math.PI / 2;
      fk.position.set(-0.06, floorY + 0.045, 0.088);
      g.add(fk);
      // amplitude knob
      var ak = PT.knob(0.011, 0.011, '#f2f2f2');
      ak.rotation.x = Math.PI / 2;
      ak.position.set(0.005, floorY + 0.052, 0.088);
      g.add(ak);
      var ampLbl = PT.textPlate(0.03, 0.009, [{ t: 'AMPLITUDE', size: 0.5, color: '#dfe3e8' }], { bg: '#2a2d33', w: 128, h: 40 });
      ampLbl.position.set(0.005, floorY + 0.082, 0.0845);
      g.add(ampLbl);
      // waveform selector with three positions
      var wk = PT.knob(0.009, 0.009, '#f2f2f2');
      wk.rotation.x = Math.PI / 2;
      wk.position.set(0.08, floorY + 0.03, 0.088);
      g.add(wk);
      var waveNames = ['SINE', 'SQUARE', 'TRI'];
      for (var w = 0; w < 3; w++) {
        var lbl = PT.textPlate(0.022, 0.007, [{ t: waveNames[w], size: 0.5, color: '#dfe3e8' }], { bg: '#2a2d33', w: 96, h: 32 });
        lbl.position.set(0.066 + (w % 2) * 0.028, floorY + 0.052 + (w === 2 ? 0.012 : 0), 0.0845);
        g.add(lbl);
      }
      // power indicator
      g.add(mesh(cyl(0.0035, 0.0035, 0.003, 10), M.emissive('#ff5a3c', 1.4), -0.108, floorY + 0.03, 0.0845));
      // output terminals on top
      var p1 = PT.bindingPost('#c0392b'); p1.position.set(0.098, bodyTop, -0.03); g.add(p1);
      var p2 = PT.bindingPost('#22262c'); p2.position.set(0.098, bodyTop, 0.03); g.add(p2);
      PT.mark(g, 'a', 'electrical', 0.098, bodyTop + 0.036, -0.03, { polarity: '+', color: '#d64a3f' });
      PT.mark(g, 'b', 'electrical', 0.098, bodyTop + 0.036, 0.03, { polarity: '-', color: '#3f7fd6' });
      return g;
    }
  });

  /* ---------- resonance box ---------- */

  R.register({
    id: 'resonance-box', name: 'Resonance box (wood)', category: 'waves',
    description: 'Wooden resonance box for a tuning fork: open-front air cavity with a circular port on the top plate that amplifies the fork fundamental.',
    tags: ['waves', 'sound', 'resonance'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var shell = G(); shell.name = 'box';
      var wood = M.wood('#a0763f'), woodDark = M.wood('#7c5827');
      shell.add(mesh(box(0.32, 0.012, 0.075), wood, 0, 0.006, 0));
      shell.add(mesh(box(0.32, 0.155, 0.012), wood, 0, 0.0835, -0.0315));
      shell.add(mesh(box(0.012, 0.155, 0.075), woodDark, -0.154, 0.0835, 0));
      shell.add(mesh(box(0.012, 0.155, 0.075), woodDark, 0.154, 0.0835, 0));
      // top plate with a real circular port
      var shape = new THREE.Shape();
      shape.moveTo(-0.16, -0.0375); shape.lineTo(0.16, -0.0375);
      shape.lineTo(0.16, 0.0375); shape.lineTo(-0.16, 0.0375); shape.lineTo(-0.16, -0.0375);
      var port = new THREE.Path();
      port.absarc(0.08, 0, 0.009, 0, TAU, true);
      shape.holes.push(port);
      var topGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false });
      topGeo.rotateX(-Math.PI / 2);
      shell.add(mesh(topGeo, wood, 0, 0.155, 0));
      var rim = mesh(new THREE.TorusGeometry(0.009, 0.0015, 8, 20), woodDark, 0.08, 0.1672, 0);
      rim.rotation.x = Math.PI / 2;
      shell.add(rim);
      g.add(shell);
      return g;
    }
  });

  /* ---------- standing wave demonstrator ---------- */

  R.register({
    id: 'standing-wave-demonstrator', name: 'Standing wave demonstrator', category: 'waves',
    description: 'Compact driven string: motor with eccentric pin shaking a taut cord between two posts, coil spring tensioner, showing live loops and nodes.',
    tags: ['waves', 'standing-waves', 'string'],
    connectors: [],
    params: [{ key: 'tension', label: 'String tension', type: 'number', min: 0.1, max: 5, step: 0.1, default: 1, unit: 'N' }],
    sim: null,
    create: function () {
      var g = G();
      g.add(mesh(PT.roundedBox(0.46, 0.014, 0.1, 0.004, 0.001), M.metal('#2c2f34', 0.5), 0, 0, 0));
      // end posts
      g.add(mesh(cyl(0.004, 0.005, 0.08, 10), M.steel(), -0.21, 0.054, 0));
      g.add(mesh(cyl(0.004, 0.005, 0.08, 10), M.steel(), 0.21, 0.054, 0));
      // motor driver with eccentric pin reaching the string
      var drv = G(); drv.name = 'driver'; drv.position.set(0, 0.014, 0);
      drv.add(mesh(box(0.045, 0.042, 0.038), M.plastic('#23262c', 0.5), 0, 0.021, 0.01));
      drv.add(mesh(cyl(0.008, 0.008, 0.004, 14), M.darkSteel(), 0, 0.044, 0.016));
      drv.add(mesh(cyl(0.0022, 0.0022, 0.046, 8), M.steel(), 0, 0.067, 0.004));
      g.add(drv);
      // string at y = 0.09 between the posts (named group)
      var str = G(); str.name = 'string';
      str.add(PT.lead(v3(-0.21, 0.09, 0), v3(0.21, 0.09, 0), 0.0008, M.rubber('#d8d4c8')));
      g.add(str);
      // coil spring tensioner near the right post
      var spr = mesh(PT.spring(0.009, 0.028, 9, 0.0008), M.steel(), 0.155, 0.09, 0);
      spr.rotation.z = Math.PI / 2;
      g.add(spr);
      return g;
    }
  });

  /* ---------- sonometer ---------- */

  R.register({
    id: 'sonometer', name: 'Sonometer', category: 'waves',
    description: 'Two-cell wooden sonometer: steel string over fixed and movable bridges, wrest-pin tuning and an end pulley carrying a weight hanger.',
    tags: ['waves', 'sound', 'string'],
    connectors: [],
    params: [{ key: 'mass', label: 'Hanger load', type: 'number', min: 0.05, max: 1, step: 0.05, default: 0.3, unit: 'kg' }],
    sim: null,
    create: function () {
      var THREE = P.THREE;
      var g = G();
      var wood = M.wood('#9a6d38'), woodDark = M.wood('#7c5827');
      g.add(mesh(box(0.62, 0.014, 0.11), wood, 0, 0.007, 0));
      g.add(mesh(box(0.62, 0.06, 0.012), woodDark, 0, 0.044, 0.049));
      g.add(mesh(box(0.62, 0.06, 0.012), woodDark, 0, 0.044, -0.049));
      g.add(mesh(box(0.012, 0.06, 0.11), woodDark, -0.304, 0.044, 0));
      g.add(mesh(box(0.012, 0.06, 0.11), woodDark, 0.304, 0.044, 0));
      g.add(mesh(box(0.012, 0.06, 0.086), woodDark, 0, 0.044, 0));
      g.add(mesh(box(0.62, 0.012, 0.11), wood, 0, 0.08, 0));
      // bridges (wedge prisms)
      function bridge(x, scaleF) {
        var shape = new THREE.Shape();
        shape.moveTo(-0.014, 0); shape.lineTo(0.014, 0); shape.lineTo(0, 0.02 * scaleF); shape.lineTo(-0.014, 0);
        var geo = new THREE.ExtrudeGeometry(shape, { depth: 0.086, bevelEnabled: false });
        geo.translate(0, 0, -0.043);
        return mesh(geo, woodDark, x, 0.086, 0);
      }
      g.add(bridge(-0.2, 1));
      g.add(bridge(0.05, 1));
      g.add(bridge(0.2, 1));
      // wrest pin with tuning handle
      g.add(mesh(cyl(0.008, 0.008, 0.035, 12), M.steel(), -0.27, 0.1035, 0));
      var handle = mesh(cyl(0.017, 0.017, 0.006, 16), woodDark, -0.27, 0.112, 0.012);
      handle.rotation.x = Math.PI / 2;
      g.add(handle);
      // end pulley on the right wall
      var wheel = mesh(new THREE.TorusGeometry(0.014, 0.004, 8, 20), M.plastic('#2a2d33', 0.5), 0.315, 0.096, 0);
      wheel.rotation.y = Math.PI / 2;
      g.add(wheel);
      // string: pin over bridges and pulley, down to the hanger
      var str = G(); str.name = 'string';
      str.add(PT.lead(v3(-0.27, 0.106, 0), v3(0.315, 0.106, 0), 0.0011, M.metal('#c8ccd2', 0.3)));
      str.add(PT.lead(v3(0.315, 0.106, 0), v3(0.325, 0.05, 0), 0.0011, M.metal('#c8ccd2', 0.3)));
      g.add(str);
      // weight hanger
      var hang = G(); hang.name = 'hanger'; hang.position.set(0.325, 0, 0);
      hang.add(mesh(cyl(0.002, 0.002, 0.06, 8), M.steel(), 0, 0.08, 0));
      hang.add(mesh(cyl(0.022, 0.022, 0.004, 16), M.brass(), 0, 0.044, 0));
      hang.add(mesh(cyl(0.018, 0.018, 0.008, 16), M.brass(), 0, 0.054, 0));
      hang.add(mesh(cyl(0.018, 0.018, 0.008, 16), M.brass(), 0, 0.064, 0));
      g.add(hang);
      // scale strip on the front wall
      var scale = rulerStrip(0.5, 0.012, 55);
      scale.position.set(0, 0.044, 0.0555);
      g.add(scale);
      return g;
    }
  });

  /* ---------- wave spring (slinky) ---------- */

  R.register({
    id: 'wave-spring', name: 'Wave spring (slinky)', category: 'waves',
    description: 'Long helical spring for demonstrating longitudinal and transverse waves: close-wound steel slinky lying on the bench.',
    tags: ['waves', 'spring', 'slinky'],
    connectors: [],
    params: [{ key: 'extension', label: 'Stretch length', type: 'number', min: 0.2, max: 0.9, step: 0.05, default: 0.5, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ext = (o && o.extension) || 0.5;
      var coil = G(); coil.name = 'slinky';
      var geo = PT.spring(0.038, ext, 90, 0.0011);
      geo.rotateZ(-Math.PI / 2);            // helix axis Y -> X
      geo.translate(-ext / 2, 0.038, 0);    // rest on the bench, centered
      coil.add(mesh(geo, M.metal('#aeb4bc', 0.32), 0, 0, 0));
      g.add(coil);
      return g;
    }
  });

  P.models = P.models || {};
  P.models._wavesHelpers = { addFeet: addFeet, rulerStrip: rulerStrip, G: G, mesh: mesh };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
