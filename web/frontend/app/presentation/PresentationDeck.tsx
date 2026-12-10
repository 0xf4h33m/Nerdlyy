'use client';

import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Atom,
  BadgeCheck,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  ChevronLeft,
  CircleDot,
  ChevronRight,
  Clock3,
  Code2,
  Database,
  FlaskConical,
  Gauge,
  Globe2,
  GraduationCap,
  Grid2X2,
  Layers3,
  LayoutDashboard,
  LineChart,
  LockKeyhole,
  Maximize2,
  Medal,
  MessageCircle,
  Mic,
  Minimize2,
  MonitorPlay,
  MousePointer,
  Orbit,
  Play,
  RefreshCw,
  Route,
  ScanEye,
  ShieldCheck,
  Sigma,
  Sparkles,
  Star,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
  WandSparkles,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { brandAssets, studioAssets } from '../../src/assets/assetRegistry';
import { useFocusTrap } from '../../src/hooks/useFocusTrap';
import { cx } from '../../src/lib/cx';
import styles from './presentation.module.css';

type SlideDefinition = {
  id: string;
  label: string;
  kicker: string;
  tone: 'orange' | 'blue' | 'warm' | 'navy';
  element: ReactNode;
};

type IconRow = { icon: LucideIcon; title: string; text: string };

/* -------------------------------------------------------------------------- */
/* Small utilities                                                            */
/* -------------------------------------------------------------------------- */

function reveal(delay = 0): CSSProperties {
  // Keep stagger short enough that a presenter never waits on the deck.
  return { '--reveal-delay': `${Math.min(delay, 420)}ms` } as CSSProperties;
}

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    media.removeEventListener('change', onChange);
    observer.disconnect();
  };
}

function reducedMotionSnapshot() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.dataset.motion === 'reduced';
}

function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => false);
}

function CountUp({ value, duration = 1100 }: { value: number; duration?: number }) {
  const reduced = useReducedMotion();
  const [animated, setAnimated] = useState(0);

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimated(Math.round(value * eased));
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value, duration, reduced]);

  return <>{(reduced ? value : animated).toLocaleString('en-US')}</>;
}

function PresenterClock() {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className={styles.clock} title="Elapsed presentation time">
      <Clock3 size={13} aria-hidden="true" />
      {String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}
    </span>
  );
}

