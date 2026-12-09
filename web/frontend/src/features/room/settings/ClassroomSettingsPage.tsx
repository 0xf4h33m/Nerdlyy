'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Accessibility, ArrowLeft, Check, Gauge, MonitorCog, RotateCcw } from 'lucide-react';
import { CLASSROOM_GRAPHICS_PRESETS, type ClassroomQualityTier } from '../classroomPerformance';
import { getRoomDefaultPovPreference, saveUserPreference, subscribeUserPreferences } from '../../../lib/userPreferences';
import {
  clearClassroomActiveQualityTier,
  getClassroomActiveQualityTier,
  getClassroomRoomPreference,
  setClassroomRoomPreference,
  getClassroomQualityPreference,
  getClassroomReducedMotionPreference,
  getClassroomBoardRevealPreference,
  setClassroomBoardRevealPreference,
  getClassroomBoardThemePreference,
  setClassroomBoardThemePreference,
  getClassroomSharpCameraPreference,
  setClassroomSharpCameraPreference,
  getClassroomCameraSmoothnessPreference,
  setClassroomCameraSmoothnessPreference,
  getClassroomCameraSensitivityPreference,
  setClassroomCameraSensitivityPreference,
  type ClassroomBoardTheme,
  type ClassroomCameraSmoothness,
  setClassroomQualityPreference,
  setClassroomReducedMotionPreference,
  type ClassroomQualityPreference,
} from '../classroomPreferences';
import styles from './ClassroomSettingsPage.module.css';

const TIER_ORDER: ClassroomQualityTier[] = ['cinematic', 'high', 'balanced', 'efficient', 'minimal'];
const QUALITY = TIER_ORDER.map((id) => ({ id, ...CLASSROOM_GRAPHICS_PRESETS[id] }));

