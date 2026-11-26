/* Nerdlyy Physics Playground — readymade experiments.
   12 one-click experiments distributed across all 7 benches (balanced set).
   Each one stages real models on the current bench, focuses the camera on
   the key apparatus, and walks the student through it in plain language.
   Quantitative claims stay honest: circuit numbers come from the MNA solver,
   everything else points to the linked quantitative laboratory. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};

  var EXPERIMENTS = [
    /* ---------- Electronics (3) ---------- */
    {
      id: 'exp-ohm', bench: 'electronics', category: 'Electronics',
      title: 'Ohm\u2019s law on a live circuit',
      tag: 'V = I \u00d7 R, measured for real',
      intro: 'The bench is already wired: battery \u2192 switch \u2192 resistor \u2192 LED \u2192 meter. Every number the meter shows is solved by the circuit engine.',
      steps: [
        'Press <b>Run</b> in the Circuit panel and read the current on the multimeter.',
        'Click the resistor, then change its resistance in the Inspector on the right.',
        'Press <b>Run</b> again — the current moves exactly as I = V/R predicts.',
        'Predict first, then run: guess the new current before each change.'
      ],
      try: ['demo("divider")', 'experiment.run()'],
      lab: { href: 'labs/circuits.html', label: 'Do the maths in the Circuits lab' }
    },
    {
      id: 'exp-switch', bench: 'electronics', category: 'Electronics',
      title: 'What a switch really does',
      tag: 'Open vs closed loop',
      intro: 'A circuit only works when the path is complete. This one-click demo shows the difference live.',
      steps: [
        'Press <b>Run</b> and note the LED is glowing — the loop is closed.',
        'Click the switch, then in the Inspector set its State to <b>COM\u2192NC closed</b>.',
        'Run again: the LED goes dark because the loop is broken.',
        'Dimmer idea: press <b>Wire</b> (W) and put the potentiometer in place of the resistor — the LED follows it.'
      ],
      try: ['experiment.run("tran", 20)'],
      lab: { href: 'labs/circuits.html', label: 'Open the Circuits lab' }
    },
    {
      id: 'exp-divider', bench: 'electronics', category: 'Electronics',
      title: 'Voltage divider from scratch',
      tag: 'Two resistors, one output',
      intro: 'Build the most useful circuit in electronics — with a solver checking every number.',
      steps: [
        'Run the pre-staged demo (<code>demo("divider")</code> runs it for you).',
        'Change the top resistor\u2019s value and re-run — watch the output voltage follow the ratio.',
        'Swap the two resistors and predict what happens to the output first.',
        'Check yourself: does V_out = V\u00b7R\u2082/(R\u2081+R\u2082) match the solver?'
      ],
      try: ['demo("divider")', 'measure.voltage("led")'],
      lab: { href: 'labs/kirchhoff.html', label: 'Go deeper: Kirchhoff lab' }
    },

    /* ---------- Optics (2) ---------- */
    {
      id: 'exp-lens', bench: 'optics', category: 'Optics',
      title: 'Focus a laser with a lens',
      tag: 'Focal point you can see',
      intro: 'A laser, a convex lens on a rail and a screen — find the sharp spot.',
      steps: [
        '<b>Drag the lens</b> along the rail and watch where the beam narrows.',
        'Slide the screen to the sharpest point — that is the focal region.',
        'Swap the model for <code>concave-lens</code> from Add models and compare the beam.',
        'Confirm the distances in the Thin lenses laboratory.'
      ],
      try: ['object.create("concave-lens")'],
      lab: { href: 'labs/optics.html', label: 'Open the Thin lenses lab' }
    },
    {
      id: 'exp-prism', bench: 'optics', category: 'Optics',
      title: 'Bend light with a prism',
      tag: 'Refraction & dispersion',
      intro: 'A real glass prism geometry on the bench — reason about where each colour goes.',
      steps: [
        'Orbit the camera (drag empty space) to see the prism from all sides.',
        'Predict: which colour bends most, red or violet?',
        'Add a <code>diffraction-grating</code> from Add models for a second splitting method.',
        'Read the refraction lesson linked below for the numbers.'
      ],
      try: ['object.create("diffraction-grating")'],
      lab: { href: 'labs/optics.html', label: 'Open the Optics lab' }
    },

    /* ---------- Mechanics (2) ---------- */
    {
      id: 'exp-pendulum', bench: 'mechanics', category: 'Mechanics',
      title: 'Time a pendulum properly',
      tag: 'T = 2\u03c0\u221a(L/g)',
      intro: 'Pendulum stand, metre rule and stopwatch on one bench — the classic measurement.',
      steps: [
        'Double-click the pendulum stand to zoom to it.',
        'Predict: if you double the string length, what happens to the period?',
        'Check yourself in the linked lab — the answer is \u221a2, and the lab computes it.',
        'Add slotted masses from Add models and argue why mass does NOT matter.'
      ],
      try: ['object.create("newtons-cradle")'],
      lab: { href: 'labs/pendulum.html', label: 'Open the Pendulum lab' }
    },
    {
      id: 'exp-incline', bench: 'mechanics', category: 'Mechanics',
      title: 'Forces on a slope',
      tag: 'Free-body diagram practice',
      intro: 'Cart, incline and friction block — name every force before you calculate.',
      steps: [
        'Select the inclined plane and drag the cart partway up.',
        'List the three forces: weight, normal, friction. Which way does each point?',
        'Predict: does the cart slide on its own, or does the angle matter?',
        'Do the real numbers in the Friction laboratory.'
      ],
      try: ['object.create("friction-block")'],
      lab: { href: 'labs/friction.html', label: 'Open the Friction lab' }
    },

    /* ---------- Waves (2) ---------- */
    {
      id: 'exp-ripple', bench: 'waves', category: 'Waves & Sound',
      title: 'Read interference in the ripple tank',
      tag: 'Superposition, visually',
      intro: 'The water surface is a live shaded mesh — interference is easiest from a low angle.',
      steps: [
        'Drop the camera low (drag down) and look across the ripple tank.',
        'Sketch where two sources would make calm (destructive) spots.',
        'Predict what doubles the spacing between ripples: wavelength or depth?',
        'Compute real fringe numbers in the Interference lab.'
      ],
      try: ['object.create("standing-wave-demonstrator")'],
      lab: { href: 'labs/interference.html', label: 'Open the Interference lab' }
    },
    {
      id: 'exp-beats', bench: 'waves', category: 'Waves & Sound',
      title: 'Hear (and see) beats',
      tag: '440 Hz vs 444 Hz',
      intro: 'Two close frequencies wobble at their difference — set it up on the bench.',
      steps: [
        'Set the audio generator to 440 Hz and note the speaker geometry.',
        'Add a second tuning fork from Add models tuned to 444 Hz.',
        'Predict the beat frequency before you check: it is |440 \u2212 444| = 4 Hz.',
        'Try 442 Hz — what changes?'
      ],
      try: ['object.create("organ-pipe-closed")'],
      lab: { href: 'labs/beats.html', label: 'Open the Beats lab' }
    },

    /* ---------- Heat (1) ---------- */
    {
      id: 'exp-calorimeter', bench: 'heat', category: 'Heat',
      title: 'Mix hot and cold, honestly',
      tag: 'Heat lost = heat gained',
      intro: 'Hotplate, beaker and calorimeter — the set-up for the classic equilibrium-temperature measurement.',
      steps: [
        'Identify the calorimeter and both thermometers.',
        'Write the energy balance: heat lost by hot metal = heat gained by water.',
        'List two things that spoil the balance (insulation, stirring) and why.',
        'Get the equilibrium number in the Thermal equilibrium lab.'
      ],
      try: ['object.create("stirling-engine")'],
      lab: { href: 'labs/thermal-equilibrium.html', label: 'Open the Thermal lab' }
    },

    /* ---------- Magnetism (1) ---------- */
    {
      id: 'exp-induction', bench: 'magnetism', category: 'Magnetism',
      title: 'Make the galvanometer kick',
      tag: 'Faraday\u2019s law, staged',
      intro: 'A magnet moving through a coil induces a current — the coil and meter are ready.',
      steps: [
        'Wire mode (W): connect the solenoid terminals to the galvanometer.',
        'Predict which way the needle kicks when a magnet moves IN.',
        'In the linked lab, drop the magnet and watch the real kick.',
        'Reverse the motion — the kick flips too (Lenz\u2019s law).'
      ],
      try: ['object.create("electromagnet")'],
      lab: { href: 'labs/faraday.html', label: 'Open the Induction lab' }
    },

    /* ---------- Free Sandbox (1) ---------- */
    {
      id: 'exp-sandbox-circuit', bench: 'sandbox', category: 'Free Sandbox',
      title: 'Build your first circuit from zero',
      tag: 'Empty bench, full freedom',
      intro: 'Ten minutes here teaches more than an hour of reading. Build battery \u2192 resistor \u2192 LED and make it glow.',
      steps: [
        'Open <b>Add models</b> and drop a <code>battery-9v</code>, <code>resistor-axial</code> and <code>led-red-5mm</code>.',
        'Press <b>Wire</b> (W) and click terminal to terminal — glowing dots mean a valid terminal.',
        'Open the Circuit panel and press <b>Run</b>. The LED lights with solver-computed current.',
        'Save your scene with the Save button — it stays in this browser.'
      ],
      try: ['help', 'demo("rectifier")'],
      lab: null
    }
  ];

  var activeRun = null;

  function findObject(engine, modelId) {
    return engine.objects.find(function (obj) { return obj.userData && obj.userData.modelId === modelId; }) || null;
  }

  function findChild(root, name) {
    var found = null;
    if (root) root.traverse(function (obj) { if (!found && obj.name === name) found = obj; });
    return found;
  }

  function rememberTransform(run, obj) {
    if (!obj) return;
    var pos = obj.position.clone(), rot = obj.rotation.clone(), scale = obj.scale.clone();
    run.restore.push(function () {
      obj.position.copy(pos);
      obj.rotation.copy(rot);
      obj.scale.copy(scale);
    });
  }

  function addRay(engine, points, color, opacity) {
    var T = P.THREE;
    var geometry = new T.BufferGeometry().setFromPoints(points.map(function (p) {
      return new T.Vector3(p[0], p[1], p[2]);
    }));
    var material = new T.LineBasicMaterial({ color: color, transparent: opacity < 1, opacity: opacity == null ? 1 : opacity, depthTest: false });
    var line = new T.Line(geometry, material);
    line.name = 'nerdlyy-experiment-ray';
    line.renderOrder = 1000;
    engine.scene.add(line);
    if (activeRun) activeRun.lines.push(line);
    return line;
  }

  function removeLines(engine, run) {
    (run.lines || []).forEach(function (line) {
      if (line.parent) line.parent.remove(line);
      if (line.geometry) line.geometry.dispose();
      if (line.material) line.material.dispose();
    });
    run.lines = [];
  }

  function stop(engine) {
    if (!activeRun) return;
    var run = activeRun;
    activeRun = null;
    run.restore.slice().reverse().forEach(function (restore) {
      try { restore(); } catch (e) { /* scene may have been disposed */ }
    });
    if (run.water && run.water.mesh && run.water.mesh.geometry === run.water.animated) {
      run.water.animated.dispose();
      run.water.mesh.geometry = run.water.original;
    }
    removeLines(engine || run.engine, run);
    if (engine && engine.dirtyWires != null) engine.dirtyWires = true;
  }

  function buildCircuit(engine, type) {
    engine.clearScene(true);
    var errors = [];
    function add(model, opts) {
      var r = engine.addObject(model, opts || {});
      if (r.error) errors.push(r.error);
      return r;
    }
    function wire(a, b, color) {
      var r = engine.connect(a, b, color);
      if (r && r.error) errors.push(r.error);
    }
    if (type === 'divider') {
      add('psu-bench', { id: 'psu_1', position: [-0.22, 0, 0], params: { voltage: 12 } });
      add('resistor-axial', { id: 'r_1', position: [0, 0, -0.12], params: { resistance: 10000 } });
      add('resistor-axial', { id: 'r_2', position: [0.14, 0, -0.12], params: { resistance: 20000 } });
      wire('psu_1.plus', 'r_1.a', '#c0392b');
      wire('r_1.b', 'r_2.a', '#d8b23a');
      wire('r_2.b', 'psu_1.minus', '#17181c');
      engine.setCameraPreset({ theta: 0.55, phi: 1.1, radius: 1.35, target: [0.02, 0.13, -0.04] }, 450);
    } else {
      add('psu-bench', { id: 'psu_1', position: [-0.22, 0, 0], params: { voltage: 5 } });
      add('resistor-axial', { id: 'r_1', position: [0, 0, -0.12], params: { resistance: 150 } });
      add('led-red-5mm', { id: 'led_1', position: [0.15, 0, 0] });
      wire('psu_1.plus', 'r_1.a', '#c0392b');
      wire('r_1.b', 'led_1.anode', '#d8b23a');
      wire('led_1.cathode', 'psu_1.minus', '#17181c');
      engine.setCameraPreset({ theta: 0.55, phi: 1.1, radius: 1.35, target: [0.02, 0.13, -0.04] }, 450);
    }
    if (errors.length) return { ok: false, error: errors.join(' ') };
    engine._pushUndo('guided circuit');
    return { ok: true };
  }

  function start(engine, experiment) {
    stop(engine);
    if (!engine || !experiment) return { kind: 'error', message: 'Select an experiment first.' };

    if (experiment.id === 'exp-divider' || experiment.id === 'exp-sandbox-circuit') {
      var built = buildCircuit(engine, experiment.id === 'exp-divider' ? 'divider' : 'led');
      if (!built.ok) return { kind: 'error', message: built.error };
      var builtResult = engine.runExperiment({ type: 'dc' });
      return { kind: 'circuit', result: builtResult,
        message: experiment.id === 'exp-divider'
          ? 'Live DC circuit solved. With 12 V, 10 kΩ and 20 kΩ, ideal divider theory predicts 8.0 V at the midpoint.'
          : 'Working 5 V supply → 150 Ω resistor → red LED circuit built and solved by the circuit engine.' };
    }

    if (experiment.id === 'exp-ohm' || experiment.id === 'exp-switch') {
      if (experiment.id === 'exp-switch') {
        var sw = engine.objectById.sw;
        if (sw) {
          var next = sw.userData.params.closed === 'open' ? 'com-no' : 'open';
          var changed = engine.setParam('sw', 'closed', next);
          if (changed.error) return { kind: 'error', message: changed.error };
        }
      }
      return { kind: 'circuit', result: engine.runExperiment({ type: 'dc' }),
        message: experiment.id === 'exp-switch'
          ? 'The switch state was toggled and the DC circuit was re-solved. Compare branch current before and after opening the loop.'
          : 'The staged LED circuit was solved using the live circuit model; use the Inspector to change resistance and run again.' };
    }

    var run = { id: experiment.id, engine: engine, time: 0, restore: [], lines: [], water: null, objects: {} };
    activeRun = run;
    function target(key, modelId, childName) {
      var obj = findObject(engine, modelId);
      var part = childName ? findChild(obj, childName) : obj;
      if (part) { run.objects[key] = part; rememberTransform(run, part); }
      return part;
    }

    if (experiment.id === 'exp-pendulum') {
      var stand = findObject(engine, 'pendulum-stand');
      var pivot = findChild(stand, 'pendulum');
      if (!stand || !pivot) { stop(engine); return { kind: 'error', message: 'The pendulum model is missing from this bench. Reopen the Mechanics experiment.' }; }
      run.objects.pendulum = pivot;
      run.length = Number(stand.userData.params.stringLength) || 0.3;
      run.amplitude = ((Number(stand.userData.params.amplitude) || 12) * Math.PI / 180);
      run.period = 2 * Math.PI * Math.sqrt(run.length / 9.81);
      rememberTransform(run, pivot);
      return { kind: 'visual', message: 'Pendulum running. Ideal small-angle prediction: T = 2π√(L/g) = ' + run.period.toFixed(3) + ' s for L = ' + run.length.toFixed(2) + ' m and g = 9.81 m/s². Air resistance and large-angle effects are omitted.' };
    }

    if (experiment.id === 'exp-ripple') {
      var tank = findObject(engine, 'ripple-tank');
      var water = findChild(tank, 'water');
      if (!water) { stop(engine); return { kind: 'error', message: 'The ripple-tank water surface is missing. Reopen the Waves experiment.' }; }
      var original = water.geometry;
      var animated = new P.THREE.PlaneGeometry(0.4, 0.29, 42, 30);
      water.geometry = animated;
      var attr = animated.attributes.position;
      var base = [];
      for (var wi = 0; wi < attr.count; wi++) base.push(attr.getZ(wi));
      run.water = { mesh: water, original: original, animated: animated, base: base };
      return { kind: 'visual', message: 'Ripple surface is animating. The height field illustrates a travelling wave; it does not solve two-source interference numerically. Use the linked Interference lab for calculated fringe positions.' };
    }

    if (experiment.id === 'exp-lens') {
      var laser = findObject(engine, 'laser-module');
      var lens = findObject(engine, 'convex-lens');
      var screen = findObject(engine, 'optical-sensor-screen');
      if (!laser || !lens || !screen) { stop(engine); return { kind: 'error', message: 'The laser, lens or screen model is missing. Reopen the Optics experiment.' }; }
      var z = lens.position.z, y = lens.position.y + 0.09;
      var x0 = laser.position.x + 0.04, xl = lens.position.x, xf = Math.min(screen.position.x - 0.03, xl + 0.42);
      [-0.035, 0, 0.035].forEach(function (dy) {
        addRay(engine, [[x0, y + dy, z], [xl, y + dy, z], [xf, y, z]], 0xff6b50, 0.96);
      });
      return { kind: 'visual', message: 'Paraxial rays are drawn through the convex lens to make convergence visible. This is a schematic ray diagram, not a full optical solver; use the Thin Lenses lab for calculated image distance and magnification.' };
    }

    if (experiment.id === 'exp-prism') {
      var prism = findObject(engine, 'glass-prism');
      if (!prism) { stop(engine); return { kind: 'error', message: 'The prism model is missing. Reopen the Optics experiment.' }; }
      var px = prism.position.x, py = prism.position.y + 0.12, pz = prism.position.z;
      addRay(engine, [[px - 0.22, py + 0.035, pz], [px - 0.035, py + 0.035, pz]], 0xffd166, 0.98);
      addRay(engine, [[px - 0.035, py + 0.035, pz], [px + 0.18, py - 0.035, pz]], 0xff6b50, 0.98);
      addRay(engine, [[px - 0.035, py + 0.035, pz + 0.003], [px + 0.18, py - 0.075, pz + 0.003]], 0x5b8def, 0.98);
      return { kind: 'visual', message: 'Schematic rays show wavelength-dependent deviation (violet bends more than red). The angles are illustrative, not Snell-law solver output; use the linked Optics lab for quantitative refraction.' };
    }

    if (experiment.id === 'exp-incline') {
      var plane = findObject(engine, 'inclined-plane');
      var cart = findObject(engine, 'dynamics-cart');
      if (!plane || !cart) { stop(engine); return { kind: 'error', message: 'The incline or dynamics cart is missing. Reopen the Mechanics experiment.' }; }
      run.objects.plane = plane; run.objects.cart = cart;
      rememberTransform(run, plane); rememberTransform(run, cart);
      run.objects.wheels = ['wheelFL', 'wheelFR', 'wheelRL', 'wheelRR'].map(function (name) { return findChild(cart, name); }).filter(Boolean);
      run.objects.wheels.forEach(function (wheel) { rememberTransform(run, wheel); });
      run.angle = (Number(plane.userData.params.angle) || 24) * Math.PI / 180;
      run.cartBase = { x: cart.position.x, y: cart.position.y, z: cart.position.z };
      run.planeBase = { x: plane.position.x, y: plane.position.y, z: plane.position.z };
      var accel = 9.81 * Math.sin(run.angle);
      return { kind: 'visual', message: 'Cart motion is illustrative. Under an ideal frictionless assumption, a = g sin θ = ' + accel.toFixed(2) + ' m/s² at θ = ' + (run.angle * 180 / Math.PI).toFixed(0) + '°. Real acceleration depends on friction and rolling resistance; use the Friction lab to explore those effects.' };
    }

    if (experiment.id === 'exp-beats') {
      var speaker = findObject(engine, 'speaker-woofer');
      var driver = findChild(speaker, 'driver');
      if (!driver) { stop(engine); return { kind: 'error', message: 'The speaker driver model is missing. Reopen the Waves experiment.' }; }
      run.objects.driver = driver;
      rememberTransform(run, driver);
      run.driverBase = driver.position.z;
      return { kind: 'visual', message: 'The speaker cone is moving with a visible amplitude envelope. Beat frequency = |444 − 440| = 4 Hz. Carrier motion is slowed down for visibility; this is a visual demonstration, not synthesized audio.' };
    }

    if (experiment.id === 'exp-calorimeter') {
      var thermometer = findObject(engine, 'liquid-thermometer');
      var column = findChild(thermometer, 'column');
      var calorimeter = findObject(engine, 'calorimeter');
      if (!column || !calorimeter) { stop(engine); return { kind: 'error', message: 'The thermometer or calorimeter model is missing. Reopen the Heat experiment.' }; }
      run.objects.column = column;
      rememberTransform(run, column);
      run.columnBaseY = column.position.y;
      return { kind: 'visual', message: 'The thermometer column animates to illustrate changing temperature. This scene does not calculate heat transfer or equilibrium temperature; use the Thermal Equilibrium lab for the energy balance and numerical result.' };
    }

    if (experiment.id === 'exp-induction') {
      var magnet = findObject(engine, 'bar-magnet');
      var meter = findObject(engine, 'galvanometer');
      var needle = findChild(meter, 'needle');
      if (!magnet || !needle || !findObject(engine, 'solenoid')) { stop(engine); return { kind: 'error', message: 'The magnet, solenoid or galvanometer model is missing. Reopen the Magnetism experiment.' }; }
      run.objects.magnet = magnet; run.objects.needle = needle;
      rememberTransform(run, magnet); rememberTransform(run, needle);
      run.magnetBaseX = magnet.position.x;
      run.needleBaseZ = needle.rotation.z;
      return { kind: 'visual', message: 'The magnet moves through the coil and the galvanometer needle deflects in alternating directions. This is a qualitative Faraday/Lenz demonstration; induced current is not numerically solved in this scene. Use the Faraday lab for values.' };
    }

    stop(engine);
    return { kind: 'error', message: 'This experiment does not yet have a runnable model. Choose its linked laboratory for the supported calculation.' };
  }

  function update(engine, dt) {
    if (!activeRun || activeRun.engine !== engine) return;
    var run = activeRun;
    run.time += Math.max(0, Math.min(0.05, dt || 0));
    var t = run.time;
    if (run.id === 'exp-pendulum' && run.objects.pendulum) {
      run.objects.pendulum.rotation.z = -run.amplitude * Math.cos(2 * Math.PI * t / run.period);
    } else if (run.id === 'exp-ripple' && run.water) {
      var water = run.water.mesh, geo = run.water.animated, attr = geo.attributes.position;
      for (var i = 0; i < attr.count; i++) {
        var x = attr.getX(i), y = attr.getY(i);
        var r = Math.sqrt((x + 0.10) * (x + 0.10) + y * y);
        attr.setZ(i, run.water.base[i] - 0.003 * Math.sin(34 * r - 6 * t));
      }
      attr.needsUpdate = true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    } else if (run.id === 'exp-incline' && run.objects.cart && run.objects.plane) {
      var cycle = (t % 3.2) / 3.2;
      var f = cycle < 0.5 ? cycle * 2 : (1 - cycle) * 2;
      var cart = run.objects.cart, base = run.cartBase, plane = run.planeBase;
      cart.position.x = plane.x - 0.10 + 0.30 * f;
      cart.position.y = plane.y + 0.035 + 0.12 * f;
      cart.position.z = plane.z;
      (run.objects.wheels || []).forEach(function (wheel) {
        wheel.rotation.x = Math.PI / 2 + f * 4;
      });
      engine.dirtyWires = true;
    } else if (run.id === 'exp-beats' && run.objects.driver) {
      // Slow carrier for the eye; the beat envelope remains visible at 4 Hz.
      run.objects.driver.position.z = run.driverBase + 0.0025 * Math.sin(2 * Math.PI * 8 * t) * Math.cos(2 * Math.PI * 2 * t);
    } else if (run.id === 'exp-calorimeter' && run.objects.column) {
      var k = 0.75 + 0.45 * (0.5 + 0.5 * Math.sin(2 * Math.PI * t / 5));
      run.objects.column.scale.y = k;
      run.objects.column.position.y = run.columnBaseY + 0.024 * (k - 1);
    } else if (run.id === 'exp-induction' && run.objects.magnet && run.objects.needle) {
      var m = Math.sin(2 * Math.PI * t / 2.4);
      run.objects.magnet.position.x = run.magnetBaseX + 0.11 * m;
      run.objects.needle.rotation.z = run.needleBaseZ + 0.42 * Math.cos(2 * Math.PI * t / 2.4);
    }
  }

  P.experiments = {
    all: function () { return EXPERIMENTS; },
    byCategory: function () {
      var map = {};
      EXPERIMENTS.forEach(function (e) { (map[e.category] = map[e.category] || []).push(e); });
      return map;
    },
    get: function (id) {
      for (var i = 0; i < EXPERIMENTS.length; i++) if (EXPERIMENTS[i].id === id) return EXPERIMENTS[i];
      return null;
    },
    start: start,
    update: update,
    stop: stop,
    isRunning: function () { return !!activeRun; }
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
