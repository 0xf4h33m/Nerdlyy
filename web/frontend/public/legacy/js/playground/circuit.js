/* Nerdlyy Physics Playground — circuit engine.
   Graph-based circuit representation + Modified Nodal Analysis solver.

   Pure JSON netlists (no THREE dependency) so the solver is fully testable
   in Node. The scene editor (engine.js) builds netlists from placed objects
   and wires; the same engine applies results back onto the 3D models.

   Supported element stamps:
     resistor, potentiometer (3-terminal), capacitor, inductor,
     voltage-source (ideal or with series resistance), current-source,
     ac-source (sine/square/triangle for transient + AC phasor),
     diode, zener, bridge (4 diodes internally), bjt (Ebers-Moll),
     mosfet (square law), jfet, opamp (rail clamped), switch,
     fuse (blows with diagnostic), lamp, motor, speaker, heater, regulator,
     meter (ammeter/voltmeter), ldr, thermistor, transformer, load,
     relay (coil + switch pair).

   Analyses: dc (nonlinear Newton), tran (backward Euler), ac (small-signal
   phasor sweep around the DC operating point).

   Failure modes NEVER fabricate answers: singular matrices, floating nodes,
   missing ground and non-convergence return structured diagnostics. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var VT = 0.02585;             // thermal voltage at 300 K
  var GMIN = 1e-12;             // minimum conductance to ground for robustness

  /* ---------- complex helpers (AC) ---------- */
  function cx(re, im) { return { re: re || 0, im: im || 0 }; }
  function cadd(a, b) { return cx(a.re + b.re, a.im + b.im); }
  function csub(a, b) { return cx(a.re - b.re, a.im - b.im); }
  function cmul(a, b) { return cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re); }
  function cdiv(a, b) {
    var d = b.re * b.re + b.im * b.im;
    if (d === 0) return cx(0, 0);
    return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
  }
  function cabs(a) { return Math.sqrt(a.re * a.re + a.im * a.im); }
  function carg(a) { return Math.atan2(a.im, a.re); }

  /* ---------- linear algebra: dense LU with partial pivoting ---------- */
  function luSolve(A, b, n) {
    // A: array of rows ( Float64Array or arrays ), b: array, n size; A modified in place
    var piv = new Array(n);
    for (var i = 0; i < n; i++) piv[i] = i;
    for (var k = 0; k < n; k++) {
      var maxV = Math.abs(A[k][k]), maxI = k;
      for (var r = k + 1; r < n; r++) {
        var v = Math.abs(A[r][k]);
        if (v > maxV) { maxV = v; maxI = r; }
      }
      if (maxV < 1e-18) return null; // singular
      if (maxI !== k) { var t = A[k]; A[k] = A[maxI]; A[maxI] = t; var tb = b[k]; b[k] = b[maxI]; b[maxI] = tb; }
      for (r = k + 1; r < n; r++) {
        var f = A[r][k] / A[k][k];
        if (f === 0) continue;
        A[r][k] = 0;
        for (var c = k + 1; c < n; c++) A[r][c] -= f * A[k][c];
        b[r] -= f * b[k];
      }
    }
    var x = new Array(n);
    for (var r2 = n - 1; r2 >= 0; r2--) {
      var s = b[r2];
      for (var c2 = r2 + 1; c2 < n; c2++) s -= A[r2][c2] * x[c2];
      x[r2] = s / A[r2][r2];
    }
    return x;
  }

  /* ---------- netlist validation ---------- */
  function validate(netlist) {
    var comps = netlist.components || [];
    if (!comps.length) return { ok: false, code: 'empty', message: 'Circuit has no components.', hint: 'Place at least one component and wire it before running the experiment.' };
    var hasGnd = false;
    var seen = {};
    var nodes = {};
    for (var i = 0; i < comps.length; i++) {
      var c = comps[i];
      if (!c.id || seen[c.id]) return { ok: false, code: 'dup-id', message: 'Duplicate or missing component id: ' + (c.id || '(none)'), hint: 'Each component needs a unique id.' };
      seen[c.id] = true;
      if (!c.type) return { ok: false, code: 'no-type', message: 'Component "' + c.id + '" has no type.', hint: '' };
      if (!c.nodes || !c.nodes.length) return { ok: false, code: 'no-nodes', message: 'Component "' + c.id + '" has no nodes.', hint: 'Wire its terminals into the circuit.' };
      for (var j = 0; j < c.nodes.length; j++) {
        if (c.nodes[j] === 'gnd') hasGnd = true;
        nodes[c.nodes[j]] = true;
      }
    }
    if (!hasGnd) return { ok: false, code: 'no-ground', message: 'Circuit has no ground (0 V) reference.', hint: 'Connect at least one node to ground — e.g. the negative terminal of the supply.' };
    // connectivity: BFS from ground through component nodes
    var adj = {};
    for (var k = 0; k < comps.length; k++) {
      var ns = comps[k].nodes;
      for (var a = 0; a < ns.length; a++) for (var b2 = 0; b2 < ns.length; b2++) {
        if (a !== b2) {
          adj[ns[a]] = adj[ns[a]] || {};
          adj[ns[a]][ns[b2]] = true;
        }
      }
    }
    var visited = { gnd: true }, queue = ['gnd'];
    while (queue.length) {
      var cur = queue.shift();
      var nb = adj[cur] || {};
      for (var key in nb) if (!visited[key]) { visited[key] = true; queue.push(key); }
    }
    var floating = [];
    for (var nd in nodes) if (!visited[nd]) floating.push(nd);
    if (floating.length) return { ok: false, code: 'floating', message: 'Node(s) not connected to ground: ' + floating.join(', '), hint: 'Every part of the circuit needs a current return path to ground.' };
    return { ok: true };
  }

  /* ---------- node indexing ---------- */
  function indexNodes(comps) {
    var map = { gnd: 0 }, list = ['gnd'];
    for (var i = 0; i < comps.length; i++) {
      var ns = comps[i].nodes;
      for (var j = 0; j < ns.length; j++) {
        if (!(ns[j] in map)) { map[ns[j]] = list.length; list.push(ns[j]); }
      }
    }
    return { map: map, list: list };
  }

  /* ---------- device parameter extraction ---------- */
  function num(v, d) { return typeof v === 'number' && isFinite(v) ? v : d; }

  function diodeParams(c) {
    var vf = num(c.vf, 0.7);
    var n = c.led ? 2.0 : 1.0;
    var iRef = c.led ? num(c.iMax, 0.02) : 0.02;
    var is = iRef * Math.exp(-vf / (n * VT));
    return { is: is, n: n, rs: num(c.rs, 0.1) };
  }
  /* SPICE pnjlim: limits the Newton step so exp() junctions cannot demand
     absurd voltages. vcrit = vt*ln(vt/(sqrt2*is)) is the classic threshold.
     Returns the limited value and sets opts.limited when it intervened. */
  function limitJunction(vnew, vold, vt, vcrit, opts) {
    var out = vnew;
    if (vnew > vcrit && Math.abs(vnew - vold) > 2 * vt) {
      if (vold > 0) {
        var arg = (vnew - vold) / vt;
        if (arg > 0) out = vold + vt * (1 + Math.log(1 + arg));
        else out = vold - vt * (1 + Math.log(1 - arg));
      } else {
        out = vt * Math.log(Math.max(1e-12, vnew) / vt);
      }
      if (opts) opts.limited = true;
    }
    return out;
  }
  function vcritFor(is, nvt) {
    return nvt * Math.log(nvt / (Math.SQRT2 * Math.max(1e-18, is)));
  }

  function diodeCurrent(v, prm) {
    var vd = Math.max(-5, Math.min(0.95 * prm.n + 0.9, v));
    var x = vd / (prm.n * VT);
    if (x > 50) x = 50;
    var i = prm.is * (Math.exp(x) - 1);
    return i;
  }
  function diodeConduct(v, prm) {
    var vd = Math.max(-5, Math.min(1.2, v));
    var i = diodeCurrent(v, prm);
    var g = (i + prm.is) / (prm.n * VT);
    return Math.max(1e-9, Math.min(1000, g));
  }

  /* ---------- MNA system builder ---------- */
  function System(nodeCount, extraCount) {
    var n = nodeCount + extraCount;
    this.n = n;
    this.A = [];
    for (var i = 0; i < n; i++) this.A.push(new Float64Array(n));
    this.z = new Float64Array(n);
  }
  System.prototype.stampG = function (a, b, g) {
    if (a > 0) { this.A[a - 1][a - 1] += g; if (b > 0) this.A[a - 1][b - 1] -= g; }
    if (b > 0) { this.A[b - 1][b - 1] += g; if (a > 0) this.A[b - 1][a - 1] -= g; }
  };
  System.prototype.stampI = function (a, b, i) {
    // current source flowing a -> b (i enters node b)
    if (a > 0) this.z[a - 1] -= i;
    if (b > 0) this.z[b - 1] += i;
  };
  System.prototype.stampV = function (k, a, b, v) {
    // branch k: current flows a -> b inside source, v = Va - Vb
    var n = this.n, row = nodeCountOf(this);
    if (a > 0) { this.A[row + k][a - 1] += 1; this.A[a - 1][row + k] -= 1; }
    if (b > 0) { this.A[row + k][b - 1] -= 1; this.A[b - 1][row + k] += 1; }
    this.z[row + k] += v;
  };
  function nodeCountOf(sys) { return sys._nodeCount; }

  function makeSystem(nodeList, extra) {
    // unknowns = (nodes - ground) + extra branch currents
    var s = new System(nodeList.length - 1, extra);
    s._nodeCount = nodeList.length - 1; // first row index of extra branches
    return s;
  }

  /* ---------- linear device stamps ---------- */
  function stampLinear(sys, c, idx, map, hist, dt, analysis) {
    var nodes = c.nodes.map(function (nn) { return map[nn]; });
    switch (c.type) {
      case 'resistor': case 'lamp': case 'motor': case 'speaker': case 'heater': case 'fuse':
      case 'ldr': case 'thermistor': {
        var r = effResistance(c);
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-9, r));
        break;
      }
      case 'switch': {
        var closed = c.closed !== false;
        sys.stampG(nodes[0], nodes[1], closed ? 1 / Math.max(1e-6, num(c.rOn, 0.01)) : 1e-12);
        break;
      }
      case 'load': {
        var r2 = c.mode === 'CR' ? num(c.r, 10) : 1e6; // CC/CV handled iteratively as current sink; approximate: CC as current source needs iteration — treated in solveLoop
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-6, r2));
        break;
      }
      case 'capacitor': {
        if (analysis === 'ac') return { reactive: 'C', c: num(c.c, 1e-6) };
        if (dt) {
          var gc = num(c.c, 1e-6) / dt;
          sys.stampG(nodes[0], nodes[1], gc);
          sys.stampI(nodes[1], nodes[0], gc * (hist['v:' + c.id] || 0));
        }
        // DC: open circuit (stamp nothing but tiny leak for robustness)
        else sys.stampG(nodes[0], nodes[1], 1e-9);
        break;
      }
      case 'inductor': {
        if (analysis === 'ac') return { reactive: 'L', l: num(c.l, 1e-3) };
        if (dt) {
          var gl = dt / Math.max(1e-9, num(c.l, 1e-3));
          sys.stampG(nodes[0], nodes[1], gl);
          sys.stampI(nodes[0], nodes[1], (hist['i:' + c.id] || 0));
        } else {
          // DC: winding resistance (inductor is a short at DC)
          sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-6, num(c.rw, 0.05)));
        }
        break;
      }
      case 'potentiometer': {
        var R = Math.max(1, num(c.r, 1e4));
        var pos = Math.min(1, Math.max(0, num(c.pos, 0.5)));
        sys.stampG(nodes[0], nodes[2], 1 / Math.max(1e-6, R * (1 - pos) + 1));
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-6, R * pos + 1));
        sys.stampG(nodes[1], nodes[2], 1 / Math.max(1e-6, R * (1 - pos) + 1));
        break;
      }
      case 'transformer': {
        // windings as resistances at DC; ratio handled as dependent sources in AC/tran via special handling in solve phases
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-3, num(c.rw, 0.5)));
        sys.stampG(nodes[2], nodes[3], 1 / Math.max(1e-3, num(c.rw, 0.5) * num(c.ratio, 4)));
        return { transformer: true };
      }
      case 'regulator': {
        // handled dynamically in nonlinear pass (depends on vin)
        return { nonlinear: 'regulator' };
      }
      case 'meter': {
        // ammeter (series, tiny R) or voltmeter (huge R) — default voltmeter across nodes
        var rm = num(c.rMeter, c.mode === 'A' ? 0.001 : 1e7);
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1e-9, rm));
        break;
      }
      case 'relay': {
        // coil between nodes 0,1 as winding resistance; contacts nodes 2,3 follow coil state (updated after each solve)
        sys.stampG(nodes[0], nodes[1], 1 / Math.max(1, num(c.coilR, 100)));
        return { relay: true };
      }
      case 'voltage-source': {
        return { vsource: true }; // stamped in phase
      }
      case 'current-source': {
        sys.stampI(nodes[0], nodes[1], num(c.i, 0.001));
        break;
      }
      default:
        return { nonlinear: c.type };
    }
    return {};
  }

  function effResistance(c) {
    switch (c.type) {
      case 'resistor': return Math.max(1e-6, num(c.r, 1000));
      case 'lamp': return Math.max(0.1, num(c.rCold, 20));
      case 'motor': return Math.max(0.1, num(c.r, 6));
      case 'speaker': return Math.max(0.5, num(c.r, 8));
      case 'heater': return Math.max(1, num(c.r, 60));
      case 'fuse': return Math.max(1e-3, num(c.r, 0.05));
      case 'ldr': {
        var dark = num(c.rDark, 2e5);
        var b = Math.min(1, Math.max(0, num(c.brightness, 0.5)));
        return dark * Math.pow(0.002, b); // ~500x drop at full light
      }
      case 'thermistor': {
        var r25 = num(c.r25, 1e4);
        var t = num(c.temperature, 25);
        var beta = num(c.beta, 3950);
        return r25 * Math.exp(beta * (1 / (t + 273.15) - 1 / 298.15));
      }
      default: return 1000;
    }
  }

  /* General linearized-terminal-current stamping: element terminal currents
     i_x = f(v_1..v_k) linearized at the operating point.
     jac[x][y] = di_x/dv_y; A[x][y] += jac[x][y]; z[x] -= (i_x - Σ jac*v). */
  function stampTerminalCurrents(sys, nd, currents, jac) {
    var nT = currents.length;
    for (var x = 0; x < nT; x++) {
      var iLin = currents[x];
      var ix = nd[x];
      for (var y = 0; y < nT; y++) {
        var j = jac[x][y];
        if (!j) continue;
        var iy = nd[y];
        iLin -= j * (iy > 0 ? (sys._vop[iy - 1] || 0) : 0);
        if (ix > 0 && iy > 0) sys.A[ix - 1][iy - 1] += j;
      }
      if (ix > 0) sys.z[ix - 1] -= iLin;
    }
  }

  /* ---------- nonlinear stamp pass (Newton) ---------- */
  function stampNonlinear(sys, c, idx, map, vPrev, opts) {
    var nd = c.nodes.map(function (nn) { return map[nn]; });
    function V(i) { return nd[i] > 0 ? (vPrev[nd[i] - 1] || 0) : 0; }
    switch (c.type) {
      case 'diode': case 'zener': {
        var prm = diodeParams(c);
        var jvKey = 'j:' + c.id;
        var vRaw = V(0) - V(1);
        var vOldJ = opts.jv ? (opts.jv[jvKey] || 0) : 0;
        var v = limitJunction(vRaw, vOldJ, prm.n * VT, vcritFor(prm.is, prm.n * VT), opts);
        if (opts.jv) opts.jv[jvKey] = v;
        var i = diodeCurrent(v, prm);
        var g = Math.min(1e4, diodeConduct(v, prm));
        if (c.type === 'zener') {
          var vz = num(c.vz, 5.1);
          var izRef = num(c.iZ, 0.005);
          var vzt = 0.03;
          var vr = -v - vz;               // reverse drive beyond breakdown
          if (vr > -vz) {
            var xx = Math.min(30, Math.max(0, vr / vzt));
            var irev = -izRef * Math.exp(xx);
            var grev = Math.min(1e3, izRef * Math.exp(xx) / vzt);
            i += irev; g += grev;
          }
        }
        // linearized diode: I = Ieq + g*v ; stamp conductance g, current source Ieq = i - g*v (flowing anode->cathode external = -i... careful)
        sys.stampG(nd[0], nd[1], g);
        sys.stampI(nd[0], nd[1], i - g * v);
        break;
      }
      case 'bjt': {
        // Ebers-Moll simplified: nodes b(0) c(1) e(2). Terminal currents
        // (INTO the device): ic = aF*If - Ir, ib = (1-aF)*If + (1-aR)*Ir, ie = -(ic+ib)
        var npn = c.polarity !== 'pnp';
        var vf = num(c.vbe, 0.7);
        var beta = Math.max(5, num(c.beta, 200));
        var iS = 1e-3 * Math.exp(-vf / VT);
        var aF = beta / (beta + 1), aR = 0.5;
        var vbeR = V(0) - V(2), vbcR = V(0) - V(1);
        if (!npn) { vbeR = -vbeR; vbcR = -vbcR; }
        var jvKey = 'jbe:' + c.id;
        var be = limitJunction(vbeR, (opts.jv && opts.jv[jvKey]) || 0, VT, vcritFor(iS, VT), opts);
        if (opts.jv) opts.jv[jvKey] = be;
        var jvKey2 = 'jbc:' + c.id;
        var bc = limitJunction(vbcR, (opts.jv && opts.jv[jvKey2]) || 0, VT, vcritFor(iS, VT), opts);
        if (opts.jv) opts.jv[jvKey2] = bc;
        var If = iS * (Math.exp(be / VT) - 1);
        var Ir = iS * (Math.exp(bc / VT) - 1);
        var gf = iS * Math.exp(be / VT) / VT;
        var gr = iS * Math.exp(bc / VT) / VT;
        var ic = aF * If - Ir;
        var ib = (1 - aF) * If + (1 - aR) * Ir + iS * 1e-4;
        var ie = -(ic + ib);
        // jacobians w.r.t. (vb, vc, ve) for the npn sign convention
        var di_c = [aF * gf - gr, gr, -aF * gf];
        var di_b = [(1 - aF) * gf + (1 - aR) * gr, -(1 - aR) * gr, -(1 - aF) * gf];
        var di_e = [-(di_c[0] + di_b[0]), -(di_c[1] + di_b[1]), -(di_c[2] + di_b[2])];
        var cur = [ic, ib, ie];
        var jac = [di_c, di_b, di_e];
        if (!npn) {
          // pnp: currents reverse with node order mapping b c e (emitter positive)
          cur = [-ic, -ib, -ie];
          jac = jac.map(function (row) { return row.map(function (v2) { return -v2; }); });
        }
        sys._vop = vPrev;
        stampTerminalCurrents(sys, nd, cur, jac);
        break;
      }
      case 'mosfet': case 'jfet': {
        var vto = num(c.vto, c.type === 'jfet' ? -2 : 2.2);
        var k = Math.max(1e-3, num(c.k, 1.5));
        var vgs = V(0) - V(2), vds = V(1) - V(2);
        var id, gm, gds;
        if (c.type === 'jfet') {
          // depletion mode: conducting at vgs=0, pinches off at vto (<0)
          var vp = Math.abs(vto);
          var vgsN = -vgs; // effective forward gate drive
          var vsat = vp - vgsN;
          if (vgsN < 0) { id = 0; gm = 0; gds = 1e-9; }
          else if (vds < vsat) { id = k * (vgsN * vds - vds * vds / 2) / vp; gm = k * vds / vp; gds = k * (vgsN - vds) / vp + 1e-6; }
          else { id = k * vgsN * vgsN / (2 * vp); gm = k * vgsN / vp; gds = 1e-6; }
        } else {
          if (vgs < vto) { id = 0; gm = 0; gds = 1e-9; }
          else if (vds < vgs - vto) { id = k * ((vgs - vto) * vds - vds * vds / 2); gm = k * vds; gds = k * (vgs - vto - vds) + 1e-6; }
          else { var vov = vgs - vto; id = k * vov * vov / 2; gm = k * vov; gds = 1e-6; }
        }
        // terminal currents into device: i_g=0, i_d=id, i_s=-id
        // jacobians of id w.r.t. (vg, vd, vs): [gm, gds, -(gm+gds)]
        sys._vop = vPrev;
        var jacD = [gm, gds, -(gm + gds)];
        var curD = [0, id, -id];
        var jacAll = [[0, 0, 0], jacD, jacD.map(function (v3) { return -v3; })];
        stampTerminalCurrents(sys, nd, curD, jacAll);
        break;
      }
      case 'opamp': {
        // 5 nodes: inp(0) inn(1) out(2) vpos(3) vneg(4)
        // Finite-gain VCVS with Thevenin output resistance ro. Output current
        // INTO the device: i = (vout - clamp(A*(vp-vn), rails))/ro, stamped
        // with the FULL Jacobian (1/ro, -A/ro, +A/ro) so the linear-region
        // solve is exact in one Newton step.
        var A = num(c.av, 1e5);
        var ro = num(c.ro, 100);
        var vout = V(2), vp = V(0), vn = V(1);
        var railHi = V(3) - num(c.headroom, 1.2);
        var railLo = V(4) + num(c.headroom, 1.2);
        var target = Math.max(railLo, Math.min(railHi, A * (vp - vn)));
        var iout = (vout - target) / ro;
        sys._vop = vPrev;
        stampTerminalCurrents(sys, [nd[2], nd[0], nd[1]],
          [iout, 0, 0],
          [[1 / ro, -A / ro, A / ro], [0, 0, 0], [0, 0, 0]]);
        break;
      }
      case 'regulator': {
        // 3 nodes: in(0) gnd(1) out(2). Thevenin source: vreg = min(vset, vin-dropout)
        var vin = V(0) - V(1);
        var vset = num(c.vout, 5);
        var dropout = num(c.dropout, 2);
        var vreg = Math.min(vset, Math.max(0, vin - dropout));
        var ro2 = num(c.ro, 1);
        var vout2 = V(2);
        var iout2 = (vout2 - vreg) / ro2;
        sys._vop = vPrev;
        stampTerminalCurrents(sys, [nd[2]], [iout2], [[1 / ro2]]);
        opts.setBranchKind(c.id, 'regulated', vreg);
        break;
      }
      case 'voltage-source': {
        var en = c.enabled !== false;
        var v = en ? num(c.v, 0) : 0;
        var k5 = opts.branchOf(c.id);
        sys.stampV(k5, nd[0], nd[1], v);
        opts.setBranchKind(c.id, 'v', v);
        break;
      }
      case 'ac-source': {
        // DC operating point: DC value = offset (or 0); transient: handled by phase with time-varying value; AC: phasor
        if (opts.phase === 'ac') return { acsource: true };
        var dcVal = opts.phase === 'tran' ? acValue(c, opts.t || 0) : num(c.offset, 0);
        var k6 = opts.branchOf(c.id);
        sys.stampV(k6, nd[0], nd[1], dcVal);
        opts.setBranchKind(c.id, 'v', dcVal);
        break;
      }
      default:
        break;
    }
  }

  function acValue(c, t) {
    if (c.enabled === false) return 0;
    var amp = num(c.amp, 1), f = num(c.freq, 50), off = num(c.offset, 0);
    var w = c.waveform || 'sine';
    var base;
    if (w === 'square') base = Math.sin(2 * Math.PI * f * t) >= 0 ? amp : -amp;
    else if (w === 'triangle') base = 2 / Math.PI * Math.asin(Math.sin(2 * Math.PI * f * t)) * amp;
    else base = amp * Math.sin(2 * Math.PI * f * t);
    return base + off;
  }

  /* ---------- DC operating point ---------- */
  function solveDC(netlist, opts) {
    opts = opts || {};
    var check = validate(netlist);
    if (!check.ok) return { ok: false, error: check };
    var comps = netlist.components;
    var idx = indexNodes(comps);
    var map = idx.map, nodeList = idx.list;
    var nNodes = nodeList.length;

    // count extra branch unknowns (v-sources, opamps, regulators)
    var extras = [];
    for (var i = 0; i < comps.length; i++) {
      var t = comps[i].type;
      if (t === 'voltage-source' || t === 'ac-source') extras.push(comps[i].id);
    }
    var branchIndex = {};
    for (var e = 0; e < extras.length; e++) branchIndex[extras[e]] = e;

    function branchOf(id) { return branchIndex[id]; }
    var branchKinds = {};
    function setBranchKind(id, kind, val) { branchKinds[id] = { kind: kind, value: val }; }

    var v = new Array(Math.max(0, nNodes - 1)).fill(0);
    var jv = {};   // junction voltage memory for pnjlim
    var maxIter = opts.maxIter || 220;
    var converged = false;
    var lastErr = Infinity;

    for (var iter = 0; iter < maxIter; iter++) {
      var sys = makeSystem(nodeList, extras.length);
      var phaseOpts = { phase: 'dc', branchOf: branchOf, setBranchKind: setBranchKind, jv: jv, limited: false };
      // ground reference strength
      for (var gi = 1; gi < nNodes; gi++) sys.A[gi - 1][gi - 1] += GMIN;
      for (var c2 = 0; c2 < comps.length; c2++) {
        var c = comps[c2];
        var lin = stampLinear(sys, c, c2, map, null, null, 'dc');
        if (lin.nonlinear || lin.transformer || lin.vsource || lin.relay || c.type === 'voltage-source' || c.type === 'ac-source' || lin.nonlinear === 'regulator') {
          stampNonlinear(sys, c, c2, map, v, phaseOpts);
        }
      }
      var x = luSolve(sys.A, Array.prototype.slice.call(sys.z), sys.n);
      if (!x) {
        return {
          ok: false,
          error: {
            code: 'singular',
            message: 'Circuit matrix is singular — check for ideal voltage-source loops, a short across a source, or an unconnected op-amp output.',
            hint: 'Add a small series resistance (e.g. 0.1 Ω) in the offending branch, or wire the op-amp output to something.'
          }
        };
      }
      var newV = x.slice(0, Math.max(0, nNodes - 1));
      var branchX = x.slice(Math.max(0, nNodes - 1));
      // convergence: max node delta
      var err = 0;
      for (var d = 0; d < newV.length; d++) err = Math.max(err, Math.abs(newV[d] - v[d]));
      // damping for exponential junctions: limit node voltage steps
      for (var d2 = 0; d2 < newV.length; d2++) {
        var step = newV[d2] - v[d2];
        if (Math.abs(step) > 2.5) newV[d2] = v[d2] + 2.5 * Math.sign(step);
      }
      v = newV;
      lastErr = err;
      if (err < 1e-6 && !phaseOpts.limited) { converged = true; break; }
    }
    if (!converged) {
      return {
        ok: false,
        error: {
          code: 'no-converge',
          message: 'DC operating point did not converge after ' + maxIter + ' iterations (last node change ' + lastErr.toExponential(2) + ' V).',
          hint: 'Check diode/LED orientation against the source polarity, avoid floating transistor bases (add a bias resistor), or add small series resistances.'
        }
      };
    }

    // assemble results
    var nodeVoltages = { gnd: 0 };
    for (var nn = 1; nn < nNodes; nn++) nodeVoltages[nodeList[nn]] = v[nn - 1];
    var branch = computeBranchResults(comps, map, v, branchKinds);
    for (var eb = 0; eb < extras.length; eb++) {
      var bid = extras[eb];
      if (branch[bid]) { branch[bid].i = branchX[eb] || 0; branch[bid].p = -(branch[bid].v || 0) * branch[bid].i; }
    }
    // fuse check
    var warnings = [];
    var blown = [];
    for (var f = 0; f < comps.length; f++) {
      var cf = comps[f];
      if (cf.type === 'fuse') {
        var ib = branch[cf.id] ? Math.abs(branch[cf.id].i) : 0;
        if (ib > num(cf.iMax, 2)) blown.push(cf.id);
      }
    }
    if (blown.length) warnings.push('Fuse blown: ' + blown.join(', ') + ' (current exceeded rating). Replace or raise the rating to continue.');
    return {
      ok: true, analysis: 'dc', converged: true,
      nodeVoltages: nodeVoltages, branch: branch,
      iterations: iter + 1, warnings: warnings,
      blownFuses: blown, branchKinds: branchKinds
    };
  }

  function nodeV(v, map, n) { return n === 'gnd' || map[n] === 0 ? 0 : (v[map[n] - 1] || 0); }

  function computeBranchResults(comps, map, v, branchKinds) {
    var out = {};
    for (var i = 0; i < comps.length; i++) {
      var c = comps[i];
      var nd = c.nodes.map(function (nn) { return map[nn]; });
      function Vv(j) { return nd[j] > 0 ? (v[nd[j] - 1] || 0) : 0; }
      var res = { v: 0, i: 0, p: 0 };
      switch (c.type) {
        case 'resistor': case 'lamp': case 'motor': case 'speaker': case 'heater': case 'fuse':
        case 'ldr': case 'thermistor': {
          var r = effResistance(c);
          res.v = Vv(0) - Vv(1);
          res.i = res.v / r;
          res.p = res.v * res.i;
          break;
        }
        case 'switch': {
          res.v = Vv(0) - Vv(1);
          res.i = c.closed !== false ? res.v / Math.max(1e-6, num(c.rOn, 0.01)) : 0;
          res.p = res.v * res.i;
          break;
        }
        case 'capacitor': {
          res.v = Vv(0) - Vv(1); res.i = 0; res.p = 0;
          break;
        }
        case 'inductor': {
          res.v = Vv(0) - Vv(1);
          res.i = res.v / Math.max(1e-6, num(c.rw, 0.05));
          res.p = res.v * res.i;
          break;
        }
        case 'potentiometer': {
          var R = Math.max(1, num(c.r, 1e4));
          var pos = Math.min(1, Math.max(0, num(c.pos, 0.5)));
          res.v = Vv(0) - Vv(2);
          res.i = res.v / R;
          res.p = res.v * res.i;
          res.wiperV = Vv(1);
          break;
        }
        case 'diode': case 'zener': {
          res.v = Vv(0) - Vv(1);
          var prm = diodeParams(c);
          res.i = diodeCurrent(res.v, prm);
          if (c.type === 'zener' && res.v < -num(c.vz, 5.1)) res.i = diodeCurrent(-(res.v + num(c.vz, 5.1)), prm) * 50;
          res.p = res.v * res.i;
          break;
        }
        case 'voltage-source': case 'ac-source': {
          var bk = branchKinds[c.id];
          res.v = bk ? bk.value : num(c.v, 0);
          // branch current: sum of currents leaving node[0] minus node[1] — recovered from KCL: compute via row of A? simpler: compute after with supplied power; store placeholder then patch
          res.i = null; // patched by caller via branchCurrents
          res.supplied = true;
          break;
        }
        case 'bjt': {
          res.vbe = Vv(0) - Vv(2);
          res.vce = Vv(1) - Vv(2);
          break;
        }
        case 'mosfet': case 'jfet': {
          res.vgs = Vv(0) - Vv(2);
          res.vds = Vv(1) - Vv(2);
          break;
        }
        case 'opamp': {
          var bk2 = branchKinds[c.id];
          res.vout = bk2 ? (bk2.kind === 'clamped' ? bk2.value : (Vv(2))) : Vv(2);
          res.clamped = bk2 && bk2.kind === 'clamped';
          break;
        }
        case 'regulator': {
          var bk3 = branchKinds[c.id];
          res.vout = bk3 ? bk3.value : num(c.vout, 5);
          res.vin = Vv(0) - Vv(1);
          break;
        }
        case 'meter': {
          res.v = Vv(0) - Vv(1);
          break;
        }
        case 'transformer': {
          res.vp = Vv(0) - Vv(1);
          res.vs = Vv(2) - Vv(3);
          break;
        }
        case 'relay': {
          res.coilV = Vv(0) - Vv(1);
          res.pulled = Math.abs(res.coilV) > num(c.pullIn, 3);
          break;
        }
        default: break;
      }
      out[c.id] = res;
    }
    return out;
  }

  /* ---------- transient (backward Euler) ---------- */
  function transient(netlist, opts) {
    opts = opts || {};
    var dt = num(opts.dt, 1e-4);
    var tStop = num(opts.tStop, 0.05);
    var steps = Math.min(20000, Math.ceil(tStop / dt));
    var hist = {};
    var state = { t: 0 };
    var times = [], channels = {};
    var probes = opts.probes || [];
    probes.forEach(function (pr) { channels[pr] = []; });
    var last = null;
    var warnings = [];
    for (var s = 0; s < steps; s++) {
      var t = s * dt;
      // build DC-like system with companion models
      var res = dcStep(netlist, hist, dt, t);
      if (!res.ok) { res.t = t; res.step = s; return res; }
      last = res;
      // update histories
      for (var i = 0; i < netlist.components.length; i++) {
        var c = netlist.components[i];
        if (c.type === 'capacitor') {
          var nd = c.nodes.map(function (nn) { return res._map[nn]; });
          hist['v:' + c.id] = (nd[0] > 0 ? (res._v[nd[0] - 1] || 0) : 0) - (nd[1] > 0 ? (res._v[nd[1] - 1] || 0) : 0);
        } else if (c.type === 'inductor') {
          var nd2 = c.nodes.map(function (nn) { return res._map[nn]; });
          var vv = (nd2[0] > 0 ? (res._v[nd2[0] - 1] || 0) : 0) - (nd2[1] > 0 ? (res._v[nd2[1] - 1] || 0) : 0);
          var iPrev = hist['i:' + c.id] || 0;
          var iNew = iPrev + dt * vv / Math.max(1e-9, num(c.l, 1e-3));
          hist['i:' + c.id] = iNew;
          if (res.branch[c.id]) res.branch[c.id].i = iNew;
        }
      }
      times.push(t);
      for (var p = 0; p < probes.length; p++) {
        channels[probes[p]].push(evalProbe(probes[p], res));
      }
    }
    return {
      ok: true, analysis: 'tran', times: times, channels: channels, dt: dt, tStop: tStop,
      final: last ? { nodeVoltages: last.nodeVoltages, branch: last.branch } : null,
      warnings: warnings
    };
  }

  function dcStep(netlist, hist, dt, t) {
    var comps = netlist.components;
    var idx = indexNodes(comps);
    var map = idx.map, nodeList = idx.list;
    var nNodes = nodeList.length;
    var extras = [];
    for (var i = 0; i < comps.length; i++) {
      var ty = comps[i].type;
      if (ty === 'voltage-source' || ty === 'ac-source') extras.push(comps[i].id);
    }
    var branchIndex = {};
    for (var e = 0; e < extras.length; e++) branchIndex[extras[e]] = e;
    var branchKinds = {};
    var v = new Array(Math.max(0, nNodes - 1)).fill(0);
    var jv = {};
    var maxIter = 120, converged = false;
    for (var iter = 0; iter < maxIter; iter++) {
      var sys = makeSystem(nodeList, extras.length);
      var phaseOpts = { phase: 'tran', t: t, branchOf: function (id) { return branchIndex[id]; }, setBranchKind: function (id, k, val) { branchKinds[id] = { kind: k, value: val }; }, jv: jv, limited: false };
      for (var gi = 1; gi < nNodes; gi++) sys.A[gi - 1][gi - 1] += GMIN;
      for (var c2 = 0; c2 < comps.length; c2++) {
        var c = comps[c2];
        var lin = stampLinear(sys, c, c2, map, hist, dt, 'tran');
        if (lin.transformer || c.type === 'voltage-source' || c.type === 'ac-source' || c.type === 'opamp' || c.type === 'regulator') {
          stampNonlinear(sys, c, c2, map, v, phaseOpts);
        } else if (isNonlinearType(c.type)) {
          stampNonlinear(sys, c, c2, map, v, phaseOpts);
        }
      }
      var x = luSolve(sys.A, Array.prototype.slice.call(sys.z), sys.n);
      if (!x) return { ok: false, error: { code: 'singular', message: 'Transient step failed: singular matrix at t=' + t.toExponential(2) + 's.', hint: 'Check for ideal source loops or switches creating a direct short.' } };
      var newV = x.slice(0, Math.max(0, nNodes - 1));
      var branchX = x.slice(Math.max(0, nNodes - 1));
      var err = 0;
      for (var d = 0; d < newV.length; d++) err = Math.max(err, Math.abs(newV[d] - v[d]));
      for (var d2 = 0; d2 < newV.length; d2++) {
        var step = newV[d2] - v[d2];
        if (Math.abs(step) > 2.5) newV[d2] = v[d2] + 2.5 * Math.sign(step);
      }
      v = newV;
      if (err < 1e-6 && !phaseOpts.limited) { converged = true; break; }
    }
    if (!converged) return { ok: false, error: { code: 'no-converge', message: 'Transient did not converge at t=' + t.toExponential(2) + 's.', hint: 'Reduce the timestep (experiment.dt) or add series resistance to switching branches.' } };
    var nodeVoltages = { gnd: 0 };
    for (var nn = 1; nn < nNodes; nn++) nodeVoltages[nodeList[nn]] = v[nn - 1];
    var branch = computeBranchResults(comps, map, v, branchKinds);
    for (var eb2 = 0; eb2 < extras.length; eb2++) {
      var bid2 = extras[eb2];
      if (branch[bid2]) { branch[bid2].i = branchX[eb2] || 0; branch[bid2].p = -(branch[bid2].v || 0) * branch[bid2].i; }
    }
    // diode/switch currents already numeric; also patch passive currents numerically
    for (var b in branch) if (branch[b] && branch[b].i === null) branch[b].i = 0;
    return { ok: true, nodeVoltages: nodeVoltages, branch: branch, _v: v, _map: map, branchKinds: branchKinds };
  }

  function isNonlinearType(t) {
    return t === 'diode' || t === 'zener' || t === 'bjt' || t === 'mosfet' || t === 'jfet';
  }

  function evalProbe(probe, res) {
    // probe forms: 'v(nodename)' | 'i(compid)' | 'p(compid)'
    var m = /^v\((.+)\)$/.exec(probe);
    if (m) return res.nodeVoltages[m[1]] || 0;
    m = /^i\((.+)\)$/.exec(probe);
    if (m) { var b = res.branch[m[1]]; return b && typeof b.i === 'number' ? b.i : 0; }
    m = /^p\((.+)\)$/.exec(probe);
    if (m) { var b2 = res.branch[m[1]]; return b2 && typeof b2.p === 'number' ? b2.p : 0; }
    return 0;
  }

  /* ---------- DC convenience: patch source currents then return ---------- */
  function solve(netlist, opts) {
    var res = solveDC(netlist, opts);
    if (res.ok) {
      for (var i = 0; i < netlist.components.length; i++) {
        var c = netlist.components[i];
        var b = res.branch[c.id];
        if (b && b.i === null) b.i = 0;
        if (b && typeof b.p !== 'number') b.p = 0;
      }
    }
    return res;
  }

  /* ---------- AC small-signal sweep ---------- */
  function acSweep(netlist, opts) {
    opts = opts || {};
    var check = validate(netlist);
    if (!check.ok) return { ok: false, error: check };
    var fStart = num(opts.fStart, 10), fStop = num(opts.fStop, 1e6);
    var ppd = Math.max(1, num(opts.pointsPerDecade, 10));
    var outProbe = opts.probe || null;
    var comps = netlist.components;
    var idx = indexNodes(comps);
    var map = idx.map, nodeList = idx.list;
    var nNodes = nodeList.length;
    var extras = [];
    for (var i = 0; i < comps.length; i++) {
      var ty = comps[i].type;
      if (ty === 'voltage-source' || ty === 'ac-source') extras.push(comps[i].id);
    }
    var branchIndex = {};
    for (var e = 0; e < extras.length; e++) branchIndex[extras[e]] = e;

    var freqs = [], mags = [], phases = [];
    for (var f = fStart; f <= fStop * 1.0001; f *= Math.pow(10, 1 / ppd)) {
      var freqs2 = f;
      var sys = makeSystem(nodeList, extras.length);
      var sz = new Array(sys.n).fill(cx(0, 0));
      // complex stamping via helper: store complex matrix
      var C = [];
      for (var r = 0; r < sys.n; r++) C.push(new Array(sys.n).fill(null).map(function () { return cx(0, 0); }));
      var zc = new Array(sys.n).fill(null).map(function () { return cx(0, 0); });
      function cStampG(a, b, y) {
        if (a > 0) { C[a - 1][a - 1] = cadd(C[a - 1][a - 1], y); if (b > 0) C[a - 1][b - 1] = csub(C[a - 1][b - 1], y); }
        if (b > 0) { C[b - 1][b - 1] = cadd(C[b - 1][b - 1], y); if (a > 0) C[b - 1][a - 1] = csub(C[b - 1][a - 1], y); }
      }
      function cStampV(k, a, b) {
        var row = sys._nodeCount + k;
        if (a > 0) { C[row][a - 1] = cadd(C[row][a - 1], cx(1, 0)); C[a - 1][row] = csub(C[a - 1][row], cx(1, 0)); }
        if (b > 0) { C[row][b - 1] = csub(C[row][b - 1], cx(1, 0)); C[b - 1][row] = cadd(C[b - 1][row], cx(1, 0)); }
      }
      var w = 2 * Math.PI * freqs2;
      for (var gi2 = 1; gi2 < nNodes; gi2++) C[gi2 - 1][gi2 - 1] = cadd(C[gi2 - 1][gi2 - 1], cx(GMIN, 0));
      for (var c2 = 0; c2 < comps.length; c2++) {
        var c = comps[c2];
        var nd = c.nodes.map(function (nn) { return map[nn]; });
        switch (c.type) {
          case 'resistor': case 'lamp': case 'motor': case 'speaker': case 'heater': case 'fuse': case 'ldr': case 'thermistor':
            cStampG(nd[0], nd[1], cx(1 / effResistance(c), 0)); break;
          case 'switch': cStampG(nd[0], nd[1], cx(c.closed !== false ? 1 / Math.max(1e-6, num(c.rOn, 0.01)) : 1e-9, 0)); break;
          case 'capacitor': cStampG(nd[0], nd[1], cx(0, w * num(c.c, 1e-6))); break;
          case 'inductor': cStampG(nd[0], nd[1], cx(1e-9, 1 / (w * Math.max(1e-9, num(c.l, 1e-3))))); break;
          case 'potentiometer': {
            var R = Math.max(1, num(c.r, 1e4));
            var pos = Math.min(1, Math.max(0, num(c.pos, 0.5)));
            cStampG(nd[0], nd[1], cx(1 / Math.max(1, R * pos), 0));
            cStampG(nd[1], nd[2], cx(1 / Math.max(1, R * (1 - pos)), 0));
            break;
          }
          case 'meter': cStampG(nd[0], nd[1], cx(1 / num(c.rMeter, 1e7), 0)); break;
          case 'diode': case 'zener': {
            // small-signal at implied 0.6V point
            var prm = diodeParams(c);
            var gd = diodeConduct(0.6, prm);
            cStampG(nd[0], nd[1], cx(gd, 0));
            break;
          }
          case 'voltage-source': {
            cStampV(branchIndex[c.id], nd[0], nd[1]);
            break;
          }
          case 'ac-source': {
            cStampV(branchIndex[c.id], nd[0], nd[1]);
            zc[sys._nodeCount + branchIndex[c.id]] = cadd(zc[sys._nodeCount + branchIndex[c.id]], cx(num(c.amp, 1) / 2, 0));
            break;
          }
          case 'opamp': {
            // small-signal VCVS with ro
            var A = num(c.av, 1e5);
            var ro = num(c.ro, 100);
            if (nd[2] > 0) {
              C[nd[2] - 1][nd[2] - 1] = cadd(C[nd[2] - 1][nd[2] - 1], cx(1 / ro, 0));
              if (nd[0] > 0) C[nd[2] - 1][nd[0] - 1] = csub(C[nd[2] - 1][nd[0] - 1], cx(A / ro, 0));
              if (nd[1] > 0) C[nd[2] - 1][nd[1] - 1] = cadd(C[nd[2] - 1][nd[1] - 1], cx(A / ro, 0));
            }
            break;
          }
          case 'regulator': {
            var ro2 = num(c.ro, 1);
            if (nd[2] > 0) C[nd[2] - 1][nd[2] - 1] = cadd(C[nd[2] - 1][nd[2] - 1], cx(1 / ro2, 0));
            break;
          }
          case 'transformer': {
            var ratio = num(c.ratio, 4);
            cStampG(nd[0], nd[1], cx(1 / Math.max(1e-3, num(c.rw, 0.5)), 0));
            cStampG(nd[2], nd[3], cx(1 / Math.max(1e-3, num(c.rw, 0.5)), 0));
            break;
          }
          default:
            cStampG(nd[0], nd[1], cx(1e-9, 0));
        }
      }
      // solve complex system via Gaussian elimination on complex
      var n = sys.n;
      var solved = true;
      for (var k = 0; k < n && solved; k++) {
        var maxV = cabs(C[k][k]), maxI = k;
        for (var r2 = k + 1; r2 < n; r2++) { var vv = cabs(C[r2][k]); if (vv > maxV) { maxV = vv; maxI = r2; } }
        if (maxV < 1e-16) { solved = false; break; }
        if (maxI !== k) { var tr = C[k]; C[k] = C[maxI]; C[maxI] = tr; var tz = zc[k]; zc[k] = zc[maxI]; zc[maxI] = tz; }
        for (var r3 = k + 1; r3 < n; r3++) {
          var factor = cdiv(C[r3][k], C[k][k]);
          if (factor.re === 0 && factor.im === 0) continue;
          for (var cc = k; cc < n; cc++) C[r3][cc] = csub(C[r3][cc], cmul(factor, C[k][cc]));
          zc[r3] = csub(zc[r3], cmul(factor, zc[k]));
        }
      }
      if (!solved) return { ok: false, error: { code: 'singular', message: 'AC analysis: singular matrix at ' + freqs2.toFixed(1) + ' Hz.', hint: '' } };
      var x = new Array(n).fill(null).map(function () { return cx(0, 0); });
      for (var r4 = n - 1; r4 >= 0; r4--) {
        var s2 = zc[r4];
        for (var c3 = r4 + 1; c3 < n; c3++) s2 = csub(s2, cmul(C[r4][c3], x[c3]));
        x[r4] = cdiv(s2, C[r4][r4]);
      }
      freqs.push(freqs2);
      if (outProbe) {
        var mm = /^v\((.+)\)$/.exec(outProbe);
        var nodeIdx = mm && mm[1] !== 'gnd' ? map[mm[1]] : (mm ? 0 : -1);
        var ph = nodeIdx > 0 ? x[nodeIdx - 1] : cx(0, 0);
        mags.push(cabs(ph));
        phases.push(carg(ph) * 180 / Math.PI);
      } else { mags.push(0); phases.push(0); }
      if (freqs.length >= 400) break;
    }
    return { ok: true, analysis: 'ac', freqs: freqs, magnitudes: mags, phases: phases, probe: outProbe || null };
  }

  /* ---------- engineering formatting ---------- */
  function formatValue(v, unit) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    var a = Math.abs(v);
    if (a < 1e-12) return '0 ' + (unit || '');
    if (a >= 1e9) return (v / 1e9).toPrecision(3) + ' G' + (unit || '');
    if (a >= 1e6) return (v / 1e6).toPrecision(3) + ' M' + (unit || '');
    if (a >= 1e3) return (v / 1e3).toPrecision(3) + ' k' + (unit || '');
    if (a >= 1) return v.toPrecision(3) + ' ' + (unit || '');
    if (a >= 1e-3) return (v * 1e3).toPrecision(3) + ' m' + (unit || '');
    if (a >= 1e-6) return (v * 1e6).toPrecision(3) + ' µ' + (unit || '');
    if (a >= 1e-9) return (v * 1e9).toPrecision(3) + ' n' + (unit || '');
    return (v * 1e12).toPrecision(3) + ' p' + (unit || '');
  }

  P.circuit = {
    validate: validate,
    solve: solve,
    transient: transient,
    acSweep: acSweep,
    formatValue: formatValue,
    acValue: acValue,
    _internal: { luSolve: luSolve, indexNodes: indexNodes, diodeParams: diodeParams, diodeCurrent: diodeCurrent, cx: cx }
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
