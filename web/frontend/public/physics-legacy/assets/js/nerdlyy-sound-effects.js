/* Nerdlyy local UI sound helper — no dependencies, remote files, or autoplay. */
(function (root) {
  'use strict';
  const BASE = 'assets/audio/ui-sounds/';
  const FILES = {
    click:'ui-click.wav', hover:'ui-hover.wav', select:'ui-select.wav', back:'ui-back.wav',
    toggleOn:'ui-toggle-on.wav', toggleOff:'ui-toggle-off.wav', copy:'copy-confirm.wav',
    success:'success.wav', error:'error.wav', countdown:'countdown-beep.wav', go:'countdown-go.wav',
    roomFound:'room-found.wav', win:'match-win.wav', loss:'match-loss.wav', roundStart:'round-start.wav',
    heartLost:'heart-lost.wav', correct:'answer-correct.wav', incorrect:'answer-incorrect.wav',
    playerJoined:'player-joined.wav', playerLeft:'player-left.wav', eliminated:'round-eliminated.wav',
    achievement:'achievement-unlock.wav', shortcut:'keyboard-shortcut.wav', run:'ide-run.wav',
    stop:'ide-stop.wav', testPass:'ide-test-pass.wav', testFail:'ide-test-fail.wav'
  };
  let enabled = true;
  let volume = 0.45;
  const pool = new Map();
  function getAudio(key) {
    const file = FILES[key];
    if (!file) return null;
    let list = pool.get(key);
    if (!list) { list = []; pool.set(key, list); }
    let a = list.find(x => x.paused || x.ended);
    if (!a && list.length < 3) { a = new Audio(BASE + file); a.preload = 'auto'; list.push(a); }
    return a || null;
  }
  function play(key, options) {
    if (!enabled) return Promise.resolve(false);
    const a = getAudio(key);
    if (!a) return Promise.resolve(false);
    const opts = options || {};
    try {
      a.pause(); a.currentTime = 0;
      a.volume = Math.max(0, Math.min(1, (opts.volume == null ? volume : opts.volume)));
      const result = a.play();
      return result && typeof result.then === 'function' ? result.then(() => true).catch(() => false) : Promise.resolve(true);
    } catch (_) { return Promise.resolve(false); }
  }
  function setEnabled(value) { enabled = !!value; }
  function setVolume(value) { const n = Number(value); if (Number.isFinite(n)) volume = Math.max(0, Math.min(1,n)); }
  function isEnabled() { return enabled; }
  function preload(keys) { (keys || Object.keys(FILES)).forEach(k => { const a = getAudio(k); if (a) a.load(); }); }
  root.NerdlyySounds = Object.freeze({ play, setEnabled, setVolume, isEnabled, preload, keys: () => Object.keys(FILES) });
})(window);
