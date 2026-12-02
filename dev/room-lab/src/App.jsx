import React, { useCallback, useEffect, useRef, useState } from 'react';
import RoomScene from './scene/RoomScene.jsx';
import { PROJECTILE_LESSON } from './data/projectileLesson.js';

const PREF_KEY = 'nerdlyy-room-lab-preferences-v1';
const START_PREFS = { palette: 'nebula', masterLight: 72, accent: '#ff785d', boardBrightness: 100, holoIntensity: 1.7 };

function readPrefs() {
  try { return { ...START_PREFS, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; }
  catch { return START_PREFS; }
}

function App() {
  const [prefs, setPrefs] = useState(readPrefs);
  const [sceneActive, setSceneActive] = useState(false);
  const [sceneEpoch, setSceneEpoch] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [sceneApi, setSceneApi] = useState(null);
  const sceneApiRef = useRef(null);
  const pendingDemo = useRef(false);
  const beginDemoRef = useRef(null);
  const [registry, setRegistry] = useState({});
  const [clips, setClips] = useState([]);
  const [clip, setClip] = useState('');
  const [clipLoop, setClipLoop] = useState(false);
  const [teacherStatus, setTeacherStatus] = useState('Teacher idle');
  const [roomRuntime, setRoomRuntime] = useState(null);

  const [boardVisible, setBoardVisible] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [boardMotion, setBoardMotion] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [hologramOn, setHologramOn] = useState(false);
  const [hologramMotion, setHologramMotion] = useState(false);
  const [holoScale, setHoloScale] = useState(1);
  const [holoRotation, setHoloRotation] = useState(0);
  const [lightingOn, setLightingOn] = useState(true);
  const [effectsOn, setEffectsOn] = useState(true);
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [activeLight, setActiveLight] = useState('LIGHT_CEILING_HALL_FILL');
  const [individualLights, setIndividualLights] = useState({});

  const [demoStatus, setDemoStatus] = useState('stopped');
  const [demoSpeed, setDemoSpeed] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const nextEventRef = useRef(0);
  const [eventLog, setEventLog] = useState([]);
  const [currentEvent, setCurrentEvent] = useState('Ready');

  useEffect(() => {
    localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const updatePref = (key, value) => setPrefs((prev) => ({ ...prev, [key]: value }));

  const handleSceneReady = useCallback((api) => {
    sceneApiRef.current = api;
    setSceneApi(api);
    setSceneReady(true);
    setProgress(100);
    setClips(api.clipNames.map((name) => ({
      name,
      lane: name.startsWith('NOVA_Face_') || name.endsWith('_Face') ? 'face' : 'body',
    })));
    setRegistry(api.registry);
    setClip((current) => current || api.registry.explaining || api.clipNames[0] || '');
  }, []);

  const handleProgress = useCallback((value) => setProgress(value.progress ?? 0), []);
  const handleRegistry = useCallback((_, nextRegistry) => setRegistry(nextRegistry), []);

  const handleRoomRuntime = useCallback((next) => {
    setRoomRuntime((prev) => JSON.stringify(prev) === JSON.stringify(next) ? prev : next);
  }, []);

  const loadRoom = useCallback(() => {
    setSceneReady(false);
    setProgress(1);
    if (sceneActive) {
      setSceneEpoch((value) => value + 1);
    } else {
      setSceneActive(true);
    }
  }, [sceneActive]);

  const setTeacherClip = useCallback((name, lane = 'auto', loop) => {
    if (!name || !sceneApiRef.current?.playClip) return false;
    const okay = sceneApiRef.current.playClip(name, lane, loop);
    if (okay) setTeacherStatus(`Playing ${name}`);
    return okay;
  }, []);

  const resetLessonState = useCallback(() => {
    setBoardVisible(true);
    setSlideIndex(0);
    setBoardMotion(false);
    setHighlight(false);
    setHologramMotion(false);
    setHologramOn(false);
    setHoloScale(1);
    setHoloRotation(0);
    setCameraPreset('overview');
    const idle = registry.idle;
    if (idle) setTeacherClip(idle, 'body', true);
    const faceIdle = sceneApiRef.current?.clipNames?.find((name) => name === 'NOVA_Idle_Loop_HandDynamics_Face' || name === 'NOVA_Idle_Loop_Face');
    if (faceIdle) setTeacherClip(faceIdle, 'face', true);
  }, [registry, setTeacherClip]);

  const applyTimelineEvent = useCallback((event) => {
    setCurrentEvent(event.label);
    setEventLog((list) => [...list.slice(-8), { id: event.id, label: event.label, at: event.at }]);
    switch (event.kind) {
      case 'loaded':
        setBoardVisible(true);
        setSlideIndex(0);
        setCameraPreset('overview');
        break;
      case 'animation':
        setTeacherClip(event.clip, event.lane, event.loop);
        break;
      case 'board':
        setBoardVisible(true);
        setSlideIndex(event.slide);
        setHighlight(false);
        setBoardMotion(false);
        break;
      case 'diagram':
        setBoardVisible(true);
        setSlideIndex(event.slide);
        setBoardMotion(true);
        setCameraPreset('board');
        break;
      case 'highlight':
        setSlideIndex(event.slide);
        setHighlight(true);
        setTeacherClip(registry.pointing, 'body', false);
        break;
      case 'paired-animation': {
        const body = sceneApiRef.current?.clipNames?.includes(event.bodyClip) ? event.bodyClip : registry.speaking;
        const face = sceneApiRef.current?.clipNames?.includes(event.faceClip) ? event.faceClip : registry.faceSpeaking;
        if (body) setTeacherClip(body, 'body', true);
        if (face) setTeacherClip(face, 'face', true);
        break;
      }
      case 'hologram-on':
        setHologramOn(true);
        setHoloRotation(0);
        setHoloScale(1);
        setCameraPreset('table');
        break;
      case 'hologram-motion':
        setHologramMotion(true);
        break;
      case 'hologram-off':
        setHologramMotion(false);
        setHologramOn(false);
        setHoloRotation(0);
        setHoloScale(1);
        break;
      case 'reset-motion':
        setBoardMotion(false);
        setHighlight(false);
        if (registry.idle) setTeacherClip(registry.idle, 'body', true);
        if (registry.idle) {
          const idleFace = sceneApiRef.current?.clipNames?.find((name) => name === 'NOVA_Idle_Loop_HandDynamics_Face' || name === 'NOVA_Idle_Loop_Face');
          if (idleFace) setTeacherClip(idleFace, 'face', true);
        }
        setCameraPreset('overview');
        break;
      default:
        break;
    }
  }, [registry, setTeacherClip]);

  const beginDemo = useCallback(() => {
    resetLessonState();
    elapsedRef.current = 0;
    nextEventRef.current = 0;
    setElapsed(0);
    setEventLog([]);
    setDemoStatus('playing');
    setCurrentEvent('Starting deterministic timeline');
  }, [resetLessonState]);
  beginDemoRef.current = beginDemo;

  useEffect(() => {
    if (sceneReady && pendingDemo.current) {
      pendingDemo.current = false;
      beginDemoRef.current?.();
    }
  }, [sceneReady]);

  const startDemo = useCallback(() => {
    if (!sceneReady) {
      pendingDemo.current = true;
      loadRoom();
      setCurrentEvent('Loading room before demo');
      return;
    }
    beginDemo();
  }, [beginDemo, loadRoom, sceneReady]);

  useEffect(() => {
    if (demoStatus !== 'playing') return undefined;
    let clock = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - clock);
      clock = now;
      elapsedRef.current = Math.min(PROJECTILE_LESSON.totalMs, elapsedRef.current + delta * demoSpeed);
      setElapsed(elapsedRef.current);
      while (nextEventRef.current < PROJECTILE_LESSON.timeline.length && PROJECTILE_LESSON.timeline[nextEventRef.current].at <= elapsedRef.current) {
        applyTimelineEvent(PROJECTILE_LESSON.timeline[nextEventRef.current]);
        nextEventRef.current += 1;
      }
      if (elapsedRef.current >= PROJECTILE_LESSON.totalMs) {
        setDemoStatus('complete');
        setCurrentEvent('Demo complete');
        setHologramOn(false);
        setHologramMotion(false);
      }
    }, 40);
    return () => window.clearInterval(id);
  }, [applyTimelineEvent, demoSpeed, demoStatus]);

  const pauseDemo = () => setDemoStatus((status) => status === 'playing' ? 'paused' : status);
  const resumeDemo = () => setDemoStatus((status) => status === 'paused' ? 'playing' : status);
  const stopDemo = () => {
    setDemoStatus('stopped');
    elapsedRef.current = 0;
    nextEventRef.current = 0;
    setElapsed(0);
    setEventLog([]);
    setCurrentEvent('Stopped · ready to replay');
    resetLessonState();
  };
  const resetScene = () => {
    stopDemo();
    sceneApiRef.current?.stopAll?.();
    if (registry.idle) setTeacherClip(registry.idle, 'body', true);
    const faceIdle = sceneApiRef.current?.clipNames?.find((name) => name === 'NOVA_Idle_Loop_HandDynamics_Face' || name === 'NOVA_Idle_Loop_Face');
    if (faceIdle) setTeacherClip(faceIdle, 'face', true);
    setSceneReady(Boolean(sceneApiRef.current));
  };

  const selectedMeta = clips.find((item) => item.name === clip);
  const slide = PROJECTILE_LESSON.slides[slideIndex];
  const runtimeLightNames = roomRuntime?.lightNames ?? [];
  const formatTime = (milliseconds) => `${String(Math.floor(milliseconds / 60000)).padStart(2, '0')}:${String(Math.floor((milliseconds % 60000) / 1000)).padStart(2, '0')}`;

  return (
    <main className="lab-shell">
      <header className="lab-topbar">
        <div className="lab-mark"><span className="mark-orbit">✦</span><span>NERDLLY <b>ROOM LAB</b></span></div>
        <div className="dev-ribbon">DEVELOPMENT TEST LAB — NOT FOR PRODUCTION</div>
        <div className={`top-status ${sceneReady ? 'is-ready' : ''}`} data-testid="scene-status">
          <i /> {sceneReady ? 'ROOM + Teacher READY' : sceneActive ? `${Math.round(progress)}% LOADING` : 'SCENE NOT LOADED'}
        </div>
      </header>

      <section className="lab-workspace">
        <div className="stage-wrap">
          <RoomScene
            active={sceneActive}
            epoch={sceneEpoch}
            boardVisible={boardVisible}
            slide={slide}
            slideIndex={slideIndex}
            boardBrightness={prefs.boardBrightness}
            boardMotion={boardMotion}
            highlight={highlight}
            hologramOn={hologramOn}
            hologramMotion={hologramMotion}
            holoScale={holoScale}
            holoRotation={holoRotation}
            holoIntensity={prefs.holoIntensity}
            lightingOn={lightingOn}
            effectsOn={effectsOn}
            masterLight={prefs.masterLight}
            individualLights={individualLights}
            palette={prefs.palette}
            accentColor={prefs.accent}
            cameraPreset={cameraPreset}
            onReady={handleSceneReady}
            onProgress={handleProgress}
            onRoomRuntime={handleRoomRuntime}
            onTeacherStatus={setTeacherStatus}
            onRegistry={handleRegistry}
          />

          {!sceneActive && (
            <div className="load-overlay">
              <div className="load-panel">
                <div className="load-orbit"><span /><i /></div>
                <p className="eyebrow">ISOLATED ASSET CHECK</p>
                <h1>Room integration lab</h1>
                <p className="load-copy">Load the existing Teacher and teaching room GLBs, then run the deterministic projectile-motion demo.</p>
                <button className="button button-primary button-large" onClick={loadRoom} data-testid="load-room">Load room</button>
                <div className="asset-pair"><span>ROOM GLB · 3.2 MB</span><span>Teacher GLB · 9.7 MB · runtime clips</span></div>
              </div>
            </div>
          )}

          <div className="canvas-topline">
            <div><span className="canvas-eyebrow">LOCAL PREVIEW</span><strong>Projectile Motion · Integration Test</strong></div>
            <span className="state-chip" data-testid="event-state">{currentEvent}</span>
          </div>

          <div className="canvas-bottomline">
            <div className="camera-group" aria-label="Camera presets">
              {[
                ['overview', 'Overview'], ['board', 'Board'], ['teacher', 'Teacher'], ['table', 'Table'],
              ].map(([value, label]) => (
                <button key={value} className={cameraPreset === value ? 'camera-button active' : 'camera-button'} onClick={() => setCameraPreset(value)} disabled={!sceneReady}>
                  {label}
                </button>
              ))}
            </div>
            {sceneReady && <span className="scene-info">{roomRuntime?.meshCount ?? 154} room meshes <b>·</b> {clips.length} Teacher clips <b>·</b> 1 skin</span>}
          </div>
        </div>

        <aside className="lab-controls" aria-label="Developer test controls">
          <div className="panel-heading">
            <div><p className="eyebrow">CONTROL DECK</p><h2>Integration controls</h2></div>
            <button className="icon-button" onClick={loadRoom} title={sceneActive ? 'Reload room and Teacher' : 'Load room'} aria-label={sceneActive ? 'Reload scene' : 'Load room'}>↻</button>
          </div>

          <section className="control-section demo-section">
            <div className="section-title"><span className="section-icon coral">▶</span><div><h3>Lesson sequence</h3><p>Deterministic · no AI services</p></div></div>
            <div className="demo-title"><strong>{PROJECTILE_LESSON.title}</strong><span>{PROJECTILE_LESSON.subtitle}</span></div>
            <div className="timeline-readout"><span>{formatTime(elapsed)} / 00:42</span><span className={`demo-state state-${demoStatus}`}>{demoStatus.toUpperCase()}</span></div>
            <div className="timeline-track"><span style={{ width: `${Math.min(100, elapsed / PROJECTILE_LESSON.totalMs * 100)}%` }} /></div>
            <div className="button-row">
              <button className="button button-primary" onClick={startDemo} disabled={demoStatus === 'playing'} data-testid="play-demo">{demoStatus === 'paused' ? 'Resume demo' : demoStatus === 'complete' ? 'Replay demo' : 'Play demo'}</button>
              <button className="button button-quiet" onClick={pauseDemo} disabled={demoStatus !== 'playing'}>Pause</button>
              <button className="button button-quiet" onClick={stopDemo} disabled={demoStatus === 'stopped'}>Stop</button>
            </div>
            <label className="inline-select speed-select"><span>Test speed</span><select value={demoSpeed} onChange={(event) => setDemoSpeed(Number(event.target.value))}><option value="1">1×</option><option value="2">2×</option><option value="4">4× QA</option><option value="6">6× QA</option></select></label>
          </section>

          <section className="control-section">
            <div className="section-title"><span className="section-icon blue">◈</span><div><h3>Teacher animation</h3><p>{clips.length ? `${clips.length} clips discovered from GLB` : 'Loads from the character GLB'}</p></div></div>
            <div className="clip-row">
              <select aria-label="Available Teacher animation" value={clip} onChange={(event) => setClip(event.target.value)} disabled={!sceneReady} data-testid="clip-select">
                {clips.map((item) => <option key={item.name} value={item.name}>[{item.lane.toUpperCase()}] {item.name}</option>)}
              </select>
              <button className="button button-small" onClick={() => setTeacherClip(clip, selectedMeta?.lane ?? 'auto', clipLoop)} disabled={!sceneReady || !clip}>Play</button>
            </div>
            <label className="check-line"><input type="checkbox" checked={clipLoop} onChange={(event) => setClipLoop(event.target.checked)} /> Loop selected clip</label>
            <div className="micro-status" data-testid="teacher-status">{teacherStatus}</div>
          </section>

          <section className="control-section">
            <div className="section-title"><span className="section-icon cyan">▤</span><div><h3>Digital board</h3><p>HTML content on the existing screen</p></div></div>
            <div className="button-row">
              <button className="button button-quiet" onClick={() => setBoardVisible((value) => !value)}>{boardVisible ? 'Hide board' : 'Show board'}</button>
              <button className="button button-quiet" onClick={() => setSlideIndex((value) => (value + 1) % PROJECTILE_LESSON.slides.length)}>Next slide</button>
              <button className={boardMotion ? 'button button-tinted' : 'button button-quiet'} onClick={() => setBoardMotion((value) => !value)}>{boardMotion ? 'Stop path' : 'Animate path'}</button>
            </div>
            <RangeControl label="Board brightness" value={prefs.boardBrightness} min={30} max={140} suffix="%" onChange={(value) => updatePref('boardBrightness', value)} />
          </section>

          <section className="control-section">
            <div className="section-title"><span className="section-icon violet">◎</span><div><h3>Hologram table</h3><p>Default state: off</p></div></div>
            <div className="button-row">
              <button className={hologramOn ? 'button button-tinted' : 'button button-quiet'} onClick={() => { setHologramOn((value) => !value); setHologramMotion(false); }} disabled={!sceneReady}>{hologramOn ? 'Deactivate table' : 'Activate table'}</button>
              <button className="button button-quiet" onClick={() => { setHologramOn(true); setHologramMotion((value) => !value); }} disabled={!sceneReady}>{hologramMotion ? 'Stop demo' : 'Animate model'}</button>
            </div>
            <RangeControl label="Model zoom" value={Math.round(holoScale * 100)} min={55} max={160} suffix="%" onChange={(value) => setHoloScale(value / 100)} />
            <RangeControl label="Rotate model" value={Math.round((holoRotation / (Math.PI * 2)) * 360)} min={0} max={360} suffix="°" onChange={(value) => setHoloRotation((value / 180) * Math.PI)} />
            <RangeControl label="Hologram emission" value={Math.round(prefs.holoIntensity * 50)} min={10} max={200} suffix="%" onChange={(value) => updatePref('holoIntensity', value / 50)} />
          </section>

          <section className="control-section compact-controls">
            <div className="section-title"><span className="section-icon amber">☼</span><div><h3>Room appearance</h3><p>Local-only test preferences</p></div></div>
            <div className="control-grid">
              <label className="inline-select"><span>Material preset</span><select value={prefs.palette} onChange={(event) => updatePref('palette', event.target.value)}><option value="nebula">Nebula titanium</option><option value="arctic">Arctic silver</option><option value="solar">Solar dusk</option></select></label>
              <label className="color-select"><span>Accent colour</span><input type="color" value={prefs.accent} onChange={(event) => updatePref('accent', event.target.value)} /></label>
            </div>
            <RangeControl label="Master lighting" value={prefs.masterLight} min={0} max={120} suffix="%" onChange={(value) => updatePref('masterLight', value)} />
            <div className="button-row toggle-row">
              <button className={lightingOn ? 'button button-tinted' : 'button button-quiet'} onClick={() => setLightingOn((value) => !value)}>Room lights {lightingOn ? 'on' : 'off'}</button>
              <button className={effectsOn ? 'button button-tinted' : 'button button-quiet'} onClick={() => setEffectsOn((value) => !value)}>Accent effects {effectsOn ? 'on' : 'off'}</button>
            </div>
            <label className="inline-select"><span>Individual light</span><select value={activeLight} onChange={(event) => setActiveLight(event.target.value)} disabled={!runtimeLightNames.length}>{runtimeLightNames.map((name) => <option key={name}>{name}</option>)}</select></label>
            {runtimeLightNames.length > 0 && <RangeControl label="Selected light" value={individualLights[activeLight] ?? 100} min={0} max={200} suffix="%" onChange={(value) => setIndividualLights((current) => ({ ...current, [activeLight]: value }))} />}
          </section>

          <section className="control-section inspector-section">
            <div className="section-title"><span className="section-icon neutral">⌁</span><div><h3>Event inspector</h3><p data-testid="event-inspector-state">{currentEvent}</p></div></div>
            <ol className="event-list" data-testid="event-log">
              {eventLog.length ? eventLog.slice(-4).map((event) => <li key={event.id}><span>{formatTime(event.at)}</span>{event.label}</li>) : <li className="empty-event">Timeline events will appear here.</li>}
            </ol>
            <div className="button-row inspector-actions">
              <button className="button button-quiet" onClick={resetScene}>Reset scene</button>
              <button className="button button-quiet" onClick={() => { setHologramOn(false); setHologramMotion(false); setBoardVisible(false); }}>Hide overlays</button>
            </div>
            {sceneReady && <div className="runtime-foot">{sceneApi?.modelHeight?.toFixed(2)} m Teacher <b>·</b> {runtimeLightNames.length} room lights <b>·</b> prefs saved locally</div>}
          </section>
        </aside>
      </section>
    </main>
  );
}

function RangeControl({ label, value, min, max, suffix = '', onChange }) {
  return (
    <label className="range-control">
      <span>{label}<b>{value}{suffix}</b></span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export default App;
