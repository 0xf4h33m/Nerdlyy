/* Nerdlyy — Power Lab app: crane lifts crates, P = Fv, efficiency, hp, kWh. */
(function (N) {
  'use strict';
  var U = N.utils, LK = N.labkit, P = N.physics.powerLab;

  var G = 9.8;
  var state = {
    running: false, paused: false,
    mass: 100, v: 4, eta: 0.8,
    y: 0, t: 0, target: 20,
    hist: []
  };
  var cv, cx, loop;

  document.addEventListener('DOMContentLoaded', function () {
    cv = document.getElementById('crane-canvas');
    if (!cv) return;
    cx = cv.getContext('2d');
    U.fitCanvas(cv);

    LK.bindSlider('m-slider', function (v) { state.mass = v; }, function (v) { return U.fmt(v, 0) + ' kg'; });
    LK.bindSlider('v-slider', function (v) { state.v = v; }, function (v) { return U.fmt(v, 1) + ' m/s'; });
    LK.bindSlider('eta-slider', function (v) { state.eta = v; }, function (v) { return U.fmt(v * 100, 0) + ' %'; });

    var btns = LK.runButtons({
      onRun: function () { if (state.paused) { state.paused = false; loop.start(); } else { resetSim(); state.running = true; loop.start(); } },
      onPause: function () { state.paused = true; loop.stop(); btns.set('paused'); },
      onReset: function () { resetSim(); draw(); }
    });
    btns.set('idle');

    loop = LK.makeLoop({
      subDt: 1 / 120,
      step: function (dt) {
        state.t += dt;
        state.y = Math.min(state.target, state.y + state.v * dt);
        state.hist.push({ t: state.t, P: P.power(P.weight(state.mass, G), state.v) });
        if (state.hist.length > 1200) state.hist.shift();
        if (state.y >= state.target) { finish(); return false; }
        return true;
      },
      draw: draw
    });

    LK.prediction({
      inputId: 'pred-input', btnId: 'pred-btn', resultId: 'pred-result', labId: 'power-lab',
      compute: function (pred) {
        var pout = P.power(P.weight(state.mass, G), state.v);
        return { actual: pout / 1000, unit: 'kW', digits: 2,
          note: 'P = F v = ' + U.fmt(P.weight(state.mass, G), 0) + ' N × ' + U.fmt(state.v, 1) + ' m/s = ' + U.fmt(pout, 0) + ' W' };
      }
    });

    LK.completeButton('power-lab');
    draw();
    updateReadouts();
  });

  function resetSim() {
    state.running = false; state.paused = false;
    state.y = 0; state.t = 0; state.hist = [];
    var b = document.getElementById('run'); if (b) b.disabled = false;
    var p = document.getElementById('pause'); if (p) p.disabled = true;
    var r = document.getElementById('reset'); if (r) r.disabled = true;
  }

  function finish() {
    state.running = false;
    var b = document.getElementById('run'); if (b) b.disabled = true;
    var r = document.getElementById('reset'); if (r) r.disabled = false;
    U.toast('Lift complete: ' + U.fmt(state.target, 0) + ' m in ' + U.fmt(state.t, 1) + ' s', 'ok');
  }

  function updateReadouts() {
    var F = P.weight(state.mass, G);
    var pout = P.power(F, state.v);
    var pin = P.inputPower(pout, state.eta);
    set('ro-F', U.fmt(F, 0) + ' N');
    set('ro-P', U.fmt(pout, 0) + ' W');
    set('ro-hp', U.fmt(P.hp(pout), 2) + ' hp');
    set('ro-Pin', U.fmt(pin, 0) + ' W');
    set('ro-loss', U.fmt(pin - pout, 0) + ' W');
    set('ro-kWh', U.fmt(P.kWh(pin * Math.max(state.t, 0.001)), 5) + ' kWh');
  }
  function set(id, s) { var el = document.getElementById(id); if (el) el.textContent = s; }

  function draw() {
    var w = cv.clientWidth, h = cv.clientHeight;
    cx.clearRect(0, 0, w, h);
    var ink = '#172747', coral = '#FF6B50', blue = '#8DB5F4', mint = '#9DD9C7', line = '#E7E1D5';

    /* ground + building */
    cx.strokeStyle = line; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(30, h - 26); cx.lineTo(w - 30, h - 26); cx.stroke();
    var bx = w - 110;
    cx.fillStyle = '#F2EEE6'; cx.fillRect(bx, h - 26 - 150, 80, 150);
    cx.strokeStyle = line; cx.strokeRect(bx, h - 26 - 150, 80, 150);
    for (var fl = 1; fl <= 4; fl++) {
      var fy = h - 26 - 150 + fl * 30;
      cx.beginPath(); cx.moveTo(bx, fy); cx.lineTo(bx + 80, fy); cx.stroke();
    }

    /* crane mast + jib */
    var mx = 70;
    cx.strokeStyle = ink; cx.lineWidth = 5;
    cx.beginPath(); cx.moveTo(mx, h - 26); cx.lineTo(mx, 44); cx.stroke();
    cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(mx - 14, 44); cx.lineTo(w - 60, 44); cx.stroke();
    cx.beginPath(); cx.moveTo(mx, 44); cx.lineTo(mx + 60, 26); cx.stroke();

    /* trolley + cable position: crate rises toward target */
    var trolleyX = mx + 60 + (bx + 40 - mx - 60) * 0.45;
    var ground = h - 26;
    var topY = 60;
    var frac = state.target > 0 ? state.y / state.target : 0;
    var crateY = ground - 30 - (ground - 30 - topY) * frac;

    /* cable */
    cx.strokeStyle = ink; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(trolleyX, 48); cx.lineTo(trolleyX, crateY); cx.stroke();
    /* trolley */
    cx.fillStyle = ink; cx.fillRect(trolleyX - 12, 44, 24, 12);

    /* crate */
    var s = 34 + Math.min(26, state.mass / 8);
    cx.fillStyle = coral; cx.fillRect(trolleyX - s / 2, crateY, s, s);
    cx.strokeStyle = '#C44833'; cx.lineWidth = 2; cx.strokeRect(trolleyX - s / 2, crateY, s, s);
    cx.fillStyle = '#fff'; cx.font = '600 11px ui-sans-serif, system-ui';
    cx.textAlign = 'center';
    cx.fillText(U.fmt(state.mass, 0) + ' kg', trolleyX, crateY + s / 2 + 4);

    /* velocity arrow */
    if (state.y < state.target - 0.01) {
      arrow(cx, trolleyX + s / 2 + 14, crateY + s, trolleyX + s / 2 + 14, crateY - 6, blue);
      label(cx, 'v = ' + U.fmt(state.v, 1) + ' m/s', trolleyX + s / 2 + 20, crateY + s / 2, 'left');
    }

    /* height ruler */
    cx.strokeStyle = line; cx.setLineDash([4, 4]);
    cx.beginPath(); cx.moveTo(trolleyX - s / 2 - 24, topY); cx.lineTo(trolleyX - s / 2 - 24, ground - 30); cx.stroke();
    cx.setLineDash([]);
    cx.fillStyle = ink; cx.font = '600 11px ui-sans-serif, system-ui'; cx.textAlign = 'right';
    cx.fillText(U.fmt(state.y, 1) + ' / ' + U.fmt(state.target, 0) + ' m', trolleyX - s / 2 - 30, (topY + ground - 30) / 2);

    /* power bar */
    var F = P.weight(state.mass, G), pout = P.power(F, state.v), pin = P.inputPower(pout, state.eta);
    var barW = 120, barX = 34, barY = 66;
    var maxW = Math.max(pin, 8000);
    cx.fillStyle = mint; cx.fillRect(barX, barY, barW * pout / maxW, 16);
    cx.fillStyle = '#E8B4A0'; cx.fillRect(barX + barW * pout / maxW, barY, barW * (pin - pout) / maxW, 16);
    cx.strokeStyle = ink; cx.lineWidth = 1.5; cx.strokeRect(barX, barY, barW, 16);
    cx.fillStyle = ink; cx.font = '600 11px ui-sans-serif, system-ui'; cx.textAlign = 'left';
    cx.fillText('useful ' + U.fmt(pout, 0) + ' W', barX, barY - 6);
    cx.fillText('input ' + U.fmt(pin, 0) + ' W (heat ' + U.fmt(pin - pout, 0) + ' W)', barX, barY + 30);

    updateReadouts();
  }

  function arrow(c, x1, y1, x2, y2, col) {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    var ang = Math.atan2(y2 - y1, x2 - x1);
    c.beginPath();
    c.moveTo(x2, y2);
    c.lineTo(x2 - 8 * Math.cos(ang - 0.4), y2 - 8 * Math.sin(ang - 0.4));
    c.lineTo(x2 - 8 * Math.cos(ang + 0.4), y2 - 8 * Math.sin(ang + 0.4));
    c.closePath(); c.fill();
  }
  function label(c, text, x, y, align) {
    c.fillStyle = '#fff'; c.font = '600 11px ui-sans-serif, system-ui';
    var wd = c.measureText(text).width + 10;
    if (align === 'left') { c.fillRect(x, y - 9, wd, 15); c.fillStyle = '#172747'; c.textAlign = 'left'; c.fillText(text, x + 5, y + 2); }
  }
})(window.NERDLYY = window.NERDLYY || {});
