/* Nerdlyy Asset Gallery — reads ASSET_MANIFEST.json, no build step. */
(function () {
  'use strict';

  const ROOT = '../../';                       // gallery page → assets/ root
  const CHUNK = 60;                            // incremental grid render size

  const els = {
    stats: document.getElementById('lib-stats'),
    sidebar: document.getElementById('sidebar'),
    chips: document.getElementById('chips'),
    resultInfo: document.getElementById('result-info'),
    grid: document.getElementById('grid'),
    sentinel: document.getElementById('sentinel'),
    empty: document.getElementById('empty'),
    search: document.getElementById('search'),
    detail: document.getElementById('detail'),
    veil: document.getElementById('veil'),
    stage: document.getElementById('d-stage'),
    meta: document.getElementById('d-meta'),
    usage: document.getElementById('d-usage'),
    dName: document.getElementById('d-name'),
    dId: document.getElementById('d-id'),
  };

  const CAT_LABEL = {
    icons: 'Icons', illustrations: 'Illustrations', backgrounds: 'Backgrounds',
    motion: 'Motion presets', animations: 'Animated illustrations', audio: 'Sound effects',
    educational: 'Educational', vfx: 'Visual effects', models3d: '3D models',
  };
  const CAT_ORDER = ['icons', 'illustrations', 'backgrounds', 'motion', 'animations',
                     'audio', 'educational', 'vfx', 'models3d'];

  let MANIFEST = null;
  let BY_ID = new Map();
  let current = [];                            // filtered asset list
  let rendered = 0;
  let state = { cat: 'all', sub: null, q: '' };
  let audioEl = null, audioBtn = null;         // single global audio player
  let lottiePlayers = [];                      // cleanup on detail close
  let motionStyle = null;                      // injected keyframes <style>

  /* ---------------- helpers ---------------- */
  const fileUrl = (p) => p ? ROOT + encodeURI(p) : '';
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtDur = (ms) => ms ? (ms >= 1000 ? (ms / 1000).toFixed(ms % 1000 ? 1 : 0) + ' s' : ms + ' ms') : '';
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  // manifest stores dimensions as "WxH" strings (or null); parse defensively
  function fmtDimensions(d) {
    if (!d) return '';
    if (typeof d === 'string') {
      const m = d.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)$/);
      if (m) return `${m[1]} × ${m[2]}`;
      return d;
    }
    return `${d.width ?? '?'} × ${d.height ?? '?'}`;
  }

  function stopAudio() {
    if (audioEl) { audioEl.pause(); audioEl = null; }
    if (audioBtn) { audioBtn.classList.remove('playing'); audioBtn.textContent = '▶'; audioBtn = null; }
  }

  function playAudio(rec, btn) {
    if (audioBtn === btn && audioEl) { stopAudio(); return; }
    stopAudio();
    audioEl = new Audio(fileUrl(rec.ogg_path || rec.path));
    audioEl.volume = 0.7;
    audioBtn = btn; btn.classList.add('playing'); btn.textContent = '■';
    audioEl.addEventListener('ended', stopAudio);
    audioEl.addEventListener('error', stopAudio);
    audioEl.play().catch(stopAudio);
  }

  function cleanupDetail() {
    lottiePlayers.forEach(p => { try { p.destroy(); } catch (_) {} });
    lottiePlayers = [];
    if (motionStyle) { motionStyle.remove(); motionStyle = null; }
    stopAudio();
    els.stage.querySelectorAll('model-viewer').forEach(m => { m.src = null; m.remove(); });
  }

  function copy(text, btn) {
    const done = () => { const t = btn.textContent; btn.textContent = 'Copied ✓'; setTimeout(() => btn.textContent = t, 1200); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { const ta = document.createElement('textarea'); ta.value = text; document.body.append(ta); ta.select();
           document.execCommand('copy'); ta.remove(); done(); }
  }

  /* ---------------- sidebar ---------------- */
  function buildSidebar() {
    const counts = MANIFEST.counts.by_category;
    const total = MANIFEST.counts.total_assets;
    document.getElementById('cnt-all').textContent = total;
    // static "All assets" button ships without a listener — wire it here
    els.sidebar.querySelector('.cat-btn').addEventListener('click', () => setCategory('all'));
    els.stats.textContent = `${total} original assets · ${Object.keys(counts).length} categories · ${MANIFEST.license}`;
    CAT_ORDER.forEach(cat => {
      const b = document.createElement('button');
      b.className = 'cat-btn'; b.dataset.cat = cat;
      b.innerHTML = `<span class="cat-name">${CAT_LABEL[cat]}</span><span class="cat-count">${counts[cat] || 0}</span>`;
      b.addEventListener('click', () => setCategory(cat));
      els.sidebar.appendChild(b);
    });
  }

  function setCategory(cat) {
    state.cat = cat; state.sub = null;
    els.sidebar.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('is-active', b.dataset.cat === cat));
    buildChips();
    refresh();
  }

  function buildChips() {
    els.chips.innerHTML = '';
    const cat = state.cat === 'all' ? null : state.cat;
    let subs = [];
    if (cat) subs = Object.keys(MANIFEST.categories[cat].subcategories || {});
    if (!subs.length) return;
    const mk = (label, val) => {
      const c = document.createElement('button');
      c.className = 'chip' + (state.sub === val ? ' is-active' : '');
      c.textContent = label;
      c.addEventListener('click', () => { state.sub = state.sub === val ? null : val; buildChips(); refresh(); });
      els.chips.appendChild(c);
    };
    mk('All', null);
    subs.forEach(s => mk(s.replace(/-/g, ' '), s));
  }

  /* ---------------- filtering + grid ---------------- */
  function applyFilter() {
    const q = state.q.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    current = MANIFEST.assets.filter(a => {
      if (state.cat !== 'all' && a.category !== state.cat) return false;
      if (state.sub && a.subcategory !== state.sub) return false;
      if (!terms.length) return true;
      const hay = [a.name, a.id, a.subcategory, a.description, ...(a.tags || [])].join(' ').toLowerCase();
      return terms.every(t => hay.includes(t));
    });
  }

  function refresh() {
    applyFilter();
    rendered = 0;
    els.grid.innerHTML = '';
    els.empty.hidden = current.length > 0;
    els.resultInfo.textContent = `${current.length} asset${current.length === 1 ? '' : 's'}`;
    renderMore();
  }

  const renderChunk = new Set();               // records rendered as HTML string per card type

  function renderMore() {
    if (rendered >= current.length) { els.sentinel.hidden = true; return; }
    els.sentinel.hidden = false;
    const end = Math.min(rendered + CHUNK, current.length);
    const frag = document.createDocumentFragment();
    for (let i = rendered; i < end; i++) frag.appendChild(cardEl(current[i]));
    rendered = end;
    els.grid.appendChild(frag);
    els.sentinel.hidden = rendered >= current.length;
  }

  function cardEl(a) {
    const card = document.createElement('article');
    card.className = 'card';
    card.tabIndex = 0;
    card.dataset.id = a.id;
    const body = `
      <div class="card-body">
        <div class="card-name" title="${esc(a.name)}">${esc(a.name)}</div>
        <div class="card-sub">${esc(a.subcategory)} · ${esc(a.format)}</div>
        <div class="tags">${(a.tags || []).slice(0, 3).map(t => `<span>${esc(t)}</span>`).join('')}</div>
      </div>`;
    card.innerHTML = `<div class="thumb checker"></div>${body}`;
    paintThumb(card.firstElementChild, a);
    card.addEventListener('click', () => openDetail(a));
    card.addEventListener('keydown', e => { if (e.key === 'Enter') openDetail(a); });
    return card;
  }

  function paintThumb(thumb, a) {
    const fmt = a.format;
    if (fmt === 'svg' && !a.path.includes('/smil/')) {
      const img = new Image();
      img.loading = 'lazy'; img.alt = a.name;
      img.src = fileUrl(a.path);
      thumb.appendChild(img);
      return;
    }
    if (fmt === 'svg' && a.path.includes('/smil/')) {   // SMIL animates inside <img>
      const img = new Image();
      img.loading = 'lazy'; img.alt = a.name;
      img.src = fileUrl(a.path);
      thumb.appendChild(img);
      return;
    }
    if (fmt === 'json' && a.category === 'animations') {
      thumb.innerHTML = `<div class="tile-word">LOTTIE · ${esc(fmtDur(a.duration_ms))}</div>`;
      return;
    }
    if (fmt === 'json' && a.category === 'motion') {
      const d = document.createElement('div');
      d.className = 'motion-demo';
      thumb.appendChild(d);
      return;
    }
    if (fmt === 'wav') {
      const btn = document.createElement('button');
      btn.className = 'play-btn'; btn.textContent = '▶'; btn.title = 'Play ' + a.name;
      btn.addEventListener('click', e => { e.stopPropagation(); playAudio(a, btn); });
      thumb.appendChild(btn);
      return;
    }
    if (fmt === 'glb') {
      thumb.innerHTML = `<div class="tile-word">3D · GLB</div>`;
      return;
    }
    thumb.innerHTML = `<div class="tile-word">${esc(fmt.toUpperCase())}</div>`;
  }

  /* ---------------- detail ---------------- */
  function openDetail(a) {
    cleanupDetail();
    els.dName.textContent = a.name;
    els.dId.textContent = a.id;
    paintStage(a);
    paintMeta(a);
    paintUsage(a);
    els.detail.hidden = false; els.veil.hidden = false;
    els.detail.scrollTop = 0;
  }
  function closeDetail() {
    cleanupDetail();
    els.detail.hidden = true; els.veil.hidden = true;
  }

  function paintStage(a) {
    const st = els.stage;
    st.classList.add('checker');
    st.innerHTML = '';
    const fmt = a.format;
    if (fmt === 'svg') {
      const img = new Image(); img.alt = a.name; img.src = fileUrl(a.path);
      st.appendChild(img);
      if (a.json_path) {
        const note = document.createElement('p'); note.className = 'playing-note';
        note.textContent = 'Transition effect — also ships a JSON replay twin (see metadata).';
        st.appendChild(note);
      }
      return;
    }
    if (fmt === 'json' && a.category === 'animations') {
      const host = document.createElement('div');
      host.style.cssText = 'width:240px;height:240px';
      st.appendChild(host);
      const note = document.createElement('p'); note.className = 'playing-note';
      const dims = a.dimensions && typeof a.dimensions === 'string'
        ? a.dimensions.replace('x', '×') : (a.dimensions ? `${a.dimensions.width}×${a.dimensions.height}` : '');
      note.textContent = `Lottie ${dims} · ${fmtDur(a.duration_ms)} · renderer: lottie-web`;
      st.appendChild(note);
      try {
        lottiePlayers.push(lottie.loadAnimation({
          container: host, renderer: 'svg', loop: true, autoplay: true,
          path: fileUrl(a.path),
        }));
      } catch (e) { host.innerHTML = '<div class="tile-word">lottie load failed</div>'; }
      return;
    }
    if (fmt === 'json' && a.category === 'motion') {
      runMotionPreset(a, st);
      return;
    }
    if (fmt === 'wav') {
      const wrap = document.createElement('div');
      const btn = document.createElement('button');
      btn.className = 'play-btn'; btn.textContent = '▶';
      btn.addEventListener('click', () => playAudio(a, btn));
      const au = document.createElement('audio');
      au.controls = true; au.className = 'audio-controls';
      au.src = fileUrl(a.ogg_path || a.path);
      au.addEventListener('play', () => stopAudio());
      wrap.append(btn, au);
      st.appendChild(wrap);
      return;
    }
    if (fmt === 'glb') {
      const mv = document.createElement('model-viewer');
      mv.className = 'mv';
      mv.setAttribute('camera-controls', '');
      mv.setAttribute('auto-rotate', '');
      mv.setAttribute('rotation-per-second', '10deg');
      mv.setAttribute('shadow-intensity', '0.5');
      mv.setAttribute('environment-image', 'neutral');
      mv.src = fileUrl(a.path);
      mv.alt = a.name;
      st.appendChild(mv);
      const note = document.createElement('p'); note.className = 'playing-note';
      note.textContent = 'GLB · metres · Y-up · drag to orbit';
      st.appendChild(note);
      return;
    }
    st.innerHTML = `<div class="tile-word">${esc(fmt.toUpperCase())}</div>`;
  }

  /* motion preset live demo: inject keyframes, apply animation class, replay button */
  async function runMotionPreset(a, st) {
    let cfg = null;
    try { cfg = await (await fetch(fileUrl(a.path))).json(); } catch (_) {}
    if (!cfg || !cfg.css) { st.innerHTML = '<div class="tile-word">preset config</div>'; return; }
    motionStyle = document.createElement('style');
    motionStyle.textContent = cfg.css.keyframes;
    document.head.appendChild(motionStyle);

    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:14px';
    const demo = document.createElement('div');
    demo.style.cssText = 'width:64px;height:64px;border-radius:12px;background:#FF6B50;box-shadow:0 6px 16px rgba(255,107,80,.35);display:grid;place-items:center;color:#fff;font-weight:600';
    demo.textContent = 'Aa';
    demo.className = cfg.css.class_name;
    const replay = document.createElement('button');
    replay.textContent = 'Replay'; replay.className = 'chip';
    const run = () => {
      demo.style.animation = 'none'; void demo.offsetWidth;
      // stored shorthand carries a trailing ';' which invalidates inline assignment
      demo.style.animation = cfg.css.animation.replace(/;+\s*$/, '');
    };
    replay.addEventListener('click', run);
    const info = document.createElement('p'); info.className = 'playing-note';
    info.textContent = `${cfg.duration_ms} ms · ${cfg.easing}${cfg.delay_ms ? ' · delay ' + cfg.delay_ms + ' ms' : ''}`;
    wrap.append(demo, replay, info);
    st.appendChild(wrap);
    run();
  }

  function paintMeta(a) {
    const rows = [
      ['Category', `${a.category} / ${a.subcategory}`],
      ['Format', a.format],
      ['Path', a.path],
    ];
    if (a.ogg_path) rows.push(['OGG twin', a.ogg_path]);
    if (a.json_path) rows.push(['JSON twin', a.json_path]);
    if (a.dimensions) rows.push(['Dimensions', fmtDimensions(a.dimensions)]);
    if (a.duration_ms) rows.push(['Duration', a.duration_ms + ' ms']);
    rows.push(['Description', a.description]);
    rows.push(['Recommended usage', a.recommended_usage]);
    rows.push(['Tags', (a.tags || []).join(', ')]);
    rows.push(['License', a.license]);
    rows.push(['Source', `${a.source} · ${a.author}`]);
    rows.push(['Status', `${a.status} · v${a.version}`]);
    if (a.preview) rows.push(['Preview sheet', a.preview]);
    els.meta.innerHTML = rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
  }

  const USAGE = {
    icon: (a) => `<img src="/assets/${a.path}" alt="" width="24" height="24">\n<!-- icons use stroke="currentColor" → theme with CSS colour -->`,
    illustration: (a) => `<img src="/assets/${a.path}" alt="${a.name}" loading="lazy">`,
    background: (a) => `.section {\n  background: url('/assets/${a.path}') center / cover no-repeat;\n}`,
    motion: (a) => `const cfg = await fetch('/assets/${a.path}').then(r => r.json());\nel.style.animation = cfg.css.animation;   // duration ${'{{d}}'}ms · ${''}easing in cfg.easing\n// reduced-motion: cfg.css.reduced_motion`,
    lottie: (a) => `lottie.loadAnimation({\n  container: el, renderer: 'svg', loop: true,\n  path: '/assets/${a.path}',\n});`,
    smil: (a) => `<img src="/assets/${a.path}" alt="${a.name}" width="120">\n<!-- self-animating SVG, no runtime -->`,
    audio: (a) => `const sfx = new Audio('/assets/${a.ogg_path}');   // OGG delivery copy\nsfx.volume = 0.6; sfx.play().catch(() => {});`,
    educational: (a) => `<!-- static teaching figure · no baked captions -->\n<img src="/assets/${a.path}" alt="${a.name}" class="edu-figure">`,
    vfx: (a) => `<!-- static preview + programmatic replay twin -->\n<img src="/assets/${a.path}" alt="">\nconst spec = await fetch('/assets/${a.json_path || a.path}').then(r => r.json());`,
    models3d: (a) => `<model-viewer src="/assets/${a.path}"\n              camera-controls auto-rotate\n              style="width:320px;height:320px"></model-viewer>`,
  };

  function paintUsage(a) {
    let u;
    if (a.category === 'icons') u = USAGE.icon(a);
    else if (a.category === 'illustrations') u = USAGE.illustration(a);
    else if (a.category === 'backgrounds') u = USAGE.background(a);
    else if (a.category === 'motion') u = USAGE.motion(a);
    else if (a.category === 'animations' && a.format === 'json') u = USAGE.lottie(a);
    else if (a.category === 'animations') u = USAGE.smil(a);
    else if (a.category === 'audio') u = USAGE.audio(a);
    else if (a.category === 'educational') u = USAGE.educational(a);
    else if (a.category === 'vfx') u = USAGE.vfx(a);
    else if (a.category === 'models3d') u = USAGE.models3d(a);
    els.usage.textContent = u || '';
  }

  /* ---------------- wiring ---------------- */
  els.detail.querySelector('#detail-close').addEventListener('click', closeDetail);
  els.veil.addEventListener('click', closeDetail);
  document.getElementById('copy-path').addEventListener('click', e => {
    const id = els.dId.textContent; const a = BY_ID.get(id); if (a) copy(a.path, e.target);
  });
  document.getElementById('copy-id').addEventListener('click', e => {
    copy(els.dId.textContent, e.target);
  });
  els.search.addEventListener('input', debounce(() => { state.q = els.search.value; refresh(); }, 120));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeDetail();
    if (e.key === '/' && document.activeElement !== els.search) { e.preventDefault(); els.search.focus(); }
  });
  new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) renderMore();
  }, { root: els.grid.closest('.content'), rootMargin: '600px' })
    .observe(els.sentinel);

  fetch(ROOT + 'ASSET_MANIFEST.json')
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(m => {
      MANIFEST = m;
      BY_ID = new Map(m.assets.map(a => [a.id, a]));
      buildSidebar();
      refresh();
    })
    .catch(err => {
      els.stats.textContent = 'Failed to load ASSET_MANIFEST.json — ' + err.message +
        ' (serve assets/ over http, e.g. python3 -m http.server)';
    });
})();
