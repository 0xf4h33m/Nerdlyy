/* Nerdlyy Physics Playground — Laboratory instrument factories.
   Bench equipment with live canvas screens: displays are driven by the
   circuit solver through engine callbacks (userData.live = {update()}).
   All screens degrade to static emissive panels in Node (no DOM). */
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

  /* Bench-case builder: housing + front bezel + feet + carrying handle. */
  function benchCase(w, h, d, opts) {
    opts = opts || {};
    var g = G();
    var body = mesh(PT.roundedBox(w, h, d, 0.006, 0.002), M.plastic(opts.color || '#c8ccd2', 0.45), 0, 0, 0);
    g.add(body);
    // front bezel (slightly recessed dark panel)
    var bezel = mesh(PT.roundedBox(w * 0.92, h * 0.72, 0.004, 0.004, 0.001), M.plastic('#23262c', 0.55), 0, h * 0.56, d / 2 - 0.0005);
    g.add(bezel);
    // feet
    [[-w / 2 + 0.015, d / 2 - 0.015], [w / 2 - 0.015, d / 2 - 0.015], [-w / 2 + 0.015, -d / 2 + 0.015], [w / 2 - 0.015, -d / 2 + 0.015]].forEach(function (p) {
      var f = PT.foot(0.006);
      f.position.set(p[0], 0, p[1]);
      g.add(f);
    });
    // tilt bale (back)
    var bale = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, w * 0.8, 10), M.plastic('#8a9099', 0.5), 0, h * 0.35, -d / 2 - 0.004);
    bale.rotation.z = Math.PI / 2;
    g.add(bale);
    return g;
  }

  /* ---------- Digital bench power supply ---------- */
  R.register({
    id: 'psu-bench', name: 'DC bench power supply', category: 'instruments',
    description: '0–30 V / 0–5 A regulated supply: dual LCD readouts, coarse/fine knobs, output switch, binding posts.',
    tags: ['instrument', 'power', 'source'],
    connectors: [
      { id: 'plus', name: 'Output + (red post)', polarity: '+' },
      { id: 'minus', name: 'Output − (black post)', polarity: '-' },
      { id: 'gnd', name: 'Earth (green post)' }
    ],
    params: [
      { key: 'voltage', label: 'Set voltage', type: 'number', min: 0, max: 30, step: 0.1, default: 12, unit: 'V' },
      { key: 'currentLimit', label: 'Current limit', type: 'number', min: 0.01, max: 5, step: 0.01, default: 3, unit: 'A' },
      { key: 'enabled', label: 'Output enabled', type: 'toggle', default: true }
    ],
    sim: { type: 'voltage-source', vParam: 'voltage', rParam: 'internalResistance', enableParam: 'enabled', iMaxParam: 'currentLimit', meter: 'ammeter' },
    create: function () {
      var g = benchCase(0.24, 0.13, 0.3, { color: '#d8dbe0' });
      // displays
      var lcdV = TX.lcd().init();
      if (lcdV) {
        var t1 = new (P.THREE.CanvasTexture)(lcdV.canvas);
        t1.colorSpace = P.THREE.SRGBColorSpace;
        var m1 = mesh(new (P.THREE.PlaneGeometry)(0.062, 0.02), new (P.THREE.MeshBasicMaterial)({ map: t1, toneMapped: false }), -0.055, 0.098, 0.1502);
        g.add(m1);
        g.userData.liveV = { tex: t1, lcd: lcdV, last: null, draw: function (v, unit, hdr) {
          var c = lcdV.draw(v.toFixed(2), unit, hdr, '#5dffa0');
          if (c) t1.needsUpdate = true;
        } };
        g.userData.liveV.draw(12, 'V', 'VOLTAGE');
      }
      var lcdA = TX.lcd().init();
      if (lcdA) {
        var t2 = new (P.THREE.CanvasTexture)(lcdA.canvas);
        t2.colorSpace = P.THREE.SRGBColorSpace;
        var m2 = mesh(new (P.THREE.PlaneGeometry)(0.062, 0.02), new (P.THREE.MeshBasicMaterial)({ map: t2, toneMapped: false }), 0.045, 0.098, 0.1502);
        g.add(m2);
        g.userData.liveA = { tex: t2, lcd: lcdA, last: null, draw: function (v, unit, hdr) {
          var c = lcdA.draw(v.toFixed(3), unit, hdr, '#5dc8ff');
          if (c) t2.needsUpdate = true;
        } };
        g.userData.liveA.draw(0, 'A', 'CURRENT');
      }
      // knobs
      var kV = PT.knob(0.017, 0.012, '#f2f2f2');
      kV.position.set(-0.075, 0.062, 0.15);
      g.add(kV);
      var kA = PT.knob(0.017, 0.012, '#f2f2f2');
      kA.position.set(0.06, 0.062, 0.15);
      g.add(kA);
      // output switch
      var sw = mesh(PT.roundedBox(0.02, 0.008, 0.012, 0.001, 0.0005), M.plastic('#c0392b', 0.4), 0, 0.07, 0.15);
      sw.name = 'outputSwitch';
      g.add(sw);
      // terminals: red/black/green posts on front bottom
      var postR = PT.bindingPost('#c0392b');
      postR.position.set(-0.08, 0.028, 0.15);
      g.add(postR);
      var postB = PT.bindingPost('#17181c');
      postB.position.set(-0.04, 0.028, 0.15);
      g.add(postB);
      var postG = PT.bindingPost('#2e8b57');
      postG.position.set(0, 0.028, 0.15);
      g.add(postG);
      var brand = PT.textPlate(0.06, 0.016, [{ t: 'NERDLYY 30V-5A', size: 0.42, color: '#20242c' }], { bg: '#d8dbe0' });
      brand.position.set(0.075, 0.05, 0.1503);
      g.add(brand);
      // warning sticker
      var warn = PT.textPlate(0.03, 0.012, [{ t: 'HIGH V', size: 0.5, color: '#141414' }], { bg: '#f7d31e' });
      warn.position.set(0.1, 0.098, 0.1503);
      g.add(warn);
      PT.mark(g, 'plus', 'electrical', -0.08, 0.065, 0.15, { polarity: '+', color: '#d64a3f', size: 0.004 });
      PT.mark(g, 'minus', 'electrical', -0.04, 0.065, 0.15, { polarity: '-', color: '#3f7fd6', size: 0.004 });
      PT.mark(g, 'gnd', 'electrical', 0, 0.065, 0.15, { color: '#57a86b', size: 0.004 });
      return g;
    }
  });

  /* ---------- Digital oscilloscope ---------- */
  R.register({
    id: 'oscilloscope-digital', name: 'Digital oscilloscope', category: 'instruments',
    description: '2-channel DSO: live phosphor display (driven by probe history), knobs, BNC inputs, probe compensate post.',
    tags: ['instrument', 'measurement', 'waveform'],
    connectors: [
      { id: 'ch1', name: 'CH1 BNC input' },
      { id: 'ch2', name: 'CH2 BNC input' }
    ],
    params: [
      { key: 'timebase', label: 'Timebase (s/div)', type: 'number', min: 1e-5, max: 1, step: 1e-5, default: 1e-3, unit: 's' },
      { key: 'ch1Scale', label: 'CH1 scale (V/div)', type: 'number', min: 0.01, max: 20, step: 0.01, default: 2, unit: 'V' },
      { key: 'ch2Scale', label: 'CH2 scale (V/div)', type: 'number', min: 0.01, max: 20, step: 0.01, default: 2, unit: 'V' }
    ],
    sim: null,
    create: function () {
      var g = benchCase(0.28, 0.14, 0.24, { color: '#e8e9ec' });
      // screen (live)
      var THREE = P.THREE;
      var screenMesh;
      if (typeof document !== 'undefined') {
        var canvas = document.createElement('canvas');
        canvas.width = 640; canvas.height = 400;
        var ctx = canvas.getContext('2d');
        var tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        screenMesh.position.set(-0.045, 0.082, 0.1201);
        g.add(screenMesh);
        g.userData.scope = {
          canvas: canvas, ctx: ctx, tex: tex,
          draw: function (channels) {
            var w = canvas.width, h = canvas.height, c = ctx;
            c.fillStyle = '#061008'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(70,160,110,0.25)'; c.lineWidth = 1;
            for (var x = 0; x <= 10; x++) { c.beginPath(); c.moveTo(x * w / 10, 0); c.lineTo(x * w / 10, h); c.stroke(); }
            for (var y = 0; y <= 8; y++) { c.beginPath(); c.moveTo(0, y * h / 8); c.lineTo(w, y * h / 8); c.stroke(); }
            c.strokeStyle = 'rgba(120,220,160,0.5)';
            c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
            c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
            var cols = ['#5dffa0', '#ffd21f'];
            for (var ch = 0; ch < channels.length && ch < 2; ch++) {
              var pts = channels[ch];
              if (!pts || !pts.length) continue;
              c.strokeStyle = cols[ch]; c.lineWidth = 2.4;
              c.shadowColor = cols[ch]; c.shadowBlur = 6;
              c.beginPath();
              for (var i = 0; i < pts.length; i++) {
                var px = pts[i].x * w, py = (1 - pts[i].y) * h;
                if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
              }
              c.stroke();
              c.shadowBlur = 0;
            }
            tex.needsUpdate = true;
          }
        };
        g.userData.scope.draw([]);
      } else {
        screenMesh = mesh(new (P.THREE.PlaneGeometry)(0.13, 0.08), M.emissive('#0f2a1a', 0.5), -0.045, 0.082, 0.1201);
        screenMesh.userData.screen = true;
        g.add(screenMesh);
      }
      // knobs (4)
      var labels = ['S/DIV', 'CH1', 'CH2', 'TRIG'];
      for (var i = 0; i < 4; i++) {
        var k = PT.knob(0.014, 0.01, '#f2f2f2');
        k.position.set(0.085, 0.1 - i * 0.024, 0.1202);
        g.add(k);
        var l = PT.textPlate(0.02, 0.008, [{ t: labels[i], size: 0.55, color: '#e8e9ec' }], { bg: '#23262c', w: 96, h: 48 });
        l.position.set(0.116, 0.1 - i * 0.024, 0.1205);
        g.add(l);
      }
      // BNC connectors
      function bnc(x, y) {
        var outer = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.012, 14), M.metal('#b7bcc4', 0.3), x, y, 0.122);
        outer.rotation.x = Math.PI / 2;
        var pin = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, 0.008, 8), M.silver(), x, y, 0.128);
        pin.rotation.x = Math.PI / 2;
        g.add(outer, pin);
      }
      bnc(0.045, 0.05); bnc(0.085, 0.05);
      PT.mark(g, 'ch1', 'electrical', 0.045, 0.05, 0.135, { size: 0.004 });
      PT.mark(g, 'ch2', 'electrical', 0.085, 0.05, 0.135, { size: 0.004 });
      var lbl1 = PT.textPlate(0.018, 0.007, [{ t: 'CH1', size: 0.55, color: '#e8e9ec' }], { bg: '#23262c', w: 96, h: 48 });
      lbl1.position.set(0.045, 0.032, 0.1205);
      g.add(lbl1);
      var lbl2 = PT.textPlate(0.018, 0.007, [{ t: 'CH2', size: 0.55, color: '#e8e9ec' }], { bg: '#23262c', w: 96, h: 48 });
      lbl2.position.set(0.085, 0.032, 0.1205);
      g.add(lbl2);
      return g;
    }
  });

  /* ---------- Digital multimeter ---------- */
  R.register({
    id: 'multimeter-digital', name: 'Digital multimeter', category: 'instruments',
    description: 'Handheld DMM: mode dial, 3.5-digit LCD, banana jacks (V/A/COM). Measures across its leads when wired.',
    tags: ['instrument', 'measurement'],
    connectors: [
      { id: 'v', name: 'V/Ω jack (red)' }, { id: 'com', name: 'COM jack (black)', polarity: '-' }
    ],
    params: [
      { key: 'mode', label: 'Mode', type: 'select', default: 'V', options: [{ value: 'V', label: 'Volts DC' }, { value: 'A', label: 'Amps DC' }, { value: 'ohm', label: 'Ohms' }] }
    ],
    sim: { type: 'meter', modeParam: 'mode' },
    create: function () {
      var g = G();
      var body = mesh(PT.roundedBox(0.085, 0.16, 0.038, 0.01, 0.003), M.plastic('#e8b23a', 0.45), 0, 0.08, 0);
      g.add(body);
      var holster = mesh(PT.roundedBox(0.093, 0.152, 0.044, 0.012, 0.004), M.plastic('#3a3f46', 0.55), 0, 0.078, 0);
      g.add(holster);
      // LCD
      var lcd = TX.lcd().init();
      if (lcd) {
        var tex = new (P.THREE.CanvasTexture)(lcd.canvas);
        tex.colorSpace = P.THREE.SRGBColorSpace;
        var scr = mesh(new (P.THREE.PlaneGeometry)(0.056, 0.018), new (P.THREE.MeshBasicMaterial)({ map: tex, toneMapped: false }), 0, 0.125, 0.0193);
        g.add(scr);
        g.userData.liveDisplay = { tex: tex, lcd: lcd, last: null, draw: function (text, unit, hdr) {
          var c = lcd.draw(text, unit, hdr, '#5dffa0');
          if (c) tex.needsUpdate = true;
        } };
        g.userData.liveDisplay.draw('0.00', 'V', 'DC');
      } else {
        var scr2 = mesh(new (P.THREE.PlaneGeometry)(0.056, 0.018), M.emissive('#0f2a1a', 0.5), 0, 0.125, 0.0193);
        g.add(scr2);
      }
      // dial
      var dialTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#23262c'; ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#e8e9ec'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.32, 0, 6.284); ctx.stroke();
        ctx.fillStyle = '#e8e9ec';
        ctx.font = '700 ' + (h * 0.14) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('V', w * 0.18, h * 0.3);
        ctx.fillText('Ω', w * 0.82, h * 0.3);
        ctx.fillText('A', w * 0.5, h * 0.82);
      }, { w: 128, h: 128, key: 'dmm-dial' });
      var dialMat = dialTex ? new (P.THREE.MeshStandardMaterial)({ map: dialTex, roughness: 0.5 }) : M.plastic('#23262c', 0.5);
      var dial = mesh(new (P.THREE.CylinderGeometry)(0.016, 0.016, 0.004, 20), dialMat, 0, 0.085, 0.0192);
      dial.rotation.x = Math.PI / 2;
      g.add(dial);
      var sel = mesh(new (P.THREE.BoxGeometry)(0.003, 0.002, 0.014), M.emissive('#f2f2f2', 0.2), 0, 0.088, 0.025);
      sel.name = 'dialSelector';
      g.add(sel);
      // jacks
      var jV = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, 0.008, 12), M.plastic('#c0392b', 0.4), 0.02, 0.03, 0.018);
      g.add(jV);
      var jC = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, 0.008, 12), M.plastic('#17181c', 0.4), -0.02, 0.03, 0.018);
      g.add(jC);
      PT.mark(g, 'v', 'electrical', 0.02, 0.036, 0.018, { color: '#d64a3f', size: 0.004 });
      PT.mark(g, 'com', 'electrical', -0.02, 0.036, 0.018, { polarity: '-', color: '#3f7fd6', size: 0.004 });
      // test leads plugged in (visual)
      var leadV = PT.crocClip('#c0392b', 0);
      leadV.position.set(0.055, 0.02, -0.01);
      leadV.rotation.z = -0.9;
      g.add(leadV);
      var curve = new (P.THREE.QuadraticBezierCurve3)(new (P.THREE.Vector3)(0.02, 0.03, 0.018), new (P.THREE.Vector3)(0.06, -0.005, -0.01), new (P.THREE.Vector3)(0.075, 0.03, -0.014));
      g.add(mesh(new (P.THREE.TubeGeometry)(curve, 16, 0.001, 6, false), M.rubber('#c0392b')));
      return g;
    }
  });

  /* ---------- Analog multimeter (AVO style) ---------- */
  R.register({
    id: 'multimeter-analog', name: 'Analog multimeter', category: 'instruments',
    description: 'Classic analog AVO: mirrored scale arc, needle, range rotary, 4mm sockets.',
    tags: ['instrument', 'measurement'],
    connectors: [
      { id: 'plus', name: '+ jack', polarity: '+' }, { id: 'minus', name: '− jack', polarity: '-' }
    ],
    params: [],
    sim: { type: 'meter', modeParam: null },
    create: function () {
      var g = G();
      var body = mesh(PT.roundedBox(0.12, 0.15, 0.05, 0.008, 0.003), M.plastic('#1b1d22', 0.5), 0, 0.075, 0);
      g.add(body);
      // scale plate with arc texture
      var scaleTex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f4f2ea'; ctx.fillRect(0, 0, w, h);
        var cx = w / 2, cy = h * 1.15, r = h * 0.95;
        for (var row = 0; row < 3; row++) {
          ctx.strokeStyle = '#22262e'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy, r - row * h * 0.1, Math.PI * 1.14, Math.PI * 1.86); ctx.stroke();
          ctx.fillStyle = '#22262e';
          ctx.font = '600 ' + (h * 0.055) + 'px "Arial",sans-serif';
          ctx.textAlign = 'center';
          var vals = row === 0 ? ['0', '5', '10', '15', '20', '25'] : (row === 1 ? ['0', '100', '200', '300', '400', '500'] : ['0', '1k', '2k', '10k', '50k', '∞']);
          for (var i = 0; i < 6; i++) {
            var a = Math.PI * 1.14 + (Math.PI * 0.72) * i / 5;
            ctx.fillText(vals[i], cx + Math.cos(a) * (r - row * h * 0.1 - h * 0.09), cy + Math.sin(a) * (r - row * h * 0.1 - h * 0.09));
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (r - row * h * 0.1), cy + Math.sin(a) * (r - row * h * 0.1));
            ctx.lineTo(cx + Math.cos(a) * (r - row * h * 0.1 - h * 0.04), cy + Math.sin(a) * (r - row * h * 0.1 - h * 0.04));
            ctx.stroke();
          }
        }
      }, { w: 512, h: 224, key: 'avo-scale' });
      var plate = mesh(new (P.THREE.PlaneGeometry)(0.1, 0.045), scaleTex ? new (P.THREE.MeshStandardMaterial)({ map: scaleTex, roughness: 0.45 }) : M.plastic('#f4f2ea', 0.5), 0, 0.115, 0.0252);
      g.add(plate);
      var needle = mesh(new (P.THREE.BoxGeometry)(0.0012, 0.045, 0.0008), M.paint('#c0392b'), 0, 0.1, 0.026);
      needle.rotation.z = 1.95;
      needle.name = 'needle';
      g.add(needle);
      var needleHub = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.002, 12), M.darkSteel(), 0, 0.092, 0.0262);
      needleHub.rotation.x = Math.PI / 2;
      g.add(needleHub);
      // zero adjust + range selector
      var zero = PT.knob(0.008, 0.007, '#f2f2f2');
      zero.rotation.x = Math.PI / 2;
      zero.position.set(0.04, 0.07, 0.026);
      g.add(zero);
      var range = PT.knob(0.015, 0.01, '#23262c');
      range.rotation.x = Math.PI / 2;
      range.position.set(-0.025, 0.055, 0.026);
      g.add(range);
      // jacks
      [[0.045, '#c0392b', 'plus'], [0.015, '#17181c', 'minus']].forEach(function (j) {
        var jk = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, 0.008, 12), M.plastic(j[1], 0.4), j[0], 0.022, 0.02);
        g.add(jk);
        PT.mark(g, j[2], 'electrical', j[0], 0.028, 0.02, { polarity: j[2] === 'plus' ? '+' : '-', color: j[2] === 'plus' ? '#d64a3f' : '#3f7fd6', size: 0.004 });
      });
      return g;
    }
  });

  /* ---------- Function generator ---------- */
  R.register({
    id: 'function-generator', name: 'Function generator', category: 'instruments',
    description: '1 µHz–5 MHz generator: waveform select buttons, freq/amplitude knobs, BNC output with live waveform thumbnail.',
    tags: ['instrument', 'source', 'ac'],
    connectors: [
      { id: 'out', name: 'Output BNC (tip)' }, { id: 'gnd', name: 'Output ground (shield)' }
    ],
    params: [
      { key: 'waveform', label: 'Waveform', type: 'select', default: 'sine', options: [{ value: 'sine', label: 'Sine' }, { value: 'square', label: 'Square' }, { value: 'triangle', label: 'Triangle' }] },
      { key: 'frequency', label: 'Frequency', type: 'number', min: 0.1, max: 5e6, step: 1, default: 1000, unit: 'Hz' },
      { key: 'amplitude', label: 'Amplitude (peak)', type: 'number', min: 0.01, max: 10, step: 0.01, default: 2, unit: 'V' },
      { key: 'offset', label: 'DC offset', type: 'number', min: -5, max: 5, step: 0.1, default: 0, unit: 'V' },
      { key: 'enabled', label: 'Output enabled', type: 'toggle', default: true }
    ],
    sim: { type: 'ac-source', waveParam: 'waveform', freqParam: 'frequency', ampParam: 'amplitude', offsetParam: 'offset', enableParam: 'enabled' },
    create: function () {
      var g = benchCase(0.22, 0.11, 0.26, { color: '#d8dbe0' });
      // waveform buttons (4)
      var waves = ['~', '⊓', '△', 'SWP'];
      for (var i = 0; i < 4; i++) {
        var b = mesh(PT.roundedBox(0.022, 0.014, 0.008, 0.002, 0.001), M.plastic(i === 0 ? '#2456a8' : '#3a3f46', 0.4), -0.08 + i * 0.026, 0.088, 0.1302);
        b.name = 'waveBtn' + i;
        g.add(b);
        var t = PT.textPlate(0.02, 0.01, [{ t: waves[i], size: 0.6, color: '#f2f2f2' }], { bg: i === 0 ? '#2456a8' : '#3a3f46', w: 64, h: 48 });
        t.position.set(-0.08 + i * 0.026, 0.088, 0.1352);
        g.add(t);
      }
      // knobs
      var kF = PT.knob(0.016, 0.011, '#f2f2f2');
      kF.position.set(0.02, 0.075, 0.13);
      g.add(kF);
      var kA = PT.knob(0.016, 0.011, '#f2f2f2');
      kA.position.set(0.07, 0.075, 0.13);
      g.add(kA);
      var l1 = PT.textPlate(0.026, 0.009, [{ t: 'FREQ', size: 0.55, color: '#e8e9ec' }], { bg: '#23262c', w: 96, h: 40 });
      l1.position.set(0.02, 0.052, 0.1305);
      g.add(l1);
      var l2 = PT.textPlate(0.026, 0.009, [{ t: 'AMPL', size: 0.55, color: '#e8e9ec' }], { bg: '#23262c', w: 96, h: 40 });
      l2.position.set(0.07, 0.052, 0.1305);
      g.add(l2);
      // BNC out
      var outer = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.006, 0.012, 14), M.metal('#b7bcc4', 0.3), -0.02, 0.038, 0.13);
      outer.rotation.x = Math.PI / 2;
      g.add(outer);
      PT.mark(g, 'out', 'electrical', -0.02, 0.038, 0.138, { size: 0.004 });
      var gnd = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.006, 8), M.silver(), -0.034, 0.038, 0.13);
      gnd.rotation.x = Math.PI / 2;
      g.add(gnd);
      PT.mark(g, 'gnd', 'electrical', -0.034, 0.038, 0.136, { polarity: '-', color: '#3f7fd6', size: 0.003 });
      // mini waveform screen (live)
      if (typeof document !== 'undefined') {
        var canvas = document.createElement('canvas');
        canvas.width = 256; canvas.height = 128;
        var ctx = canvas.getContext('2d');
        var tex = new (P.THREE.CanvasTexture)(canvas);
        tex.colorSpace = P.THREE.SRGBColorSpace;
        var scr = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.025), new (P.THREE.MeshBasicMaterial)({ map: tex, toneMapped: false }), -0.06, 0.05, 0.1301);
        g.add(scr);
        g.userData.waveThumb = { canvas: canvas, ctx: ctx, tex: tex, draw: function (waveform, freq) {
          var c = ctx, w = canvas.width, h = canvas.height;
          c.fillStyle = '#0b1410'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#5dffa0'; c.lineWidth = 2.4;
          c.beginPath();
          for (var x = 0; x < w; x++) {
            var t = x / w * 3;
            var v;
            if (waveform === 'square') v = Math.sin(t) >= 0 ? 1 : -1;
            else if (waveform === 'triangle') v = 2 / Math.PI * Math.asin(Math.sin(t));
            else v = Math.sin(t);
            var y = h / 2 - v * h * 0.36;
            if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
          }
          c.stroke();
          tex.needsUpdate = true;
        } };
        g.userData.waveThumb.draw('sine', 1000);
      }
      return g;
    }
  });

  /* ---------- LCR meter ---------- */
  R.register({
    id: 'lcr-meter', name: 'LCR meter', category: 'instruments',
    description: 'Bench LCR bridge for L, C and R measurement with mode buttons and 4-terminal Kelvin input.',
    tags: ['instrument', 'measurement'],
    connectors: [
      { id: 'hi', name: 'Hcur/Hpot (red)', polarity: '+' }, { id: 'lo', name: 'Lcur/Lpot (black)', polarity: '-' }
    ],
    params: [],
    sim: null,
    create: function () {
      var g = benchCase(0.2, 0.1, 0.24, { color: '#e8e9ec' });
      var lcd = TX.lcd().init();
      if (lcd) {
        var tex = new (P.THREE.CanvasTexture)(lcd.canvas);
        tex.colorSpace = P.THREE.SRGBColorSpace;
        var scr = mesh(new (P.THREE.PlaneGeometry)(0.07, 0.024), new (P.THREE.MeshBasicMaterial)({ map: tex, toneMapped: false }), -0.045, 0.075, 0.1201);
        g.add(scr);
        g.userData.liveDisplay = { tex: tex, lcd: lcd, last: null, draw: function (text, unit, hdr) {
          var c = lcd.draw(text, unit, hdr, '#5dffa0');
          if (c) tex.needsUpdate = true;
        } };
        g.userData.liveDisplay.draw('1000.0', 'ohm', 'R');
      }
      var modes = ['L', 'C', 'R', 'ESR'];
      for (var i = 0; i < 4; i++) {
        var b = mesh(PT.roundedBox(0.02, 0.012, 0.006, 0.001, 0.0005), M.plastic(i === 2 ? '#2456a8' : '#3a3f46', 0.4), 0.045 + (i % 2) * 0.026, 0.08 - Math.floor(i / 2) * 0.02, 0.1202);
        g.add(b);
        var t = PT.textPlate(0.018, 0.01, [{ t: modes[i], size: 0.6, color: '#f2f2f2' }], { bg: i === 2 ? '#2456a8' : '#3a3f46', w: 64, h: 48 });
        t.position.set(0.045 + (i % 2) * 0.026, 0.08 - Math.floor(i / 2) * 0.02, 0.1242);
        g.add(t);
      }
      // Kelvin terminals
      [[0.06, '#c0392b', 'hi'], [0.02, '#17181c', 'lo']].forEach(function (j) {
        var post = PT.bindingPost(j[1]);
        post.position.set(j[0], 0.02, 0.12);
        g.add(post);
        PT.mark(g, j[2], 'electrical', j[0], 0.057, 0.12, { polarity: j[2] === 'hi' ? '+' : '-', color: j[2] === 'hi' ? '#d64a3f' : '#3f7fd6', size: 0.004 });
      });
      return g;
    }
  });

  /* ---------- Electronic load ---------- */
  R.register({
    id: 'electronic-load', name: 'Electronic load', category: 'instruments',
    description: 'Programmable DC electronic load: CC/CV/CR modes, current knob, input terminals with heatsink fins.',
    tags: ['instrument', 'load'],
    connectors: [
      { id: 'plus', name: 'Input +', polarity: '+' }, { id: 'minus', name: 'Input −', polarity: '-' }
    ],
    params: [
      { key: 'mode', label: 'Mode', type: 'select', default: 'CC', options: [{ value: 'CC', label: 'Constant current' }, { value: 'CV', label: 'Constant voltage' }, { value: 'CR', label: 'Constant resistance' }] },
      { key: 'setpoint', label: 'Set point (A / V / ohm)', type: 'number', min: 0.01, max: 100, step: 0.01, default: 0.5, unit: '' },
      { key: 'resistance', label: 'Effective resistance (CR mode)', type: 'number', min: 0.1, max: 1000, step: 0.1, default: 10, unit: 'ohm' }
    ],
    sim: { type: 'load', modeParam: 'mode', setParam: 'setpoint', rParam: 'resistance' },
    create: function () {
      var g = benchCase(0.2, 0.11, 0.26, { color: '#c8ccd2' });
      // heatsink fins on top
      for (var i = 0; i < 9; i++) {
        var fin = mesh(new (P.THREE.BoxGeometry)(0.15, 0.014, 0.004), M.aluminium(), 0, 0.117, -0.07 + i * 0.017);
        g.add(fin);
      }
      var lcd = TX.lcd().init();
      if (lcd) {
        var tex = new (P.THREE.CanvasTexture)(lcd.canvas);
        tex.colorSpace = P.THREE.SRGBColorSpace;
        var scr = mesh(new (P.THREE.PlaneGeometry)(0.055, 0.018), new (P.THREE.MeshBasicMaterial)({ map: tex, toneMapped: false }), -0.05, 0.08, 0.1301);
        g.add(scr);
        g.userData.liveDisplay = { tex: tex, lcd: lcd, last: null, draw: function (text, unit, hdr) {
          var c = lcd.draw(text, unit, hdr, '#5dc8ff');
          if (c) tex.needsUpdate = true;
        } };
        g.userData.liveDisplay.draw('0.000', 'A', 'LOAD');
      }
      var k = PT.knob(0.016, 0.011, '#f2f2f2');
      k.position.set(0.05, 0.065, 0.13);
      g.add(k);
      // input posts
      [[-0.06, '#c0392b', 'plus'], [-0.02, '#17181c', 'minus']].forEach(function (j) {
        var post = PT.bindingPost(j[1]);
        post.position.set(j[0], 0.018, 0.13);
        g.add(post);
        PT.mark(g, j[2], 'electrical', j[0], 0.055, 0.13, { polarity: j[2] === 'plus' ? '+' : '-', color: j[2] === 'plus' ? '#d64a3f' : '#3f7fd6', size: 0.004 });
      });
      return g;
    }
  });

  /* ---------- Variable autotransformer (variac) ---------- */
  R.register({
    id: 'variac', name: 'Variable autotransformer', category: 'instruments',
    description: '0–260 V variac with exposed toroidal winding, carbon brush dial and analog output meter.',
    tags: ['instrument', 'ac', 'source'],
    connectors: [
      { id: 'in', name: 'Line input', polarity: null }, { id: 'out', name: 'Variable output', polarity: null }
    ],
    params: [{ key: 'output', label: 'Output setting', type: 'number', min: 0, max: 260, step: 1, default: 110, unit: 'V' }],
    sim: { type: 'ac-source', waveParam: null, freqParam: null, ampParam: 'output', offsetParam: null, fixedWave: 'sine', fixedFreq: 50 },
    create: function () {
      var g = G();
      var box = mesh(PT.roundedBox(0.16, 0.13, 0.14, 0.006, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.065, 0);
      g.add(box);
      // exposed toroid top
      var toroid = mesh(PT.toroidWinding(0.05, 0.0016, 120, 0.006), M.copperWire(), 0, 0.14, 0);
      toroid.rotation.x = Math.PI / 2;
      toroid.name = 'winding';
      g.add(toroid);
      var brush = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.012, 8), M.carbon(), 0.05, 0.15, 0);
      brush.name = 'brush';
      g.add(brush);
      // dial
      var dial = PT.knob(0.02, 0.012, '#23262c');
      dial.position.set(0.05, 0.135, 0.02);
      g.add(dial);
      var scale = TX.dialScale({ min: 0, max: 260, title: 'V out', majors: 4 });
      if (scale) {
        var sp = mesh(new (P.THREE.PlaneGeometry)(0.055, 0.028), new (P.THREE.MeshStandardMaterial)({ map: scale, roughness: 0.5 }), 0.05, 0.1311, 0.062);
        sp.rotation.x = -Math.PI / 2;
        g.add(sp);
      }
      // analog meter window
      var meterTex = TX.dialScale({ min: 0, max: 260, title: 'V', majors: 4 });
      var mp = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.03), meterTex ? new (P.THREE.MeshStandardMaterial)({ map: meterTex, roughness: 0.5 }) : M.plastic('#f4f2ea', 0.5), -0.045, 0.09, 0.0702);
      g.add(mp);
      var needle = mesh(new (P.THREE.BoxGeometry)(0.001, 0.02, 0.0008), M.paint('#c0392b'), -0.045, 0.085, 0.071);
      needle.rotation.z = 2.1;
      needle.name = 'needle';
      g.add(needle);
      // terminals
      var pIn = PT.bindingPost('#17181c');
      pIn.position.set(-0.06, 0.015, 0.07);
      g.add(pIn);
      var pOut = PT.bindingPost('#c0392b');
      pOut.position.set(-0.02, 0.015, 0.07);
      g.add(pOut);
      PT.mark(g, 'in', 'electrical', -0.06, 0.052, 0.07, { size: 0.004 });
      PT.mark(g, 'out', 'electrical', -0.02, 0.052, 0.07, { size: 0.004 });
      return g;
    }
  });

  /* ---------- Circuit breaker panel ---------- */
  R.register({
    id: 'breaker-panel', name: 'Circuit breaker panel', category: 'instruments',
    description: 'Distribution panel with six rocker breakers, bus labels and live trip states.',
    tags: ['equipment', 'protection', 'mains'],
    connectors: [],
    params: [{ key: 'tripped', label: 'Breakers tripped (bitmask 6)', type: 'number', min: 0, max: 63, step: 1, default: 0, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var box = mesh(PT.roundedBox(0.2, 0.26, 0.06, 0.006, 0.003), M.paint('#c8ccd2'), 0, 0.13, 0);
      g.add(box);
      var door = mesh(PT.roundedBox(0.19, 0.25, 0.006, 0.005, 0.002), M.paint('#d8dbe0'), 0, 0.13, 0.032);
      door.rotation.y = 0;
      g.add(door);
      var tripMask = (o && o.tripped) || 0;
      var rows = 3, cols = 2;
      for (var i = 0; i < 6; i++) {
        var x = (i % cols === 0 ? -0.035 : 0.035);
        var y = 0.19 - Math.floor(i / cols) * 0.07;
        var tripped = (tripMask & (1 << i)) !== 0;
        var sw = mesh(PT.roundedBox(0.024, 0.04, 0.012, 0.002, 0.001), M.plastic(tripped ? '#c0392b' : '#20242c', 0.45), x, y, 0.037);
        sw.rotation.x = tripped ? -0.5 : 0.2;
        sw.name = 'breaker' + i;
        g.add(sw);
        var lbl = PT.textPlate(0.03, 0.01, [{ t: 'C' + (i + 1) + (tripped ? ' TRIP' : ''), size: 0.5, color: tripped ? '#c0392b' : '#20242c' }], { bg: '#d8dbe0', w: 128, h: 48 });
        lbl.position.set(x, y - 0.03, 0.0361);
        g.add(lbl);
      }
      // bus label
      var main = PT.textPlate(0.08, 0.02, [{ t: 'MAINS ISOLATOR', size: 0.5, color: '#20242c' }], { bg: '#f7d31e' });
      main.position.set(0, 0.245, 0.0361);
      g.add(main);
      return g;
    }
  });

  /* ---------- Test probes (pair) ---------- */
  R.register({
    id: 'test-probes-pair', name: 'Multimeter probes (pair)', category: 'instruments',
    description: 'Red and black probe pair with finger guards, needle tips and rear banana shrouds.',
    tags: ['accessory', 'measurement'],
    connectors: [{ id: 'red', name: 'Red probe (banana)' }, { id: 'black', name: 'Black probe (banana)', polarity: '-' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      function probe(colorHex, x, tipMat) {
        var p = G();
        var body = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.006, 0.05, 12), M.plastic(colorHex, 0.45), 0, 0.025, 0);
        p.add(body);
        var guard = mesh(new (P.THREE.CylinderGeometry)(0.009, 0.009, 0.012, 12), M.plastic(colorHex, 0.45), 0, 0.056, 0);
        p.add(guard);
        var tip = mesh(new (P.THREE.ConeGeometry)(0.0012, 0.02, 8), tipMat, 0, 0.072, 0);
        p.add(tip);
        var shroud = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.004, 0.02, 10), M.plastic(colorHex, 0.5), 0, -0.01, 0);
        p.add(shroud);
        var banana = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.014, 8), M.brass(), 0, -0.027, 0);
        p.add(banana);
        p.position.x = x;
        return p;
      }
      var red = probe('#c0392b', -0.012, M.silver());
      red.name = 'probeRed';
      g.add(red);
      var black = probe('#17181c', 0.012, M.silver());
      black.name = 'probeBlack';
      g.add(black);
      PT.mark(g, 'red', 'electrical', -0.012, -0.035, 0, { color: '#d64a3f', size: 0.003 });
      PT.mark(g, 'black', 'electrical', 0.012, -0.035, 0, { polarity: '-', color: '#3f7fd6', size: 0.003 });
      return g;
    }
  });

  /* ---------- Current clamp ---------- */
  R.register({
    id: 'current-clamp', name: 'AC/DC current clamp', category: 'instruments',
    description: 'Clamp-on ammeter head with jaws, slider opening tab and output lead to a meter.',
    tags: ['accessory', 'measurement'],
    connectors: [{ id: 'out', name: 'Output to meter' }, { id: 'outGnd', name: 'Output ground', polarity: '-' }],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var THREE = P.THREE;
      // body
      var body = mesh(PT.roundedBox(0.05, 0.11, 0.03, 0.01, 0.004), M.plastic('#e8b23a', 0.45), 0, 0.055, 0);
      g.add(body);
      // jaw: toroid core with gap, orange shroud
      var shroud = mesh(new (P.THREE.TorusGeometry)(0.028, 0.007, 10, 24, Math.PI * 1.75), M.plastic('#e8b23a', 0.4), 0, 0.13, 0);
      shroud.rotation.x = Math.PI / 2;
      shroud.name = 'jawShroud';
      g.add(shroud);
      var core = mesh(new (P.THREE.TorusGeometry)(0.028, 0.004, 8, 24, Math.PI * 1.75), M.ferrite(), 0, 0.13, 0);
      core.rotation.x = Math.PI / 2;
      g.add(core);
      // slider
      var slider = mesh(PT.roundedBox(0.014, 0.03, 0.02, 0.003, 0.001), M.plastic('#c0392b', 0.45), 0.026, 0.09, 0);
      slider.name = 'jawSlider';
      g.add(slider);
      // output lead + banana
      var curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0.015, -0.01),
        new THREE.Vector3(-0.04, 0.0, -0.05),
        new THREE.Vector3(-0.09, 0.02, -0.05)
      );
      g.add(mesh(new THREE.TubeGeometry(curve, 18, 0.0012, 6, false), M.rubber('#17181c')));
      var ban = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.014, 8), M.brass(), -0.092, 0.034, -0.05);
      g.add(ban);
      PT.mark(g, 'out', 'electrical', -0.092, 0.044, -0.05, { color: '#d64a3f', size: 0.003 });
      var ban2 = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.014, 8), M.brass(), -0.092, 0.008, -0.05);
      g.add(ban2);
      PT.mark(g, 'outGnd', 'electrical', -0.092, 0.018, -0.05, { polarity: '-', color: '#3f7fd6', size: 0.003 });
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
