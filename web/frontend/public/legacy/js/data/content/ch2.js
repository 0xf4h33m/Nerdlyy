/* Nerdlyy lesson content — Chapter 2: Force and Motion.
   One entry per topic id of module 'force-motion' in curriculum.js. */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* --------------------------------------------------------------- 2.1 ---- */
  N.content['scalars-vectors'] = {
    intro: [
      'Some questions in physics are answered with a single number, and others are not. "How hot is it?" needs one number. "Which way is the wind blowing?" needs a number <em>and</em> an arrow. This split — scalars versus vectors — is the first decision you make every time you add, subtract or compare physical quantities, and getting it wrong quietly corrupts everything that follows.',
      'Here is the trap in one sentence: walk 3 m, then 4 m, and you can end up anywhere from 1 m to 7 m from where you started. Which of those distances is real depends entirely on the directions involved. This lesson builds the vocabulary and the head-to-tail rule that turns direction-aware addition into a drawing you can check by eye.'
    ],
    sections: [
      {
        heading: 'Scalars: a number and a unit, nothing else',
        body: [
          'A <strong>scalar</strong> is fully specified by a magnitude — a number with a unit. Mass (5 kg), time (12 s), temperature (37 °C), energy (200 J) and speed (60 km/h) are all scalars. If a body has mass 5 kg and another has mass 3 kg, the combined mass is unambiguously 5 + 3 = 8 kg.',
          'Scalars combine with ordinary arithmetic: addition, subtraction, multiplication. That is precisely why they are easy — and why students reach for scalar arithmetic in situations where it is simply wrong. No direction is hiding inside a scalar, so no direction can come out of adding them.'
        ]
      },
      {
        heading: 'Vectors: magnitude plus direction',
        body: [
          'A <strong>vector</strong> needs a magnitude <em>and</em> a direction before it is fully known: displacement, velocity, acceleration, force and momentum are the classic five of mechanics. Two forces of 10 N each are equal only if they also point the same way; a 10 N push east and a 10 N push north are different physical situations.',
          'In writing we mark vectors with an arrow overhead or bold type (A), and the magnitude — a positive scalar — as |A| or simply A. Direction can be given in words ("due east"), as a bearing, or as an angle measured from a reference axis: "25 m at 40° above the horizontal" is a complete vector statement.'
        ]
      },
      {
        heading: 'Adding vectors graphically: the head-to-tail rule',
        body: [
          'To add vectors, draw the first arrow, then start the second arrow at the head of the first, and continue likewise for any further vectors. The <strong>resultant</strong> is the single arrow drawn from the tail of the first to the head of the last. The order in which you chain them does not matter — the resultant is always the same.',
          'The special cases fall out of the same picture. Adding a vector to its own negative gives the <strong>zero vector</strong> (there is one, and it has no direction). Adding two parallel vectors gives a magnitude equal to the plain sum; adding two anti-parallel (opposite) vectors gives a difference. Everything else lies in between — which is exactly the 3 m then 4 m story from the introduction.'
        ]
      },
      {
        heading: 'Perpendicular vectors: the 3-4-5 shortcut',
        body: [
          'When two vectors are at right angles, the resultant magnitude comes from Pythagoras. With components A and B perpendicular, <strong>R = √(A² + B²)</strong> and the direction is <strong>θ = tan<sup>−1</sup>(B/A)</strong> measured from the first vector. A boat rowed at 3 m/s east across a river flowing at 4 m/s north has velocity 5 m/s at 53° north of east — the numbers your hand can verify: √(9 + 16) = 5 and tan<sup>−1</sup>(4/3) = 53.1°.',
          'Notice what the arithmetic is telling you: 3 + 4 = 5 only because the directions are perpendicular. Same-direction travel would give 7 m/s, and opposite directions would give 1 m/s — the two extremes of the range. Perpendicular case sits in between, at the geometric mean of nothing in particular, but always computable from the right triangle.'
        ]
      },
      {
        heading: 'Why scalar addition of magnitudes fails',
        body: [
          'The magnitude of a sum is not the sum of the magnitudes unless all vectors point the same way. This is the single most common computational error in early mechanics. Distance travelled adds like a scalar (an odometer does not care about direction), but displacement — the straight start-to-finish arrow — adds like a vector.',
          'A useful discipline: whenever you see two vector magnitudes being added with a plain "+", stop and ask about the angle between them. The interactive experiment below makes this concrete: drag two or three vectors, watch the head-to-tail construction, and see the resultant snap to a different length for every direction you try, with the component arithmetic shown alongside so the picture and the numbers always agree.'
        ]
      }
    ],
    workedExample: {
      problem: 'A student walks 8 m east, then 6 m north. Find the distance travelled and the magnitude and direction of the displacement.',
      solution: [
        'Step 1 — distance (scalar): the odometer adds the legs: 8 m + 6 m = 14 m.',
        'Step 2 — displacement (vector): the legs are perpendicular, so R = √(8² + 6²) = √100 = 10 m.',
        'Step 3 — direction: θ = tan<sup>−1</sup>(6/8) = 36.9° north of east.',
        'Answer: distance = 14 m; displacement = 10 m at 36.9° north of east. Reasonableness check: the displacement (10 m) is less than the distance (14 m) and at most the plain sum (14 m) — always true.'
      ]
    },
    keyPoints: [
      'Scalars (mass, time, temperature, energy, speed) need only a magnitude; vectors (displacement, velocity, acceleration, force, momentum) need magnitude and direction.',
      'Add vectors head-to-tail; the resultant runs from the first tail to the last head, independent of order.',
      'Perpendicular pair: R = √(A² + B²) with θ = tan<sup>−1</sup>(B/A) — the 3-4-5 triangle gives 5 at 53.1°.',
      'Adding magnitudes with plain arithmetic is only valid for parallel vectors; 3 m then 4 m can leave you 1 m to 7 m from the start.',
      'Distance adds like a scalar; displacement adds like a vector — the two agree only for straight-line motion without reversals.'
    ],
    misconceptions: [
      { wrong: 'The resultant of two vectors is always bigger than each of them.', right: 'Not true: two opposite vectors can give a resultant smaller than either, even zero. The resultant is largest (plain sum) only when they are parallel.' },
      { wrong: 'The magnitude of A + B is |A| + |B| with the directions "averaged".', right: 'Magnitudes never add that way unless the vectors are parallel; the angle matters through the full vector triangle (or components).' },
      { wrong: 'Speed and velocity are two words for the same thing.', right: 'Speed is a scalar (how fast); velocity is a vector (how fast, which way). A lap of a 400 m track in 50 s has average speed 8 m/s but average velocity zero.' }
    ],
    checks: [
      {
        q: 'A boat heads east across a river at 3 m/s while the current flows north at 4 m/s. The magnitude of the resultant velocity is:',
        options: ['7 m/s', '5 m/s', '1 m/s', '3.5 m/s'],
        answer: 1,
        why: 'The velocities are perpendicular: R = √(3² + 4²) = 5 m/s, directed at tan<sup>−1</sup>(4/3) = 53° north of east. Plain addition (7 m/s) would only apply if they pointed the same way.'
      },
      {
        q: 'Which of these is NOT a vector quantity?',
        options: ['Displacement', 'Force', 'Temperature', 'Acceleration'],
        answer: 2,
        why: 'Temperature is fully specified by a number ("25 °C") — there is no direction attached. Displacement, force and acceleration all require a direction to be complete.'
      },
      {
        q: 'You add a vector of magnitude 3 to one of magnitude 4. The magnitude of the resultant can be:',
        options: ['exactly 8', 'exactly 0', 'exactly 5', 'exactly 12'],
        answer: 2,
        why: 'The resultant lies between |4 − 3| = 1 and 4 + 3 = 7, so 5 (the perpendicular case) is possible; 8 and 12 are outside the range, and 0 would need equal magnitudes.'
      }
    ],
    faq: [
      { q: 'Can the resultant of two vectors ever be zero?', a: 'Yes — when they are equal in magnitude and opposite in direction. That is just another way of saying A + (−A) = 0, the zero vector, which has magnitude 0 and no defined direction.' },
      { q: 'Do I need to draw to scale?', a: 'For answers computed by components, no — a rough sketch is for orientation. But sketching approximately is still worth it: a drawing that is wildly off (resultant pointing the wrong way) instantly flags a sign error in your arithmetic.' }
    ]
  };

  /* --------------------------------------------------------------- 2.2 ---- */
  N.content['vector-components'] = {
    intro: [
      'Drawing three vectors head-to-tail is fine; drawing thirty is hopeless. Physics needed a way to turn vector geometry into ordinary arithmetic that a spreadsheet — or a nervous student in an exam hall — can do without a protractor. That way is <strong>resolution into components</strong>: replace each vector by its shadows on two perpendicular axes, add the shadows as plain numbers, and rebuild the resultant at the end.',
      'The method powers almost every later chapter of this course. Forces on an inclined plane, projectile motion, fields in Chapter 9, even the trigonometry of waves — all of it begins by asking: how much of this vector points along x, and how much along y?'
    ],
    sections: [
      {
        heading: 'The idea: shadows on the axes',
        body: [
          'Given a vector A of magnitude A making an angle θ with the +x axis, its <strong>components</strong> are the signed lengths of its shadows on the axes: <strong>A<sub>x</sub> = A cos θ</strong> and <strong>A<sub>y</sub> = A sin θ</strong>. The vector is the hypotenuse of its own right triangle; the components are the two legs. A 10 N force at 37° above the horizontal is, to two significant figures, 8.0 N horizontally and 6.0 N vertically — 10 cos 37° = 8.0 and 10 sin 37° = 6.0.',
          'The caveat that decides correctness: θ must be the angle from the axis you are projecting onto. If a problem quotes the angle from the vertical, the roles of sine and cosine swap. Always sketch the triangle before substituting — the sketch, not memory, tells you which function belongs to which component.'
        ]
      },
      {
        heading: 'Signs, quadrants and magnitudes',
        body: [
          'Components are signed numbers, so they carry direction information for you. A vector at 150° has A<sub>x</sub> = A cos 150°, which is negative — the x-shadow points west while the y-shadow still points north. The magnitude A itself is always positive; direction is the components\u2019 job.',
          'Watch the quadrant when rebuilding directions: tan<sup>−1</sup>(A<sub>y</sub>/A<sub>x</sub>) only returns angles between −90° and +90°. If A<sub>x</sub> is negative, add 180° to place the vector in the correct quadrant. The pair (−3, 4) points at 126.9°, not 53.1°, even though the ratio of the numbers is the same.'
        ]
      },
      {
        heading: 'Rebuilding a vector from its components',
        body: [
          'The reverse trip uses the same triangle: <strong>A = √(A<sub>x</sub>² + A<sub>y</sub>²)</strong> and <strong>θ = tan<sup>−1</sup>(A<sub>y</sub>/A<sub>x</sub>)</strong> (with the quadrant check just described). Components (8, 6) rebuild to magnitude 10 at 36.9° — the 6-8-10 triangle again. Nothing new is happening; you are just walking around the same right triangle in the other direction.',
          'This round trip is why components are trustworthy: resolve, do arithmetic, rebuild, and the answer is exactly the vector you would have obtained from careful drawing — but without any drawing skill at all.'
        ]
      },
      {
        heading: 'Adding any number of vectors by components',
        body: [
          'Here is the payoff. To add vectors A, B, C, …: resolve every one of them onto the same pair of axes; add all the x-components (ordinary numbers) to get R<sub>x</sub>; add all the y-components to get R<sub>y</sub>; rebuild R from (R<sub>x</sub>, R<sub>y</sub>). Three vectors, thirty vectors — the recipe does not grow harder, only longer.',
          'As a quick example: (3, −2) + (−1, 6) + (2, 2) = (4, 6), a resultant of magnitude √52 ≈ 7.2 at 56.3°. Each step is arithmetic you could do in a table — which is exactly what the interactive experiment below displays, live, as you drag the vectors around.'
        ]
      },
      {
        heading: 'Choosing axes wisely',
        body: [
          'You are free to orient the axes however the problem deserves — the physics never changes, only the bookkeeping. The classic case is the inclined plane: tilt the x-axis along the slope and the y-axis perpendicular to it, and the weight\u2019s components become famous — <em>mg</em> sin θ along the slope (the part that pulls the block downhill) and <em>mg</em> cos θ into the surface (the part that sets the normal force).',
          'A good rule: align one axis with the expected motion or with the most awkward force. Fewer components are non-zero, fewer terms appear in Newton\u2019s second law, and fewer sign mistakes reach your final answer.'
        ]
      }
    ],
    workedExample: {
      problem: 'A force of 10 N acts at 37° above the horizontal. (a) Resolve it into components. (b) Add to it a second force of 6 N pointing due west, and find the resultant.',
      solution: [
        'Step 1 — resolve the first force: F<sub>1x</sub> = 10 cos 37° = 8.0 N, F<sub>1y</sub> = 10 sin 37° = 6.0 N.',
        'Step 2 — components of the second force: F<sub>2x</sub> = −6.0 N (west is the −x direction), F<sub>2y</sub> = 0.',
        'Step 3 — add component-wise: R<sub>x</sub> = 8.0 − 6.0 = 2.0 N, R<sub>y</sub> = 6.0 + 0 = 6.0 N.',
        'Step 4 — rebuild: R = √(2² + 6²) = √40 = 6.3 N at θ = tan<sup>−1</sup>(6/2) = 71.6° above the +x axis.',
        'Answer: (8.0 N, 6.0 N); resultant 6.3 N at 71.6°. Reasonableness check: the resultant is smaller than 10 N — the westward pull partially cancelled the eastward component, exactly as components should behave.'
      ]
    },
    keyPoints: [
      'A<sub>x</sub> = A cos θ and A<sub>y</sub> = A sin θ, with θ measured from the axis you project onto — sketch first.',
      'Components are signed; their signs encode direction, so quadrant care matters when rebuilding.',
      'Rebuild with A = √(A<sub>x</sub>² + A<sub>y</sub>²) and θ = tan<sup>−1</sup>(A<sub>y</sub>/A<sub>x</sub>), adding 180° when A<sub>x</sub> is negative.',
      'Component addition: sum all x\u2019s, sum all y\u2019s, then rebuild — works for any number of vectors.',
      'Axes are a choice: tilt them along an incline and weight splits into <em>mg</em> sin θ (along) and <em>mg</em> cos θ (perpendicular).'
    ],
    misconceptions: [
      { wrong: 'The x-component is always the cosine one, no matter which angle the problem gives.', right: 'It is cosine only when θ is measured from the x-axis. Given the angle from the y-axis (or from the vertical), sine and cosine swap — the sketch decides, not memory.' },
      { wrong: 'A component is itself a vector.', right: 'A<sub>x</sub> and A<sub>y</sub> are signed scalars along fixed axes. They behave like vectors only in the loose sense of carrying a sign; the actual vector is the pair together with the axes.' },
      { wrong: 'Components depend only on the vector.', right: 'They depend on the vector <em>and</em> the chosen axes. Rotate the axes and every component changes, while the vector itself — the physical thing — does not.' }
    ],
    checks: [
      {
        q: 'A 20 N force is directed 30° from the vertical. Its horizontal component is:',
        options: ['20 cos 30° = 17.3 N', '20 sin 30° = 10 N', '20 tan 30° = 11.5 N', '20 N'],
        answer: 1,
        why: '30° from the vertical means 60° from the horizontal, so the horizontal component is 20 cos 60° = 20 sin 30° = 10 N. Angles quoted from the vertical hand the sine to the horizontal component.'
      },
      {
        q: 'A vector has components (−3, 4). Its magnitude and direction are:',
        options: ['7 at 53° ', '5 at 127°', '5 at 53°', '1 at −53°'],
        answer: 1,
        why: 'Magnitude √(9 + 16) = 5. The x-component is negative and y positive, so the vector sits in the second quadrant: θ = 180° − tan<sup>−1</sup>(4/3) = 127°.'
      },
      {
        q: 'Why resolve vectors into components before adding?',
        options: [
          'It makes the resultant larger',
          'It turns vector addition into ordinary signed-number addition along each axis',
          'It removes the need to know the magnitudes',
          'It is required by Newton\u2019s laws'
        ],
        answer: 1,
        why: 'Components are just numbers: add all x\u2019s, add all y\u2019s, rebuild once at the end. No protractor, no scale drawing — and it scales to any number of vectors.'
      }
    ],
    faq: [
      { q: 'Can a component be bigger than the vector itself?', a: 'No — each component is a leg of the right triangle whose hypotenuse is the vector, so |A<sub>x</sub>| ≤ A and |A<sub>y</sub>| ≤ A always. If your component exceeds the magnitude, you have swapped sine and cosine somewhere.' },
      { q: 'Do I have to use horizontal and vertical axes?', a: 'No. For an object on a slope, axes along and perpendicular to the slope usually make the algebra cleaner — the weight then splits into mg sin θ and mg cos θ instead of the normal force splitting into awkward pieces.' }
    ]
  };

  /* --------------------------------------------------------------- 2.3 ---- */
  N.content['vector-products'] = {
    intro: [
      'One arrow times another arrow — but which multiplication? Physics uses two, and they answer different questions. The <strong>dot product</strong> asks "how much of A points along B?" and returns a plain number. The <strong>cross product</strong> asks "how much turning does A acting at B produce?" and returns a new vector perpendicular to both.',
      'Both look abstract on first meeting, then quietly take over the syllabus. Work is a dot product, W = F·d. Torque is a cross product, τ = r × F. So is the magnetic force on a moving charge. Learning the two multiplications now, in two dimensions where you can draw them, is an investment every later chapter collects on.'
    ],
    sections: [
      {
        heading: 'The scalar (dot) product',
        body: [
          'The dot product of A and B is defined geometrically as <strong>A·B = A B cos θ</strong>, where θ is the angle between the vectors placed tail-to-tail. In components it is the pleasantly concrete <strong>A<sub>x</sub>B<sub>x</sub> + A<sub>y</sub>B<sub>y</sub></strong>. Both forms give the same scalar — a single number carrying the unit product (N·m, m²/s², whatever the quantities are).',
          'The sign of the result is its message. θ acute: positive — the vectors partially agree. θ = 90°: zero — perpendicular vectors have no overlap at all. θ obtuse: negative — they oppose. A·B = A B happens only for identical directions, when cos θ = 1.'
        ]
      },
      {
        heading: 'Work: the dot product at work',
        body: [
          'The flagship application is mechanical work: <strong>W = F·d</strong>. Only the force component along the displacement transfers energy. Pull a sled with a rope at an angle and only F cos θ does useful work; the perpendicular part merely tries to lift the sled, moving nothing.',
          'The perpendicular case deserves a line of its own: carrying a 10 kg box horizontally at constant speed, you do <em>zero</em> work on it, because your upward force and the horizontal displacement are perpendicular. The box\u2019s energy does not change — which is exactly what the dot product computes: W = (98 N)·(d)·cos 90° = 0 J.'
        ]
      },
      {
        heading: 'The vector (cross) product and the right-hand rule',
        body: [
          'The cross product magnitude is <strong>|A × B| = A B sin θ</strong> — zero for parallel vectors, maximal (A B) for perpendicular ones. Its direction is perpendicular to the plane of A and B, fixed by the <strong>right-hand rule</strong>: point the fingers of your right hand along A, curl them toward B, and your thumb gives the direction of A × B.',
          'Two consequences follow instantly. Reverse the order and the direction flips: <strong>A × B = −B × A</strong> — the cross product is anti-commutative, and getting the order wrong is the classic sign error. Geometrically, |A × B| is the <strong>area of the parallelogram</strong> spanned by the two vectors, which is why it vanishes when they are parallel: a collapsed parallelogram has no area.'
        ]
      },
      {
        heading: 'Perpendicular and parallel tests',
        body: [
          'The two products give clean orthogonality tests. <strong>A·B = 0 means A and B are perpendicular</strong> (for non-zero vectors) — no angle computation needed. Symmetrically, <strong>A × B = 0 means they are parallel</strong>. In components, A·B = A<sub>x</sub>B<sub>x</sub> + A<sub>y</sub>B<sub>y</sub> and the z-component of the cross product is A<sub>x</sub>B<sub>y</sub> − A<sub>y</sub>B<sub>x</sub>, so both tests are one line of arithmetic each.',
          'Example: A = (2, 3) and B = (4, 1) give A·B = 8 + 3 = 11 (acute angle, partially aligned) while A<sub>x</sub>B<sub>y</sub> − A<sub>y</sub>B<sub>x</sub> = 2 − 12 = −10, so |A × B| = 10 and the direction is <em>into</em> the page — curl from A toward B and the thumb points away from you.'
        ]
      },
      {
        heading: 'Where the cross product is heading',
        body: [
          'Torque, the turning effect of a force, is τ = r × F: only the force component perpendicular to the wrench\u2019s handle turns the bolt, and the cross product builds the sign (clockwise or anticlockwise) into the mathematics. When a door refuses to open, you instinctively maximize sin θ by pushing perpendicular to the door — you are maximizing a cross product.',
          'In Chapter 10, the magnetic force on a moving charge is F = q v × B. The reason charged particles spiral around field lines instead of along them is written into that product: a force always perpendicular to the velocity can bend a path but never change the speed. Two chapters of physics, one piece of arithmetic — worth learning properly now.'
        ]
      }
    ],
    workedExample: {
      problem: 'A force A = (2, 3) N acts while a body moves with displacement B = (4, 1) m. Find A·B (the work done), |A × B|, the angle between the vectors, and the direction of A × B.',
      solution: [
        'Step 1 — dot product: A·B = A<sub>x</sub>B<sub>x</sub> + A<sub>y</sub>B<sub>y</sub> = 2×4 + 3×1 = 11 N·m = 11 J.',
        'Step 2 — cross product z-component: A<sub>x</sub>B<sub>y</sub> − A<sub>y</sub>B<sub>x</sub> = 2×1 − 3×4 = −10 N·m, so |A × B| = 10 N·m pointing into the page.',
        'Step 3 — magnitudes: |A| = √(4 + 9) = 3.61 N, |B| = √(16 + 1) = 4.12 m, so |A||B| = 14.87.',
        'Step 4 — angle: cos θ = 11/14.87 = 0.740, giving θ = 42.3° (check: sin 42.3° = 0.673 and 0.673 × 14.87 = 10 ✓).',
        'Answer: W = 11 J; |A × B| = 10 N·m into the page; θ = 42.3°. The two products together are consistent: cos²θ + sin²θ = (11/14.87)² + (10/14.87)² = 1.'
      ]
    },
    keyPoints: [
      'A·B = A B cos θ = A<sub>x</sub>B<sub>x</sub> + A<sub>y</sub>B<sub>y</sub> — a scalar; positive for acute angles, zero at 90°, negative for obtuse.',
      '|A × B| = A B sin θ — a vector perpendicular to both, direction by the right-hand rule; anti-commutative: A × B = −B × A.',
      'A·B = 0 ⇔ perpendicular (non-zero vectors); A × B = 0 ⇔ parallel.',
      'Work is a dot product: W = F·d, so a force perpendicular to the motion does zero work.',
      '|A × B| is the area of the parallelogram spanned by A and B — the geometric meaning to remember.'
    ],
    misconceptions: [
      { wrong: 'The dot product of two vectors is a vector.', right: 'It is a scalar — a signed number. The cos θ in the definition collapses all direction information into one value, which is exactly why it is useful for testing alignment.' },
      { wrong: 'A big dot product means a big cross product too.', right: 'They compete: the dot product is maximal when the vectors are parallel, the cross product when they are perpendicular. Perpendicular vectors have A·B = 0 but |A × B| = A B.' },
      { wrong: 'A × B = B × A.', right: 'Reversing the order reverses the direction: A × B = −B × A. The right-hand rule makes you curl the opposite way, so the thumb flips. Order matters — always.' }
    ],
    checks: [
      {
        q: 'A force of 5 N displaces a body 4 m in a direction 60° from the force. The work done is:',
        options: ['20 J', '10 J', '17.3 J', '0 J'],
        answer: 1,
        why: 'W = F·d = F d cos θ = 5 × 4 × cos 60° = 10 J. Only the force component along the displacement (5 cos 60° = 2.5 N) transfers energy.'
      },
      {
        q: 'Two non-zero vectors are perpendicular. Which statement is true?',
        options: ['A·B = 0 and |A × B| = A B', 'A·B = A B and |A × B| = 0', 'Both products are zero', 'A·B = A B and |A × B| = A B'],
        answer: 0,
        why: 'Perpendicular: cos 90° = 0 kills the dot product, sin 90° = 1 maximizes the cross product. The two products are complementary in exactly this way.'
      },
      {
        q: 'A = (2, 3) and B = (4, 1). The value of A·B is:',
        options: ['11', '−10', '10', '14'],
        answer: 0,
        why: 'A·B = A<sub>x</sub>B<sub>x</sub> + A<sub>y</sub>B<sub>y</sub> = 2×4 + 3×1 = 11. (−10 is the z-component of the cross product — the two products are different animals.)'
      }
    ],
    faq: [
      { q: 'Why do we need two multiplications for vectors?', a: 'Because physics asks two different questions. "How aligned?" (work, flux through a surface) wants a scalar answer — the dot product. "How much turning or sideways push?" (torque, magnetic force) wants a direction perpendicular to the plane — the cross product.' },
      { q: 'How do I remember which product has cos and which has sin?', a: 'Dot = cos: aligned vectors maximize it (cos 0° = 1), and alignment is what a dot product measures. Cross = sin: perpendicular vectors maximize it (sin 90° = 1), and perpendicularity is what a cross product measures.' }
    ]
  };

  /* --------------------------------------------------------------- 2.4 ---- */
  N.content['kinematics-quantities'] = {
    intro: [
      'Four words dominate every discussion of motion — distance, displacement, speed, velocity — and half the errors in early mechanics come from using them interchangeably. The fix is not memorizing definitions but seeing them act: a person walking a path while an odometer and a straight arrow keep separate, honest books.',
      'This topic builds those four quantities precisely, then adds the fifth that changes everything: acceleration, the rate at which velocity itself changes. Along the way it settles the classic confusions — why a lap has zero displacement, why average speed and average velocity can differ enormously, and why "deceleration" is a dangerous word.'
    ],
    sections: [
      {
        heading: 'Position, frame of reference, displacement',
        body: [
          'Motion only means something relative to a chosen <strong>frame of reference</strong>: position x is measured from an agreed origin along an agreed axis. <strong>Displacement</strong> is the change in position, Δx = x<sub>2</sub> − x<sub>1</sub>, and it is a vector — 5 m east and 5 m west are different displacements even though both have magnitude 5 m.',
          '<strong>Distance</strong> is the other bookkeeper: the total path length travelled, a scalar, like an odometer. One lap of a 400 m track: distance 400 m, displacement zero — you ended where you began. Distance is never less than the magnitude of displacement, and they are equal only for straight-line motion with no reversals.'
        ]
      },
      {
        heading: 'Average speed versus average velocity',
        body: [
          'Average speed is total distance over total time: a scalar, always positive. Average velocity is displacement over time: a vector, perfectly happy to be zero or negative. For the 400 m lap run in 50 s: average speed 8 m/s, average velocity 0 m/s. Both statements are correct — they simply measure different things.',
          'A useful inequality to internalize: average speed is always at least the magnitude of average velocity, because the traveller cannot beat the straight-line crow-flight path in total length. The two agree only when the path is a straight line walked one way.'
        ]
      },
      {
        heading: 'Instantaneous values: shrinking the interval',
        body: [
          'The <strong>instantaneous velocity</strong> is what the average becomes as the time interval shrinks to nothing — in graph language, the slope of the position–time curve at that instant. Your speedometer reads instantaneous speed; a GPS app computing "average 42 km/h" over a whole trip is doing the other thing.',
          'Instantaneous speed is simply the magnitude of instantaneous velocity. The distinction that mattered for averages (scalar versus vector) collapses at an instant to a single non-negative number — which is why the word "velocity" alone, in careful usage, always carries its direction along.'
        ]
      },
      {
        heading: 'Acceleration: the rate of change of velocity',
        body: [
          '<strong>Acceleration</strong> is a = Δv/Δt: how quickly velocity changes, in m/s². The change can be in magnitude, in direction, or both — a car rounding a bend at a steady 60 km/h is accelerating, because its velocity vector is turning. This surprises students every year, and it is why circular motion (Chapter 3) is full of accelerations despite constant speed.',
          'Signs need care. With rightward taken positive, a velocity of +4 m/s with acceleration −2 m/s² means slowing down; a velocity of −4 m/s with the same −2 m/s² means speeding up (in the negative direction). "Negative acceleration" does not automatically mean deceleration — it means the acceleration points in the −x direction, and whether that is braking or launching depends on which way you are currently moving.'
        ]
      },
      {
        heading: 'Reading the four quantities from one walk',
        body: [
          'The interactive experiment below stages the definitions as a walk on a grid. Legs add their lengths to the odometer; the displacement arrow stretches from the origin to wherever the walker is; the clock divides each book into an average. Walk east then north and watch distance and displacement disagree; retrace your steps and watch displacement collapse while distance keeps climbing.',
          'The numbers the lab shows are computed from exactly the definitions above — distance = Σ|leg|, displacement = Σ(leg vector), average speed = distance/t, average velocity = displacement/t — so any number you doubt can be checked with a pencil in one line.'
        ]
      }
    ],
    workedExample: {
      problem: 'A jogger runs 3 m east in 3 s, then 4 m north in 4 s. Find the distance travelled, the displacement, the average speed and the average velocity.',
      solution: [
        'Step 1 — distance: 3 m + 4 m = 7 m (odometer addition, directions irrelevant).',
        'Step 2 — displacement: perpendicular legs, so |Δx| = √(3² + 4²) = 5 m at 53.1° north of east.',
        'Step 3 — average speed: distance / time = 7 m / 7 s = 1 m/s.',
        'Step 4 — average velocity: displacement / time = 5 m / 7 s = 0.71 m/s, direction 53.1° north of east.',
        'Answer: distance 7 m, displacement 5 m at 53.1°; average speed 1 m/s, average velocity 0.71 m/s at 53.1°. Reasonableness check: speed (1 m/s) exceeds the velocity magnitude (0.71 m/s), as it must.'
      ]
    },
    keyPoints: [
      'Distance = total path length (scalar, odometer); displacement = x<sub>2</sub> − x<sub>1</sub> (vector, straight start to finish).',
      'Average speed = distance/t; average velocity = displacement/t — a closed lap makes the second zero while the first stays positive.',
      'Average speed ≥ |average velocity| always; equal only for one-way straight-line motion.',
      'Instantaneous velocity is the slope of the position–time graph; instantaneous speed is its magnitude.',
      'Acceleration a = Δv/Δt covers changes of speed <em>or</em> direction; its sign alone does not tell you "slowing" — compare it with the sign of v.'
    ],
    misconceptions: [
      { wrong: 'Displacement is just a fancier word for distance.', right: 'They coincide only for straight, unreversed motion. Around any closed path distance is the full path length while displacement is exactly zero.' },
      { wrong: 'Average velocity is the average of the speeds along the way.', right: 'It is displacement divided by total time. Travelling out at 30 km/h and back at 60 km/h gives average speed 40 km/h but average velocity zero.' },
      { wrong: 'Negative acceleration always means slowing down.', right: 'It means the acceleration points in the −x direction. If velocity is also negative, the body speeds up. Braking happens when a and v have opposite signs.' }
    ],
    checks: [
      {
        q: 'A car completes one full lap of a circular track of circumference 800 m in 40 s. Its average speed and average velocity are:',
        options: ['20 m/s and 20 m/s', '20 m/s and 0 m/s', '0 m/s and 20 m/s', '0 m/s and 0 m/s'],
        answer: 1,
        why: 'Average speed = 800 m / 40 s = 20 m/s. The displacement for a closed loop is zero, so the average velocity is 0 m/s — direction cancelled itself out.'
      },
      {
        q: 'A body moves with velocity −6 m/s and acceleration −2 m/s². It is:',
        options: ['slowing down', 'speeding up in the negative direction', 'at rest', 'moving at constant speed'],
        answer: 1,
        why: 'Velocity and acceleration share the same sign, so the speed grows: |v| increases from 6 m/s. Braking requires opposite signs of v and a.'
      },
      {
        q: 'Which quantity can never be negative?',
        options: ['Velocity', 'Displacement', 'Acceleration', 'Distance'],
        answer: 3,
        why: 'Distance is a path length — an odometer reading — with no direction attached. The other three are signed along the chosen axis.'
      }
    ],
    faq: [
      { q: 'Can average velocity be zero while average speed is large?', a: 'Yes — any round trip does it: displacement zero, distance twice the one-way path. This is the cleanest experimental proof that the two quantities are genuinely different.' },
      { q: 'Is it possible to accelerate while keeping constant speed?', a: 'Yes: any turn. Acceleration is Δv/Δt, and velocity changes when its direction changes even if its magnitude holds steady — a car on a bend, or the Moon in orbit.' }
    ]
  };

  /* --------------------------------------------------------------- 2.5 ---- */
  N.content['equations-of-motion'] = {
    intro: [
      'A surprising share of mechanics involves constant acceleration: objects braking to a stop, rockets firing steadily, anything falling near the ground. For this common case, three compact equations — the <strong>equations of motion</strong> — connect the five quantities that describe straight-line motion: displacement S, initial velocity v<sub>0</sub>, final velocity v, acceleration a and time t.',
      'The point of this lesson is not memorizing three formulas (they are on every formula sheet) but knowing where they come from, when they are legal, and how to pick the right one. Each equation silently omits exactly one of the five quantities — and that omission is the entire selection strategy.'
    ],
    sections: [
      {
        heading: 'The setup and the one condition',
        body: [
          'List the five SUVAT quantities for your problem: S (m), v<sub>0</sub> (m/s), v (m/s), a (m/s²), t (s). The equations apply <strong>only when a is constant</strong> — uniform braking, steady thrust, free fall without air resistance. If acceleration varies (a bouncing ball at impact, a car in city traffic), these formulas are the wrong tool and calculus or graphs take over.',
          'Signs carry the physics: choose one direction positive and stick to it. A ball thrown up with +y positive has v<sub>0</sub> = +20 m/s and a = −9.8 m/s² throughout — including at the top of the flight, where v passes through zero but a never takes a break.'
        ]
      },
      {
        heading: 'Where the equations come from: graphs, not magic',
        body: [
          'The first equation is the definition of acceleration rearranged: a = (v − v<sub>0</sub>)/t becomes <strong>v = v<sub>0</sub> + a t</strong>. On a velocity–time graph this is just "final height = initial height + slope × width".',
          'The second comes from area. Displacement is the area under the v–t graph: a rectangle v<sub>0</sub>t plus a triangle ½(v − v<sub>0</sub>)t = ½ a t², giving <strong>S = v<sub>0</sub> t + ½ a t²</strong>. The third, <strong>2 a S = v² − v<sub>0</sub>²</strong>, is obtained by eliminating t between the first two — which is exactly why it is the one to reach for when the problem never mentions (and never needs) the time.'
        ]
      },
      {
        heading: 'Choosing the right equation',
        body: [
          'The strategy writes itself: tick what you know and what you want; the equation you need is the one that <em>omits the quantity you neither know nor care about</em>. Want v with v<sub>0</sub>, a, t known but S unknown? Use the first. Want S with v<sub>0</sub>, v, a known but t unwanted? Use the third. This is a decision procedure, not a memory test — and it prevents the ugliest student habit, substituting into the wrong formula and "solving" for a quantity the equation does not contain.',
          'The interactive experiment below runs a rider with your chosen v<sub>0</sub> and a, displaying live measurements that satisfy all three equations simultaneously — and lets you check any one of them against the other two at any instant.'
        ]
      },
      {
        heading: 'Deceleration to rest — and the trap beyond',
        body: [
          'Braking problems are the classic application. A car at 20 m/s braking at 4 m/s² comes to rest when 0 = v<sub>0</sub>² + 2aS gives S = −v<sub>0</sub>²/2a = −400/(−8) = 50 m, at t = v<sub>0</sub>/a = 5 s. Both numbers come straight from the equations and both are worth internalizing: doubling the speed quadruples the stopping distance.',
          'Now the trap. The equations are quadratic in t and know nothing of "stopped". Continue the same motion to t = 6 s and the formula happily returns S = 48 m — the car has passed its momentary rest and is accelerating backwards. If the physical situation ends at rest (the car does not reverse into the crash), you must state that the equations describe only the braking phase. Always ask: does the math\u2019s continuation make physical sense?'
        ]
      },
      {
        heading: 'Free fall: the same equations with a = −g',
        body: [
          'Vertical motion near Earth\u2019s surface is the most important special case: constant a = −g = −9.8 m/s² (taking up as positive). Dropped from rest, a body falls h = ½ g t² and arrives at v = g t; thrown up at v<sub>0</sub>, it rises for v<sub>0</sub>/g seconds to a height v<sub>0</sub>²/2g and returns with exactly the launch speed.',
          'Nothing new is needed — the next topic develops free fall fully — but notice the economy: one sign convention plus the same three equations handle drop, throw, and catch. That economy is why the SUVAT set earns its place at the centre of introductory mechanics.'
        ]
      }
    ],
    workedExample: {
      problem: 'A train accelerates from rest at 2.0 m/s² for 5.0 s. Find its final velocity and displacement, and verify the third equation. Then a train travelling at 20 m/s brakes at 4.0 m/s²: how far does it travel before stopping?',
      solution: [
        'Step 1 — first equation: v = v<sub>0</sub> + a t = 0 + 2.0 × 5.0 = 10 m/s.',
        'Step 2 — second equation: S = v<sub>0</sub> t + ½ a t² = 0 + ½ × 2.0 × 25 = 25 m.',
        'Step 3 — third equation check: v² = v<sub>0</sub>² + 2 a S = 0 + 2 × 2.0 × 25 = 100, so v = 10 m/s ✓ (all three agree).',
        'Step 4 — braking: 0 = v<sub>0</sub>² + 2 a S → 0 = 400 + 2(−4.0)S → S = 50 m.',
        'Answer: 10 m/s and 25 m for the acceleration phase; 50 m stopping distance for the braking train (independent of mass). Reasonableness check: braking from 20 m/s at 4 m/s² takes t = 5 s, and the average speed 10 m/s × 5 s = 50 m ✓.'
      ]
    },
    keyPoints: [
      'The three equations — v = v<sub>0</sub> + a t, S = v<sub>0</sub> t + ½ a t², 2 a S = v² − v<sub>0</sub>² — are valid ONLY for constant acceleration.',
      'Pick the equation that omits the quantity you neither know nor need; each one drops exactly one of the five SUVAT variables.',
      'S is displacement (net), not path length — reversals break the identification.',
      'The equations continue mathematically past v = 0; check whether the reversal they then predict is physical for your situation.',
      'Stopping distance from speed v<sub>0</sub> with deceleration a: S = v<sub>0</sub>²/(2a) — doubling speed quadruples it.'
    ],
    misconceptions: [
      { wrong: 'The equations of motion work for any motion.', right: 'Only constant acceleration. For varying a you must split the motion into constant-a phases or use graphical/calculus methods.' },
      { wrong: 'S in S = v<sub>0</sub>t + ½at² means the distance travelled.', right: 'It is the displacement. If the body reverses (past its stopping time), the formula tracks net position, not odometer reading.' },
      { wrong: 'A heavier vehicle needs a longer stopping distance.', right: 'With the same braking acceleration, no: S = v<sub>0</sub>²/2a contains no mass. Real differences come from different brake forces or tyre grip, which change a itself.' }
    ],
    checks: [
      {
        q: 'A body starts from rest and accelerates at 2 m/s² for 5 s. Its displacement is:',
        options: ['10 m', '25 m', '50 m', '2.5 m'],
        answer: 1,
        why: 'S = ½ a t² = ½ × 2 × 5² = 25 m. (10 m is v = at — the final speed, not the distance; a classic mix-up.)'
      },
      {
        q: 'Which equation should you use when the problem gives v<sub>0</sub>, v and a, and asks for S without mentioning time?',
        options: ['v = v<sub>0</sub> + a t', 'S = v<sub>0</sub> t + ½ a t²', '2 a S = v² − v<sub>0</sub>²', 'none of them'],
        answer: 2,
        why: 'The third equation omits t exactly — that is its whole purpose. Deriving it is just eliminating t between the other two.'
      },
      {
        q: 'A car brakes to a stop from 20 m/s with a = −4 m/s², then the equations are evaluated at t = 6 s. The value S = 48 m means:',
        options: ['the car rolled backwards 2 m after stopping', 'the calculation is wrong', 'the car took 6 s to stop', 'the stopping distance was 48 m'],
        answer: 0,
        why: 'The mathematics continues past the stopping instant (t = 5 s): S(6) = 48 m is 2 m back from the maximum 50 m. Whether the reversal is physical depends on the situation — a skidding car does not normally reverse itself.'
      }
    ],
    faq: [
      { q: 'Why do we call it SUVAT?', a: 'S (displacement), U or v<sub>0</sub> (initial velocity), V (final velocity), A (acceleration), T (time) — the five quantities, and a reminder that each equation links all but one of them.' },
      { q: 'Do these equations work in free fall?', a: 'Yes — free fall without air resistance is constant acceleration, a = −g (up positive). Dropped from rest: h = ½ g t² and v = g t are just the second and first equations in disguise.' }
    ]
  };

  /* --------------------------------------------------------------- 2.6 ---- */
  N.content['motion-graphs'] = {
    intro: [
      'A graph is a motion detector you can read at a glance: where the object is, how fast, which way, and whether it is speeding up — all encoded in slopes, areas and shapes. Examiners love graph questions precisely because they test understanding instead of formula-substitution; this lesson teaches you to read all three graphs of a journey as one connected story.',
      'The three graphs — position–time, velocity–time and acceleration–time — are not independent pictures. Each one is the slope-story of the one before it and the area-story of the one after it. Once you see that chain, sketching any graph from either of the others becomes mechanical.'
    ],
    sections: [
      {
        heading: 'Position–time: the slope is the velocity',
        body: [
          'On an x–t graph, the slope of the curve at any instant is the velocity there: Δx/Δt. A straight sloping line is constant velocity; a steeper line is faster; a horizontal line means at rest; a <em>falling</em> line means motion in the −x direction. None of this is new mathematics — it is the definition of velocity drawn.',
          'Curves carry the acceleration. A graph bending upward means velocity is growing (positive acceleration, if moving in +x); bending downward means shrinking. A crest or trough — where the slope is momentarily zero — marks an instant of rest: the turnaround point of a ball thrown up is exactly the apex of its x–t parabola.'
        ]
      },
      {
        heading: 'Velocity–time: slope is acceleration, area is displacement',
        body: [
          'The v–t graph is the workhorse. Its slope is the acceleration, Δv/Δt: a straight ramp means constant a, a flat line means constant velocity (zero acceleration). Its <strong>area between the curve and the time axis is the displacement</strong> — rectangle plus triangle for a ramp from v<sub>0</sub> to v over time t, exactly the S = v<sub>0</sub>t + ½at² derivation from the previous topic, now visible.',
          'Area below the axis counts as negative: walking backwards removes displacement. So a v–t graph that is +3 m/s for 2 s and then −3 m/s for 2 s has zero net area — you are back where you started, and the x–t graph confirms it by returning to its starting height.'
        ]
      },
      {
        heading: 'Acceleration–time: the step chart',
        body: [
          'The a–t graph is the derivative of the v–t story: wherever v–t is a straight segment, a–t is a flat step. A journey with three phases — speed up, cruise, brake — is two flat steps at +a and 0 and one at −a. Sharp corners in v–t appear as instantaneous jumps in a–t, which in reality are smoothed out by the physical limits of engines and brakes.',
          'The area under a–t has meaning too (it is the change in velocity, Δv), though it is used less often than the v–t area. What a–t is genuinely best for is a fast consistency check: does the acceleration story match the bends in the velocity story?'
        ]
      },
      {
        heading: 'Sketching a multi-phase journey',
        body: [
          'The reliable workflow: chop the journey into phases of constant acceleration; for each phase write v<sub>0</sub>, v, t; then draw v–t first (straight segments are easy to get right), x–t second (each phase is a parabola segment whose curvature matches the sign of a), and a–t last (one flat step per phase).',
          'Check the joins: velocity is continuous (no teleporting speeds), so v–t segments must meet at their shared heights; position is continuous and its slope must match the v values at every join. The interactive experiment below builds all three graphs from a drag-editable v–t chart, so you can feel these constraints while dragging — the x–t and a–t panels redraw live as you reshape the velocity story.'
        ]
      },
      {
        heading: 'Numbers from pictures',
        body: [
          'Quantitative reading is part of the skill. A velocity ramping from 0 to 10 m/s over 5 s is a triangle of base 5 s and height 10 m/s: area = ½ × 5 × 10 = 25 m of displacement, with slope 10/5 = 2 m/s² of acceleration. You have just extracted two SUVAT quantities from a picture without writing a single equation.',
          'That triangle is also the cleanest mental model of braking distances: the area under a deceleration ramp is the distance available to stop. Traffic engineers reason with exactly these triangles when setting yellow-light timings and stopping-sight distances.'
        ]
      }
    ],
    workedExample: {
      problem: 'A cyclist speeds up uniformly from rest to 10 m/s over 5 s, then brakes uniformly to rest over a further 5 s. Describe all three graphs and find the total displacement.',
      solution: [
        'Step 1 — v–t: a triangle rising 0 → 10 m/s over 0–5 s, then falling 10 → 0 over 5–10 s. Slopes: +2 m/s² and −2 m/s².',
        'Step 2 — areas: rising half = ½ × 5 × 10 = 25 m; falling half = ½ × 5 × 10 = 25 m.',
        'Step 3 — total displacement: 25 + 25 = 50 m.',
        'Step 4 — x–t: a parabola opening upward for 5 s (reaching 25 m at a slope of 10 m/s), then a parabola flattening to rest at 50 m at t = 10 s. a–t: +2 step for 5 s, then −2 step for 5 s.',
        'Answer: displacement 50 m; the v–t triangle\u2019s area did all the work. Reasonableness check: average speed 5 m/s × 10 s = 50 m ✓.'
      ]
    },
    keyPoints: [
      'Slope of x–t = velocity; slope of v–t = acceleration; area under v–t = displacement (negative below the axis).',
      'Crests/troughs of x–t mark instants of rest; curves in x–t mean acceleration.',
      'v–t segments are straight when a is constant; a–t is then a step chart with one flat level per phase.',
      'Velocity and position are continuous — joins between phases must match in value (v) and slope (x).',
      'A v–t triangle from 0 to 10 m/s over 5 s encloses 25 m — read areas before reaching for equations.'
    ],
    misconceptions: [
      { wrong: 'A horizontal line on a position–time graph means the object has stopped existing.', right: 'It means the object is at rest at a fixed position — zero velocity, which is exactly what zero slope says.' },
      { wrong: 'The area under a velocity–time graph gives the speed.', right: 'It gives the displacement (a length, with sign). Speed never comes from an area under v–t; you get it from |v| point by point.' },
      { wrong: 'A negative velocity means the graph is below zero on the position axis.', right: 'Negative velocity is a downward slope on x–t (or a curve below the axis on v–t). Position can still be positive while moving in the −x direction.' }
    ],
    checks: [
      {
        q: 'A v–t graph rises steadily from 0 to 10 m/s over 5 s. The displacement is:',
        options: ['50 m', '25 m', '10 m', '2 m'],
        answer: 1,
        why: 'Area of the triangle = ½ × base × height = ½ × 5 s × 10 m/s = 25 m. The acceleration (slope) is 2 m/s².'
      },
      {
        q: 'On a position–time graph, a smooth crest (maximum) means the object is:',
        options: ['moving fastest', 'momentarily at rest', 'accelerating upward', 'at the origin'],
        answer: 1,
        why: 'At a maximum the slope is zero, and slope is velocity: the object pauses instantaneously while reversing direction — like a ball at the top of its flight.'
      },
      {
        q: 'An object\u2019s v–t graph lies entirely below the time axis but its area magnitude is shrinking. The object is:',
        options: ['speeding up in the negative direction', 'slowing while moving in the negative direction', 'at rest', 'moving positive and slowing'],
        answer: 1,
        why: 'Below-axis velocity means −x motion; a shrinking area (velocity approaching zero) means the speed is decreasing — braking, with the x–t curve flattening as it falls.'
      }
    ],
    faq: [
      { q: 'How do I sketch x–t when v–t has straight ramps?', a: 'Each constant-a phase becomes a parabola segment in x–t, curving upward for a > 0 and downward for a < 0, with slopes at the joins equal to the v–t heights. Mark the phase endpoints first, then connect with the right curvature.' },
      { q: 'Can displacement from a v–t area ever be negative while distance stays positive?', a: 'Yes — any motion with a below-axis phase. Displacement is the signed net area; distance is the total of |areas|, which is why a round trip has zero of the first and plenty of the second.' }
    ]
  };

  /* --------------------------------------------------------------- 2.7 ---- */
  N.content['free-fall'] = {
    intro: [
      'In 1971, astronaut David Scott stood on the Moon and dropped a hammer and a feather. They hit the dust together — a 400-year-old prediction of Galileo confirmed on another world. Without air, every object near a surface falls with the same acceleration, regardless of mass, shape or material. That single fact organizes this whole topic.',
      'Free fall is the equations of motion with one substitution — a = −g — and yet it rewards careful study, because the sign conventions, the up-and-down symmetry, and the role of air resistance each hide exam-grade subtleties. The labs below let you drop balls on Earth, the Moon and Jupiter, with and without air, and time everything.'
    ],
    sections: [
      {
        heading: 'The acceleration g and the sign convention',
        body: [
          'Near Earth\u2019s surface, gravity gives every free body an acceleration of magnitude g ≈ 9.8 m/s² (9.81 in more precise tables) directed downward. Taking up as positive, the equations of motion run with a = −g: v = v<sub>0</sub> − g t and y = v<sub>0</sub> t − ½ g t². On the Moon g = 1.62 m/s²; on Jupiter, 24.8 m/s² — the same physics, different numbers, which the multi-planet lab makes tactile.',
          'The acceleration does not switch off at the top of a throw, does not care whether the body is rising or falling, and does not diminish over the few tens of metres of a classroom problem. A single constant, one sign convention, and the entire SUVAT toolkit from the previous topic applies unchanged.'
        ]
      },
      {
        heading: 'Dropped from rest',
        body: [
          'Set v<sub>0</sub> = 0 and the equations collapse to two clean results: the fall time from height h is <strong>t = √(2h/g)</strong> and the impact speed is <strong>v = √(2gh)</strong>. From 45 m on Earth: t = √(90/9.8) = 3.03 s and v = √882 = 29.7 m/s. From the same height on the Moon the fall takes a lazy 7.45 s — and on Jupiter a brisk 1.91 s.',
          'Notice the square roots: quadrupling the height only doubles the fall time, and doubling the fall distance multiplies the impact speed by √2. These scalings are worth internalizing — they turn sanity-checking into instinct.'
        ]
      },
      {
        heading: 'Thrown upward: the symmetry',
        body: [
          'Throw a ball up at v<sub>0</sub> and three symmetries follow for free: the rise time equals the fall time (each is v<sub>0</sub>/g), the maximum height is v<sub>0</sub>²/(2g), and the ball returns to launch height with speed exactly v<sub>0</sub>. A 20 m/s throw rises 20.4 m in 2.04 s and comes back down 2.04 s later at 20 m/s.',
          'At the apex the velocity is momentarily zero while the acceleration remains a full 9.8 m/s² downward — the most-tested "gotcha" in kinematics. If acceleration were zero there, the ball would hover; it does not, so it is not.'
        ]
      },
      {
        heading: 'Why mass does not matter (in vacuum)',
        body: [
          'The deeper result: gravitational mass cancels. The gravitational force on a body is mg, and Newton\u2019s second law gives a = F/m = mg/m = g — the mass appears on top and bottom and disappears. A 1 kg ball and a 10 kg ball, released together in vacuum, land together at every instant, not just on average.',
          'Scott\u2019s hammer-and-feather demo worked because the Moon has no atmosphere. On Earth, air breaks the tie: drag depends on size, shape and speed, never on mass alone, so the heavier object (same size) wins. That is an air-resistance effect, not a gravity effect — an important distinction the lab demonstrates by toggling air on and off.'
        ]
      },
      {
        heading: 'Air resistance and terminal velocity',
        body: [
          'Drag opposes motion and grows with speed. A falling body therefore accelerates less and less as it falls, until drag balances weight: then the acceleration is zero and the speed settles at the <strong>terminal velocity</strong>. A skydiver in spread-eagle reaches roughly 55 m/s; a raindrop, being small, only about 9 m/s; a ping-pong ball a sedate few.',
          'The lab models drag as a force proportional to speed (linear drag, F = −kv) — a disclosed simplification that keeps the mathematics honest while showing every qualitative feature: slower impacts, longer falls, mass-dependence returning the moment air is switched on. With real (quadratic) drag the numbers change but the story does not.'
        ]
      }
    ],
    workedExample: {
      problem: 'A stone is dropped from a 45 m cliff (g = 9.8 m/s², no air). Find the fall time and impact speed. Then a ball is thrown straight up at 20 m/s: find its maximum height and total flight time back to the thrower\u2019s hand.',
      solution: [
        'Step 1 — dropped: t = √(2h/g) = √(2 × 45/9.8) = √9.18 = 3.03 s.',
        'Step 2 — impact speed: v = √(2gh) = √(2 × 9.8 × 45) = √882 = 29.7 m/s (equivalently v = g t = 9.8 × 3.03 ✓).',
        'Step 3 — thrown up, height: H = v<sub>0</sub>²/(2g) = 400/19.6 = 20.4 m.',
        'Step 4 — flight time: time up = v<sub>0</sub>/g = 2.04 s; by symmetry time down = 2.04 s, so T = 4.08 s.',
        'Answer: 3.03 s and 29.7 m/s for the drop; 20.4 m and 4.08 s for the throw. Reasonableness check: impact speed of the throw equals its launch speed (20 m/s) — the up-and-down symmetry at work.'
      ]
    },
    keyPoints: [
      'Free fall = SUVAT with a = −g (up positive); g = 9.8 m/s² on Earth, 1.62 on the Moon, 24.8 on Jupiter.',
      'Dropped from rest: t = √(2h/g) and v = √(2gh) — from 45 m on Earth: 3.03 s and 29.7 m/s.',
      'Thrown up: time up = time down = v<sub>0</sub>/g, H = v<sub>0</sub>²/2g, impact speed = launch speed.',
      'At the apex v = 0 but a = g downward, always.',
      'Mass cancels in vacuum (a = mg/m = g); air drag breaks the tie by depending on size and speed, not mass alone.'
    ],
    misconceptions: [
      { wrong: 'At the highest point of a throw the acceleration is zero.', right: 'Only the velocity passes through zero. Gravity acts throughout, so a = 9.8 m/s² downward at the apex exactly as everywhere else — otherwise the ball would hang there.' },
      { wrong: 'Heavier objects always fall faster.', right: 'In vacuum, never — mass cancels exactly. In air, a heavier object of the same size and shape falls faster only because drag weighs less against its weight.' },
      { wrong: 'g gets much smaller as you climb a building.', right: 'Over tens of metres the change is a few hundredths of a percent. Treat g as constant near the surface; the variation matters only at satellite altitudes (Chapter 3).' }
    ],
    checks: [
      {
        q: 'A ball is dropped from 45 m on Earth (g = 9.8 m/s², no air). Its fall time is about:',
        options: ['4.59 s', '3.03 s', '9.18 s', '2.14 s'],
        answer: 1,
        why: 't = √(2h/g) = √(90/9.8) = 3.03 s. (4.59 s is h/g — a units-mangled trap; 9.18 s is 2h/g.)'
      },
      {
        q: 'A ball thrown straight up at 15 m/s returns to the thrower\u2019s hand. Its speed on return is:',
        options: ['less than 15 m/s', 'exactly 15 m/s', 'more than 15 m/s', 'zero'],
        answer: 1,
        why: 'Without air resistance the flight is symmetric: the fall mirrors the rise, so the impact speed equals the launch speed. (With air, it would be slightly less.)'
      },
      {
        q: 'On the Moon a hammer and a feather dropped together land together because:',
        options: ['the Moon\u2019s gravity is weak', 'there is no atmosphere to cause drag and mass cancels in a = mg/m', 'feathers are magnetically attracted to hammers', 'the Moon\u2019s g is uniform'],
        answer: 1,
        why: 'In vacuum every mass falls with a = g; the mass cancels between the gravitational force (mg) and inertia (ma). On Earth, air drag — not gravity — separates hammer from feather.'
      }
    ],
    faq: [
      { q: 'Why does the lab use linear drag when real drag is roughly quadratic?', a: 'Quadratic drag has no closed-form solution and would bury the lesson in numerics. Linear drag preserves every qualitative behaviour — slower impacts, terminal velocity, mass-dependence — while keeping the readouts exact, and the assumption is stated on the page.' },
      { q: 'Does "free fall" mean the object is falling downward?', a: 'No — it means gravity is the only force acting. A ball at the top of its throw, a satellite in orbit, and an elevator with a cut cable are all in free fall, whatever direction they happen to be moving.' }
    ]
  };

  /* --------------------------------------------------------------- 2.8 ---- */
  N.content['projectile-motion'] = {
    intro: [
      'A kicked ball solves a complicated-looking problem — two-dimensional flight under gravity — with one elegant trick: split it in two. The horizontal and vertical motions are independent, share nothing except the clock, and each obeys the simple 1-D rules you already own. Add the components back at the end and the parabola appears as if by magic.',
      'This topic derives the three famous level-ground results — time of flight, maximum height and range — plus the celebrated 45° maximum. The flagship 3D lab on this site lets you test every prediction, on Earth or the Moon, with or without air.'
    ],
    sections: [
      {
        heading: 'Independence of components',
        body: [
          'After launch, the only force on an ideal projectile is gravity — which is purely vertical. So the horizontal motion sees no force at all: v<sub>x</sub> = v<sub>0</sub> cos θ stays constant for the entire flight. The vertical motion is ordinary free fall starting from v<sub>0</sub> sin θ: it slows, stops at the apex, and falls back symmetrically.',
          'The two motions run simultaneously and share only time. A bullet fired horizontally and one dropped from the same height at the same instant hit the ground together — the classic demonstration that the horizontal launch speed cannot buy extra hang time against gravity.'
        ]
      },
      {
        heading: 'Setting up the two problems',
        body: [
          'Resolve the launch velocity: v<sub>0x</sub> = v<sub>0</sub> cos θ, v<sub>0y</sub> = v<sub>0</sub> sin θ. Then write the 1-D equations for each axis: horizontally x = v<sub>0x</sub> t (constant velocity); vertically v<sub>y</sub> = v<sub>0y</sub> − g t and y = v<sub>0y</sub> t − ½ g t². Any projectile question is answered by combining these — usually by solving the vertical equation for t and feeding that t into the horizontal one.',
          'This is the component method from Topic 2.2 doing real work: the vector nature of the launch velocity has been converted into two independent scalar problems, each of which is a one-line SUVAT.'
        ]
      },
      {
        heading: 'The three level-ground results',
        body: [
          'For launch and landing at the same height, set y = 0 at landing and solve. The <strong>time of flight</strong> is T = 2 v<sub>0</sub> sin θ / g (twice the rise time v<sub>0y</sub>/g). The <strong>maximum height</strong> is H = v<sub>0</sub>² sin²θ / 2g. The <strong>range</strong> is R = v<sub>0</sub>² sin 2θ / g — horizontal speed times flight time, tidied with a trigonometric identity.',
          'Two consequences read straight off R = v<sub>0</sub>² sin 2θ / g. Complementary angles (30° and 60°, 20° and 70°) give the same range, because sin 2θ = sin(180° − 2θ). And the range is maximal when sin 2θ = 1, i.e. <strong>θ = 45°</strong> — the famous optimum, valid only on level ground in vacuum.'
        ]
      },
      {
        heading: 'When the shortcut dies: unequal heights',
        body: [
          'Fire off a cliff or drop a ball from a moving cart and the launch and landing heights differ. The tidy formulas above no longer apply, because the landing condition is no longer "y returns to zero" but "y equals −h". The honest method: solve the vertical quadratic y(t) = −h for the (positive-root) time, then compute x = v<sub>0x</sub> t.',
          'This is not a corner case — it is the common case (mortar over a wall, ball off a table, long jump). The 3D lab handles it exactly, launching from adjustable heights and reporting range, time and impact speed from the full solution rather than the level-ground shortcuts.'
        ]
      },
      {
        heading: 'Air resistance: the real parabola',
        body: [
          'Drag acts against the velocity, coupling the two motions back together and spoiling the symmetry. The projectile slows horizontally throughout, so the descent is steeper than the ascent; the range shrinks (typically 20–50% for sports balls at real speeds) and the optimum angle drops a few degrees below 45°.',
          'A golf ball\u2019s dimples, a shuttlecock\u2019s skirt and a cricket ball\u2019s seam are all engineering responses to this coupling. The lab\u2019s air-resistance mode shows the asymmetry clearly enough to measure: compare the ascent and descent angles of the trajectory curve.'
        ]
      }
    ],
    workedExample: {
      problem: 'A ball is kicked at 20 m/s at 30° above the horizontal from level ground (g = 9.8 m/s², no air). Find the time of flight, maximum height and range.',
      solution: [
        'Step 1 — components: v<sub>0x</sub> = 20 cos 30° = 17.3 m/s; v<sub>0y</sub> = 20 sin 30° = 10.0 m/s.',
        'Step 2 — time of flight: T = 2 v<sub>0y</sub>/g = 2 × 10.0/9.8 = 2.04 s.',
        'Step 3 — maximum height: H = v<sub>0y</sub>²/(2g) = 100/19.6 = 5.10 m.',
        'Step 4 — range: R = v<sub>0x</sub> × T = 17.3 × 2.04 = 35.3 m (equivalently v<sub>0</sub>² sin 60°/g = 400 × 0.866/9.8 = 35.3 m).',
        'Answer: T ≈ 2.04 s, H ≈ 5.10 m, R ≈ 35.3 m. Reasonableness check: the 60° kick at the same speed has the same range (complementary angles) but flies higher and lingers longer.'
      ]
    },
    keyPoints: [
      'Horizontal and vertical motions are independent: v<sub>x</sub> = v<sub>0</sub> cos θ is constant; the vertical motion is free fall from v<sub>0</sub> sin θ.',
      'Level ground: T = 2 v<sub>0</sub> sin θ/g, H = v<sub>0</sub>² sin²θ/2g, R = v<sub>0</sub>² sin 2θ/g.',
      'Complementary angles give equal ranges; 45° maximizes range (level ground, no air).',
      'Unequal launch/landing heights: solve the vertical quadratic honestly — the shortcuts do not apply.',
      'Air resistance couples the axes, shortens and asymmetrizes the parabola, and lowers the optimum angle below 45°.'
    ],
    misconceptions: [
      { wrong: 'At the top of the trajectory the velocity and acceleration are both zero.', right: 'Only v<sub>y</sub> = 0; the horizontal velocity is untouched (a projectile never stops moving horizontally) and a = g downward throughout.' },
      { wrong: 'The horizontal velocity decreases as the projectile flies.', right: 'In the ideal model there is no horizontal force, so v<sub>x</sub> is constant. Only air resistance erodes it in reality.' },
      { wrong: '45° gives the maximum range from a cliff or with air resistance.', right: 'The 45° result needs level ground and vacuum. From a height the optimum is lower; with drag lower still — both cases are testable in the 3D lab.' }
    ],
    checks: [
      {
        q: 'A projectile is launched at 20 m/s at 30° (level ground, no air). Its time of flight is about:',
        options: ['2.04 s', '4.08 s', '1.02 s', '3.06 s'],
        answer: 0,
        why: 'T = 2 v<sub>0</sub> sin θ/g = 2 × 20 × 0.5/9.8 = 2.04 s. (1.02 s is the rise time only — the other half of the symmetry.)'
      },
      {
        q: 'Which pair of launch angles gives the same range on level ground?',
        options: ['20° and 70°', '30° and 50°', '40° and 60°', '10° and 100°'],
        answer: 0,
        why: 'Complementary angles: sin 2θ = sin(180° − 2θ), so θ and 90° − θ share a range. 20° + 70° = 90° ✓; the others do not sum to 90°.'
      },
      {
        q: 'A stone is thrown horizontally from a cliff at the same instant an identical stone is dropped. Ignoring air, they land:',
        options: ['together, at the same speed', 'together, the thrown one faster', 'at different times', 'the thrown one never lands'],
        answer: 1,
        why: 'Vertical motion is independent of horizontal speed, so both fall together — but the thrown stone keeps its horizontal component, giving it a larger total impact speed.'
      }
    ],
    faq: [
      { q: 'Why is the trajectory a parabola?', a: 'x = v<sub>0x</sub>t is linear in t and y contains −½gt²; substituting t = x/v<sub>0x</sub> gives y as a quadratic in x — the definition of a parabola. (With air resistance it becomes an asymmetric curve that is not exactly any conic.)' },
      { q: 'Does a heavier projectile fly further?', a: 'Not in the ideal model — mass never appears in T, H or R. In reality, a heavier ball of the same size loses less speed to drag and thus flies further; that is aerodynamics, not projectile kinematics.' }
    ]
  };

  /* --------------------------------------------------------------- 2.9 ---- */
  N.content['newtons-laws'] = {
    intro: [
      'Kinematics describes motion; dynamics explains it. The bridge is Newton\u2019s three laws — a complete programme for mechanics that runs from pushing a shopping trolley to plotting spacecraft trajectories. Everything in the rest of this course is, in one way or another, an application of ΣF = m a with clever bookkeeping.',
      'The working skill this topic builds is the <strong>free-body diagram</strong>: isolate one object, draw every force acting on it as a labelled arrow, choose axes, and write the second law component by component. Students who draw FBDs solve force problems; students who do not, guess. The lab below gives you a block, a push, friction and a live FBD to build the habit safely.'
    ],
    sections: [
      {
        heading: 'The first law: inertia and equilibrium',
        body: [
          'With zero net force, a body at rest stays at rest and a moving body keeps its velocity — constant in both magnitude and direction. Motion needs no cause; <em>change</em> of motion does. This overturned two thousand years of Aristotelian intuition and defines the natural state of things.',
          'The practical form is equilibrium: ΣF = 0 means constant velocity (including zero). A book on a table, a car cruising at steady 60 km/h, a lamp hanging from a cable — all are equilibrium problems, solved by demanding that forces cancel. The frame in which the first law holds is called an inertial frame; the laws of this chapter are written for such frames.'
        ]
      },
      {
        heading: 'The second law: ΣF = m a',
        body: [
          'The net force equals mass times acceleration — more precisely, the rate of change of momentum, ΣF = Δp/Δt, which reduces to ma when mass is constant. The unit of force follows: one <strong>newton</strong> accelerates 1 kg at 1 m/s². The law is a vector equation, so it applies axis by axis: ΣF<sub>x</sub> = m a<sub>x</sub> and ΣF<sub>y</sub> = m a<sub>y</sub> — the component method again, now doing dynamics.',
          'Two emphases that prevent most errors. First, it is the <em>net</em> force: a 25 N push on a block held back by 9.8 N of friction gives a = 15.2 N / 10 kg = 1.52 m/s², not 2.5. Second, the mass is the inertia of the <em>one body</em> you isolated — never the mass of the pusher, the table, or the Earth.'
        ]
      },
      {
        heading: 'The third law: pairs that never cancel',
        body: [
          'If A pushes B with force F, then B pushes A with −F: equal magnitude, opposite direction, <em>acting on different bodies</em>. That last clause is the entire subtlety. Because the two forces of a pair act on different objects, they never appear in the same free-body diagram and never cancel each other in any single equation of motion.',
          'Identifying pairs is a discipline: "the Earth pulls the ball down (weight); the ball pulls the Earth up". Walking works because your feet push the ground backwards and the ground pushes you forwards — the friction force on you is the forward member of the pair. Rocket propulsion (Topic 2.13) is the same logic with exhaust instead of ground.'
        ]
      },
      {
        heading: 'The free-body diagram workflow',
        body: [
          'Four steps, every problem. (1) Isolate one body and draw it as a dot or box. (2) Draw every force acting <em>on</em> it — weight, normal, tension, friction, applied pushes — never forces it exerts on others. (3) Choose axes; tilt them along any incline so one axis aligns with the motion. (4) Write ΣF = ma along each axis and solve.',
          'The most common FBD errors are missing forces (friction forgotten), phantom forces ("force of motion" — there is no such thing) and including third-law partners that act on other bodies. A complete diagram makes each of these impossible, which is why marking schemes award points for the diagram itself.'
        ]
      },
      {
        heading: 'Apparent weight: the lift problem',
        body: [
          'Your weight is the Earth\u2019s gravitational pull, mg, and it never changes inside a lift. What the scale reads is the <strong>normal force</strong> N, and by the second law N − mg = ma. Accelerating up at 2 m/s²: N = m(g + a) = 60 × 11.8 = 708 N for a 60 kg passenger — you feel heavy. Accelerating down at the same rate: N = 468 N — you feel light.',
          'Let the cable snap and a = −g, giving N = 0: true weightlessness, not because gravity vanished but because nothing is pushing back on you. Astronauts in orbit are in exactly this state — permanently falling, with the floor falling alongside.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 60 kg passenger stands on a bathroom scale in a lift that accelerates (a) upward at 2.0 m/s², (b) downward at 2.0 m/s². Find the scale reading in each case (g = 9.8 m/s²).',
      solution: [
        'Step 1 — isolate the passenger; forces: weight mg down, normal force N (the scale reading) up.',
        'Step 2 — second law (up positive): N − mg = m a, so N = m(g + a).',
        'Step 3 — (a) N = 60 × (9.8 + 2.0) = 60 × 11.8 = 708 N (the scale would claim a mass of 708/9.8 = 72.2 kg).',
        'Step 4 — (b) N = 60 × (9.8 − 2.0) = 60 × 7.8 = 468 N (47.8 kg equivalent).',
        'Answer: 708 N accelerating up; 468 N accelerating down. Reasonableness check: cruising at constant velocity (a = 0) gives N = 588 N = mg, as expected from the first law.'
      ]
    },
    keyPoints: [
      'First law: ΣF = 0 ⇔ constant velocity (inertia); defines inertial frames.',
      'Second law: ΣF = m a (or Δp/Δt) applied axis by axis to one isolated body; 1 N = 1 kg·m/s².',
      'Third law: pairs are equal, opposite, and act on different bodies — so they never cancel in one body\u2019s equation.',
      'Free-body diagram workflow: isolate, draw all forces on the body, tilt axes along inclines, write ΣF = ma per axis.',
      'Apparent weight: N = m(g ± a) in an accelerating lift; N = 0 in free fall.'
    ],
    misconceptions: [
      { wrong: 'A moving object must have a force keeping it moving.', right: 'Constant velocity needs zero net force (first law). What you fight in practice is friction and drag — remove those and objects coast forever, as spacecraft do.' },
      { wrong: 'Action and reaction cancel out, so nothing can ever accelerate.', right: 'They act on different bodies. Only forces on the isolated body enter its ΣF = ma; the partner force accelerates the other body.' },
      { wrong: 'The normal force always equals the weight.', right: 'Only for a body in equilibrium on a horizontal surface. On an incline N = mg cos θ, and in an accelerating lift N = m(g + a) — the scale-reading physics.' }
    ],
    checks: [
      {
        q: 'A 10 kg block is pushed with 25 N while friction acts with 9.8 N. Its acceleration is:',
        options: ['2.5 m/s²', '1.52 m/s²', '0.98 m/s²', '9.8 m/s²'],
        answer: 1,
        why: 'a = (F<sub>net</sub>)/m = (25 − 9.8)/10 = 1.52 m/s². The push must pay friction first; only the remainder accelerates the block.'
      },
      {
        q: 'A book rests on a table. The third-law partner of the book\u2019s weight (Earth pulls book down) is:',
        options: ['the normal force from the table', 'the book pulling the Earth upward', 'friction on the book', 'the book\u2019s inertia'],
        answer: 1,
        why: 'Partners act on the other body of the same interaction: gravity book–Earth pairs as Earth-on-book and book-on-Earth. The normal force is a different interaction entirely (book–table).'
      },
      {
        q: 'In a lift accelerating downward at 3.0 m/s², a 50 kg passenger\u2019s apparent weight is (g = 9.8 m/s²):',
        options: ['490 N', '340 N', '640 N', '0 N'],
        answer: 1,
        why: 'N = m(g − a) = 50 × (9.8 − 3.0) = 50 × 6.8 = 340 N. Accelerating down reduces the normal force; free fall (a = g) would give zero.'
      }
    ],
    faq: [
      { q: 'If action and reaction are equal, why does anything move?', a: 'Because they act on different bodies. The Earth pulls you down and you pull the Earth up with the same force — but the Earth\u2019s enormous mass means its acceleration (a = F/M) is immeasurably small, while yours is not.' },
      { q: 'Is ΣF = ma valid in a braking car?', a: 'Yes, with care about the frame: the car is still (approximately) an inertial frame as long as its acceleration is small compared to g over the times of interest. The passenger\u2019s lurch forward is their own inertia, not a "backward force".' }
    ]
  };

  /* -------------------------------------------------------------- 2.10 ---- */
  N.content['friction'] = {
    intro: [
      'Friction is the force you fight and the force you trust, often in the same second. Without it, walking is impossible, cars cannot turn, and nails fall out of walls; with it, engines waste power and machine parts wear away. Learning to compute it — and to respect the difference between the static and kinetic varieties — turns a everyday nuisance into a precise tool.',
      'This topic develops the Coulomb model: friction proportional to the normal force, with a coefficient set by the pair of surfaces. The lab below gives you an adjustable incline, a push force and a live free-body diagram, and the angle-of-repose investigation lets you measure μ<sub>s</sub> with nothing but a protractor.'
    ],
    sections: [
      {
        heading: 'What friction is and what it opposes',
        body: [
          'Microscopically, even polished surfaces are mountain ranges: asperities interlock and cold-weld at contact points, and sliding must shear these junctions. The net effect, summarized by the Coulomb model, is a force parallel to the surface, opposing <em>relative sliding</em> (or attempted sliding) between the two bodies.',
          'The phrase "opposes relative sliding" is deliberately careful. Friction on a walking shoe points forward — the very direction you accelerate — because the shoe pushes the ground backwards and would slide backwards without grip. Friction opposes slip, not motion in general; a wheel rolling without skidding is not even sliding.'
        ]
      },
      {
        heading: 'Static friction: the adjustable force',
        body: [
          'While the surfaces grip, static friction adjusts itself to exactly balance the applied force — up to a ceiling. That ceiling is <strong>f<sub>s</sub> ≤ μ<sub>s</sub>N</strong>, where N is the normal force and μ<sub>s</sub> the coefficient of static friction, a dimensionless number set by the surface pair (rubber on dry concrete ≈ 1.0, steel on steel ≈ 0.6, waxed wood on ice ≈ 0.05).',
          'Push a 10 kg crate gently with 20 N and friction answers with 20 N; push with 40 N and it answers 40 N — until the push exceeds μ<sub>s</sub>N = 0.5 × 98 = 49 N, at which point the crate breaks loose. This self-adjustment is why the "friction force" in a static problem is found from equilibrium, never by multiplying μ<sub>s</sub>N blindly.'
        ]
      },
      {
        heading: 'Kinetic friction: the flat tax',
        body: [
          'Once sliding, friction settles to an approximately constant <strong>f<sub>k</sub> = μ<sub>k</sub>N</strong>, with μ<sub>k</sub> usually somewhat smaller than μ<sub>s</sub> — which is why starting a heavy sled is harder than keeping it moving. The kinetic force opposes the actual sliding direction, flips sign when the motion reverses, and does negative work whenever the body moves.',
          'On a horizontal surface with no other forces, a sliding body decelerates at a = μ<sub>k</sub>g regardless of mass (the m in f = μmg cancels against the m in ma). With a push F applied while sliding, a = (F − μ<sub>k</sub>mg)/m: a 40 N push on a 10 kg crate with μ<sub>k</sub> = 0.3 gives (40 − 29.4)/10 = 1.06 m/s².'
        ]
      },
      {
        heading: 'The angle of repose',
        body: [
          'Tilt a surface with a block on it and the down-slope pull is mg sin θ while the normal force shrinks to mg cos θ. The block stays put while mg sin θ ≤ μ<sub>s</sub>mg cos θ — the mass cancels — and slips the moment tan θ exceeds μ<sub>s</sub>. The critical tilt, <strong>tan θ<sub>c</sub> = μ<sub>s</sub></strong>, is the angle of repose: for μ<sub>s</sub> = 0.5, θ<sub>c</sub> = 26.6°.',
          'This is friction\u2019s cleanest experiment: no force meters, no timing — tilt until the block slides, read the angle, take the tangent. Grain silos, scree slopes and landslide hazard maps are all engineered around exactly this angle.'
        ]
      },
      {
        heading: 'Solving friction problems: the decision tree',
        body: [
          'Every friction problem starts with one question: <em>is it sliding?</em> If yes, use f<sub>k</sub> = μ<sub>k</sub>N opposing the motion. If no, write equilibrium and let static friction be whatever the balance requires — then check it against the μ<sub>s</sub>N ceiling. If the required friction exceeds the ceiling, your "static" assumption was wrong: the body slides after all.',
          'On inclines, resolve weight along and perpendicular to the slope first (mg sin θ, mg cos θ — Topic 2.2\u2019s tilted axes), compute N from the perpendicular balance, and only then handle the along-slope forces. The lab\u2019s live readouts display every one of these quantities as you tilt, so you can watch static friction grow to its ceiling and hand over to kinetic in real time.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) A block sits on a surface with μ<sub>s</sub> = 0.5. At what tilt angle does it start to slide? (b) A 10 kg crate on a flat floor (μ<sub>k</sub> = 0.3, g = 9.8 m/s²) is already sliding when a 40 N horizontal push is applied. Find its acceleration.',
      solution: [
        'Step 1 — (a) repose: tan θ<sub>c</sub> = μ<sub>s</sub> = 0.5, so θ<sub>c</sub> = tan<sup>−1</sup>(0.5) = 26.6°.',
        'Step 2 — (b) normal force: N = mg = 10 × 9.8 = 98 N.',
        'Step 3 — kinetic friction: f<sub>k</sub> = μ<sub>k</sub>N = 0.3 × 98 = 29.4 N, opposing the motion.',
        'Step 4 — second law: a = (F − f<sub>k</sub>)/m = (40 − 29.4)/10 = 1.06 m/s².',
        'Answer: 26.6°; 1.06 m/s². Reasonableness check: with the push removed the crate decelerates at μ<sub>k</sub>g = 2.94 m/s², mass-independent — try both in the lab.'
      ]
    },
    keyPoints: [
      'Static friction adjusts to balance the applied force up to f<sub>s</sub> ≤ μ<sub>s</sub>N; solve for it from equilibrium, then check the ceiling.',
      'Kinetic friction is fixed at f<sub>k</sub> = μ<sub>k</sub>N and opposes the sliding; usually μ<sub>k</sub> < μ<sub>s</sub>.',
      'Angle of repose: tan θ<sub>c</sub> = μ<sub>s</sub> (mass cancels) — 0.5 means 26.6°.',
      'On an incline: along-slope gravity is mg sin θ, normal is mg cos θ; tilted axes keep the algebra clean.',
      'Unpushed slider on flat ground decelerates at μ<sub>k</sub>g, independent of mass.'
    ],
    misconceptions: [
      { wrong: 'Friction always opposes motion.', right: 'It opposes relative sliding at the contact. Static friction on a driving wheel or a walking foot points forward, pushing the body the way it accelerates.' },
      { wrong: 'Friction depends on the contact area.', right: 'The Coulomb model says no — only μ and N enter. Real tyres partially violate this (that is why racing tyres are wide), but the model is what exam problems mean.' },
      { wrong: 'μ has units of force.', right: 'μ is a ratio f/N — a dimensionless number between two forces. Quoting "μ = 0.3 N" is a units error.' }
    ],
    checks: [
      {
        q: 'The coefficient of static friction between a block and a plank is 0.50. The plank is slowly tilted. The block begins to slide at:',
        options: ['45°', '30°', '26.6°', '13°'],
        answer: 2,
        why: 'tan θ<sub>c</sub> = μ<sub>s</sub> = 0.50 → θ<sub>c</sub> = 26.6°. Mass and area play no part in the Coulomb model.'
      },
      {
        q: 'A 10 kg crate slides on a flat floor with μ<sub>k</sub> = 0.3 while you push with 40 N (g = 9.8 m/s²). The acceleration is:',
        options: ['4.0 m/s²', '1.06 m/s²', '0.94 m/s²', '2.94 m/s²'],
        answer: 1,
        why: 'f<sub>k</sub> = 0.3 × 98 = 29.4 N, so a = (40 − 29.4)/10 = 1.06 m/s². (2.94 m/s² is the deceleration with the push removed.)'
      },
      {
        q: 'It is harder to start a heavy sled moving than to keep it moving because:',
        options: ['μ<sub>s</sub> > μ<sub>k</sub>', 'the normal force grows with speed', 'kinetic friction points forward', 'weight decreases once moving'],
        answer: 0,
        why: 'The static ceiling μ<sub>s</sub>N generally exceeds the kinetic value μ<sub>k</sub>N — you must break the interlocked asperities loose before the smaller sliding tax applies.'
      }
    ],
    faq: [
      { q: 'Why does my book quote both 0.5 and 0.4 for wood on wood?', a: 'Coefficients are empirical and vary with moisture, polish and contamination — the first is μ<sub>s</sub> (gripping) and the second μ<sub>k</sub> (sliding). Treat quoted values as typical, not exact physical constants.' },
      { q: 'How do I know whether to use static or kinetic friction?', a: 'Ask whether the contact is sliding. If it is, kinetic. If it is not — including the instant of impending slip — static, solved from equilibrium and checked against μ<sub>s</sub>N. The lab\u2019s status line makes this decision visible.' }
    ]
  };

  /* -------------------------------------------------------------- 2.11 ---- */
  N.content['momentum-impulse'] = {
    intro: [
      'Why does a karate expert break a board with a snappy strike, not a slow push? Why do airbags save lives by inflating for only a tenth of a second? Both answers are the same piece of physics: forces acting for a short time change momentum by a fixed, computable amount — and for a fixed momentum change, stretching the time crushes the force.',
      'This topic defines momentum and impulse, proves the impulse–momentum theorem (it is Newton\u2019s second law integrated), and applies it to safety engineering. The lab below fires a chosen force pulse into a cart and shows the force–time area becoming velocity, number for number.'
    ],
    sections: [
      {
        heading: 'Momentum: the quantity of motion',
        body: [
          'Linear momentum is <strong>p = m v</strong> — a vector with the direction of v, measured in kg·m/s. It is the bookkeeping quantity that nature actually conserves, and Newton originally wrote his second law in terms of it: ΣF = Δp/Δt. Constant velocity with a huge mass (a freight train at 2 m/s) and a small mass moving fast (a rifle bullet) can carry comparable momentum — the two factors trade off.',
          'As a vector, momentum adds by components and cancels by opposition. Two equal masses moving toward each other at equal speeds have total momentum zero — a fact that makes collision problems (next topic) surprisingly tractable.'
        ]
      },
      {
        heading: 'Impulse and the impulse–momentum theorem',
        body: [
          'A force F acting for a time Δt delivers an <strong>impulse J = F Δt</strong>, a vector with units N·s — dimensionally identical to kg·m/s, as it must be. The theorem follows in two lines from Newton\u2019s second law: <strong>J = F Δt = Δp = m v − m v<sub>0</sub></strong>. Impulse is not a new kind of physics; it is the second law, rearranged for questions about short, sharp events.',
          'For the same momentum change, force and time trade off inversely: deliver 20 N·s in 0.4 s and the average force is 50 N; deliver it in 0.8 s and the force halves to 25 N. That single line of arithmetic is the entire theory of airbags, crumple zones, helmet liners, and bending your knees when you land.'
        ]
      },
      {
        heading: 'Force–time graphs: impulse is the area',
        body: [
          'When force varies in time — which it always does in real impacts — the impulse is the <strong>area under the force–time curve</strong>. A rectangular pulse of 50 N lasting 0.4 s encloses 20 N·s; a half-sine pulse with the same peak and duration encloses 2FT/π ≈ 12.7 N·s — rounded pulses deliver less impulse than boxy ones of equal height.',
          'Graphically, the average force is the height of the rectangle with the same area: F<sub>avg</sub> = J/Δt. Crash-test engineers read force–time traces exactly this way, hunting for ways to flatten and lengthen the pulse without letting the passenger compartment collapse.'
        ]
      },
      {
        heading: 'Safety engineering: the keystone application',
        body: [
          'In a 30 km/h crash a 70 kg passenger must lose about 580 N·s of momentum (from 8.3 m/s to rest) — that number is fixed the instant the crash begins. What is not fixed is how long the stopping takes. Hitting a rigid dashboard, Δt might be 0.01 s, demanding a lethal average force of 58,000 N. An airbag stretches Δt to ~0.1 s and the force falls to ~5,800 N — survivable.',
          'The same principle runs through the designed world: crumple zones fold to stretch the car\u2019s own stopping time; helmets crush their foam; athletes roll; you "give" with the ball when catching. None of these reduce the momentum change — they all buy time for it.'
        ]
      },
      {
        heading: 'Using the theorem quantitatively',
        body: [
          'The working recipe: identify the momentum change Δp = m(v − v<sub>0</sub>) (signs matter — it is a vector along the motion axis); identify the impulse delivery F Δt; set them equal and solve for the survivor. A 50 N force acting for 0.4 s on a 4 kg cart at rest gives v = J/m = 20/4 = 5 m/s — one line.',
          'Watch directions: a force opposite to the motion (braking) delivers negative impulse and reduces momentum, possibly reversing it (a bounced ball has a <em>larger</em> |Δp| than a caught one, because the sign of p flips — this is why catching a ball hurts less than stopping it against a wall that bounces it back).'
        ]
      }
    ],
    workedExample: {
      problem: 'A 4 kg cart at rest is pushed with a constant 50 N force for 0.40 s. Find the impulse, the final velocity and the final momentum. Then the same cart, moving at 5 m/s, is stopped by a cushion in 0.80 s: what average force does the cushion exert?',
      solution: [
        'Step 1 — impulse: J = F Δt = 50 × 0.40 = 20 N·s.',
        'Step 2 — velocity: v = v<sub>0</sub> + J/m = 0 + 20/4 = 5 m/s (and p = m v = 20 kg·m/s ✓).',
        'Step 3 — stopping: Δp = 0 − 20 = −20 kg·m/s over Δt = 0.80 s.',
        'Step 4 — average force: F = Δp/Δt = −20/0.80 = −25 N (opposing the motion).',
        'Answer: 20 N·s, 5 m/s, 20 kg·m/s; the cushion\u2019s −25 N. Reasonableness check: doubling the stopping time (0.40 s → 0.80 s) halved the force (50 N → 25 N) for identical Δp — the airbag principle in one calculation.'
      ]
    },
    keyPoints: [
      'Momentum p = m v (vector, kg·m/s); Newton\u2019s second law in its deepest form is ΣF = Δp/Δt.',
      'Impulse J = F Δt = Δp (N·s ≡ kg·m/s) — the impulse–momentum theorem.',
      'On a force–time graph, impulse is the area; the average force is that area divided by the duration.',
      'For fixed Δp, F<sub>avg</sub> = Δp/Δt: longer stopping times mean smaller forces — airbags, crumple zones, bent knees.',
      'Directions matter: a bounce reverses p and needs roughly twice the impulse of a catch.'
    ],
    misconceptions: [
      { wrong: 'Momentum and kinetic energy are basically the same.', right: 'p = mv is a vector; KE = ½mv² is a scalar. They conserve differently: momentum survives every collision, KE only the elastic ones. A 2 kg object at 3 m/s and a 3 kg object at 2 m/s share p = 6 kg·m/s but have different KE (9 J vs 6 J).' },
      { wrong: 'Impulse is a kind of force.', right: 'Impulse is force × time — the time-integrated push. Two very different force histories can deliver the same impulse; that is precisely why pulse shape matters less than area.' },
      { wrong: 'Bending your knees on landing reduces the momentum change.', right: 'The fall fixes Δp before you land. Bending your knees stretches Δt, and only the force shrinks: F = Δp/Δt with the numerator unchanged.' }
    ],
    checks: [
      {
        q: 'A 50 N force acts on a 4 kg cart at rest for 0.4 s. The cart\u2019s final velocity is:',
        options: ['12.5 m/s', '5 m/s', '20 m/s', '0.8 m/s'],
        answer: 1,
        why: 'J = 50 × 0.4 = 20 N·s, and v = J/m = 20/4 = 5 m/s. The same force for half the time would give half the velocity.'
      },
      {
        q: 'In a crash, a passenger\u2019s momentum change is fixed. An airbag protects by:',
        options: ['reducing the momentum change', 'increasing the stopping time, so reducing the average force', 'reducing the passenger\u2019s mass', 'reversing the momentum'],
        answer: 1,
        why: 'Δp is set by the speed before impact. The airbag stretches Δt from ~0.01 s to ~0.1 s, and F<sub>avg</sub> = Δp/Δt drops by the same factor — ten times gentler.'
      },
      {
        q: 'On a force–time graph, the impulse delivered is read as:',
        options: ['the peak height', 'the slope', 'the area under the curve', 'the duration'],
        answer: 2,
        why: 'J = ∫F dt — geometrically the area between the curve and the time axis. A tall narrow spike and a short wide mound can enclose the same area.'
      }
    ],
    faq: [
      { q: 'Why does a fielder "give" with the ball while catching?', a: 'The ball arrives with fixed momentum. Drawing the hands back over a few extra tenths of a metre extends Δt several-fold, cutting the force on the palms by the same factor — impulse–momentum applied by instinct.' },
      { q: 'Can impulse be negative?', a: 'Yes: forces opposing the motion (brakes, drag, a wall\u2019s push on a bounced ball) deliver impulse that reduces or reverses momentum. The sign tracks the direction along your chosen axis, as with any vector.' }
    ]
  };

  /* -------------------------------------------------------------- 2.12 ---- */
  N.content['collisions'] = {
    intro: [
      'Car crashes, billiard shots, molecules reacting, galaxies merging — every interaction where big forces act for a short time is a collision, and they all obey one bookkeeping rule: in the absence of external forces, total momentum is conserved. Always. Kinetic energy is another story entirely, and the difference between the two books is what classifies collisions.',
      'This topic solves 1-D collisions of every type — elastic, inelastic, perfectly inelastic — and audits the energy account for each. The air-track lab below lets you set masses, approach speeds and the restitution, then checks the momentum and energy ledgers before and after, number for number.'
    ],
    sections: [
      {
        heading: 'Conservation of momentum: why it never fails',
        body: [
          'Take two bodies as your system. Whatever forces they exert on each other are internal — and by Newton\u2019s third law they come in equal-and-opposite pairs that cancel in the total. So if no <em>external</em> force acts (frictionless track, short interaction time), the total momentum before equals the total after: <strong>m<sub>1</sub>u<sub>1</sub> + m<sub>2</sub>u<sub>2</sub> = m<sub>1</sub>v<sub>1</sub> + m<sub>2</sub>v<sub>2</sub></strong>.',
          'The italicized conditions matter: Earth\u2019s gravity during a 2 ms collision supplies negligible impulse (mg Δt is tiny), so "brief and frictionless" is enough in practice. This robustness is why momentum bookkeeping is the analyst\u2019s first move in every impact problem, from crash tests to particle physics.'
        ]
      },
      {
        heading: 'Classifying collisions by the energy account',
        body: [
          'Momentum conserves in every collision; kinetic energy is the discriminator. <strong>Elastic</strong>: KE is conserved too — idealized hard bodies (billiards, some atomic collisions) come close. <strong>Inelastic</strong>: some KE converts to heat, sound and permanent deformation — the common real case. <strong>Perfectly inelastic</strong>: the bodies stick together, sharing one final velocity — the maximum possible KE loss consistent with momentum conservation.',
          'The measure of loss is the coefficient of restitution e, defined by the relative-velocity rule <strong>v<sub>1</sub> − v<sub>2</sub> = −e (u<sub>1</sub> − u<sub>2</sub>)</strong>. Elastic means e = 1 (relative speed preserved, reversed); perfectly inelastic means e = 0 (relative speed destroyed — they move as one); real materials live in between.'
        ]
      },
      {
        heading: 'Solving the 1-D elastic collision',
        body: [
          'Momentum conservation gives one equation for two unknown final velocities — you need the restitution condition (with e = 1) as the second. Solved together: <strong>v<sub>1</sub> = [(m<sub>1</sub> − m<sub>2</sub>)u<sub>1</sub> + 2m<sub>2</sub>u<sub>2</sub>]/(m<sub>1</sub>+m<sub>2</sub>)</strong> and the mirror formula for v<sub>2</sub>. For m<sub>1</sub> = 2 kg at 3 m/s meeting m<sub>2</sub> = 3 kg at −1 m/s: v<sub>1</sub> = −1.8 m/s and v<sub>2</sub> = +2.2 m/s — check that p = 3 kg·m/s and KE = 10.5 J both survive.',
          'Two special cases repay memory. Equal masses exchange velocities exactly (one stops, the other takes over — the Newton\u2019s-cradle behaviour). And a heavy body hitting a stationary light one flings it forward at up to twice the heavy one\u2019s speed — the physics of a golf club and ball.'
        ]
      },
      {
        heading: 'Perfectly inelastic: sticking together',
        body: [
          'With e = 0 the pair shares the centre-of-mass velocity: <strong>v = (m<sub>1</sub>u<sub>1</sub> + m<sub>2</sub>u<sub>2</sub>)/(m<sub>1</sub> + m<sub>2</sub>)</strong>. The same 2 kg at 3 m/s and 3 kg at −1 m/s end up moving together at (6 − 3)/5 = 0.6 m/s.',
          'The energy lost is a compact formula: <strong>ΔKE = −½ · m<sub>1</sub>m<sub>2</sub>/(m<sub>1</sub>+m<sub>2</sub>) · (u<sub>1</sub> − u<sub>2</sub>)²</strong> — for our numbers, −½ × (6/5) × 16 = −9.6 J, exactly the KE the ledger shows disappearing into heat and denting. Note what the formula says: only the <em>relative</em> motion can be destroyed; the centre-of-mass motion is untouchable by internal forces.'
        ]
      },
      {
        heading: 'Auditing any collision',
        body: [
          'The professional habit: compute p and KE before; compute them after; check the books. Momentum must match (if it does not, you made an arithmetic error or an external force acted). KE after ≤ KE before, with equality only for e = 1. The deficit tells you how much energy left the mechanical account — in a car crash, that is the number that deformed metal and raised temperatures.',
          'The reverse case also exists: <strong>explosions</strong>, where a single body splits and KE increases (chemical or nuclear energy converts to kinetic) while momentum still conserves — initially at rest, the fragments fly off with zero total momentum, heavier fragments slower than light ones. Recoil, rocketry and radioactive decay are all this scenario wearing different clothes.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 2 kg cart at 3 m/s collides head-on with a 3 kg cart at −1 m/s on a frictionless track. Find the final velocities for (a) an elastic collision and (b) a perfectly inelastic one, and audit momentum and energy in each case.',
      solution: [
        'Step 1 — before: p = 2(3) + 3(−1) = 3 kg·m/s; KE = ½(2)(9) + ½(3)(1) = 10.5 J.',
        'Step 2 — (a) elastic: v<sub>1</sub> = [(2−3)(3) + 2(3)(−1)]/5 = (−3 − 6)/5 = −1.8 m/s; v<sub>2</sub> = [(3−2)(−1) + 2(2)(3)]/5 = (−1 + 12)/5 = 2.2 m/s.',
        'Step 3 — (a) audit: p = 2(−1.8) + 3(2.2) = 3 ✓; KE = 3.24 + 7.26 = 10.5 J ✓ (both conserved).',
        'Step 4 — (b) sticking: v = (m<sub>1</sub>u<sub>1</sub> + m<sub>2</sub>u<sub>2</sub>)/(m<sub>1</sub>+m<sub>2</sub>) = (6 − 3)/5 = 0.6 m/s.',
        'Step 5 — (b) audit: p = 5 × 0.6 = 3 ✓; KE = ½(5)(0.36) = 0.9 J, so ΔKE = 0.9 − 10.5 = −9.6 J (= −½·(6/5)·(3−(−1))² ✓).',
        'Answer: (a) −1.8 m/s and 2.2 m/s; (b) 0.6 m/s together, losing 9.6 J. Reasonableness check: the stuck pair drifts off at the centre-of-mass velocity, as it must.'
      ]
    },
    keyPoints: [
      'Total momentum is conserved in EVERY collision of an isolated system — elastic, inelastic or explosive.',
      'Elastic (e = 1): KE also conserved; v<sub>1</sub> − v<sub>2</sub> = −(u<sub>1</sub> − u<sub>2</sub>).',
      'Perfectly inelastic (e = 0): bodies share v = (m<sub>1</sub>u<sub>1</sub> + m<sub>2</sub>u<sub>2</sub>)/(m<sub>1</sub>+m<sub>2</sub>) and lose the maximum KE: ½·m<sub>1</sub>m<sub>2</sub>/(m<sub>1</sub>+m<sub>2</sub>)·(u<sub>1</sub>−u<sub>2</sub>)².',
      'Equal masses collide elastically by exchanging velocities; a heavy striker flings a light target to nearly twice its speed.',
      'Always audit: p must balance; KE can only fall (collisions) or rise if internal energy is released (explosions).'
    ],
    misconceptions: [
      { wrong: 'Momentum is only conserved in elastic collisions.', right: 'It is conserved in all collisions of isolated systems. Elasticity concerns kinetic energy only — momentum\u2019s conservation follows from Newton\u2019s third law, not from bounce quality.' },
      { wrong: 'Kinetic energy is always conserved in collisions.', right: 'Only in elastic ones. In everyday collisions KE dissipates into heat, sound and deformation — the stuck-together case loses the most that momentum allows.' },
      { wrong: 'The heavier cart always slows down after a collision.', right: 'It depends on masses and both velocities. Our 2 kg cart <em>reverses</em> (3 m/s → −1.8 m/s) after hitting the heavier oncoming cart; had the heavier one been at rest, the light one would bounce back for a different reason.' }
    ],
    checks: [
      {
        q: 'A 2 kg cart at 3 m/s hits a 3 kg cart at −1 m/s elastically. The final velocities are:',
        options: ['both 0.6 m/s', '−1.8 m/s and +2.2 m/s', '+1.8 m/s and −2.2 m/s', 'both 1.0 m/s'],
        answer: 1,
        why: 'Elastic formulas give v<sub>1</sub> = −1.8 m/s, v<sub>2</sub> = +2.2 m/s: momentum 3 kg·m/s and KE 10.5 J both survive. (0.6 m/s is the stuck-together answer.)'
      },
      {
        q: 'In a perfectly inelastic collision the kinetic energy loss is maximum. Where did it go?',
        options: ['destroyed — energy is not conserved', 'into heat, sound and permanent deformation', 'into extra momentum', 'into the track\u2019s motion'],
        answer: 1,
        why: 'Total energy is always conserved; mechanical (kinetic) energy is what partially converts to thermal, acoustic and deformation energy. Momentum is untouched throughout.'
      },
      {
        q: 'Two identical carts approach with equal and opposite velocities and stick together. Afterwards they:',
        options: ['move in the direction of the faster one', 'are at rest', 'move at double speed', 'bounce apart elastically'],
        answer: 1,
        why: 'Total momentum is zero before, so it is zero after: with one shared velocity, that velocity is zero. All the KE (all of it, in this symmetric case) became heat and deformation.'
      }
    ],
    faq: [
      { q: 'Why use an air track in collision experiments?', a: 'To remove external friction and gravity-components along the motion, approximating the isolated system in which momentum conservation is exact. Residual losses are why real measured "elastic" collisions show a percent or two of KE loss.' },
      { q: 'Can a collision increase kinetic energy?', a: 'Yes — if the system stores releasable energy (a spring latch, explosives, an unstable nucleus). Momentum still conserves; the extra KE comes from internal potential or chemical energy. That is an explosion, the time-reverse of a sticking collision.' }
    ]
  };

  /* -------------------------------------------------------------- 2.13 ---- */
  N.content['rocket-propulsion'] = {
    intro: [
      'A popular misconception says rockets work by pushing against the air. If that were true, spaceflight would be impossible — there is nothing to push against up there. Rockets work by momentum bookkeeping: they throw mass backwards fast, and the conservation law hands them forward momentum in exchange. The air is irrelevant; the exhaust is everything.',
      'This is mechanics with a twist — the rocket\u2019s mass keeps changing as it burns, so a = F/m keeps rising even at constant thrust. The topic ends with the Tsiolkovsky rocket equation, the logarithm that governs every mission ever flown, and the lab below lets you burn fuel at a chosen rate and check the simulated Δv against that equation.'
    ],
    sections: [
      {
        heading: 'Thrust from momentum conservation',
        body: [
          'In a small time dt, the rocket ejects mass dm backwards at exhaust speed u (relative to the rocket). The exhaust gains momentum u·dm backwards, so the rocket must gain an equal momentum forwards: its velocity rises by dv = u·dm/m. Force is momentum per unit time, so the <strong>thrust is F = u · |dm/dt|</strong> — exhaust speed times burn rate. Double either and you double the thrust; note that the rocket\u2019s own speed appears nowhere in the formula.',
          'This is Newton\u2019s third law in its purest form: rocket pushes exhaust, exhaust pushes rocket. Nothing external is needed, which is precisely why the scheme works in vacuum — and why a balloon released untied flies across the room on the same principle.'
        ]
      },
      {
        heading: 'Why the acceleration grows during the burn',
        body: [
          'With thrust fixed, a = F/m — and m is falling as fuel leaves. A rocket that starts at 3000 kg burning 50 kg/s loses a sixth of its mass in the first 10 s; the same thrust now pushes a noticeably lighter body, and the acceleration climbs accordingly. Launch vehicles feel like they keep "digging in" as they rise for exactly this reason.',
          'The lab displays m(t) live alongside the thrust so you can watch the two readouts diverge: F constant, a rising. This variable-mass behaviour is the essential difference between a rocket and the constant-mass blocks of earlier topics — and the reason the equations of motion of Topic 2.5 do not directly apply.'
        ]
      },
      {
        heading: 'The Tsiolkovsky rocket equation',
        body: [
          'Add up all the small kicks dv = u·dm/m over a whole burn and the integral is a logarithm: <strong>Δv = u ln(m<sub>0</sub>/m<sub>f</sub>)</strong>, where m<sub>0</sub> is the initial (fuelled) mass and m<sub>f</sub> the final (dry) mass. With u = 2000 m/s and a mass ratio of 3, Δv = 2000 × ln 3 = 2197 m/s. To double that Δv you need ratio 9; to triple it, ratio 27 — the tyranny of the logarithm.',
          'The equation\u2019s message: exhaust speed multiplies everything (linear gains are possible there), but mass ratios buy only logarithmic returns. That is why engineers chase better propellants and why rockets stage — dropping empty tanks improves the effective mass ratio of what remains.'
        ]
      },
      {
        heading: 'Reading the equation in practice',
        body: [
          'The mass ratio m<sub>0</sub>/m<sub>f</sub> is the fuel fraction in disguise: a rocket that is 80% fuel has m<sub>f</sub> = 0.2 m<sub>0</sub>, a ratio of 5, buying Δv = 1.61 u. Real launchers are 85–95% propellant — not by love of extremity but because ln is so unforgiving, and because gravity and drag taxes (ignored in the ideal equation) must be paid first.',
          'Our idealizations, stated plainly: no gravity, no drag, all exhaust leaving at exactly u relative to the rocket, steady burn rate. Real engines quote an "effective exhaust velocity" (or specific impulse) that folds in imperfect expansion and pressure effects — the structure of the physics survives, the constants get refined.'
        ]
      },
      {
        heading: 'Checking the equation against a simulated burn',
        body: [
          'The rocket lab runs a numerical burn: every small step it ejects dm = burn·dt kilograms and adds dv = u·dm/m to the velocity — Euler integration of the same physics the rocket equation integrates exactly. Plot the simulated v(t) against the analytic curve u ln(m<sub>0</sub>/m(t)) and the two overlap almost perfectly; the hair-thin gap is the integration error itself, shrinking as the timestep shrinks.',
          'This comparison is the honest way to "verify" a formula in a simulator: the analytic law and the numerical model were derived independently, so their agreement is evidence, not a tautology. Set u = 2000 m/s with a mass ratio of 3 and watch both curves arrive at 2197 m/s; then push the fuel fraction to 90% and see how little extra Δv the last tons of fuel buy — the logarithm made visible.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rocket in deep space has exhaust speed u = 2000 m/s, initial mass 3000 kg of which 2000 kg is fuel. (a) Find the thrust at a burn rate of 50 kg/s and the burn duration. (b) Find the ideal Δv from the Tsiolkovsky equation.',
      solution: [
        'Step 1 — thrust: F = u × burn rate = 2000 × 50 = 100,000 N = 100 kN.',
        'Step 2 — burn duration: t = fuel/rate = 2000/50 = 40 s.',
        'Step 3 — mass ratio: m<sub>0</sub>/m<sub>f</sub> = 3000/1000 = 3.',
        'Step 4 — Tsiolkovsky: Δv = u ln 3 = 2000 × 1.0986 = 2197 m/s.',
        'Answer: 100 kN for 40 s; Δv = 2197 m/s. Reasonableness check: the average acceleration is Δv/t ≈ 55 m/s², but it starts at F/m<sub>0</sub> = 33 m/s² and ends at F/m<sub>f</sub> = 100 m/s² — the growing-acceleration effect, visible in the lab\u2019s live readouts.'
      ]
    },
    keyPoints: [
      'Rockets need nothing to push against: thrust comes from ejecting mass backwards — F = u |dm/dt|.',
      'Thrust depends on exhaust speed and burn rate, NOT on the rocket\u2019s speed or the presence of air.',
      'Acceleration grows during a burn because m falls while F is constant: a = F/m(t).',
      'Tsiolkovsky: Δv = u ln(m<sub>0</sub>/m<sub>f</sub>) — u = 2000 m/s with ratio 3 gives 2197 m/s.',
      'Mass ratios buy only logarithmic Δv — hence staging and the hunt for faster exhaust.'
    ],
    misconceptions: [
      { wrong: 'Rockets push against the air (or the launch pad).', right: 'They push against their own exhaust; the reaction force is F = u|dm/dt| regardless of surroundings. In vacuum there is no air to push against — and rockets work fine there.' },
      { wrong: 'A rocket in space has nothing to push against, so it cannot accelerate.', right: 'It accelerates by momentum conservation: exhaust backwards, rocket forwards. The system\u2019s total momentum stays constant while the two halves fly apart.' },
      { wrong: 'Constant thrust means constant acceleration.', right: 'a = F/m and m keeps dropping: near burnout the same thrust produces several times the initial acceleration. Watch the lab\u2019s a readout climb at fixed F.' }
    ],
    checks: [
      {
        q: 'A rocket ejects exhaust at 2000 m/s while burning 50 kg/s. The thrust is:',
        options: ['100 kN', '40 kN', '2 kN', '1000 kN'],
        answer: 0,
        why: 'F = u |dm/dt| = 2000 × 50 = 100,000 N = 100 kN. Note the rocket\u2019s current speed is irrelevant to thrust.'
      },
      {
        q: 'With exhaust speed 2000 m/s and mass ratio m<sub>0</sub>/m<sub>f</sub> = 3, the ideal Δv is about:',
        options: ['6000 m/s', '2197 m/s', '2000 m/s', '667 m/s'],
        answer: 1,
        why: 'Δv = u ln 3 = 2000 × 1.0986 = 2197 m/s. Doubling the mass ratio to 9 would only double Δv to 4394 m/s — the logarithm\u2019s slow arithmetic.'
      },
      {
        q: 'During a long burn at constant thrust and burn rate, the rocket\u2019s acceleration:',
        options: ['stays constant', 'decreases as fuel is spent', 'increases as the mass decreases', 'drops to zero in space'],
        answer: 2,
        why: 'a = F/m with F fixed and m falling, so a rises throughout the burn — which is why the final seconds of a burn push hardest.'
      }
    ],
    faq: [
      { q: 'What is specific impulse?', a: 'A way of quoting the effective exhaust velocity: I<sub>sp</sub> = u/g<sub>0</sub>, in seconds. A chemical rocket might have u ≈ 3000–4500 m/s (I<sub>sp</sub> of 300–450 s); an ion engine reaches u of 30,000 m/s and more — feeble thrust, but a magnificent logarithm multiplier.' },
      { q: 'Why do rockets stage?', a: 'Empty tanks are dead mass that dilutes the mass ratio of the remaining stack. Dropping them raises m<sub>0</sub>/m<sub>f</sub> for the next segment, buying Δv that a single-stage design of the same fuel could never afford — the practical answer to the tyranny of ln.' }
    ]
  };

})(window.NERDLYY = window.NERDLYY || {});
