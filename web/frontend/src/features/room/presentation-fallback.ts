export type PresentationAnswer = {
  readonly id: string;
  readonly title: string;
  readonly answer: string;
  readonly keywords: readonly string[];
};

export type PresentationFallbackState =
  | 'live-failure'
  | 'preflight-failure'
  | 'cancelled'
  | 'stale'
  | 'success';

export type PresentationFallbackFailure = {
  readonly code?: string;
  readonly status?: number;
  readonly message?: string;
};

export const PRESENTATION_ANSWERS: readonly PresentationAnswer[] = [
  {
    id: 'newtons-second-law',
    title: "Newton's Second Law of Motion",
    keywords: [
      'newton second law', 'newtons second law', 'newton 2nd law',
      'second law of motion', 'law of acceleration',
      'net force equals mass times acceleration',
      'relationship between net force mass and acceleration',
      'object accelerates when net force acts',
      'object accelerate when a net force acts',
      'net force affects acceleration',
      'how net force affects acceleration',
      'acceleration caused by a net force',
    ],
    answer: String.raw`## Newton's Second Law of Motion

Newton's second law describes how a **net force** changes an object's motion. An object's acceleration is directly proportional to the net force acting on it and inversely proportional to its mass.

\[
\boxed{\vec F_{\text{net}} = m\vec a}
\]

Where:
- \(\vec F_{\text{net}}\) = net force, measured in newtons (N)
- \(m\) = mass, measured in kilograms (kg)
- \(\vec a\) = acceleration, measured in metres per second squared (m/s²)

The arrows indicate that force and acceleration are vectors. For an object with constant mass, its acceleration points in the direction of the net force.

### Example

A 5 kg trolley experiences a net force of 20 N:

\[
a = \frac{F_{\text{net}}}{m}
  = \frac{20}{5}
  = 4\ \text{m/s}^2
\]

The trolley accelerates at **4 m/s² in the direction of the net force**.

### Remember

- Double the net force while keeping mass constant, and acceleration doubles.
- Double the mass while keeping net force constant, and acceleration halves.
- Use the **net force** (the vector sum of all forces), not just one force acting on the object.`,
  },
  {
    id: 'force-mass-acceleration',
    title: 'Understanding F = ma',
    keywords: [
      'f ma', 'f equals ma', 'force equals mass times acceleration',
      'force mass acceleration equation',
      'formula relating force mass and acceleration',
      'calculate force from mass and acceleration',
      'calculate acceleration from force and mass',
      'mass doubles while force stays constant',
      'force stays constant mass doubles',
      'rearrange f ma',
    ],
    answer: String.raw`## Understanding \(F = ma\)

The equation \(F = ma\) is a compact form of Newton's second law: the **net force** on an object equals its mass multiplied by its acceleration.

\[
\boxed{F_{\text{net}} = ma}
\]

Rearrange the equation depending on what you need to find:

\[
a = \frac{F_{\text{net}}}{m}
\qquad
m = \frac{F_{\text{net}}}{a}
\]

Where:
- \(F_{\text{net}}\) = net force in newtons (N)
- \(m\) = mass in kilograms (kg)
- \(a\) = acceleration in metres per second squared (m/s²)

### Worked example

A 10 kg trolley accelerates at 3 m/s². The net force is:

\[
F_{\text{net}} = ma = 10 \times 3 = 30\ \text{N}
\]

So the net force is **30 N**.

### What if the mass doubles?

For the same net force, doubling the mass halves the acceleration because \(a = F_{\text{net}}/m\). This relationship assumes the mass is constant during the motion and the force used is the net force.

**Unit check:** \(1\ \text{N} = 1\ \text{kg}\cdot\text{m/s}^2\).`,
  },
  {
    id: 'projectile-motion',
    title: 'Projectile Motion',
    keywords: [
      'projectile motion', 'motion of a projectile',
      'trajectory of a projectile', 'why projectile follows a curved path',
      'projectile follows a curved path', 'projectile follow a curved path',
      'why does a projectile follow a curved path', 'projectile moves in a parabola',
      'object thrown into the air under gravity', 'football kicked into the air',
    ],
    answer: String.raw`## Projectile Motion

**Projectile motion** is the two-dimensional motion of an object launched into the air and then moving under gravity. In the ideal model, air resistance is negligible and gravity is the only force acting after launch.

A projectile's motion can be understood by studying two independent directions:

### 1. Horizontal motion

- Horizontal acceleration is zero: \(a_x = 0\).
- Horizontal velocity stays constant: \(v_x = u\cos\theta\).

### 2. Vertical motion

- Gravity accelerates the projectile downward: \(a_y = -g\) when upward is positive.
- Vertical velocity changes continuously: \(v_y = u\sin\theta - gt\).

Together, the constant horizontal motion and changing vertical motion produce a **parabolic path**.

### Example

A football kicked at an angle rises as its upward velocity is reduced by gravity. It reaches a highest point, then descends while continuing to move horizontally.

### Important assumptions

This simple parabolic model assumes:
- Air resistance is negligible.
- Gravitational acceleration \(g\) is approximately constant (about \(9.8\ \text{m/s}^2\) near Earth's surface).
- Earth's curvature and rotation can be ignored over the distance considered.

The horizontal and vertical motions happen at the same time, but they can be calculated separately.`,
  },
  {
    id: 'projectile-components',
    title: 'Horizontal and Vertical Components',
    keywords: [
      'horizontal and vertical components',
      'horizontal component of velocity',
      'vertical component of velocity',
      'resolve velocity into components',
      'resolve initial velocity',
      'resolve velocity into horizontal and vertical components',
      'velocity x and y components',
      'split velocity into horizontal and vertical parts',
      'components of initial velocity',
    ],
    answer: String.raw`## Horizontal and Vertical Components

When a projectile is launched with initial speed \(u\) at an angle \(\theta\) above the horizontal, its initial velocity can be split into two perpendicular components.

\[
\boxed{u_x = u\cos\theta}
\qquad
\boxed{u_y = u\sin\theta}
\]

Where:
- \(u\) = initial speed (m/s)
- \(\theta\) = launch angle measured from the horizontal
- \(u_x\) = initial horizontal velocity (m/s)
- \(u_y\) = initial vertical velocity (m/s)

### Example

A ball is launched at \(20\ \text{m/s}\) at \(30^\circ\):

\[
u_x = 20\cos 30^\circ \approx 17.32\ \text{m/s}
\]

\[
u_y = 20\sin 30^\circ = 10.0\ \text{m/s}
\]

So it starts with about **17.32 m/s horizontally** and **10.0 m/s upward**.

### What happens after launch?

If air resistance is negligible:
- \(u_x\) remains constant because horizontal acceleration is zero.
- The vertical velocity changes because gravity accelerates the projectile downward.

The components are perpendicular parts of the same initial velocity, not two separate launches.`,
  },
  {
    id: 'projectile-equations',
    title: 'Projectile Motion Equations',
    keywords: [
      'projectile motion equations', 'equations of projectile motion',
      'projectile equations', 'projectile motion equation', 'projectile motion formulas',
      'formula for time of flight maximum height and range',
      'range height and time equations', 'projectile kinematic equations',
    ],
    answer: String.raw`## Projectile Motion Equations

For a projectile launched with initial speed \(u\) at angle \(\theta\), use the equations below when **air resistance is negligible** and the projectile lands at the **same height from which it was launched**.

Let upward be positive and let \(g \approx 9.8\ \text{m/s}^2\).

### Velocity components

\[
u_x = u\cos\theta
\qquad
u_y = u\sin\theta
\]

### Time of flight

\[
\boxed{T = \frac{2u\sin\theta}{g}}
\]

### Maximum height above the launch point

\[
\boxed{H = \frac{u^2\sin^2\theta}{2g}}
\]

### Horizontal range

\[
\boxed{R = \frac{u^2\sin(2\theta)}{g}}
\]

Where:
- \(u\) = initial speed (m/s)
- \(\theta\) = launch angle above the horizontal
- \(g\) = gravitational acceleration (m/s²)
- \(T\) = total flight time (s)
- \(H\) = maximum vertical rise (m)
- \(R\) = horizontal distance travelled (m)

### Example

For \(u = 20\ \text{m/s}\), \(\theta = 30^\circ\), and \(g = 9.8\ \text{m/s}^2\):

\[
T \approx 2.04\ \text{s},\qquad
H \approx 5.10\ \text{m},\qquad
R \approx 35.35\ \text{m}
\]

**Important:** If the landing height differs from the launch height, use the vertical displacement equation \( \Delta y = u\sin\theta\,t - \tfrac12 gt^2 \) to find the flight time, then calculate \(R = u\cos\theta\,t\). Do not use the equal-height formulas unchanged.`,
  },
  {
    id: 'time-of-flight',
    title: 'Time of Flight',
    keywords: [
      'time of flight', 'how long projectile stays in air',
      'how long projectile remains in the air',
      'how long does a projectile stay in the air',
      'how long does a projectile stay in air',
      'how long does a projectile remain in the air',
      'total time projectile remains in air',
      'flight duration of a projectile', 'projectile landing time',
      'how long does a projectile take to land',
    ],
    answer: String.raw`## Time of Flight

The **time of flight** is the total time a projectile spends in the air from launch until it reaches its landing point.

For negligible air resistance and **equal launch and landing heights**, the vertical displacement is zero at landing:

\[
0 = (u\sin\theta)T - \frac{1}{2}gT^2
\]

Taking the non-zero solution gives:

\[
\boxed{T = \frac{2u\sin\theta}{g}}
\]

Where:
- \(u\) = initial speed (m/s)
- \(\theta\) = launch angle above the horizontal
- \(g\) = gravitational acceleration (about \(9.8\ \text{m/s}^2\))
- \(T\) = total time in the air (s)

### Worked example

A ball is launched at \(20\ \text{m/s}\) at \(30^\circ\), and lands at its launch height:

\[
T = \frac{2(20)\sin 30^\circ}{9.8}
  = \frac{20}{9.8}
  \approx 2.04\ \text{s}
\]

The ball stays in the air for approximately **2.04 seconds**.

### When the heights are different

If the projectile lands above or below its launch point, the equal-height formula does not apply. Instead, solve:

\[
\Delta y = (u\sin\theta)t - \frac{1}{2}gt^2
\]

for the positive landing time \(t\).`,
  },
  {
    id: 'maximum-height',
    title: 'Maximum Height of a Projectile',
    keywords: [
      'maximum height of a projectile', 'maximum height projectile',
      'max height of a projectile', 'max height projectile',
      'maximum height of projectile', 'max height of projectile',
      'highest point of a projectile', 'highest point of projectile motion',
      'projectile reaches maximum height', 'peak height of a projectile',
      'vertical velocity at highest point',
      'vertical velocity becomes zero at the top',
    ],
    answer: String.raw`## Maximum Height of a Projectile

The **maximum height** is the greatest vertical distance the projectile reaches above its launch point.

At the highest point, the vertical velocity is momentarily zero:

\[
v_y = 0
\]

Using \(v_y^2 = u_y^2 - 2gH\), with \(u_y = u\sin\theta\), gives:

\[
\boxed{H = \frac{u^2\sin^2\theta}{2g}}
\]

Where:
- \(u\) = initial speed (m/s)
- \(\theta\) = launch angle above the horizontal
- \(g\) = gravitational acceleration (m/s²)
- \(H\) = maximum rise above the launch point (m)

### Worked example

A ball is launched at \(20\ \text{m/s}\) at \(30^\circ\):

\[
H = \frac{20^2\sin^2 30^\circ}{2(9.8)}
  = \frac{100}{19.6}
  \approx 5.10\ \text{m}
\]

Its maximum height is approximately **5.10 metres above its launch point**.

### What happens at the highest point?

- Vertical velocity is zero for an instant.
- Horizontal velocity is still \(u\cos\theta\) (if air resistance is negligible).
- Gravitational acceleration is **still \(g\) downward**. The projectile does not become weightless or stop accelerating.`,
  },
  {
    id: 'horizontal-range',
    title: 'Horizontal Range of a Projectile',
    keywords: [
      'horizontal range', 'range of a projectile', 'range of projectile',
      'how far projectile travels horizontally',
      'horizontal distance travelled by projectile',
      'effect of launch angle on horizontal range',
      'increasing launch angle affect horizontal range',
      'projectile landing distance',
    ],
    answer: String.raw`## Horizontal Range of a Projectile

The **horizontal range** is the horizontal distance between the launch point and the landing point.

For negligible air resistance and **equal launch and landing heights**, the range is:

\[
\boxed{R = \frac{u^2\sin(2\theta)}{g}}
\]

Where:
- \(u\) = initial speed (m/s)
- \(\theta\) = launch angle above the horizontal
- \(g\) = gravitational acceleration (m/s²)
- \(R\) = horizontal range (m)

### Worked example

A ball is launched at \(20\ \text{m/s}\) at \(30^\circ\):

\[
R = \frac{20^2\sin(60^\circ)}{9.8}
  \approx 35.35\ \text{m}
\]

Its horizontal range is approximately **35.35 metres**.

### How does the launch angle affect range?

For a fixed launch speed on level ground, the ideal range is greatest at \(45^\circ\). Complementary angles such as \(30^\circ\) and \(60^\circ\) give the same range under these assumptions.

If the projectile lands at a different height, first find its positive flight time from the vertical-motion equation, then use:

\[
R = u\cos\theta \times T
\]

These range relationships assume air resistance is negligible.`,
  },
] as const;

