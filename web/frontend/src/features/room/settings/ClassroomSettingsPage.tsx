'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Gauge, MonitorCog, RotateCcw, Sparkles } from 'lucide-react';
import { CLASSROOM_GRAPHICS_PRESETS, type ClassroomQualityTier } from '../classroomPerformance';
import { getRoomDefaultPovPreference, saveUserPreference, subscribeUserPreferences } from '../../../lib/userPreferences';
import {
  getClassroomActiveQualityTier,
  getClassroomQualityPreference,
  getClassroomReducedMotionPreference,
  getClassroomBoardRevealPreference,
  setClassroomBoardRevealPreference,
  setClassroomQualityPreference,
  setClassroomReducedMotionPreference,
  type ClassroomQualityPreference,
} from '../classroomPreferences';
import styles from './ClassroomSettingsPage.module.css';

const TIER_ORDER: ClassroomQualityTier[] = ['cinematic', 'high', 'balanced', 'efficient', 'minimal'];
const QUALITY = TIER_ORDER.map((id) => ({ id, ...CLASSROOM_GRAPHICS_PRESETS[id] }));

export function ClassroomSettingsPage() {
  const quality = useSyncExternalStore(subscribeUserPreferences, getClassroomQualityPreference, () => 'auto' as const);
  const activeSessionQuality = useSyncExternalStore(subscribeUserPreferences, getClassroomActiveQualityTier, () => null);
  const reducedMotion = useSyncExternalStore(subscribeUserPreferences, getClassroomReducedMotionPreference, () => false);
  const boardReveal = useSyncExternalStore(subscribeUserPreferences, getClassroomBoardRevealPreference, () => true);
  const camera = useSyncExternalStore(subscribeUserPreferences, getRoomDefaultPovPreference, () => 'front' as const);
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
    setClassroomQualityPreference('auto');
    setClassroomReducedMotionPreference(false);
    setClassroomBoardRevealPreference(true);
    saveUserPreference('nerdlyy-room-default-pov', 'front');
    setSaved('Classroom preferences restored to defaults.');
  };

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <Link href="/classroom" className={styles.back}><ArrowLeft size={16} /> Back to classroom</Link>
        <header className={styles.header}>
          <span className={styles.kicker}><MonitorCog size={15} /> CLASSROOM CONFIGURATION</span>
          <h1>Make the room yours.</h1>
          <p>Configure the rendering of your existing nerdlyy.tech teaching studio. Changes save to this device and apply live to any open classroom tab. Open this page beside your lesson to keep the current room running while you change profiles.</p>
        </header>

        <section className={styles.section} aria-labelledby="graphics-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><Gauge size={18} /></span>
            <div><h2 id="graphics-title">Graphics quality</h2><p>Choose a rendering budget for the one shared room. Automatic selects a safe starting profile and can step down only after sustained GPU pressure.</p></div>
          </div>
          <button type="button" className={`${styles.autoCard} ${quality === 'auto' ? styles.selected : ''}`} onClick={() => chooseQuality('auto')} aria-pressed={quality === 'auto'}>
            <span className={styles.autoIcon}><Sparkles size={19} /></span>
            <span className={styles.optionCopy}><strong>Automatic</strong><small>Detects GPU, memory, WebGL capabilities and viewport workload, then steps down only after sustained frame pressure.</small></span>
            {quality === 'auto' && <Check className={styles.check} size={18} />}
          </button>
          <div className={styles.qualityGrid}>
            {QUALITY.map((item, index) => (
              <button key={item.id} type="button" className={`${styles.qualityCard} ${quality === item.id ? styles.selected : ''}`} onClick={() => chooseQuality(item.id)} aria-pressed={quality === item.id}>
                <span className={styles.qualityTop}><span className={styles.qualityNumber}>0{index + 1}</span>{quality === item.id && <Check className={styles.check} size={17} />}</span>
                <strong>{item.name}</strong>
                <small>{item.summary}</small>
                <span className={styles.meter} aria-label={`${5 - index} of 5 graphics level`}>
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
            <div><h2 id="camera-title">Classroom view</h2><p>Choose the camera framing used when the teaching studio opens.</p></div>
          </div>
          <label className={styles.selectRow}>
            <span><strong>Default camera angle</strong><small>You can still change the view at any time inside the classroom.</small></span>
            <select value={camera} onChange={(event) => { const value = event.target.value as typeof camera; setSaved(saveUserPreference('nerdlyy-room-default-pov', value) ? 'Default camera angle saved.' : 'Browser storage is unavailable; this choice may not persist.'); }}>
              <option value="front">Front — Teacher and board</option>
              <option value="wide">Wide — Full studio</option>
              <option value="close">Close — Teacher focus</option>
              <option value="cinematic">Cinema — Cinematic framing</option>
              <option value="teacher">Teacher — Portrait framing</option>
              <option value="left">Left angle</option>
              <option value="right">Right angle</option>
            </select>
          </label>
        </section>

        <section className={styles.section} aria-labelledby="motion-title">
          <div className={styles.sectionHeading}>
            <span className={styles.sectionIcon}><Sparkles size={18} /></span>
            <div><h2 id="motion-title">Motion & comfort</h2><p>Reduce decorative movement while keeping essential teaching feedback.</p></div>
          </div>
          <button type="button" role="switch" aria-checked={boardReveal} className={styles.switchRow} onClick={toggleBoardReveal}>
            <span><strong>Animated board writing</strong><small>Reveal lesson text progressively on the digital board.</small></span>
            <span className={`${styles.switch} ${boardReveal ? styles.switchOn : ''}`}><i /></span>
          </button>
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
