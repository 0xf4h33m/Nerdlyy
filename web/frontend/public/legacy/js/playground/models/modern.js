/* Nerdlyy Physics Playground — Modern & nuclear physics model factories.
   Schematic educational models. The Bohr atom is explicitly disclosed as a
   schematic representation, not a literal depiction of quantum states. */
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

  /* ---------- Bohr atom (schematic) ---------- */
  R.register({
    id: 'bohr-atom-model', name: 'Bohr atom (schematic)', category: 'modern',
    description: 'SCHEMATIC Bohr-model atom: nucleus cluster + 3 circular orbit rings + electrons. This is a teaching simplification, not a depiction of quantum electron states.',
    tags: ['atom', 'schematic', 'educational-model'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var cy = 0.12;
      // nucleus: cluster of proton/neutron spheres
      var protons = 0, nucleons = [];
      var positions = [
        [0, 0, 0], [0.008, 0.004, 0.003], [-0.007, 0.005, -0.004], [0.003, -0.008, 0.004],
        [-0.005, -0.004, 0.007], [0.007, -0.002, -0.006], [-0.002, 0.008, -0.002]
      ];
      for (var i = 0; i < positions.length; i++) {
        var isP = i % 2 === 0;
        var n = mesh(new (P.THREE.SphereGeometry)(0.0045, 12, 8), isP ? M.paint('#c0392b') : M.paint('#8d9199'), positions[i][0], cy + positions[i][1], positions[i][2]);
        n.name = (isP ? 'proton' : 'neutron') + i;
        g.add(n);
      }
      // orbits: 3 tilted rings
      var orbits = [
        { r: 0.045, tilt: 0 },
        { r: 0.07, tilt: Math.PI / 3 },
        { r: 0.095, tilt: -Math.PI / 2.6 }
      ];
      var THREE = P.THREE;
      for (var o = 0; o < orbits.length; o++) {
        var ring = mesh(new (P.THREE.TorusGeometry)(orbits[o].r, 0.0007, 8, 64), new THREE.MeshBasicMaterial({ color: '#6a7280', transparent: true, opacity: 0.55 }), 0, cy, 0);
        ring.rotation.x = Math.PI / 2 + orbits[o].tilt * 0.3;
        ring.rotation.y = orbits[o].tilt;
        ring.name = 'orbit' + (o + 1);
        g.add(ring);
        var e = mesh(new (P.THREE.SphereGeometry)(0.005, 12, 8), M.emissive('#4f8cff', 1.2), orbits[o].r, cy, 0);
        e.name = 'electron' + (o + 1);
        // parent the electron to a pivot aligned with the ring so it can orbit
        var pivot = G();
        pivot.rotation.copy(ring.rotation);
        pivot.position.set(0, cy, 0);
        pivot.name = 'electronPivot' + (o + 1);
        e.position.set(orbits[o].r, 0, 0);
        pivot.add(e);
        g.add(pivot);
      }
      return g;
    }
  });

  /* ---------- Geiger-Müller counter ---------- */
  R.register({
    id: 'geiger-counter', name: 'Geiger-Müller counter', category: 'modern',
    description: 'Handheld GM counter with pancake probe wand, analog count-rate dial and headphone jack.',
    tags: ['instrument', 'radiation'],
    connectors: [],
    params: [{ key: 'cpm', label: 'Displayed count rate', type: 'number', min: 0, max: 5000, step: 10, default: 40, unit: 'cpm' }],
    sim: null,
    create: function (o) {
      var g = G();
      var cpm = o && o.cpm != null ? o.cpm : 40;
      var box = mesh(PT.roundedBox(0.09, 0.16, 0.045, 0.008, 0.003), M.plastic('#e8b23a', 0.45), 0, 0.08, 0);
      g.add(box);
      // dial
      var dialTex = TX.dialScale({ min: 0, max: 5000, title: 'cpm', majors: 5 });
      var dialFace = mesh(new (P.THREE.CircleGeometry)(0.032, 24), dialTex ? new (P.THREE.MeshStandardMaterial)({ map: dialTex, roughness: 0.5 }) : M.plastic('#f4f2ea', 0.5), -0.02, 0.11, 0.0231);
      g.add(dialFace);
      var frac = Math.min(1, cpm / 5000);
      var needle = mesh(new (P.THREE.BoxGeometry)(0.0012, 0.026, 0.0008), M.paint('#c0392b'), -0.02, 0.098, 0.0242);
      needle.rotation.z = 1.9 + frac * 2.6;
      needle.name = 'needle';
      g.add(needle);
      var dialRim = mesh(new (P.THREE.TorusGeometry)(0.033, 0.003, 8, 24), M.darkSteel(), -0.02, 0.11, 0.023);
      g.add(dialRim);
      // knob + jack
      var knob = PT.knob(0.012, 0.01, '#f2f2f2');
      knob.rotation.x = Math.PI / 2;
      knob.position.set(0.022, 0.05, 0.024);
      g.add(knob);
      var jack = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.006, 10), M.darkSteel(), 0.022, 0.09, 0.024);
      jack.rotation.x = Math.PI / 2;
      g.add(jack);
      // probe wand (parked at side)
      var wand = G();
      wand.name = 'probeWand';
      var handle = mesh(new (P.THREE.CylinderGeometry)(0.007, 0.009, 0.09, 10), M.plastic('#2b2e33', 0.5), 0, 0.045, 0);
      wand.add(handle);
      var head = mesh(new (P.THREE.CylinderGeometry)(0.016, 0.016, 0.014, 16), M.metal('#b7bcc4', 0.3), 0, 0.098, 0);
      wand.add(head);
      var window_ = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.002, 14), M.glass('#dfeef2'), 0, 0.106, 0);
      wand.add(window_);
      wand.position.set(0.055, 0, 0.01);
      wand.rotation.z = -0.3;
      g.add(wand);
      // cable to box
      g.add(PT.lead(new (P.THREE.Vector3)(0.05, 0.015, 0.01), new (P.THREE.Vector3)(0.03, 0.02, 0.022), 0.0012, M.rubber('#17181c')));
      return g;
    }
  });

  /* ---------- Cloud chamber ---------- */
  R.register({
    id: 'cloud-chamber', name: 'Cloud chamber', category: 'modern',
    description: 'Diffusion cloud chamber: transparent viewing chamber, black cold plate, felt source ring and lamp.',
    tags: ['apparatus', 'radiation'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var W = 0.16, D = 0.12, Hh = 0.05;
      var base = mesh(PT.roundedBox(W + 0.02, 0.02, D + 0.02, 0.005, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.01, 0);
      g.add(base);
      var chamber = mesh(new (P.THREE.BoxGeometry)(W, Hh, D), M.glass('#eef4f8'), 0, 0.022 + Hh / 2, 0);
      chamber.material.side = P.THREE.DoubleSide;
      g.add(chamber);
      var coldPlate = mesh(new (P.THREE.BoxGeometry)(W - 0.004, 0.004, D - 0.004), M.plastic('#0d0e10', 0.4), 0, 0.026, 0);
      coldPlate.name = 'coldPlate';
      g.add(coldPlate);
      // felt ring at top
      var felt = mesh(new (P.THREE.BoxGeometry)(W - 0.006, 0.004, D - 0.006), M.plastic('#1b1d22', 0.7), 0, 0.022 + Hh - 0.006, 0);
      g.add(felt);
      // lamp on the side
      var lampArm = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.05, 8), M.steel(), W / 2 + 0.015, 0.045, D / 2 - 0.02);
      g.add(lampArm);
      var lampHead = mesh(new (P.THREE.CylinderGeometry)(0.01, 0.012, 0.02, 12), M.darkSteel(), W / 2 + 0.012, 0.072, D / 2 - 0.02);
      lampHead.rotation.z = Math.PI / 2;
      g.add(lampHead);
      var bulb = mesh(new (P.THREE.SphereGeometry)(0.005, 10, 8), M.emissive('#fff2cc', 1.2), W / 2 + 0.004, 0.072, D / 2 - 0.02);
      bulb.name = 'lamp';
      g.add(bulb);
      // lid (ajar)
      var lid = mesh(PT.roundedBox(W + 0.02, 0.006, D + 0.02, 0.004, 0.002), M.plastic('#c8ccd2', 0.5), -0.03, 0.022 + Hh + 0.018, -0.01);
      lid.rotation.x = 0.35;
      lid.name = 'lid';
      g.add(lid);
      return g;
    }
  });

  /* ---------- Particle detector stack ---------- */
  R.register({
    id: 'particle-detector-stack', name: 'Particle detector stack', category: 'modern',
    description: 'Layered cylindrical detector: beam pipe, tracker layers, calorimeter rings, muon chambers on a cradle.',
    tags: ['detector', 'schematic'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var cradle = mesh(PT.roundedBox(0.3, 0.02, 0.12, 0.005, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.01, 0);
      g.add(cradle);
      // supports
      [[-0.09], [0.09]].forEach(function (xp) {
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.008, 0.01, 0.05, 10), M.steel(), xp[0], 0.045, 0));
      });
      var barrel = G();
      barrel.name = 'barrel';
      var layers = [
        { r: 0.014, h: 0.14, c: '#8d9199', name: 'beamPipe' },
        { r: 0.03, h: 0.12, c: '#2f6e8f', name: 'trackerInner' },
        { r: 0.048, h: 0.12, c: '#2f6e8f', name: 'trackerOuter' },
        { r: 0.066, h: 0.1, c: '#b5985a', name: 'calorimeter' },
        { r: 0.084, h: 0.1, c: '#8a3030', name: 'muonChambers' }
      ];
      for (var i = 0; i < layers.length; i++) {
        var lay = mesh(new (P.THREE.CylinderGeometry)(layers[i].r, layers[i].r, layers[i].h, 28, 1, true), M.plastic(layers[i].c, 0.45), 0, 0.14, 0);
        lay.material.side = P.THREE.DoubleSide;
        lay.name = layers[i].name;
        barrel.add(lay);
      }
      // end caps
      [-0.07, 0.07].forEach(function (zp) {
        var cap = mesh(new (P.THREE.RingGeometry)(0.014, 0.088, 28), M.plastic('#c8ccd2', 0.4), 0, 0.14, zp);
        cap.rotation.y = Math.PI / 2;
        cap.material.side = P.THREE.DoubleSide;
        cap.name = 'endcap';
        barrel.add(cap);
      });
      g.add(barrel);
      return g;
    }
  });

  /* ---------- Radiation source holder ---------- */
  R.register({
    id: 'radiation-source-holder', name: 'Radiation source holder', category: 'modern',
    description: 'Leaded pig container with rotating shutter disc and source rod; trefoil sticker.',
    tags: ['apparatus', 'radiation', 'safety'],
    connectors: [],
    params: [{ key: 'shutterOpen', label: 'Shutter open', type: 'toggle', default: false }],
    sim: null,
    create: function (o) {
      var g = G();
      var open = o && o.shutterOpen != null ? o.shutterOpen : false;
      var body = mesh(new (P.THREE.CylinderGeometry)(0.035, 0.04, 0.07, 22), M.plastic('#5a5e66', 0.5), 0, 0.035, 0);
      g.add(body);
      var top = mesh(new (P.THREE.CylinderGeometry)(0.026, 0.03, 0.02, 20), M.plastic('#5a5e66', 0.5), 0, 0.08, 0);
      g.add(top);
      var hole = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.002, 12), M.plastic('#0d0e10', 0.8), 0, 0.091, 0);
      g.add(hole);
      // rotating shutter
      var shutter = mesh(new (P.THREE.CylinderGeometry)(0.02, 0.02, 0.008, 16), M.brass(), 0, 0.094, 0);
      shutter.rotation.y = open ? Math.PI / 2 : 0;
      shutter.name = 'shutter';
      var shutterHole = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.01, 12), M.plastic('#0d0e10', 0.8), 0.012, 0, 0);
      shutter.add(shutterHole);
      g.add(shutter);
      // handle knob
      var knob = PT.knob(0.008, 0.008, '#f2f2f2');
      knob.position.set(0, 0.1, 0);
      g.add(knob);
      // trefoil sticker
      var tex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#f7d31e'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#141414';
        ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.1, 0, 6.284); ctx.fill();
        for (var i = 0; i < 3; i++) {
          var a0 = -Math.PI / 2 + i * (Math.PI * 2 / 3) - 0.5, a1 = a0 + 1.0;
          ctx.beginPath();
          ctx.moveTo(w / 2, h / 2);
          ctx.arc(w / 2, h / 2, w * 0.38, a0, a1);
          ctx.closePath(); ctx.fill();
        }
      }, { w: 128, h: 128, key: 'trefoil' });
      var st = mesh(new (P.THREE.CircleGeometry)(0.014, 20), tex ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.5 }) : M.plastic('#f7d31e', 0.5), 0.0, 0.045, 0.0405);
      g.add(st);
      // source rod peeking when open
      var rod = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.02, 8), M.metal('#c8ccd2', 0.3), 0, 0.098, 0);
      rod.visible = !!open;
      rod.name = 'sourceRod';
      g.add(rod);
      return g;
    }
  });

  /* ---------- Laser interferometer bench ---------- */
  R.register({
    id: 'laser-interferometer-bench', name: 'Michelson interferometer bench', category: 'modern',
    description: 'Optical breadboard with laser, beamsplitter cube, fixed and movable mirrors on mounts, screen.',
    tags: ['apparatus', 'optics', 'interferometry'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var board = mesh(PT.roundedBox(0.36, 0.014, 0.2, 0.004, 0.002), M.plastic('#2b2e33', 0.6), 0, 0.018, 0);
      g.add(board);
      var tex = TX.pcbFace('perf', 30, 16);
      if (tex) {
        var face = mesh(new (P.THREE.PlaneGeometry)(0.35, 0.19), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.7 }), 0, 0.0255, 0);
        face.rotation.x = -Math.PI / 2;
        g.add(face);
      }
      // feet
      [[-0.16, 0.08], [0.16, 0.08], [-0.16, -0.08], [0.16, -0.08]].forEach(function (p) {
        var f = PT.foot(0.012);
        f.position.set(p[0], 0, p[1]);
        g.add(f);
      });
      function post(x, z, h) {
        g.add(mesh(new (P.THREE.CylinderGeometry)(0.006, 0.007, h, 12), M.steel(), x, 0.025 + h / 2, z));
        return 0.025 + h;
      }
      // laser (left)
      var lh = post(-0.14, 0, 0.03);
      var laser = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.06, 14), M.paint('#20242c'), -0.14, lh + 0.006, 0);
      laser.rotation.z = Math.PI / 2;
      laser.name = 'laserTube';
      g.add(laser);
      var aperture = mesh(new (P.THREE.CircleGeometry)(0.004, 12), M.emissive('#ff3520', 2.5), -0.108, lh + 0.006, 0);
      aperture.rotation.y = Math.PI / 2;
      aperture.name = 'laserAperture';
      g.add(aperture);
      // beamsplitter cube (center)
      var bh = post(0, 0, 0.03);
      var cube = mesh(new (P.THREE.BoxGeometry)(0.02, 0.02, 0.02), M.opticalGlass('#eef4f8'), 0, bh + 0.01, 0);
      cube.name = 'beamsplitter';
      g.add(cube);
      var mount = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.004, 10), M.steel(), 0, bh + 0.001, 0);
      g.add(mount);
      // fixed mirror (back)
      var mh1 = post(0.13, 0, 0.03);
      var m1 = mesh(new (P.THREE.BoxGeometry)(0.004, 0.024, 0.024), M.mirror(), 0.13, mh1 + 0.012, 0);
      m1.name = 'fixedMirror';
      g.add(m1);
      // movable mirror on translation stage (front)
      var mh2 = post(0, 0.075, 0.03);
      var stage = mesh(PT.roundedBox(0.03, 0.012, 0.03, 0.002, 0.001), M.aluminium(), 0, mh2 + 0.006, 0.075);
      stage.name = 'translationStage';
      g.add(stage);
      var m2 = mesh(new (P.THREE.BoxGeometry)(0.024, 0.024, 0.004), M.mirror(), 0, mh2 + 0.022, 0.075);
      m2.name = 'movableMirror';
      g.add(m2);
      var dial = mesh(new (P.THREE.CylinderGeometry)(0.008, 0.008, 0.002, 14), M.brass(), 0.018, mh2 + 0.013, 0.075);
      dial.rotation.z = Math.PI / 2;
      g.add(dial);
      // screen (front right)
      var sh = post(0.13, 0.075, 0.03);
      var screen = mesh(new (P.THREE.PlaneGeometry)(0.05, 0.05), M.plastic('#f4f2ea', 0.6), 0.13, sh + 0.025, 0.075);
      screen.rotation.y = -Math.PI / 2;
      screen.name = 'screen';
      g.add(screen);
      return g;
    }
  });

  /* ---------- Spacetime grid (rubber sheet analogy) ---------- */
  R.register({
    id: 'spacetime-grid-rubber-sheet', name: 'Spacetime grid (analogy)', category: 'modern',
    description: 'Deformable grid sheet with a mass sphere: an ANALOGY for curved spacetime, not a literal picture of it.',
    tags: ['schematic', 'relativity', 'educational-model'],
    connectors: [],
    params: [{ key: 'depression', label: 'Mass depression', type: 'number', min: 0, max: 1, step: 0.01, default: 0.5, unit: '' }],
    sim: null,
    create: function (o) {
      var g = G();
      var dep = o && o.depression != null ? o.depression : 0.5;
      var S = 0.4, N = 24;
      var geo = new (P.THREE.PlaneGeometry)(S, S, N, N);
      var posAttr = geo.attributes.position;
      for (var i = 0; i < posAttr.count; i++) {
        var x = posAttr.getX(i), y = posAttr.getY(i);
        var d = Math.sqrt(x * x + y * y) / (S / 2);
        var z = -dep * 0.09 * Math.exp(-3.2 * d * d);
        posAttr.setZ(i, z);
      }
      geo.computeVertexNormals();
      var THREE = P.THREE;
      var mat = new THREE.MeshStandardMaterial({ color: '#2f6e8f', roughness: 0.6, metalness: 0.05, wireframe: false, side: THREE.DoubleSide });
      var sheet = mesh(geo, mat, 0, 0.12, 0);
      sheet.rotation.x = -Math.PI / 2;
      sheet.name = 'sheet';
      g.add(sheet);
      // frame posts at corners
      [[-S / 2 + 0.01, -S / 2 + 0.01], [S / 2 - 0.01, -S / 2 + 0.01], [-S / 2 + 0.01, S / 2 - 0.01], [S / 2 - 0.01, S / 2 - 0.01]].forEach(function (p, i) {
        var post = mesh(new (P.THREE.CylinderGeometry)(0.005, 0.006, 0.13, 8), M.steel(), p[0], 0.065, p[1]);
        post.name = 'post' + i;
        g.add(post);
      });
      var base = mesh(PT.roundedBox(S, 0.008, S, 0.004, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.004, 0);
      g.add(base);
      // central mass sphere
      var mass = mesh(new (P.THREE.SphereGeometry)(0.03, 20, 14), M.paint('#c8ccd2', 0.35), 0, 0.12 - dep * 0.06 + 0.03, 0);
      mass.name = 'mass';
      g.add(mass);
      return g;
    }
  });

  /* ---------- Mass spectrometer schematic ---------- */
  R.register({
    id: 'mass-spectrometer-schematic', name: 'Mass spectrometer (schematic)', category: 'modern',
    description: 'Schematic mass spectrometer: ion source, velocity-selector plates, magnet region, detector screen.',
    tags: ['apparatus', 'schematic'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.4, 0.014, 0.16, 0.005, 0.002), M.plastic('#3a3f46', 0.5), 0, 0.007, 0);
      g.add(base);
      var chamber = mesh(new (P.THREE.CylinderGeometry)(0.06, 0.06, 0.16, 24, 1, false, Math.PI, Math.PI), M.glass('#eef4f8'), 0.12, 0.075, 0);
      chamber.rotation.z = Math.PI / 2;
      chamber.rotation.y = Math.PI / 2;
      chamber.material.side = P.THREE.DoubleSide;
      g.add(chamber);
      // ion source block
      var src = mesh(PT.roundedBox(0.03, 0.05, 0.05, 0.003, 0.0015), M.plastic('#c8ccd2', 0.4), -0.16, 0.04, 0);
      g.add(src);
      var slit = mesh(new (P.THREE.BoxGeometry)(0.002, 0.02, 0.02), M.emissive('#3f6fff', 0.8), -0.145, 0.04, 0);
      g.add(slit);
      // velocity selector: two plates
      [-1, 1].forEach(function (s) {
        var plate = mesh(new (P.THREE.BoxGeometry)(0.06, 0.004, 0.05), M.aluminium(), -0.07, 0.04 + s * 0.03, 0);
        plate.name = 'selectorPlate' + (s > 0 ? 'Top' : 'Bottom');
        g.add(plate);
        var post = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.03, 6), M.steel(), -0.07, 0.06, s * 0.015);
        g.add(post);
      });
      // magnet poles over curved region
      var pole = mesh(new (P.THREE.CylinderGeometry)(0.07, 0.07, 0.02, 24), M.darkSteel(), 0.12, 0.15, 0);
      g.add(pole);
      var pole2 = mesh(new (P.THREE.CylinderGeometry)(0.07, 0.07, 0.02, 24), M.darkSteel(), 0.12, 0.005, 0);
      g.add(pole2);
      // beam path hint
      var THREE = P.THREE;
      var path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.145, 0.04, 0),
        new THREE.Vector3(-0.05, 0.04, 0),
        new THREE.Vector3(0.05, 0.04, 0),
        new THREE.Vector3(0.12, 0.075, 0),
        new THREE.Vector3(0.155, 0.12, 0)
      ]);
      var beam = mesh(new (P.THREE.TubeGeometry)(path, 32, 0.0012, 6, false), M.emissive('#4f8cff', 1.2), 0, 0, 0);
      beam.name = 'beamPath';
      g.add(beam);
      // detector
      var det = mesh(new (P.THREE.PlaneGeometry)(0.02, 0.06), M.plastic('#f4f2ea', 0.5), 0.165, 0.09, 0);
      det.rotation.y = -Math.PI / 2;
      det.name = 'detector';
      g.add(det);
      // labels
      var lbl = PT.textPlate(0.06, 0.014, [{ t: 'MAGNET', size: 0.5, color: '#d8dbe0' }], { bg: '#3a3f46' });
      lbl.position.set(0.12, 0.163, 0);
      g.add(lbl);
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