function Slide({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  return (
    <section className={cx(styles.slide, className)} aria-label={label}>
      <div className={styles.slideInner}>{children}</div>
    </section>
  );
}

function SlideHeading({
  eyebrow,
  title,
  lede,
  tone = 'orange',
}: {
  eyebrow: string;
  title: ReactNode;
  lede?: ReactNode;
  tone?: 'orange' | 'blue';
}) {
  return (
    <header className={styles.slideHeading}>
      <div className={styles.reveal} style={reveal(40)}>
        <span className={cx(styles.eyebrow, tone === 'blue' && styles.eyebrowBlue)}>
          <span className={styles.eyebrowDot} aria-hidden="true" />
          {eyebrow}
        </span>
      </div>
      <h2 className={cx(styles.slideTitle, styles.reveal)} style={reveal(110)}>{title}</h2>
      {lede ? <p className={cx(styles.lede, styles.reveal)} style={reveal(190)}>{lede}</p> : null}
    </header>
  );
}

function FeatureList({ rows }: { rows: IconRow[] }) {
  return (
    <div className={styles.featureList}>
      {rows.map(({ icon: Icon, title, text }, index) => (
        <div className={cx(styles.featureRow, styles.reveal)} style={reveal(280 + index * 70)} key={title}>
          <span className={styles.featureIcon}><Icon size={18} aria-hidden="true" /></span>
          <div className={styles.featureRowCopy}>
            <strong>{title}</strong>
            <span>{text}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function InlineStat({ value, label }: { value: number; label: string }) {
  return (
    <div className={styles.inlineStat}>
      <strong><CountUp value={value} /></strong>
      <span>{label}</span>
    </div>
  );
}

function LabRow({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className={styles.labRow}>
      <span className={styles.labRowIcon}><Icon size={16} aria-hidden="true" /></span>
      <div className={styles.labRowCopy}>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slide visuals                                                              */
/* -------------------------------------------------------------------------- */

function PhysicsVisual() {
  return (
    <div className={styles.physicsVisual} aria-hidden="true">
      <div className={styles.visualHalo} />
      <div className={styles.atom}>
        <span className={styles.atomNucleus} />
        <span className={styles.atomRing}><i className={styles.atomElectron} /></span>
        <span className={cx(styles.atomRing, styles.atomRingTwo)}><i className={styles.atomElectron} /></span>
        <span className={cx(styles.atomRing, styles.atomRingThree)}><i className={styles.atomElectron} /></span>
      </div>
      <div className={styles.waveCard}>
        <span className={styles.waveCardTitle}>Waves &amp; vibrations</span>
        <svg className={styles.waveSvg} viewBox="0 0 260 76" role="presentation">
          <path
            className={styles.wavePath}
            d="M2 38 C 20 6, 38 6, 56 38 S 94 70, 112 38 S 150 6, 168 38 S 206 70, 224 38 S 246 20, 258 30"
          />
        </svg>
      </div>
      <div className={styles.visualBadge}>
        <FlaskConical size={16} />
        <span><strong>139</strong> physics labs</span>
      </div>
      <span className={styles.formulaDust}>E = mc²</span>
      <span className={styles.formulaDustTwo}>λ = v / f</span>
    </div>
  );
}

function MathsVisual() {
  return (
    <div className={styles.mathsVisual} aria-hidden="true">
      <div className={styles.visualHalo} />
      <div className={styles.graphCard}>
        <div className={styles.graphCardHead}>
          <span>Quadratic explorer</span>
          <span className={styles.graphLive}><i /> live</span>
        </div>
        <svg viewBox="0 0 340 220" role="presentation" className={styles.graphSvg}>
          <defs>
            <pattern id="deckMathsGrid" width="34" height="34" patternUnits="userSpaceOnUse">
              <path d="M 34 0 L 0 0 0 34" fill="none" stroke="rgba(159,194,255,0.14)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="340" height="220" fill="url(#deckMathsGrid)" />
          <path className={styles.graphAxis} d="M24 190 H320 M170 22 V204" />
          <path className={styles.graphCurve} d="M42 30 Q 170 300 298 30" />
          <circle className={styles.graphDot} cx="170" cy="158" r="5" />
        </svg>
        <div className={styles.graphCardFoot}>
          <span>y = ax² + bx + c</span>
          <span>roots · vertex · axis</span>
        </div>
      </div>
      <div className={styles.matrixCard}>
        <span className={styles.matrixLabel}>A</span>
        <div className={styles.matrixGrid}>
          <span>2</span><span>1</span><span>4</span><span>3</span>
        </div>
        <span className={styles.matrixCaption}>det A = 2</span>
      </div>
      <div className={styles.visualBadge}>
        <Sigma size={16} />
        <span><strong>30</strong> maths labs</span>
      </div>
      <span className={styles.formulaDust}>∫ f(x) dx</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Slides                                                                     */
/* -------------------------------------------------------------------------- */

function CoverSlide() {
  return (
    <Slide label="Nerdlyy presentation cover" className={styles.cover}>
      <div className={styles.coverCopy}>
        <div className={styles.reveal} style={reveal(0)}>
          <span className={styles.eyebrow}>
            <span className={styles.eyebrowDot} aria-hidden="true" />
            Nerdlyy · product presentation
          </span>
        </div>
        <h1 className={cx(styles.coverTitle, styles.reveal)} style={reveal(90)}>
          Every question<br />
          becomes a <span className={styles.highlight}>lesson.</span>
        </h1>
        <p className={cx(styles.coverLede, styles.reveal)} style={reveal(190)}>
          An AI-powered learning platform built around <strong>Teacher</strong> — a 3D tutor who explains
          on the board, then hands you the exact lesson, lab or challenge that makes it stick.
        </p>
        <div className={cx(styles.coverChips, styles.reveal)} style={reveal(280)}>
          {['Physics', 'Mathematics', 'Computer Science'].map((subject) => (
            <span className={styles.subjectChip} key={subject}>
              <span className={styles.chipDot} aria-hidden="true" />
              {subject}
            </span>
          ))}
        </div>
        <div className={cx(styles.coverFoot, styles.reveal)} style={reveal(360)}>
          <span className={styles.coverFootButton}>
            <Play size={13} fill="currentColor" aria-hidden="true" />
            <span className={styles.coverHintDesktop}>Press <kbd>→</kbd> to start the tour</span>
            <span className={styles.coverHintMobile}>Swipe to start the tour</span>
          </span>
          <span className={styles.coverFootDim}>17 slides · around 8 minutes</span>
        </div>
      </div>

      <div className={styles.coverStage} aria-hidden="true">
        <div className={cx(styles.coverStageReveal, styles.reveal)} style={reveal(160)}>
          <figure className={styles.teacherPanel}>
            <div className={styles.teacherPanelGrid} />
            <span className={styles.teacherPanelGlow} />
            <img className={styles.teacherPortrait} src={brandAssets.teacher.src} alt="" />
            <figcaption className={styles.teacherCaption}>
              <strong>Teacher</strong>
              <span>3D classroom tutor</span>
            </figcaption>
            <span className={styles.teacherOrbit} />
          </figure>

          <figure className={styles.roomMini}>
            <img src={studioAssets.roomPoster} alt="" />
            <figcaption><MonitorPlay size={13} /> Live 3D classroom</figcaption>
          </figure>

          <div className={cx(styles.floatCard, styles.floatFormula)}>
            <span>Newton’s second law</span>
            <strong>F = m · a</strong>
          </div>
          <div className={cx(styles.floatCard, styles.floatVoice)}>
            <Mic size={14} />
            <span>Live voice</span>
            <span className={styles.voiceWave}><i /><i /><i /><i /></span>
          </div>
          <div className={cx(styles.floatCard, styles.floatLabs)}>
            <FlaskConical size={14} />
            <strong>169</strong>
            <span>interactive labs</span>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function VisionSlide() {
  const loop = [
    { icon: MessageCircle, title: 'Ask', text: 'Type or speak a question in the classroom. Teacher keeps the context of the lesson.' },
    { icon: MonitorPlay, title: 'Draw', text: 'The answer unfolds step by step on the digital board — equations, diagrams, code and models.' },
    { icon: FlaskConical, title: 'Practise', text: 'Every explanation connects to a matching lesson, interactive lab or coding challenge.' },
    { icon: Trophy, title: 'Prove', text: 'Tests, mastery checks and Arena results feed one honest, durable progress graph.' },
  ];

  return (
    <Slide label="Why Nerdlyy">
      <SlideHeading
        eyebrow="Why Nerdlyy"
        title={<>Most tools answer.<br /><span className={styles.highlight}>Nerdlyy teaches.</span></>}
        lede="An answer is where learning starts — not where it ends. Nerdlyy closes the loop between asking, understanding, practising and proving what you know."
      />

      <div className={styles.visionLoop}>
        <span className={styles.loopLine} aria-hidden="true" />
        {loop.map(({ icon: Icon, title, text }, index) => (
          <div className={cx(styles.loopStep, styles.reveal)} style={reveal(260 + index * 90)} key={title}>
            <span className={styles.loopNumber}>0{index + 1}</span>
            <span className={styles.loopIcon}><Icon size={20} aria-hidden="true" /></span>
            <strong className={styles.loopTitle}>{title}</strong>
            <p className={styles.loopCopy}>{text}</p>
          </div>
        ))}
      </div>

      <div className={cx(styles.visionQuote, styles.reveal)} style={reveal(680)}>
        <Sparkles size={18} aria-hidden="true" />
        <p>
          One tutor. Three sciences. One continuous learning loop — from the first question to the
          final verified result.
        </p>
      </div>
    </Slide>
  );
}

function StatCard({
  icon: Icon,
  value,
  suffix,
  label,
  detail,
  delay,
}: {
  icon: LucideIcon;
  value: number;
  suffix?: string;
  label: string;
  detail: string;
  delay: number;
}) {
  return (
    <div className={cx(styles.statCard, styles.reveal)} style={reveal(delay)}>
      <div className={styles.statTop}>
        <span className={styles.statIcon}><Icon size={18} aria-hidden="true" /></span>
        <span className={styles.statDetail}>{detail}</span>
      </div>
      <strong className={styles.statValue}>
        <CountUp value={value} />
        {suffix ? <span className={styles.statSuffix}>{suffix}</span> : null}
      </strong>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statSheen} aria-hidden="true" />
    </div>
  );
}

function PlatformSlide() {
  const subjects = [
    { name: 'Physics', topics: 130, width: '100%', tone: 'orange' },
    { name: 'Mathematics', topics: 87, width: '67%', tone: 'blue' },
    { name: 'Computer Science', topics: 72, width: '55%', tone: 'sky' },
  ];

  return (
    <Slide label="Platform at a glance">
      <SlideHeading
        eyebrow="The platform at a glance"
        title={<>A full learning stack,<br />not a chatbot.</>}
        lede="Curriculum, practice, community and administration designed as one product — connected by a single account and one progress graph."
      />

      <div className={styles.statGrid}>
        <StatCard icon={BookOpen} value={289} label="curriculum topics" detail="Physics · Maths · CS" delay={230} />
        <StatCard icon={FlaskConical} value={169} label="interactive labs" detail="139 physics · 30 maths" delay={300} />
        <StatCard icon={Swords} value={165} label="arena challenges" detail="10 chapters · 6 tiers" delay={370} />
        <StatCard icon={Trophy} value={22} label="achievements" detail="8 levels · XP · streaks" delay={440} />
        <StatCard icon={Zap} value={4} label="arena modes" detail="Race · Golf · HP · Royale" delay={510} />
        <StatCard icon={GraduationCap} value={3} label="core sciences" detail="One account, one graph" delay={580} />
      </div>

      <div className={cx(styles.breakdownCard, styles.reveal)} style={reveal(660)}>
        <div className={styles.breakdownHeader}>
          <span>Curriculum depth</span>
          <small>289 topics linked to lessons, labs and practice</small>
        </div>
        <div className={styles.breakdownBars}>
          {subjects.map((subject) => (
            <div className={styles.breakdownRow} key={subject.name}>
              <span className={styles.breakdownName}>{subject.name}</span>
              <span className={styles.breakdownBarWrap}>
                <span
                  className={styles.breakdownBar}
                  data-tone={subject.tone}
                  style={{ '--bar-width': subject.width } as CSSProperties}
                />
              </span>
              <strong className={styles.breakdownCount}>{subject.topics}</strong>
            </div>
          ))}
        </div>
      </div>
    </Slide>
  );
}

function ClassroomSlide() {
  return (
    <Slide label="The 3D classroom">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="The 3D classroom"
            title={<>A classroom that<br /><span className={styles.highlight}>answers back.</span></>}
            lede="Ask Teacher a question and watch the explanation unfold on a physical board inside a fully rendered teaching studio."
          />

          <FeatureList
            rows={[
              { icon: Mic, title: 'Three ways to talk', text: 'Text, live voice with interruption, or type and listen.' },
              { icon: MonitorPlay, title: 'A board built for depth', text: 'Paged worked examples with equations, diagrams, code and visuals.' },
              { icon: ScanEye, title: 'Five camera angles', text: 'Front, wide, close, left and right — with zoom and graphics profiles.' },
              { icon: BookOpen, title: 'Lessons that remember', text: 'Saved sessions, AI memory and related practice after every answer.' },
            ]}
          />

          <div className={cx(styles.modePills, styles.reveal)} style={reveal(600)}>
            <span className={styles.modePill}><MessageCircle size={13} /> Text</span>
            <span className={styles.modePill}><Mic size={13} /> Live voice</span>
            <span className={styles.modePill}><Play size={13} /> Text to voice</span>
          </div>
        </div>

        <div className={styles.splitVisual}>
          <figure className={cx(styles.roomFrame, styles.reveal)} style={reveal(260)}>
            <img className={styles.roomImage} src={studioAssets.roomPoster} alt="Nerdlyy 3D teaching room with Teacher and a digital board" />
            <div className={styles.roomTop}>
              <span className={styles.liveTag}><i className={styles.liveTagDot} /> Teaching live</span>
              <span className={styles.boardTag}>Board · 2 / 3</span>
            </div>
            <div className={styles.boardSnippet}>
              <span className={styles.boardSnippetTag}>NEWTON’S SECOND LAW</span>
              <strong className={styles.boardSnippetEquation}>F<sub>net</sub> = m · a</strong>
              <p className={styles.boardSnippetText}>The trolley accelerates at 4 m/s² in the direction of the net force.</p>
              <span className={styles.boardCursor} aria-hidden="true" />
            </div>
            <figcaption className={styles.roomFrameFoot}>
              <span>5 camera angles</span>
              <span>Graphics profiles</span>
              <span>Reduced-motion mode</span>
            </figcaption>
          </figure>

          <div className={cx(styles.voiceBubble, styles.reveal)} style={reveal(420)}>
            <span className={styles.voiceBubbleIcon}><Mic size={15} /></span>
            <span className={styles.voiceBubbleText}>“Explain it with a free-body diagram.”</span>
            <span className={styles.voiceBubbleState}><Sparkles size={12} /> Teacher is drawing…</span>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function SubjectSlide({
  label,
  eyebrow,
  title,
  lede,
  stats,
  modules,
  labs,
  visual,
  tone,
}: {
  label: string;
  eyebrow: string;
  title: ReactNode;
  lede: string;
  stats: Array<{ value: number; label: string }>;
  modules: string[];
  labs: Array<{ icon: LucideIcon; title: string; text: string }>;
  visual: ReactNode;
  tone: 'orange' | 'blue';
}) {
  return (
    <Slide label={label}>
      <SlideHeading eyebrow={eyebrow} title={title} lede={lede} tone={tone} />
      <div className={styles.subjectGrid}>
        <div className={styles.subjectCopy}>
          <div className={cx(styles.inlineStats, styles.reveal)} style={reveal(260)}>
            {stats.map((stat) => <InlineStat key={stat.label} value={stat.value} label={stat.label} />)}
          </div>

          <div className={cx(styles.moduleCloud, styles.reveal)} style={reveal(340)}>
            {modules.map((module) => (
              <span className={styles.moduleChip} key={module}>{module}</span>
            ))}
          </div>

          <div className={cx(styles.labSpotlight, styles.reveal)} style={reveal(420)}>
            <span className={styles.labSpotlightTitle}>Flagship labs</span>
            {labs.map((lab) => <LabRow key={lab.title} {...lab} />)}
          </div>
        </div>

        <div className={cx(styles.subjectVisual, styles.reveal)} style={reveal(320)}>
          {visual}
        </div>
      </div>
    </Slide>
  );
}

function ComputerSlide() {
  return (
    <Slide label="Computer science and Python">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Computer science · Python"
            title={<>Write it.<br /><span className={styles.highlight}>Run it. Rank it.</span></>}
            lede="A full CS curriculum and a browser-native Python IDE — no installs, no setup, no waiting to see code run."
            tone="blue"
          />

          <div className={cx(styles.inlineStats, styles.reveal)} style={reveal(280)}>
            <InlineStat value={9} label="CS modules" />
            <InlineStat value={72} label="CS topics" />
            <InlineStat value={165} label="arena challenges" />
          </div>

          <FeatureList
            rows={[
              { icon: Code2, title: 'Python in the browser', text: 'Pyodide runs real Python with stdin, output and test cases.' },
              { icon: BrainCircuit, title: 'IDE built for learning', text: 'Explorer, terminal, themes, font sizing and execution limits.' },
              { icon: Swords, title: 'Compete on correctness', text: 'Server-judged Arena challenges across six difficulty tiers.' },
            ]}
          />
        </div>

        <div className={styles.splitVisual}>
          <figure className={cx(styles.codeCard, styles.reveal)} style={reveal(300)}>
            <header className={styles.codeHeader}>
              <span className={styles.windowDots}><i /><i /><i /></span>
              <span className={styles.codeLang}>python · in-browser</span>
              <span className={styles.runBadge}><Play size={10} fill="currentColor" /> Run</span>
            </header>
            <pre className={styles.codeBody}><code>
              <span className={styles.tokenComment}># Nerdlyy · Python, zero setup</span>{'\n'}
              <span className={styles.tokenKeyword}>def</span> <span className={styles.tokenFunction}>greet</span>(name):{'\n'}
              {'    '}<span className={styles.tokenKeyword}>return</span> <span className={styles.tokenString}>{'f"Hello, {name}!"'}</span>{'\n\n'}
              <span className={styles.tokenFunction}>print</span>(<span className={styles.tokenFunction}>greet</span>(<span className={styles.tokenString}>"Nerdlyy"</span>)){'\n'}
              <span className={styles.tokenComment}># → Hello, Nerdlyy!</span>
            </code></pre>
            <footer className={styles.codeFooter}>
              <span className={styles.codeFooterState}><Check size={13} /> All tests passed</span>
              <span className={styles.codeFooterMeta}>18 ms · Python 3</span>
            </footer>
          </figure>

          <div className={cx(styles.tierBars, styles.reveal)} style={reveal(430)}>
            {[
              { name: 'Starter', count: 14, width: '22%', tone: 'sky' },
              { name: 'Easy', count: 52, width: '58%', tone: 'blue' },
              { name: 'Medium', count: 38, width: '47%', tone: 'orange' },
              { name: 'Hard', count: 26, width: '38%', tone: 'orange' },
              { name: 'Extreme', count: 18, width: '30%', tone: 'coral' },
              { name: 'Brutal', count: 17, width: '29%', tone: 'coral' },
            ].map((tier) => (
              <div className={styles.tierRow} key={tier.name}>
                <span className={styles.tierName}>{tier.name}</span>
                <span className={styles.tierTrack}>
                  <span className={styles.tierFill} data-tone={tier.tone} style={{ '--tier-width': tier.width } as CSSProperties} />
                </span>
                <span className={styles.tierCount}>{tier.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}

function LabsSlide() {
  const labs = [
    { icon: Atom, title: 'Electric Field Lines Lab', text: '3D field visualisation', badge: '3D' },
    { icon: ScanEye, title: 'Lens Ray Tracing Lab', text: 'Optics bench in 3D', badge: '3D' },
    { icon: Gauge, title: 'Gas Piston PV Lab', text: 'Thermodynamics, live', badge: '3D' },
    { icon: Sigma, title: 'Complex Number Workbench', text: 'Argand diagrams and polar form', badge: 'MATH' },
    { icon: Orbit, title: 'Orbit Lab', text: 'Gravity you can feel', badge: '3D' },
    { icon: LineChart, title: 'Sine & Cosine Graph Lab', text: 'Drag the coefficients', badge: 'GRAPH' },
  ];

  return (
    <Slide label="Interactive labs">
      <SlideHeading
        eyebrow="Interactive labs"
        title={<>Learn by <span className={styles.highlight}>changing the variables.</span></>}
        lede="169 purpose-built labs turn abstract ideas into something you can touch — 3D field visualisations, live graphs, workbenches and simulations."
      />

      <div className={styles.labsLayout}>
        <div className={styles.labMosaic}>
          {labs.map(({ icon: Icon, title, text, badge }, index) => (
            <div className={cx(styles.labTile, styles.reveal)} style={reveal(220 + index * 70)} key={title}>
              <span className={styles.labTileIcon}><Icon size={19} aria-hidden="true" /></span>
              <span className={styles.labTileBadge}>{badge}</span>
              <strong className={styles.labTileTitle}>{title}</strong>
              <span className={styles.labTileText}>{text}</span>
            </div>
          ))}
        </div>

        <div className={cx(styles.labRail, styles.reveal)} style={reveal(320)}>
          <div className={styles.labBig}>
            <strong><CountUp value={169} /></strong>
            <span>interactive labs</span>
            <small>139 physics · 30 maths</small>
          </div>
          <div className={styles.pipeline}>
            {[
              { icon: MousePointer, label: 'Change a variable' },
              { icon: LineChart, label: 'See the result live' },
              { icon: BadgeCheck, label: 'Complete the lab' },
              { icon: Trophy, label: 'Earn XP and badges' },
            ].map(({ icon: Icon, label }, index) => (
              <div className={styles.pipelineStep} key={label}>
                <span className={styles.pipelineNode}><Icon size={15} /></span>
                <span>{label}</span>
                {index < 3 ? <span className={styles.pipelineArrow} aria-hidden="true" /> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}

function ArenaSlide() {
  const players = [
    { name: 'Ayesha', rank: 1, progress: 100, status: 'Solved', initial: 'A', tone: 'orange' },
    { name: 'Hamza', rank: 2, progress: 74, status: '7 / 9 tests', initial: 'H', tone: 'blue' },
    { name: 'Zara', rank: 3, progress: 52, status: '5 / 9 tests', initial: 'Z', tone: 'sky' },
    { name: 'You', rank: 4, progress: 31, status: '3 / 9 tests', initial: 'Y', tone: 'warm' },
  ];

  const modes = [
    { icon: Zap, title: 'Speed Race', text: 'First solver to pass every test case takes the round.' },
    { icon: Trophy, title: 'Code Golf', text: 'Shortest passing solution wins on character count.' },
    { icon: Swords, title: 'HP Battle', text: 'Three hearts per player; failing a submission costs one.' },
    { icon: Users, title: 'Battle Royale', text: 'Each round eliminates the lowest-ranked active solver.' },
  ];

  return (
    <Slide label="Live Arena">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Live Arena"
            title={<>Compete on<br /><span className={styles.highlight}>correctness.</span></>}
            lede="Private rooms, six-character codes and server-authoritative judging. Practice against bots, then race friends on 165 challenges."
            tone="blue"
          />

          <div className={styles.modeGrid}>
            {modes.map(({ icon: Icon, title, text }, index) => (
              <div className={cx(styles.modeCard, styles.reveal)} style={reveal(260 + index * 70)} key={title}>
                <span className={styles.modeCardIcon}><Icon size={17} /></span>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>

          <div className={cx(styles.inlineStats, styles.reveal)} style={reveal(580)}>
            <InlineStat value={165} label="challenges" />
            <InlineStat value={6} label="difficulty tiers" />
            <InlineStat value={10} label="chapters" />
          </div>
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.arenaBoard, styles.reveal)} style={reveal(300)}>
            <header className={styles.arenaHead}>
              <span className={styles.roomCode}><span className={styles.roomCodeDot} /> ROOM · N3RD7Y</span>
              <span className={styles.arenaTimer}><Timer size={13} /> 00:42</span>
            </header>
            <div className={styles.arenaChallenge}>
              <span className={styles.arenaChallengeMeta}>Challenge 07 · medium</span>
              <strong className={styles.arenaChallengeTitle}>Count vowels in a string</strong>
              <span className={styles.arenaChallengeXp}>+40 XP</span>
            </div>
            <div className={styles.playerList}>
              {players.map((player) => (
                <div className={styles.playerRow} key={player.name}>
                  <span className={styles.playerRank}>{player.rank}</span>
                  <span className={styles.playerAvatar} data-tone={player.tone}>{player.initial}</span>
                  <div className={styles.playerInfo}>
                    <div>
                      <strong>{player.name}</strong>
                      <span>{player.status}</span>
                    </div>
                    <span className={styles.playerTrack}>
                      <span className={styles.playerFill} data-tone={player.tone} style={{ '--player-width': `${player.progress}%` } as CSSProperties} />
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <footer className={styles.arenaFoot}>
              <span><Users size={13} /> 4 players</span>
              <span><ShieldCheck size={13} /> Server-judged</span>
            </footer>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function PathsSlide() {
  return (
    <Slide label="Nerdlyy Paths">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Nerdlyy Paths"
            title={<>A roadmap built<br /><span className={styles.highlight}>around your goal.</span></>}
            lede="Tell Nerdlyy what you want to achieve. The AI assesses your starting point and builds a phased path with milestones that link straight to real lessons and labs."
          />

          <FeatureList
            rows={[
              { icon: Target, title: 'Goal-first planning', text: 'Weekly minutes, target date, pace and current level all shape the plan.' },
              { icon: Route, title: 'Phases and milestones', text: 'Prerequisites, objectives, deliverables and assessment criteria made explicit.' },
              { icon: Sparkles, title: 'Resources auto-linked', text: 'Every milestone points to the exact topic, lab or practice set.' },
              { icon: RefreshCw, title: 'Alive as you learn', text: 'Mastery checks, tutor chat and realtime updates keep the path honest.' },
            ]}
          />
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.pathBoard, styles.reveal)} style={reveal(280)}>
            <header className={styles.pathHead}>
              <span><Sparkles size={14} /> AI learning path</span>
              <span className={styles.pathTag}><span className={styles.roomCodeDot} /> 64% complete</span>
            </header>
            <div className={styles.pathGoal}>
              <span>Goal</span>
              <strong>“Get exam-ready in circular motion”</strong>
              <span className={styles.pathMeta}>5 weeks · 5 h / week · steady pace</span>
            </div>
            <ol className={styles.roadmap}>
              <li className={cx(styles.milestone, styles.milestoneDone)}>
                <span className={styles.milestoneNode}><Check size={12} /></span>
                <div className={styles.milestoneCopy}>
                  <strong>Foundations</strong>
                  <span>Vectors · angular kinematics · motion graphs</span>
                </div>
                <span className={styles.resourceChip}><BookOpen size={11} /> 3 lessons</span>
              </li>
              <li className={cx(styles.milestone, styles.milestoneActive)}>
                <span className={styles.milestoneNode}><Play size={11} fill="currentColor" /></span>
                <div className={styles.milestoneCopy}>
                  <strong>Circular motion core</strong>
                  <span>Centripetal force · orbits · artificial gravity</span>
                </div>
                <span className={styles.aiTag}><Sparkles size={10} /> AI</span>
              </li>
              <li className={styles.milestone}>
                <span className={styles.milestoneNode}><CircleDot size={10} /></span>
                <div className={styles.milestoneCopy}>
                  <strong>Mastery check</strong>
                  <span>Verified test · worked exam questions</span>
                </div>
                <span className={styles.resourceChip}><FlaskConical size={11} /> 2 labs</span>
              </li>
            </ol>
            <footer className={styles.pathFoot}>
              <span><CalendarDays size={13} /> Next milestone · this week</span>
              <span><RefreshCw size={13} /> Realtime sync</span>
            </footer>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function FocusSlide() {
  return (
    <Slide label="Nerdlyy Focus">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Nerdlyy Focus"
            title={<>Turn intention into<br /><span className={styles.highlight}>a finished session.</span></>}
            lede="Goals, tasks and deep-work timers in one place — with an AI planner that turns a vague ambition into a workload-balanced week."
            tone="blue"
          />

          <FeatureList
            rows={[
              { icon: Target, title: 'Goals with milestones', text: 'Priorities, target dates and completion evidence.' },
              { icon: Timer, title: 'Focus timer & breaks', text: 'Pomodoro, short and long breaks, stopwatch and session notes.' },
              { icon: Sparkles, title: 'AI weekly planner', text: 'Subject-aware tasks with realistic minute estimates.' },
              { icon: LineChart, title: 'Study insights', text: 'Hours by subject, completion rate and focus patterns.' },
            ]}
          />
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.focusBoard, styles.reveal)} style={reveal(280)}>
            <header className={styles.focusHead}>
              <span><Timer size={14} /> Focus session</span>
              <span className={styles.focusMode}>Deep work</span>
            </header>
            <div className={styles.timerWrap}>
              <svg className={styles.timerSvg} viewBox="0 0 140 140" aria-hidden="true">
                <circle className={styles.timerTrack} cx="70" cy="70" r="62" />
                <circle className={styles.timerProgress} cx="70" cy="70" r="62" />
              </svg>
              <div className={styles.timerCenter}>
                <strong className={styles.timerTime}>25:00</strong>
                <span className={styles.timerLabel}>Focus</span>
              </div>
            </div>
            <div className={styles.focusTaskList}>
              <div className={styles.focusTask}>
                <span className={cx(styles.focusTaskCheck, styles.focusTaskCheckDone)}><Check size={10} /></span>
                <span className={styles.focusTaskText}>Review circular motion lab</span>
              </div>
              <div className={styles.focusTask}>
                <span className={styles.focusTaskCheck} />
                <span className={styles.focusTaskText}>Practise 6 centripetal force questions</span>
              </div>
              <div className={styles.focusTask}>
                <span className={styles.focusTaskCheck} />
                <span className={styles.focusTaskText}>Write one-page summary</span>
              </div>
            </div>
            <footer className={styles.focusFoot}>
              <span><Sparkles size={13} /> AI plan · workload balanced</span>
              <span><Clock3 size={13} /> 2h 10m planned</span>
            </footer>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function TestSlide() {
  return (
    <Slide label="Test Yourself">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Test Yourself"
            title={<>Practice that<br /><span className={styles.highlight}>proves progress.</span></>}
            lede="Build a test around any subject, chapter or topic. Verified questions come only from the administrator-approved bank."
          />

          <div className={styles.moduleGrid}>
            {[
              { icon: WandSparkles, title: 'Practice Builder', text: 'Choose subject, difficulty, question types and duration.' },
              { icon: ShieldCheck, title: 'Verified Tests', text: 'Admin-reviewed questions only — no invented answer keys.' },
              { icon: Timer, title: 'Quick Quiz', text: 'A short objective set when you only have a few minutes.' },
              { icon: Activity, title: 'Results & Analytics', text: 'Explanations, topic accuracy and score progression.' },
            ].map(({ icon: Icon, title, text }, index) => (
              <div className={cx(styles.moduleCard, styles.reveal)} style={reveal(260 + index * 70)} key={title}>
                <span className={styles.moduleIcon}><Icon size={17} /></span>
                <strong>{title}</strong>
                <span>{text}</span>
              </div>
            ))}
          </div>

          <div className={cx(styles.testMetaPills, styles.reveal)} style={reveal(580)}>
            <span><Clock3 size={12} /> Timed sessions</span>
            <span><Check size={12} /> Autosave & resume</span>
            <span><LineChart size={12} /> Topic analytics</span>
          </div>
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.testBoard, styles.reveal)} style={reveal(300)}>
            <header className={styles.testHead}>
              <span className={styles.testLabel}><ShieldCheck size={13} /> Verified Test · Physics</span>
              <span className={styles.testTimer}><Clock3 size={13} /> 14:32</span>
            </header>
            <div className={styles.testQuestion}>
              <span className={styles.testQuestionMeta}>Q4 · medium · 2 marks</span>
              <strong className={styles.testQuestionText}>A 5 kg trolley experiences a net force of 20 N. What is its acceleration?</strong>
              <div className={styles.testOptions}>
                <span className={styles.testOption}>2 m/s²</span>
                <span className={cx(styles.testOption, styles.testOptionCorrect)}><Check size={12} /> 4 m/s²</span>
                <span className={styles.testOption}>20 m/s²</span>
                <span className={styles.testOption}>100 m/s²</span>
              </div>
            </div>
            <div className={styles.testAnalytics}>
              {[
                { label: 'Accuracy', value: '82%', width: '82%' },
                { label: 'Physics', value: '88%', width: '88%' },
                { label: 'Maths', value: '74%', width: '74%' },
              ].map((row) => (
                <div className={styles.testAnalyticsRow} key={row.label}>
                  <span className={styles.testAnalyticsLabel}>{row.label}</span>
                  <span className={styles.testAnalyticsTrack}>
                    <span className={styles.testAnalyticsFill} style={{ '--analytics-width': row.width } as CSSProperties} />
                  </span>
                  <strong className={styles.testAnalyticsValue}>{row.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function ConnectSlide() {
  return (
    <Slide label="Nerdlyy Connect and Friends">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Nerdlyy Connect · Friends"
            title={<>Learn together,<br /><span className={styles.highlight}>safely.</span></>}
            lede="Subject channels, threads, reactions and direct challenges — wrapped in moderation that evaluates every message before it is broadcast."
            tone="blue"
          />

          <FeatureList
            rows={[
              { icon: MessageCircle, title: 'Community channels', text: 'Community, subject help and build-and-collaborate spaces.' },
              { icon: Users, title: 'Friends & challenges', text: 'Challenge a friend on server-graded work, not self-reported scores.' },
              { icon: ShieldCheck, title: 'Moderation first', text: 'Reports, automated decisions and channel-level moderators.' },
              { icon: Globe2, title: 'Your profile, your rules', text: 'Community username, bio and interests are opt-in.' },
            ]}
          />
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.chatBoard, styles.reveal)} style={reveal(300)}>
            <header className={styles.chatHead}>
              <span className={styles.chatChannel}><span className={styles.chatHash}>#</span> study-hall</span>
              <span className={styles.chatOnline}><i /> 38 online</span>
            </header>
            <div className={styles.chatMessages}>
              <div className={styles.chatMessage}>
                <span className={styles.chatAvatar} data-tone="orange">A</span>
                <div className={styles.chatBubble}>
                  <strong className={styles.chatName}>Ayesha</strong>
                  <p className={styles.chatText}>The centripetal force lab finally made this click. Try the orbit sim at 3× speed.</p>
                  <span className={styles.chatReaction}>🎉 4</span>
                </div>
              </div>
              <div className={styles.chatMessage}>
                <span className={styles.chatAvatar} data-tone="blue">H</span>
                <div className={styles.chatBubble}>
                  <strong className={styles.chatName}>Hamza</strong>
                  <p className={styles.chatText}>Anyone up for a Code Golf room after the test? Room code N3RD7Y.</p>
                  <span className={styles.chatReaction}>🔥 2</span>
                </div>
              </div>
              <div className={styles.chatMessage}>
                <span className={styles.chatAvatar} data-tone="sky">Z</span>
                <div className={styles.chatBubble}>
                  <strong className={styles.chatName}>Zara</strong>
                  <p className={styles.chatText}>Shared the formula sheet in #resource-swap.</p>
                </div>
              </div>
              <div className={styles.chatModeration}>
                <ShieldCheck size={14} />
                Every message checked before broadcast · uncertain results fail closed
              </div>
            </div>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function ProgressSlide() {
  const badges = [
    { icon: BookOpen, name: 'First Steps', meta: 'First lesson', unlocked: true },
    { icon: FlaskConical, name: 'Hands On', meta: 'First lab', unlocked: true },
    { icon: Zap, name: 'On Fire', meta: '7-day streak', unlocked: true },
    { icon: Medal, name: 'Flawless', meta: 'Perfect quiz', unlocked: true },
    { icon: Atom, name: '3D Explorer', meta: '3D lab', unlocked: true },
    { icon: Sparkles, name: 'Rising Star', meta: '500 XP', unlocked: false },
    { icon: Star, name: 'Supernova', meta: '1,500 XP', unlocked: false },
    { icon: GraduationCap, name: 'Test Ace', meta: '90% + test', unlocked: false },
  ];

  return (
    <Slide label="Progress and achievements">
      <SlideHeading
        eyebrow="Progress · achievements"
        title={<>Every step counts.<br /><span className={styles.highlight}>Every result is yours.</span></>}
        lede="XP, levels, streaks and 22 achievements grow from verified learning actions — completed labs, passed tests, real consistency."
      />

      <div className={styles.progressGrid}>
        <div className={styles.progressLeft}>
          <div className={cx(styles.levelTrack, styles.reveal)} style={reveal(260)}>
            {[
              { name: 'Curious Beginner', level: 1, state: 'done' },
              { name: 'Lab Rookie', level: 2, state: 'done' },
              { name: 'Young Scientist', level: 5, state: 'current' },
              { name: 'Physics Legend', level: 8, state: 'locked' },
            ].map((milestone, index) => (
              <div className={styles.levelStep} key={milestone.name} title={`Level ${milestone.level} of 8`}>
                <span className={cx(
                  styles.levelNode,
                  milestone.state === 'done' && styles.levelNodeDone,
                  milestone.state === 'current' && styles.levelNodeActive,
                )}>
                  {milestone.state === 'done' ? <Check size={10} /> : milestone.level}
                </span>
                <span className={styles.levelName}>{milestone.name}</span>
                {index < 3 ? <span className={styles.levelConnector} /> : null}
              </div>
            ))}
          </div>

          <div className={cx(styles.streakRow, styles.reveal)} style={reveal(360)}>
            <div className={styles.streakStat}><strong>8</strong><span>levels</span></div>
            <div className={styles.streakStat}><strong>22</strong><span>achievements</span></div>
            <div className={styles.streakStat}><strong>7</strong><span>day streak</span></div>
            <div className={styles.streakStat}><strong>1,250</strong><span>XP earned</span></div>
          </div>

          <div className={cx(styles.heatCard, styles.reveal)} style={reveal(440)}>
            <div className={styles.heatHead}><span>This week</span><small>7 active days</small></div>
            <div className={styles.heatRow}>
              {[2, 4, 3, 5, 4, 6, 7].map((level, index) => (
                <span className={styles.heatCell} data-heat={level} key={index} />
              ))}
            </div>
          </div>
        </div>

        <div className={cx(styles.badgeCard, styles.reveal)} style={reveal(340)}>
          <div className={styles.badgeCardHead}>
            <span><Trophy size={14} /> Achievement cabinet</span>
            <small>5 of 22 unlocked</small>
          </div>
          <div className={styles.badgeGrid}>
            {badges.map(({ icon: Icon, name, meta, unlocked }) => (
              <div className={cx(styles.badge, unlocked ? styles.badgeUnlocked : styles.badgeLocked)} key={name}>
                <span className={styles.badgeIcon}><Icon size={18} /></span>
                <strong className={styles.badgeName}>{name}</strong>
                <small className={styles.badgeMeta}>{meta}</small>
                {!unlocked ? <LockKeyhole size={10} className={styles.badgeLock} /> : null}
              </div>
            ))}
          </div>
          <div className={styles.badgeFoot}>
            <Medal size={13} />
            Categories: lessons, labs, quizzes, consistency, exploration and XP
          </div>
        </div>
      </div>
    </Slide>
  );
}

function AdminSlide({ presenterEmail }: { presenterEmail: string }) {
  const consoleItems = [
    'Overview', 'Users & accounts', 'Messages & feedback', 'AI controls', 'Arena operations',
    'Connect moderation', 'Test Yourself bank', 'Admin access', 'Audit log', 'System health',
  ];

  return (
    <Slide label="Admin and trust">
      <SlideHeading
        eyebrow="Admin · trust"
        title={<>Powerful tools.<br /><span className={styles.highlight}>Narrow doors.</span></>}
        lede="The admin surface is earned, not discovered. Access follows an e-mail allowlist and every privileged action leaves an audit trail."
        tone="blue"
      />

      <div className={styles.adminGrid}>
        <div className={styles.adminLeft}>
          <div className={cx(styles.consoleGrid, styles.reveal)} style={reveal(260)}>
            {consoleItems.map((item, index) => (
              <span className={styles.consoleItem} key={item}>
                <span className={styles.consoleIndex}>{String(index + 1).padStart(2, '0')}</span>
                {item}
              </span>
            ))}
          </div>

          <div className={cx(styles.securityGrid, styles.reveal)} style={reveal(360)}>
            {[
              { icon: LockKeyhole, title: 'Email allowlist', text: 'Admin identities live in the database, not in client code.' },
              { icon: ShieldCheck, title: 'Server-side gate', text: 'Every admin route re-checks the session and RPC before render.' },
              { icon: Layers3, title: 'Audit trail', text: 'Grant, revoke, suspend and moderation actions are recorded.' },
              { icon: ScanEye, title: 'No public surface', text: 'Private routes are noindexed and absent from the sitemap.' },
            ].map(({ icon: Icon, title, text }) => (
              <div className={styles.securityItem} key={title}>
                <span className={styles.securityIcon}><Icon size={15} /></span>
                <div><strong>{title}</strong><span>{text}</span></div>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.adminBoardWrap}>
          <div className={cx(styles.adminBoard, styles.reveal)} style={reveal(320)}>
            <header className={styles.adminHead}>
              <span className={styles.adminBrand}><ShieldCheck size={14} /> Nerdlyy Admin</span>
              <span className={styles.adminEmail} title={presenterEmail}><LockKeyhole size={11} /> {presenterEmail}</span>
            </header>
            <div className={styles.adminBody}>
              <nav className={styles.adminNav} aria-hidden="true">
                {consoleItems.slice(0, 6).map((item, index) => (
                  <span className={cx(styles.adminNavItem, index === 0 && styles.adminNavItemActive)} key={item}>
                    <span className={styles.adminNavDot} /> {item}
                  </span>
                ))}
              </nav>
              <div className={styles.adminPanel}>
                <div className={styles.adminStatRow}>
                  <div className={styles.adminStat}><strong>1,284</strong><span>learners</span></div>
                  <div className={styles.adminStat}><strong>96.4%</strong><span>uptime</span></div>
                  <div className={styles.adminStat}><strong>3</strong><span>reports</span></div>
                </div>
                <div className={styles.adminChart} aria-hidden="true">
                  {[34, 58, 42, 76, 64, 88, 72, 96, 61, 82].map((height, index) => (
                    <span className={styles.adminBar} style={{ '--admin-height': `${height}%`, '--admin-delay': `${index * 45}ms` } as CSSProperties} key={index} />
                  ))}
                </div>
                <div className={styles.adminActivity}>
                  <span><Check size={11} /> Admin access granted · 2m</span>
                  <span><ShieldCheck size={11} /> Report resolved · 14m</span>
                </div>
              </div>
            </div>
            <footer className={styles.adminFoot}>
              <LockKeyhole size={12} /> Allowlist-gated · verified server-side · audit logged
            </footer>
          </div>
        </div>
      </div>
    </Slide>
  );
}

function StackSlide() {
  return (
    <Slide label="Under the hood">
      <div className={styles.split}>
        <div className={styles.splitCopy}>
          <SlideHeading
            eyebrow="Under the hood"
            title={<>Built to teach.<br /><span className={styles.highlight}>Engineered to last.</span></>}
            lede="A modern web platform with a deliberately separated intelligence layer — experience, AI engines, data and trust each own their boundaries."
          />

          <div className={cx(styles.techChips, styles.reveal)} style={reveal(270)}>
            {['Next.js 16', 'React 19', 'TypeScript', 'Supabase', 'Three.js', 'Pyodide', 'Astryx'].map((tech) => (
              <span className={styles.techChip} key={tech}>{tech}</span>
            ))}
          </div>

          <div className={cx(styles.aiBlock, styles.reveal)} style={reveal(350)}>
            <span className={styles.aiBlockTitle}><BrainCircuit size={14} /> Nine independent AI engines</span>
            <div className={styles.aiGrid}>
              {['Brain', 'Text', 'Voice', 'Renderer', 'Board', 'Teacher Animation', 'Session Sync', 'Room Controller', 'Learning'].map((engine) => (
                <span className={styles.aiChip} key={engine}>{engine}</span>
              ))}
            </div>
          </div>

          <div className={cx(styles.stackNotes, styles.reveal)} style={reveal(440)}>
            <span><ShieldCheck size={13} /> Row-level security</span>
            <span><LockKeyhole size={13} /> Server-only secrets</span>
            <span><Gauge size={13} /> Performance budgets</span>
            <span><ScanEye size={13} /> Moderation fail-closed</span>
          </div>
        </div>

        <div className={styles.splitVisual}>
          <div className={cx(styles.stackBoard, styles.reveal)} style={reveal(300)}>
            {[
              {
                icon: LayoutDashboard,
                title: 'Experience',
                text: 'App Router pages, motion system, settings, accessibility.',
                chips: ['Next.js 16', 'React 19', 'CSS Modules'],
                tone: 'orange',
              },
              {
                icon: BrainCircuit,
                title: 'Intelligence',
                text: 'Intent, reasoning, voice, rendering, board and animation.',
                chips: ['Brain', 'Voice', 'Renderer', 'Board'],
                tone: 'blue',
              },
              {
                icon: Database,
                title: 'Data',
                text: 'Accounts, learning records, paths, focus and community.',
                chips: ['Supabase', 'Postgres', 'RLS', 'Realtime'],
                tone: 'sky',
              },
              {
                icon: ShieldCheck,
                title: 'Trust',
                text: 'Admin access, moderation, audits and private surfaces.',
                chips: ['Allowlist', 'Audit', 'Moderation'],
                tone: 'warm',
              },
            ].map(({ icon: Icon, title, text, chips, tone }, index) => (
              <div className={styles.stackLayer} data-tone={tone} key={title}>
                <span className={styles.stackLayerIcon}><Icon size={18} /></span>
                <div className={styles.stackLayerCopy}>
                  <strong className={styles.stackLayerTitle}>{title}</strong>
                  <span className={styles.stackLayerText}>{text}</span>
                  <div className={styles.stackLayerChips}>
                    {chips.map((chip) => <span className={styles.stackChip} key={chip}>{chip}</span>)}
                  </div>
                </div>
                {index < 3 ? <span className={styles.stackArrow} aria-hidden="true"><ChevronDownGlyph /></span> : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Slide>
  );
}

function ChevronDownGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function ClosingSlide() {
  return (
    <Slide label="Closing" className={styles.closing}>
      <div className={styles.closingInner}>
        <div className={cx(styles.closingMark, styles.reveal)} style={reveal(0)}>
          <img src={brandAssets.teacher.src} alt="" />
          <span className={styles.closingHalo} aria-hidden="true" />
        </div>
        <div className={cx(styles.reveal)} style={reveal(100)}>
          <span className={styles.eyebrow}><span className={styles.eyebrowDot} /> The classroom is open</span>
        </div>
        <h2 className={cx(styles.closingTitle, styles.reveal)} style={reveal(180)}>
          Ask a question.<br />
          <span className={styles.highlight}>Watch it become a lesson.</span>
        </h2>
        <p className={cx(styles.closingLede, styles.reveal)} style={reveal(280)}>
          Physics, Mathematics and Computer Science — one tutor, one progress graph, one place to learn.
        </p>
        <div className={cx(styles.closingActions, styles.reveal)} style={reveal(360)}>
          <a className={styles.closingAction} href="https://nerdlyy.tech" target="_blank" rel="noreferrer">
            <Globe2 size={15} />
            nerdlyy.tech
            <ArrowUpRight size={14} />
          </a>
          <Link className={styles.closingActionSecondary} href="/classroom">
            Open the classroom <ArrowRight size={14} />
          </Link>
          <Link className={styles.closingActionSecondary} href="/admin">
            Back to admin <LayoutDashboard size={14} />
          </Link>
        </div>
        <div className={cx(styles.closingMeta, styles.reveal)} style={reveal(440)}>
          <span>Nerdlyy</span>
          <span className={styles.closingMetaDot} />
          <span>Private administrator presentation</span>
          <span className={styles.closingMetaDot} />
          <span>© 2026</span>
        </div>
      </div>
    </Slide>
  );
}

/* -------------------------------------------------------------------------- */
/* Deck                                                                       */
/* -------------------------------------------------------------------------- */

export function PresentationDeck({ presenterEmail }: { presenterEmail: string }) {
  const slides = useMemo<SlideDefinition[]>(() => [
    { id: 'cover', label: 'Every question becomes a lesson', kicker: 'The pitch', tone: 'orange', element: <CoverSlide /> },
    { id: 'vision', label: 'Why Nerdlyy', kicker: 'The learning loop', tone: 'warm', element: <VisionSlide /> },
    { id: 'platform', label: 'Platform at a glance', kicker: 'The numbers', tone: 'blue', element: <PlatformSlide /> },
    { id: 'classroom', label: 'The 3D classroom', kicker: 'Teacher in the room', tone: 'orange', element: <ClassroomSlide /> },
    { id: 'physics', label: 'Physics', kicker: '12 modules · 139 labs', tone: 'blue', element: (
      <SubjectSlide
        label="Physics"
        eyebrow="Physics · 12 modules"
        title={<>From measurements to<br /><span className={styles.highlight}>particle physics.</span></>}
        lede="A complete, exam-aware physics curriculum where every topic can become an explanation on the board and a lab you can run."
        stats={[{ value: 130, label: 'topics' }, { value: 139, label: 'labs' }, { value: 10, label: 'flagship labs' }, { value: 12, label: 'modules' }]}
        modules={['Measurements', 'Force & Motion', 'Circular & Rotational', 'Work, Energy & Power', 'Solids & Fluids', 'Heat & Thermodynamics', 'Waves & Vibrations', 'Optics & Gravitational Waves', 'Electrostatics', 'Electromagnetism', 'Relativity', 'Nuclear & Particle']}
        labs={[
          { icon: Zap, title: 'Electric Field Lines Lab (3D)', text: 'Field strength and direction you can orbit around.' },
          { icon: ScanEye, title: 'Lens Ray Tracing Lab (3D)', text: 'Optics bench with real-time ray paths.' },
        ]}
        visual={<PhysicsVisual />}
        tone="orange"
      />
    ) },
    { id: 'maths', label: 'Mathematics', kicker: '19 modules · 30 labs', tone: 'orange', element: (
      <SubjectSlide
        label="Mathematics"
        eyebrow="Mathematics · 19 modules"
        title={<>See the pattern.<br /><span className={styles.highlight}>Then prove it.</span></>}
        lede="Algebra, calculus, matrices, vectors and trigonometry — connected to visual labs that make the manipulation mean something."
        stats={[{ value: 87, label: 'topics' }, { value: 30, label: 'labs' }, { value: 19, label: 'modules' }, { value: 5, label: 'additional modules' }]}
        modules={['Complex Numbers', 'Functions & Graphs', 'Quadratics', 'Matrices & Determinants', 'Partial Fractions', 'Sequences & Series', 'Permutations & Combinations', 'Induction & Binomial', 'Polynomial Division', 'Trig Identities', 'Trig Graphs', 'Limits & Continuity', 'Differentiation', 'Vectors in Space', 'Sets & Probability']}
        labs={[
          { icon: Sigma, title: 'Complex Number Workbench', text: 'Move a point on the Argand plane; see every form update.' },
          { icon: LineChart, title: 'Sine & Cosine Graph Lab', text: 'Drag amplitude, period and phase; see the curve.' },
        ]}
        visual={<MathsVisual />}
        tone="blue"
      />
    ) },
    { id: 'computer', label: 'Computer Science & Python', kicker: '72 topics · real Python', tone: 'blue', element: <ComputerSlide /> },
    { id: 'labs', label: 'Interactive labs', kicker: '169 ways to experiment', tone: 'warm', element: <LabsSlide /> },
    { id: 'arena', label: 'Live Arena', kicker: 'Four competitive modes', tone: 'orange', element: <ArenaSlide /> },
    { id: 'paths', label: 'Nerdlyy Paths', kicker: 'AI roadmaps', tone: 'blue', element: <PathsSlide /> },
    { id: 'focus', label: 'Nerdlyy Focus', kicker: 'Deep work, planned', tone: 'warm', element: <FocusSlide /> },
    { id: 'test', label: 'Test Yourself', kicker: 'Verified practice', tone: 'blue', element: <TestSlide /> },
    { id: 'connect', label: 'Nerdlyy Connect', kicker: 'Community, moderated', tone: 'orange', element: <ConnectSlide /> },
    { id: 'progress', label: 'Progress & achievements', kicker: 'Rewards that are earned', tone: 'warm', element: <ProgressSlide /> },
    { id: 'admin', label: 'Admin & trust', kicker: 'The control plane', tone: 'blue', element: <AdminSlide presenterEmail={presenterEmail} /> },
    { id: 'stack', label: 'Under the hood', kicker: 'The architecture', tone: 'warm', element: <StackSlide /> },
    { id: 'closing', label: 'Closing', kicker: 'Ask. Draw. Learn.', tone: 'orange', element: <ClosingSlide /> },
  ], [presenterEmail]);

  const [index, setIndex] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const deckRef = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const hashReady = useRef(false);
  const overviewRef = useFocusTrap<HTMLDivElement>(overviewOpen);
  const reducedMotion = useReducedMotion();

  const slide = slides[index]!;

  const goTo = useCallback((next: number, forcedDirection?: 1 | -1) => {
    if (next < 0 || next >= slides.length || next === index) return;
    setDirection(forcedDirection ?? (next > index ? 1 : -1));
    setPrevious(index);
    setIndex(next);
    setOverviewOpen(false);
  }, [index, slides.length]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await deckRef.current?.requestFullscreen();
      }
    } catch {
      // Fullscreen can be denied by the browser; the deck stays usable.
    }
  }, []);

  useEffect(() => {
    if (previous === null) return;
    const timer = window.setTimeout(() => setPrevious(null), reducedMotion ? 60 : 560);
    return () => window.clearTimeout(timer);
  }, [previous, index, reducedMotion]);

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    const hash = window.location.hash.match(/^#s(\d+)$/u);
    const target = hash ? Number(hash[1]) - 1 : -1;
    if (target < 0 || target >= slides.length) {
      hashReady.current = true;
      return;
    }
    // Apply the deep link after hydration so server and client agree on slide one.
    const frame = window.requestAnimationFrame(() => {
      hashReady.current = true;
      setPrevious(null);
      setIndex(target);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [slides.length]);

  useEffect(() => {
    const onHashChange = () => {
      const match = window.location.hash.match(/^#s(\d+)$/u);
      if (!match) return;
      const next = Number(match[1]) - 1;
      if (next < 0 || next >= slides.length || next === index) return;
      setDirection(next > index ? 1 : -1);
      setPrevious(null);
      setIndex(next);
      setOverviewOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [index, slides.length]);

  useEffect(() => {
    if (!hashReady.current) return;
    const hash = `#s${index + 1}`;
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
  }, [index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (target?.closest('button, a') && (event.key === ' ' || event.key === 'Enter')) return;

      if (event.key === 'ArrowRight' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)) {
        event.preventDefault();
        goTo(index + 1);
      } else if (event.key === 'ArrowLeft' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)) {
        event.preventDefault();
        goTo(index - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        goTo(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        goTo(slides.length - 1);
      } else if (event.key.toLowerCase() === 'g') {
        event.preventDefault();
        setOverviewOpen((open) => !open);
      } else if (event.key.toLowerCase() === 'f') {
        event.preventDefault();
        void toggleFullscreen();
      } else if (event.key === 'Escape') {
        if (overviewOpen) setOverviewOpen(false);
        else if (document.fullscreenElement) void document.exitFullscreen();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goTo, index, overviewOpen, slides.length, toggleFullscreen]);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    swipeStart.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || start.pointerId !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    goTo(index + (dx < 0 ? 1 : -1));
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const element = deckRef.current;
    if (!element) return;
    element.style.setProperty('--spot-x', `${event.clientX}px`);
    element.style.setProperty('--spot-y', `${event.clientY}px`);
  };

  return (
    <div
      className={styles.deck}
      ref={deckRef}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerMove={onPointerMove}
      data-reduced-motion={reducedMotion ? 'true' : undefined}
    >
      <span className={styles.spotlight} aria-hidden="true" />
      <span className={styles.grain} aria-hidden="true" />
      <div className={styles.aurora} aria-hidden="true">
        <span className={styles.orbA} />
        <span className={styles.orbB} />
        <span className={styles.orbC} />
      </div>

      <div className={styles.progressTrack} aria-hidden="true">
        <span className={styles.progressBar} style={{ transform: `scaleX(${(index + 1) / slides.length})` }} />
      </div>

      <header className={styles.topbar}>
        <div className={styles.brand}>
          <img className={styles.brandLogo} src={brandAssets.logoDark.src} alt="Nerdlyy" />
          <span className={styles.brandDivider} aria-hidden="true" />
          <span className={styles.brandContext}>Product presentation</span>
        </div>
        <div className={styles.topMeta}>
          <span className={styles.privatePill}><span className={styles.privateDot} /> Admin only</span>
          <span className={styles.presenterEmail} title={presenterEmail}>
            <LockKeyhole size={12} aria-hidden="true" />
            {presenterEmail}
          </span>
          <PresenterClock />
          <Link href="/admin" className={styles.exitLink} aria-label="Exit presentation and return to admin">
            Exit <span aria-hidden="true">×</span>
          </Link>
        </div>
      </header>

      <div className={styles.stage}>
        {previous !== null ? (
          <div
            className={cx(
              styles.slideLayer,
              direction > 0 ? styles.exitNext : styles.exitPrev,
            )}
            key={`previous-${previous}`}
            aria-hidden="true"
          >
            {slides[previous]?.element}
          </div>
        ) : null}
        <div
          className={cx(
            styles.slideLayer,
            direction > 0 ? styles.enterNext : styles.enterPrev,
          )}
          key={`current-${index}`}
          role="group"
          aria-roledescription="slide"
          aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
        >
          {slide.element}
        </div>
      </div>

      <p className={styles.visuallyHidden} aria-live="polite">
        Slide {index + 1} of {slides.length}: {slide.label}
      </p>

      <footer className={styles.dock}>
        <div className={styles.dockHints} aria-hidden="true">
          <span className={styles.hint}><kbd>←</kbd><kbd>→</kbd> Navigate</span>
          <span className={styles.hint}><kbd>G</kbd> Overview</span>
          <span className={styles.hint}><kbd>F</kbd> Fullscreen</span>
        </div>

        <div className={styles.dockCenter}>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            <ChevronLeft size={18} />
          </button>
          <div className={styles.dots}>
            {slides.map((item, dotIndex) => (
              <button
                key={item.id}
                type="button"
                className={cx(styles.dot, dotIndex === index && styles.dotActive)}
                onClick={() => goTo(dotIndex)}
                aria-label={`Go to slide ${dotIndex + 1}: ${item.label}`}
                aria-current={dotIndex === index ? 'true' : undefined}
                title={`${dotIndex + 1}. ${item.label}`}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.navButton}
            onClick={() => goTo(index + 1)}
            disabled={index === slides.length - 1}
            aria-label="Next slide"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <div className={styles.dockRight}>
          <button
            type="button"
            className={styles.dockButton}
            onClick={() => setOverviewOpen((open) => !open)}
            aria-label="Slide overview"
            aria-expanded={overviewOpen}
            aria-controls="presentation-overview"
          >
            <Grid2X2 size={15} />
            <span className={styles.dockButtonLabel}>Overview</span>
            <kbd>G</kbd>
          </button>
          <button
            type="button"
            className={styles.dockButton}
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <span className={styles.counter}>
            {String(index + 1).padStart(2, '0')}
            <i> / {slides.length}</i>
          </span>
        </div>
      </footer>

      {overviewOpen ? (
        <div className={styles.overlay}>
          <button
            type="button"
            className={styles.overlayBackdrop}
            onClick={() => setOverviewOpen(false)}
            aria-label="Close slide overview"
          />
          <div
            id="presentation-overview"
            className={styles.overviewPanel}
            role="dialog"
            aria-modal="true"
            aria-label="Slide overview"
            ref={overviewRef}
          >
            <header className={styles.overviewHead}>
              <div>
                <span className={styles.eyebrow}><span className={styles.eyebrowDot} /> Jump anywhere</span>
                <h2>Slide overview</h2>
              </div>
              <button type="button" className={styles.closeButton} onClick={() => setOverviewOpen(false)} aria-label="Close overview">
                <ChevronLeft size={16} /> Close
              </button>
            </header>
            <div className={styles.overviewGrid}>
              {slides.map((item, overviewIndex) => (
                <button
                  key={item.id}
                  type="button"
                  className={cx(styles.overviewCard, overviewIndex === index && styles.overviewCardActive)}
                  onClick={() => goTo(overviewIndex)}
                  data-tone={item.tone}
                  aria-current={overviewIndex === index ? 'true' : undefined}
                >
                  <span className={styles.overviewTone} aria-hidden="true" />
                  <span className={styles.overviewIndex}>{String(overviewIndex + 1).padStart(2, '0')}</span>
                  <strong>{item.label}</strong>
                  <small>{item.kicker}</small>
                </button>
              ))}
            </div>
            <footer className={styles.overviewFoot}>
              <span><ArrowLeft size={13} /><ArrowRight size={13} /> Move through the deck</span>
              <span><kbd>Esc</kbd> Close overview</span>
            </footer>
          </div>
        </div>
      ) : null}
    </div>
  );
}