export function ClassroomSettingsPage({ embedded = false, onClose }: { embedded?: boolean; onClose?: () => void } = {}) {
  const quality = useSyncExternalStore(subscribeUserPreferences, getClassroomQualityPreference, () => 'auto' as const);
  const room = useSyncExternalStore(subscribeUserPreferences, getClassroomRoomPreference, () => 'classic' as const);
  const activeSessionQuality = useSyncExternalStore(subscribeUserPreferences, getClassroomActiveQualityTier, () => null);
  const reducedMotion = useSyncExternalStore(subscribeUserPreferences, getClassroomReducedMotionPreference, () => false);
  const boardReveal = useSyncExternalStore(subscribeUserPreferences, getClassroomBoardRevealPreference, () => true);
  const camera = useSyncExternalStore(subscribeUserPreferences, getRoomDefaultPovPreference, () => 'front' as const);
  const boardTheme = useSyncExternalStore(subscribeUserPreferences, getClassroomBoardThemePreference, () => 'midnight' as ClassroomBoardTheme);
  const sharpCamera = useSyncExternalStore(subscribeUserPreferences, getClassroomSharpCameraPreference, () => false);
  const cameraSmoothness = useSyncExternalStore(subscribeUserPreferences, getClassroomCameraSmoothnessPreference, () => 150);
  const cameraSensitivity = useSyncExternalStore(subscribeUserPreferences, getClassroomCameraSensitivityPreference, () => 0.82);
  const [saved, setSaved] = useState('');
  const selectedManualQuality: ClassroomQualityTier | null = quality === 'auto' ? null : quality;
  const activeQuality: ClassroomQualityTier | null = activeSessionQuality ?? selectedManualQuality;

  const chooseQuality = (value: ClassroomQualityPreference) => {
    const activeName = value === 'auto' ? 'Automatic' : CLASSROOM_GRAPHICS_PRESETS[value].name;
    setSaved(setClassroomQualityPreference(value) ? 'Applied ' + activeName + ' and saved it on this device.' : 'Browser storage is unavailable; this choice may not persist.');
  };

  const toggleReducedMotion = () => {
    const next = !reducedMotion;
    setSaved(setClassroomReducedMotionPreference(next) ? 'Motion preference saved on this device.' : 'Browser storage is unavailable; this choice may not persist.');
  };

  const toggleBoardReveal = () => {
    const next = !boardReveal;
    setSaved(setClassroomBoardRevealPreference(next) ? 'Board writing preference saved.' : 'Browser storage is unavailable; this choice may not persist.');
  };

  const reset = () => {
    clearClassroomActiveQualityTier();
    setClassroomRoomPreference('classic');
    setClassroomQualityPreference('auto');
    setClassroomReducedMotionPreference(false);
    setClassroomBoardRevealPreference(true);
    setClassroomBoardThemePreference('midnight');
    setClassroomSharpCameraPreference(false);
    setClassroomCameraSmoothnessPreference(150);
    setClassroomCameraSensitivityPreference(0.82);
    saveUserPreference('nerdlyy-room-default-pov', 'front');
    setSaved('Classroom preferences restored to defaults.');
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        {embedded ? (
          <button type="button" className={`${styles.back} ${styles.backAction}`} onClick={onClose}>
            <ArrowLeft size={16} /> Back to classroom
          </button>
        ) : (
          <Link href="/classroom" className={styles.back}><ArrowLeft size={16} /> Back to classroom</Link>
        )}
        <header className={styles.header}>
          <span className={styles.kicker}><MonitorCog size={15} /> CLASSROOM CONFIGURATION</span>
          <h1>Make the room yours.</h1>
          <p>Choose either Nerdlyy classroom environment and tune its rendering, camera and board. Changes save to this device and apply live to the classroom without restarting your lesson.</p>
        </header>

        <section className={styles.section} aria-labelledby="room-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><MonitorCog size={18} /></span>
            <div><h2 id="room-title">Classroom environment</h2><p>Switch the 3D room without changing Teacher, your lesson, chat modes or classroom controls.</p></div>
          </div>
          <label className={styles.selectRow}>
            <span><strong>Active room</strong><small>Both environments share the same Teacher model, chat panel, voice modes, camera presets and zoom control.</small></span>
            <select value={room} onChange={(event) => {
              const value = event.target.value as 'classic' | 'future-learning-studio';
              setSaved(setClassroomRoomPreference(value)
                ? (value === 'classic' ? 'Original Nerdlyy classroom selected.' : 'Future Learning Studio selected.')
                : 'Browser storage is unavailable; this choice may not persist.');
            }}>
              <option value="classic">Original Nerdlyy classroom</option>
              <option value="future-learning-studio">Future Learning Studio</option>
            </select>
          </label>
        </section>

        <section className={styles.section} aria-labelledby="graphics-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><Gauge size={18} /></span>
            <div><h2 id="graphics-title">Graphics quality</h2><p>Choose a rendering budget for the one shared room. Automatic selects a safe starting profile and can step down only after sustained GPU pressure.</p></div>
          </div>
          <button type="button" className={`${styles.autoCard} ${quality === 'auto' ? styles.selected : ''}`} onClick={() => chooseQuality('auto')} aria-pressed={quality === 'auto'}>
            <span className={styles.autoIcon}><Gauge size={19} /></span>
            <span className={styles.optionCopy}><strong>Automatic</strong><small>Detects GPU, memory, WebGL capabilities and viewport workload, then steps down only after sustained frame pressure.</small></span>
            {quality === 'auto' && <Check className={styles.check} size={18} />}
          </button>
          <div className={styles.qualityGrid}>
            {QUALITY.map((item, index) => (
              <button key={item.id} type="button" className={`${styles.qualityCard} ${quality === item.id ? styles.selected : ''}`} onClick={() => chooseQuality(item.id)} aria-pressed={quality === item.id}>
                <span className={styles.qualityTop}><span className={styles.qualityNumber}>0{index + 1}</span>{quality === item.id && <Check className={styles.check} size={17} />}</span>
                <strong>{item.name}</strong>
                <small>{item.summary}</small>
                <span className={styles.meter} role="img" aria-label={`${5 - index} of 5 graphics level`}>
                  {TIER_ORDER.map((tier) => <i key={tier} className={TIER_ORDER.indexOf(tier) >= index ? styles.meterOn : ''} />)}
                </span>
                <span className={styles.detail}>{quality === item.id ? 'Selected manually · ' : quality === 'auto' && activeSessionQuality === item.id ? 'Running automatically · ' : ''}{item.detail}</span>
              </button>
            ))}
          </div>
          <p className={styles.note}>{activeQuality
            ? <>Currently running: <strong>{CLASSROOM_GRAPHICS_PRESETS[activeQuality].name}</strong> · {quality === 'auto' ? 'Automatic' : 'Manual'}.</>
            : selectedManualQuality
              ? <>Selected profile: <strong>{CLASSROOM_GRAPHICS_PRESETS[selectedManualQuality].name}</strong> · Applies when Classroom opens.</>
              : 'Automatic will choose a starting profile when Classroom opens.'} Automatic uses sustained frame-pressure checks with hysteresis. The room tab receives preference changes without reloading either GLB.</p>
        </section>

        <section className={styles.section} aria-labelledby="camera-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><MonitorCog size={18} /></span>
            <div><h2 id="camera-title">Camera & POV</h2><p>Set your starting view and tune how the room responds to mouse, touch and trackpad movement.</p></div>
          </div>
          <label className={styles.selectRow}>
            <span><strong>Default camera angle</strong><small>Five quick views are available in the live classroom. Manual rotation stays within safe classroom limits.</small></span>
            <select value={camera} onChange={(event) => { const value = event.target.value as typeof camera; setSaved(saveUserPreference('nerdlyy-room-default-pov', value) ? 'Default camera angle saved.' : 'Browser storage is unavailable; this choice may not persist.'); }}>
              <option value="front">Front — Teacher and board</option>
              <option value="wide">Wide — Full studio</option>
              <option value="close">Close — Teacher focus</option>
              <option value="left">Left — Left-side view</option>
              <option value="right">Right — Right-side view</option>
            </select>
          </label>
          <label className={styles.rangeRow}>
            <span><strong>Camera smoothness</strong><small>Lower is snappier; higher gives a softer, more cinematic settle.</small></span>
            <span className={styles.rangeControl}>
              <input type="range" min={80} max={230} step={10} value={cameraSmoothness} aria-label="Camera smoothness" onChange={(event) => { const value = Number(event.target.value) as ClassroomCameraSmoothness; setSaved(setClassroomCameraSmoothnessPreference(value) ? `Camera smoothness set to ${value} ms.` : 'Browser storage is unavailable; this choice may not persist.'); }} />
              <output>{cameraSmoothness} ms</output>
            </span>
          </label>
          <label className={styles.rangeRow}>
            <span><strong>Camera sensitivity</strong><small>Adjust how quickly room rotation and zoom respond to your input. The viewing target stays fixed to keep the room framed.</small></span>
            <span className={styles.rangeControl}>
              <input type="range" min={0.5} max={1.25} step={0.05} value={cameraSensitivity} aria-label="Camera sensitivity" onChange={(event) => { const value = Number(event.target.value); setSaved(setClassroomCameraSensitivityPreference(value) ? `Camera sensitivity set to ${value.toFixed(2)}.` : 'Browser storage is unavailable; this choice may not persist.'); }} />
              <output>{Math.round(cameraSensitivity * 100)}%</output>
            </span>
          </label>
          <button type="button" role="switch" aria-checked={sharpCamera} className={styles.switchRow} onClick={() => { const next = !sharpCamera; setSaved(setClassroomSharpCameraPreference(next) ? (next ? 'Full-resolution classroom enabled.' : 'Adaptive classroom resolution enabled.') : 'Browser storage is unavailable; this choice may not persist.'); }}>
            <span><strong>Pin full-resolution rendering</strong><small>Force the 3D room to stay at full pixel resolution. This can look sharper, but increases GPU load and may cause lag on integrated graphics. Adaptive resolution is recommended for most devices.</small></span>
            <span className={`${styles.switch} ${sharpCamera ? styles.switchOn : ''}`}><i /></span>
          </button>
        </section>

        <section className={styles.section} aria-labelledby="board-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><MonitorCog size={18} /></span>
            <div><h2 id="board-title">Digital board</h2><p>Choose a darker board surface for lessons, diagrams and written explanations.</p></div>
          </div>
          <label className={styles.selectRow}>
            <span><strong>Board surface</strong><small>Changes the live board background without changing the 3D room.</small></span>
            <select value={boardTheme} onChange={(event) => { const value = event.target.value as ClassroomBoardTheme; setSaved(setClassroomBoardThemePreference(value) ? 'Board appearance saved and applied live.' : 'Browser storage is unavailable; this choice may not persist.'); }}>
              <option value="midnight">Midnight navy</option>
              <option value="black">Pure black</option>
              <option value="slate">Deep slate</option>
            </select>
          </label>
          <button type="button" role="switch" aria-checked={boardReveal} className={styles.switchRow} onClick={toggleBoardReveal}>
            <span><strong>Animated board writing</strong><small>Reveal lesson text progressively on the digital board.</small></span>
            <span className={`${styles.switch} ${boardReveal ? styles.switchOn : ''}`}><i /></span>
          </button>
        </section>

        <section className={styles.section} aria-labelledby="motion-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><Accessibility size={18} /></span>
            <div><h2 id="motion-title">Motion & comfort</h2><p>Reduce decorative movement while keeping essential teaching feedback.</p></div>
          </div>
          <button type="button" role="switch" aria-checked={reducedMotion} className={styles.switchRow} onClick={toggleReducedMotion}>
            <span><strong>Reduce classroom motion</strong><small>Use instant board reveals and reduce ambient idle movement where supported.</small></span>
            <span className={`${styles.switch} ${reducedMotion ? styles.switchOn : ''}`}><i /></span>
          </button>
        </section>

        <footer className={styles.footer}>
          <span role="status" aria-live="polite">{saved || 'Your preferences stay on this device.'}</span>
          <button type="button" className={styles.reset} onClick={reset}><RotateCcw size={14} /> Reset defaults</button>
        </footer>
      </div>
    </main>
  );
}
