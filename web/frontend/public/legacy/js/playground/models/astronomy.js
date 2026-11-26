/* Nerdlyy Physics Playground — Astronomy model factories.
   Educational schematic models of solar-system and space objects. */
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

  /* Sphere with optional procedural surface texture. */
  function texturedSphere(r, key, draw, segs) {
    var g = G();
    var tex = draw ? TX.build(draw, { w: 512, h: 256, key: key }) : null;
    var mat = tex ? new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.75, metalness: 0 }) : M.plastic('#9aa0a8', 0.8);
    var s = mesh(new (P.THREE.SphereGeometry)(r, segs || 36, (segs || 36) / 2), mat, 0, r, 0);
    s.name = 'body';
    g.add(s);
    return g;
  }

  R.register({
    id: 'planet-earth', name: 'Earth', category: 'astronomy',
    description: 'Schematic Earth with procedurally painted continents, polar caps and a thin atmosphere shell.',
    tags: ['planet', 'solar-system'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      return texturedSphere(0.12, 'earth-surface', function (ctx, w, h) {
        var ocean = ctx.createLinearGradient(0, 0, 0, h);
        ocean.addColorStop(0, '#1c4e80'); ocean.addColorStop(0.5, '#2d6ca3'); ocean.addColorStop(1, '#1c4e80');
        ctx.fillStyle = ocean; ctx.fillRect(0, 0, w, h);
        // continents: seeded blobs
        ctx.fillStyle = '#3e7a3a';
        var blobs = [[0.18, 0.32, 0.09, 0.12], [0.3, 0.55, 0.07, 0.18], [0.5, 0.3, 0.1, 0.14], [0.62, 0.62, 0.08, 0.2], [0.8, 0.38, 0.12, 0.1]];
        for (var i = 0; i < blobs.length; i++) {
          ctx.beginPath();
          ctx.ellipse(blobs[i][0] * w, blobs[i][1] * h, blobs[i][2] * w, blobs[i][3] * h * 0.5, blobs[i][0], 0, 6.284);
          ctx.fill();
        }
        // ice caps
        ctx.fillStyle = '#e8f2f8';
        ctx.fillRect(0, 0, w, h * 0.05);
        ctx.fillRect(0, h * 0.95, w, h * 0.05);
        // clouds
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (var c = 0; c < 24; c++) {
          ctx.beginPath();
          ctx.ellipse(Math.random() * w, Math.random() * h, w * 0.04, h * 0.02, 0, 0, 6.284);
          ctx.fill();
        }
      });
    }
  });

  R.register({
    id: 'planet-moon', name: 'Moon', category: 'astronomy',
    description: 'Grey cratered Moon with rayed impact basins rendered procedurally.',
    tags: ['moon', 'solar-system'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      return texturedSphere(0.07, 'moon-surface', function (ctx, w, h) {
        ctx.fillStyle = '#9d9d9d'; ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 90; i++) {
          var x = Math.random() * w, y = Math.random() * h;
          var r = 2 + Math.random() * 9;
          ctx.fillStyle = 'rgba(60,60,64,' + (0.15 + Math.random() * 0.25) + ')';
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.fill();
          ctx.strokeStyle = 'rgba(230,230,235,0.35)';
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.284); ctx.stroke();
        }
        // maria
        ctx.fillStyle = 'rgba(70,72,80,0.5)';
        ctx.beginPath(); ctx.ellipse(w * 0.4, h * 0.35, w * 0.14, h * 0.1, 0.4, 0, 6.284); ctx.fill();
        ctx.beginPath(); ctx.ellipse(w * 0.62, h * 0.55, w * 0.1, h * 0.08, -0.3, 0, 6.284); ctx.fill();
      });
    }
  });

  R.register({
    id: 'star-sun', name: 'Sun', category: 'astronomy',
    description: 'Emissive Sun with granulated surface texture and corona sprite ring.',
    tags: ['star', 'solar-system'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var tex = TX.build(function (ctx, w, h) {
        ctx.fillStyle = '#e8a020'; ctx.fillRect(0, 0, w, h);
        for (var i = 0; i < 900; i++) {
          var x = Math.random() * w, y = Math.random() * h;
          ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,220,120,0.35)' : 'rgba(200,110,20,0.35)';
          ctx.beginPath(); ctx.arc(x, y, 1 + Math.random() * 3.4, 0, 6.284); ctx.fill();
        }
      }, { w: 512, h: 256, key: 'sun-surface' });
      var mat = tex ? new (P.THREE.MeshStandardMaterial)({ map: tex, emissive: '#ffb340', emissiveIntensity: 0.9, emissiveMap: tex, roughness: 0.9 }) : M.emissive('#ffb340', 1);
      var sun = mesh(new (P.THREE.SphereGeometry)(0.16, 36, 18), mat, 0, 0.16, 0);
      sun.name = 'body';
      g.add(sun);
      // corona: additive transparent shell
      var THREE = P.THREE;
      var coronaMat = new THREE.MeshBasicMaterial({ color: '#ffb340', transparent: true, opacity: 0.18, side: THREE.BackSide });
      var corona = mesh(new (P.THREE.SphereGeometry)(0.21, 28, 14), coronaMat, 0, 0.16, 0);
      g.add(corona);
      return g;
    }
  });

  R.register({
    id: 'planet-gas-giant', name: 'Gas giant with ring', category: 'astronomy',
    description: 'Banded gas giant with procedural storm bands and a tilted ring system.',
    tags: ['planet', 'solar-system'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = texturedSphere(0.14, 'gasgiant-surface', function (ctx, w, h) {
        var bands = ['#d8b06a', '#c89850', '#e0c088', '#b8874a', '#d8b06a', '#c09858', '#e8c890'];
        var bh = h / bands.length;
        for (var i = 0; i < bands.length; i++) {
          ctx.fillStyle = bands[i];
          ctx.fillRect(0, i * bh, w, bh + 1);
        }
        // turbulence wisps
        ctx.fillStyle = 'rgba(255,240,210,0.25)';
        for (var t = 0; t < 60; t++) {
          ctx.beginPath();
          ctx.ellipse(Math.random() * w, Math.random() * h, w * 0.05, h * 0.008, 0, 0, 6.284);
          ctx.fill();
        }
        // great storm
        ctx.fillStyle = '#b85a30';
        ctx.beginPath(); ctx.ellipse(w * 0.65, h * 0.62, w * 0.05, h * 0.035, 0, 0, 6.284); ctx.fill();
      });
      var THREE = P.THREE;
      var ring = mesh(new (P.THREE.RingGeometry)(0.18, 0.26, 48), new THREE.MeshStandardMaterial({
        color: '#cbb388', roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.75
      }), 0, 0.14, 0);
      ring.rotation.x = Math.PI / 2.35;
      ring.name = 'ring';
      g.add(ring);
      return g;
    }
  });

  R.register({
    id: 'artificial-satellite', name: 'Artificial satellite', category: 'astronomy',
    description: 'Box bus with solar panel wings, dish antenna, thruster block and sensor boom.',
    tags: ['spacecraft'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var bus = mesh(PT.roundedBox(0.06, 0.05, 0.08, 0.004, 0.002), M.plastic('#c8ccd2', 0.35), 0, 0.12, 0);
      bus.name = 'bus';
      g.add(bus);
      var THREE = P.THREE;
      var panelMat = new THREE.MeshStandardMaterial({ color: '#1b2f6b', metalness: 0.6, roughness: 0.25, emissive: '#16224a', emissiveIntensity: 0.25 });
      var arm = mesh(new THREE.BoxGeometry(0.01, 0.004, 0.03), M.steel(), 0.035, 0.12, 0);
      g.add(arm);
      var panel = mesh(new THREE.BoxGeometry(0.12, 0.002, 0.05), panelMat, 0.1, 0.12, 0);
      panel.name = 'panelRight';
      g.add(panel);
      // panel cell grid texture suggestion: thin dark strips
      for (var i = 1; i < 6; i++) {
        var strip = mesh(new THREE.BoxGeometry(0.001, 0.003, 0.05), M.darkSteel(), 0.1 - 0.06 + i * 0.02, 0.121, 0);
        g.add(strip);
      }
      var arm2 = mesh(new THREE.BoxGeometry(0.01, 0.004, 0.03), M.steel(), -0.035, 0.12, 0);
      g.add(arm2);
      var panel2 = mesh(new THREE.BoxGeometry(0.12, 0.002, 0.05), panelMat, -0.1, 0.12, 0);
      panel2.name = 'panelLeft';
      g.add(panel2);
      // dish
      var dish = mesh(new (P.THREE.SphereGeometry)(0.024, 18, 10, 0, 6.284, 0, Math.PI / 2.6), M.metal('#e8e9ec', 0.3), 0, 0.12, 0.055);
      dish.rotation.x = -Math.PI / 2.2;
      g.add(dish);
      var feed = mesh(new (P.THREE.CylinderGeometry)(0.001, 0.001, 0.02, 8), M.steel(), 0, 0.132, 0.062);
      g.add(feed);
      // thruster + boom
      var thrust = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.016, 0.02, 12), M.darkSteel(), 0, 0.12, -0.05);
      thrust.rotation.x = Math.PI / 2;
      g.add(thrust);
      var boom = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, 0.07, 6), M.steel(), -0.048, 0.12, -0.02);
      boom.rotation.z = Math.PI / 2.6;
      g.add(boom);
      var sensor = mesh(new (P.THREE.SphereGeometry)(0.006, 10, 8), M.emissive('#3f6fff', 0.4), -0.078, 0.132, -0.028);
      g.add(sensor);
      return g;
    }
  });

  R.register({
    id: 'orbital-orrery', name: 'Orrery (orbital model)', category: 'astronomy',
    description: 'Hand-cranked orrery: central sun, two planet arms with spheres on brass posts and dial rings.',
    tags: ['model', 'solar-system'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(new (P.THREE.CylinderGeometry)(0.11, 0.12, 0.018, 32), M.wood('#6b4a26'), 0, 0.009, 0);
      g.add(base);
      var column = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.016, 0.16, 14), M.brass(), 0, 0.1, 0);
      g.add(column);
      var sun = mesh(new (P.THREE.SphereGeometry)(0.035, 24, 12), M.emissive('#ffb340', 1.1), 0, 0.19, 0);
      sun.name = 'sun';
      g.add(sun);
      // dial rings + planet arms
      var radii = [0.07, 0.105];
      var planets = [
        { r: 0.014, c: '#c89850', name: 'planet1' },
        { r: 0.011, c: '#4f8cff', name: 'planet2' }
      ];
      for (var i = 0; i < 2; i++) {
        var ring = mesh(new (P.THREE.TorusGeometry)(radii[i], 0.0012, 8, 48), M.brass(), 0, 0.19, 0);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        var arm = G();
        arm.name = 'arm' + (i + 1);
        var bar = mesh(new (P.THREE.CylinderGeometry)(0.0012, 0.0012, radii[i], 8), M.brass(), radii[i] / 2, 0, 0);
        bar.rotation.z = Math.PI / 2;
        arm.add(bar);
        var pl = mesh(new (P.THREE.SphereGeometry)(planets[i].r, 16, 10), M.paint(planets[i].c), radii[i], 0, 0);
        pl.name = planets[i].name;
        arm.add(pl);
        arm.position.set(0, 0.19, 0);
        g.add(arm);
      }
      var crank = mesh(new (P.THREE.CylinderGeometry)(0.004, 0.004, 0.02, 10), M.brass(), 0.09, 0.05, 0);
      crank.rotation.x = Math.PI / 2;
      crank.name = 'crank';
      g.add(crank);
      return g;
    }
  });

  R.register({
    id: 'space-telescope', name: 'Space telescope', category: 'astronomy',
    description: 'Cylindrical space observatory: aperture end, solar arrays, high-gain dish, foil-wrapped tube.',
    tags: ['spacecraft', 'observatory'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.035, 0.04, 0.22, 20), M.plastic('#d8b03f', 0.4), 0, 0.14, 0);
      tube.rotation.z = Math.PI / 2;
      tube.name = 'tube';
      g.add(tube);
      var aperture = mesh(new (P.THREE.TorusGeometry)(0.036, 0.004, 10, 24), M.metal('#c8ccd2', 0.3), 0.11, 0.14, 0);
      aperture.rotation.y = Math.PI / 2;
      g.add(aperture);
      var mirrorHint = mesh(new (P.THREE.CircleGeometry)(0.03, 24), M.mirror(), 0.108, 0.14, 0);
      mirrorHint.rotation.y = Math.PI / 2;
      g.add(mirrorHint);
      var aft = mesh(new (P.THREE.CylinderGeometry)(0.042, 0.038, 0.03, 20), M.plastic('#8a9099', 0.4), -0.115, 0.14, 0);
      aft.rotation.z = Math.PI / 2;
      g.add(aft);
      // solar panels
      var THREE = P.THREE;
      var panelMat = new THREE.MeshStandardMaterial({ color: '#1b2f6b', metalness: 0.6, roughness: 0.25 });
      [-1, 1].forEach(function (s) {
        var wing = mesh(new THREE.BoxGeometry(0.1, 0.001, 0.035), panelMat, -0.09, 0.14 + s * 0.055, 0);
        wing.name = s > 0 ? 'panelTop' : 'panelBottom';
        g.add(wing);
        var strut = mesh(new THREE.BoxGeometry(0.008, 0.05, 0.006), M.steel(), -0.09, 0.14 + s * 0.026, 0);
        g.add(strut);
      });
      // high gain antenna
      var dish = mesh(new (P.THREE.SphereGeometry)(0.02, 14, 8, 0, 6.284, 0, Math.PI / 2.6), M.metal('#e8e9ec', 0.3), -0.06, 0.19, 0);
      dish.rotation.x = -0.6;
      g.add(dish);
      return g;
    }
  });

  R.register({
    id: 'refracting-telescope', name: 'Refracting telescope', category: 'astronomy',
    description: 'Tripod-mounted refractor with objective lens, focuser tube and star diagonal.',
    tags: ['instrument', 'optics'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      // tripod
      for (var i = 0; i < 3; i++) {
        var a = i / 3 * Math.PI * 2 + 0.5;
        var leg = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.004, 0.3, 8), M.wood('#6b4a26'), Math.cos(a) * 0.05, 0.15, Math.sin(a) * 0.05);
        leg.rotation.z = Math.cos(a) * 0.32;
        leg.rotation.x = -Math.sin(a) * 0.32;
        leg.name = 'tripodLeg' + i;
        g.add(leg);
      }
      var mount = mesh(new (P.THREE.CylinderGeometry)(0.02, 0.024, 0.03, 16), M.brass(), 0, 0.3, 0);
      g.add(mount);
      // tube
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.022, 0.026, 0.24, 18), M.paint('#20242c'), 0.02, 0.34, 0);
      tube.rotation.z = Math.PI / 2.6;
      tube.name = 'tube';
      g.add(tube);
      // objective + eyepiece
      var obj = mesh(new (P.THREE.CylinderGeometry)(0.026, 0.026, 0.008, 18), M.brass(), 0.115, 0.385, 0);
      obj.rotation.z = Math.PI / 2.6;
      g.add(obj);
      var lensFace = mesh(new (P.THREE.CircleGeometry)(0.021, 18), M.opticalGlass('#eef4f8'), 0.119, 0.387, 0);
      lensFace.rotation.y = -Math.PI / 2.6;
      g.add(lensFace);
      var focuser = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.05, 12), M.brass(), -0.085, 0.29, 0);
      focuser.rotation.z = Math.PI / 2.6;
      g.add(focuser);
      var diag = mesh(new (P.THREE.CylinderGeometry)(0.01, 0.01, 0.03, 12), M.paint('#20242c'), -0.1, 0.278, 0);
      diag.rotation.x = Math.PI / 3;
      g.add(diag);
      return g;
    }
  });

  R.register({
    id: 'reflecting-telescope', name: 'Reflecting telescope (Dobson)', category: 'astronomy',
    description: 'Dobsonian reflector: rocker box, open tube with primary mirror cell and focuser.',
    tags: ['instrument', 'optics'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var base = mesh(PT.roundedBox(0.16, 0.03, 0.16, 0.005, 0.002), M.wood('#6b4a26'), 0, 0.015, 0);
      g.add(base);
      var rocker = mesh(PT.roundedBox(0.12, 0.08, 0.12, 0.005, 0.002), M.wood('#8a6234'), 0, 0.07, 0);
      g.add(rocker);
      var tube = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.05, 0.3, 20, 1, true), M.paint('#e8e9ec', 0.4), 0.03, 0.26, 0);
      tube.material.side = P.THREE.DoubleSide;
      tube.rotation.z = -0.4;
      tube.name = 'tube';
      g.add(tube);
      // primary mirror at bottom end
      var primary = mesh(new (P.THREE.CylinderGeometry)(0.042, 0.042, 0.006, 20), M.mirror(), 0.085, 0.2, 0);
      primary.rotation.z = -0.4 + Math.PI / 2;
      g.add(primary);
      // spider + secondary
      var sec = mesh(new (P.THREE.BoxGeometry)(0.014, 0.002, 0.014), M.mirror(), -0.012, 0.315, 0);
      g.add(sec);
      for (var i = 0; i < 4; i++) {
        var vane = mesh(new (P.THREE.BoxGeometry)(0.002, 0.002, 0.03), M.darkSteel(), -0.012, 0.315, 0);
        vane.rotation.y = i * Math.PI / 4;
        g.add(vane);
      }
      var focuser = mesh(new (P.THREE.CylinderGeometry)(0.011, 0.013, 0.03, 12), M.paint('#20242c'), -0.03, 0.335, 0);
      g.add(focuser);
      return g;
    }
  });

  R.register({
    id: 'model-rocket', name: 'Model rocket', category: 'astronomy',
    description: 'Single-stage model rocket: nose cone, body tube, fins, launch lug and engine mount.',
    tags: ['spacecraft', 'rocketry'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var Hh = 0.3, r = 0.016;
      var pad = mesh(new (P.THREE.CylinderGeometry)(0.05, 0.06, 0.006, 20), M.darkSteel(), 0, 0.003, 0);
      g.add(pad);
      var rail = mesh(new (P.THREE.BoxGeometry)(0.004, 0.24, 0.012), M.aluminium(), 0.03, 0.12, 0);
      g.add(rail);
      var body = mesh(new (P.THREE.CylinderGeometry)(r, r, Hh * 0.72, 18), M.paint('#e8e9ec'), 0, 0.006 + Hh * 0.36, 0.02);
      body.name = 'body';
      g.add(body);
      var nose = mesh(new (P.THREE.ConeGeometry)(r, Hh * 0.22, 18), M.paint('#c0392b'), 0, 0.006 + Hh * 0.72 + Hh * 0.11, 0.02);
      nose.name = 'noseCone';
      g.add(nose);
      for (var i = 0; i < 3; i++) {
        var a = i / 3 * Math.PI * 2;
        var fin = mesh(new (P.THREE.BoxGeometry)(0.002, 0.045, 0.02), M.paint('#c0392b'), Math.cos(a) * (r + 0.008), 0.028, 0.02 + Math.sin(a) * (r + 0.008));
        fin.rotation.y = -a + Math.PI / 2;
        fin.rotation.z = 0.2;
        fin.name = 'fin' + i;
        g.add(fin);
      }
      var lug = mesh(new (P.THREE.CylinderGeometry)(0.003, 0.003, 0.02, 8), M.plastic('#c8ccd2', 0.5), 0, 0.06, r + 0.002);
      lug.rotation.x = Math.PI / 2;
      g.add(lug);
      var nozzle = mesh(new (P.THREE.CylinderGeometry)(0.006, 0.009, 0.012, 10), M.darkSteel(), 0, 0.008, 0.02);
      nozzle.rotation.x = Math.PI;
      g.add(nozzle);
      return g;
    }
  });

  R.register({
    id: 'spacecraft-probe', name: 'Interplanetary probe', category: 'astronomy',
    description: 'Octagonal bus with RTG boom, large dish, magnetometer boom and landing legs.',
    tags: ['spacecraft'],
    connectors: [],
    params: [],
    sim: null,
    create: function () {
      var g = G();
      var THREE = P.THREE;
      var bus = mesh(new (P.THREE.CylinderGeometry)(0.045, 0.045, 0.04, 8), M.plastic('#c8ccd2', 0.4), 0, 0.1, 0);
      bus.name = 'bus';
      g.add(bus);
      var dish = mesh(new (P.THREE.SphereGeometry)(0.055, 20, 10, 0, 6.284, 0, Math.PI / 2.4), M.metal('#e8e9ec', 0.3), 0, 0.12, 0);
      dish.rotation.x = Math.PI; // opening up
      dish.name = 'dish';
      g.add(dish);
      var feed = mesh(new (P.THREE.CylinderGeometry)(0.0008, 0.0008, 0.04, 6), M.steel(), 0, 0.1, 0);
      g.add(feed);
      var feedTip = mesh(new (P.THREE.SphereGeometry)(0.005, 8, 6), M.darkSteel(), 0, 0.12, 0);
      g.add(feedTip);
      // RTG boom
      var boom = mesh(new (P.THREE.CylinderGeometry)(0.002, 0.002, 0.09, 8), M.steel(), -0.07, 0.1, 0);
      boom.rotation.z = Math.PI / 2;
      g.add(boom);
      var rtg = mesh(new (P.THREE.CylinderGeometry)(0.012, 0.012, 0.06, 10), M.darkSteel(), -0.12, 0.1, 0);
      rtg.rotation.z = Math.PI / 2;
      for (var f = 0; f < 6; f++) {
        var fin = mesh(new THREE.BoxGeometry(0.05, 0.001, 0.014), M.darkSteel(), -0.12, 0.1, 0);
        fin.rotation.x = f / 6 * Math.PI;
        g.add(fin);
      }
      g.add(rtg);
      // magnetometer boom
      var boom2 = mesh(new (P.THREE.CylinderGeometry)(0.0015, 0.0015, 0.11, 8), M.steel(), 0.07, 0.13, 0);
      boom2.rotation.z = -0.5;
      g.add(boom2);
      var mag = mesh(new (P.THREE.SphereGeometry)(0.006, 8, 6), M.emissive('#3f6fff', 0.5), 0.12, 0.155, 0);
      g.add(mag);
      // legs
      for (var l = 0; l < 3; l++) {
        var a = l / 3 * Math.PI * 2;
        var leg = mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.07, 6), M.darkSteel(), Math.cos(a) * 0.045, 0.045, Math.sin(a) * 0.045);
        leg.rotation.z = Math.cos(a) * 0.7;
        leg.rotation.x = -Math.sin(a) * 0.7;
        g.add(leg);
      }
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
