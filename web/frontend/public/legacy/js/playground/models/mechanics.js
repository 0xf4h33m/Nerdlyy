/* Nerdlyy Physics Playground — Mechanics model factories (Task 6-a).
   Laboratory mechanics apparatus: length/measuring instruments, forces and
   equilibrium, momentum and collisions, rotation, materials testing and
   oscillations. Every model is a procedural composite resting on the y = 0
   plane at realistic lab scale (0.01–0.6 m). Moving parts (bobs, wheels,
   gears, flywheels, balls, carts) are separately named meshes/groups so the
   editor can animate them. No electrical behaviour: sim is null for every
   def. Terminal markers (PT.mark) are 'mechanical' kind, and each def's
   connectors list exactly mirrors the marked ids. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var R = P.registry;
  var PT = P.part;
  var M = P.materials;
  var TX = P.textures;
  var TAU = Math.PI * 2;

  /* ---------- local helpers ---------- */

  function G() { return new (P.THREE.Group)(); }
  function mesh(geo, mat, x, y, z) {
    var m = new (P.THREE.Mesh)(geo, mat);
    if (x != null) m.position.set(x, y, z);
    return m;
  }
  function v3(x, y, z) { return new (P.THREE.Vector3)(x, y, z); }
  function v2(x, y) { return new (P.THREE.Vector2)(x, y); }

  /* TX.* may return null in Node — every use pairs with a fallback material. */
  function mapMat(tex, fallback, rough) {
    return tex
      ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: rough != null ? rough : 0.55, metalness: 0.05 })
      : fallback;
  }

  /* Screw seated on a horizontal surface (PT.screwHead is origin-centered). */
  function screwOn(g, x, y, z, r, h, slotted) {
    var s = PT.screwHead(r, h || r * 0.55, slotted !== false);
    s.position.set(x, y + (h || r * 0.55) / 2, z);
    g.add(s);
    return s;
  }

  /* Vertical rod from y0 to y0+h. */
  function post(g, x, z, y0, h, r, mat) {
    var m = mesh(new (P.THREE.CylinderGeometry)(r, r * 1.18, h, 14), mat || M.steel(), x, y0 + h / 2, z);
    g.add(m);
    return m;
  }

  /* Cast base: rounded plate on 4 rubber feet + corner screws. */
  function castBase(w, d, h, colorHex) {
    var g = G();
    var fr = 0.008, footH = fr * 0.9;
    var base = mesh(PT.roundedBox(w, h, d, 0.012, 0.002), colorHex ? M.paint(colorHex) : M.darkSteel(), 0, footH, 0);
    g.add(base);
    var fx = w / 2 - 0.022, fz = d / 2 - 0.022;
    var pts = [[-fx, -fz], [fx, -fz], [-fx, fz], [fx, fz]];
    for (var i = 0; i < 4; i++) {
      var f = PT.foot(fr);
      f.position.set(pts[i][0], 0, pts[i][1]);
      g.add(f);
      screwOn(g, pts[i][0] * 0.68, footH + h, pts[i][1] * 0.68, 0.0045, 0.0022, true);
    }
    return { g: g, topY: footH + h };
  }

  /* Shallow dish pan (lathe profile), opens upward, rests at local y=0. */
  function panGeo(r, depth) {
    var pts = [v2(0.0005, 0), v2(r * 0.8, 0.001), v2(r, depth * 0.7), v2(r * 0.985, depth)];
    return new (P.THREE.LatheGeometry)(pts, 28);
  }

  /* Radial tick marks in the XY plane facing +Z. */
  function dialTicks(g, cx, cy, rIn, rOut, n, mat, width) {
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU;
      var t = mesh(new (P.THREE.BoxGeometry)(width || 0.0012, rOut - rIn, 0.0005), mat || M.darkSteel(),
        cx + Math.sin(a) * (rIn + rOut) / 2, cy + Math.cos(a) * (rIn + rOut) / 2, 0);
      t.rotation.z = -a;
      g.add(t);
    }
  }

  /* Eye bolt: stem along +Y then a ring; returns ring mesh. */
  function eyeBoltY(g, x, y, z, r) {
    var stem = mesh(new (P.THREE.CylinderGeometry)(r * 0.22, r * 0.22, r * 1.2, 8), M.steel(), x, y + r * 0.6, z);
    var ring = mesh(new (P.THREE.TorusGeometry)(r, r * 0.24, 8, 18), M.steel(), x, y + r * 1.6, z);
    ring.rotation.y = Math.PI / 2;
    g.add(stem, ring);
    return ring;
  }

  /* Boxwood rule graduation texture. mm = rule length in millimetres. */
  function ruleTex(mm) {
    return TX.build(function (ctx, w, h) {
      ctx.fillStyle = '#efdcae';
      ctx.fillRect(0, 0, w, h);
      var px = w / mm;
      ctx.fillStyle = '#20242c';
      for (var m = 0; m <= mm; m++) {
        var isTen = m % 10 === 0, isFifty = m % 50 === 0;
        ctx.fillStyle = 'rgba(32,36,44,' + (isFifty ? 0.9 : isTen ? 0.7 : 0.35) + ')';
        ctx.fillRect(m * px, 0, Math.max(1, px * 0.14), h * (isFifty ? 0.4 : isTen ? 0.28 : 0.14));
      }
      ctx.font = '700 ' + (h * 0.24) + 'px "Arial",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#20242c';
      for (var c = 0; c * 100 <= mm; c++) ctx.fillText(String(c * 10), c * 100 * px, h * 0.78);
    }, { w: 1024, h: 48, key: 'mrule:' + mm });
  }

  /* Full-circle dial texture (stopwatch / degree rings). */
  function circleDialTex(bg, fg, sub) {
    return TX.build(function (ctx, w, h) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2, r = Math.min(w, h) * 0.46;
      for (var i = 0; i < 60; i++) {
        var a = i / 60 * TAU, maj = i % 5 === 0;
        ctx.strokeStyle = fg;
        ctx.lineWidth = maj ? 3.2 : 1.3;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * (r - (maj ? h * 0.075 : h * 0.04)), cy + Math.sin(a) * (r - (maj ? h * 0.075 : h * 0.04)));
        ctx.stroke();
        if (maj) {
          ctx.fillStyle = fg;
          ctx.font = '700 ' + (h * 0.085) + 'px "Arial",sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          var num = i === 0 ? 60 : i / 5;
          ctx.fillText(String(num), cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72);
        }
      }
      if (sub) {
        ctx.fillStyle = 'rgba(138,47,38,0.9)';
        ctx.font = '700 ' + (h * 0.055) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(sub, cx, cy + h * 0.2);
      }
    }, { w: 512, h: 512, key: 'dial:' + bg + fg + sub });
  }

  /* ================= 1. METRE RULE ================= */

  R.register({
    id: 'metre-rule', name: 'Metre rule', category: 'mechanics',
    description: 'Boxwood straight-edge rule with engraved mm/cm graduations, brass end caps and a hanging hole.',
    tags: ['mechanics', 'measurement', 'length'],
    connectors: [{ id: 'hang', name: 'Hanging hole', kind: 'mechanical' }],
    params: [{ key: 'length', label: 'Rule length', type: 'number', min: 0.3, max: 0.6, step: 0.01, default: 0.58, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var len = (o && o.length) || 0.58;
      var body = mesh(PT.roundedBox(len, 0.012, 0.032, 0.01, 0.0015), M.wood('#b98d4f'), 0, 0, 0);
      g.add(body);
      // brass end caps
      var capG = new (P.THREE.BoxGeometry)(0.012, 0.013, 0.033);
      g.add(mesh(capG, M.brass(), -(len / 2 - 0.004), 0.0005, 0));
      g.add(mesh(capG, M.brass(), len / 2 - 0.004, 0.0005, 0));
      // hanging hole near the left end (dark liner through the thickness)
      var holeX = -(len / 2 - 0.02);
      var hole = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.014, 12), M.plastic('#2a2016', 0.8), holeX, 0.006, 0);
      g.add(hole);
      // graduation scale plate on the top face
      var tex = ruleTex(Math.round(len * 1000));
      var scale = mesh(new (P.THREE.PlaneGeometry)(len - 0.03, 0.024),
        mapMat(tex, M.plastic('#efdcae', 0.7), 0.7), 0.004, 0.0122, 0);
      scale.rotation.x = -Math.PI / 2;
      g.add(scale);
      // maker plate on the face
      var brand = PT.textPlate(0.08, 0.014, [{ t: 'NERDLYY  CALIBRATED', size: 0.42, color: '#4a3b22' }], { bg: '#e4d5a4', w: 256, h: 48 });
      brand.rotation.x = -Math.PI / 2;
      brand.rotation.z = Math.PI / 2;
      brand.position.set(holeX + 0.07, 0.0122, 0);
      g.add(brand);
      PT.mark(g, 'hang', 'mechanical', holeX, 0.006, 0, {});
      return g;
    }
  });

  /* ================= 2. VERNIER CALIPER ================= */

  R.register({
    id: 'vernier-caliper', name: 'Vernier caliper', category: 'mechanics',
    description: 'Caliper with fixed and sliding jaws, vernier scale strip, thumb roller, depth rod and lock screw.',
    tags: ['mechanics', 'measurement', 'length'],
    connectors: [{ id: 'jawFixed', name: 'Fixed jaw face', kind: 'mechanical' },
                 { id: 'jawSlide', name: 'Sliding jaw face', kind: 'mechanical' }],
    params: [{ key: 'jawOpening', label: 'Jaw opening', type: 'number', min: 0, max: 0.08, step: 0.001, default: 0.02, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var open = (o && o.jawOpening) != null ? o.jawOpening : 0.02;
      var len = 0.24;
      // main beam
      var beam = mesh(PT.roundedBox(len, 0.009, 0.028, 0.004, 0.001), M.steel(), 0, 0, 0);
      g.add(beam);
      // main scale strip (engraved texture, plain fallback)
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#b9bec6';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#3a3f46';
        for (var i = 0; i <= 40; i++) {
          var x = i / 40 * w;
          ctx.fillRect(x, 0, w * 0.004, h * (i % 5 === 0 ? 0.55 : 0.3));
          if (i % 5 === 0) {
            ctx.font = '600 ' + (h * 0.2) + 'px "Arial",sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(i), x + 4, h * 0.85);
          }
        }
      }, { w: 512, h: 64, key: 'caliper-main' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(len * 0.86, 0.008), mapMat(scaleTex, M.plastic('#b9bec6', 0.5), 0.5), 0.004, 0.0047, -0.009);
      strip.rotation.x = -Math.PI / 2;
      g.add(strip);
      // fixed jaw: extruded L profile rising at the left end
      var jShape = new (P.THREE.Shape)();
      jShape.moveTo(-0.036, 0);
      jShape.lineTo(-0.036, 0.034);
      jShape.lineTo(-0.024, 0.034);
      jShape.lineTo(-0.024, 0.012);
      jShape.lineTo(0.002, 0.012);
      jShape.lineTo(0.002, 0);
      jShape.closePath();
      var jGeo = new (P.THREE.ExtrudeGeometry)(jShape, { depth: 0.026, bevelEnabled: false });
      var fixedJaw = mesh(jGeo, M.steel(), -(len / 2) + 0.05, 0.004, -0.013);
      g.add(fixedJaw);
      // sliding jaw assembly
      var slide = G();
      slide.name = 'slide';
      var sGeo = new (P.THREE.ExtrudeGeometry)(jShape, { depth: 0.026, bevelEnabled: false });
      var sj = mesh(sGeo, M.steel(), 0, 0.004, -0.013);
      slide.add(sj);
      // vernier strip on the slider
      var vernTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#d8dbdf';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 10; i++) ctx.fillRect(i / 10 * w * 0.9 + w * 0.05, 0, w * 0.006, h * 0.5);
        ctx.font = '600 ' + (h * 0.22) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('VERNIER', w / 2, h * 0.8);
      }, { w: 128, h: 48, key: 'caliper-vernier' });
      var vs = mesh(new (P.THREE.PlaneGeometry)(0.036, 0.01), mapMat(vernTex, M.plastic('#d8dbdf', 0.5), 0.5), -0.012, 0.0142, -0.008);
      vs.rotation.x = -Math.PI / 2;
      slide.add(vs);
      // thumb roller + lock screw on the slider
      var roller = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.006, 14), M.plastic('#2c3038', 0.5), 0.016, 0.013, 0.014);
      roller.rotation.x = Math.PI / 2;
      roller.name = 'thumbRoller';
      slide.add(roller);
      var lock = PT.screwHead(0.004, 0.003, true);
      lock.rotation.x = Math.PI / 2;
      lock.position.set(-0.016, 0.013, 0.014);
      slide.add(lock);
      slide.position.x = -(len / 2) + 0.05 + 0.038 + open;
      g.add(slide);
      // depth rod
      var rod = mesh(new (P.THREE.CylinderGeometry)(0.0018, 0.0018, 0.1, 8), M.steel(), -(len / 2) + 0.05 + 0.038 + open + 0.012, 0.0045, 0);
      rod.rotation.z = Math.PI / 2;
      rod.name = 'depthRod';
      g.add(rod);
      PT.mark(g, 'jawFixed', 'mechanical', -(len / 2) + 0.05 + 0.002, 0.03, 0, {});
      PT.mark(g, 'jawSlide', 'mechanical', slide.position.x - 0.024, 0.03, 0, {});
      return g;
    }
  });

  /* ================= 3. MICROMETER ================= */

  R.register({
    id: 'micrometer', name: 'Micrometer screw gauge', category: 'mechanics',
    description: 'C-frame micrometer with anvil, graduated barrel, rotating thimble, ratchet stop and lock lever.',
    tags: ['mechanics', 'measurement', 'length'],
    connectors: [{ id: 'anvil', name: 'Anvil face', kind: 'mechanical' },
                 { id: 'spindle', name: 'Spindle face', kind: 'mechanical' }],
    params: [{ key: 'reading', label: 'Reading', type: 'number', min: 0, max: 0.025, step: 0.0001, default: 0.005, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var reading = (o && o.reading) != null ? o.reading : 0.005;
      var R0 = 0.028, tube = 0.005, y0 = tube;
      // C-frame: half torus in the XY plane, ends at (+-R, y0)
      var frame = mesh(new (P.THREE.TorusGeometry)(R0, tube, 12, 40, Math.PI), M.paint('#23262c'), 0, y0, 0);
      g.add(frame);
      var grip = mesh(new (P.THREE.CylinderGeometry)(tube * 1.12, tube * 1.12, 0.03, 16), M.plastic('#b8862f', 0.5), 0, y0 + R0 * 0.62, 0);
      grip.rotation.z = Math.PI / 2;
      g.add(grip);
      // anvil (fixed, right side, faces -X)
      var anvil = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.014, 12), M.steel(), R0 + 0.005, y0, 0);
      anvil.rotation.z = Math.PI / 2;
      g.add(anvil);
      // barrel + thimble + spindle (left side, faces +X)
      var barrel = mesh(new (P.THREE.CylinderGeometry)(0.0058, 0.0058, 0.026, 16), M.steel(), -R0 + 0.013, y0, 0);
      barrel.rotation.z = Math.PI / 2;
      g.add(barrel);
      var barrelTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#c8ccd2';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 10; i++) ctx.fillRect(i / 10 * w * 0.92, h * 0.3, 1.5, h * 0.4);
        ctx.font = '600 ' + (h * 0.22) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('0.01 mm', w * 0.5, h * 0.16);
      }, { w: 128, h: 64, key: 'mic-barrel' });
      var bStrip = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.02, 16, 1, true), mapMat(barrelTex, M.steel(), 0.4), -R0 + 0.013, y0, 0);
      bStrip.rotation.z = Math.PI / 2;
      g.add(bStrip);
      var gap = 0.004 + reading;
      var thimble = mesh(new (P.THREE.CylinderGeometry)(0.0072, 0.0072, 0.018, 18), M.paint('#2c3038'), -R0 + 0.026 + gap / 2, y0, 0);
      thimble.rotation.z = Math.PI / 2;
      thimble.name = 'thimble';
      g.add(thimble);
      var thTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#2c3038';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e8e6df';
        ctx.lineWidth = 1.4;
        for (var i = 0; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(i / 8 * w, 0);
          ctx.lineTo(i / 8 * w, h * 0.45);
          ctx.stroke();
        }
      }, { w: 128, h: 64, key: 'mic-thimble' });
      var thStrip = mesh(new (P.THREE.CylinderGeometry)(0.0073, 0.0073, 0.014, 18, 1, true), mapMat(thTex, M.plastic('#2c3038', 0.5), 0.4), -R0 + 0.026 + gap / 2, y0, 0);
      thStrip.rotation.z = Math.PI / 2;
      thimble.add(thStrip);
      thStrip.position.set(0, 0, 0);
      thStrip.rotation.set(0, 0, 0);
      thStrip.scale.set(1, 1, 1);
      thStrip.rotation.y = Math.PI / 2;
      thStrip.rotation.x = Math.PI / 2;
      thStrip.rotation.z = 0;
      var spindle = mesh(new (P.THREE.CylinderGeometry)(0.0026, 0.0026, 0.012, 10), M.steel(), -R0 + 0.036 + gap, y0, 0);
      spindle.rotation.z = Math.PI / 2;
      spindle.name = 'spindle';
      g.add(spindle);
      // ratchet cap
      var ratchet = mesh(new (P.THREE.CylinderGeometry)(0.0058, 0.0068, 0.008, 18), M.plastic('#17181c', 0.5), -R0 + 0.038 + gap, y0, 0);
      ratchet.rotation.z = Math.PI / 2;
      g.add(ratchet);
      // lock lever on frame
      var lever = mesh(new (P.THREE.BoxGeometry)(0.004, 0.014, 0.002), M.steel(), R0 * 0.45, y0 + R0 * 0.92, 0);
      lever.rotation.z = 0.4;
      lever.name = 'lockLever';
      g.add(lever);
      PT.mark(g, 'anvil', 'mechanical', R0, y0, 0, {});
      PT.mark(g, 'spindle', 'mechanical', -R0 + 0.042 + gap, y0, 0, {});
      return g;
    }
  });

  /* ================= 4. STOPWATCH ================= */

  R.register({
    id: 'stopwatch', name: 'Stopwatch', category: 'mechanics',
    description: 'Digital-era mechanical stopwatch: lathe case, mineral glass, graduated dial, sweep hands, crown and two pushers, lanyard ring.',
    tags: ['mechanics', 'measurement', 'time'],
    connectors: [{ id: 'lanyard', name: 'Lanyard ring', kind: 'mechanical' }],
    params: [{ key: 'running', label: 'Running', type: 'toggle', default: false }],
    sim: null,
    create: function () {
      var g = G();
      var caseR = 0.037, caseH = 0.013;
      // lathe case profile
      var pts = [v2(0.006, 0), v2(caseR * 0.86, 0), v2(caseR, 0.004), v2(caseR, caseH - 0.002), v2(caseR * 0.94, caseH), v2(0.006, caseH)];
      g.add(mesh(new (P.THREE.LatheGeometry)(pts, 36), M.paint('#23262c'), 0, 0, 0));
      // back plate
      g.add(mesh(new (P.THREE.CylinderGeometry)(caseR * 0.9, caseR * 0.9, 0.0015, 32), M.steel(), 0, 0.0008, 0));
      // dial group (built facing +Z, laid face-up)
      var dial = G();
      dial.name = 'dial';
      var dialTex = circleDialTex('#f2efe4', '#20242c', 'CHRONOGRAPH');
      var face = mesh(new (P.THREE.CircleGeometry)(caseR * 0.82, 36), mapMat(dialTex, M.plastic('#f2efe4', 0.6), 0.6));
      dial.add(face);
      dialTicks(dial, 0, 0, caseR * 0.6, caseR * 0.7, 4, M.darkSteel(), 0.0016);
      // hands pivot at centre
      var handSec = G();
      handSec.name = 'handSecond';
      var hs = mesh(new (P.THREE.BoxGeometry)(0.0012, caseR * 0.66, 0.0006), M.paint('#c0392b'), 0, caseR * 0.33, 0.0004);
      handSec.add(hs);
      var handMin = G();
      handMin.name = 'handMinute';
      var hm = mesh(new (P.THREE.BoxGeometry)(0.002, caseR * 0.5, 0.0006), M.darkSteel(), 0, caseR * 0.25, 0.0007);
      handMin.add(hm);
      handSec.rotation.z = -1.1;
      handMin.rotation.z = 0.4;
      dial.add(handSec, handMin);
      var cap = mesh(new (P.THREE.CylinderGeometry)(0.0028, 0.0028, 0.0016, 12), M.brass(), 0, 0, 0.0012);
      cap.rotation.x = Math.PI / 2;
      dial.add(cap);
      dial.rotation.x = -Math.PI / 2;
      dial.position.y = caseH + 0.0004;
      g.add(dial);
      // mineral glass dome
      var glass = mesh(new (P.THREE.SphereGeometry)(caseR * 0.84, 24, 10), M.glass(), 0, caseH + 0.0005, 0);
      glass.scale.y = 0.16;
      g.add(glass);
      // crown + pushers on the rim
      var crown = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.0055, 0.007, 14), M.steel(), caseR + 0.003, caseH * 0.55, 0);
      crown.rotation.z = Math.PI / 2;
      crown.name = 'crown';
      g.add(crown);
      var pushG = new (P.THREE.CylinderGeometry)(0.0032, 0.0032, 0.008, 10);
      var p1 = mesh(pushG, M.steel(), caseR * 0.7, caseH * 0.55, caseR * 0.72);
      p1.rotation.x = Math.PI / 2;
      p1.name = 'pusherA';
      var p2 = mesh(pushG, M.steel(), caseR * 0.7, caseH * 0.55, -caseR * 0.72);
      p2.rotation.x = Math.PI / 2;
      p2.name = 'pusherB';
      g.add(p1, p2);
      // lanyard ring
      var ring = mesh(new (P.THREE.TorusGeometry)(0.007, 0.0016, 8, 18), M.steel(), -caseR + 0.004, caseH + 0.006, 0);
      g.add(ring);
      PT.mark(g, 'lanyard', 'mechanical', -caseR + 0.004, caseH + 0.013, 0, {});
      return g;
    }
  });

  /* ================= 5. BALANCE SCALE (double pan) ================= */

  R.register({
    id: 'balance-scale', name: 'Beam balance', category: 'mechanics',
    description: 'Two-pan laboratory balance: cast base with levelling feet, spirit level, column, knife-edge beam with pointer and graduated scale, suspended pans.',
    tags: ['mechanics', 'forces', 'equilibrium'],
    connectors: [{ id: 'panL', name: 'Left pan load point', kind: 'mechanical' },
                 { id: 'panR', name: 'Right pan load point', kind: 'mechanical' }],
    params: [{ key: 'massL', label: 'Left pan mass', type: 'number', min: 0, max: 0.5, step: 0.005, default: 0.05, unit: 'kg' },
             { key: 'massR', label: 'Right pan mass', type: 'number', min: 0, max: 0.5, step: 0.005, default: 0.05, unit: 'kg' }],
    sim: null,
    create: function () {
      var g = G();
      var base = castBase(0.24, 0.15, 0.024, '#27405a');
      g.add(base.g);
      // spirit level inset
      var level = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.003, 16), M.plastic('#10231c', 0.4), 0, base.topY + 0.0015, 0.045);
      g.add(level);
      g.add(mesh(new (P.THREE.SphereGeometry)(0.0028, 10, 8), M.ledLens('#3fd97f'), 0, base.topY + 0.003, 0.045));
      // column + collar + top bracket
      post(g, 0, 0, base.topY, 0.3, 0.011);
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.016, 0.016, 0.008, 16), M.brass(), 0, base.topY + 0.03, 0));
      var bracket = mesh(new (P.THREE.BoxGeometry)(0.03, 0.014, 0.03), M.paint('#27405a'), 0, base.topY + 0.304, 0);
      g.add(bracket);
      // pointer scale plate (dial texture with fallback)
      var dialTex = TX.dialScale({ min: -5, max: 5, majors: 2, title: 'div' });
      var scale = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.026), mapMat(dialTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, base.topY + 0.272, 0.016);
      g.add(scale);
      // beam (moving group)
      var beam = G();
      beam.name = 'beam';
      var bar = mesh(PT.roundedBox(0.46, 0.008, 0.014, 0.004, 0.001), M.brass(), 0, 0, 0);
      beam.add(bar);
      var knife = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.012, 4), M.steel(), 0, 0.004, 0);
      knife.rotation.x = Math.PI / 2;
      knife.rotation.z = Math.PI / 4;
      beam.add(knife);
      var needle = mesh(new (P.THREE.BoxGeometry)(0.0012, 0.05, 0.0012), M.paint('#c0392b'), 0, -0.028, 0.004);
      beam.add(needle);
      for (var s = 0; s < 2; s++) {
        var sx = s === 0 ? -0.21 : 0.21;
        var endBlock = mesh(new (P.THREE.BoxGeometry)(0.014, 0.012, 0.016), M.brass(), sx, 0, 0);
        beam.add(endBlock);
        var hookRing = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0012, 8, 14), M.steel(), sx, -0.008, 0);
        beam.add(hookRing);
      }
      beam.position.set(0, base.topY + 0.312, 0);
      g.add(beam);
      // pans + strings
      for (var p = 0; p < 2; p++) {
        var px = p === 0 ? -0.21 : 0.21;
        var panY = 0.168;
        var dish = mesh(panGeo(0.055, 0.008), M.brass(), px, panY, 0);
        dish.name = p === 0 ? 'panL' : 'panR';
        g.add(dish);
        for (var k = 0; k < 3; k++) {
          var a = k / 3 * TAU + Math.PI / 6;
          g.add(PT.lead(v3(px, beam.position.y - 0.008, 0), v3(px + Math.cos(a) * 0.05, panY + 0.007, Math.sin(a) * 0.05), 0.0005, M.steel()));
        }
        PT.mark(g, p === 0 ? 'panL' : 'panR', 'mechanical', px, panY + 0.002, 0, {});
      }
      return g;
    }
  });

  /* ================= 6. SPRING BALANCE (on stand) ================= */

  R.register({
    id: 'spring-balance', name: 'Spring balance', category: 'mechanics',
    description: 'Newton-meter on a stand: transparent barrel with real helical spring, graduated strip, sliding indicator, swivel top mount and load hook.',
    tags: ['mechanics', 'forces', 'measurement'],
    connectors: [{ id: 'mount', name: 'Suspension eye', kind: 'mechanical' },
                 { id: 'hook', name: 'Load hook', kind: 'mechanical' }],
    params: [{ key: 'maxForce', label: 'Full scale', type: 'select', default: '5', options: [{ value: '2.5', label: '2.5 N' }, { value: '5', label: '5 N' }, { value: '10', label: '10 N' }] }],
    sim: null,
    create: function () {
      var g = G();
      // compact stand
      var base = castBase(0.12, 0.1, 0.014, '#3c3f45');
      g.add(base.g);
      post(g, -0.035, 0, base.topY, 0.3, 0.006);
      // clamp boss holding the balance
      var boss = mesh(new (P.THREE.BoxGeometry)(0.026, 0.02, 0.02), M.paint('#3c3f45'), -0.035, base.topY + 0.27, 0);
      g.add(boss);
      var clampScrew = PT.screwHead(0.004, 0.004, true);
      clampScrew.rotation.z = Math.PI / 2;
      clampScrew.position.set(-0.013, base.topY + 0.27, 0);
      g.add(clampScrew);
      // balance body
      var bx = 0.03;
      var topBlock = mesh(new (P.THREE.BoxGeometry)(0.02, 0.016, 0.012), M.steel(), bx, base.topY + 0.27, 0);
      g.add(topBlock);
      var eye = mesh(new (P.THREE.TorusGeometry)(0.005, 0.0012, 8, 14), M.steel(), bx, base.topY + 0.282, 0);
      g.add(eye);
      PT.mark(g, 'mount', 'mechanical', bx, base.topY + 0.282, 0, {});
      var tubeTop = base.topY + 0.262;
      var tubeH = 0.15;
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.014, 0.014, tubeH, 20, 1, true), M.glass('#e8f2f5'), bx, tubeTop - tubeH / 2, 0);
      g.add(tube);
      // real helical spring inside
      var coil = mesh(PT.spring(0.0105, tubeH * 0.72, 26, 0.0012), M.steel(), bx, tubeTop - tubeH * 0.8, 0);
      coil.name = 'spring';
      g.add(coil);
      // graduated strip behind the spring
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 10; i++) {
          var y = i / 10 * h * 0.9 + h * 0.05;
          ctx.fillRect(0, y, w * (i % 2 === 0 ? 0.4 : 0.22), 2);
          if (i % 2 === 0) {
            ctx.font = '600 ' + (h * 0.1) + 'px "Arial",sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(String(10 - i), w * 0.5, y + h * 0.04);
          }
        }
        ctx.font = '700 ' + (h * 0.12) + 'px "Arial",sans-serif';
        ctx.fillText('N', w * 0.78, h * 0.12);
      }, { w: 128, h: 256, key: 'springbal-scale' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(0.016, tubeH * 0.86), mapMat(scaleTex, M.plastic('#f4f2ea', 0.6), 0.6), bx, tubeTop - tubeH / 2, -0.004);
      g.add(strip);
      // bottom cap + hook
      var capB = mesh(new (P.THREE.CylinderGeometry)(0.015, 0.017, 0.01, 18), M.steel(), bx, tubeTop - tubeH - 0.005, 0);
      g.add(capB);
      var hookStem = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.014, 8), M.steel(), bx, tubeTop - tubeH - 0.017, 0);
      var hookRing = mesh(new (P.THREE.TorusGeometry)(0.0055, 0.0013, 8, 16), M.steel(), bx, tubeTop - tubeH - 0.026, 0);
      hookRing.name = 'hook';
      g.add(hookStem, hookRing);
      PT.mark(g, 'hook', 'mechanical', bx, tubeTop - tubeH - 0.026, 0, {});
      return g;
    }
  });

  /* ================= 7. MASS HOLDER ================= */

  R.register({
    id: 'mass-holder', name: 'Mass holder (hooked)', category: 'mechanics',
    description: 'Brass slotted-mass hanger: turned base with rim, cylindrical body with slot, knurled cap nut and suspension hook.',
    tags: ['mechanics', 'forces', 'mass'],
    connectors: [{ id: 'top', name: 'Suspension hook', kind: 'mechanical' },
                 { id: 'bottom', name: 'Base load point', kind: 'mechanical' }],
    params: [{ key: 'mass', label: 'Holder mass', type: 'number', min: 0.005, max: 0.2, step: 0.005, default: 0.05, unit: 'kg' },
             { key: 'material', label: 'Finish', type: 'select', default: 'brass', options: [{ value: 'brass', label: 'Brass' }, { value: 'steel', label: 'Steel' }, { value: 'iron', label: 'Iron' }] }],
    sim: null,
    create: function (o) {
      var g = G();
      var mat = o && o.material === 'steel' ? M.steel() : (o && o.material === 'iron' ? M.ironCore() : M.brass());
      // turned base with rim
      var basePts = [v2(0.001, 0), v2(0.02, 0), v2(0.022, 0.003), v2(0.022, 0.007), v2(0.02, 0.008)];
      g.add(mesh(new (P.THREE.LatheGeometry)(basePts, 28), mat, 0, 0, 0));
      // body
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.02, 0.02, 0.048, 24), mat, 0, 0.008 + 0.024, 0));
      // slot inset
      g.add(mesh(new (P.THREE.BoxGeometry)(0.005, 0.038, 0.004), M.plastic('#17181c', 0.8), 0, 0.028, 0.019));
      // knurled cap nut
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.012, 0.013, 0.009, 18), M.steel(), 0, 0.056 + 0.0045, 0));
      // hook: stem + ring
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.02, 8), M.steel(), 0, 0.065 + 0.01, 0);
      var ring = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0014, 8, 16), M.steel(), 0, 0.065 + 0.024, 0);
      ring.name = 'hook';
      g.add(stem, ring);
      PT.mark(g, 'top', 'mechanical', 0, 0.089, 0, {});
      PT.mark(g, 'bottom', 'mechanical', 0, 0.001, 0, {});
      return g;
    }
  });

  /* ================= 8. SLOTTED MASS SET ================= */

  R.register({
    id: 'slotted-mass-set', name: 'Slotted mass set', category: 'mechanics',
    description: 'Stack of slotted brass weights on a hanger rod with base disc, cap nut and hook. Each disc is a separately named body.',
    tags: ['mechanics', 'forces', 'mass'],
    connectors: [{ id: 'top', name: 'Suspension hook', kind: 'mechanical' },
                 { id: 'bottom', name: 'Base load point', kind: 'mechanical' }],
    params: [{ key: 'count', label: 'Weights stacked', type: 'number', min: 3, max: 8, step: 1, default: 6, unit: '' },
             { key: 'eachMass', label: 'Mass per weight', type: 'number', min: 0.005, max: 0.05, step: 0.005, default: 0.01, unit: 'kg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var n = Math.min(8, Math.max(3, Math.round((o && o.count) || 6)));
      // hanger base (turned dish)
      var basePts = [v2(0.001, 0), v2(0.021, 0), v2(0.024, 0.004), v2(0.024, 0.009), v2(0.008, 0.011)];
      g.add(mesh(new (P.THREE.LatheGeometry)(basePts, 28), M.brass(), 0, 0, 0));
      // rod
      var stackH = n * 0.0105;
      var rodH = stackH + 0.03;
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, rodH, 10), M.steel(), 0, 0.011 + rodH / 2, 0));
      // slotted discs
      for (var i = 0; i < n; i++) {
        var discPts = [v2(0.006, 0), v2(0.023, 0), v2(0.025, 0.004), v2(0.025, 0.008), v2(0.006, 0.0095)];
        var disc = mesh(new (P.THREE.LatheGeometry)(discPts, 26), M.brass(), 0, 0.012 + i * 0.0105, 0);
        disc.name = 'mass' + i;
        g.add(disc);
        // slot inset (dark wedge through the rim)
        g.add(mesh(new (P.THREE.BoxGeometry)(0.006, 0.006, 0.005), M.plastic('#17181c', 0.85), 0.023, 0.012 + i * 0.0105 + 0.004, 0));
      }
      // cap nut + hook
      var capY = 0.012 + stackH + 0.004;
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.012, 0.008, 16), M.steel(), 0, capY, 0));
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.018, 8), M.steel(), 0, capY + 0.013, 0);
      var ring = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0014, 8, 16), M.steel(), 0, capY + 0.026, 0);
      ring.name = 'hook';
      g.add(stem, ring);
      PT.mark(g, 'top', 'mechanical', 0, capY + 0.026, 0, {});
      PT.mark(g, 'bottom', 'mechanical', 0, 0.001, 0, {});
      return g;
    }
  });

  /* ================= 9. HELICAL SPRING ================= */

  R.register({
    id: 'spring-helical', name: 'Helical extension spring', category: 'mechanics',
    description: 'Real helical coil spring with closed-loop end hooks, displayed on a mounting plate. Coil is a separately named body.',
    tags: ['mechanics', 'oscillations', 'forces'],
    connectors: [{ id: 'topHook', name: 'Upper hook', kind: 'mechanical' },
                 { id: 'baseMount', name: 'Base mount', kind: 'mechanical' }],
    params: [{ key: 'coils', label: 'Active coils', type: 'number', min: 6, max: 24, step: 1, default: 14, unit: '' },
             { key: 'stiffness', label: 'Stiffness', type: 'number', min: 1, max: 200, step: 1, default: 25, unit: 'N/m' }],
    sim: null,
    create: function (o) {
      var g = G();
      var coils = Math.min(24, Math.max(6, Math.round((o && o.coils) || 14)));
      var plate = mesh(PT.roundedBox(0.075, 0.01, 0.075, 0.01, 0.0015), M.paint('#27405a'), 0, 0, 0);
      g.add(plate);
      screwOn(g, -0.024, 0.01, -0.024, 0.004, 0.002, true);
      screwOn(g, 0.024, 0.01, 0.024, 0.004, 0.002, true);
      var coilH = 0.13;
      var coil = mesh(PT.spring(0.017, coilH, coils, 0.002), M.steel(), 0, 0.01, 0);
      coil.name = 'coil';
      g.add(coil);
      // top closed hook: half torus + stem
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.012, 8), M.steel(), 0, 0.01 + coilH + 0.005, 0);
      var hook = mesh(new (P.THREE.TorusGeometry)(0.007, 0.002, 8, 16, Math.PI), M.steel(), 0, 0.01 + coilH + 0.012, 0);
      hook.rotation.z = Math.PI;
      hook.name = 'topHook';
      g.add(stem, hook);
      PT.mark(g, 'topHook', 'mechanical', 0, 0.01 + coilH + 0.019, 0, {});
      PT.mark(g, 'baseMount', 'mechanical', 0, 0.005, 0, {});
      return g;
    }
  });

  /* ================= 10. PENDULUM STAND ================= */

  R.register({
    id: 'pendulum-stand', name: 'Pendulum stand', category: 'mechanics',
    description: 'Simple pendulum apparatus: cast base, vertical rod, boss-head clamp with screw, protractor card and swinging bob on a string.',
    tags: ['mechanics', 'oscillations', 'gravity'],
    connectors: [],
    params: [{ key: 'stringLength', label: 'String length', type: 'number', min: 0.1, max: 0.4, step: 0.01, default: 0.3, unit: 'm' },
             { key: 'amplitude', label: 'Release angle', type: 'number', min: 0, max: 30, step: 1, default: 12, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var strLen = (o && o.stringLength) || 0.3;
      var amp = ((o && o.amplitude) || 12) * Math.PI / 180;
      var base = castBase(0.26, 0.16, 0.018, '#27405a');
      g.add(base.g);
      post(g, 0, 0, base.topY, 0.52, 0.008);
      // boss clamp
      var boss = mesh(new (P.THREE.BoxGeometry)(0.024, 0.03, 0.03), M.paint('#3c3f45'), 0, base.topY + 0.5, 0.012);
      g.add(boss);
      var bScrew = PT.screwHead(0.005, 0.005, true);
      bScrew.rotation.z = Math.PI / 2;
      bScrew.position.set(0.016, base.topY + 0.5, 0.012);
      g.add(bScrew);
      // protractor card hanging from the clamp
      var cardTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#20242c';
        var cx = w / 2, cy = 6, r = h * 0.86;
        for (var i = -90; i <= 90; i += 10) {
          var a = (i - 90) * Math.PI / 180;
          ctx.lineWidth = i % 30 === 0 ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.sin(a) * r, cy + Math.cos(a) * r);
          ctx.lineTo(cx + Math.sin(a) * (r - (i % 30 === 0 ? h * 0.12 : h * 0.06)), cy + Math.cos(a) * (r - (i % 30 === 0 ? h * 0.12 : h * 0.06)));
          ctx.stroke();
        }
        ctx.fillStyle = '#20242c';
        ctx.font = '600 ' + (h * 0.07) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('-90        0        +90', cx, h * 0.97);
      }, { w: 256, h: 256, key: 'pend-card' });
      var card = mesh(new (P.THREE.PlaneGeometry)(0.07, 0.07), mapMat(cardTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, base.topY + 0.455, 0.014);
      g.add(card);
      // pendulum: pivot group + string + bob (both named for the editor)
      var pend = G();
      pend.name = 'pendulum';
      var string = mesh(new (P.THREE.CylinderGeometry)(0.0007, 0.0007, strLen, 6), M.plastic('#d8d2c0', 0.7), 0, -strLen / 2, 0);
      string.name = 'string';
      var bob = mesh(new (P.THREE.SphereGeometry)(0.022, 22, 16), M.brass(), 0, -strLen - 0.022, 0);
      bob.name = 'bob';
      pend.add(string, bob);
      pend.position.set(0.012, base.topY + 0.505, 0.012);
      pend.rotation.z = -amp;
      g.add(pend);
      return g;
    }
  });

  /* ================= 11. COMPOUND PENDULUM ================= */

  R.register({
    id: 'compound-pendulum', name: 'Compound pendulum', category: 'mechanics',
    description: 'Bar pendulum: slotted steel bar with a row of pivot holes on a knife-edge bracket, sliding bob weight and stand.',
    tags: ['mechanics', 'oscillations', 'gravity'],
    connectors: [{ id: 'pivot', name: 'Knife-edge pivot', kind: 'mechanical' }],
    params: [{ key: 'hole', label: 'Pivot hole', type: 'number', min: 1, max: 8, step: 1, default: 2, unit: '' },
             { key: 'bobMass', label: 'Slider mass', type: 'number', min: 0, max: 0.1, step: 0.005, default: 0.02, unit: 'kg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var base = castBase(0.2, 0.14, 0.016, '#27405a');
      g.add(base.g);
      post(g, 0, -0.03, base.topY, 0.4, 0.007);
      // top bracket with knife edge
      var bracket = mesh(new (P.THREE.BoxGeometry)(0.05, 0.012, 0.024), M.paint('#3c3f45'), 0, base.topY + 0.4, -0.03);
      g.add(bracket);
      var edge = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.02, 4), M.steel(), 0, base.topY + 0.392, -0.006);
      edge.rotation.x = Math.PI / 2;
      edge.rotation.y = Math.PI / 4;
      g.add(edge);
      // hanging bar (moving group)
      var barLen = 0.34;
      var bar = G();
      bar.name = 'pendBar';
      var body = mesh(PT.roundedBox(0.03, barLen, 0.006, 0.004, 0.001), M.steel(), 0, -barLen / 2, 0);
      bar.add(body);
      for (var hI = 0; hI < 8; hI++) {
        var hole = mesh(new (P.THREE.CylinderGeometry)(0.0032, 0.0032, 0.008, 10), M.plastic('#17181c', 0.8), 0, -0.035 - hI * 0.038, 0);
        hole.rotation.x = Math.PI / 2;
        bar.add(hole);
      }
      // sliding bob weight
      var slider = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.014, 18), M.brass(), 0, -barLen * 0.72, 0);
      slider.rotation.x = Math.PI / 2;
      slider.name = 'sliderWeight';
      bar.add(slider);
      // scale ticks along the bar
      for (var tI = 0; tI < 8; tI++) {
        bar.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.0012, 0.0008), M.darkSteel(), 0.006, -0.03 - tI * 0.04, 0.0031));
      }
      bar.position.set(0, base.topY + 0.392, -0.006);
      g.add(bar);
      PT.mark(g, 'pivot', 'mechanical', 0, base.topY + 0.392, -0.006, {});
      return g;
    }
  });

  /* ================= 12. PULLEY (single) ================= */

  R.register({
    id: 'pulley-single', name: 'Single pulley', category: 'mechanics',
    description: 'Pulley block on a display stand: grooved wheel in a fork bracket, swivel top hook, axle hook, hub and axle pin.',
    tags: ['mechanics', 'forces', 'machine'],
    connectors: [{ id: 'topHook', name: 'Top swivel hook', kind: 'mechanical' },
                 { id: 'axleHook', name: 'Bottom axle hook', kind: 'mechanical' }],
    params: [{ key: 'radius', label: 'Wheel radius', type: 'number', min: 0.02, max: 0.045, step: 0.002, default: 0.032, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var wr = (o && o.radius) || 0.032;
      // display stand
      var base = castBase(0.09, 0.09, 0.012, '#3c3f45');
      g.add(base.g);
      post(g, 0, 0, base.topY, 0.3, 0.006);
      var arm = mesh(new (P.THREE.BoxGeometry)(0.07, 0.008, 0.012), M.paint('#3c3f45'), 0.02, base.topY + 0.3, 0);
      g.add(arm);
      // pulley block hangs from the arm
      var topY = base.topY + 0.296;
      var block = G();
      block.name = 'block';
      var swivel = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0013, 8, 16), M.steel(), 0, 0, 0);
      swivel.name = 'topHook';
      block.add(swivel);
      var forkShape = new (P.THREE.Shape)();
      var fy = -0.075;
      forkShape.moveTo(-0.004, 0);
      forkShape.lineTo(0.004, 0);
      forkShape.lineTo(0.004, fy + 0.012);
      forkShape.lineTo(0.014, fy + 0.006);
      forkShape.lineTo(0.014, fy - 0.014);
      forkShape.lineTo(0.006, fy - 0.014);
      forkShape.lineTo(0.006, fy + 0.002);
      forkShape.lineTo(-0.004, fy + 0.002);
      forkShape.closePath();
      var forkGeo = new (P.THREE.ExtrudeGeometry)(forkShape, { depth: 0.012, bevelEnabled: false });
      for (var f = 0; f < 2; f++) {
        var fk = mesh(forkGeo, M.paint('#3c3f45'), -0.006, 0, f === 0 ? -0.014 : 0.002);
        block.add(fk);
      }
      // grooved wheel (lathe profile with V-groove rim)
      var rimPts = [v2(wr * 0.32, 0), v2(wr * 0.82, 0.001), v2(wr, 0.006), v2(wr, 0.01), v2(wr * 0.88, 0.0125), v2(wr * 0.82, 0.015), v2(wr, 0.0175), v2(wr, 0.0215), v2(wr * 0.82, 0.0275), v2(wr * 0.32, 0.0285)];
      var wheel = mesh(new (P.THREE.LatheGeometry)(rimPts, 30), M.plastic('#8a2f26', 0.5), 0, fy + 0.007, 0);
      wheel.rotation.z = Math.PI / 2;
      wheel.name = 'wheel';
      block.add(wheel);
      // axle pin + hub caps + bottom hook
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.03, 10), M.steel(), 0, fy + 0.007, 0);
      axle.rotation.x = Math.PI / 2;
      block.add(axle);
      var bHook = mesh(new (P.THREE.TorusGeometry)(0.007, 0.0014, 8, 16), M.steel(), 0, fy - 0.022, 0);
      bHook.name = 'axleHook';
      block.add(bHook);
      block.add(mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.01, 8), M.steel(), 0, fy - 0.017, 0));
      block.position.set(0.02, topY, 0);
      g.add(block);
      PT.mark(g, 'topHook', 'mechanical', 0.02, topY, 0, {});
      PT.mark(g, 'axleHook', 'mechanical', 0.02, topY + fy - 0.022, 0, {});
      return g;
    }
  });

  /* ================= 13. PULLEY (double tandem) ================= */

  R.register({
    id: 'pulley-double', name: 'Double pulley (tandem)', category: 'mechanics',
    description: 'Tandem double-sheave pulley block: two grooved wheels of different diameters on a common fork, swivel eye and twin bottom hooks.',
    tags: ['mechanics', 'forces', 'machine'],
    connectors: [{ id: 'swivel', name: 'Swivel eye', kind: 'mechanical' },
                 { id: 'hookA', name: 'Large-wheel hook', kind: 'mechanical' },
                 { id: 'hookB', name: 'Small-wheel hook', kind: 'mechanical' }],
    params: [{ key: 'ratio', label: 'Wheel ratio', type: 'number', min: 1.2, max: 2.5, step: 0.1, default: 1.8, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ratio = (o && o.ratio) || 1.8;
      var base = castBase(0.1, 0.09, 0.012, '#3c3f45');
      g.add(base.g);
      post(g, 0, 0, base.topY, 0.31, 0.006);
      var arm = mesh(new (P.THREE.BoxGeometry)(0.08, 0.008, 0.012), M.paint('#3c3f45'), 0.025, base.topY + 0.31, 0);
      g.add(arm);
      var topY = base.topY + 0.306;
      var block = G();
      block.name = 'block';
      var swivel = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0013, 8, 16), M.steel(), 0, 0, 0);
      swivel.name = 'swivel';
      block.add(swivel);
      var yC = -0.085;
      // fork: long plate pair spanning both wheels
      var plate = mesh(new (P.THREE.BoxGeometry)(0.128, 0.01, 0.012), M.paint('#3c3f45'), 0, yC + 0.028, 0);
      block.add(plate);
      var plate2 = mesh(new (P.THREE.BoxGeometry)(0.128, 0.008, 0.012), M.paint('#3c3f45'), 0, yC - 0.028, 0);
      block.add(plate2);
      var sideG = new (P.THREE.BoxGeometry)(0.128, 0.066, 0.004);
      block.add(mesh(sideG, M.paint('#3c3f45'), 0, yC, -0.008));
      block.add(mesh(sideG, M.paint('#3c3f45'), 0, yC, 0.008));
      // two wheels of different radii on one axle
      var rA = 0.028, rB = rA / ratio;
      var rims = [v2(0.004, 0), v2(rA * 0.85, 0.001), v2(rA, 0.005), v2(rA, 0.009), v2(rA * 0.86, 0.011), v2(rA * 0.8, 0.013), v2(rA, 0.015), v2(rA, 0.019), v2(rA * 0.85, 0.021), v2(0.004, 0.022)];
      var wheelA = mesh(new (P.THREE.LatheGeometry)(rims, 28), M.plastic('#8a2f26', 0.5), -0.04, yC + 0.011, 0);
      wheelA.rotation.z = Math.PI / 2;
      wheelA.name = 'wheelA';
      var rimsB = [];
      for (var i = 0; i < rims.length; i++) rimsB.push(v2(rims[i].x * (rB / rA), rims[i].y));
      var wheelB = mesh(new (P.THREE.LatheGeometry)(rimsB, 22), M.plastic('#27405a', 0.5), 0.038, yC + 0.011, 0);
      wheelB.rotation.z = Math.PI / 2;
      wheelB.name = 'wheelB';
      block.add(wheelA, wheelB);
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.02, 10), M.steel(), 0, yC + 0.011, 0);
      axle.rotation.z = Math.PI / 2;
      block.add(axle);
      // twin bottom hooks under each wheel
      var hA = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0013, 8, 16), M.steel(), -0.04, yC - 0.036, 0);
      hA.name = 'hookA';
      var hB = mesh(new (P.THREE.TorusGeometry)(0.006, 0.0013, 8, 16), M.steel(), 0.038, yC - 0.036, 0);
      hB.name = 'hookB';
      block.add(hA, hB);
      block.position.set(0.025, topY, 0);
      g.add(block);
      PT.mark(g, 'swivel', 'mechanical', 0.025, topY, 0, {});
      PT.mark(g, 'hookA', 'mechanical', -0.015, topY + yC - 0.036, 0, {});
      PT.mark(g, 'hookB', 'mechanical', 0.063, topY + yC - 0.036, 0, {});
      return g;
    }
  });

  /* ================= 14. GEAR (plain spur) ================= */

  R.register({
    id: 'gear-plain', name: 'Spur gear on stand', category: 'mechanics',
    description: 'Spur gear with real generated teeth on a bearing stand: base plate, pillar bearings, axle with flats, hub set screw and crank handle.',
    tags: ['mechanics', 'rotation', 'machine'],
    connectors: [{ id: 'axle', name: 'Axle end', kind: 'mechanical' }],
    params: [{ key: 'teeth', label: 'Teeth', type: 'number', min: 12, max: 36, step: 1, default: 24, unit: '' },
             { key: 'radius', label: 'Pitch radius', type: 'number', min: 0.025, max: 0.05, step: 0.002, default: 0.042, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var teeth = Math.round((o && o.teeth) || 24);
      var r = (o && o.radius) || 0.042;
      var base = castBase(0.13, 0.09, 0.016, '#27405a');
      g.add(base.g);
      // bearing pillars (axis along X)
      var yAx = base.topY + 0.062;
      var pilG = new (P.THREE.BoxGeometry)(0.014, 0.062, 0.03);
      g.add(mesh(pilG, M.paint('#27405a'), 0, base.topY + 0.031, -0.026));
      g.add(mesh(pilG, M.paint('#27405a'), 0, base.topY + 0.031, 0.026));
      // axle
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.085, 12), M.steel(), 0, yAx, 0);
      axle.rotation.x = Math.PI / 2;
      axle.name = 'axle';
      g.add(axle);
      // gear with real teeth (extruded profile, plane YZ)
      var gearGeo = PT.gear(r, teeth, 0.009, 0.0042);
      var gear = mesh(gearGeo, M.paint('#8a2f26'), 0, yAx, 0);
      gear.rotation.y = Math.PI / 2;
      gear.name = 'gear';
      g.add(gear);
      // hub + set screw
      var hub = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.014, 16), M.brass(), 0, yAx, 0);
      hub.rotation.x = Math.PI / 2;
      g.add(hub);
      screwOn(g, 0, yAx, 0.008, 0.003, 0.004, false);
      // crank handle on the +X axle end
      var crank = G();
      crank.name = 'crank';
      var cArm = mesh(new (P.THREE.BoxGeometry)(0.024, 0.006, 0.004), M.steel(), 0.012, 0, 0.028);
      var cKnob = mesh(new (P.THREE.CylinderGeometry)(0.007, 0.007, 0.018, 14), M.plastic('#17181c', 0.55), 0.024, 0, 0.04);
      cKnob.rotation.x = Math.PI / 2;
      crank.add(cArm, cKnob);
      crank.rotation.x = Math.PI / 2;
      g.add(crank);
      PT.mark(g, 'axle', 'mechanical', 0, yAx, 0.045, {});
      return g;
    }
  });

  /* ================= 15. GEAR TRAIN ================= */

  R.register({
    id: 'gear-train', name: 'Gear train', category: 'mechanics',
    description: 'Two meshed spur gears (driver + driven) on a common base plate with pillar bearings and a crank on the input axle.',
    tags: ['mechanics', 'rotation', 'machine'],
    connectors: [{ id: 'crank', name: 'Crank handle', kind: 'mechanical' }],
    params: [{ key: 'teethA', label: 'Driver teeth', type: 'number', min: 16, max: 32, step: 2, default: 24, unit: '' },
             { key: 'teethB', label: 'Driven teeth', type: 'number', min: 10, max: 24, step: 2, default: 14, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var tA = Math.round((o && o.teethA) || 24);
      var tB = Math.round((o && o.teethB) || 14);
      var rA = 0.048, rB = 0.03;
      var base = castBase(0.22, 0.1, 0.016, '#27405a');
      g.add(base.g);
      var yAx = base.topY + 0.07;
      // pillars + axles (axes along Z, gears face front)
      var pilG = new (P.THREE.BoxGeometry)(0.014, 0.07, 0.016);
      var xA = -0.055, xB = xA + (rA + rB) * 1.07;
      g.add(mesh(pilG, M.paint('#27405a'), xA, base.topY + 0.035, -0.012));
      g.add(mesh(pilG, M.paint('#27405a'), xB, base.topY + 0.035, -0.012));
      var axG = new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.036, 10);
      var axA = mesh(axG, M.steel(), xA, yAx, 0);
      g.add(axA);
      var axB = mesh(axG, M.steel(), xB, yAx, 0);
      g.add(axB);
      // meshed gears with real teeth
      var gearA = mesh(PT.gear(rA, tA, 0.008, 0.0032), M.paint('#8a2f26'), xA, yAx, 0);
      gearA.name = 'gearA';
      var gearB = mesh(PT.gear(rB, tB, 0.008, 0.0032), M.paint('#b5985a'), xB, yAx, 0);
      gearB.name = 'gearB';
      gearB.rotation.z = Math.PI - Math.PI / tB;   // phase so teeth fall in gaps
      g.add(gearA, gearB);
      // crank on the driver axle
      var crank = G();
      crank.name = 'crank';
      var cArm = mesh(new (P.THREE.BoxGeometry)(0.004, 0.022, 0.005), M.steel(), 0, -0.011, 0.024);
      var cKnob = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.016, 12), M.plastic('#17181c', 0.55), 0, -0.022, 0.03);
      cKnob.rotation.x = Math.PI / 2;
      crank.add(cArm, cKnob);
      crank.position.set(xA, yAx, 0);
      g.add(crank);
      // ratio plate
      var plate = PT.textPlate(0.05, 0.016, [{ t: 'RATIO ' + tA + ':' + tB, size: 0.4 }], { bg: '#d9d4c8', w: 256, h: 80 });
      plate.position.set(xB + 0.01, base.topY + 0.004, 0.043);
      plate.rotation.x = -Math.PI / 2;
      g.add(plate);
      PT.mark(g, 'crank', 'mechanical', xA, yAx - 0.022, 0.038, {});
      return g;
    }
  });

  /* ================= 16. FLYWHEEL ================= */

  R.register({
    id: 'flywheel', name: 'Flywheel apparatus', category: 'mechanics',
    description: 'Heavy rim flywheel with web and spokes turning in pillow-block bearings on a cast base; string anchor peg and axle ends marked.',
    tags: ['mechanics', 'rotation', 'moment of inertia'],
    connectors: [{ id: 'axleL', name: 'Left axle end', kind: 'mechanical' },
                 { id: 'axleR', name: 'Right axle end', kind: 'mechanical' }],
    params: [{ key: 'radius', label: 'Rim radius', type: 'number', min: 0.05, max: 0.085, step: 0.005, default: 0.07, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var rRim = (o && o.radius) || 0.07;
      var base = castBase(0.24, 0.1, 0.016, '#27405a');
      g.add(base.g);
      var yAx = 0.135;
      // pillow blocks
      for (var b = 0; b < 2; b++) {
        var bx = b === 0 ? -0.075 : 0.075;
        g.add(mesh(new (P.THREE.BoxGeometry)(0.034, yAx - base.topY, 0.05), M.paint('#27405a'), bx, base.topY + (yAx - base.topY) / 2, 0));
        var cap = mesh(new (P.THREE.CylinderGeometry)(0.014, 0.014, 0.036, 16), M.darkSteel(), bx, yAx, 0);
        cap.rotation.z = Math.PI / 2;
        g.add(cap);
        screwOn(g, bx, base.topY + (yAx - base.topY), -0.016, 0.004, 0.003, true);
        screwOn(g, bx, base.topY + (yAx - base.topY), 0.016, 0.004, 0.003, true);
      }
      // axle
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.19, 12), M.steel(), 0, yAx, 0);
      axle.rotation.z = Math.PI / 2;
      axle.name = 'axle';
      g.add(axle);
      // flywheel: rim (torus) + web + hub + spokes, axis along X
      var wheel = G();
      wheel.name = 'flywheel';
      var rim = mesh(new (P.THREE.TorusGeometry)(rRim, 0.015, 14, 44), M.paint('#31415a'), 0, 0, 0);
      rim.rotation.y = Math.PI / 2;
      wheel.add(rim);
      var web = mesh(new (P.THREE.CylinderGeometry)(rRim - 0.012, rRim - 0.012, 0.008, 32), M.darkSteel(), 0, 0, 0);
      web.rotation.z = Math.PI / 2;
      wheel.add(web);
      var hub = mesh(new (P.THREE.CylinderGeometry)(0.017, 0.017, 0.032, 16), M.brass(), 0, 0, 0);
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);
      for (var s = 0; s < 6; s++) {
        var a = s / 6 * TAU;
        var spoke = mesh(new (P.THREE.BoxGeometry)(0.008, rRim - 0.02, 0.006), M.darkSteel(),
          0, Math.cos(a) * (rRim * 0.55), Math.sin(a) * (rRim * 0.55));
        spoke.rotation.x = -a;
        wheel.add(spoke);
      }
      // string anchor peg on the rim web
      var peg = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.014, 8), M.brass(), 0.008, 0, rRim * 0.45);
      peg.rotation.z = Math.PI / 2;
      wheel.add(peg);
      wheel.position.set(0, yAx, 0);
      g.add(wheel);
      PT.mark(g, 'axleL', 'mechanical', -0.095, yAx, 0, {});
      PT.mark(g, 'axleR', 'mechanical', 0.095, yAx, 0, {});
      return g;
    }
  });

  /* ================= 17. LEVER APPARATUS ================= */

  R.register({
    id: 'lever-apparatus', name: 'Lever apparatus', category: 'mechanics',
    description: 'Balanced-lever kit: knife-edge fulcrum on a stand, graduated beam with hole row, pointer over scale and two weight hangers.',
    tags: ['mechanics', 'forces', 'equilibrium'],
    connectors: [{ id: 'hookL', name: 'Left hanger point', kind: 'mechanical' },
                 { id: 'hookR', name: 'Right hanger point', kind: 'mechanical' }],
    params: [{ key: 'loadL', label: 'Left load', type: 'number', min: 0, max: 0.3, step: 0.01, default: 0.1, unit: 'kg' },
             { key: 'loadR', label: 'Right load', type: 'number', min: 0, max: 0.3, step: 0.01, default: 0.1, unit: 'kg' },
             { key: 'distR', label: 'Right arm', type: 'number', min: 0.05, max: 0.22, step: 0.01, default: 0.15, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var distR = (o && o.distR) || 0.15;
      var base = castBase(0.3, 0.12, 0.016, '#27405a');
      g.add(base.g);
      // fulcrum post + knife wedge
      post(g, 0, 0, base.topY, 0.115, 0.009);
      var wedge = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.014, 4), M.steel(), 0, base.topY + 0.122, 0);
      wedge.rotation.z = Math.PI / 4;
      wedge.rotation.x = Math.PI / 2;
      g.add(wedge);
      // scale plate on the post front
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 10; i++) ctx.fillRect(i / 10 * w, h * 0.2, 1.6, h * (i % 5 === 0 ? 0.5 : 0.28));
      }, { w: 128, h: 48, key: 'lever-scale' });
      var plate = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.02), mapMat(scaleTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, base.topY + 0.075, 0.0125);
      g.add(plate);
      // beam (moving group) with hole row and pointer
      var beam = G();
      beam.name = 'beam';
      var bar = mesh(PT.roundedBox(0.5, 0.01, 0.018, 0.004, 0.001), M.aluminium(), 0, 0, 0);
      beam.add(bar);
      for (var hI = 0; hI < 9; hI++) {
        var hx = -0.2 + hI * 0.05;
        var hole = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.02, 10), M.plastic('#17181c', 0.8), hx, 0, 0);
        hole.rotation.x = Math.PI / 2;
        beam.add(hole);
      }
      var needle = mesh(new (P.THREE.BoxGeometry)(0.0014, 0.05, 0.0014), M.paint('#c0392b'), 0, -0.028, 0.008);
      beam.add(needle);
      beam.position.set(0, base.topY + 0.126, 0);
      g.add(beam);
      // two hangers hooked through the holes
      for (var s = 0; s < 2; s++) {
        var hx2 = s === 0 ? -0.15 : distR;
        var hang = G();
        hang.name = s === 0 ? 'hangerL' : 'hangerR';
        var hook = mesh(new (P.THREE.TorusGeometry)(0.005, 0.0011, 8, 14), M.steel(), hx2, -0.012, 0);
        hook.name = s === 0 ? 'hookL' : 'hookR';
        var stem = mesh(new (P.THREE.CylinderGeometry)(0.0013, 0.0013, 0.03, 8), M.steel(), hx2, -0.028, 0);
        var disc = mesh(new (P.THREE.CylinderGeometry)(0.016, 0.016, 0.008, 20), M.brass(), hx2, -0.046, 0);
        hang.add(hook, stem, disc);
        g.add(hang);
        PT.mark(g, s === 0 ? 'hookL' : 'hookR', 'mechanical', hx2, beam.position.y - 0.012, 0, {});
      }
      return g;
    }
  });

  /* ================= 18. ROTATING DISC ================= */

  R.register({
    id: 'rotating-disc', name: 'Rotating disc', category: 'mechanics',
    description: 'Motor-driven horizontal disc with radial marker, concentric reference rings, hub nut, edge pointer and finned motor can.',
    tags: ['mechanics', 'rotation', 'circular motion'],
    connectors: [{ id: 'axle', name: 'Spindle top', kind: 'mechanical' }],
    params: [{ key: 'radius', label: 'Disc radius', type: 'number', min: 0.06, max: 0.13, step: 0.005, default: 0.1, unit: 'm' },
             { key: 'spinRate', label: 'Spin rate', type: 'number', min: 0, max: 20, step: 0.5, default: 4, unit: 'rad/s' }],
    sim: null,
    create: function (o) {
      var g = G();
      var r = (o && o.radius) || 0.1;
      var base = castBase(0.18, 0.16, 0.024, '#27405a');
      g.add(base.g);
      // finned motor can
      var motor = mesh(new (P.THREE.CylinderGeometry)(0.032, 0.032, 0.062, 24), M.paint('#31415a'), 0, base.topY + 0.031, 0);
      motor.name = 'motor';
      g.add(motor);
      for (var f = 0; f < 8; f++) {
        var fa = f / 8 * TAU;
        g.add(mesh(new (P.THREE.BoxGeometry)(0.004, 0.05, 0.026), M.darkSteel(), Math.cos(fa) * 0.034, base.topY + 0.031, Math.sin(fa) * 0.034));
      }
      // spindle + disc
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.026, 10), M.steel(), 0, base.topY + 0.074, 0));
      var disc = mesh(new (P.THREE.CylinderGeometry)(r, r, 0.007, 48), M.plastic('#d8d4c8', 0.45), 0, base.topY + 0.09, 0);
      disc.name = 'disc';
      g.add(disc);
      // radial marker + reference rings + hub nut
      disc.add(mesh(new (P.THREE.BoxGeometry)(r * 1.7, 0.0012, 0.006), M.paint('#c0392b'), 0, 0.0038, 0));
      disc.add(mesh(new (P.THREE.TorusGeometry)(r * 0.62, 0.0008, 6, 40), M.darkSteel(), 0, 0.0038, 0));
      disc.add(mesh(new (P.THREE.TorusGeometry)(r * 0.34, 0.0008, 6, 32), M.darkSteel(), 0, 0.0038, 0));
      var nut = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.006, 6), M.steel(), 0, 0.006, 0);
      disc.add(nut);
      // pointer bracket over the rim
      g.add(mesh(new (P.THREE.BoxGeometry)(0.02, 0.005, 0.02), M.paint('#27405a'), r + 0.024, base.topY + 0.108, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.045, 0.004, 0.008), M.paint('#27405a'), r + 0.012, base.topY + 0.118, 0));
      g.add(mesh(new (P.THREE.ConeGeometry)(0.003, 0.012, 8), M.paint('#c0392b'), r + 0.002, base.topY + 0.107, 0));
      PT.mark(g, 'axle', 'mechanical', 0, base.topY + 0.098, 0, {});
      return g;
    }
  });

  /* ================= 19. SHAFT BEARING ================= */

  R.register({
    id: 'shaft-bearing', name: 'Shaft in pillow blocks', category: 'mechanics',
    description: 'Steel shaft running in two pillow-block bearings: split housings with grease nipple, cap bolts, shoulder collar and keyway.',
    tags: ['mechanics', 'rotation', 'machine'],
    connectors: [{ id: 'shaftL', name: 'Shaft left end', kind: 'mechanical' },
                 { id: 'shaftR', name: 'Shaft right end', kind: 'mechanical' }],
    params: [{ key: 'span', label: 'Bearing span', type: 'number', min: 0.08, max: 0.16, step: 0.005, default: 0.12, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var span = (o && o.span) || 0.12;
      var base = castBase(0.22, 0.09, 0.014, '#27405a');
      g.add(base.g);
      var yAx = base.topY + 0.05;
      for (var b = 0; b < 2; b++) {
        var bx = b === 0 ? -span / 2 : span / 2;
        var pedestal = mesh(new (P.THREE.BoxGeometry)(0.03, yAx - base.topY - 0.014, 0.048), M.paint('#27405a'), bx, base.topY + (yAx - base.topY - 0.014) / 2, 0);
        g.add(pedestal);
        var housing = mesh(new (P.THREE.CylinderGeometry)(0.019, 0.019, 0.03, 20), M.darkSteel(), bx, yAx, 0);
        housing.rotation.z = Math.PI / 2;
        g.add(housing);
        var capC = mesh(new (P.THREE.CylinderGeometry)(0.0195, 0.0195, 0.032, 20, 1, false, 0, Math.PI), M.darkSteel(), bx, yAx, 0);
        capC.rotation.z = Math.PI / 2;
        capC.rotation.y = Math.PI / 2;
        g.add(capC);
        // grease nipple + cap bolts
        var nip = mesh(new (P.THREE.ConeGeometry)(0.0022, 0.006, 8), M.brass(), bx, yAx + 0.024, 0);
        g.add(nip);
        screwOn(g, bx - 0.009, base.topY + (yAx - base.topY - 0.014), -0.018, 0.0038, 0.003, false);
        screwOn(g, bx + 0.009, base.topY + (yAx - base.topY - 0.014), 0.018, 0.0038, 0.003, false);
      }
      // shaft with shoulder + keyway strip
      var shaft = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.2, 18), M.steel(), 0, yAx, 0);
      shaft.rotation.z = Math.PI / 2;
      shaft.name = 'shaft';
      g.add(shaft);
      var collar = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.01, 16), M.darkSteel(), span / 2 - 0.03, yAx, 0);
      collar.rotation.z = Math.PI / 2;
      g.add(collar);
      var key = mesh(new (P.THREE.BoxGeometry)(0.1, 0.002, 0.003), M.darkSteel(), -0.02, yAx + 0.0081, 0);
      g.add(key);
      PT.mark(g, 'shaftL', 'mechanical', -0.1, yAx, 0, {});
      PT.mark(g, 'shaftR', 'mechanical', 0.1, yAx, 0, {});
      return g;
    }
  });

  /* ================= 20. INCLINED PLANE ================= */

  R.register({
    id: 'inclined-plane', name: 'Inclined plane', category: 'mechanics',
    description: 'Adjustable incline: hinged board propped at an angle on a base with protractor quadrant, top pulley and height scale.',
    tags: ['mechanics', 'forces', 'friction'],
    connectors: [{ id: 'pulleyAxle', name: 'Top pulley axle', kind: 'mechanical' }],
    params: [{ key: 'angle', label: 'Incline angle', type: 'number', min: 5, max: 40, step: 1, default: 24, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ang = ((o && o.angle) || 24) * Math.PI / 180;
      var base = mesh(PT.roundedBox(0.52, 0.014, 0.16, 0.01, 0.0015), M.wood('#8a6a3f'), 0, 0, 0);
      g.add(base);
      var hingeX = -0.22;
      // hinge rod
      var hinge = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.15, 10), M.steel(), hingeX, 0.022, 0);
      hinge.rotation.x = Math.PI / 2;
      g.add(hinge);
      // ramp (moving group hinged at the rod)
      var ramp = G();
      ramp.name = 'ramp';
      var board = mesh(PT.roundedBox(0.5, 0.012, 0.15, 0.008, 0.001), M.wood('#a0763f'), 0.25, 0, 0);
      ramp.add(board);
      // length scale strip on the ramp
      var lenTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#e8dcb2';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 20; i++) ctx.fillRect(i / 20 * w, 0, 2, h * (i % 5 === 0 ? 0.5 : 0.25));
      }, { w: 512, h: 48, key: 'incline-scale' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(0.46, 0.02), mapMat(lenTex, M.plastic('#e8dcb2', 0.6), 0.6), 0.25, 0.0122, -0.055);
      strip.rotation.x = -Math.PI / 2;
      ramp.add(strip);
      // top pulley on the high edge
      var pulley = G();
      pulley.name = 'pulley';
      var wheelRim = mesh(new (P.THREE.TorusGeometry)(0.016, 0.005, 10, 24), M.plastic('#8a2f26', 0.45), 0, 0.034, 0);
      wheelRim.rotation.y = Math.PI / 2;
      pulley.add(wheelRim);
      pulley.add(mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.026, 8), M.steel(), 0, 0.034, 0));
      var pFork = mesh(new (P.THREE.BoxGeometry)(0.008, 0.05, 0.005), M.steel(), 0, 0.017, 0.013);
      pulley.add(pFork);
      var pFork2 = mesh(new (P.THREE.BoxGeometry)(0.008, 0.05, 0.005), M.steel(), 0, 0.017, -0.013);
      pulley.add(pFork2);
      pulley.position.set(0.465, 0.012, 0);
      ramp.add(pulley);
      ramp.position.set(hingeX, 0.02, 0);
      ramp.rotation.z = ang;
      g.add(ramp);
      // prop block under the ramp
      var propX = 0.12;
      var propH = Math.max(0.02, (hingeX + propX + 0.0) * 0 + (0.02 + (0.34) * Math.tan(ang)) - 0.012);
      var prop = mesh(new (P.THREE.BoxGeometry)(0.028, propH, 0.13), M.wood('#8a6a3f'), propX, propH / 2, 0);
      prop.name = 'prop';
      g.add(prop);
      // protractor quadrant at the hinge
      var protTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#20242c';
        var cx = 4, cy = h - 4, r = w * 0.9;
        for (var i = 0; i <= 45; i += 5) {
          var a = i * Math.PI / 180;
          ctx.lineWidth = i % 15 === 0 ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r, cy - Math.sin(a) * r);
          ctx.lineTo(cx + Math.cos(a) * (r - (i % 15 === 0 ? w * 0.1 : w * 0.05)), cy - Math.sin(a) * (r - (i % 15 === 0 ? w * 0.1 : w * 0.05)));
          ctx.stroke();
        }
        ctx.fillStyle = '#20242c';
        ctx.font = '600 ' + (h * 0.09) + 'px "Arial",sans-serif';
        ctx.fillText('45', w * 0.52, h * 0.42);
      }, { w: 256, h: 256, key: 'incline-protractor' });
      var prot = mesh(new (P.THREE.PlaneGeometry)(0.075, 0.075), mapMat(protTex, M.plastic('#f4f2ea', 0.6), 0.6), hingeX + 0.038, 0.052, 0.076);
      g.add(prot);
      var puWorldX = hingeX + 0.465 * Math.cos(ang) - 0.046 * Math.sin(ang);
      var puWorldY = 0.02 + 0.465 * Math.sin(ang) + 0.046 * Math.cos(ang);
      PT.mark(g, 'pulleyAxle', 'mechanical', puWorldX, puWorldY, 0, {});
      return g;
    }
  });

  /* ================= 21. DYNAMICS CART ================= */

  R.register({
    id: 'dynamics-cart', name: 'Dynamics cart', category: 'mechanics',
    description: 'Low-friction track cart: four groove wheels on axles, spring-loaded plunger with real coil, tow hook, Velcro tab and mass slots.',
    tags: ['mechanics', 'momentum', 'motion'],
    connectors: [{ id: 'plunger', name: 'Plunger tip', kind: 'mechanical' },
                 { id: 'towHook', name: 'Tow hook', kind: 'mechanical' }],
    params: [{ key: 'mass', label: 'Cart mass', type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.25, unit: 'kg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var body = mesh(PT.roundedBox(0.16, 0.038, 0.082, 0.01, 0.0015), M.paint('#c9622f'), 0, 0.042, 0);
      g.add(body);
      // top deck plate + mass slot insets
      g.add(mesh(new (P.THREE.BoxGeometry)(0.15, 0.002, 0.072), M.plastic('#8f4a24', 0.5), 0, 0.062, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.001, 0.05), M.plastic('#17181c', 0.85), -0.03, 0.0631, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.001, 0.05), M.plastic('#17181c', 0.85), 0.01, 0.0631, 0));
      // wheels in track grooves
      var wNames = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'];
      var wi = 0;
      for (var fx = 0; fx < 2; fx++) {
        for (var fz = 0; fz < 2; fz++) {
          var wheel = mesh(new (P.THREE.CylinderGeometry)(0.019, 0.019, 0.009, 20), M.plastic('#17181c', 0.65),
            fx === 0 ? -0.055 : 0.055, 0.019, fz === 0 ? -0.04 : 0.04);
          wheel.rotation.x = Math.PI / 2;
          wheel.name = wNames[wi++];
          g.add(wheel);
        }
      }
      // axles
      for (var az = 0; az < 2; az++) {
        var axle = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.086, 8), M.steel(), az === 0 ? -0.055 : 0.055, 0.019, 0);
        axle.rotation.x = Math.PI / 2;
        g.add(axle);
      }
      // spring plunger at the rear
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.028, 14), M.steel(), -0.092, 0.045, 0);
      tube.rotation.z = Math.PI / 2;
      g.add(tube);
      var coil = mesh(PT.spring(0.0058, 0.024, 8, 0.0011), M.steel(), -0.104, 0.045, 0);
      coil.rotation.z = Math.PI / 2;
      coil.name = 'plungerSpring';
      g.add(coil);
      var plunger = mesh(new (P.THREE.CylinderGeometry)(0.0115, 0.0115, 0.008, 16), M.plastic('#c0392b', 0.45), -0.12, 0.045, 0);
      plunger.rotation.z = Math.PI / 2;
      plunger.name = 'plunger';
      g.add(plunger);
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0025, 0.0025, 0.012, 8), M.steel(), -0.128, 0.045, 0)).children;
      var rod = g.children[g.children.length - 1];
      rod.rotation.z = Math.PI / 2;
      // tow hook + velcro tab at the front
      g.add(mesh(new (P.THREE.BoxGeometry)(0.01, 0.008, 0.016), M.steel(), 0.082, 0.048, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.008, 0.004, 0.05), M.plastic('#d8d4c8', 0.8), 0.079, 0.063, 0));
      PT.mark(g, 'plunger', 'mechanical', -0.135, 0.045, 0, {});
      PT.mark(g, 'towHook', 'mechanical', 0.088, 0.048, 0, {});
      return g;
    }
  });

  /* ================= 22. DYNAMICS TRACK ================= */

  R.register({
    id: 'dynamics-track', name: 'Dynamics track', category: 'mechanics',
    description: 'Extruded aluminium air-track style rail with twin grooves, end stops with bumpers, adjustable legs and metric scale strip.',
    tags: ['mechanics', 'momentum', 'motion'],
    connectors: [{ id: 'stopL', name: 'Left stop face', kind: 'mechanical' },
                 { id: 'stopR', name: 'Right stop face', kind: 'mechanical' }],
    params: [{ key: 'length', label: 'Track length', type: 'number', min: 0.4, max: 0.6, step: 0.02, default: 0.6, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var len = (o && o.length) || 0.6;
      var y0 = 0.1;
      // extruded twin-rail profile
      var s = new (P.THREE.Shape)();
      s.moveTo(0, 0);
      s.lineTo(0.09, 0);
      s.lineTo(0.09, 0.028);
      s.lineTo(0.072, 0.028);
      s.lineTo(0.072, 0.012);
      s.lineTo(0.055, 0.012);
      s.lineTo(0.055, 0.028);
      s.lineTo(0.035, 0.028);
      s.lineTo(0.035, 0.012);
      s.lineTo(0.018, 0.012);
      s.lineTo(0.018, 0.028);
      s.lineTo(0, 0.028);
      s.closePath();
      var geo = new (P.THREE.ExtrudeGeometry)(s, { depth: len, bevelEnabled: false });
      geo.rotateY(Math.PI / 2);
      geo.translate(-len / 2, y0, -0.045);
      g.add(mesh(geo, M.aluminium()));
      // scale strip along the front face
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#d8dbdf';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 50; i++) {
          var x = i / 50 * w;
          ctx.fillRect(x, 0, 1.6, h * (i % 10 === 0 ? 0.6 : 0.32));
          if (i % 10 === 0) {
            ctx.font = '600 ' + (h * 0.26) + 'px "Arial",sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(String(i / 10), x + 6, h * 0.92);
          }
        }
      }, { w: 1024, h: 48, key: 'track-scale' });
      var strip = mesh(new (P.THREE.PlaneGeometry)(len * 0.94, 0.012), mapMat(scaleTex, M.plastic('#d8dbdf', 0.55), 0.55), 0, y0 + 0.014, 0.0458);
      g.add(strip);
      // legs with leveling feet
      for (var l = 0; l < 2; l++) {
        var lx = l === 0 ? -len * 0.28 : len * 0.28;
        var leg = mesh(new (P.THREE.BoxGeometry)(0.014, y0 - 0.012, 0.07), M.paint('#27405a'), lx, (y0 - 0.012) / 2, 0);
        leg.name = 'leg' + l;
        g.add(leg);
        var footPlate = mesh(new (P.THREE.CylinderGeometry)(0.016, 0.018, 0.006, 14), M.darkSteel(), lx, 0.003, 0);
        g.add(footPlate);
        var foot = PT.foot(0.011);
        foot.position.set(lx, 0, 0.028);
        g.add(foot);
        var foot2 = PT.foot(0.011);
        foot2.position.set(lx, 0, -0.028);
        g.add(foot2);
        var nut = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.005, 6), M.brass(), lx, y0 - 0.008, 0);
        g.add(nut);
      }
      // end stops with rubber bumpers
      for (var e = 0; e < 2; e++) {
        var ex = e === 0 ? -len / 2 + 0.006 : len / 2 - 0.006;
        var stop = G();
        stop.name = e === 0 ? 'stopL' : 'stopR';
        stop.add(mesh(new (P.THREE.BoxGeometry)(0.012, 0.022, 0.084), M.plastic('#c0392b', 0.5), ex, y0 + 0.014, 0));
        stop.add(mesh(new (P.THREE.BoxGeometry)(0.004, 0.018, 0.08), M.rubber('#17181c'), ex + (e === 0 ? 0.008 : -0.008), y0 + 0.012, 0));
        var mag = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.003, 12), M.darkSteel(), ex, y0 + 0.014, 0);
        mag.rotation.z = Math.PI / 2;
        stop.add(mag);
        g.add(stop);
        PT.mark(g, e === 0 ? 'stopL' : 'stopR', 'mechanical', ex + (e === 0 ? 0.012 : -0.012), y0 + 0.014, 0, {});
      }
      return g;
    }
  });

  /* ================= 23. COLLISION SPHERES (Newton pair) ================= */

  R.register({
    id: 'collision-spheres', name: 'Collision spheres (Newton pair)', category: 'mechanics',
    description: 'Two unequal balls on low-friction axle arms between posts, released to collide and demonstrate momentum conservation.',
    tags: ['mechanics', 'momentum', 'collisions'],
    connectors: [],
    params: [{ key: 'releaseA', label: 'Release angle A', type: 'number', min: 0, max: 40, step: 1, default: 20, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ang = ((o && o.releaseA) || 20) * Math.PI / 180;
      var base = castBase(0.26, 0.1, 0.016, '#27405a');
      g.add(base.g);
      var yAx = base.topY + 0.2;
      for (var p = 0; p < 2; p++) {
        var px = p === 0 ? -0.09 : 0.09;
        post(g, px, 0, base.topY, yAx - base.topY, 0.006);
        // axle + swing arm + ball
        var axle = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.03, 8), M.steel(), px, yAx, 0);
        axle.rotation.x = Math.PI / 2;
        g.add(axle);
        var arm = G();
        arm.name = p === 0 ? 'armA' : 'armB';
        var strap = mesh(new (P.THREE.BoxGeometry)(0.006, 0.07, 0.004), M.steel(), 0, -0.035, 0);
        arm.add(strap);
        var ball = mesh(new (P.THREE.SphereGeometry)(p === 0 ? 0.03 : 0.024, 22, 16), p === 0 ? M.brass() : M.steel(), 0, -0.075 - (p === 0 ? 0.03 : 0.024) + 0.006, 0);
        ball.name = p === 0 ? 'ballA' : 'ballB';
        arm.add(ball);
        arm.position.set(px, yAx, 0);
        arm.rotation.z = p === 0 ? ang : 0;
        g.add(arm);
        // stop peg at the rest position
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.0016, 0.0016, 0.014, 8), M.brass(), px - (p === 0 ? 0.05 : 0.055) * (p === 0 ? -1 : 1), yAx - 0.05, 0));
      }
      // centre contact marker line on the base
      g.add(mesh(new (P.THREE.BoxGeometry)(0.05, 0.001, 0.004), M.paint('#c0392b'), 0, base.topY + 0.0015, 0));
      return g;
    }
  });

  /* ================= 24. NEWTON'S CRADLE ================= */

  R.register({
    id: 'newtons-cradle', name: "Newton's cradle", category: 'mechanics',
    description: 'Five chrome balls in touching contact, each hung on twin strings from parallel rails in a rigid frame. Balls are individually named for animation.',
    tags: ['mechanics', 'momentum', 'collisions'],
    connectors: [],
    params: [{ key: 'lifted', label: 'Balls lifted', type: 'number', min: 0, max: 3, step: 1, default: 1, unit: '' },
             { key: 'ballR', label: 'Ball radius', type: 'number', min: 0.014, max: 0.024, step: 0.001, default: 0.019, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var r = (o && o.ballR) || 0.019;
      var lifted = Math.round((o && o.lifted) || 1);
      var base = mesh(PT.roundedBox(0.26, 0.016, 0.14, 0.01, 0.0015), M.paint('#27405a'), 0, 0, 0);
      g.add(base);
      // corner posts + twin top rails
      var py = 0.215;
      var pz = 0.05;
      for (var c = 0; c < 4; c++) {
        var cx = c % 2 === 0 ? -0.115 : 0.115;
        var cz = c < 2 ? -pz : pz;
        post(g, cx, cz, 0.016, py - 0.016, 0.005);
      }
      for (var rl = 0; rl < 2; rl++) {
        var rail = mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.24, 10), M.brass(), 0, py, rl === 0 ? -pz : pz);
        rail.rotation.z = Math.PI / 2;
        g.add(rail);
      }
      // five touching balls, each a named group of sphere + 2 strings
      var ballY = py - 0.048 - r;
      for (var i = 0; i < 5; i++) {
        var bx = (i - 2) * (2 * r + 0.0002);
        var bg = G();
        bg.name = 'ball' + i;
        var sphere = mesh(new (P.THREE.SphereGeometry)(r, 22, 16), M.mirror(), bx, ballY, 0);
        sphere.name = 'ballSphere' + i;
        bg.add(sphere);
        for (var k = 0; k < 2; k++) {
          var sz = k === 0 ? -pz : pz;
          bg.add(PT.lead(v3(bx, ballY + r * 0.6, k === 0 ? -0.004 : 0.004), v3(bx, py - 0.004, sz), 0.0005, M.steel()));
        }
        if (i < lifted) bg.rotation.z = -0.45;
        bg.position.y = 0;
        g.add(bg);
      }
      // rubber feet
      for (var f = 0; f < 4; f++) {
        var ft = PT.foot(0.009);
        ft.position.set(f % 2 === 0 ? -0.1 : 0.1, 0, f < 2 ? -0.055 : 0.055);
        g.add(ft);
      }
      return g;
    }
  });

  /* ================= 25. BALLISTIC PENDULUM ================= */

  R.register({
    id: 'ballistic-pendulum', name: 'Ballistic pendulum', category: 'mechanics',
    description: 'Spring-gun launcher fires a brass ball into a catcher bob on a swing arm; protractor scale, plunger and pivot posts included.',
    tags: ['mechanics', 'momentum', 'projectiles'],
    connectors: [{ id: 'muzzle', name: 'Muzzle exit point', kind: 'mechanical' }],
    params: [{ key: 'launchSpeed', label: 'Launch speed', type: 'number', min: 1, max: 8, step: 0.1, default: 4, unit: 'm/s' },
             { key: 'swing', label: 'Swing angle', type: 'number', min: 0, max: 45, step: 1, default: 18, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var swing = ((o && o.swing) || 18) * Math.PI / 180;
      var base = castBase(0.44, 0.16, 0.016, '#27405a');
      g.add(base.g);
      // twin pivot posts + crossbar + axle
      var yPiv = base.topY + 0.38;
      for (var p = 0; p < 2; p++) {
        post(g, 0.1, p === 0 ? -0.05 : 0.05, base.topY, yPiv - base.topY - 0.008, 0.006);
      }
      g.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.01, 0.13), M.paint('#27405a'), 0.1, yPiv + 0.008, 0));
      var axle = mesh(new (P.THREE.CylinderGeometry)(0.0022, 0.0022, 0.14, 8), M.steel(), 0.1, yPiv, 0);
      axle.rotation.x = Math.PI / 2;
      g.add(axle);
      // swing arm + catcher bob (moving)
      var arm = G();
      arm.name = 'arm';
      for (var st = 0; st < 2; st++) {
        arm.add(mesh(new (P.THREE.BoxGeometry)(0.004, 0.19, 0.003), M.steel(), 0, -0.095, st === 0 ? -0.018 : 0.018));
      }
      var bob = mesh(new (P.THREE.CylinderGeometry)(0.032, 0.03, 0.055, 22, 1, false), M.paint('#c9622f'), 0, -0.21, 0);
      bob.rotation.z = Math.PI / 2;
      bob.name = 'bob';
      arm.add(bob);
      arm.add(mesh(new (P.THREE.CylinderGeometry)(0.027, 0.027, 0.002, 18), M.plastic('#17181c', 0.8), -0.027, -0.21, 0)).children;
      var inner = arm.children[arm.children.length - 1];
      inner.rotation.z = Math.PI / 2;
      arm.add(mesh(new (P.THREE.BoxGeometry)(0.001, 0.03, 0.002), M.paint('#f0d24f'), 0.0, -0.02, 0.02));
      arm.position.set(0.1, yPiv, 0);
      arm.rotation.z = swing;
      g.add(arm);
      // angle scale on the post
      var angTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#20242c';
        var cx = w / 2, cy = 4, r = h * 0.8;
        for (var i = 0; i <= 60; i += 5) {
          var a = (i + 90) * Math.PI / 180;
          ctx.lineWidth = i % 15 === 0 ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          ctx.lineTo(cx + Math.cos(a) * (r - (i % 15 === 0 ? h * 0.1 : h * 0.05)), cy + Math.sin(a) * (r - (i % 15 === 0 ? h * 0.1 : h * 0.05)));
          ctx.stroke();
        }
      }, { w: 256, h: 128, key: 'ballistic-scale' });
      var angPlate = mesh(new (P.THREE.PlaneGeometry)(0.055, 0.028), mapMat(angTex, M.plastic('#f4f2ea', 0.6), 0.6), 0.1, yPiv - 0.03, 0.056);
      g.add(angPlate);
      // launcher: pivot block + barrel + spring + plunger + ball
      var block = mesh(new (P.THREE.BoxGeometry)(0.03, 0.05, 0.04), M.paint('#27405a'), -0.14, base.topY + 0.025, 0);
      g.add(block);
      var barrel = G();
      barrel.name = 'barrel';
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.0155, 0.0155, 0.15, 18), M.steel(), 0.075, 0, 0);
      tube.rotation.z = Math.PI / 2;
      barrel.add(tube);
      var muzzRing = mesh(new (P.THREE.TorusGeometry)(0.016, 0.002, 8, 18), M.brass(), 0.15, 0, 0);
      muzzRing.rotation.y = Math.PI / 2;
      barrel.add(muzzRing);
      var rear = mesh(new (P.THREE.CylinderGeometry)(0.017, 0.017, 0.012, 18), M.darkSteel(), -0.004, 0, 0);
      rear.rotation.z = Math.PI / 2;
      barrel.add(rear);
      var gunSpring = mesh(PT.spring(0.0105, 0.055, 12, 0.0014), M.steel(), 0.028, 0, 0);
      gunSpring.rotation.z = -Math.PI / 2;
      gunSpring.name = 'gunSpring';
      barrel.add(gunSpring);
      var plRod = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.05, 8), M.steel(), -0.028, 0, 0);
      plRod.rotation.z = Math.PI / 2;
      barrel.add(plRod);
      var plKnob = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.008, 16), M.plastic('#c0392b', 0.45), -0.056, 0, 0);
      plKnob.rotation.z = Math.PI / 2;
      plKnob.name = 'plunger';
      barrel.add(plKnob);
      var ball = mesh(new (P.THREE.SphereGeometry)(0.0135, 18, 14), M.brass(), 0.163, 0, 0);
      ball.name = 'ball';
      barrel.add(ball);
      barrel.position.set(-0.14, base.topY + 0.055, 0);
      g.add(barrel);
      // trigger lever on the block
      var trig = mesh(new (P.THREE.BoxGeometry)(0.006, 0.03, 0.004), M.brass(), -0.122, base.topY + 0.062, 0.024);
      trig.rotation.x = 0.4;
      trig.name = 'trigger';
      g.add(trig);
      PT.mark(g, 'muzzle', 'mechanical', -0.14 + 0.163 + 0.0135, base.topY + 0.055, 0, {});
      return g;
    }
  });

  /* ================= 26. FORCE TABLE ================= */

  R.register({
    id: 'force-table', name: 'Force table', category: 'mechanics',
    description: 'Round force table with degree scale ring, four rim pulleys, centre pin, cords and hanging pans on a levelling tripod base.',
    tags: ['mechanics', 'forces', 'equilibrium'],
    connectors: [{ id: 'pin', name: 'Centre ring pin', kind: 'mechanical' }],
    params: [{ key: 'pulleys', label: 'Pulleys fitted', type: 'number', min: 2, max: 4, step: 1, default: 4, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var nPul = Math.round((o && o.pulleys) || 4);
      // tripod feet + lathe base + column
      for (var f = 0; f < 3; f++) {
        var fa = f / 3 * TAU + Math.PI / 6;
        var ft = PT.foot(0.011);
        ft.position.set(Math.cos(fa) * 0.095, 0, Math.sin(fa) * 0.095);
        g.add(ft);
      }
      var basePts = [v2(0.02, 0), v2(0.12, 0), v2(0.13, 0.01), v2(0.11, 0.035), v2(0.05, 0.045)];
      g.add(mesh(new (P.THREE.LatheGeometry)(basePts, 32), M.paint('#27405a'), 0, 0.01, 0));
      post(g, 0, 0, 0.052, 0.09, 0.02);
      // table top with degree ring
      var top = mesh(new (P.THREE.CylinderGeometry)(0.21, 0.21, 0.014, 48), M.plastic('#d8d4c8', 0.45), 0, 0.15, 0);
      top.name = 'tableTop';
      g.add(top);
      var degTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#e8e4d8';
        ctx.fillRect(0, 0, w, h);
        var cx = w / 2, cy = h / 2;
        for (var i = 0; i < 72; i++) {
          var a = i / 72 * TAU;
          var maj = i % 6 === 0;
          ctx.strokeStyle = '#20242c';
          ctx.lineWidth = maj ? 3 : 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * w * 0.44, cy + Math.sin(a) * h * 0.44);
          ctx.lineTo(cx + Math.cos(a) * w * 0.48, cy + Math.sin(a) * h * 0.48);
          ctx.stroke();
          if (maj) {
            ctx.fillStyle = '#20242c';
            ctx.font = '600 ' + (h * 0.05) + 'px "Arial",sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i * 5), cx + Math.cos(a) * w * 0.39, cy + Math.sin(a) * h * 0.39);
          }
        }
      }, { w: 512, h: 512, key: 'forcetable-ring' });
      var ring = mesh(new (P.THREE.RingGeometry)(0.16, 0.205, 48), mapMat(degTex, M.plastic('#e8e4d8', 0.6), 0.6), 0, 0.1575, 0);
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      // centre pin + ring
      var pin = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.05, 10), M.steel(), 0, 0.182, 0);
      pin.name = 'pin';
      g.add(pin);
      g.add(mesh(new (P.THREE.TorusGeometry)(0.009, 0.0012, 8, 16), M.steel(), 0, 0.196, 0)).children;
      var ring2 = g.children[g.children.length - 1];
      ring2.rotation.x = Math.PI / 2;
      // rim pulleys + cords + pans
      var pinTop = v3(0, 0.204, 0);
      for (var pI = 0; pI < 4; pI++) {
        var pa = pI / 4 * TAU + Math.PI / 8;
        var px = Math.cos(pa) * 0.202, pz = Math.sin(pa) * 0.202;
        var active = pI < nPul;
        var clamp = mesh(new (P.THREE.BoxGeometry)(0.026, 0.012, 0.014), M.paint('#3c3f45'), px, 0.162, pz);
        g.add(clamp);
        g.add(mesh(new (P.THREE.BoxGeometry)(0.008, 0.045, 0.01), M.paint('#3c3f45'), px + Math.cos(pa) * 0.014, 0.182, pz + Math.sin(pa) * 0.014));
        var pw = mesh(new (P.THREE.TorusGeometry)(0.008, 0.0025, 8, 16), M.plastic('#8a2f26', 0.45), px + Math.cos(pa) * 0.024, 0.203, pz + Math.sin(pa) * 0.024);
        pw.rotation.y = -pa + Math.PI / 2;
        if (active) g.add(pw);
        if (!active) continue;
        g.add(PT.lead(pinTop, v3(px + Math.cos(pa) * 0.024, 0.209, pz + Math.sin(pa) * 0.024), 0.0006, M.plastic('#d8d2c0', 0.7)));
        var panX = Math.cos(pa) * 0.245, panZ = Math.sin(pa) * 0.245;
        g.add(PT.lead(v3(px + Math.cos(pa) * 0.024, 0.203, pz + Math.sin(pa) * 0.024), v3(panX, 0.09, panZ), 0.0006, M.plastic('#d8d2c0', 0.7)));
        var pan = mesh(panGeo(0.02, 0.005), M.aluminium(), panX, 0.085, panZ);
        pan.name = 'pan' + pI;
        g.add(pan);
      }
      PT.mark(g, 'pin', 'mechanical', 0, 0.2, 0, {});
      return g;
    }
  });

  /* ================= 27. FRICTION BLOCK ================= */

  R.register({
    id: 'friction-block', name: 'Friction block', category: 'mechanics',
    description: 'Wooden block with three interchangeable faces (smooth, rubber, grit) and an eye bolt for the spring scale or cord.',
    tags: ['mechanics', 'friction', 'forces'],
    connectors: [{ id: 'hook', name: 'Tow eye bolt', kind: 'mechanical' }],
    params: [{ key: 'mass', label: 'Block mass', type: 'number', min: 0.05, max: 0.5, step: 0.01, default: 0.2, unit: 'kg' },
             { key: 'surface', label: 'Working face', type: 'select', default: 'smooth', options: [{ value: 'smooth', label: 'Smooth' }, { value: 'rubber', label: 'Rubber' }, { value: 'grit', label: 'Grit' }] }],
    sim: null,
    create: function (o) {
      var g = G();
      var surf = (o && o.surface) || 'smooth';
      var block = mesh(PT.roundedBox(0.1, 0.05, 0.065, 0.006, 0.001), M.wood('#a0763f'), 0, 0, 0);
      block.name = 'block';
      g.add(block);
      // face inlays: top smooth, +Z rubber, +X grit
      g.add(mesh(new (P.THREE.BoxGeometry)(0.084, 0.0015, 0.05), M.plastic('#d8d8d8', 0.35), -0.002, 0.0508, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.084, 0.036, 0.0015), M.rubber('#26272b'), -0.002, 0.025, 0.0333));
      var gritTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#b89b62';
        ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 700; i++) {
          ctx.fillStyle = 'rgba(40,32,20,' + (Math.random() * 0.5) + ')';
          ctx.fillRect(Math.random() * w, Math.random() * h, 1.4, 1.4);
        }
      }, { w: 128, h: 128, key: 'grit-face' });
      var grit = mesh(new (P.THREE.BoxGeometry)(0.0015, 0.036, 0.05), mapMat(gritTex, M.plastic('#b89b62', 0.8), 0.8), 0.0483, 0.025, 0);
      g.add(grit);
      // felt runner strips on the bottom
      g.add(mesh(new (P.THREE.BoxGeometry)(0.09, 0.0012, 0.008), M.plastic('#cfc7b0', 0.9), 0, 0.0006, 0.024));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.09, 0.0012, 0.008), M.plastic('#cfc7b0', 0.9), 0, 0.0006, -0.024));
      // eye bolt on the grit face
      var stem = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.008, 8), M.steel(), 0.052, 0.025, 0);
      stem.rotation.z = Math.PI / 2;
      var ring = mesh(new (P.THREE.TorusGeometry)(0.008, 0.0018, 8, 16), M.steel(), 0.06, 0.025, 0);
      ring.rotation.y = Math.PI / 2;
      ring.name = 'hook';
      g.add(stem, ring);
      // surface sticker showing the working face
      var st = TX.sticker(surf.toUpperCase(), '#f7d31e', '#141414');
      var stPlate = mesh(new (P.THREE.PlaneGeometry)(0.03, 0.015), mapMat(st, M.paint('#f7d31e'), 0.5), -0.02, 0.025, 0.0335);
      g.add(stPlate);
      PT.mark(g, 'hook', 'mechanical', 0.06, 0.025, 0, {});
      return g;
    }
  });

  /* ================= 28. LOAD CELL ================= */

  R.register({
    id: 'load-cell', name: 'Load cell (S-mount)', category: 'mechanics',
    description: 'Aluminium pancake load cell: lathe body, threaded top/bottom bosses, capacity sticker and routed cable with inline connector.',
    tags: ['mechanics', 'forces', 'measurement'],
    connectors: [{ id: 'topMount', name: 'Top mounting thread', kind: 'mechanical' },
                 { id: 'bottomMount', name: 'Bottom mounting thread', kind: 'mechanical' }],
    params: [{ key: 'capacity', label: 'Capacity', type: 'select', default: '5', options: [{ value: '2', label: '2 kN' }, { value: '5', label: '5 kN' }, { value: '20', label: '20 kN' }] }],
    sim: null,
    create: function (o) {
      var g = G();
      var cap = (o && o.capacity) || '5';
      // bottom boss + hex
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.012, 12), M.aluminium(), 0, 0.006, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.015, 0.015, 0.004, 6), M.darkSteel(), 0, 0.014, 0));
      // lathe sensing body
      var bodyPts = [v2(0.015, 0), v2(0.027, 0.003), v2(0.03, 0.008), v2(0.03, 0.014), v2(0.027, 0.019), v2(0.015, 0.022)];
      g.add(mesh(new (P.THREE.LatheGeometry)(bodyPts, 32), M.aluminium(), 0, 0.016, 0));
      // top boss + hex
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.012, 12), M.aluminium(), 0, 0.038 + 0.006, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.015, 0.015, 0.004, 6), M.darkSteel(), 0, 0.04, 0));
      // strain-gauge pocket + sticker
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.017, 0.017, 0.0015, 24), M.plastic('#2c3038', 0.6), 0, 0.0268, 0));
      var st = TX.sticker(cap + ' kN', '#e8e6df', '#20242c');
      var stPlate = mesh(new (P.THREE.PlaneGeometry)(0.024, 0.012), mapMat(st, M.paint('#e8e6df'), 0.5), 0, 0.0277, 0);
      stPlate.rotation.x = -Math.PI / 2;
      g.add(stPlate);
      // cable: custom curve class (ES6 extends THREE.Curve) bent out of the side
      var CablePath = class CablePath extends P.THREE.Curve {
        getPoint(t) {
          var seg = t * 4;
          if (seg < 1) {           // bend out of the body: heading +X -> -Y
            var a1 = Math.PI / 2 - seg * Math.PI / 2;
            return v3(0.029 + 0.008 * Math.cos(a1), 0.02 + 0.008 * Math.sin(a1), 0);
          }
          if (seg < 2) {           // drop
            var u = seg - 1;
            return v3(0.037, 0.012 - u * 0.0025, 0);
          }
          if (seg < 3) {           // bend onto the ground: heading -Y -> +X
            var b2 = Math.PI + (seg - 2) * Math.PI / 2;
            return v3(0.042 + 0.005 * Math.cos(b2), 0.0095 + 0.005 * Math.sin(b2), 0);
          }
          var u2 = (seg - 3);      // ground run
          return v3(0.042 + u2 * 0.048, 0.0045, 0);
        }
      };
      var cable = mesh(new (P.THREE.TubeGeometry)(new CablePath(), 36, 0.0016, 7, false), M.rubber('#26272b'), 0, 0, 0);
      g.add(cable);
      var conn = mesh(new (P.THREE.CylinderGeometry)(0.0045, 0.0045, 0.018, 10), M.plastic('#17181c', 0.55), 0.096, 0.0045, 0);
      conn.rotation.z = Math.PI / 2;
      conn.name = 'cableConnector';
      g.add(conn);
      PT.mark(g, 'topMount', 'mechanical', 0, 0.044, 0, {});
      PT.mark(g, 'bottomMount', 'mechanical', 0, 0.004, 0, {});
      return g;
    }
  });

  /* ================= 29. TORSION BALANCE ================= */

  R.register({
    id: 'torsion-balance', name: 'Torsion balance', category: 'mechanics',
    description: 'Torsion-wire balance: bridge with knurled torsion head and zero knob, wire, boom with end balls, mirror and damping vane.',
    tags: ['mechanics', 'torque', 'oscillations'],
    connectors: [],
    params: [{ key: 'twist', label: 'Head twist', type: 'number', min: -180, max: 180, step: 5, default: 25, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var twist = ((o && o.twist) || 25) * Math.PI / 180;
      var base = castBase(0.26, 0.16, 0.018, '#27405a');
      g.add(base.g);
      // two posts + top bridge
      var yTop = base.topY + 0.36;
      post(g, -0.085, 0, base.topY, 0.36, 0.007);
      post(g, 0.085, 0, base.topY, 0.36, 0.007);
      g.add(mesh(new (P.THREE.BoxGeometry)(0.21, 0.012, 0.026), M.paint('#27405a'), 0, yTop + 0.006, 0));
      // torsion head (knurled disc, moving)
      var head = G();
      head.name = 'torsionHead';
      head.add(mesh(new (P.THREE.CylinderGeometry)(0.026, 0.028, 0.008, 28), M.brass(), 0, 0.004, 0));
      head.add(mesh(new (P.THREE.CylinderGeometry)(0.0285, 0.0285, 0.003, 28, 1, true), M.darkSteel(), 0, 0.004, 0));
      head.add(mesh(new (P.THREE.BoxGeometry)(0.002, 0.001, 0.024), M.paint('#c0392b'), 0, 0.0086, 0.012));
      head.rotation.y = twist;
      head.position.set(0, yTop + 0.012, 0);
      g.add(head);
      // zero-adjust knob on the bridge
      var knob = PT.knob(0.008, 0.01, '#d8d4c8');
      knob.position.set(0.07, yTop + 0.012, 0);
      g.add(knob);
      // torsion wire
      var wire = mesh(new (P.THREE.CylinderGeometry)(0.0007, 0.0007, 0.16, 6), M.steel(), 0, yTop - 0.08, 0);
      wire.name = 'torsionWire';
      g.add(wire);
      // boom + balls + mirror + vane
      var boom = G();
      boom.name = 'boom';
      boom.add(mesh(new (P.THREE.BoxGeometry)(0.26, 0.005, 0.006), M.aluminium(), 0, 0, 0));
      var ballL = mesh(new (P.THREE.SphereGeometry)(0.013, 18, 12), M.brass(), -0.115, -0.004, 0);
      ballL.name = 'ballL';
      var ballR = mesh(new (P.THREE.SphereGeometry)(0.013, 18, 12), M.brass(), 0.115, -0.004, 0);
      ballR.name = 'ballR';
      boom.add(ballL, ballR);
      boom.add(mesh(new (P.THREE.BoxGeometry)(0.012, 0.016, 0.001), M.mirror(), 0, 0.01, 0));
      // damping vane hangs below the centre
      boom.add(PT.lead(v3(0, -0.002, 0), v3(0, -0.035, 0), 0.0008, M.steel()));
      boom.add(mesh(new (P.THREE.BoxGeometry)(0.024, 0.02, 0.0012), M.aluminium(), 0, -0.045, 0));
      boom.position.set(0, yTop - 0.16, 0);
      boom.rotation.y = twist * 0.35;
      g.add(boom);
      // scale arc behind the balls
      var scTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#20242c';
        for (var i = 0; i <= 20; i++) {
          ctx.fillRect(i / 20 * w, 0, i % 5 === 0 ? 2.4 : 1.2, h * (i % 5 === 0 ? 0.5 : 0.25));
        }
      }, { w: 256, h: 64, key: 'torsion-scale' });
      var sc = mesh(new (P.THREE.PlaneGeometry)(0.26, 0.014), mapMat(scTex, M.plastic('#f4f2ea', 0.6), 0.6), 0, yTop - 0.148, 0.02);
      g.add(sc);
      return g;
    }
  });

  /* ================= 30. MATERIAL SPECIMENS (rod rack) ================= */

  R.register({
    id: 'material-specimens', name: 'Material specimen rack', category: 'mechanics',
    description: 'Display rack of six material rods (steel, aluminium, brass, copper, glass, hardwood) in a slotted tray with labelled backboard.',
    tags: ['mechanics', 'materials', 'density'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // tray + backboard + dividers
      var tray = mesh(PT.roundedBox(0.3, 0.02, 0.1, 0.008, 0.0015), M.wood('#8a6a3f'), 0, 0, 0);
      g.add(tray);
      var back = mesh(PT.roundedBox(0.3, 0.17, 0.008, 0.006, 0.001), M.wood('#8a6a3f'), 0, 0.02, -0.044);
      g.add(back);
      for (var d = 0; d < 2; d++) {
        g.add(mesh(new (P.THREE.BoxGeometry)(0.006, 0.014, 0.09), M.wood('#755a34'), d === 0 ? -0.148 : 0.148, 0.027, 0));
      }
      // specimen rods
      var rods = [
        { m: M.steel(), h: 0.22, r: 0.006, label: 'STEEL' },
        { m: M.aluminium(), h: 0.24, r: 0.007, label: 'ALUM' },
        { m: M.brass(), h: 0.2, r: 0.006, label: 'BRASS' },
        { m: M.copper(), h: 0.18, r: 0.0055, label: 'COPPER' },
        { m: M.glass('#cfd8dc'), h: 0.21, r: 0.006, label: 'GLASS' },
        { m: M.wood('#a0763f'), h: 0.23, r: 0.0075, label: 'WOOD' }
      ];
      for (var i = 0; i < rods.length; i++) {
        var spec = rods[i];
        var rod = mesh(new (P.THREE.CylinderGeometry)(spec.r, spec.r, spec.h, 16), spec.m, -0.12 + i * 0.048, 0.02 + spec.h / 2, 0.012);
        rod.name = 'rod' + i;
        g.add(rod);
        // brass ferrule at the foot + label on the backboard
        g.add(mesh(new (P.THREE.CylinderGeometry)(spec.r * 1.5, spec.r * 1.5, 0.008, 14), M.brass(), -0.12 + i * 0.048, 0.024, 0.012));
        var lbl = PT.textPlate(0.03, 0.01, [{ t: spec.label, size: 0.5, color: '#2a2016' }], { bg: '#e8dcb2', w: 128, h: 48 });
        lbl.position.set(-0.12 + i * 0.048, 0.05, -0.039);
        g.add(lbl);
      }
      return g;
    }
  });

  /* ================= 31. TENSILE FRAME ================= */

  R.register({
    id: 'tensile-frame', name: 'Tensile test frame', category: 'mechanics',
    description: 'Benchtop tensile tester: column, lead screw with crosshead, load cell, wedge grips holding a dog-bone specimen, handwheel and readout box.',
    tags: ['mechanics', 'materials', 'stress'],
    connectors: [{ id: 'gripTop', name: 'Upper grip face', kind: 'mechanical' },
                 { id: 'gripBottom', name: 'Lower grip face', kind: 'mechanical' }],
    params: [{ key: 'load', label: 'Applied load', type: 'number', min: 0, max: 2000, step: 10, default: 400, unit: 'N' },
             { key: 'extension', label: 'Extension', type: 'number', min: 0, max: 0.02, step: 0.0001, default: 0.002, unit: 'm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ext = (o && o.extension) || 0.002;
      var base = castBase(0.3, 0.2, 0.024, '#27405a');
      g.add(base.g);
      // column + top cap
      g.add(mesh(new (P.THREE.BoxGeometry)(0.034, 0.43, 0.03), M.paint('#27405a'), 0.09, base.topY + 0.215, -0.02));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.06, 0.014, 0.05), M.darkSteel(), 0.09, base.topY + 0.437, -0.02));
      // lead screw with thread rings
      var screwX = 0.045;
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0055, 0.0055, 0.31, 10), M.steel(), screwX, base.topY + 0.2, 0));
      for (var tr = 0; tr < 9; tr++) {
        var ring = mesh(new (P.THREE.TorusGeometry)(0.0062, 0.0008, 6, 18), M.darkSteel(), screwX, base.topY + 0.06 + tr * 0.03, 0);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
      }
      // crosshead (moving) with bushing + load cell + upper grip
      var crossY = base.topY + 0.3 + ext * 40;
      var cross = G();
      cross.name = 'crosshead';
      cross.add(mesh(new (P.THREE.BoxGeometry)(0.09, 0.04, 0.048), M.darkSteel(), 0, 0, 0));
      cross.add(mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.012, 14), M.brass(), screwX - 0.045 + 0.045, 0, 0));
      var cell = mesh(new (P.THREE.CylinderGeometry)(0.013, 0.013, 0.028, 16), M.aluminium(), 0, -0.034, 0);
      cell.name = 'loadCell';
      cross.add(cell);
      var gripT = G();
      gripT.name = 'gripTop';
      gripT.add(mesh(new (P.THREE.BoxGeometry)(0.026, 0.024, 0.02), M.darkSteel(), 0, -0.06, 0));
      gripT.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.004, 0.024), M.steel(), 0, -0.074, 0));
      cross.add(gripT);
      cross.position.set(screwX, crossY, 0);
      g.add(cross);
      // specimen (dog-bone) between the grips
      var specBot = base.topY + 0.16;
      var spec = G();
      spec.name = 'specimen';
      spec.add(mesh(new (P.THREE.CylinderGeometry)(0.0065, 0.0065, 0.02, 12), M.aluminium(), 0, 0.01, 0));
      spec.add(mesh(new (P.THREE.CylinderGeometry)(0.0038, 0.0038, 0.05, 12), M.aluminium(), 0, 0.045, 0));
      spec.add(mesh(new (P.THREE.CylinderGeometry)(0.0065, 0.0065, 0.02, 12), M.aluminium(), 0, 0.08, 0));
      spec.position.set(screwX, specBot, 0);
      g.add(spec);
      // lower table + grip
      g.add(mesh(new (P.THREE.BoxGeometry)(0.1, 0.014, 0.09), M.paint('#27405a'), screwX, base.topY + 0.146, 0));
      var gripB = G();
      gripB.name = 'gripBottom';
      gripB.add(mesh(new (P.THREE.BoxGeometry)(0.03, 0.004, 0.024), M.steel(), 0, 0.012, 0));
      gripB.add(mesh(new (P.THREE.BoxGeometry)(0.026, 0.024, 0.02), M.darkSteel(), 0, 0.026, 0));
      gripB.position.set(screwX, base.topY + 0.153, 0);
      g.add(gripB);
      screwOn(g, screwX - 0.03, base.topY + 0.153, 0.03, 0.004, 0.003, true);
      screwOn(g, screwX + 0.03, base.topY + 0.153, -0.03, 0.004, 0.003, true);
      // handwheel on the lead screw
      var hw = G();
      hw.name = 'handwheel';
      var rim = mesh(new (P.THREE.TorusGeometry)(0.03, 0.004, 8, 24), M.darkSteel(), 0, 0, 0);
      hw.add(rim);
      for (var sp = 0; sp < 3; sp++) {
        var sa = sp / 3 * TAU;
        hw.add(mesh(new (P.THREE.BoxGeometry)(0.004, 0.056, 0.004), M.darkSteel(), 0, 0, 0)).children;
        var spoke = hw.children[hw.children.length - 1];
        spoke.rotation.x = sa;
        spoke.position.set(0, 0, 0);
        hw.remove(spoke);
        var spoke2 = mesh(new (P.THREE.BoxGeometry)(0.056, 0.004, 0.004), M.darkSteel(), Math.cos(sa) * 0.014, Math.sin(sa) * 0.014, 0);
        spoke2.rotation.z = sa;
        hw.add(spoke2);
      }
      var hubC = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.02, 12), M.brass(), 0, 0, 0);
      hubC.rotation.z = Math.PI / 2;
      hw.add(hubC);
      hw.position.set(screwX - 0.024, base.topY + 0.2, 0);
      hw.rotation.y = Math.PI / 2;
      g.add(hw);
      // readout box with label
      var box = mesh(PT.roundedBox(0.07, 0.03, 0.04, 0.004, 0.001), M.plastic('#23262c', 0.5), -0.09, base.topY, 0.05);
      g.add(box);
      var readout = PT.textPlate(0.05, 0.014, [{ t: 'LOAD 400 N', size: 0.4, color: '#7ee2a0' }], { bg: '#0b1410', w: 256, h: 72 });
      readout.position.set(-0.09, base.topY + 0.024, 0.051);
      g.add(readout);
      PT.mark(g, 'gripTop', 'mechanical', screwX, crossY - 0.076, 0, {});
      PT.mark(g, 'gripBottom', 'mechanical', screwX, specBot + 0.09, 0, {});
      return g;
    }
  });

  /* ================= 32. VIBRATION TABLE ================= */

  R.register({
    id: 'vibration-table', name: 'Vibration table', category: 'mechanics',
    description: 'Shaker platform on four real coil springs with guide posts, top-hat bushings, eccentric drive box and control knob.',
    tags: ['mechanics', 'oscillations', 'shm'],
    connectors: [{ id: 'mount', name: 'Table top mount', kind: 'mechanical' }],
    params: [{ key: 'frequency', label: 'Frequency', type: 'number', min: 0.5, max: 30, step: 0.5, default: 5, unit: 'Hz' },
             { key: 'amplitude', label: 'Amplitude', type: 'number', min: 0, max: 0.01, step: 0.0005, default: 0.003, unit: 'm' }],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.3, 0.05, 0.22, 0.012, 0.002), M.paint('#27405a'), 0, 0, 0);
      g.add(base);
      // control panel: knob + rocker + label on the front face
      var knob = PT.knob(0.009, 0.011, '#d8d4c8');
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.075, 0.024, 0.112);
      g.add(knob);
      g.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.008, 0.004), M.plastic('#c0392b', 0.5), 0.105, 0.024, 0.111));
      var lbl = PT.textPlate(0.06, 0.012, [{ t: 'FREQ  Hz', size: 0.5 }], { bg: '#d8d4c8', w: 256, h: 48 });
      lbl.position.set(0.03, 0.024, 0.1112);
      g.add(lbl);
      // guide posts through the table corners
      var postX = [-0.115, 0.115], postZ = [-0.07, 0.07];
      for (var px = 0; px < 2; px++) {
        for (var pz = 0; pz < 2; pz++) {
          post(g, postX[px], postZ[pz], 0.05, 0.19, 0.005);
        }
      }
      // four real coil springs
      for (var s = 0; s < 4; s++) {
        var sx = postX[s % 2], sz = postZ[Math.floor(s / 2)];
        var coil = mesh(PT.spring(0.0135, 0.125, 12, 0.0015), M.steel(), sx, 0.056, sz);
        coil.name = 'spring' + s;
        g.add(coil);
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.018, 0.018, 0.004, 14), M.darkSteel(), sx, 0.183, sz));
      }
      // table top (moving group)
      var table = G();
      table.name = 'table';
      table.add(mesh(PT.roundedBox(0.27, 0.012, 0.19, 0.01, 0.0015), M.paint('#c9622f'), 0, 0, 0));
      for (var b2 = 0; b2 < 4; b2++) {
        var bx2 = postX[b2 % 2], bz2 = postZ[Math.floor(b2 / 2)];
        table.add(mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.008, 12), M.darkSteel(), bx2, -0.004, bz2));
      }
      table.add(mesh(new (P.THREE.CylinderGeometry)(0.014, 0.014, 0.004, 6), M.steel(), 0, 0.008, 0));
      table.position.set(0, 0.192, 0);
      g.add(table);
      // cap nuts on the post tops
      for (var cN = 0; cN < 4; cN++) {
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.005, 6), M.brass(), postX[cN % 2], 0.2425, postZ[Math.floor(cN / 2)]));
      }
      PT.mark(g, 'mount', 'mechanical', 0, 0.204, 0, {});
      return g;
    }
  });

  /* ================= 33. ROTATING PLATFORM ================= */

  R.register({
    id: 'rotating-platform', name: 'Rotating platform', category: 'mechanics',
    description: 'Hand-spun rotational dynamics platform: bearing hub, knurled drive ring, grooved disc with index line and levelling feet.',
    tags: ['mechanics', 'rotation', 'angular momentum'],
    connectors: [{ id: 'axle', name: 'Hub axle top', kind: 'mechanical' }],
    params: [{ key: 'radius', label: 'Platform radius', type: 'number', min: 0.1, max: 0.16, step: 0.005, default: 0.15, unit: 'm' },
             { key: 'spinRate', label: 'Spin rate', type: 'number', min: 0, max: 10, step: 0.5, default: 2, unit: 'rad/s' }],
    sim: null,
    create: function (o) {
      var g = G();
      var r = (o && o.radius) || 0.15;
      // three feet + base + hub
      for (var f = 0; f < 3; f++) {
        var fa = f / 3 * TAU;
        var ft = PT.foot(0.012);
        ft.position.set(Math.cos(fa) * 0.1, 0, Math.sin(fa) * 0.1);
        g.add(ft);
      }
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.13, 0.14, 0.018, 36), M.paint('#27405a'), 0, 0.0108 + 0.009, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.028, 0.028, 0.02, 18), M.darkSteel(), 0, 0.0288 + 0.01, 0));
      // platform disc (moving) with grooves + index line
      var plat = G();
      plat.name = 'platform';
      plat.add(mesh(new (P.THREE.CylinderGeometry)(r, r, 0.011, 48), M.plastic('#d8d4c8', 0.45), 0, 0, 0));
      plat.add(mesh(new (P.THREE.TorusGeometry)(r * 0.72, 0.001, 6, 44), M.darkSteel(), 0, 0.0059, 0));
      plat.add(mesh(new (P.THREE.TorusGeometry)(r * 0.42, 0.001, 6, 36), M.darkSteel(), 0, 0.0059, 0));
      plat.add(mesh(new (P.THREE.BoxGeometry)(r * 1.6, 0.0012, 0.008), M.paint('#c0392b'), 0, 0.006, 0));
      plat.position.set(0, 0.0488 + 0.0055, 0);
      g.add(plat);
      // knurled drive ring around the hub (moving)
      var spinRing = mesh(new (P.THREE.CylinderGeometry)(0.036, 0.036, 0.014, 26), M.plastic('#17181c', 0.6), 0, 0.0288 + 0.01, 0);
      spinRing.name = 'spinRing';
      g.add(spinRing);
      for (var k = 0; k < 16; k++) {
        var ka = k / 16 * TAU;
        spinRing.add(mesh(new (P.THREE.BoxGeometry)(0.002, 0.012, 0.002), M.plastic('#3a3d44', 0.6), Math.cos(ka) * 0.0362, 0, Math.sin(ka) * 0.0362));
      }
      // speed sticker on the base edge
      var st = TX.sticker('MAX 3 rev/s', '#f7d31e', '#141414');
      var stPlate = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.018), mapMat(st, M.paint('#f7d31e'), 0.5), 0.1, 0.0198, 0.075);
      stPlate.rotation.x = -Math.PI / 2;
      stPlate.rotation.z = -0.65;
      g.add(stPlate);
      PT.mark(g, 'axle', 'mechanical', 0, 0.0543 + 0.006, 0, {});
      return g;
    }
  });

  /* ================= 34. GYROSCOPE ================= */

  R.register({
    id: 'gyroscope', name: 'Gyroscope on pedestal', category: 'mechanics',
    description: 'Classic gyroscope: rotor and frame on a tilted axle precessing in a pedestal cup, with pull-cord spool on the axle top.',
    tags: ['mechanics', 'rotation', 'angular momentum'],
    connectors: [{ id: 'axle', name: 'Axle top (spool)', kind: 'mechanical' }],
    params: [{ key: 'spinRate', label: 'Rotor spin', type: 'number', min: 0, max: 60, step: 1, default: 25, unit: 'rad/s' },
             { key: 'tilt', label: 'Axle tilt', type: 'number', min: 10, max: 40, step: 1, default: 34, unit: 'deg' }],
    sim: null,
    create: function (o) {
      var g = G();
      var tilt = ((o && o.tilt) || 34) * Math.PI / 180;
      // pedestal: base + stem + cup
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.085, 0.095, 0.012, 32), M.paint('#27405a'), 0, 0.006, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.012, 0.016, 0.03, 16), M.brass(), 0, 0.012 + 0.015, 0));
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.01, 0.008, 0.004, 14), M.plastic('#17181c', 0.8), 0, 0.044, 0));
      // gyroscope built along local +Y, then tilted so the tip sits in the cup
      var gyro = G();
      gyro.name = 'gyro';
      var frame = mesh(new (P.THREE.TorusGeometry)(0.048, 0.006, 10, 36), M.paint('#c9622f'), 0, 0.075, 0);
      frame.rotation.x = Math.PI / 2;
      frame.name = 'frame';
      gyro.add(frame);
      var rotor = mesh(new (P.THREE.CylinderGeometry)(0.04, 0.04, 0.018, 36), M.brass(), 0, 0.075, 0);
      rotor.name = 'rotor';
      gyro.add(rotor);
      gyro.add(mesh(new (P.THREE.TorusGeometry)(0.028, 0.0035, 8, 28), M.darkSteel(), 0, 0.075, 0)).children;
      var inner = gyro.children[gyro.children.length - 1];
      inner.rotation.x = Math.PI / 2;
      // axle + spool + tip
      gyro.add(mesh(new (P.THREE.CylinderGeometry)(0.0028, 0.0028, 0.15, 10), M.steel(), 0, 0.075, 0));
      var spool = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.011, 0.012, 18), M.plastic('#17181c', 0.55), 0, 0.142, 0);
      spool.name = 'spool';
      gyro.add(spool);
      gyro.add(mesh(new (P.THREE.CylinderGeometry)(0.0115, 0.0115, 0.002, 18, 1, true), M.darkSteel(), 0, 0.146, 0));
      var tip = mesh(new (P.THREE.ConeGeometry)(0.003, 0.008, 8), M.steel(), 0, 0.004, 0);
      tip.rotation.x = Math.PI;
      gyro.add(tip);
      gyro.position.set(0, 0.046, 0);
      gyro.rotation.z = -tilt;
      g.add(gyro);
      // pull cord hanging from the spool groove
      var cordDir = Math.sin(tilt), cordY = 0.046 + 0.142 * Math.cos(tilt);
      g.add(PT.lead(v3(cordDir * 0.142, cordY, 0), v3(cordDir * 0.142 + 0.05, cordY - 0.035, 0.01), 0.0008, M.plastic('#d8d2c0', 0.8)));
      PT.mark(g, 'axle', 'mechanical', cordDir * 0.142, cordY + 0.008, 0, {});
      return g;
    }
  });

  /* ================= 35. CENTRIFUGE ================= */

  R.register({
    id: 'centrifuge', name: 'Hand centrifuge', category: 'mechanics',
    description: 'Whirling-arm hand centrifuge: lathe base, four angled tube sleeves with glass sample vials, rotating head and crank handle.',
    tags: ['mechanics', 'rotation', 'circular motion'],
    connectors: [],
    params: [{ key: 'spinRate', label: 'Crank rate', type: 'number', min: 0, max: 8, step: 0.5, default: 3, unit: 'rev/s' }],
    sim: null,
    create: function () {
      var g = G();
      // three feet + lathe base + column
      for (var f = 0; f < 3; f++) {
        var fa = f / 3 * TAU + 0.5;
        var ft = PT.foot(0.011);
        ft.position.set(Math.cos(fa) * 0.075, 0, Math.sin(fa) * 0.075);
        g.add(ft);
      }
      var basePts = [v2(0.012, 0), v2(0.08, 0), v2(0.085, 0.012), v2(0.05, 0.05), v2(0.018, 0.058)];
      g.add(mesh(new (P.THREE.LatheGeometry)(basePts, 30), M.paint('#27405a'), 0, 0.01, 0));
      post(g, 0, 0, 0.066, 0.055, 0.011);
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.015, 0.015, 0.005, 14), M.brass(), 0, 0.121, 0));
      // rotating head (moving group)
      var rotor = G();
      rotor.name = 'rotor';
      rotor.add(mesh(new (P.THREE.CylinderGeometry)(0.072, 0.078, 0.016, 32), M.paint('#c9622f'), 0, 0, 0));
      rotor.add(mesh(new (P.THREE.CylinderGeometry)(0.02, 0.072, 0.014, 32), M.paint('#c9622f'), 0, 0.015, 0));
      for (var t = 0; t < 4; t++) {
        var ta = t / 4 * TAU;
        var tx = Math.cos(ta) * 0.045, tz = Math.sin(ta) * 0.045;
        var tube = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.05, 14), M.darkSteel(), tx, 0.02, tz);
        tube.name = 'tube' + t;
        // tilt outward from the axis
        if (t === 0) tube.rotation.z = -0.55;
        else if (t === 2) tube.rotation.z = 0.55;
        else if (t === 1) tube.rotation.x = 0.55;
        else tube.rotation.x = -0.55;
        rotor.add(tube);
        var vial = mesh(new (P.THREE.CylinderGeometry)(0.0055, 0.0055, 0.048, 12), M.glass('#dfeef2'), tx, 0.028, tz);
        vial.name = 'vial' + t;
        if (t === 0) vial.rotation.z = -0.55;
        else if (t === 2) vial.rotation.z = 0.55;
        else if (t === 1) vial.rotation.x = 0.55;
        else vial.rotation.x = -0.55;
        rotor.add(vial);
        vial.add(mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.014, 10), M.water(), 0, -0.012, 0));
        rotor.add(mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.004, 6), M.brass(), tx * 1.3, 0.012, tz * 1.3));
      }
      rotor.position.set(0, 0.126, 0);
      g.add(rotor);
      // crank: vertical shaft + arm + knob
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.0035, 0.0035, 0.045, 8), M.steel(), 0, 0.15, 0));
      var crank = G();
      crank.name = 'crank';
      crank.add(mesh(new (P.THREE.BoxGeometry)(0.05, 0.006, 0.005), M.steel(), 0.025, 0, 0));
      var kn = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.018, 12), M.plastic('#17181c', 0.55), 0.05, -0.012, 0);
      crank.add(kn);
      crank.position.set(0, 0.175, 0);
      g.add(crank);
      return g;
    }
  });

  /* ================= 36. PROJECTILE LAUNCHER ================= */

  R.register({
    id: 'projectile-launcher', name: 'Projectile launcher', category: 'mechanics',
    description: 'Ballistic bench launcher: C-clamp mount, pivoting barrel with compression spring and plunger, brass ball, protractor quadrant and trigger.',
    tags: ['mechanics', 'projectiles', 'motion'],
    connectors: [{ id: 'muzzle', name: 'Muzzle exit point', kind: 'mechanical' }],
    params: [{ key: 'angle', label: 'Launch angle', type: 'number', min: 0, max: 70, step: 1, default: 30, unit: 'deg' },
             { key: 'speed', label: 'Launch speed', type: 'number', min: 0.5, max: 6, step: 0.1, default: 3, unit: 'm/s' }],
    sim: null,
    create: function (o) {
      var g = G();
      var ang = ((o && o.angle) || 30) * Math.PI / 180;
      // C-clamp base
      g.add(mesh(new (P.THREE.BoxGeometry)(0.11, 0.014, 0.07), M.paint('#27405a'), -0.02, 0.007, 0));
      g.add(mesh(new (P.THREE.BoxGeometry)(0.014, 0.05, 0.07), M.paint('#27405a'), -0.065, 0.039, 0));
      var clampScrew = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.005, 0.05, 10), M.steel(), 0.012, 0.039, 0);
      clampScrew.rotation.z = Math.PI / 2;
      clampScrew.name = 'clampScrew';
      g.add(clampScrew);
      g.add(mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.006, 12), M.rubber('#17181c'), -0.01, 0.039, 0)).children;
      var pad = g.children[g.children.length - 1];
      pad.rotation.z = Math.PI / 2;
      var tHandle = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.05, 10), M.steel(), 0.042, 0.039, 0);
      tHandle.rotation.x = Math.PI / 2;
      g.add(tHandle);
      // pivot tower + protractor quadrant
      g.add(mesh(new (P.THREE.BoxGeometry)(0.024, 0.05, 0.05), M.paint('#27405a'), 0.0, 0.05, 0));
      var protTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#20242c';
        var cx = 6, cy = h - 6, r = w * 0.88;
        for (var i = 0; i <= 70; i += 5) {
          var a = i * Math.PI / 180;
          ctx.lineWidth = i % 15 === 0 ? 2.4 : 1.2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r, cy - Math.sin(a) * r);
          ctx.lineTo(cx + Math.cos(a) * (r - (i % 15 === 0 ? w * 0.11 : w * 0.05)), cy - Math.sin(a) * (r - (i % 15 === 0 ? w * 0.11 : w * 0.05)));
          ctx.stroke();
        }
      }, { w: 256, h: 256, key: 'launcher-protractor' });
      var prot = mesh(new (P.THREE.PlaneGeometry)(0.07, 0.07), mapMat(protTex, M.plastic('#f4f2ea', 0.6), 0.6), 0.006, 0.086, 0.027);
      g.add(prot);
      // barrel (moving group) elevated at the launch angle
      var barrel = G();
      barrel.name = 'barrel';
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.016, 0.016, 0.2, 18), M.paint('#31415a'), 0.1, 0, 0);
      tube.rotation.z = Math.PI / 2;
      barrel.add(tube);
      var muzzRing = mesh(new (P.THREE.TorusGeometry)(0.017, 0.002, 8, 18), M.brass(), 0.2, 0, 0);
      muzzRing.rotation.y = Math.PI / 2;
      barrel.add(muzzRing);
      var rearCap = mesh(new (P.THREE.CylinderGeometry)(0.018, 0.018, 0.014, 18), M.darkSteel(), -0.006, 0, 0);
      rearCap.rotation.z = Math.PI / 2;
      barrel.add(rearCap);
      var coil = mesh(PT.spring(0.011, 0.13, 18, 0.0014), M.steel(), 0.055, 0, 0);
      coil.rotation.z = -Math.PI / 2;
      coil.name = 'barrelSpring';
      barrel.add(coil);
      var plRod = mesh(new (P.THREE.CylinderGeometry)(0.0032, 0.0032, 0.06, 8), M.steel(), -0.036, 0, 0);
      plRod.rotation.z = Math.PI / 2;
      barrel.add(plRod);
      var plKnob = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.008, 16), M.plastic('#c0392b', 0.45), -0.068, 0, 0);
      plKnob.rotation.z = Math.PI / 2;
      plKnob.name = 'plunger';
      barrel.add(plKnob);
      var ball = mesh(new (P.THREE.SphereGeometry)(0.013, 18, 14), M.brass(), 0.185, 0, 0);
      ball.name = 'ball';
      barrel.add(ball);
      barrel.add(mesh(new (P.THREE.BoxGeometry)(0.002, 0.014, 0.002), M.paint('#f0d24f'), 0.012, 0.019, 0));
      barrel.position.set(0, 0.052, 0);
      barrel.rotation.z = ang;
      g.add(barrel);
      // trigger + elevation lock knob
      var trig = mesh(new (P.THREE.BoxGeometry)(0.006, 0.026, 0.004), M.brass(), 0.014, 0.072, 0.028);
      trig.rotation.x = 0.5;
      trig.name = 'trigger';
      g.add(trig);
      var elKnob = PT.knob(0.007, 0.009, '#d8d4c8');
      elKnob.rotation.z = Math.PI / 2;
      elKnob.position.set(-0.014, 0.052, 0.024);
      g.add(elKnob);
      var mx = 0.185 * Math.cos(ang), my = 0.052 + 0.185 * Math.sin(ang);
      PT.mark(g, 'muzzle', 'mechanical', mx, my, 0, {});
      return g;
    }
  });

})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
