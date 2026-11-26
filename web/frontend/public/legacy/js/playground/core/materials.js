/* Nerdlyy Physics Playground — shared material library.
   Materials are cached by key and reused across models to keep GPU
   state changes and shader programs low. Colors accept hex strings. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var cache = {};

  function mk(key, params) {
    if (cache[key]) return cache[key];
    var THREE = P.THREE;
    var m = new THREE.MeshStandardMaterial(params);
    cache[key] = m;
    return m;
  }

  function hex(c) { return String(c || '#888888').toLowerCase(); }

  var M = {
    /* --- generic families (parameterized, cached) --- */
    metal: function (c, rough) { return mk('metal:' + hex(c) + ':' + (rough || 0.35), { color: c, metalness: 0.92, roughness: rough != null ? rough : 0.35 }); },
    plastic: function (c, rough) { return mk('plastic:' + hex(c) + ':' + (rough || 0.55), { color: c, metalness: 0.03, roughness: rough != null ? rough : 0.55 }); },
    rubber: function (c) { return mk('rubber:' + hex(c || '#17181c'), { color: c || '#17181c', metalness: 0, roughness: 0.95 }); },
    ceramic: function (c) { return mk('ceramic:' + hex(c || '#d9cfae'), { color: c || '#d9cfae', metalness: 0.02, roughness: 0.42 }); },
    glass: function (c) {
      var key = 'glass:' + hex(c || '#dfeef2');
      if (cache[key]) return cache[key];
      var THREE = P.THREE;
      var m = new THREE.MeshStandardMaterial({ color: c || '#dfeef2', metalness: 0, roughness: 0.06, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
      cache[key] = m;
      return m;
    },
    emissive: function (c, i) { return mk('emit:' + hex(c) + ':' + (i != null ? i : 1), { color: c, emissive: c, emissiveIntensity: i != null ? i : 1, roughness: 0.4, metalness: 0 }); },

    /* --- named physics-lab materials --- */
    copper: function () { return mk('cu', { color: '#b87333', metalness: 0.95, roughness: 0.28 }); },
    copperWire: function () { return mk('cuw', { color: '#c88a4a', metalness: 0.85, roughness: 0.35 }); },
    gold: function () { return mk('au', { color: '#d4af37', metalness: 0.95, roughness: 0.22 }); },
    silver: function () { return mk('ag', { color: '#c8ccd2', metalness: 0.95, roughness: 0.2 }); },
    steel: function () { return mk('steel', { color: '#9aa0a8', metalness: 0.9, roughness: 0.38 }); },
    darkSteel: function () { return mk('dsteel', { color: '#4a4e55', metalness: 0.85, roughness: 0.45 }); },
    brass: function () { return mk('brass', { color: '#b5985a', metalness: 0.9, roughness: 0.3 }); },
    aluminium: function () { return mk('al', { color: '#cfd3d8', metalness: 0.85, roughness: 0.4 }); },
    ironCore: function () { return mk('iron', { color: '#6d7076', metalness: 0.75, roughness: 0.55 }); },
    ferrite: function () { return mk('ferrite', { color: '#2b2e33', metalness: 0.1, roughness: 0.75 }); },
    pcbGreen: function () { return mk('pcbg', { color: '#14522e', metalness: 0.1, roughness: 0.5 }); },
    pcbBlue: function () { return mk('pcbb', { color: '#1b3a6b', metalness: 0.1, roughness: 0.5 }); },
    solderMask: function (c) { return mk('mask:' + hex(c), { color: c || '#1d5c38', metalness: 0.08, roughness: 0.42 }); },
    wood: function (c) { return mk('wood:' + hex(c || '#a0763f'), { color: c || '#a0763f', metalness: 0, roughness: 0.72 }); },
    paint: function (c) { return mk('paint:' + hex(c), { color: c, metalness: 0.05, roughness: 0.35 }); },
    chalk: function () { return mk('chalk', { color: '#f0f0ec', metalness: 0, roughness: 0.9 }); },
    water: function () { return mk('water', { color: '#3f8fc2', metalness: 0, roughness: 0.08, transparent: true, opacity: 0.45 }); },
    oil: function () { return mk('oil', { color: '#c2a23f', metalness: 0, roughness: 0.15, transparent: true, opacity: 0.5 }); },
    mercury: function () { return mk('hg', { color: '#b8bdc4', metalness: 0.95, roughness: 0.12 }); },
    plasma: function (c) { return mk('plasma:' + hex(c), { color: c, emissive: c, emissiveIntensity: 2.2, roughness: 0.2, transparent: true, opacity: 0.85 }); },
    carbon: function () { return mk('carbon', { color: '#26282b', metalness: 0.05, roughness: 0.85 }); },
    ledLens: function (c) { return mk('ledlens:' + hex(c), { color: c, emissive: c, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.82 }); },
    concrete: function () { return mk('concrete', { color: '#8f8d86', metalness: 0, roughness: 0.9 }); },
    blackboard: function () { return mk('blackboard', { color: '#20302c', metalness: 0.02, roughness: 0.82 }); },

    /* Textured (browser only; null in Node -> callers fall back). */
    map: function (tex, base) {
      if (!tex) return base || M.plastic('#cccccc');
      var key = 'map:' + tex.uuid + ':' + (base ? base.uuid : '');
      if (cache[key]) return cache[key];
      var THREE = P.THREE;
      var m = new THREE.MeshStandardMaterial({
        color: base ? base.color.getHex() : 0xffffff,
        metalness: base ? base.metalness : 0.05,
        roughness: base ? base.roughness : 0.6,
        map: tex
      });
      cache[key] = m;
      return m;
    },

    /* Physical glass for optics (transmission-based). */
    opticalGlass: function (c) {
      var key = 'optglass:' + hex(c || '#eef4f8');
      if (cache[key]) return cache[key];
      var THREE = P.THREE;
      var m = new THREE.MeshPhysicalMaterial({
        color: c || '#eef4f8', metalness: 0, roughness: 0.03,
        transmission: 0.92, thickness: 0.02, ior: 1.52,
        transparent: true, opacity: 1, side: THREE.DoubleSide,
        clearcoat: 0.6, clearcoatRoughness: 0.08
      });
      cache[key] = m;
      return m;
    },
    mirror: function () {
      var key = 'mirror';
      if (cache[key]) return cache[key];
      var THREE = P.THREE;
      var m = new THREE.MeshStandardMaterial({ color: '#e8ecf2', metalness: 1, roughness: 0.04 });
      cache[key] = m;
      return m;
    },

    disposeAll: function () {
      for (var k in cache) { if (cache[k] && cache[k].dispose) cache[k].dispose(); delete cache[k]; }
    }
  };

  P.materials = M;
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
