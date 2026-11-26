/* Nerdlyy Physics Playground — model registry.
   Central catalogue of every procedural model. Model modules call
   registry.register(def) at load time; createModel(id, opts) builds a live
   THREE.Group carrying normalized metadata (identity, params, sim info,
   terminal positions recorded by the factory itself via PT.mark()).

   audit() instantiates every registered model and validates geometry,
   materials, transforms, bounding boxes and connector metadata. It runs in
   the browser (gallery diagnostics) and in Node (automated tests). */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var defs = {};            // id -> def
  var order = [];           // stable insertion order
  var dupIds = [];

  var CATEGORIES = {
    electronics: 'Electronics components',
    instruments: 'Laboratory instruments',
    mechanics: 'Mechanics and materials',
    optics: 'Optics',
    waves: 'Waves and sound',
    fluids: 'Fluids and pressure',
    thermodynamics: 'Thermodynamics',
    magnetism: 'Electromagnetism',
    astronomy: 'Astronomy',
    modern: 'Modern and nuclear physics'
  };

  /* Derive a human-readable name from a registry id ("resistor-axial" →
     "Resistor axial"), used as a guaranteed fallback so the catalogue can
     never render an empty name — even if a def forgets its `name`. */
  function prettyName(id) {
    var ACR = { led: 'LED', lcd: 'LCD', ic: 'IC', dc: 'DC', ac: 'AC', hv: 'HV', ir: 'IR', rgb: 'RGB', usb: 'USB', mm: 'mm', hc49: '(HC-49)', to92: '(TO-92)', to220: '(TO-220)', to5: '(TO-5)', dip8: '(DIP-8)', dip6: '(DIP-6)', dip14: '(DIP-14)', pp3: '(PP3)' };
    return String(id).split('-').map(function (w) {
      var lw = w.toLowerCase();
      if (ACR[lw]) return ACR[lw];
      if (/^\d/.test(w)) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join(' ').replace(/\s+/g, ' ').trim();
  }

  function register(def) {
    if (!def || !def.id) throw new Error('registry.register: def.id required');
    if (defs[def.id]) { dupIds.push(def.id); return; }
    if (!CATEGORIES[def.category]) throw new Error('registry: unknown category "' + def.category + '" for ' + def.id);
    if (typeof def.create !== 'function') throw new Error('registry: def.create must be a function for ' + def.id);
    // GUARANTEED display name: def.name, else curated description table entry,
    // else a readable derivation from the id — never empty, never "undefined".
    def.name = (def.name && String(def.name).trim()) ||
      (P.MODEL_NAMES && P.MODEL_NAMES[def.id]) ||
      prettyName(def.id);
    // every model must present a human-readable description to the UI
    def.description = def.description ||
      (P.MODEL_DESCRIPTIONS && P.MODEL_DESCRIPTIONS[def.id]) ||
      (CATEGORIES[def.category] + ' — ' + ((def.connectors || []).length ? (def.connectors.length + ' terminal(s)') : 'visual apparatus'));
    def.tags = def.tags || [];
    def.connectors = def.connectors || [];
    def.params = def.params || [];
    def.scalable = def.scalable !== false;
    defs[def.id] = def;
    order.push(def.id);
  }

  function get(id) { return defs[id] || null; }
  function all() { return order.map(function (id) { return defs[id]; }); }
  function ids() { return order.slice(); }
  function byCategory() {
    var out = {};
    for (var c in CATEGORIES) out[c] = [];
    for (var i = 0; i < order.length; i++) out[defs[order[i]].category].push(defs[order[i]]);
    return out;
  }

  function defaultsFor(def) {
    var p = {};
    for (var i = 0; i < def.params.length; i++) p[def.params[i].key] = def.params[i].default;
    return p;
  }

  /* Build a live model instance with normalized userData. */
  function createModel(id, opts) {
    var def = defs[id];
    if (!def) throw new Error('Unknown model id: "' + id + '". Registered ids: ' + order.length);
    opts = opts || {};
    var THREE = P.THREE;
    var group = def.create(opts);
    if (!group || !group.isObject3D) throw new Error('Model ' + id + ': create() did not return a THREE.Object3D');
    if (!group.isGroup) { var g = new THREE.Group(); g.add(group); group = g; }
    var params = defaultsFor(def);
    for (var k in opts) if (k !== 'name' && k !== 'position') params[k] = opts[k];
    group.userData.modelId = id;
    group.userData.def = def;
    group.userData.name = opts.name || def.name;
    group.userData.category = def.category;
    group.userData.params = params;
    group.userData.sim = def.sim || null;
    group.userData.objectId = null; // engine assigns stable unique id
    group.userData.auditTags = def.tags.slice();
    group.updateMatrixWorld(true);
    // derive terminal list: collect marks from the object tree (factories may
    // register terminals on nested sub-groups) and cross-reference the marker
    // meshes placed by PT.mark().
    var pos = {};
    var dupTermIds = [];
    group.traverse(function (o) {
      if (o.userData && o.userData.terminalPositions) {
        var tp = o.userData.terminalPositions;
        for (var k in tp) {
          if (pos[k]) dupTermIds.push(k);
          pos[k] = tp[k];
        }
      }
    });
    group.userData.terminalPositions = pos;
    var terminals = [];
    for (var tid in pos) {
      var marker = group.getObjectByName('term:' + tid);
      terminals.push({
        id: tid,
        kind: marker ? marker.userData.terminalKind : 'mechanical',
        polarity: marker ? marker.userData.polarity : null,
        local: pos[tid].clone ? pos[tid].clone() : new THREE.Vector3(pos[tid].x, pos[tid].y, pos[tid].z)
      });
    }
    group.userData.terminals = terminals;
    group.userData.duplicateTerminalIds = dupTermIds;
    var box = new THREE.Box3().setFromObject(group);
    group.userData.size = box.getSize(new THREE.Vector3());
    group.userData.baseBox = box;
    return group;
  }

  /* ---------- audit ---------- */

  function finiteVec(v) {
    return isFinite(v.x) && isFinite(v.y) && isFinite(v.z);
  }

  function auditModel(def) {
    var problems = [];
    var tris = 0, meshes = 0;
    var t0 = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var group;
    try {
      group = createModel(def.id);
    } catch (e) {
      return { id: def.id, ok: false, tris: 0, ms: 0, problems: ['factory threw: ' + e.message] };
    }
    var ms = ((typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now()) - t0;
    var box = new (P.THREE.Box3)().setFromObject(group);
    var size = box.getSize(new (P.THREE.Vector3)());
    if (!isFinite(size.x) || !isFinite(size.y) || !isFinite(size.z)) problems.push('bounding box not finite');
    if (size.x <= 0 || size.y <= 0 || size.z <= 0) problems.push('degenerate bounding box ' + JSON.stringify({ x: +size.x.toFixed(4), y: +size.y.toFixed(4), z: +size.z.toFixed(4) }));
    if (size.x > 6 || size.y > 6 || size.z > 6) problems.push('implausibly large model (' + size.x.toFixed(2) + 'm)');
    if (!group.children.length) problems.push('no children meshes');
    var badMat = 0, emptyGeo = 0, nanT = 0;
    group.traverse(function (o) {
      if (o.isMesh) {
        meshes++;
        var g = o.geometry;
        if (!g || !g.attributes || !g.attributes.position || g.attributes.position.count === 0) { emptyGeo++; return; }
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
        var m = o.material;
        if (!m || (!m.isMaterial)) badMat++;
        if (!isFinite(o.position.x + o.position.y + o.position.z + o.scale.x + o.scale.y + o.scale.z)) nanT++;
      }
      if (!finiteVec(o.position) || !finiteVec(o.scale)) nanT++;
    });
    if (emptyGeo) problems.push(emptyGeo + ' mesh(es) with empty geometry');
    if (badMat) problems.push(badMat + ' mesh(es) with invalid material');
    if (nanT) problems.push(nanT + ' object(s) with NaN/Infinite transforms');
    if (meshes === 0) problems.push('no meshes produced');
    if (tris > 80000) problems.push('triangle budget exceeded: ' + Math.round(tris));

    // connector metadata cross-check
    var pos = group.userData.terminalPositions || {};
    var factoryIds = Object.keys(pos);
    var declared = def.connectors.map(function (c) { return c.id; });
    for (var i = 0; i < declared.length; i++) {
      if (factoryIds.indexOf(declared[i]) === -1) problems.push('connector "' + declared[i] + '" declared but not marked by factory');
    }
    for (var j = 0; j < factoryIds.length; j++) {
      if (declared.indexOf(factoryIds[j]) === -1) problems.push('terminal "' + factoryIds[j] + '" marked by factory but missing from def.connectors');
    }
    if (group.userData.duplicateTerminalIds && group.userData.duplicateTerminalIds.length) {
      problems.push('duplicate terminal ids: ' + group.userData.duplicateTerminalIds.join(', '));
    }
    // terminal positions inside bounding box (with 5% slack)
    for (var tid in pos) {
      var v = pos[tid];
      var sx = size.x * 1.05 + 0.002, sy = size.y * 1.05 + 0.002, sz = size.z * 1.05 + 0.002;
      var cx = (box.min.x + box.max.x) / 2, cy = (box.min.y + box.max.y) / 2, cz = (box.min.z + box.max.z) / 2;
      if (Math.abs(v.x - cx) > sx / 2 || Math.abs(v.y - cy) > sy / 2 || Math.abs(v.z - cz) > sz / 2) {
        problems.push('terminal "' + tid + '" lies outside bounding box');
      }
    }
    // params sanity
    for (var p = 0; p < def.params.length; p++) {
      var pm = def.params[p];
      if (pm.type === 'number' && typeof pm.default !== 'number') problems.push('param ' + pm.key + ': non-numeric default');
      if (pm.type === 'number' && pm.min != null && pm.max != null && (pm.default < pm.min || pm.default > pm.max)) problems.push('param ' + pm.key + ': default outside range');
      if (pm.type === 'select' && (!pm.options || !pm.options.length)) problems.push('param ' + pm.key + ': select without options');
    }
    var terminals = group.userData.terminals || [];
    return {
      id: def.id, ok: problems.length === 0, tris: Math.round(tris), meshes: meshes,
      ms: Math.round(ms * 10) / 10, problems: problems, terminals: terminals.length
    };
  }

  function audit(opts) {
    opts = opts || {};
    var results = [];
    for (var i = 0; i < order.length; i++) {
      var r = auditModel(defs[order[i]]);
      results.push(r);
      if (opts.progress) opts.progress(i + 1, order.length, r);
    }
    var failed = results.filter(function (r) { return !r.ok; });
    return {
      pass: failed.length === 0,
      total: results.length,
      failedCount: failed.length,
      dupIds: dupIds.slice(),
      results: results,
      failed: failed
    };
  }

  /* Coverage floor per category used by automated tests to guarantee the
     catalogue stays broad (not a claim of exhaustive coverage). */
  var MIN_PER_CATEGORY = {
    electronics: 20, instruments: 8, mechanics: 18, optics: 10, waves: 8,
    fluids: 10, thermodynamics: 8, magnetism: 8, astronomy: 6, modern: 6
  };

  P.registry = {
    CATEGORIES: CATEGORIES,
    MIN_PER_CATEGORY: MIN_PER_CATEGORY,
    register: register,
    get: get,
    all: all,
    ids: ids,
    byCategory: byCategory,
    createModel: createModel,
    defaultsFor: defaultsFor,
    audit: audit,
    _defs: defs
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
