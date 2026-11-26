/* Nerdlyy Physics Playground — guided 3D experiment benches.
   Each bench is a pre-staged scene on the lab workbench: real models at real
   positions, optional pre-wired circuits, a camera preset and a step-by-step
   experiment guide. The sandbox bench starts empty with the full editor.

   Positions are metres on the workbench top (y = 0 is the bench surface,
   x spans roughly [-1.1, 1.1], z spans [-0.5, 0.5]). */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};

  /* small inline SVG icons (no emoji, crisp at any size) */
  var IC = {
    circuit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 12h4l2-5 3 10 3-10 2 5h6"/><circle cx="20" cy="12" r="1.6"/></svg>',
    optics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><ellipse cx="12" cy="12" rx="3.2" ry="7"/><path d="M1 8.5 8.9 12 1 15.5"/><path d="M23 8.5 15.1 12 23 15.5"/></svg>',
    mechanics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v3"/><path d="M12 6a5 5 0 0 1 4.6 3"/><circle cx="12" cy="12" r="2.2"/><path d="M9 21h6"/></svg>',
    waves: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 12c1.7-4 3.3-4 5 0s3.3 4 5 0 3.3-4 5 0 3.3 4 5 0"/></svg>',
    heat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3c2.8 3-2.2 4.5 0 8 1.2-1.4 1.8-2.4 2-4 2 2.6 3 4.6 3 6.6A5 5 0 0 1 7 13.6C7 10 10 8 12 3Z"/><path d="M6 21h12"/></svg>',
    magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 3v8a6 6 0 0 0 12 0V3"/><path d="M6 3h4v5H6zM14 3h4v5h-4z"/></svg>',
    sandbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 17l4-9 5 4 4-7 5 12z"/><circle cx="7.5" cy="5" r="1.6"/></svg>'
  };

  var BENCHES = [
    {
      id: 'electronics',
      name: 'Electronics Workbench',
      tagline: 'Build a real circuit and watch it come alive',
      icon: IC.circuit,
      accent: '#FF6B50',
      grid: false,
      camera: { theta: 0.38, phi: 1.1, radius: 2.25, target: [0.05, 0.18, 0.05] },
      objects: [
        { model: 'breadboard-830', position: [-0.62, 0, -0.02] },
        { model: 'oscilloscope-digital', position: [0.38, 0, -0.34], name: 'scope' },
        { model: 'multimeter-digital', position: [0.66, 0, 0.26], rotationY: -0.9, params: { mode: 'A' }, id: 'meter' },
        { model: 'battery-9v', position: [-0.16, 0, 0.3], rotationY: -0.3, id: 'bat' },
        { model: 'switch-toggle', position: [0.08, 0, 0.32], id: 'sw' },
        { model: 'resistor-axial', position: [0.28, 0, 0.18], rotationY: 1.5708, id: 'r1' },
        { model: 'led-red-5mm', position: [0.28, 0, -0.02], rotationY: 1.5708, id: 'led' },
        { model: 'potentiometer-panel', position: [-0.44, 0, 0.3], rotationY: 0.3 }
      ],
      wires: [
        ['bat.plus', 'sw.com', '#c94f3f'],
        ['sw.no', 'r1.a', '#c9a13f'],
        ['r1.b', 'led.anode', '#c9a13f'],
        ['led.cathode', 'meter.v', '#3f6fc9'],
        ['meter.com', 'bat.minus', '#3f6fc9']
      ],
      run: { mode: 'dc' },
      guide: {
        title: 'Light an LED — for real',
        intro: 'Battery, switch, resistor and LED are already wired for you. The meter shows the real current, solved by the circuit engine.',
        steps: [
          'In the <b>Circuit</b> panel on the right, press the green <b>Run</b> button — the LED glows and the meter shows the real current.',
          'Click the resistor, then change its Resistance in the <b>Inspector</b> (top-right). Run again: the current moves exactly as Ohm\u2019s law predicts.',
          'Click the switch, set its State to <b>COM\u2192NC closed</b> in the Inspector, and Run — the LED goes dark, because that breaks the loop.',
          'Feeling brave? Press <b>Wire</b> (or the W key) and click two glowing terminals to rewire it yourself.'
        ],
        try: ['demo("divider")', 'experiment.run()'],
        lab: { href: 'labs/circuits.html', label: 'Do the maths: Circuits laboratory' }
      }
    },
    {
      id: 'optics',
      name: 'Optics Bench',
      tagline: 'Laser, lenses and images on a rail',
      icon: IC.optics,
      accent: '#5B8DEF',
      grid: false,
      camera: { theta: 0.5, phi: 1.1, radius: 2.15, target: [0, 0.18, -0.08] },
      objects: [
        { model: 'spectrometer', position: [0.62, 0, -0.38], rotationY: 3.05 },
        { model: 'optical-bench', position: [-0.05, 0, -0.12] },
        { model: 'laser-module', position: [-0.72, 0, -0.12] },
        { model: 'convex-lens', position: [-0.12, 0, -0.12] },
        { model: 'optical-sensor-screen', position: [0.62, 0, -0.12] },
        { model: 'glass-prism', position: [-0.3, 0, 0.25], rotationY: 0.55 },
        { model: 'polarizer', position: [0.15, 0, 0.28], rotationY: -0.4 }
      ],
      guide: {
        title: 'Focus a laser with a lens',
        intro: 'A laser, a convex lens and a screen sit on the rail. Your job: find where the beam comes to a point.',
        steps: [
          '<b>Drag the lens</b> along the rail and watch the beam narrow to its focal point.',
          'Slide the screen until the spot is sharpest — that is the image plane.',
          'Open <b>Add models</b> and swap in a <code>concave-lens</code> — what does it do to the beam?',
          'Spin the camera around the prism: it is real refracting geometry, not a sticker.'
        ],
        try: ['object.create("concave-mirror")'],
        lab: { href: 'labs/optics.html', label: 'Do the maths: Thin lenses laboratory' }
      }
    },
    {
      id: 'mechanics',
      name: 'Mechanics Bench',
      tagline: 'Pendulums, springs and things that roll',
      icon: IC.mechanics,
      accent: '#2FA98C',
      grid: false,
      camera: { theta: 0.55, phi: 1.12, radius: 2.35, target: [0, 0.18, 0.02] },
      objects: [
        { model: 'pendulum-stand', position: [-0.6, 0, -0.08], rotationY: 0.3 },
        { model: 'spring-helical', position: [0.0, 0, -0.2] },
        { model: 'inclined-plane', position: [0.58, 0, 0.02], rotationY: -0.12 },
        { model: 'dynamics-cart', position: [0.34, 0, 0.3], rotationY: 0.45 },
        { model: 'metre-rule', position: [-0.12, 0, 0.34], rotationY: 0.04 },
        { model: 'mass-holder', position: [-0.3, 0, 0.16] },
        { model: 'friction-block', position: [-0.78, 0, 0.24], rotationY: -0.4 },
        { model: 'stopwatch', position: [0.78, 0, 0.34], rotationY: -0.6 }
      ],
      guide: {
        title: 'Classic apparatus, hands on',
        intro: 'A pendulum, spring, incline, cart, ruler and stopwatch — the whole starter kit on one bench.',
        steps: [
          'Double-click anything to <b>zoom to it</b>; drag it anywhere on the bench.',
          'Time the pendulum, then check your timing in the linked lab — it computes the real period for you.',
          'Add slotted masses from <b>Add models</b> and set up a Hooke\'s law stretch.',
          'Roll the cart down the incline and say the energy chain out loud: mgh → ½mv².'
        ],
        try: ['object.create("newtons-cradle")', 'object.create("gyroscope")'],
        lab: { href: 'labs/pendulum.html', label: 'Do the maths: Pendulum laboratory' }
      }
    },
    {
      id: 'waves',
      name: 'Waves & Sound Bench',
      tagline: 'Ripples, forks and standing waves',
      icon: IC.waves,
      accent: '#35A88F',
      grid: false,
      camera: { theta: 0.45, phi: 1.1, radius: 2.25, target: [0.02, 0.18, -0.02] },
      objects: [
        { model: 'ripple-tank', position: [-0.12, 0, -0.05] },
        { model: 'tuning-fork', position: [0.5, 0, 0.22], rotationY: -0.8 },
        { model: 'resonance-box', position: [0.62, 0, 0.05], rotationY: -0.9 },
        { model: 'speaker-woofer', position: [0.72, 0, -0.28], rotationY: -2.35 },
        { model: 'audio-frequency-generator', position: [0.32, 0, -0.42], rotationY: 0.15 },
        { model: 'wave-spring', position: [-0.62, 0, 0.3], rotationY: 1.15 },
        { model: 'microphone', position: [0.44, 0, -0.05], rotationY: 2.6 }
      ],
      guide: {
        title: 'See a wave, hear a wave',
        intro: 'A ripple tank, tuning fork, loudspeaker and wave spring — waves you can watch and waves you can hear.',
        steps: [
          'Drop the camera low and look across the ripple tank — the water is a live moving surface.',
          'Set the generator to 440 Hz and picture the speaker cone pumping that sound out.',
          'Add a second tuning fork from <b>Add models</b>: 440 Hz + 444 Hz makes a 4 Hz wobble — beats.',
          'Check the real numbers in the linked waves lab.'
        ],
        try: ['object.create("standing-wave-demonstrator")'],
        lab: { href: 'labs/wave-on-string.html', label: 'Do the maths: Wave on a string laboratory' }
      }
    },
    {
      id: 'heat',
      name: 'Heat Bench',
      tagline: 'Calorimetry and thermal tricks',
      icon: IC.heat,
      accent: '#EFA13F',
      grid: false,
      camera: { theta: 0.45, phi: 1.12, radius: 2.05, target: [0.02, 0.18, 0.02] },
      objects: [
        { model: 'hotplate-heater', position: [-0.05, 0, 0.0] },
        { model: 'beaker', position: [-0.05, 0.075, 0.0] },
        { model: 'calorimeter', position: [-0.48, 0, -0.06] },
        { model: 'liquid-thermometer', position: [0.28, 0, 0.2], rotationY: 0.8 },
        { model: 'vacuum-flask', position: [0.5, 0, -0.08] },
        { model: 'bimetallic-strip', position: [-0.2, 0, 0.3], rotationY: 0.15 },
        { model: 'digital-thermometer-probe', position: [0.66, 0, 0.26], rotationY: -0.5 }
      ],
      guide: {
        title: 'Heat things up, carefully',
        intro: 'Hotplate, beaker, calorimeter, thermometers and a vacuum flask — everything the heat chapters talk about.',
        steps: [
          'Look closely at the beaker under the lamp — real transparent glass, not a texture trick.',
          'Plan a calorimetry run: hot metal into the calorimeter. What stays constant, what changes?',
          'Compare the vacuum flask with an open beaker — which loses heat faster, and why?',
          'Get the real equilibrium temperature in the linked lab.'
        ],
        try: ['object.create("stirling-engine")'],
        lab: { href: 'labs/thermal-equilibrium.html', label: 'Do the maths: Thermal equilibrium lab' }
      }
    },
    {
      id: 'magnetism',
      name: 'Magnetism Bench',
      tagline: 'Fields, coils and induction',
      icon: IC.magnet,
      accent: '#8067E0',
      grid: false,
      camera: { theta: 0.5, phi: 1.12, radius: 2.15, target: [0, 0.18, 0.02] },
      objects: [
        { model: 'solenoid', position: [-0.15, 0, -0.08] },
        { model: 'galvanometer', position: [0.42, 0, 0.2], rotationY: -0.5 },
        { model: 'bar-magnet', position: [-0.58, 0, 0.24], rotationY: 0.5 },
        { model: 'bar-magnet', position: [-0.44, 0, 0.12], rotationY: 0.5 },
        { model: 'horseshoe-magnet', position: [0.68, 0, -0.14], rotationY: 0.8 },
        { model: 'magnetic-compass', position: [0.08, 0, 0.32] },
        { model: 'dc-motor-model', position: [0.72, 0, 0.3], rotationY: -0.3 }
      ],
      guide: {
        title: 'Magnets, coils and a moving needle',
        intro: 'Magnets, compasses, a coil and a meter — everything Faraday and Lenz need.',
        steps: [
          'Line up the compasses from north to south and build the field map on the bench.',
          'Predict: a magnet dropped through the coil — which way will the needle kick? The linked lab shows the real kick.',
          'Press <b>Wire</b> (W) and connect the coil to the meter, then Run.',
          'Orbit the DC motor — rotor, brushes and commutator are all separate moving parts.'
        ],
        try: ['object.create("electromagnet")'],
        lab: { href: 'labs/faraday.html', label: 'Do the maths: Induction laboratory' }
      }
    },
    {
      id: 'sandbox',
      name: 'Free Sandbox',
      tagline: 'All 207 models, total freedom',
      icon: IC.sandbox,
      accent: '#3E4F6D',
      grid: true,
      camera: { theta: 0.65, phi: 1.14, radius: 2.5, target: [0, 0.18, 0] },
      objects: [],
      guide: {
        title: 'Your bench, your rules',
        intro: 'An empty bench, 200+ models and the full toolkit. Build anything.',
        steps: [
          'Open <b>Add models</b> and drop parts onto the bench — drag them anywhere.',
          'Press <b>Wire</b> (W), connect glowing terminals, then press <b>Run</b> in the Circuit panel.',
          'Type any equation in the <b>Equation Studio</b> below — it draws while you type.',
          'Save keeps your scene in this browser; Export downloads it as a file.'
        ],
        try: ['help', 'demo("led")'],
        lab: null
      }
    }
  ];

  function get(id) {
    for (var i = 0; i < BENCHES.length; i++) if (BENCHES[i].id === id) return BENCHES[i];
    return null;
  }

  P.benches = {
    all: function () { return BENCHES; },
    get: get,
    icons: IC,
    /* validate every bench against the live registry (used by tests + boot).
       Wire endpoints reference bench OBJECT ids (e.g. 'bat'), which map to
       models through the bench's own objects list — not the registry directly. */
    validate: function (registry) {
      var errs = [];
      BENCHES.forEach(function (b) {
        var objModel = {};   // object id -> model id
        (b.objects || []).forEach(function (o, i) {
          var d = registry.get(o.model);
          if (!d) errs.push(b.id + ': object ' + i + ' references unknown model "' + o.model + '"');
          if (o.id) objModel[o.id] = o.model;
        });
        (b.wires || []).forEach(function (w, i) {
          var a = String(w[0]).split('.'), c = String(w[1]).split('.');
          [['a', a], ['c', c]].forEach(function (side) {
            var objId = side[1][0], term = side[1][1];
            var modelId = objModel[objId];
            if (!modelId) { errs.push(b.id + ': wire ' + i + ' references unknown object "' + objId + '"'); return; }
            var d = registry.get(modelId);
            if (d && !d.connectors.some(function (t) { return t.id === term; })) {
              errs.push(b.id + ': wire ' + i + ' "' + w[0] + '" has no terminal "' + term + '" on ' + modelId);
            }
          });
        });
      });
      return errs;
    }
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
