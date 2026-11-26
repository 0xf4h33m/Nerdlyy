/* Nerdlyy Physics Playground — Fluids model factories (Task 6-c).
   Hydrostatics and fluid-dynamics apparatus: glassware (beaker, graduated
   cylinder, pipette, syringe), pressure instruments (bourdon gauge, well and
   U-tube manometers), flow devices (venturi, Bernoulli bench, rotameter,
   nozzle, pitot tube), circuits (transparent pipe, valve, pump, reservoir)
   and hydrostatic demonstrations (hydrometer, hydraulic press/lift, buoyancy
   tank, floating block, Pascal vane).

   Quality rules applied here:
   - glass vessels are lathes with REAL wall thickness (outer + inner surface,
     open top) or open-ended double cylinders; they rest on y = 0.
   - every body of liquid is a SEPARATE mesh named "liquid" (slightly smaller
     than the inner wall) so the editor can animate the fill level.
   - graduations are thin torus rings and/or TX canvas strips (all TX calls
     are null-checked and fall back to plain materials for Node runs).
   - inline flow components carry 'fluid' terminal markers (inlet/outlet)
     declared in def.connectors; the pump also carries 'electrical' terminals
     with a resistor sim. Everything else uses connectors: []. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;
  var TAU = Math.PI * 2;
  var DEG = Math.PI / 180;

  /* ---------- local helpers ---------- */

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }
  function v2(x, y) { return new (P.THREE.Vector2)(x, y); }
  function v3(x, y, z) { return new (P.THREE.Vector3)(x, y, z); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  /* TX.* may return null in Node — every use pairs with a fallback material. */
  function mapMat(tex, fallback, rough) {
    return tex
      ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: rough != null ? rough : 0.5, metalness: 0.05 })
      : fallback;
  }

  /* Open glass vessel with real wall thickness: closed rounded bottom,
     outer wall, rim, inner wall, inner bottom. Rests on y = 0. */
  function glassVessel(rOuter, rInner, h, bottomWall, segs) {
    var pts = [
      v2(0.0004, 0),
      v2(rOuter * 0.8, 0),
      v2(rOuter, bottomWall * 0.4),
      v2(rOuter, h),
      v2(rInner, h),
      v2(rInner, bottomWall + 0.0008),
      v2(rInner * 0.55, bottomWall),
      v2(0.0004, bottomWall)
    ];
    return new (P.THREE.LatheGeometry)(pts, segs || 40);
  }

  /* Square glass tank: 5 boxes (4 walls + bottom), wall thickness t. */
  function glassTankBox(w, d, h, t) {
    var g = G();
    g.add(mesh(new (P.THREE.BoxGeometry)(w, t, d), M.glass(), 0, t / 2, 0));                       // bottom
    g.add(mesh(new (P.THREE.BoxGeometry)(w, h, t), M.glass(), 0, t + h / 2, d / 2 - t / 2));       // front
    g.add(mesh(new (P.THREE.BoxGeometry)(w, h, t), M.glass(), 0, t + h / 2, -d / 2 + t / 2));      // back
    g.add(mesh(new (P.THREE.BoxGeometry)(t, h, d - 2 * t), M.glass(), w / 2 - t / 2, t + h / 2, 0)); // right
    g.add(mesh(new (P.THREE.BoxGeometry)(t, h, d - 2 * t), M.glass(), -w / 2 + t / 2, t + h / 2, 0)); // left
    return g;
  }

  /* Separate liquid body (cylindrical), named "liquid". */
  function liquidCyl(r, level, y0, mat) {
    var lv = Math.max(0.0015, level);
    var m = mesh(new (P.THREE.CylinderGeometry)(r, r, lv, 30), mat || M.water(), 0, y0 + lv / 2, 0);
    m.name = 'liquid';
    return m;
  }

  /* Thin painted graduation ring around a vertical vessel. */
  function gradRing(g, r, y, color) {
    g.add(mesh(new (P.THREE.TorusGeometry)(r, 0.00045, 6, 36), M.plastic(color || '#3d4652', 0.5), 0, y, 0));
  }

  /* Flange pair: disc + bolt ring at pipe end facing +X. */
  function pipeFlange(g, x, y, pipeR, flangeR) {
    var disc = mesh(new (P.THREE.CylinderGeometry)(flangeR, flangeR, 0.005, 22), M.brass(), x, y, 0);
    disc.rotation.z = Math.PI / 2;
    g.add(disc);
    for (var i = 0; i < 6; i++) {
      var a = i / 6 * TAU;
      var b = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.009, 6), M.darkSteel(),
        x, y + Math.cos(a) * (flangeR - 0.004), Math.sin(a) * (flangeR - 0.004));
      b.rotation.z = Math.PI / 2;
      g.add(b);
    }
  }

  /* Small bench foot. */
  function footAt(g, x, z, r, h) {
    var f = mesh(new (P.THREE.CylinderGeometry)(r, r * 1.15, h, 12), M.rubber(), x, h / 2, z);
    g.add(f);
    return f;
  }

  /* ================= 1. BEAKER ================= */

  R.register({
    id: 'beaker', name: 'Beaker 250 mL', category: 'fluids',
    description: 'Borosilicate beaker: low-form glass with real wall thickness, pour spout, printed graduations and a separate animatable water body.',
    tags: ['fluids', 'glassware', 'volume'],
    connectors: [],
    params: [{ key: 'fillLevel', label: 'Fill level', type: 'number', min: 0, max: 1, step: 0.01, default: 0.62, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var rO = 0.036, rI = 0.0338, h = 0.082, bw = 0.005;
      var fill = clamp(o && o.fillLevel != null ? o.fillLevel : 0.62, 0, 1);
      var vessel = mesh(glassVessel(rO, rI, h, bw, 40), M.glass('#dfeef2'), 0, 0, 0);
      vessel.name = 'vessel';
      g.add(vessel);
      // pour spout: pinched lip at the rim
      var spout = mesh(new (P.THREE.BoxGeometry)(0.009, 0.005, 0.004), M.glass('#dfeef2'), rO - 0.002, h - 0.001, 0);
      spout.rotation.z = 0.5;
      g.add(spout);
      // liquid body (separate, slightly smaller than inner wall)
      var level = fill * (h - bw - 0.006);
      g.add(liquidCyl(rI - 0.0007, level, bw + 0.001, M.water()));
      // graduations: thin rings + printed label band
      gradRing(g, rO + 0.0004, bw + (h - bw) * 0.28, '#3d4652');
      gradRing(g, rO + 0.0004, bw + (h - bw) * 0.5, '#3d4652');
      gradRing(g, rO + 0.0004, bw + (h - bw) * 0.72, '#3d4652');
      var plate = PT.textPlate(0.03, 0.012, [{ t: '250 mL', size: 0.55, color: '#3d4652' }], { bg: '#e8f2f4', w: 256, h: 96 });
      plate.position.set(0, h * 0.32, rO + 0.0006);
      g.add(plate);
      return g;
    }
  });

  /* ================= 2. GRADUATED CYLINDER ================= */

  R.register({
    id: 'graduated-cylinder', name: 'Graduated cylinder 100 mL', category: 'fluids',
    description: 'Tall measuring cylinder: hexagonal base, glass tube with thickened bottom, ring graduations, pour spout and separate water body.',
    tags: ['fluids', 'glassware', 'volume'],
    connectors: [],
    params: [{ key: 'fillLevel', label: 'Fill level', type: 'number', min: 0, max: 1, step: 0.01, default: 0.55, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var rO = 0.0145, rI = 0.0127, h = 0.265, bw = 0.005, y0 = 0.011;
      var fill = clamp(o && o.fillLevel != null ? o.fillLevel : 0.55, 0, 1);
      // hexagonal plastic base
      var base = mesh(new (P.THREE.CylinderGeometry)(0.044, 0.047, 0.011, 6), M.plastic('#20313e', 0.55), 0, 0.0055, 0);
      g.add(base);
      var vessel = mesh(glassVessel(rO, rI, h, bw, 36), M.glass('#dfeef2'), 0, y0, 0);
      vessel.name = 'vessel';
      g.add(vessel);
      // liquid body
      var level = fill * (h - bw - 0.01);
      g.add(liquidCyl(rI - 0.0006, level, y0 + bw + 0.001, M.water()));
      // graduations every 25 mL (10 rings)
      for (var i = 1; i <= 9; i++) gradRing(g, rO + 0.0004, y0 + bw + 0.012 + i * 0.023, i % 3 === 0 ? '#8a2f24' : '#3d4652');
      // spout
      var spout = mesh(new (P.THREE.BoxGeometry)(0.006, 0.004, 0.003), M.glass('#dfeef2'), rO - 0.001, y0 + h - 0.0005, 0);
      spout.rotation.z = 0.55;
      g.add(spout);
      var plate = PT.textPlate(0.02, 0.01, [{ t: '100 mL', size: 0.5, color: '#3d4652' }], { bg: '#e8f2f4', w: 192, h: 96 });
      plate.position.set(0, 0.036, rO + 0.0006);
      g.add(plate);
      return g;
    }
  });

  /* ================= 3. VOLUMETRIC PIPETTE ================= */

  R.register({
    id: 'volumetric-pipette', name: 'Volumetric pipette 25 mL', category: 'fluids',
    description: 'One-mark bulb pipette: drawn glass lathe with conical tip, centre bulb, single calibration ring and frosted suction end.',
    tags: ['fluids', 'glassware', 'volume'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // single drawn-glass profile: tip -> cone -> tube -> bulb -> tube -> mouth
      var pts = [
        v2(0.0005, 0), v2(0.0009, 0.006), v2(0.004, 0.052), v2(0.0048, 0.072),
        v2(0.0048, 0.096), v2(0.0112, 0.104), v2(0.0124, 0.121), v2(0.0112, 0.138),
        v2(0.0048, 0.146), v2(0.0048, 0.172), v2(0.0036, 0.181), v2(0.0036, 0.192)
      ];
      var body = mesh(new (P.THREE.LatheGeometry)(pts, 30), M.glass('#dfeef2'), 0, 0, 0);
      body.name = 'vessel';
      g.add(body);
      // single calibration mark ring at the upper bulb neck
      gradRing(g, 0.005, 0.1485, '#8a2f24');
      gradRing(g, 0.005, 0.1505, '#8a2f24');
      // rim lip + frosted band at the suction end
      g.add(mesh(new (P.THREE.TorusGeometry)(0.0038, 0.0008, 6, 20), M.glass('#e6f2f4'), 0, 0.192, 0));
      var frost = mesh(new (P.THREE.CylinderGeometry)(0.0049, 0.0049, 0.012, 16), M.plastic('#eef4f6', 0.85), 0, 0.176, 0);
      g.add(frost);
      return g;
    }
  });

  /* ================= 4. SYRINGE ================= */

  R.register({
    id: 'syringe', name: 'Hypodermic syringe 20 mL', category: 'fluids',
    description: 'Medical syringe lying on the bench: glass barrel with wall, luer cone and needle, finger flanges, sliding rubber piston + rod, liquid charge.',
    tags: ['fluids', 'glassware', 'pressure'],
    connectors: [{ id: 'nozzle', name: 'Needle fluid port', kind: 'fluid' }],
    params: [{ key: 'plungerPos', label: 'Plunger position', type: 'number', min: 0, max: 1, step: 0.01, default: 0.35, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var yC = 0.013, rB = 0.0118, rBi = 0.0106, bl = 0.075;
      var p = clamp(o && o.plungerPos != null ? o.plungerPos : 0.35, 0, 1);
      // barrel: open-ended outer + inner glass cylinders (real wall, open back)
      var outer = mesh(new (P.THREE.CylinderGeometry)(rB, rB, bl, 26, 1, true), M.glass('#e2f0f3'), 0, yC, 0);
      outer.rotation.z = Math.PI / 2;
      outer.name = 'barrel';
      var inner = mesh(new (P.THREE.CylinderGeometry)(rBi, rBi, bl, 26, 1, true), M.glass('#e2f0f3'), 0, yC, 0);
      inner.rotation.z = Math.PI / 2;
      g.add(outer, inner);
      // back rim ring + finger flanges
      var rim = mesh(new (P.THREE.TorusGeometry)(rB, 0.0012, 6, 24), M.glass('#e2f0f3'), -bl / 2, yC, 0);
      rim.rotation.y = Math.PI / 2;
      g.add(rim);
      for (var s = -1; s <= 1; s += 2) {
        var fl = mesh(new (P.THREE.BoxGeometry)(0.004, 0.026, 0.0035), M.plastic('#dfe6ea', 0.45), -bl / 2, 0.013, s * 0.0125);
        g.add(fl);
      }
      // luer cone + tip + needle (front, +X)
      var cone = mesh(new (P.THREE.CylinderGeometry)(0.0035, rB, 0.012, 22), M.glass('#e2f0f3'), bl / 2 + 0.006, yC, 0);
      cone.rotation.z = -Math.PI / 2;
      g.add(cone);
      var luer = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.008, 12), M.brass(), bl / 2 + 0.016, yC, 0);
      luer.rotation.z = Math.PI / 2;
      g.add(luer);
      var needle = mesh(new (P.THREE.CylinderGeometry)(0.00035, 0.00035, 0.028, 8), M.steel(), bl / 2 + 0.034, yC, 0);
      needle.rotation.z = Math.PI / 2;
      g.add(needle);
      // piston disc + rod + thumb disc
      var xP = -0.03 + p * 0.056;
      var piston = mesh(new (P.THREE.CylinderGeometry)(0.0104, 0.0104, 0.008, 22), M.rubber('#3a3f46'), xP, yC, 0);
      piston.rotation.z = Math.PI / 2;
      piston.name = 'piston';
      g.add(piston);
      var rod = mesh(new (P.THREE.CylinderGeometry)(0.0028, 0.0028, 0.048, 10), M.plastic('#e8ecef', 0.5), xP - 0.024, yC, 0);
      rod.rotation.z = Math.PI / 2;
      rod.name = 'rod';
      g.add(rod);
      var thumb = mesh(new (P.THREE.CylinderGeometry)(0.013, 0.013, 0.004, 20), M.plastic('#e8ecef', 0.5), xP - 0.048, yC, 0);
      thumb.rotation.z = Math.PI / 2;
      g.add(thumb);
      // liquid charge ahead of the piston
      var xL0 = xP + 0.006, xL1 = 0.034;
      var ll = Math.max(0.0015, xL1 - xL0);
      var liq = mesh(new (P.THREE.CylinderGeometry)(rBi - 0.0004, rBi - 0.0004, ll, 18), M.water(), (xL0 + xL1) / 2, yC, 0);
      liq.rotation.z = Math.PI / 2;
      liq.name = 'liquid';
      g.add(liq);
      PT.mark(g, 'nozzle', 'fluid', bl / 2 + 0.0485, yC, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 5. BOURDON GAUGE ================= */

  R.register({
    id: 'bourdon-gauge', name: 'Bourdon pressure gauge', category: 'fluids',
    description: 'Brass-cased pressure gauge: dial-scale face, red needle, visible C-shaped bourdon tube and linkage, bottom entry stem with fluid inlet port.',
    tags: ['fluids', 'pressure', 'instrument'],
    connectors: [{ id: 'inlet', name: 'Pressure inlet', kind: 'fluid' }],
    params: [{ key: 'pressure', label: 'Pressure', type: 'number', min: 0, max: 400, step: 1, default: 120, unit: 'kPa' }],
    sim: null,
    create: function (o) {
      var g = G();
      var press = clamp(o && o.pressure != null ? o.pressure : 120, 0, 400);
      var caseR = 0.031, cy = 0.038;
      // entry stem (bottom, hex + boss) — the gauge stands on it
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0095, 0.011, 0.007, 6), M.brass(), 0, 0.0035, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.006, 12), M.brass(), 0, 0.009, 0));
      // case: deep cylinder + back cover + bezel
      var cs = mesh(new (P.THREE.CylinderGeometry)(caseR, caseR, 0.021, 36), M.brass(), 0, cy, 0);
      cs.rotation.x = Math.PI / 2;
      g.add(cs);
      var back = mesh(new (P.THREE.CylinderGeometry)(caseR, caseR, 0.002, 36), M.brass(), 0, cy, -0.011);
      back.rotation.x = Math.PI / 2;
      g.add(back);
      var bezel = mesh(new (P.THREE.TorusGeometry)(caseR - 0.0015, 0.002, 8, 36), M.brass(), 0, cy, 0.0105);
      g.add(bezel);
      // C-shaped bourdon tube + linkage (visible through open back)
      var tube = mesh(new (P.THREE.TorusGeometry)(0.014, 0.0032, 8, 30, 4.6), M.brass(), 0, cy + 0.002, -0.005);
      tube.rotation.z = DEG * 122;
      g.add(tube);
      var link = mesh(new (P.THREE.BoxGeometry)(0.012, 0.0016, 0.0016), M.steel(), 0.008, cy - 0.014, -0.005);
      link.rotation.z = 0.5;
      g.add(link);
      // dial face + glass
      var dialTex = TX.dialScale({ min: 0, max: 400, majors: 8, title: 'kPa', bg: '#f4f2ea' });
      var face = mesh(new (P.THREE.CircleGeometry)(caseR - 0.004, 36), mapMat(dialTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, cy, 0.009);
      g.add(face);
      var glass = mesh(new (P.THREE.CircleGeometry)(caseR - 0.003, 36), M.glass('#e8f4f6'), 0, cy, 0.0118);
      g.add(glass);
      // needle (rotates with the pressure param)
      var needle = G();
      needle.name = 'needle';
      needle.add(mesh(new (P.THREE.BoxGeometry)(0.0016, 0.0245, 0.0006), M.paint('#b03028'), 0, 0.0092, 0));
      needle.add(mesh(new (P.THREE.CylinderGeometry)(0.0026, 0.0026, 0.004, 12), M.brass(), 0, 0, 0));
      needle.rotation.z = DEG * (135 - press * 0.675);
      needle.position.set(0, cy, 0.0102);
      needle.children[0].rotation.x = Math.PI / 2;
      needle.children[1].rotation.x = Math.PI / 2;
      g.add(needle);
      PT.mark(g, 'inlet', 'fluid', 0, 0.002, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 6. INCLINED WELL MANOMETER ================= */

  R.register({
    id: 'manometer', name: 'Inclined well manometer', category: 'fluids',
    description: 'Well-type manometer on a wooden board: brass reservoir with dyed liquid, inclined glass measuring tube, engraved scale and pressure tap.',
    tags: ['fluids', 'pressure', 'instrument'],
    connectors: [{ id: 'tap', name: 'Pressure tap', kind: 'fluid' }],
    params: [{ key: 'tilt', label: 'Tube inclination', type: 'number', min: 10, max: 45, step: 1, default: 25, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var tilt = clamp(o && o.tilt != null ? o.tilt : 25, 10, 45) * DEG;
      // board + feet
      g.add(mesh(PT.roundedBox(0.24, 0.26, 0.014, 0.006, 0.001), M.wood('#a9825a'), 0, 0.02, 0));
      footAt(g, -0.1, 0.045, 0.008, 0.02);
      footAt(g, 0.1, 0.045, 0.008, 0.02);
      footAt(g, -0.1, -0.045, 0.008, 0.02);
      footAt(g, 0.1, -0.045, 0.008, 0.02);
      // well (brass cup) at bottom-left, protruding in front of the board
      var well = mesh(new (P.THREE.CylinderGeometry)(0.022, 0.024, 0.05, 24), M.brass(), -0.075, 0.045, 0.026);
      g.add(well);
      g.add(mesh(new (P.THREE.TorusGeometry)(0.022, 0.0015, 6, 24), M.brass(), -0.075, 0.07, 0.026));
      g.add(liquidCyl(0.0195, 0.02, 0.024, M.oil()));
      // pressure tap nipple on the well
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.014, 10), M.brass(), -0.075, 0.077, 0.026));
      PT.mark(g, 'tap', 'fluid', -0.075, 0.085, 0.026, { size: 0.004 });
      // inclined measuring tube assembly (group rotated by the tilt param)
      var tg = G();
      tg.position.set(-0.058, 0.06, 0.026);
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.0045, 0.0045, 0.185, 14, 1, true), M.glass('#e2f0f3'), 0.0925, 0, 0);
      tube.rotation.z = -Math.PI / 2;
      tg.add(tube);
      var col = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.075, 10), M.oil(), 0.0435, 0, 0);
      col.rotation.z = -Math.PI / 2;
      col.name = 'liquid';
      tg.add(col);
      // engraved scale strip along the tube
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 20; i++) {
          var x = i / 20 * w;
          ctx.fillRect(x, 0, Math.max(1, w * 0.004), h * (i % 5 === 0 ? 0.5 : 0.28));
        }
      }, { w: 512, h: 48, key: 'manometer-scale' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(0.17, 0.016), mapMat(scaleTex, M.plastic('#f4f2ea', 0.6), 0.6), 0.0925, 0.012, -0.005);
      tg.add(strip);
      tg.rotation.z = tilt;
      g.add(tg);
      return g;
    }
  });

  /* ================= 7. U-TUBE MANOMETER ================= */

  R.register({
    id: 'u-tube-manometer', name: 'U-tube manometer', category: 'fluids',
    description: 'Open U-tube manometer: twin glass limbs with 180° bend on a scale board, mercury columns with adjustable level difference, two fluid ports.',
    tags: ['fluids', 'pressure', 'instrument'],
    connectors: [{ id: 'left', name: 'Left limb port', kind: 'fluid' }, { id: 'right', name: 'Right limb port', kind: 'fluid' }],
    params: [{ key: 'levelDiff', label: 'Level difference', type: 'number', min: 0.01, max: 0.1, step: 0.005, default: 0.04, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var d = clamp(o && o.levelDiff != null ? o.levelDiff : 0.04, 0.01, 0.1);
      var boardY = 0.02, tubeR = 0.0055, yBot = 0.055, h = 0.18, mid = 0.115;
      var zF = 0.013;
      g.add(mesh(PT.roundedBox(0.16, 0.24, 0.012, 0.005, 0.001), M.wood('#a9825a'), 0, boardY, 0));
      footAt(g, -0.06, 0.04, 0.007, 0.02);
      footAt(g, 0.06, 0.04, 0.007, 0.02);
      footAt(g, -0.06, -0.04, 0.007, 0.02);
      footAt(g, 0.06, -0.04, 0.007, 0.02);
      // glass limbs (open at both functional ends) + bottom bend
      var limbGeo = new (P.THREE.CylinderGeometry)(tubeR, tubeR, h, 16, 1, true);
      var lL = mesh(limbGeo, M.glass('#e2f0f3'), -0.035, yBot + h / 2 - 0.035, zF);
      var lR = mesh(limbGeo, M.glass('#e2f0f3'), 0.035, yBot + h / 2 - 0.035, zF);
      g.add(lL, lR);
      var bend = mesh(new (P.THREE.TorusGeometry)(0.035, tubeR, 12, 24, Math.PI), M.glass('#e2f0f3'), 0, yBot - 0.035, zF);
      bend.rotation.z = Math.PI;
      g.add(bend);
      // mercury: two columns + bend fill, all named liquid
      var yL = mid - d / 2, yR = mid + d / 2;
      var cL = mesh(new (P.THREE.CylinderGeometry)(0.0042, 0.0042, yL - 0.02, 12), M.mercury(), -0.035, (0.02 + yL) / 2, zF);
      var cR = mesh(new (P.THREE.CylinderGeometry)(0.0042, 0.0042, yR - 0.02, 12), M.mercury(), 0.035, (0.02 + yR) / 2, zF);
      var cB = mesh(new (P.THREE.TorusGeometry)(0.035, 0.0042, 8, 20, Math.PI), M.mercury(), 0, yBot - 0.035, zF);
      cB.rotation.z = Math.PI;
      cL.name = 'liquid'; cR.name = 'liquid'; cB.name = 'liquid';
      g.add(cL, cR, cB);
      // scale strip between the limbs
      var scaleTex = TX.build(function (ctx, w, h2) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h2);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 12; i++) {
          var y = h2 * 0.94 - i / 12 * h2 * 0.88;
          ctx.fillRect(w * 0.2, y, w * (i % 2 === 0 ? 0.55 : 0.3), 2);
          if (i % 2 === 0) {
            ctx.font = '600 ' + (h2 * 0.09) + 'px "Arial",sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(String(i), w * 0.16, y + h2 * 0.035);
          }
        }
        ctx.font = '700 ' + (h2 * 0.08) + 'px "Arial",sans-serif';
        ctx.fillText('cm Hg', w * 0.78, h2 * 0.06);
      }, { w: 128, h: 256, key: 'utube-scale' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(0.03, 0.16), mapMat(scaleTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, mid + 0.005, boardY + 0.006);
      g.add(strip);
      PT.mark(g, 'left', 'fluid', -0.035, yBot + h - 0.035 + 0.002, zF, { size: 0.004 });
      PT.mark(g, 'right', 'fluid', 0.035, yBot + h - 0.035 + 0.002, zF, { size: 0.004 });
      return g;
    }
  });

  /* ================= 8. VENTURI TUBE ================= */

  R.register({
    id: 'venturi-tube', name: 'Venturi tube', category: 'fluids',
    description: 'Clear acrylic venturi with converging throat, three piezometer risers showing the pressure drop, flanged ends and saddle stands.',
    tags: ['fluids', 'flow', 'bernoulli'],
    connectors: [{ id: 'inlet', name: 'Fluid inlet', kind: 'fluid' }, { id: 'outlet', name: 'Fluid outlet', kind: 'fluid' }],
    params: [{ key: 'flow', label: 'Flow rate', type: 'number', min: 0, max: 1, step: 0.01, default: 0.55, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var flow = clamp(o && o.flow != null ? o.flow : 0.55, 0, 1);
      var yC = 0.062;
      // lathe body along X: outer + inner surfaces, open ends
      var pts = [
        v2(0.017, -0.115), v2(0.017, -0.075), v2(0.009, -0.045), v2(0.009, 0.005),
        v2(0.017, 0.055), v2(0.017, 0.115),
        v2(0.013, 0.115), v2(0.013, 0.055), v2(0.005, 0.005), v2(0.005, -0.045),
        v2(0.013, -0.075), v2(0.013, -0.115)
      ];
      var body = mesh(new (P.THREE.LatheGeometry)(pts, 36), M.glass('#e6f2f5'), 0, 0, 0);
      body.rotation.z = -Math.PI / 2;
      body.position.y = yC;
      body.name = 'duct';
      g.add(body);
      // flanges + saddles
      pipeFlange(g, -0.118, yC, 0.017, 0.024);
      pipeFlange(g, 0.118, yC, 0.017, 0.024);
      g.add(mesh(new (P.THREE.BoxGeometry)(0.024, 0.045, 0.034), M.darkSteel(), -0.06, 0.0225, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.024, 0.045, 0.034), M.darkSteel(), 0.06, 0.0225, 0));
      // three piezometer risers with liquid columns
      var xs = [-0.082, 0, 0.082];
      var cols = [0.016 + flow * 0.026, 0.006 + flow * 0.008, 0.013 + flow * 0.019];
      for (var i = 0; i < 3; i++) {
        var rt = mesh(new (P.THREE.CylinderGeometry)(0.0038, 0.0038, 0.05, 12, 1, true), M.glass('#e2f0f3'), xs[i], yC + 0.015 + 0.025, 0);
        g.add(rt);
        var lc = mesh(new (P.THREE.CylinderGeometry)(0.0028, 0.0028, Math.max(0.003, cols[i]), 10), M.water(), xs[i], yC + 0.017 + Math.max(0.003, cols[i]) / 2, 0);
        lc.name = 'liquid';
        g.add(lc);
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.005, 10), M.brass(), xs[i], yC + 0.0155, 0));
      }
      PT.mark(g, 'inlet', 'fluid', -0.122, yC, 0, { size: 0.004 });
      PT.mark(g, 'outlet', 'fluid', 0.122, yC, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 9. BERNOULLI APPARATUS ================= */

  R.register({
    id: 'bernoulli-apparatus', name: 'Bernoulli demonstration bench', category: 'fluids',
    description: 'Bench-top Bernoulli apparatus: blower housing with inlet ring, converging duct, transparent test section with static tappings, sliding probe and exit cone.',
    tags: ['fluids', 'flow', 'bernoulli'],
    connectors: [],
    params: [{ key: 'fanSpeed', label: 'Fan speed', type: 'number', min: 0, max: 1, step: 0.01, default: 0.6, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var speed = clamp(o && o.fanSpeed != null ? o.fanSpeed : 0.6, 0, 1);
      var yB = 0.016, yC = yB + 0.055;
      g.add(mesh(PT.roundedBox(0.42, yB, 0.16, 0.008, 0.002), M.paint('#27405a'), 0, 0, 0));
      footAt(g, -0.18, 0.06, 0.008, 0.008);
      footAt(g, 0.18, 0.06, 0.008, 0.008);
      footAt(g, -0.18, -0.06, 0.008, 0.008);
      footAt(g, 0.18, -0.06, 0.008, 0.008);
      // blower housing + motor bulge + inlet ring + grille
      g.add(mesh(PT.roundedBox(0.1, 0.11, 0.12, 0.012, 0.003), M.paint('#c0392b'), -0.155, yB, 0));
      var motor = mesh(new (P.THREE.CylinderGeometry)(0.02, 0.02, 0.05, 14), M.darkSteel(), -0.155, yB + 0.125, 0);
      g.add(motor);
      var ring = mesh(new (P.THREE.TorusGeometry)(0.028, 0.004, 8, 24), M.paint('#c0392b'), -0.208, yC, 0);
      ring.rotation.y = Math.PI / 2;
      g.add(ring);
      var grille = PT.ventGrid(0.05, 0.06, 3, 4);
      grille.rotation.x = 0;
      grille.position.set(-0.155, yB + 0.085, 0.062);
      g.add(grille);
      // converging duct (frustum) into the test section
      var duct = mesh(new (P.THREE.CylinderGeometry)(0.028, 0.05, 0.06, 22, 1, true), M.paint('#c0392b'), -0.075, yC, 0);
      duct.rotation.z = -Math.PI / 2;
      g.add(duct);
      var test = mesh(new (P.THREE.CylinderGeometry)(0.028, 0.028, 0.16, 22, 1, true), M.glass('#e2f0f3'), 0.04, yC, 0);
      test.rotation.z = -Math.PI / 2;
      test.name = 'duct';
      g.add(test);
      var exitC = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.028, 0.06, 22, 1, true), M.paint('#c0392b'), 0.15, yC, 0);
      exitC.rotation.z = -Math.PI / 2;
      g.add(exitC);
      // static tappings (three small brass nipples)
      for (var i = 0; i < 3; i++) {
        var nx = -0.02 + i * 0.06;
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.014, 8), M.brass(), nx, yC + 0.033, 0));
      }
      // sliding pitot probe on a collar
      var probe = G();
      probe.name = 'probe';
      var collar = mesh(new (P.THREE.CylinderGeometry)(0.03, 0.03, 0.012, 18), M.brass(), 0, 0, 0);
      collar.rotation.z = Math.PI / 2;
      probe.add(collar);
      var ptube = mesh(new (P.THREE.CylinderGeometry)(0.0025, 0.0025, 0.08, 8), M.steel(), -0.05, 0, 0);
      ptube.rotation.z = Math.PI / 2;
      probe.add(ptube);
      var ptip = mesh(new (P.THREE.ConeGeometry)(0.0025, 0.006, 8), M.steel(), -0.093, 0, 0);
      ptip.rotation.z = Math.PI / 2;
      probe.add(ptip);
      probe.position.set(0.05 + (speed - 0.5) * 0.03, yC, 0);
      g.add(probe);
      return g;
    }
  });

  /* ================= 10. FLOW METER (ROTAMETER) ================= */

  R.register({
    id: 'flow-meter', name: 'Rotameter flow meter', category: 'fluids',
    description: 'Variable-area flow meter: tapered glass tube with stainless float, engraved backplate scale, brass end fittings with needle valve and two fluid ports.',
    tags: ['fluids', 'flow', 'measurement'],
    connectors: [{ id: 'inlet', name: 'Fluid inlet', kind: 'fluid' }, { id: 'outlet', name: 'Fluid outlet', kind: 'fluid' }],
    params: [{ key: 'flow', label: 'Flow rate', type: 'number', min: 0, max: 1, step: 0.01, default: 0.45, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var flow = clamp(o && o.flow != null ? o.flow : 0.45, 0, 1);
      g.add(mesh(PT.roundedBox(0.075, 0.012, 0.075, 0.008, 0.002), M.paint('#27405a'), 0, 0, 0));
      // bottom fitting with inlet stub + needle valve knob
      g.add(mesh(new (P.THREE.BoxGeometry)(0.036, 0.02, 0.03), M.brass(), 0, 0.022, 0));
      var inStub = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.02, 10), M.brass(), -0.028, 0.022, 0);
      inStub.rotation.z = Math.PI / 2;
      g.add(inStub);
      PT.mark(g, 'inlet', 'fluid', -0.039, 0.022, 0, { size: 0.004 });
      var knob = PT.knob(0.008, 0.007, '#c0392b');
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.012, 0.014, 0.02);
      g.add(knob);
      // tapered glass tube
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.0135, 0.009, 0.16, 22, 1, true), M.glass('#e2f0f3'), 0, 0.112, 0);
      tube.name = 'tube';
      g.add(tube);
      // float (stainless cone + rib disc)
      var floatG = G();
      floatG.name = 'float';
      floatG.add(mesh(new (P.THREE.ConeGeometry)(0.0058, 0.011, 14), M.steel(), 0, -0.004, 0));
      floatG.add(mesh(new (P.THREE.CylinderGeometry)(0.0052, 0.0052, 0.003, 14), M.darkSteel(), 0, 0.003, 0));
      floatG.position.set(0, 0.045 + flow * 0.125, 0);
      g.add(floatG);
      // top fitting with outlet stub
      g.add(mesh(new (P.THREE.BoxGeometry)(0.036, 0.018, 0.03), M.brass(), 0, 0.201, 0));
      var outStub = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.02, 10), M.brass(), 0.028, 0.201, 0);
      outStub.rotation.z = Math.PI / 2;
      g.add(outStub);
      PT.mark(g, 'outlet', 'fluid', 0.039, 0.201, 0, { size: 0.004 });
      // scale strip behind the tube
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 10; i++) {
          var y = h * 0.94 - i / 10 * h * 0.86;
          ctx.fillRect(0, y, w * (i % 2 === 0 ? 0.42 : 0.22), 2);
        }
        ctx.font = '700 ' + (h * 0.1) + 'px "Arial",sans-serif';
        ctx.fillText('L/min', w * 0.1, h * 0.08);
      }, { w: 96, h: 256, key: 'rotameter-scale' });
      g.add(mesh(new (P.THREE.PlaneGeometry)(0.022, 0.15), mapMat(scaleTex, M.plastic('#f4f2ea', 0.6), 0.6), -0.014, 0.112, -0.014));
      return g;
    }
  });

  /* ================= 11. TRANSPARENT PIPE SECTION ================= */

  R.register({
    id: 'transparent-pipe-section', name: 'Transparent pipe section', category: 'fluids',
    description: 'Flanged clear-pipe segment: double-wall acrylic tube, brass flanges with bolts, saddle supports and a partially fillable water body.',
    tags: ['fluids', 'pipe', 'flow'],
    connectors: [{ id: 'inlet', name: 'Fluid inlet', kind: 'fluid' }, { id: 'outlet', name: 'Fluid outlet', kind: 'fluid' }],
    params: [{ key: 'fillLevel', label: 'Fill level', type: 'number', min: 0, max: 1, step: 0.01, default: 1, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var fill = clamp(o && o.fillLevel != null ? o.fillLevel : 1, 0, 1);
      var rO = 0.015, rI = 0.012, yC = 0.03, len = 0.2;
      var outer = mesh(new (P.THREE.CylinderGeometry)(rO, rO, len, 26, 1, true), M.glass('#e6f2f5'), 0, yC, 0);
      outer.rotation.z = Math.PI / 2;
      outer.name = 'pipe';
      var inner = mesh(new (P.THREE.CylinderGeometry)(rI, rI, len, 26, 1, true), M.glass('#e6f2f5'), 0, yC, 0);
      inner.rotation.z = Math.PI / 2;
      g.add(outer, inner);
      pipeFlange(g, -len / 2 - 0.003, yC, rO, 0.024);
      pipeFlange(g, len / 2 + 0.003, yC, rO, 0.024);
      // saddle supports
      g.add(mesh(new (P.THREE.BoxGeometry)(0.02, yC - rO, 0.036), M.darkSteel(), -0.058, (yC - rO) / 2, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.02, yC - rO, 0.036), M.darkSteel(), 0.058, (yC - rO) / 2, 0));
      // partially filled water: cylinder squashed in the vertical direction
      var liq = mesh(new (P.THREE.CylinderGeometry)(rI - 0.0005, rI - 0.0005, len - 0.012, 22), M.water(), 0, 0, 0);
      liq.rotation.z = -Math.PI / 2;
      liq.scale.x = Math.max(0.05, fill);
      liq.position.y = yC - (rI - 0.0005) * (1 - Math.max(0.05, fill));
      liq.name = 'liquid';
      g.add(liq);
      PT.mark(g, 'inlet', 'fluid', -len / 2 - 0.008, yC, 0, { size: 0.004 });
      PT.mark(g, 'outlet', 'fluid', len / 2 + 0.008, yC, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 12. PIPE VALVE ================= */

  R.register({
    id: 'pipe-valve', name: 'Gate valve with handwheel', category: 'fluids',
    description: 'Brass gate valve on flanged pipe stubs: rounded body, bonnet, rising stem and spoked handwheel that turns with the opening param.',
    tags: ['fluids', 'pipe', 'valve'],
    connectors: [{ id: 'inlet', name: 'Fluid inlet', kind: 'fluid' }, { id: 'outlet', name: 'Fluid outlet', kind: 'fluid' }],
    params: [{ key: 'opening', label: 'Valve opening', type: 'number', min: 0, max: 1, step: 0.01, default: 0.7, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var open = clamp(o && o.opening != null ? o.opening : 0.7, 0, 1);
      var yC = 0.024, rP = 0.012;
      // pipe stubs + flanges
      var stubGeo = new (P.THREE.CylinderGeometry)(rP, rP, 0.05, 18, 1, true);
      var sL = mesh(stubGeo, M.brass(), -0.05, yC, 0);
      sL.rotation.z = Math.PI / 2;
      var sR = mesh(stubGeo, M.brass(), 0.05, yC, 0);
      sR.rotation.z = Math.PI / 2;
      g.add(sL, sR);
      pipeFlange(g, -0.077, yC, rP, 0.019);
      pipeFlange(g, 0.077, yC, rP, 0.019);
      // valve body + saddle feet
      var body = mesh(new (P.THREE.SphereGeometry)(0.024, 22, 16), M.brass(), 0, yC, 0);
      body.scale.set(1.05, 0.85, 0.85);
      g.add(body);
      g.add(mesh(new (P.THREE.BoxGeometry)(0.016, yC - 0.004, 0.024), M.darkSteel(), 0, (yC - 0.004) / 2, 0));
      // bonnet + stem
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.014, 0.022, 14), M.brass(), 0, 0.05, 0));
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.012 + open * 0.012, 8), M.steel(), 0, 0.066 + open * 0.006, 0);
      g.add(stem);
      // handwheel
      var wheel = G();
      wheel.name = 'handwheel';
      wheel.add(mesh(new (P.THREE.TorusGeometry)(0.017, 0.0028, 8, 26), M.paint('#27405a'), 0, 0, 0));
      for (var i = 0; i < 4; i++) {
        var sp = mesh(new (P.THREE.BoxGeometry)(0.03, 0.002, 0.003), M.paint('#27405a'), 0, 0, 0);
        sp.rotation.z = i * Math.PI / 4;
        wheel.add(sp);
      }
      wheel.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.006, 10), M.brass(), 0, 0, 0));
      wheel.children.forEach(function (c) { c.rotation.x = Math.PI / 2; });
      wheel.rotation.y = open * 3.0;
      wheel.position.set(0, 0.078 + open * 0.012, 0);
      g.add(wheel);
      PT.mark(g, 'inlet', 'fluid', -0.083, yC, 0, { size: 0.004 });
      PT.mark(g, 'outlet', 'fluid', 0.083, yC, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 13. WATER PUMP ================= */

  R.register({
    id: 'water-pump', name: 'Electric water pump', category: 'fluids',
    description: 'Centrifugal pump: finned motor with junction box (live/neutral terminals), volute casing, axial inlet and radial outlet ports on a base plate.',
    tags: ['fluids', 'pump', 'flow'],
    connectors: [
      { id: 'inlet', name: 'Fluid inlet (suction)', kind: 'fluid' },
      { id: 'outlet', name: 'Fluid outlet (delivery)', kind: 'fluid' },
      { id: 'live', name: 'Live terminal', kind: 'electrical' },
      { id: 'neutral', name: 'Neutral terminal', kind: 'electrical' }
    ],
    params: [{ key: 'resistance', label: 'Motor resistance', type: 'number', min: 5, max: 500, step: 1, default: 45, unit: 'ohm' }],
    sim: { type: 'resistor', rParam: 'resistance' },
    create: function (o) {
      var g = G();
      var mR = 0.034, mY = 0.008 + mR;
      // base plate + feet pads
      g.add(mesh(PT.roundedBox(0.17, 0.008, 0.095, 0.008, 0.002), M.paint('#27405a'), 0, 0.004, 0));
      footAt(g, -0.075, 0.036, 0.006, 0.008);
      footAt(g, 0.075, 0.036, 0.006, 0.008);
      footAt(g, -0.075, -0.036, 0.006, 0.008);
      footAt(g, 0.075, -0.036, 0.006, 0.008);
      // motor body + cooling fin rings + fan cover
      var motor = mesh(new (P.THREE.CylinderGeometry)(mR, mR, 0.1, 24), M.darkSteel(), -0.028, mY, 0);
      motor.rotation.z = Math.PI / 2;
      g.add(motor);
      for (var i = 0; i < 5; i++) {
        var fin = mesh(new (P.THREE.TorusGeometry)(mR + 0.001, 0.0012, 6, 24), M.darkSteel(), -0.068 + i * 0.018, mY, 0);
        fin.rotation.y = Math.PI / 2;
        g.add(fin);
      }
      var cover = mesh(new (P.THREE.CylinderGeometry)(mR + 0.003, mR + 0.003, 0.006, 24), M.plastic('#23262c', 0.6), -0.081, mY, 0);
      cover.rotation.z = Math.PI / 2;
      g.add(cover);
      // junction box + terminals + gland
      g.add(mesh(PT.roundedBox(0.034, 0.02, 0.042, 0.004, 0.001), M.plastic('#23262c', 0.55), -0.028, mY + mR + 0.01, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.012, 8), M.rubber('#3a3f46'), -0.028, mY + mR + 0.004, 0));
      PT.mark(g, 'live', 'electrical', -0.038, mY + mR + 0.01, 0.022, { polarity: '+', size: 0.0035 });
      PT.mark(g, 'neutral', 'electrical', -0.018, mY + mR + 0.01, 0.022, { polarity: '-', size: 0.0035 });
      // volute casing (squashed torus) + outlet (up) + inlet (axial)
      var volute = mesh(new (P.THREE.TorusGeometry)(0.024, 0.0165, 14, 28), M.paint('#c0392b'), 0.052, mY, 0);
      volute.rotation.y = Math.PI / 2;
      volute.scale.set(1, 1, 0.78);
      g.add(volute);
      var out = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.03, 14), M.brass(), 0.052, mY + 0.039, 0);
      g.add(out);
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.015, 0.015, 0.004, 14), M.brass(), 0.052, mY + 0.055, 0));
      PT.mark(g, 'outlet', 'fluid', 0.052, mY + 0.058, 0, { size: 0.004 });
      var inn = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.026, 14), M.brass(), 0.076, mY, 0);
      inn.rotation.z = Math.PI / 2;
      g.add(inn);
      PT.mark(g, 'inlet', 'fluid', 0.09, mY, 0, { size: 0.004 });
      // nameplate
      var plate = PT.textPlate(0.045, 0.014, [{ t: 'PUMP  0.5 HP', size: 0.5, color: '#e8e6df' }], { bg: '#23262c', w: 256, h: 80 });
      plate.position.set(-0.028, mY, mR + 0.0006);
      g.add(plate);
      return g;
    }
  });

  /* ================= 14. RESERVOIR TANK ================= */

  R.register({
    id: 'reservoir-tank', name: 'Reservoir tank with drain', category: 'fluids',
    description: 'Open acrylic reservoir on a steel stand: thick-walled vessel, ring graduations, bottom drain pipe with tap and hose barb, animatable water level.',
    tags: ['fluids', 'tank', 'flow'],
    connectors: [{ id: 'outlet', name: 'Drain outlet', kind: 'fluid' }],
    params: [{ key: 'fillLevel', label: 'Fill level', type: 'number', min: 0, max: 1, step: 0.01, default: 0.7, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var fill = clamp(o && o.fillLevel != null ? o.fillLevel : 0.7, 0, 1);
      var rO = 0.05, rI = 0.047, h = 0.115, y0 = 0.09;
      // steel stand: 4 legs + top frame
      var lx = 0.042, lz = 0.042;
      var legs = [[-lx, -lz], [lx, -lz], [-lx, lz], [lx, lz]];
      for (var i = 0; i < 4; i++) g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, y0, 10), M.darkSteel(), legs[i][0], y0 / 2, legs[i][1]));
      for (var s = 0; s < 4; s += 2) {
        var fr1 = mesh(new (P.THREE.BoxGeometry)(2 * lx, 0.006, 0.008), M.darkSteel(), 0, y0 - 0.003, s === 0 ? -lz : lz);
        var fr2 = mesh(new (P.THREE.BoxGeometry)(0.008, 0.006, 2 * lz), M.darkSteel(), s === 0 ? -lx : lx, y0 - 0.003, 0);
        g.add(fr1, fr2);
      }
      // tank vessel + liquid
      var tank = mesh(glassVessel(rO, rI, h, 0.006, 40), M.glass('#e6f2f5'), 0, y0, 0);
      tank.name = 'tank';
      g.add(tank);
      var level = fill * (h - 0.012);
      g.add(liquidCyl(rI - 0.0007, level, y0 + 0.007, M.water()));
      gradRing(g, rO + 0.0004, y0 + h * 0.35, '#3d4652');
      gradRing(g, rO + 0.0004, y0 + h * 0.6, '#3d4652');
      gradRing(g, rO + 0.0004, y0 + h * 0.85, '#8a2f24');
      // drain pipe + tap + hose barb
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.007, 0.007, 0.045, 10), M.brass(), 0, y0 - 0.0225, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.01, 6), M.brass(), 0, y0 - 0.04, 0));
      var barb = mesh(new (P.THREE.CylinderGeometry)(0.0045, 0.0035, 0.022, 10), M.brass(), 0.016, y0 - 0.04, 0);
      barb.rotation.z = -Math.PI / 2;
      g.add(barb);
      var tapWheel = mesh(new (P.THREE.TorusGeometry)(0.008, 0.0018, 6, 16), M.paint('#c0392b'), 0, y0 - 0.04, 0);
      tapWheel.rotation.x = Math.PI / 2;
      g.add(tapWheel);
      PT.mark(g, 'outlet', 'fluid', 0.028, y0 - 0.04, 0, { size: 0.004 });
      return g;
    }
  });

  /* ================= 15. NOZZLE ================= */

  R.register({
    id: 'nozzle', name: 'Converging nozzle', category: 'fluids',
    description: 'Brass converging nozzle with inlet flange, barrel, smooth contraction and tip nipple, presented on V-saddles with fluid ports.',
    tags: ['fluids', 'flow', 'nozzle'],
    connectors: [{ id: 'inlet', name: 'Fluid inlet', kind: 'fluid' }, { id: 'outlet', name: 'Fluid outlet (jet)', kind: 'fluid' }],
    params: [{ key: 'tipDiameter', label: 'Tip diameter', type: 'number', min: 0.004, max: 0.012, step: 0.001, default: 0.008, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var tipD = clamp(o && o.tipDiameter != null ? o.tipDiameter : 0.008, 0.004, 0.012);
      var rTip = tipD / 2, yC = 0.02;
      // lathe along X: flange -> barrel -> cone -> tip nipple
      var pts = [
        v2(0.02, -0.062), v2(0.02, -0.054), v2(0.016, -0.05), v2(0.016, -0.008),
        v2(rTip + 0.002, 0.04), v2(rTip, 0.046), v2(rTip, 0.066), v2(rTip + 0.0012, 0.066), v2(rTip + 0.0012, 0.05)
      ];
      var body = mesh(new (P.THREE.LatheGeometry)(pts, 30), M.brass(), 0, 0, 0);
      body.rotation.z = -Math.PI / 2;
      body.position.y = yC;
      g.add(body);
      // V-saddles
      for (var i = 0; i < 2; i++) {
        var x = i === 0 ? -0.045 : 0.022;
        var s1 = mesh(new (P.THREE.BoxGeometry)(0.014, 0.014, 0.026), M.darkSteel(), x, 0.007, 0);
        s1.rotation.z = 0.5;
        var s2 = mesh(new (P.THREE.BoxGeometry)(0.014, 0.014, 0.026), M.darkSteel(), x, 0.007, 0);
        s2.rotation.z = -0.5;
        g.add(s1, s2);
        g.add(mesh(new (P.THREE.BoxGeometry)(0.018, 0.006, 0.03), M.darkSteel(), x, 0.003, 0));
      }
      PT.mark(g, 'inlet', 'fluid', -0.064, yC, 0, { size: 0.004 });
      PT.mark(g, 'outlet', 'fluid', 0.068, yC, 0, { size: 0.0035 });
      return g;
    }
  });

  /* ================= 16. PITOT TUBE ================= */

  R.register({
    id: 'pitot-tube', name: 'Pitot-static tube', category: 'fluids',
    description: 'Pitot-static probe on a stand: streamlined head with rounded nose, static ring, quarter-bend stem, separate total and static pressure ports.',
    tags: ['fluids', 'flow', 'measurement'],
    connectors: [{ id: 'total', name: 'Total pressure port', kind: 'fluid' }, { id: 'static', name: 'Static pressure port', kind: 'fluid' }],
    params: [{ key: 'yawAngle', label: 'Yaw angle', type: 'number', min: -30, max: 30, step: 1, default: 0, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var yaw = clamp(o && o.yawAngle != null ? o.yawAngle : 0, -30, 30) * DEG;
      // base + stem
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.045, 0.05, 0.012, 26), M.darkSteel(), 0, 0.006, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.155, 12), M.brass(), 0, 0.0885, 0));
      // probe assembly (rotates for yaw)
      var pg = G();
      pg.position.y = 0.15;
      pg.rotation.y = yaw;
      // quarter bend connecting stem top to horizontal probe
      var bend = mesh(new (P.THREE.TorusGeometry)(0.015, 0.0055, 10, 16, Math.PI / 2), M.brass(), 0, 0, 0);
      pg.add(bend);
      var probe = mesh(new (P.THREE.CylinderGeometry)(0.0042, 0.0042, 0.1, 12), M.brass(), 0.065, -0.015, 0);
      probe.rotation.z = -Math.PI / 2;
      pg.add(probe);
      var nose = mesh(new (P.THREE.SphereGeometry)(0.0042, 12, 8, 0, Math.PI / 2), M.brass(), 0.115, -0.015, 0);
      nose.rotation.z = -Math.PI / 2;
      pg.add(nose);
      var stat = mesh(new (P.THREE.TorusGeometry)(0.0044, 0.0008, 6, 14), M.darkSteel(), 0.08, -0.015, 0);
      stat.rotation.y = Math.PI / 2;
      pg.add(stat);
      // top manifold + two nipples
      g.add(mesh(new (P.THREE.BoxGeometry)(0.034, 0.006, 0.01), M.brass(), 0, 0.152, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0026, 0.0026, 0.022, 8), M.brass(), -0.012, 0.166, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0026, 0.0026, 0.022, 8), M.brass(), 0.012, 0.166, 0));
      PT.mark(g, 'total', 'fluid', -0.012, 0.179, 0, { size: 0.0035 });
      PT.mark(g, 'static', 'fluid', 0.012, 0.179, 0, { size: 0.0035 });
      g.add(pg);
      return g;
    }
  });

  /* ================= 17. HYDROMETER ================= */

  R.register({
    id: 'hydrometer', name: 'Hydrometer in jar', category: 'fluids',
    description: 'Glass hydrometer floating in a specimen jar: weighted bulb, paper scale inside the stem, separate liquid body (water or oil) for density tests.',
    tags: ['fluids', 'density', 'buoyancy'],
    connectors: [],
    params: [{ key: 'liquid', label: 'Test liquid', type: 'select', default: 'water', options: [{ value: 'water', label: 'Water' }, { value: 'oil', label: 'Oil' }] }],
    sim: null,
    create: function (o) {
      var g = G();
      var oil = o && o.liquid === 'oil';
      var rO = 0.033, rI = 0.031, h = 0.15, bw = 0.006;
      var jar = mesh(glassVessel(rO, rI, h, bw, 36), M.glass('#dfeef2'), 0, 0, 0);
      jar.name = 'jar';
      g.add(jar);
      var level = 0.115;
      g.add(liquidCyl(rI - 0.0007, level, bw + 0.001, oil ? M.oil() : M.water()));
      // floating hydrometer group (editor can bob it)
      var hyd = G();
      hyd.name = 'float';
      var bulb = mesh(new (P.THREE.SphereGeometry)(0.0095, 18, 14), M.glass('#e6f2f4'), 0, 0, 0);
      hyd.add(bulb);
      hyd.add(mesh(new (P.THREE.SphereGeometry)(0.005, 10, 8), M.darkSteel(), 0, -0.0045, 0)); // ballast
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.0037, 0.0037, 0.082, 12), M.glass('#e6f2f4'), 0, 0.047, 0);
      hyd.add(stem);
      var paper = mesh(new (P.THREE.CylinderGeometry)(0.0032, 0.0032, 0.05, 10), M.plastic('#f2efe4', 0.8), 0, 0.058, 0);
      hyd.add(paper);
      hyd.add(mesh(new (P.THREE.SphereGeometry)(0.0038, 10, 8), M.glass('#e6f2f4'), 0, 0.09, 0));
      hyd.position.set(0, 0.119, 0);
      g.add(hyd);
      gradRing(g, rO + 0.0004, h * 0.8, '#3d4652');
      return g;
    }
  });

  /* ================= 18. HYDRAULIC PRESS ================= */

  R.register({
    id: 'hydraulic-press', name: 'Hydraulic press (two cylinders)', category: 'fluids',
    description: 'Pascal two-cylinder press: large and small pistons in open brass cylinders, connecting line with elbows, platform and T-handle, animatable by applied pressure.',
    tags: ['fluids', 'pressure', 'pascal'],
    connectors: [],
    params: [{ key: 'appliedPressure', label: 'Applied pressure', type: 'number', min: 0, max: 1, step: 0.01, default: 0.35, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var pr = clamp(o && o.appliedPressure != null ? o.appliedPressure : 0.35, 0, 1);
      var yB = 0.014;
      g.add(mesh(PT.roundedBox(0.2, yB, 0.1, 0.008, 0.002), M.darkSteel(), 0, 0, 0));
      // big cylinder (open, double wall) + piston + platform
      var bigO = mesh(new (P.THREE.CylinderGeometry)(0.03, 0.03, 0.09, 22, 1, true), M.brass(), 0.055, yB + 0.045, 0);
      var bigI = mesh(new (P.THREE.CylinderGeometry)(0.0265, 0.0265, 0.09, 22, 1, true), M.brass(), 0.055, yB + 0.045, 0);
      g.add(bigO, bigI);
      var lift = pr * 0.05;
      var pBig = G();
      pBig.name = 'piston';
      var dBig = mesh(new (P.THREE.CylinderGeometry)(0.0262, 0.0262, 0.012, 20), M.steel(), 0, 0, 0);
      dBig.name = 'piston';
      pBig.add(dBig);
      pBig.add(mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.05 + lift, 10), M.steel(), 0, 0.031 + lift / 2, 0));
      pBig.add(mesh(new (P.THREE.CylinderGeometry)(0.045, 0.045, 0.008, 24), M.darkSteel(), 0, 0.06 + lift, 0));
      pBig.position.set(0.055, yB + 0.03 + lift, 0);
      g.add(pBig);
      // small cylinder + piston + T-handle
      var smO = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.1, 14, 1, true), M.brass(), -0.055, yB + 0.05, 0);
      var smI = mesh(new (P.THREE.CylinderGeometry)(0.0075, 0.0075, 0.1, 14, 1, true), M.brass(), -0.055, yB + 0.05, 0);
      g.add(smO, smI);
      var pSm = G();
      pSm.name = 'piston2';
      var dSm = mesh(new (P.THREE.CylinderGeometry)(0.0074, 0.0074, 0.008, 14), M.steel(), 0, 0, 0);
      pSm.add(dSm);
      var drop = pr * 0.055;
      pSm.add(mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.05, 8), M.steel(), 0, 0.029, 0));
      pSm.add(mesh(new (P.THREE.BoxGeometry)(0.05, 0.006, 0.006), M.darkSteel(), 0, 0.054, 0));
      pSm.position.set(-0.055, yB + 0.085 - drop, 0);
      g.add(pSm);
      // connecting line in front: stubs + elbow arcs + horizontal run
      var zF = 0.028;
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.02, 8), M.brass(), 0.055, yB + 0.01, zF));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.02, 8), M.brass(), -0.055, yB + 0.01, zF));
      var e1 = mesh(new (P.THREE.TorusGeometry)(0.012, 0.005, 8, 12, Math.PI / 2), M.brass(), 0.067, yB + 0.02, zF);
      e1.rotation.y = Math.PI / 2;
      e1.rotation.x = Math.PI / 2;
      var e2 = mesh(new (P.THREE.TorusGeometry)(0.012, 0.005, 8, 12, Math.PI / 2), M.brass(), -0.067, yB + 0.02, zF);
      e2.rotation.y = Math.PI / 2;
      e2.rotation.x = -Math.PI / 2;
      g.add(e1, e2);
      var run = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.11, 10), M.brass(), 0, yB + 0.02, zF);
      run.rotation.z = Math.PI / 2;
      g.add(run);
      return g;
    }
  });

  /* ================= 19. HYDRAULIC LIFT ================= */

  R.register({
    id: 'hydraulic-lift', name: 'Hydraulic lift platform', category: 'fluids',
    description: 'Single-piston hydraulic lift: cabinet base with reservoir, central brass cylinder, rising piston with platform, hand pump lever and relief knob.',
    tags: ['fluids', 'pressure', 'pascal'],
    connectors: [],
    params: [{ key: 'liftHeight', label: 'Lift height', type: 'number', min: 0, max: 0.06, step: 0.002, default: 0.03, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var lift = clamp(o && o.liftHeight != null ? o.liftHeight : 0.03, 0, 0.06);
      var cabH = 0.06;
      g.add(mesh(PT.roundedBox(0.2, cabH, 0.13, 0.01, 0.002), M.paint('#27405a'), 0, 0, 0));
      g.add(mesh(PT.roundedBox(0.19, 0.004, 0.12, 0.006, 0.001), M.paint('#20313e'), 0, cabH + 0.002, 0));
      footAt(g, -0.085, 0.05, 0.007, 0.008);
      footAt(g, 0.085, 0.05, 0.007, 0.008);
      footAt(g, -0.085, -0.05, 0.007, 0.008);
      footAt(g, 0.085, -0.05, 0.007, 0.008);
      // cylinder housing + piston assembly
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.03, 0.033, 0.024, 22), M.brass(), 0, cabH + 0.014, 0));
      var p = G();
      p.name = 'piston';
      var disc = mesh(new (P.THREE.CylinderGeometry)(0.028, 0.028, 0.016, 22), M.steel(), 0, 0.008, 0);
      disc.name = 'piston';
      p.add(disc);
      p.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.05 + lift, 12), M.steel(), 0, 0.041 + lift / 2, 0));
      var plat = mesh(PT.roundedBox(0.15, 0.01, 0.1, 0.006, 0.002), M.darkSteel(), 0, 0.071 + lift, 0);
      plat.name = 'platform';
      p.add(plat);
      p.position.set(0, cabH + 0.026, 0);
      g.add(p);
      // pump lever on the side + pivot bracket
      g.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.016, 0.016), M.darkSteel(), -0.095, 0.04, 0));
      var lever = G();
      lever.name = 'lever';
      lever.add(mesh(new (P.THREE.BoxGeometry)(0.1, 0.008, 0.012), M.paint('#c0392b'), 0.03, 0.012, 0));
      lever.add(mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.03, 8), M.rubber('#17181c'), 0.078, 0.02, 0));
      lever.children[1].rotation.x = Math.PI / 2;
      lever.rotation.z = -0.25;
      lever.position.set(-0.095, 0.042, 0);
      g.add(lever);
      // hose to the cylinder + relief knob
      g.add(PT.lead(v3(-0.09, 0.03, 0.014), v3(-0.03, 0.062, 0.02), 0.003, M.rubber('#17181c')));
      g.add(PT.lead(v3(-0.03, 0.062, 0.02), v3(0, 0.075, 0.018), 0.003, M.rubber('#17181c')));
      var relief = PT.knob(0.008, 0.007, '#c0392b');
      relief.rotation.x = Math.PI / 2;
      relief.position.set(0.06, 0.04, 0.066);
      g.add(relief);
      return g;
    }
  });

  /* ================= 20. BUOYANCY TANK ================= */

  R.register({
    id: 'buoyancy-tank', name: 'Buoyancy tank (Archimedes)', category: 'fluids',
    description: 'Archimedes buoyancy tank: glass-walled water bath with overflow spout and catch beaker, brass ball hung from a spring so the editor can submerge it.',
    tags: ['fluids', 'buoyancy', 'archimedes'],
    connectors: [],
    params: [{ key: 'waterLevel', label: 'Water level', type: 'number', min: 0, max: 1, step: 0.01, default: 0.75, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var fill = clamp(o && o.waterLevel != null ? o.waterLevel : 0.75, 0, 1);
      var w = 0.1, d = 0.1, h = 0.1, t = 0.003;
      g.add(glassTankBox(w, d, h, t));
      var level = 0.006 + fill * 0.072;
      g.add(liquidCyl(0.046, level - 0.003, 0.004, M.water()));
      // overflow spout through the right wall near the top + catch beaker
      var sp = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.03, 10), M.glass('#e6f2f5'), w / 2 + 0.008, 0.092, 0);
      sp.rotation.z = Math.PI / 2;
      g.add(sp);
      var lip = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.005, 0.008, 12), M.glass('#e6f2f5'), w / 2 + 0.025, 0.092, 0);
      lip.rotation.z = -Math.PI / 2;
      g.add(lip);
      var cup = mesh(glassVessel(0.019, 0.0175, 0.038, 0.003, 24), M.glass('#dfeef2'), w / 2 + 0.055, 0, 0);
      g.add(cup);
      g.add(liquidCyl(0.0168, 0.008, 0.004, M.water()));
      // post + arm + spring + suspended brass ball (submerged)
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, 0.165, 12), M.darkSteel(), -w / 2 - 0.014, 0.0825, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(w / 2 + 0.014, 0.008, 0.01), M.darkSteel(), -(w / 2 + 0.014) / 2 + 0.004, 0.165, 0));
      var spring = mesh(PT.spring(0.006, 0.028, 9, 0.001), M.steel(), 0, 0.161 - 0.014, 0);
      g.add(spring);
      var ball = mesh(new (P.THREE.SphereGeometry)(0.018, 20, 16), M.brass(), 0, 0.1, 0);
      ball.name = 'float';
      g.add(ball);
      g.add(PT.lead(v3(0, 0.133, 0), v3(0, 0.118, 0), 0.0008, M.steel()));
      return g;
    }
  });

  /* ================= 21. FLOATING BLOCK ================= */

  R.register({
    id: 'floating-block', name: 'Floating block tank', category: 'fluids',
    description: 'Glass tank with water and a floating wooden block whose draft follows the density param — visualises Archimedes principle.',
    tags: ['fluids', 'buoyancy', 'density'],
    connectors: [],
    params: [{ key: 'blockDensity', label: 'Block density (relative)', type: 'number', min: 0.3, max: 0.9, step: 0.05, default: 0.6, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var dens = clamp(o && o.blockDensity != null ? o.blockDensity : 0.6, 0.3, 0.9);
      var w = 0.11, d = 0.08, h = 0.085, t = 0.003;
      g.add(glassTankBox(w, d, h, t));
      var level = 0.063;
      g.add(liquidCyl(Math.min(w, d) / 2 - t - 0.001, level - 0.004, 0.004, M.water()));
      // wooden block, partially submerged
      var bh = 0.032;
      var subm = dens * bh;
      var block = mesh(new (P.THREE.BoxGeometry)(0.05, bh, 0.035), M.wood('#b98d4f'), 0, level - subm / 2, 0);
      block.name = 'block';
      g.add(block);
      gradRing(g, w / 2 + 0.0004, 0.03, '#3d4652');
      gradRing(g, w / 2 + 0.0004, 0.055, '#3d4652');
      return g;
    }
  });

  /* ================= 22. PASCAL VANE APPARATUS ================= */

  R.register({
    id: 'pascal-vane-apparatus', name: 'Pascal vane apparatus', category: 'fluids',
    description: 'Hydrostatic-pressure balance: pivoted arm carrying a plane vane that dips into a water vessel, counterweight on the other side, tilts with water depth.',
    tags: ['fluids', 'pressure', 'pascal'],
    connectors: [],
    params: [{ key: 'waterDepth', label: 'Water depth', type: 'number', min: 0.02, max: 0.075, step: 0.005, default: 0.057, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var depth = clamp(o && o.waterDepth != null ? o.waterDepth : 0.057, 0.02, 0.075);
      var yB = 0.014;
      g.add(mesh(PT.roundedBox(0.26, yB, 0.14, 0.008, 0.002), M.wood('#a9825a'), 0, 0, 0));
      footAt(g, -0.115, 0.055, 0.007, 0.008);
      footAt(g, 0.115, 0.055, 0.007, 0.008);
      footAt(g, -0.115, -0.055, 0.007, 0.008);
      footAt(g, 0.115, -0.055, 0.007, 0.008);
      // water vessel under the vane
      g.add(mesh(glassVessel(0.042, 0.0395, 0.09, 0.004, 32), M.glass('#dfeef2'), 0.1, 0, 0));
      var surf = 0.005 + depth;
      g.add(liquidCyl(0.0387, depth - 0.001, 0.005, M.water()));
      // column + pivot
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.009, 0.011, 0.118, 14), M.darkSteel(), -0.09, yB + 0.059, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.014, 0.014, 0.01, 14), M.brass(), -0.09, yB + 0.122, 0));
      // balanced arm with vane and counterweight
      var tilt = depth > 0.047 ? 0.045 : 0.01;
      var arm = G();
      arm.name = 'arm';
      arm.add(mesh(new (P.THREE.BoxGeometry)(0.21, 0.008, 0.012), M.brass(), 0.06, 0, 0));
      var knife = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.014, 4), M.steel(), 0, 0, 0);
      knife.rotation.x = Math.PI / 2;
      knife.rotation.z = Math.PI / 4;
      arm.add(knife);
      // vane hanging at the far end
      arm.add(mesh(new (P.THREE.BoxGeometry)(0.003, 0.024, 0.03), M.brass(), 0.19, -0.016, 0));
      var vane = mesh(new (P.THREE.BoxGeometry)(0.002, 0.042, 0.03), M.brass(), 0.19, -0.049, 0);
      vane.name = 'vane';
      arm.add(vane);
      // counterweight stack on the short side
      arm.add(mesh(new (P.THREE.CylinderGeometry)(0.014, 0.014, 0.008, 16), M.brass(), -0.03, -0.014, 0));
      arm.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.008, 16), M.brass(), -0.03, -0.022, 0));
      arm.add(PT.lead(v3(-0.03, 0.0, 0), v3(-0.03, -0.01, 0), 0.001, M.steel()));
      arm.rotation.z = -tilt;
      arm.position.set(-0.09, yB + 0.127, 0);
      g.add(arm);
      // vane bottom should sit inside the vessel: with tilt the tip reaches ~0.05
      return g;
    }
  });

  P.models = P.models || {};
  P.models._fluidsHelpers = {
    glassVessel: glassVessel, glassTankBox: glassTankBox, liquidCyl: liquidCyl,
    gradRing: gradRing, pipeFlange: pipeFlange, mapMat: mapMat,
    G: G, mesh: mesh, v2: v2, v3: v3, clamp: clamp
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
