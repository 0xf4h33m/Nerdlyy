/* Nerdlyy — lightweight Canvas 2D plotting component.
   Used by labs for analysis graphs (height vs distance, energy vs time, ...).
   Consistent with the design system. No external chart libraries (offline-safe). */
(function (N) {
  'use strict';

  /* Nerdlyy brand palette: ink axes on paper, coral primary series. */
  var PAL = { grid: 'rgba(23, 39, 71, .09)', axis: '#8D99AD', text: '#5B6B84' };
  var SERIES_COLORS = ['#FF6B50', '#5B8DEF', '#1E9E7B', '#A87B00', '#8D6AD9'];

  /**
   * new NERDLYY.Graph(canvasEl)
   *  .setSeries([{ points:[{x,y}], color, dashed, label }], {xLabel, yLabel})
   *  .setMarker(x, y, color)
   *  .clearMarker()
   *  .draw()
   * Handles DPR scaling and auto tick generation. Redraws are explicit.
   */
  function Graph(canvas) {
    this.canvas = canvas;
    this.series = [];
    this.meta = { xLabel: '', yLabel: '' };
    this.marker = null;
    this.pad = { l: 58, r: 16, t: 14, b: 42 };
    var self = this;
    this._onResize = function () { if (self.series.length) self.draw(); };
    window.addEventListener('resize', this._onResize);
  }

  Graph.prototype.destroy = function () {
    window.removeEventListener('resize', this._onResize);
  };

  Graph.prototype.setSeries = function (series, meta) {
    this.series = (series || []).filter(function (s) { return s && s.points && s.points.length; });
    this.meta = meta || this.meta;
    return this;
  };

  Graph.prototype.setMarker = function (x, y, color) { this.marker = { x: x, y: y, color: color || '#172747' }; return this; };
  Graph.prototype.clearMarker = function () { this.marker = null; return this; };

  Graph.prototype.ranges = function () {
    var xmin = Infinity, xmax = -Infinity, ymin = Infinity, ymax = -Infinity;
    this.series.forEach(function (s) {
      s.points.forEach(function (p) {
        if (p.x < xmin) xmin = p.x; if (p.x > xmax) xmax = p.x;
        if (p.y < ymin) ymin = p.y; if (p.y > ymax) ymax = p.y;
      });
    });
    if (!isFinite(xmin)) { xmin = 0; xmax = 1; ymin = 0; ymax = 1; }
    if (xmax - xmin < 1e-9) xmax = xmin + 1;
    if (ymax - ymin < 1e-9) ymax = ymin + 1;
    // start axes at 0 when data is non-negative (physical quantities)
    if (xmin > 0 && xmin < (xmax - xmin) * 0.5) xmin = 0;
    if (ymin > 0 && ymin < (ymax - ymin) * 0.5) ymin = 0;
    if (ymin < 0) ymin = 0; // height/energy/angle plots are non-negative in our labs
    return { xmin: xmin, xmax: xmax, ymin: ymin, ymax: ymax * 1.06 };
  };

  Graph.prototype.draw = function () {
    var f = N.utils.fitCanvas(this.canvas);
    var ctx = f.ctx, W = f.w, H = f.h;
    var p = this.pad;
    var pw = W - p.l - p.r, ph = H - p.t - p.b;
    ctx.clearRect(0, 0, W, H);

    var r = this.ranges();
    function X(x) { return p.l + (x - r.xmin) / (r.xmax - r.xmin) * pw; }
    function Y(y) { return p.t + ph - (y - r.ymin) / (r.ymax - r.ymin) * ph; }

    // grid + ticks
    var tx = niceTicks(r.xmin, r.xmax, 6);
    var ty = niceTicks(r.ymin, r.ymax, 5);
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.strokeStyle = PAL.grid; ctx.lineWidth = 1;
    ctx.fillStyle = PAL.text; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    tx.forEach(function (t) {
      var x = X(t);
      ctx.beginPath(); ctx.moveTo(x, p.t); ctx.lineTo(x, p.t + ph); ctx.stroke();
      ctx.fillText(fmtTick(t), x, p.t + ph + 6);
    });
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ty.forEach(function (t) {
      var y = Y(t);
      ctx.beginPath(); ctx.moveTo(p.l, y); ctx.lineTo(p.l + pw, y); ctx.stroke();
      ctx.fillText(fmtTick(t), p.l - 7, y);
    });

    // axes
    ctx.strokeStyle = PAL.axis; ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(p.l, p.t); ctx.lineTo(p.l, p.t + ph); ctx.lineTo(p.l + pw, p.t + ph);
    ctx.stroke();

    // axis labels
    ctx.fillStyle = PAL.text;
    ctx.font = '600 11.5px Segoe UI, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    if (this.meta.xLabel) ctx.fillText(this.meta.xLabel, p.l + pw / 2, H - 4);
    if (this.meta.yLabel) {
      ctx.save();
      ctx.translate(13, p.t + ph / 2); ctx.rotate(-Math.PI / 2);
      ctx.textBaseline = 'top'; ctx.fillText(this.meta.yLabel, 0, 0);
      ctx.restore();
    }

    // series
    var self = this;
    this.series.forEach(function (s, si) {
      var color = s.color || SERIES_COLORS[si % SERIES_COLORS.length];
      ctx.strokeStyle = color; ctx.lineWidth = s.dashed ? 1.4 : 2;
      if (s.dashed) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      s.points.forEach(function (pt, i2) {
        var x = X(pt.x), y = Y(Math.max(pt.y, r.ymin));
        if (i2 === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // marker
    if (this.marker && isFinite(this.marker.x) && isFinite(this.marker.y)) {
      var mx = X(this.marker.x), my = Y(Math.max(this.marker.y, r.ymin));
      ctx.fillStyle = this.marker.color;
      ctx.beginPath(); ctx.arc(mx, my, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 1.6; ctx.stroke();
    }

    // legend
    var leg = this.series.filter(function (s) { return s.label; });
    if (leg.length) {
      ctx.font = '11.5px Segoe UI, system-ui, sans-serif';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      var lx = p.l + 10, ly = p.t + 10;
      leg.forEach(function (s, si) {
        var color = s.color || SERIES_COLORS[si % SERIES_COLORS.length];
        ctx.fillStyle = color;
        ctx.fillRect(lx, ly - 4, 14, 3.5);
        ctx.fillStyle = PAL.text;
        ctx.fillText(s.label, lx + 20, ly - 2);
        ly += 16;
      });
    }
    return this;
  };

  function niceTicks(min, max, count) {
    var span = max - min;
    if (span <= 0 || !isFinite(span)) return [min];
    var step0 = span / count;
    var mag = Math.pow(10, Math.floor(Math.log10(step0)));
    var norm = step0 / mag;
    var step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    var start = Math.ceil(min / step) * step;
    var out = [];
    for (var v = start; v <= max + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : v);
    return out;
  }
  function fmtTick(v) {
    if (Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0)) return v.toExponential(1);
    return String(Math.round(v * 100) / 100);
  }

  N.Graph = Graph;
})(window.NERDLYY = window.NERDLYY || {});
