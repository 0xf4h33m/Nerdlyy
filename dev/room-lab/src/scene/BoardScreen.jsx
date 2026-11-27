import React from 'react';
import { Html } from '@react-three/drei';

function ProjectileDiagram({ motion, highlight }) {
  return (
    <svg className="trajectory-diagram" viewBox="0 0 640 420" role="img" aria-label="Projectile trajectory with velocity vectors">
      <defs>
        <linearGradient id="pathGlow" x1="0" x2="1">
          <stop offset="0" stopColor="#ff7c62" />
          <stop offset="1" stopColor="#ffbd84" />
        </linearGradient>
        <marker id="labArrowBlue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 10 5 0 10z" fill="#65d9fa" />
        </marker>
        <marker id="labArrowCoral" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M0 0 10 5 0 10z" fill="#ff785d" />
        </marker>
        <filter id="dotGlow" x="-200%" y="-200%" width="400%" height="400%">
          <feGaussianBlur stdDeviation="8" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d="M64 342H582" stroke="#466174" strokeWidth="3" strokeLinecap="round" />
      <path d="M96 342C180 181 278 88 358 108S500 231 530 342" fill="none" stroke="#ff785d" strokeOpacity=".2" strokeWidth="18" strokeLinecap="round" />
      <path d="M96 342C180 181 278 88 358 108S500 231 530 342" fill="none" stroke="url(#pathGlow)" strokeWidth="6" strokeLinecap="round" />
      <path d="M96 342 210 187" stroke={highlight ? '#ff785d' : '#65d9fa'} strokeWidth={highlight ? 7 : 4} markerEnd={highlight ? 'url(#labArrowCoral)' : 'url(#labArrowBlue)'} className={highlight ? 'vector-pulse' : ''} />
      <path d="M224 165V216M355 112V165M470 222V272" stroke="#65d9fa" strokeWidth="4" markerEnd="url(#labArrowBlue)" />
      <path d="M96 342V378M530 342V378" stroke="#718da1" strokeWidth="2" />
      <text x="105" y="198" className="diagram-label">v₀</text>
      <text x="219" y="151" className="diagram-label">vᵧ</text>
      <text x="372" y="145" className="diagram-label">g</text>
      <text x="454" y="210" className="diagram-label">vₓ</text>
      <text x="96" y="407" className="diagram-small">LAUNCH</text>
      <text x="343" y="407" className="diagram-small">APEX</text>
      <text x="508" y="407" className="diagram-small">LANDING</text>
      {motion && (
        <circle r="10" fill="#f5fbff" filter="url(#dotGlow)" aria-label="animated projectile">
          <animateMotion dur="3.6s" repeatCount="indefinite" path="M96 342 C180 181 278 88 358 108 S500 231 530 342" />
        </circle>
      )}
    </svg>
  );
}

function SlideContent({ slide, index, motion, highlight }) {
  if (slide.type === 'title') {
    return (
      <div className="board-title-slide">
        <div className="board-orbit-mark"><span /><i /></div>
        <div className="board-eyebrow">{slide.eyebrow}</div>
        <h1>{slide.title}</h1>
        <p>{slide.body}</p>
        <div className="board-tag">{slide.tag}</div>
      </div>
    );
  }
  if (slide.type === 'diagram' || slide.type === 'vectors') {
    return (
      <div className="board-diagram-slide">
        <div className="board-copy">
          <div className="board-eyebrow">{slide.eyebrow}</div>
          <h2>{slide.title}</h2>
          <p>{slide.body}</p>
          <div className={`board-equation ${highlight ? 'is-highlighted' : ''}`}>{slide.equation}</div>
          <div className="board-tag">{slide.tag}</div>
        </div>
        <ProjectileDiagram motion={motion} highlight={highlight || slide.type === 'vectors'} />
      </div>
    );
  }
  return (
    <div className="board-copy board-copy-centered">
      <div className="board-eyebrow">{slide.eyebrow}</div>
      <h2>{slide.title}</h2>
      <p>{slide.body}</p>
      <div className="board-equation">{slide.equation}</div>
      <div className="board-tag">{slide.tag}</div>
      <span className="board-slide-index">{String(index + 1).padStart(2, '0')}</span>
    </div>
  );
}

export default function BoardScreen({ visible, slide, slideIndex, brightness, motion, highlight }) {
  if (!visible) return null;
  return (
    <Html
      transform
      position={[0, 14.3, -26.89]}
      scale={0.02}
      zIndexRange={[30, 0]}
      style={{ pointerEvents: 'none', userSelect: 'none' }}
      data-testid="board-html-anchor"
    >
      <div className="board-html" data-testid="board-screen" style={{ filter: `brightness(${brightness / 100})` }}>
        <div className="board-screen-grid" />
        <div className="board-screen-header">
          <div className="board-brand"><span className="brand-spark">✦</span> Nerdlyy <b>·</b> PHYSICS LAB</div>
          <div className="board-live"><i /> PREDEFINED LESSON</div>
        </div>
        <SlideContent slide={slide} index={slideIndex} motion={motion} highlight={highlight} />
        <div className="board-screen-footer"><span>Teacher / INTEGRATION TEST</span><span>{String(slideIndex + 1).padStart(2, '0')} — 05</span></div>
      </div>
    </Html>
  );
}
