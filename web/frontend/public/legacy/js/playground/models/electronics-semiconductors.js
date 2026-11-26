/* Nerdlyy Physics Playground — Electronics model factories (part 2: semiconductors).
   Transistors, ICs, regulator, optocoupler, thyristor. Package builders are
   shared so pin geometry and terminal registration stay consistent. */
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

  /* TO-92 three-lead: id mapping (b,c,e / g,d,s / pinN). */
  function registerTo92(id, name, desc, tags, sim, params, pinNames) {
    R.register({
      id: id, name: name, category: 'electronics', description: desc, tags: tags,
      connectors: pinNames.map(function (pn) { return { id: pn.id, name: pn.name }; }),
      params: params, sim: sim,
      create: function () {
        var g = H.to92(id.toUpperCase().slice(0, 6));
        // rename terminals per device
        var map = { pin1: pinNames[0].id, pin2: pinNames[1].id, pin3: pinNames[2].id };
        var ud = g.userData.terminalPositions;
        var renames = [['pin1', map.pin1], ['pin2', map.pin2], ['pin3', map.pin3]];
        for (var i = 0; i < 3; i++) {
          ud[renames[i][1]] = ud[renames[i][0]];
          delete ud[renames[i][0]];
          var mm = g.getObjectByName('term:' + renames[i][0]);
          if (mm) { mm.name = 'term:' + renames[i][1]; mm.userData.terminalId = renames[i][1]; }
        }
        return g;
      }
    });
  }

  registerTo92('transistor-npn-to92', 'NPN transistor (TO-92)', 'Small-signal NPN BJT in TO-92 with lead-forming flat face and marking.',
    ['component', 'transistor', 'semiconductor'],
    { type: 'bjt', polarity: 'npn' },
    [{ key: 'beta', label: 'Current gain beta', type: 'number', min: 20, max: 500, step: 5, default: 200, unit: '' },
     { key: 'vbeOn', label: 'Base-emitter drop', type: 'number', min: 0.4, max: 1.0, step: 0.01, default: 0.7, unit: 'V' }],
    [{ id: 'b', name: 'Base' }, { id: 'c', name: 'Collector' }, { id: 'e', name: 'Emitter' }]);

  registerTo92('transistor-pnp-to92', 'PNP transistor (TO-92)', 'Small-signal PNP BJT in TO-92 package.',
    ['component', 'transistor', 'semiconductor'],
    { type: 'bjt', polarity: 'pnp' },
    [{ key: 'beta', label: 'Current gain beta', type: 'number', min: 20, max: 500, step: 5, default: 180, unit: '' },
     { key: 'vbeOn', label: 'Base-emitter drop', type: 'number', min: 0.4, max: 1.0, step: 0.01, default: 0.7, unit: 'V' }],
    [{ id: 'b', name: 'Base' }, { id: 'c', name: 'Collector' }, { id: 'e', name: 'Emitter' }]);

  registerTo92('jfet-to92', 'JFET (TO-92)', 'N-channel junction FET for analog switching and amplifiers.',
    ['component', 'jfet', 'semiconductor'],
    { type: 'jfet' },
    [{ key: 'vto', label: 'Pinch-off voltage Vto', type: 'number', min: -8, max: -0.5, step: 0.1, default: -2, unit: 'V' }],
    [{ id: 'g', name: 'Gate' }, { id: 'd', name: 'Drain' }, { id: 's', name: 'Source' }]);

  R.register({
    id: 'mosfet-to220', name: 'MOSFET (TO-220)', category: 'electronics',
    description: 'N-channel power MOSFET in TO-220 with insulated gate marking and metal tab.',
    tags: ['component', 'mosfet', 'semiconductor'],
    connectors: [{ id: 'g', name: 'Gate' }, { id: 'd', name: 'Drain' }, { id: 's', name: 'Source' }],
    params: [{ key: 'vto', label: 'Threshold voltage Vto', type: 'number', min: 0.5, max: 6, step: 0.1, default: 2.2, unit: 'V' },
             { key: 'k', label: 'Transconductance factor K', type: 'number', min: 0.01, max: 20, step: 0.01, default: 1.5, unit: 'A/V^2' }],
    sim: { type: 'mosfet' },
    create: function () { return H.to220('IRF540', '#33363c', { pin1: 'g', pin2: 'd', pin3: 's' }); }
  });

  R.register({
    id: 'thyristor-to220', name: 'Thyristor (SCR)', category: 'electronics',
    description: 'TO-220 SCR for controlled rectification experiments.',
    tags: ['component', 'thyristor', 'semiconductor'],
    connectors: [{ id: 'a', name: 'Anode' }, { id: 'k', name: 'Cathode' }, { id: 'g', name: 'Gate' }],
    params: [{ key: 'holdingCurrent', label: 'Holding current', type: 'number', min: 0.0001, max: 0.05, step: 0.0001, default: 0.005, unit: 'A' }],
    sim: null,
    create: function () { return H.to220('SCR', '#8a3030', { pin1: 'k', pin2: 'a', pin3: 'g' }); }
  });

  R.register({
    id: 'regulator-to220', name: 'Voltage regulator 7805', category: 'electronics',
    description: 'Linear 5 V regulator in TO-220 with heatsink tab and pin marking.',
    tags: ['component', 'regulator', 'power'],
    connectors: [{ id: 'in', name: 'Input' }, { id: 'gnd', name: 'Ground' }, { id: 'out', name: 'Output' }],
    params: [{ key: 'vout', label: 'Output voltage', type: 'number', min: 1.2, max: 24, step: 0.1, default: 5, unit: 'V' }],
    sim: { type: 'regulator', voutParam: 'vout' },
    create: function () { return H.to220('L7805', '#4b5361', { pin1: 'in', pin2: 'gnd', pin3: 'out' }); }
  });

  R.register({
    id: 'opamp-dip8', name: 'Op-amp (DIP-8)', category: 'electronics',
    description: 'General-purpose op-amp in DIP-8: inverting/non-inverting inputs, output, supply pins.',
    tags: ['component', 'opamp', 'ic'],
    connectors: [
      { id: 'in1-', name: 'IN1− (pin 2)' }, { id: 'in1+', name: 'IN1+ (pin 3)' },
      { id: 'v-', name: 'V− supply (pin 4)', polarity: '-' }, { id: 'out1', name: 'OUT1 (pin 6)' },
      { id: 'v+', name: 'V+ supply (pin 7)', polarity: '+' }
    ],
    params: [{ key: 'vcc', label: 'Positive rail', type: 'number', min: 1.5, max: 18, step: 0.5, default: 9, unit: 'V' },
             { key: 'vee', label: 'Negative rail', type: 'number', min: -18, max: -1.5, step: 0.5, default: -9, unit: 'V' }],
    sim: { type: 'opamp' },
    create: function () { return H.dipPackage(4, { label: 'TL072', sub: 'JFET DUAL OP-AMP', pinMap: { pin2: 'in1-', pin3: 'in1+', pin4: 'v-', pin6: 'out1', pin7: 'v+' }, dropPins: ['pin1', 'pin5', 'pin8'] }); }
  });

  R.register({
    id: 'timer-555-dip8', name: '555 timer (DIP-8)', category: 'electronics',
    description: 'NE555 precision timer in DIP-8 for astable/monostable experiments.',
    tags: ['component', 'timer', 'ic'],
    connectors: [
      { id: 'gnd', name: 'GND (pin 1)', polarity: '-' }, { id: 'trigger', name: 'TRIG (pin 2)' },
      { id: 'output', name: 'OUT (pin 3)' }, { id: 'reset', name: 'RESET (pin 4)' },
      { id: 'control', name: 'CTRL (pin 5)' }, { id: 'threshold', name: 'THRES (pin 6)' },
      { id: 'discharge', name: 'DISCH (pin 7)' }, { id: 'vcc', name: 'VCC (pin 8)', polarity: '+' }
    ],
    params: [],
    sim: null,
    create: function () { return H.dipPackage(4, { label: 'NE555', sub: 'TIMER', pinMap: { pin1: 'gnd', pin2: 'trigger', pin3: 'output', pin4: 'reset', pin5: 'control', pin6: 'threshold', pin7: 'discharge', pin8: 'vcc' } }); }
  });

  R.register({
    id: 'logic-dip14', name: 'Logic IC (DIP-14)', category: 'electronics',
    description: 'Quad logic gate IC in DIP-14 with pin-1 notch and part marking.',
    tags: ['component', 'logic', 'ic'],
    connectors: (function () {
      var out = [];
      for (var i = 1; i <= 14; i++) out.push({ id: 'pin' + i, name: 'Pin ' + i });
      return out;
    })(),
    params: [],
    sim: null,
    create: function () { return H.dipPackage(7, { label: '74HC00', sub: 'QUAD NAND' }); }
  });

  R.register({
    id: 'optocoupler-dip6', name: 'Optocoupler (DIP-6)', category: 'electronics',
    description: 'Phototransistor optocoupler in white DIP-6; input LED electrically isolated from output.',
    tags: ['component', 'optocoupler', 'ic'],
    connectors: [
      { id: 'anode', name: 'LED anode (pin 1)', polarity: 'anode' }, { id: 'cathode', name: 'LED cathode (pin 2)', polarity: 'cathode' },
      { id: 'emit', name: 'Emitter (pin 4)' }, { id: 'collect', name: 'Collector (pin 5)' }, { id: 'base', name: 'Base (pin 6)' }
    ],
    params: [{ key: 'ctr', label: 'Current transfer ratio', type: 'number', min: 0.1, max: 5, step: 0.05, default: 1, unit: '' }],
    sim: null,
    create: function () {
      var g = H.dipPackage(3, {});
      var tex = TX.label([{ t: 'PC817', size: 0.36, color: '#26282c' }], { bg: '#e8e6df', w: 128, h: 64 });
      if (tex) {
        var plate = mesh(new (P.THREE.PlaneGeometry)(0.008, 0.004), new (P.THREE.MeshStandardMaterial)({ map: tex, roughness: 0.6 }), 0, 0.0033, 0);
        plate.rotation.x = -Math.PI / 2;
        g.add(plate);
      }
      // remap the 6 pins to optocoupler names
      var ud = g.userData.terminalPositions;
      var map = { pin1: 'anode', pin2: 'cathode', pin3: 'nc1', pin4: 'emit', pin5: 'collect', pin6: 'base' };
      for (var old in map) {
        if (map[old] === 'nc1') { delete ud[old]; var dm = g.getObjectByName('term:' + old); if (dm) g.remove(dm); continue; }
        ud[map[old]] = ud[old]; delete ud[old];
        var mm = g.getObjectByName('term:' + old);
        if (mm) { mm.name = 'term:' + map[old]; mm.userData.terminalId = map[old]; }
      }
      return g;
    }
  });

  /* Photodiode: TO-can with lens window. */
  R.register({
    id: 'photodiode-to5', name: 'Photodiode (TO-5)', category: 'electronics',
    description: 'TO-5 photodiode with polished lens window for light-detection experiments.',
    tags: ['component', 'photodiode', 'sensor'],
    connectors: [{ id: 'anode', name: 'Anode', polarity: 'anode' }, { id: 'cathode', name: 'Cathode', polarity: 'cathode' }],
    params: [{ key: 'responsivity', label: 'Responsivity', type: 'number', min: 0.1, max: 1, step: 0.05, default: 0.5, unit: 'A/W' }],
    sim: null,
    create: function () {
      var g = G();
      var r = 0.003, legH = 0.006;
      var legGeo = new (P.THREE.CylinderGeometry)(0.0004, 0.0004, legH, 8);
      g.add(mesh(legGeo, M.silver(), -0.0018, legH / 2, 0));
      g.add(mesh(legGeo, M.silver(), 0.0018, legH / 2, 0));
      var can = mesh(new (P.THREE.CylinderGeometry)(r, r, 0.005, 20), M.metal('#b7bcc4', 0.28), 0, legH + 0.0025, 0);
      g.add(can);
      var lens = mesh(new (P.THREE.SphereGeometry)(r * 0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2.4), M.opticalGlass('#dfeaf4'), 0, legH + 0.005, 0);
      g.add(lens);
      PT.mark(g, 'anode', 'electrical', -0.0018, 0.001, 0, { polarity: 'anode', size: 0.0026 });
      PT.mark(g, 'cathode', 'electrical', 0.0018, 0.001, 0, { polarity: 'cathode', size: 0.0026 });
      return g;
    }
  });
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