const MINIMUM_MATCH_SCORE = 6.7;
const BLOCKED_FAILURE_CODES = new Set([
  'AUTHENTICATION_REQUIRED',
  'BUDGET_EXCEEDED',
  'FORBIDDEN',
  'INVALID_REQUEST',
  'MEMORY_UNAVAILABLE',
  'PERSISTENCE_UNAVAILABLE',
  'PROVIDER_AUTH_FAILED',
  'RATE_LIMITED',
  'REQUEST_CANCELLED',
]);

/** Normalize punctuation, case, Unicode variants, and possessives for matching. */
export function normalizeQuestion(value: string): string {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/['’]s\b/gu, '')
    .replace(/['’]/gu, '')
    .replace(/[^a-z0-9\s]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function phraseScore(question: string, phrase: string): number {
  const phraseIndex = question.indexOf(phrase);
  if (phraseIndex < 0) return 0;

  const before = phraseIndex === 0 ? '' : question[phraseIndex - 1];
  const afterIndex = phraseIndex + phrase.length;
  const after = afterIndex >= question.length ? '' : question[afterIndex];
  if ((before && /[a-z0-9]/u.test(before)) || (after && /[a-z0-9]/u.test(after))) return 0;

  const wordCount = phrase.split(' ').length;
  const specificity = 6 + Math.min(3, wordCount - 1) * 0.8;
  return specificity + (question === phrase ? 2.2 : 0);
}

/**
 * Match only explicit, reasonably specific topic phrases. Broad single words
 * such as "force", "height", or "projectile" intentionally never qualify.
 */
export function getPresentationFallback(question: string): PresentationAnswer | null {
  const normalized = normalizeQuestion(question);
  if (normalized.length < 4) return null;

  const ranked = PRESENTATION_ANSWERS.map((item) => {
    const phrases = new Set([normalizeQuestion(item.title), ...item.keywords.map(normalizeQuestion)]);
    const scores = [...phrases]
      .map((phrase) => phraseScore(normalized, phrase))
      .filter((score) => score > 0)
      .sort((left, right) => right - left);
    if (scores.length === 0) return { item, score: 0 };
    const corroboration = Math.min(0.8, (scores.length - 1) * 0.25);
    return { item, score: scores[0] + corroboration };
  }).sort((left, right) => right.score - left.score);

  const best = ranked[0];
  const runnerUp = ranked[1];
  if (!best || best.score < MINIMUM_MATCH_SCORE) return null;
  if (runnerUp && best.score - runnerUp.score < 0.8) return null;
  return best.item;
}

/**
 * Keep static teaching content from masking auth, quota, validation, or
 * persistence failures. A fallback is considered only after /api/lesson ran.
 */
export function getPresentationFallbackForFailure(
  question: string,
  state: PresentationFallbackState,
  failure: PresentationFallbackFailure = {},
): PresentationAnswer | null {
  if (state !== 'live-failure') return null;

  const status = failure.status;
  if (typeof status === 'number' && status >= 400 && status < 500 && status !== 408) {
    return null;
  }

  const code = failure.code?.toUpperCase();
  if (code && BLOCKED_FAILURE_CODES.has(code)) return null;

  const message = failure.message?.toLowerCase() ?? '';
  if (
    message.includes('sign in')
    || message.includes('unauthorized')
    || message.includes('not authorized')
    || message.includes('permission')
    || message.includes('forbidden')
    || message.includes('cross-origin')
    || message.includes('quota')
    || message.includes('limit has been reached')
    || message.includes('rate limit')
  ) {
    return null;
  }

  return getPresentationFallback(question);
}
