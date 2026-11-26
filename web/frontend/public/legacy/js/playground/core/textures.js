/* Nerdlyy Physics Playground — procedural CanvasTexture factory.
   All textures are generated at runtime from code. Guarded so the module
   also loads in Node (tests) where document is unavailable: callers receive
   null and must fall back to plain materials. */
(function (N) {
  'use strict';

  var P = N.playground = N.playground || {};
  var cache = {};           // key -> THREE.CanvasTexture
  var canvasDrawers = {};   // key -> {canvas, ctx, w, h, draw} for live screens
  var maxAniso = 8;         // raised by the engine to the GPU's real limit

  function setMaxAnisotropy(n) {
    n = Math.max(4, Math.min(16, n | 0));
    maxAniso = n;
    // upgrade every already-built texture too
    for (var k in cache) {
      if (cache[k] && cache[k].anisotropy != null) {
        cache[k].anisotropy = Math.max(cache[k].anisotropy, n);
        cache[k].needsUpdate = true;
      }
    }
  }

  function hasDOM() { return typeof document !== 'undefined' && document.createElement; }

  function makeCanvas(w, h) {
    if (!hasDOM()) return null;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* Build (or fetch cached) texture. draw(ctx, w, h) paints it.
     opts: {w,h,key,repeat:[x,y],anisotropy,wrap} */
  function build(draw, opts) {
    if (!hasDOM()) return null;
    opts = opts || {};
    var key = opts.key || ('tex-' + hash(draw.toString() + JSON.stringify(opts)));
    if (cache[key]) return cache[key];
    var w = opts.w || 256, h = opts.h || 256;
    var canvas = makeCanvas(w, h);
    var ctx = canvas.getContext('2d');
    draw(ctx, w, h);
    var THREE = P.THREE;
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (opts.repeat) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    }
    tex.anisotropy = opts.anisotropy || maxAniso;
    tex.needsUpdate = true;
    cache[key] = tex;
    return tex;
  }

  function hash(s) {
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + '-' + s.length;
  }

  /* ---------- concrete textures ---------- */

  /* Multi-line engraved label plate (dark or light). lines: [{t, size, weight, color}] */
  function label(lines, opts) {
    opts = opts || {};
    return build(function (ctx, w, h) {
      ctx.fillStyle = opts.bg || '#e8e6df';
      ctx.fillRect(0, 0, w, h);
      if (opts.border) {
        ctx.strokeStyle = opts.border; ctx.lineWidth = Math.max(2, w * 0.008);
        ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - 2 * ctx.lineWidth, h - 2 * ctx.lineWidth);
      }
      var total = lines.reduce(function (a, l) { return a + (l.size || 0.14); }, 0);
      var y = h * 0.5 - (total * h * 0.5) + h * 0.02;
      for (var i = 0; i < lines.length; i++) {
        var l = lines[i];
        var fs = (l.size || 0.14) * h;
        ctx.font = (l.weight || 600) + ' ' + fs + 'px "Arial", "Helvetica Neue", sans-serif';
        ctx.textAlign = opts.align || 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = l.color || '#20242c';
        var x = opts.align === 'left' ? w * 0.06 : w / 2;
        ctx.fillText(l.t, x, y + fs * 0.5);
        y += fs;
      }
    }, { w: opts.w || 512, h: opts.h || 256, key: 'label:' + JSON.stringify(lines) + JSON.stringify(opts) });
  }

  /* Breadboard face: rows of socket holes, power rails, center channel. */
  function breadboardFace(cols, rows, railRows) {
    return build(function (ctx, w, h) {
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(0, 0, w, h);
      // subtle plastic grain
      for (var g = 0; g < 400; g++) {
        ctx.fillStyle = 'rgba(0,0,0,0.015)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      var pitchX = w / (cols + 1), pitchY = h / (rows + railRows * 2 + 1);
      // hole grid (two half-rows separated by center channel)
      var holeR = Math.max(1.6, pitchX * 0.14);
      function hole(x, y) {
        ctx.fillStyle = '#b9b4a4';
        ctx.beginPath(); ctx.arc(x + pitchX * 0.06, y + pitchX * 0.06, holeR, 0, 6.284); ctx.fill();
        ctx.fillStyle = '#1a1a1e';
        ctx.beginPath(); ctx.arc(x, y, holeR, 0, 6.284); ctx.fill();
      }
      var half = Math.floor(rows / 2);
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < half; r++) hole((c + 1) * pitchX, (r + 1) * pitchY);
        var off = railRows === 0 ? 0 : pitchY;
        for (var r2 = half; r2 < rows; r2++) hole((c + 1) * pitchX, (r2 + 2) * pitchY + off);
      }
      // power rails: red/blue long lines with dots
      function rail(y, color) {
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, pitchY * 0.09);
        ctx.beginPath(); ctx.moveTo(pitchX * 0.8, y); ctx.lineTo(w - pitchX * 0.8, y); ctx.stroke();
        for (var c2 = 0; c2 < cols; c2++) {
          ctx.fillStyle = '#1a1a1e';
          ctx.beginPath(); ctx.arc((c2 + 1) * pitchX, y, holeR * 0.9, 0, 6.284); ctx.fill();
        }
      }
      if (railRows > 0) {
        rail(pitchY * 0.5 + (rows + 1) * pitchY + pitchY * 0.55, '#c0392b');
        rail(pitchY * 0.5 + (rows + 2) * pitchY + pitchY * 0.55, '#2456a8');
      }
      // center channel
      ctx.fillStyle = 'rgba(30,30,34,0.85)';
      var chY = (half + 1) * pitchY + pitchY * 0.35;
      roundRect(ctx, pitchX * 0.5, chY, w - pitchX, pitchY * 0.7, pitchY * 0.3);
      ctx.fill();
    }, { w: 1024, h: 512, key: 'breadboard:' + cols + 'x' + rows + ':' + railRows });
  }

  /* Digital LCD display strip (digits + unit + optional bargraph). Value updates via redraw. */
  function lcd() {
    return {
      canvas: null, ctx: null, w: 512, h: 160, key: null,
      init: function () {
        if (!hasDOM()) return null;
        if (!this.canvas) {
          this.canvas = makeCanvas(this.w, this.h);
          this.ctx = this.canvas.getContext('2d');
        }
        return this;
      },
      /* text: main reading; unit; small header; color */
      draw: function (text, unit, header, color, bargraph) {
        if (!this.ctx) return null;
        var ctx = this.ctx, w = this.w, h = this.h;
        ctx.fillStyle = '#0b1410';
        ctx.fillRect(0, 0, w, h);
        // subtle segment ghosting
        ctx.font = '700 ' + (h * 0.62) + 'px "Consolas","DejaVu Sans Mono",monospace';
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(120,255,180,0.07)';
        ctx.fillText('888.888', w * 0.82, h * 0.54);
        ctx.fillStyle = color || '#5dffa0';
        ctx.fillText(text, w * 0.82, h * 0.54);
        ctx.font = '600 ' + (h * 0.3) + 'px "Consolas",monospace';
        ctx.textAlign = 'left';
        ctx.fillText(unit || '', w * 0.845, h * 0.52);
        if (header) {
          ctx.font = '600 ' + (h * 0.16) + 'px "Arial",sans-serif';
          ctx.fillStyle = 'rgba(160,220,190,0.85)';
          ctx.fillText(header, w * 0.035, h * 0.14);
        }
        if (typeof bargraph === 'number') {
          var bw = w * 0.9 * Math.min(1, Math.max(0, bargraph));
          ctx.fillStyle = 'rgba(93,255,160,0.25)';
          ctx.fillRect(w * 0.05, h * 0.88, w * 0.9, h * 0.05);
          ctx.fillStyle = '#5dffa0';
          ctx.fillRect(w * 0.05, h * 0.88, bw, h * 0.05);
        }
        return this.canvas;
      }
    };
  }

  /* Oscilloscope screen: grid + phosphor traces. channels: [{pts:[{x,y}...], color}] in 0..1 uv */
  function scopeScreen() {
    var st = { canvas: null, ctx: null, w: 768, h: 512 };
    st.init = function () {
      if (!hasDOM()) return null;
      if (!st.canvas) { st.canvas = makeCanvas(st.w, st.h); st.ctx = st.canvas.getContext('2d'); }
      return st;
    };
    st.drawGrid = function () {
      var ctx = st.ctx, w = st.w, h = st.h;
      ctx.fillStyle = '#061008';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(70,160,110,0.25)'; ctx.lineWidth = 1;
      for (var x = 0; x <= 10; x++) { ctx.beginPath(); ctx.moveTo(x * w / 10, 0); ctx.lineTo(x * w / 10, h); ctx.stroke(); }
      for (var y = 0; y <= 8; y++) { ctx.beginPath(); ctx.moveTo(0, y * h / 8); ctx.lineTo(w, y * h / 8); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(120,220,160,0.5)';
      ctx.beginPath(); ctx.moveTo(w / 2, 0); ctx.lineTo(w / 2, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      ctx.fillStyle = 'rgba(140,230,180,0.8)';
      ctx.font = '600 16px "Consolas",monospace';
      for (var d = -4; d <= 4; d++) if (d !== 0) ctx.fillText((d * 2) + '', 6, (4 - d) * h / 8 - 4);
    };
    st.drawTraces = function (channels) {
      var ctx = st.ctx, w = st.w, h = st.h;
      for (var c = 0; c < channels.length; c++) {
        var ch = channels[c];
        if (!ch || !ch.pts || !ch.pts.length) continue;
        ctx.strokeStyle = ch.color || '#5dffa0';
        ctx.lineWidth = 2.6;
        ctx.shadowColor = ch.color || '#5dffa0';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (var i = 0; i < ch.pts.length; i++) {
          var px = ch.pts[i].x * w, py = (1 - ch.pts[i].y) * h;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    };
    return st;
  }

  /* Knurled/gradient metal face for knobs and dials (radial shading). */
  function knobFace(color) {
    return build(function (ctx, w, h) {
      var r = w / 2;
      var g = ctx.createRadialGradient(w * 0.35, h * 0.35, r * 0.1, w / 2, h / 2, r);
      g.addColorStop(0, '#5a5f68'); g.addColorStop(0.6, color || '#2c3038'); g.addColorStop(1, '#14161a');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, 6.284); ctx.fill();
      // knurl ticks
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      for (var i = 0; i < 48; i++) {
        var a = i / 48 * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 + Math.cos(a) * r * 0.86, h / 2 + Math.sin(a) * r * 0.86);
        ctx.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
        ctx.stroke();
      }
    }, { w: 256, h: 256, key: 'knob:' + color });
  }

  /* Dial scale: arc of tick marks + numerals + label. */
  function dialScale(opts) {
    return build(function (ctx, w, h) {
      ctx.fillStyle = opts.bg || '#f4f2ea';
      ctx.fillRect(0, 0, w, h);
      var cx = w / 2, cy = h * 0.92, r = h * 0.78;
      var start = Math.PI * 1.08, end = Math.PI * 1.92;
      ctx.strokeStyle = '#22262e';
      var major = opts.majors || 10;
      for (var i = 0; i <= major * 5; i++) {
        var a = start + (end - start) * i / (major * 5);
        var isMaj = i % 5 === 0;
        var r1 = r, r2 = r - (isMaj ? h * 0.13 : h * 0.07);
        ctx.lineWidth = isMaj ? 3 : 1.4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
        if (isMaj) {
          var v = opts.min != null ? opts.min + (opts.max - opts.min) * i / (major * 5) : i / 5;
          ctx.fillStyle = '#22262e';
          ctx.font = '600 ' + (h * 0.085) + 'px "Arial",sans-serif';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(String(opts.format ? opts.format(v) : Math.round(v)), cx + Math.cos(a) * (r - h * 0.2), cy + Math.sin(a) * (r - h * 0.2));
        }
      }
      if (opts.title) {
        ctx.fillStyle = '#4a4f58';
        ctx.font = '700 ' + (h * 0.1) + 'px "Arial",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(opts.title, cx, cy - r * 0.45);
      }
    }, { w: 512, h: 256, key: 'dial:' + JSON.stringify(opts) });
  }

  /* IC top marking: part number, logo dot, pin-1 notch indicator. */
  function icTop(part, sub) {
    return build(function (ctx, w, h) {
      ctx.fillStyle = '#26282c';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.font = '700 ' + (h * 0.22) + 'px "Consolas",monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(part, w / 2, h * 0.38);
      if (sub) {
        ctx.font = '500 ' + (h * 0.13) + 'px "Consolas",monospace';
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillText(sub, w / 2, h * 0.62);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(w * 0.09, h * 0.12, h * 0.045, 0, 6.284); ctx.fill();
    }, { w: 512, h: 256, key: 'ic:' + part + ':' + sub });
  }

  /* Perfboard / PCB: pad grid + optional traces. kind: 'green'|'blue'|'perf' */
  function pcbFace(kind, cols, rows) {
    return build(function (ctx, w, h) {
      var bg = kind === 'blue' ? '#1b3a6b' : (kind === 'perf' ? '#d8cfa8' : '#14522e');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      var px = w / (cols + 1), py = h / (rows + 1);
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < rows; r++) {
          var x = (c + 1) * px, y = (r + 1) * py;
          if (kind === 'perf') {
            ctx.fillStyle = '#8a7f55'; ctx.beginPath(); ctx.arc(x, y, px * 0.22, 0, 6.284); ctx.fill();
            ctx.fillStyle = '#181818'; ctx.beginPath(); ctx.arc(x, y, px * 0.12, 0, 6.284); ctx.fill();
          } else {
            ctx.fillStyle = 'rgba(200,205,215,0.9)';
            ctx.beginPath(); ctx.arc(x, y, px * 0.2, 0, 6.284); ctx.fill();
            ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(x, y, px * 0.09, 0, 6.284); ctx.fill();
          }
        }
      }
      if (kind !== 'perf') {
        // silkscreen border
        ctx.strokeStyle = 'rgba(240,240,240,0.5)'; ctx.lineWidth = 2;
        ctx.strokeRect(6, 6, w - 12, h - 12);
      }
    }, { w: 512, h: Math.max(128, Math.round(512 * rows / cols)), key: 'pcb:' + kind + ':' + cols + 'x' + rows });
  }

  /* Warning/sticker plate (e.g. PSU high-voltage label). */
  function sticker(text, bg, fg) {
    return build(function (ctx, w, h) {
      ctx.fillStyle = bg || '#f7d31e';
      roundRect(ctx, 0, 0, w, h, w * 0.06); ctx.fill();
      ctx.fillStyle = fg || '#141414';
      ctx.font = '800 ' + (h * 0.42) + 'px "Arial Black","Arial",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2);
    }, { w: 256, h: 128, key: 'sticker:' + text + bg });
  }

  /* Brushed metal: faint horizontal streaks. tint: hex */
  function brushed(tint) {
    return build(function (ctx, w, h) {
      ctx.fillStyle = tint || '#b9bec6';
      ctx.fillRect(0, 0, w, h);
      for (var i = 0; i < 260; i++) {
        var y = Math.random() * h;
        ctx.strokeStyle = 'rgba(' + (Math.random() > 0.5 ? '255,255,255' : '0,0,0') + ',' + (Math.random() * 0.05) + ')';
        ctx.lineWidth = 1 + Math.random();
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (Math.random() - 0.5) * 2); ctx.stroke();
      }
    }, { w: 256, h: 256, repeat: [1, 1], key: 'brushed:' + tint });
  }

  /* Dispose-safe cleanup used by engine on unload. */
  function disposeAll() {
    for (var k in cache) { if (cache[k] && cache[k].dispose) cache[k].dispose(); delete cache[k]; }
  }

  P.textures = {
    build: build, label: label, breadboardFace: breadboardFace, lcd: lcd,
    scopeScreen: scopeScreen, knobFace: knobFace, dialScale: dialScale,
    icTop: icTop, pcbFace: pcbFace, sticker: sticker, brushed: brushed,
    disposeAll: disposeAll, roundRect: roundRect, setMaxAnisotropy: setMaxAnisotropy
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
