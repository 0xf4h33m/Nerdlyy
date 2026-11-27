export const PROJECTILE_LESSON = {
  id: 'projectile-motion-integration',
  title: 'Projectile Motion',
  subtitle: 'Integration Test',
  totalMs: 42000,
  slides: [
    {
      type: 'title',
      eyebrow: 'PHYSICS · KINEMATICS',
      title: 'Projectile Motion',
      body: 'One launch. Two independent directions. One curved path.',
      tag: 'Teacher · TEACHING LAB',
    },
    {
      type: 'intro',
      eyebrow: 'THE MODEL',
      title: 'What happens after launch?',
      body: 'Horizontal velocity continues while gravity accelerates the object downward.',
      equation: 'x = v₀ cos(θ)t     y = v₀ sin(θ)t − ½gt²',
      tag: 'Assume negligible air resistance',
    },
    {
      type: 'diagram',
      eyebrow: 'TRAJECTORY',
      title: 'A curved path from two motions',
      body: 'Horizontal motion stays steady. Vertical motion changes under gravity.',
      equation: 'vₓ = constant     aᵧ = −g',
      tag: 'Launch → rise → apex → descent',
    },
    {
      type: 'vectors',
      eyebrow: 'VELOCITY VECTORS',
      title: 'Velocity has two components',
      body: 'At every point, the horizontal component remains while the vertical component changes.',
      equation: 'v = (v₀ cos θ, v₀ sin θ − gt)',
      tag: 'Highlighted vector: initial velocity',
    },
    {
      type: 'complete',
      eyebrow: 'DEMO COMPLETE',
      title: 'Same gravity, changing direction',
      body: 'The projectile returns to its launch height with the same speed, in the ideal model.',
      equation: 'T = 2v₀ sin(θ) / g',
      tag: 'End of deterministic integration test',
    },
  ],
  timeline: [
    { at: 0, id: 'room-loaded', label: 'Load room and position Teacher', kind: 'loaded' },
    { at: 1100, id: 'teacher-greeting', label: 'Teacher greeting wave', kind: 'animation', lane: 'body', clip: 'NOVA_Teacher_Welcome_Gentle_Hello_Wave', loop: false },
    { at: 2800, id: 'board-title', label: 'Show lesson title', kind: 'board', slide: 0 },
    { at: 5600, id: 'board-introduction', label: 'Display the introduction', kind: 'board', slide: 1 },
    { at: 9100, id: 'board-projectile-diagram', label: 'Display projectile diagram', kind: 'diagram', slide: 2 },
    { at: 12800, id: 'highlight-velocity', label: 'Highlight velocity vectors', kind: 'highlight', slide: 3, target: 'velocity' },
    { at: 17000, id: 'teacher-explains', label: 'Teacher explains with facial animation', kind: 'paired-animation', bodyClip: 'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial', faceClip: 'NOVA_Face_Teacher_Definition' },
    { at: 23500, id: 'hologram-activate', label: 'Activate projectile hologram', kind: 'hologram-on' },
    { at: 26400, id: 'hologram-demonstration', label: 'Animate the 3D trajectory', kind: 'hologram-motion' },
    { at: 33500, id: 'hologram-deactivate', label: 'Deactivate and reset hologram', kind: 'hologram-off' },
    { at: 36500, id: 'board-completion', label: 'Show completion message', kind: 'board', slide: 4 },
    { at: 40200, id: 'teacher-idle', label: 'Return Teacher to idle', kind: 'reset-motion' },
  ],
};

export const TEACHER_ROLE_CANDIDATES = {
  idle: ['NOVA_Idle_Loop_HandDynamics', 'NOVA_Idle_Loop'],
  greeting: ['NOVA_Teacher_Welcome_Gentle_Hello_Wave', 'NOVA_Greeting_Wave'],
  listening: ['NOVA_Listening', 'NOVA_Teacher_Listening_Thinking_Listen_Attentively'],
  thinking: ['NOVA_Thinking', 'NOVA_Teacher_Listening_Thinking_Ponder_An_Answer'],
  speaking: ['NOVA_Speaking_Loop', 'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial'],
  explaining: ['NOVA_Teacher_Explaining_Explain_With_Both_Hands', 'NOVA_Explain_Gesture'],
  pointing: ['NOVA_Teacher_Board_Pointing_Point_Upper_Center', 'NOVA_Point_Right'],
  faceSpeaking: ['NOVA_Face_Teacher_Definition', 'NOVA_Speaking_Loop_Face'],
};

export function makeAvailableTeacherRegistry(clips) {
  const names = new Set(clips.map((clip) => clip.name));
  return Object.fromEntries(
    Object.entries(TEACHER_ROLE_CANDIDATES).map(([role, candidates]) => [role, candidates.find((name) => names.has(name)) ?? null]),
  );
}
