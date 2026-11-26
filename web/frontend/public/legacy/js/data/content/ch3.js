/* Nerdlyy lesson content — Chapter 3: Circular and Rotational Motion */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* ---------------- 3.1 Angular quantities ---------------- */
  N.content['angular-quantities'] = {
    intro: [
      'Describe a car moving along a straight road and metres are the natural currency: position x, displacement Δx, speed v. Now describe a fan blade, a clock hand or a spinning hard-drive platter. The blade is not going anywhere — its centre stays fixed — yet it is unmistakably moving. For such motion, angle is the natural currency: how far round, how fast round, how much faster round.',
      'This lesson builds the angular vocabulary — angular displacement θ, angular velocity ω and the radian — and then builds the two bridges (<em>v = ωr</em> and <em>s = rθ</em>) that let you translate between the spinning world and the familiar world of metres and metres-per-second at any point of a rotating body.'
    ],
    sections: [
      {
        heading: 'The radian: the natural angle',
        body: [
          'Degrees are an inheritance from Babylonian arithmetic — 360 is a wonderfully divisible number, but there is nothing physical about it. The <strong>radian</strong> is defined by geometry instead: draw an arc of length <em>s</em> on a circle of radius <em>r</em>; the angle it subtends at the centre is θ = s/r radians. Because arc length and radius both carry metres, the quotient is a pure number — the radian is dimensionless, which is why it can slip in and out of formulas without conversion factors.',
          'One full turn covers a circumference of 2πr, so <strong>1 revolution = 2π rad ≈ 6.283 rad = 360°</strong>, and 1 rad = 360°/2π ≈ 57.3°. A half turn is π rad, a quarter turn is π/2 rad. To convert any angle: multiply degrees by π/180 to get radians, and radians by 180/π to get degrees. Always set your calculator to radian mode when a formula contains ω — mixing modes is among the most common ways to lose marks in this chapter.'
        ]
      },
      {
        heading: 'Angular displacement and angular velocity',
        body: [
          '<strong>Angular displacement</strong> θ is the change of angle of a line drawn from the axis to the point of interest; it is measured in radians. A point on a wheel that turns through 3 rev has θ = 3 × 2π = 18.85 rad, whatever its distance from the axle. This is the first payoff of angular language: every point of a rigid rotating body shares the same θ, ω and α, while their linear speeds differ with radius.',
          '<strong>Angular velocity</strong> is the rate of change of angle, ω = Δθ/Δt, measured in rad/s. A fan spinning at a steady 120 rpm makes 2 revolutions each second, so ω = 2 × 2π = 12.57 rad/s. Engineers often quote rev/min (rpm): divide by 60 to get rev/s, then multiply by 2π for rad/s. Ordinary hard drives once spun at 5400 rpm, i.e. 5400/60 × 2π ≈ 565 rad/s — every point of the platter sweeps that angle each second, while a point 0.045 m from the axis travels at v = ωr ≈ 25 m/s.'
        ]
      },
      {
        heading: 'Period and frequency',
        body: [
          'For steady (uniform) rotation, two clock-like quantities describe the motion. The <strong>period</strong> T is the time for one full revolution, in seconds. The <strong>frequency</strong> f is the number of revolutions per second, in hertz (Hz). They are reciprocals: T = 1/f. The second hand of a clock has T = 60 s, f = 1/60 Hz ≈ 0.0167 Hz.',
          'Each revolution is 2π rad, so dividing 2π by the period gives the angular velocity: <strong>ω = 2π/T = 2πf</strong>. For the clock hand, ω = 2π/60 ≈ 0.105 rad/s. Watch the logic: a longer period means a slower spin, so ω sits in the denominator — students who write ω = 2πT are describing a speed-up that never happens. The same relation runs backwards: measure ω and you have T = 2π/ω for free, which is exactly how the lab below measures periods.'
        ]
      },
      {
        heading: 'The bridge: v = ωr and s = rθ',
        body: [
          'A point at radius r travels an arc s = rθ in the time the body turns through θ, so dividing by time gives its linear (tangential) speed <strong>v = ωr</strong>. Doubling the radius doubles the speed: on a vinyl record spinning at a fixed ω, the outer groove sweeps past the needle about three times faster than the label, which is why the same disc holds more music per turn outside. On a bicycle, the axle and the rim share ω, but a valve stem near the rim moves at the road speed of the bike while the axle is nearly still.',
          'The bridge also exposes a design limit: because v grows with r at fixed ω, the rim of a large, fast rotor experiences enormous centripetal acceleration (a = ω²r, the subject of Topic 3.3). A 0.30 m grinding wheel at 3000 rpm has ω ≈ 314 rad/s, and its rim acceleration is ω²r ≈ 3 × 10⁴ m/s² — some 3000 g. That is why overspeed testing matters for discs and flywheels: stress depends on ω² and r, not on mass alone.'
        ]
      },
      {
        heading: 'Assumptions behind the clean formulas',
        body: [
          'The relations s = rθ and v = ωr are exact for a <em>rigid</em> body — one whose shape does not change as it turns. Real wheels flex slightly and tyres deform, but the corrections are negligible for bookwork. The formulas also describe each point’s motion along its own circle about the axis; they say nothing about the axis itself, which may be fixed (a fan) or rolling along (a wheel on a road, treated fully in Topic 3.8).',
          'A second, silent assumption is the use of radians. The formula s = rθ is false in degrees; with θ in degrees you would need s = rθ(π/180). Every angular equation in this course quietly assumes radians, and the safest habit is to convert everything to radians at the start of a problem and convert back only for the final answer.'
        ]
      }
    ],
    workedExample: {
      problem: 'A ceiling fan turns steadily at 120 rpm. A blade tip is 0.60 m from the axis. Find (a) the angular velocity, (b) the period, (c) the tip’s linear speed, and (d) the angle swept in 2.0 minutes.',
      solution: [
        'Step 1 — given: rotation rate = 120 rpm = 120/60 = 2 rev/s; radius r = 0.60 m.',
        'Step 2 — principle: ω = 2πf with f in rev/s (hertz); T = 1/f; v = ωr; θ = ωt.',
        'Step 3 — substitution (a): ω = 2π × 2 = 12.57 rad/s.',
        'Step 3 — substitution (b, c, d): T = 1/2 = 0.50 s; v = 12.57 × 0.60 = 7.54 m/s; θ = 12.57 × 120 = 1508 rad.',
        'Answer: ω ≈ 12.6 rad/s, T = 0.50 s, v ≈ 7.5 m/s, θ ≈ 1508 rad (= 240 rev — sensible for 2 rev/s over 120 s).'
      ]
    },
    keyPoints: [
      'The radian is defined by θ = s/r; it is dimensionless, and 1 rev = 2π rad = 360°, so 1 rad ≈ 57.3°.',
      'Angular velocity ω = Δθ/Δt in rad/s; every point of a rigid body shares the same ω.',
      'Period and frequency: T = 1/f and ω = 2π/T = 2πf.',
      'Bridges to linear motion: arc s = rθ and tangential speed v = ωr.',
      'All angular formulas assume radians — set calculator mode before substituting.',
      'At fixed ω, doubling the observation radius doubles the linear speed and quadruples the centripetal acceleration a = ω²r.'
    ],
    misconceptions: [
      { wrong: 'The outer edge of a wheel spins faster than the inner hub.', right: 'The outer edge moves faster <em>along its path</em> (v = ωr is larger), but both share exactly the same angular velocity ω in rad/s — they complete each revolution together.' },
      { wrong: 'One radian is a small, fixed number of degrees like 1°.', right: '1 rad ≈ 57.3°. The radian is not a degree; it is the angle whose arc length equals the radius. Students who read "ω = 3" as "3° per second" are off by a factor of 57.' },
      { wrong: 'ω = 2πT gives angular velocity from the period.', right: 'It is the inverse: ω = 2π/T. A longer period is a slower rotation, so T must divide, not multiply. Rearranged, T = 2π/ω.' }
    ],
    checks: [
      {
        q: 'A wheel completes one revolution every 4.0 s. Its angular velocity is:',
        options: ['25.1 rad/s', '1.57 rad/s', '0.785 rad/s', '4.0 rad/s'],
        answer: 1,
        explain: 'ω = 2π/T = 6.283/4.0 = 1.57 rad/s. Watch the placement of T: it divides, because a longer period means slower rotation.'
      },
      {
        q: 'On a disc rotating at constant ω, a point at r = 0.10 m moves at 0.40 m/s. A point at r = 0.50 m moves at:',
        options: ['0.40 m/s', '0.80 m/s', '2.0 m/s', '0.08 m/s'],
        answer: 2,
        explain: 'v = ωr, and ω = v₁/r₁ = 0.40/0.10 = 4 rad/s is shared by the whole disc. So v₂ = 4 × 0.50 = 2.0 m/s.'
      },
      {
        q: 'An angle of 1.5 rad is closest to:',
        options: ['1.5°', 'about 27°', 'about 86°', 'about 172°'],
        answer: 2,
        explain: '1 rad ≈ 57.3°, so 1.5 rad ≈ 86° — nearly a quarter turn. Converting: 1.5 × 180/π = 85.9°.'
      }
    ],
    faq: [
      { q: 'Why do physicists prefer radians to degrees?', a: 'Because radians make the formulas clean and true without conversion constants: s = rθ, v = ωr and a = ω²r only hold in radians. The radian is also the natural unit for calculus — sin θ ≈ θ for small θ only when θ is in radians.' },
      { q: 'Is angular velocity a vector?', a: 'Yes — it points along the rotation axis by the right-hand rule (curl the fingers of your right hand with the rotation; the thumb gives the direction). For bookwork in one plane, treating ω as a signed scalar (anticlockwise positive) is enough.' },
      { q: 'How do I convert rpm to rad/s quickly?', a: 'Divide by 60 to get rev/s, then multiply by 2π ≈ 6.283. One combined step: rad/s = rpm × 2π/60 ≈ rpm × 0.1047. So 120 rpm ≈ 12.6 rad/s.' }
    ]
  };

  /* ---------------- 3.2 Angular kinematics ---------------- */
  N.content['angular-kinematics'] = {
    intro: [
      'A fan does not reach full speed instantly; a grinding wheel takes seconds to coast to rest; a turbine spins up through many stages. Whenever rotation rate changes, the body has an <em>angular acceleration</em> — the rotational twin of the linear acceleration you met in straight-line kinematics.',
      'The good news is that you have already done this mathematics. Replace x by θ, v by ω and a by α, and the four linear equations of motion become the four angular equations. This lesson states them, uses them for spin-up and spin-down problems, and then separates the two distinct accelerations a point on a spinning-up wheel actually feels: one changing its speed, one bending its path.'
    ],
    sections: [
      {
        heading: 'Angular acceleration',
        body: [
          '<strong>Angular acceleration</strong> is the rate of change of angular velocity: α = Δω/Δt, with units rad/s². A wheel that goes from rest to 30 rad/s in 5.0 s has α = 6.0 rad/s². Because radians are dimensionless you may see the unit written s⁻², but rad/s² is clearer and preferred. Positive α means the rotation rate increases in the anticlockwise sense; a spin-down has α and ω of opposite signs, so α comes out negative.',
          'As with ω, every point of a rigid body shares the same α — the whole wheel slows down together. Angular α is also called rotational acceleration in some texts. Keep the trio in mind as one family: θ (how far), ω (how fast), α (how the fastness changes), each in angular units, each shared across the body.'
        ]
      },
      {
        heading: 'The angular equations of motion',
        body: [
          'For constant α the four linear equations translate term by term. The set you need: <strong>ω = ω₀ + αt</strong> (velocity–time), <strong>θ = ω₀t + ½αt²</strong> (displacement–time), <strong>2αθ = ω² − ω₀²</strong> (velocity–displacement, no time) and θ = ½(ω₀ + ω)t (average velocity). Any quantity can hide in any equation, so list what is given, mark the unwanted one, and pick the equation that omits it — exactly the strategy of straight-line kinematics.',
          'Sanity-check the results physically. Spinning up from rest (ω₀ = 0) with α = 2.0 rad/s² for 3.0 s gives ω = 6.0 rad/s and θ = ½ × 2.0 × 9.0 = 9.0 rad — about 1.43 turns, which is plausible for three seconds of gentle acceleration. The third equation must agree: 2αθ = 2 × 2 × 9 = 36 = ω² = 6². Cross-checking one equation against another is the cheapest error filter available in examinations.'
        ]
      },
      {
        heading: 'Two accelerations at the rim',
        body: [
          'A point on a wheel that is speeding up feels two distinct accelerations at once. The <strong>tangential acceleration</strong> a<sub>t</sub> = αr points along the motion (forwards while spinning up, backwards while slowing) and changes the point’s <em>speed</em>. The <strong>centripetal acceleration</strong> a<sub>c</sub> = ω²r points to the axis and changes the point’s <em>direction</em>. The total acceleration is their vector sum, of magnitude √(a<sub>t</sub>² + a<sub>c</sub>²), angled inwards from the tangent.',
          'The two have very different careers during a spin-up. With α = 2.0 rad/s² and r = 0.40 m, a<sub>t</sub> = 0.80 m/s² the whole time, but a<sub>c</sub> = ω²r grows as the square of ω — at t = 3.0 s (ω = 6.0 rad/s) it has reached 36 × 0.40 = 14.4 m/s², already eighteen times the tangential value. At full speed the tangential part vanishes and the pure centripetal acceleration of uniform circular motion remains. The Angular Acceleration Lab draws both vectors live so you can watch this handover happen.'
        ]
      },
      {
        heading: 'Classic problems: spin-up and spin-down',
        body: [
          'Spin-down problems hide a useful trick: the average angular velocity is the mean of first and last, so θ = ½(ω₀ + ω)t. A grindstone at 900 rpm (ω₀ = 94.2 rad/s) braked uniformly to rest in 10 s sweeps θ = ½ × 94.2 × 10 = 471 rad = 75 revolutions while stopping. Notice how the question quietly supplies ω₀ in disguise — rpm conversions are half of every such problem.',
          'Spin-up problems from rest are even friendlier: with ω₀ = 0, θ = ½αt² and ω = αt, so dividing the two eliminates α and gives t = 2θ/ω. Electric motors quote a "time to speed" precisely this way; a motor that reaches 150 rad/s in 4.0 s has α = 37.5 rad/s² and has turned through 300 rad ≈ 48 rev getting there.'
        ]
      },
      {
        heading: 'Limits of the model',
        body: [
          'Everything above assumes α is constant. Real friction often makes α grow slightly as a wheel slows (bearing drag varies with speed), and motor torque curves are far from flat during start-up. For bookwork, "uniform angular acceleration" in the question stem is your licence to use the four equations; outside it, you need either calculus (α = dω/dt) or the area under an α–t graph.',
          'The second assumption is rigidity: each point is treated as a fixed distance r from the axis. That is what lets one α and one ω describe the whole body. For flexible or fluid systems — a stirring spoon in honey, a galaxy — different radii can shear past each other, and the clean equations give way to local descriptions.'
        ]
      }
    ],
    workedExample: {
      problem: 'An angle grinder’s disc spins at 900 rpm and is switched off, decelerating uniformly to rest in 10 s. Find (a) the initial angular velocity, (b) the angular acceleration, and (c) the number of revolutions made while stopping.',
      solution: [
        'Step 1 — given: 900 rpm = 15 rev/s; ω = 0 at t = 10 s; uniform α.',
        'Step 2 — principle: ω = ω₀ + αt and θ = ½(ω₀ + ω)t.',
        'Step 3 — substitution (a): ω₀ = 15 × 2π = 94.2 rad/s.',
        'Step 3 — substitution (b, c): α = (0 − 94.2)/10 = −9.42 rad/s²; θ = ½(94.2 + 0) × 10 = 471 rad; 471/2π = 75.0 rev.',
        'Answer: ω₀ = 94.2 rad/s, α = −9.42 rad/s² (negative: slowing), θ = 471 rad = 75 rev. Check with θ = ω₀t + ½αt² = 942 − 471 = 471 rad — consistent.'
      ]
    },
    keyPoints: [
      'Angular acceleration α = Δω/Δt in rad/s²; positive α speeds up anticlockwise rotation, negative α opposes it.',
      'For constant α: ω = ω₀ + αt, θ = ω₀t + ½αt², 2αθ = ω² − ω₀², θ = ½(ω₀ + ω)t — the linear equations with (x, v, a) → (θ, ω, α).',
      'Tangential acceleration a_t = αr changes the speed; centripetal acceleration a_c = ω²r turns the path; the total is their vector sum.',
      'During spin-up a_c grows as ω² while a_t stays fixed — the rim’s acceleration rotates from tangent-pointing to centre-pointing.',
      'Convert rpm → rad/s via × 2π/60 before substituting.',
      'The whole kit assumes a rigid body and constant α.'
    ],
    misconceptions: [
      { wrong: 'A wheel slowing down has negative angular velocity.', right: 'The <em>acceleration</em> α is negative (opposite to ω), but ω itself keeps its sign until the wheel stops. Sign confusion here wrecks both magnitude and direction of answers.' },
      { wrong: 'A point on a speeding-up wheel has only the tangential acceleration a_t = αr.', right: 'It has both: a_t along the motion plus the centripetal a_c = ω²r toward the axis. At any real spin-up speed a_c usually dominates.' },
      { wrong: 'The angular equations of motion are new formulas to memorise.', right: 'They are the linear equations with letters renamed: x → θ, v → ω, a → α. If you can solve straight-line kinematics, you have already solved these — do not learn them a second time.' }
    ],
    checks: [
      {
        q: 'A wheel starts from rest with α = 2.0 rad/s². After 3.0 s its angular velocity and angular displacement are:',
        options: ['ω = 6.0 rad/s, θ = 9.0 rad', 'ω = 6.0 rad/s, θ = 18.0 rad', 'ω = 3.0 rad/s, θ = 9.0 rad', 'ω = 2.0 rad/s, θ = 6.0 rad'],
        answer: 0,
        explain: 'ω = ω₀ + αt = 0 + 2.0 × 3.0 = 6.0 rad/s; θ = ½αt² = ½ × 2.0 × 9.0 = 9.0 rad. Cross-check: 2αθ = 36 = ω².'
      },
      {
        q: 'At that moment (ω = 6.0 rad/s), the centripetal acceleration of a point at r = 0.40 m is:',
        options: ['0.80 m/s²', '2.4 m/s²', '14.4 m/s²', '36 m/s²'],
        answer: 2,
        explain: 'a_c = ω²r = 36 × 0.40 = 14.4 m/s². (The tangential part is only a_t = αr = 0.80 m/s² — the centripetal term already dominates.)'
      },
      {
        q: 'A disc spins down uniformly from 20 rad/s to rest. Which equation gives the stopping angle without needing the time?',
        options: ['θ = ω₀t + ½αt²', '2αθ = ω² − ω₀²', 'ω = ω₀ + αt', 'θ = ω₀t'],
        answer: 1,
        explain: 'The velocity–displacement equation 2αθ = ω² − ω₀² contains no t, so it alone works without the stopping time (or eliminate t between the others).'
      }
    ],
    faq: [
      { q: 'Do I ever need degrees in these equations?', a: 'No — convert everything to radians at the start. An answer in revolutions or degrees is welcome at the end: divide rad by 2π for rev, multiply by 180/π for degrees.' },
      { q: 'How are a_t and a_c combined into one number?', a: 'They are perpendicular (one along the motion, one toward the axis), so the magnitude is the Pythagorean sum a = √(a_t² + a_c²), directed at an angle tan⁻¹(a_c/a_t) inward from the tangent. At constant ω, a_t = 0 and this collapses to pure centripetal acceleration.' },
      { q: 'Why does the rim feel so much acceleration during spin-up?', a: 'Because a_c = ω²r grows with the square of the speed. Late in the spin-up, ω is large, so a_c quickly outruns the constant a_t = αr — a factor of eighteen in the lesson’s example, and still growing until the motor reaches speed.' }
    ]
  };

  /* ---------------- 3.3 Centripetal acceleration ---------------- */
  N.content['centripetal-acceleration'] = {
    intro: [
      'Sit on a merry-go-round moving steadily. Your speedometer of the moment — the magnitude of your velocity — never changes, yet your stomach insists something is happening, and it is right. Velocity is a vector: change its direction and you have accelerated, even at constant speed. Motion in a circle is the purest example: direction turning continuously, magnitude fixed.',
      'This lesson pins down that acceleration with geometry — no dynamics, no forces yet, just the meaning of "rate of change of velocity". The result is the single most used formula of the chapter, a<sub>c</sub> = v²/r, together with its angular twin a<sub>c</sub> = ω²r and the demolition of the most persistent myth in school physics, the outward "centrifugal force".'
    ],
    sections: [
      {
        heading: 'The vector subtraction that shows the direction',
        body: [
          'Take the object at two nearby instants of its circle. Both velocity vectors have the same length v (constant speed) but point along different tangents. Copy them tail to tail and subtract: the change Δv = v₂ − v₁ is a small vector that, in the limit of a tiny time step, points <em>straight at the centre</em>. Acceleration is Δv/Δt, so the acceleration of uniform circular motion points to the centre at every instant — which is why it is called <em>centripetal</em>, from the Latin for "centre-seeking".',
          'Notice what this argument does not say: nothing pushes outward, and nothing is in equilibrium. The object is accelerating, full stop. If you froze gravity and cut the string at one instant, the body would fly off along the tangent — not along the radius — because at that instant its velocity is tangential and, with no acceleration, velocity would keep its direction.'
        ]
      },
      {
        heading: 'The magnitude: a_c = v²/r = ω²r',
        body: [
          'The same similar-triangles argument that finds the direction also finds the size: the tiny triangle of velocity changes is similar to the triangle swept by the position, giving Δv/v = Δs/r and, dividing by Δt, <strong>a<sub>c</sub> = v²/r</strong>. Substituting v = ωr gives the angular form <strong>a<sub>c</sub> = ω²r</strong>, handy when a motor’s speed is quoted in rad/s. The two forms disagree only in convenience: with v fixed, a grows when r shrinks; with ω fixed, a grows when r grows.',
          'The v² is the headline. Double the speed and the required acceleration quadruples; triple it and it is ninefold. A car taking the same bend at 80 km/h needs four times the acceleration it needed at 40 km/h — and (next lesson) four times the friction force. Radius shares the intuition: a tighter bend (smaller r) is a sharper redirection of the same speed, hence more acceleration.'
        ]
      },
      {
        heading: 'Numbers worth knowing',
        body: [
          'Ground the formula in scales. A car at 20 m/s (72 km/h) on a bend of radius 80 m has a<sub>c</sub> = 400/80 = 5.0 m/s² — about half a g, already enough to slide loose objects across the seat. The Earth orbiting the Sun (v ≈ 2.98 × 10⁴ m/s, r = 1.496 × 10¹¹ m) manages only a<sub>c</sub> ≈ 5.9 × 10⁻³ m/s²: the huge radius tames the huge speed. A washing machine at 1200 rpm (ω = 125.7 rad/s) at r = 0.25 m delivers a<sub>c</sub> ≈ 3958 m/s² — some 400 g, which is precisely how it tears water out of clothes.',
          'Try the angular form once: a laboratory centrifuge at 6000 rpm runs ω = 628 rad/s; at r = 0.10 m the sample feels ω²r ≈ 3.9 × 10⁴ m/s², near 4000 g. The lesson’s rule of thumb: whenever a question mixes rpm and radius, convert to ω first and reach for a = ω²r.'
        ]
      },
      {
        heading: 'The centrifugal mirage',
        body: [
          'In the rotating frame you <em>feel</em> flung outward, and it is tempting to draw an outward "centrifugal force" on the object. But feelings are not free-body diagrams. In the ground frame your body simply keeps going straight (Newton’s first law) while the car turns in underneath you; the door then pushes you inward, supplying your centripetal acceleration. Nothing ever pushes you outward — the apparent outward push is your own inertia meeting an inward-accelerating wall.',
          'For board and exam work, adopt the discipline now: draw only real forces (tension, friction, gravity, normal reaction), find their inward sum, and set it equal to mv²/r. "Centrifugal force" is a bookkeeping device of the rotating frame, useful to engineers but a mark-loser in inertial-frame analysis. The Circular Motion Lab is built in the ground frame: switch on the vectors and you will find no outward arrow anywhere.'
        ]
      },
      {
        heading: 'Uniform versus non-uniform circles',
        body: [
          'Uniform circular motion — constant speed — has acceleration that is purely centripetal, constant in magnitude but forever rotating to keep pointing at the centre. Non-uniform circular motion (a ball whirled faster and faster, a roller-coaster car slowing on a climb) adds the tangential acceleration a<sub>t</sub> = αr from Topic 3.2. The total acceleration then tilts ahead of the radius line, and only its inward component plays the centripetal role.',
          'The distinction matters for the next lesson’s force bookkeeping: on a speed-changing circle, the inward force component equals mv²/r <em>at that instant</em>, while the tangential component handles the speed change. Keep the two books separate and even vertical circles — the classic hardest case — reduce to careful accounting.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 0.25 kg stone is whirled uniformly on a 0.80 m string at 3.0 revolutions per second. Find (a) its angular velocity, (b) its linear speed, (c) its centripetal acceleration, and (d) the magnitude of the net force on it.',
      solution: [
        'Step 1 — given: r = 0.80 m, f = 3.0 Hz, m = 0.25 kg, uniform motion.',
        'Step 2 — principle: ω = 2πf; v = ωr; a_c = v²/r = ω²r; F_net = m a_c.',
        'Step 3 — substitution (a, b): ω = 2π × 3.0 = 18.85 rad/s; v = 18.85 × 0.80 = 15.1 m/s.',
        'Step 3 — substitution (c, d): a_c = v²/r = 227.4/0.80 = 284 m/s² (equivalently ω²r = 355.3 × 0.80 = 284 m/s²); F = 0.25 × 284 = 71 N.',
        'Answer: ω ≈ 18.8 rad/s, v ≈ 15.1 m/s, a_c ≈ 284 m/s² (≈ 29 g), F ≈ 71 N — supplied by the string tension, and about 71 times the stone’s own weight.'
      ]
    },
    keyPoints: [
      'Circular motion at constant speed still accelerates, because velocity’s direction changes: acceleration is the rate of change of the vector.',
      'Centripetal acceleration points to the centre at every instant, with magnitude a_c = v²/r = ω²r.',
      'Speed enters squared: doubling v quadruples a_c; halving r at fixed v doubles a_c.',
      'In the ground frame there is no outward force — "centrifugal force" is inertia viewed from a rotating frame.',
      'Cut the string and the body leaves along the tangent, not along the radius.',
      'On a speed-changing circle, a_c = ω²r is the inward component; the tangential a_t = αr changes the speed separately.'
    ],
    misconceptions: [
      { wrong: 'The stone flies outward along the radius when the string snaps.', right: 'It leaves along the tangent — its velocity at that instant. The acceleration was toward the centre, but velocity never was; with the force gone, the velocity simply stops changing.' },
      { wrong: 'Constant speed means no acceleration.', right: 'Acceleration is Δv/Δt for the full vector. Turning at constant speed gives Δv ≠ 0 with magnitude v²/r; only if neither speed nor direction changes is a zero.' },
      { wrong: 'Centripetal acceleration is a new kind of acceleration.', right: 'It is ordinary acceleration, merely directed. "Centripetal" names the direction of the net effect of real forces, not a new species — the same Δv/Δt that straight-line motion uses.' }
    ],
    checks: [
      {
        q: 'A cyclist takes the same bend at 8 m/s instead of 4 m/s. Her centripetal acceleration:',
        options: ['doubles', 'halves', 'quadruples', 'is unchanged'],
        answer: 2,
        explain: 'a_c = v²/r. With r fixed, v → 2v gives a_c → 4a_c: 8²/4² = 4. Speed enters squared — the most examined fact of this topic.'
      },
      {
        q: 'At the same constant speed, moving from a 40 m bend to an 80 m bend changes a_c to:',
        options: ['a_c/2', '2 a_c', '4 a_c', 'a_c/4'],
        answer: 0,
        explain: 'a_c = v²/r falls as 1/r at fixed speed, so doubling r halves it. (The turn is gentler — the same redirection spread over more distance and time.)'
      },
      {
        q: 'A ball on a string moves in a horizontal circle at constant speed. The net force on the ball points:',
        options: ['outward, away from the centre', 'along the velocity', 'toward the centre', 'zero — the motion is steady'],
        answer: 2,
        explain: 'The acceleration is centripetal, so by Newton’s second law the net force points to the centre, supplied here by the string tension. "Steady" refers to speed only — the direction is changing.'
      }
    ],
    faq: [
      { q: 'Which form should I use, v²/r or ω²r?', a: 'Use whichever matches the given data: speeds in m/s favour v²/r; rotation rates in rad/s or rpm favour ω²r (after converting rpm). They are the same formula linked by v = ωr.' },
      { q: 'Is centrifugal force always wrong?', a: 'Not "wrong" so much as frame-dependent. In the rotating frame it is a useful invented force that makes Newton’s laws work. In the inertial (ground) frame it does not exist, and exam free-body diagrams must omit it.' },
      { q: 'Can a_c be huge even at modest speed?', a: 'Yes — small r is the culprit. At 2 m/s on a 0.02 m circle (a small pulley), a_c = 200 m/s². Sharp curves and small radii concentrate redirection.' }
    ]
  };

  /* ---------------- 3.4 Centripetal force ---------------- */
    N.content['centripetal-force'] = {
    intro: [
      'Acceleration without a cause is forbidden in Newton’s world: if a body accelerates toward the centre of its circle, some real, identifiable force must be pushing or pulling it there. That is the whole of this lesson. The formula F<sub>c</sub> = mv²/r is not a new law of nature — it is Newton’s second law applied to circular motion, a demand slip that some familiar force must satisfy.',
      'The physics skill here is recognition: learn to see which force plays the centripetal role in each situation — string tension for a whirling ball, friction for a car on a flat bend, gravity for a satellite, the normal reaction (with help from banking) on a speedway turn — and then write the second law for the inward direction. We finish with the vertical circle, where the required force changes around the loop and a minimum speed appears as if by magic.'
    ],
    sections: [
      {
        heading: 'F = mv²/r as a requirement',
        body: [
          'Multiply the centripetal acceleration by mass and you have the net inward force a circular path demands: <strong>F<sub>c</sub> = m v²/r</strong>, directed to the centre. The phrase "centripetal force" names a role, not a species. It is like saying "the supporting force" — in different scenes that role is played by tension, friction, gravity or a normal reaction, and sometimes by a combination.',
          'The bookkeeping rule for every circular-motion problem: draw the real forces, take their components along the inward radius, and set the sum equal to mv²/r. A 1000 kg car at 15 m/s on a 60 m bend needs F = 1000 × 225/60 = 3750 N inward — about 38% of its weight — and on a flat road only friction can supply it. If the available friction is smaller, the demanded force cannot be met and the car slides on a wider curve: the "outward skid" is really straight-line inertia outpacing an insufficient inward force.'
        ]
      },
      {
        heading: 'The flat curve and its speed limit',
        body: [
          'On an unbanked bend the inward force is sideways friction, with a maximum of μmg (μ times the normal reaction mg). Setting μmg = mv²/r cancels the mass and leaves <strong>v<sub>max</sub> = √(μgr)</strong> — the fastest any car can take that bend, whatever its mass or engine. With μ = 0.70 and r = 50 m, v<sub>max</sub> = √(0.70 × 9.8 × 50) = 18.5 m/s ≈ 67 km/h; wet asphalt (μ ≈ 0.40) drops it to about 14 m/s.',
          'Study the formula’s logic. A heavier car has more friction available but needs proportionally more force — the mass cancels, so a truck and a small car share the same limit. Better tyres raise μ; a wider radius raises r. Neither speed record nor horsepower appears: no engine can help once friction is the only inward force. That is the silent physics of every hairpin warning sign.'
        ]
      },
      {
        heading: 'Banked curves: letting geometry help',
        body: [
          'Race tracks and railway curves tilt the surface so the normal reaction leans inward and gains a component toward the centre even with zero friction. Resolving N on a bank angled θ: N sin θ = mv²/r and N cos θ = mg. Dividing gives the <strong>design speed</strong> v² = g r tan θ, at which the turn needs no friction at all — you could round it on wet ice.',
          'At other speeds friction patches the difference: below design speed friction acts up-slope (preventing an inward slide), above it friction acts down-slope. At 25 m/s on a 100 m curve banked at 10°, tan θ ≈ 0.176 gives a design speed of √(9.8 × 100 × 0.176) ≈ 13 m/s — well below, so friction must act up-slope, and enough of it must exist. Banked problems are pure component bookkeeping: resolve along and perpendicular to the road surface, then apply the inward rule.'
        ]
      },
      {
        heading: 'Vertical circles and the minimum speed',
        body: [
          'Whirl a ball in a <em>vertical</em> circle and the force bookkeeping rotates with it. At the top, both gravity and tension point toward the centre (downward), so T + mg = mv²/r; at the bottom, tension points up while gravity points down, so T − mg = mv²/r. The string is therefore tightest at the bottom — where it must both support the weight and turn the path — and slackest at the top.',
          'Now let the tension at the top fall to the smallest value a string can manage: zero (a string cannot push). Then gravity alone supplies the centripetal force, mg = mv²/r, and the mass cancels to give <strong>v<sub>min</sub> = √(gr)</strong> at the top. Any slower and gravity over-supplies the turn: the object leaves the circle and becomes a projectile. A 0.90 m bucket swung overhead needs v ≥ √(9.8 × 0.90) ≈ 3.0 m/s at the top for the water to stay in — the water is not "held down"; the bucket is simply falling with it while curving.'
        ]
      },
      {
        heading: 'Spin cycles and centrifuges',
        body: [
          'A washing machine’s drum is perforated. Spin it fast and the clothes are pressed against the wall by the normal reaction — which plays the centripetal role — but the water at the holes finds no wall to be pressed by, so no inward force acts on it: it continues along the tangent and escapes. That is the honest account of "centrifugal drying": the drum pulls the clothes into a circle and cannot do the same for water at the holes.',
          'Laboratory centrifuges run the same logic to thousands of g: the tube walls supply the inward force to the sample, and particles that "want" to move straight (less dense fluid, more dense particles responding to buoyancy differences) migrate accordingly. In every case the analysis is the same two questions: which real force points inward here, and what does mv²/r demand of it?'
        ]
      }
    ],
    workedExample: {
      problem: 'A 1000 kg car takes a flat (unbanked) curve of radius 60 m at 15 m/s. Find (a) the required centripetal force, (b) the minimum friction coefficient that keeps it on the circle, and (c) the maximum speed for that same coefficient.',
      solution: [
        'Step 1 — given: m = 1000 kg, v = 15 m/s, r = 60 m, flat road so friction alone supplies F_c.',
        'Step 2 — principle: F_c = mv²/r; friction limit μmg = mv²/r gives μ = v²/(gr); v_max = √(μgr).',
        'Step 3 — substitution (a): F_c = 1000 × 15²/60 = 1000 × 225/60 = 3750 N.',
        'Step 3 — substitution (b, c): μ_min = v²/(gr) = 225/(9.8 × 60) = 0.38; v_max = √(0.38 × 9.8 × 60) = 15 m/s (self-consistent — it is the given speed).',
        'Answer: F_c = 3750 N inward; μ_min ≈ 0.38; at that μ the car is already at its limit — any faster it slides outward (along a tangent, not radially).'
      ]
    },
    keyPoints: [
      'F_c = mv²/r is Newton’s second law for the inward direction, not a new force.',
      'Identify the real force playing the centripetal role: tension (string), friction (flat curve), gravity (orbits), normal reaction (banked turn, loop, centrifuge wall).',
      'Flat-curve speed limit: μmg = mv²/r → v_max = √(μgr) — independent of mass.',
      'Banked design speed (no friction needed): v² = gr tan θ.',
      'Vertical circle: T + mg = mv²/r at the top (loosest string), T − mg = mv²/r at the bottom (tightest); v_min = √(gr) at the top for a string or bucket.',
      'Water leaves a spin-dryer because at the holes no inward force exists to bend its path — it follows the tangent.'
    ],
    misconceptions: [
      { wrong: 'A skidding car is pushed outward by centrifugal force.', right: 'Friction failed to supply the mv²/r the curve demanded, so the car continues along its tangent while the road curves away. Nothing pushes it outward; it is under-steering its own inertia.' },
      { wrong: 'At the top of a loop, gravity and centripetal force are two separate forces to add.', right: 'Gravity is a real force; "centripetal force" is the required net inward total. At the top you write T + mg = mv²/r — gravity is part of the supply, not an extra alongside the demand.' },
      { wrong: 'Heavier cars corner better because they press down harder.', right: 'On a flat curve both the available force (μmg) and the required force (mv²/r) scale with mass, which cancels: v_max = √(μgr) depends only on μ, g and r. Weight distribution and tyres matter; mass alone does not.' }
    ],
    checks: [
      {
        q: 'A 2.0 kg ball on a 0.50 m string moves at 5.0 m/s in a horizontal circle. The tension is:',
        options: ['20 N', '50 N', '100 N', '10 N'],
        answer: 2,
        explain: 'T = F_c = mv²/r = 2.0 × 25/0.50 = 100 N. Tension must supply the entire inward demand on a horizontal circle (gravity is perpendicular to it).'
      },
      {
        q: 'Dry asphalt offers μ = 0.80. The fastest a car can round a flat 25 m bend is about:',
        options: ['11 m/s', '14 m/s', '20 m/s', '28 m/s'],
        answer: 1,
        explain: 'v_max = √(μgr) = √(0.80 × 9.8 × 25) = √196 ≈ 14 m/s (≈ 50 km/h). Mass cancels — the answer applies to any car.'
      },
      {
        q: 'At the top of a vertical circle, the minimum speed for the motion to stay circular is:',
        options: ['√(2gr)', '√(gr)', '√(gr/2)', '2√(gr)'],
        answer: 1,
        explain: 'Set the string tension to zero at the top: mg = mv²/r → v_min = √(gr). Gravity alone supplies the centripetal force; any slower and the path opens into a projectile arc.'
      }
    ],
    faq: [
      { q: 'Why is F_c = mv²/r sometimes larger than the weight of the object?', a: 'Because v²/r can be any size at all — it is set by how fast the object is whipped round. At high speed the demand exceeds mg, which is exactly why strings snap (tension cannot keep up) and wings generate extra lift inside loops.' },
      { q: 'Does banking remove the need for friction entirely?', a: 'Only at the design speed v² = gr tan θ. Faster and the car tends to slide up the bank, so friction must act down-slope; slower and friction acts up-slope. Banking reduces, but does not eliminate, the friction requirement.' },
      { q: 'In the bucket-over-head stunt, does the water need something pushing it up to stay in?', a: 'No — at the top the water needs a downward force, which gravity supplies. If v ≥ √(gr), gravity’s pull is just right (or more than enough, with the bucket floor adding the rest) to keep the water curving with the bucket.' }
    ]
  };

  /* ---------------- 3.5 Gravitation ---------------- */
  N.content['gravitation'] = {
    intro: [
      'The same physics that anchors you to your chair steers the Moon around the Earth and folds galaxies into spirals. Newton’s leap in the Principia (1687) was to claim that the force making an apple fall is <em>identical in kind</em> to the force holding the Moon in orbit — one law, universal, reaching across the 384,000 km of apparently empty space.',
      'This lesson states Newton’s law of universal gravitation, turns it into the useful notion of gravitational field strength g = GM/r², and works through the calculations examiners love: g at altitude, on other planets, and inside the thought that an orbiting astronaut is not beyond gravity at all — at the ISS altitude, Earth’s pull is still about 89% of its surface value.'
    ],
    sections: [
      {
        heading: 'The universal law',
        body: [
          'Between any two point masses (or spherically symmetric bodies, with r the centre-to-centre distance) there is an attractive force along the line joining them: <strong>F = G m₁m₂/r²</strong>, with G = 6.674 × 10⁻¹¹ N·m²·kg⁻². The constant is tiny — gravity is by far the weakest fundamental interaction — but it never cancels (no negative mass), never shields, and accumulates over astronomical amounts of matter until it rules the cosmos.',
          'Every feature of the formula earns exam marks. It is proportional to each mass (double either one, double the force). It is inverse-square: double the separation and the force quarters; triple it and it falls to a ninth. And it is a mutual interaction: the Earth pulls the Moon with exactly the force the Moon pulls the Earth (Newton’s third law) — the Moon’s smaller mass just means it does the visible accelerating. Between Earth (5.97 × 10²⁴ kg) and Moon (7.35 × 10²² kg) at r = 3.84 × 10⁸ m, the force works out to F ≈ 2.0 × 10²⁰ N, and both bodies orbit their common centre of mass, which sits inside the Earth.'
        ]
      },
      {
        heading: 'Force versus field strength',
        body: [
          'Confusing F and g costs more marks than any other slip in this topic, so separate them once and for all. <strong>Force</strong> F = GMm/r² is in newtons and belongs to a <em>pair</em> of masses. <strong>Field strength</strong> is what you get per unit of test mass: divide F by m and the test mass vanishes, leaving <strong>g = GM/r²</strong> in m/s² (equivalently N/kg) — a property of a <em>location</em>, telling what the field would do to each kilogram placed there.',
          'At Earth’s surface, g = GM/R² = 6.674 × 10⁻¹¹ × 5.97 × 10²⁴/(6.371 × 10⁶)² ≈ 9.82 m/s². The formula also explains the variation of g across the universe: on the Moon (M = 7.35 × 10²² kg, R = 1.737 × 10⁶ m) it is 1.62 m/s², about one sixth of Earth’s; on Mars, 3.72 m/s²; on Jupiter, about 24.8 m/s². Weight is mg and genuinely changes from world to world; mass never does.'
        ]
      },
      {
        heading: 'Gravity at altitude',
        body: [
          'Because g falls as 1/r² with distance from the centre, climbing to altitude h puts you at r = R + h and weakens gravity by the factor (R/(R+h))². At 400 km — the ISS — the factor is (6371/6771)² ≈ 0.886, giving g ≈ 8.69 m/s², some 89% of the surface value. At the height of geostationary satellites (about 35,800 km above the surface) it is down to roughly 0.22 m/s², and at the Moon’s distance a mere 0.0027 m/s².',
          'Note what this does <em>not</em> say. Space stations are not parked where gravity ends — there is no such place. "Zero gravity" in orbit is an appearance caused by free fall, the business of Topic 3.7. When a question asks for the force on a satellite, compute the local g and multiply by its mass: a 1200 kg satellite at 400 km feels F = 1200 × 8.69 ≈ 1.04 × 10⁴ N, and that very force is what curves its path into an orbit.'
        ]
      },
      {
        heading: 'Weighing the world: G and the Cavendish experiment',
        body: [
          'Newton could compute the product GM for the Earth from planetary-type data, but the value of G itself — and with it the mass of the Earth — had to wait until Henry Cavendish (1798) measured the tiny attraction between lead spheres with a torsion balance. Once G was known, the Earth’s mass followed from g = GM/R², which is why Cavendish’s experiment is famously described as "weighing the Earth". It also opened the census of the universe: orbital data plus G let astronomers literally weigh the Sun (from Earth’s orbit) and, by the same trick, exoplanets and even the black hole at our galaxy’s centre.',
          'The measurement is a triumph of patience — the force between laboratory-sized balls is of order 10⁻⁷ N, about the weight of a large grain of sand — and a reminder that G is the least precisely known of physics constants. None of this uncertainty reaches your bookwork: use the quoted value and keep three significant figures.'
        ]
      },
      {
        heading: 'Limits and assumptions',
        body: [
          'The 1/r² law with centre-to-centre r is exact for point masses and for uniform spheres (a beautiful result of Newton’s, the shell theorem: outside any spherically symmetric body the field is as if all mass sat at the centre). Close to a lumpy asteroid, a cubical planet or inside a mine shaft, the clean form needs correction — inside a uniform sphere, g actually falls linearly to zero at the centre.',
          'Second, gravitation is not the only force in town: for atoms, nuclei and everyday chemistry, electrostatics utterly dominates (two protons repel electrically ~10³⁶ times harder than they attract gravitationally). Universal gravitation earns its name only where mass is huge and charge is balanced — the domain of planets, stars and galaxies.'
        ]
      }
    ],
    workedExample: {
      problem: 'The Moon has mass 7.35 × 10²² kg and orbits the Earth (mass 5.97 × 10²⁴ kg) at a mean centre-to-centre distance of 3.84 × 10⁸ m. Find (a) the gravitational force between them, and (b) the acceleration this force gives the Earth.',
      solution: [
        'Step 1 — given: m_E = 5.97 × 10²⁴ kg, m_M = 7.35 × 10²² kg, r = 3.84 × 10⁸ m, G = 6.674 × 10⁻¹¹ N·m²·kg⁻².',
        'Step 2 — principle: F = G m_E m_M / r²; then a = F/m_E for the Earth’s share.',
        'Step 3 — substitution (a): numerator = 6.674 × 10⁻¹¹ × 5.97 × 10²⁴ × 7.35 × 10²² = 2.93 × 10³⁷; r² = 1.475 × 10¹⁷; F = 2.93 × 10³⁷ / 1.475 × 10¹⁷ = 1.99 × 10²⁰ N.',
        'Step 3 — substitution (b): a = F/m_E = 1.99 × 10²⁰ / 5.97 × 10²⁴ = 3.3 × 10⁻⁵ m/s².',
        'Answer: F ≈ 2.0 × 10²⁰ N — the same magnitude on each body — but the Earth, 81 times more massive, accelerates only 3.3 × 10⁻⁵ m/s², which is why the Earth-Moon system pivots on a point inside the Earth.'
      ]
    },
    keyPoints: [
      'F = Gm₁m₂/r², G = 6.674 × 10⁻¹¹ N·m²·kg⁻²; attractive, along the join, mutual (third law).',
      'Inverse-square: double r → quarter F; forces on the two masses are equal and opposite though accelerations differ.',
      'Field strength g = GM/r² (m/s² or N/kg) is force per unit mass at a location; weight = mg.',
      'At altitude h: r = R + h, so g shrinks by (R/(R+h))² — at 400 km, g ≈ 8.7 m/s², still 89% of surface gravity.',
      'Spheres act as point masses at their centres (shell theorem); r is always centre-to-centre, never altitude.',
      'G was measured by Cavendish; from it, planet masses follow.'
    ],
    misconceptions: [
      { wrong: 'Astronauts float because there is no gravity in space.', right: 'At the ISS the field is ~8.7 m/s². They float because they and the station are in free fall together — gravity is the very reason the orbit exists.' },
      { wrong: 'The Earth pulls the Moon harder than the Moon pulls the Earth, because Earth is bigger.', right: 'The forces are exactly equal — Gm₁m₂/r² is symmetric. The Moon’s smaller mass only makes its acceleration larger: a = F/m.' },
      { wrong: 'g = 9.8 m/s² everywhere near Earth, including in orbit.', right: 'g falls as 1/r² from the centre. At 400 km up it is ~8.7 m/s² and at geostationary altitude ~0.22 m/s². The value 9.8 belongs to the surface (and varies slightly even there with latitude and geology).' }
    ],
    checks: [
      {
        q: 'The distance between two masses is doubled. The gravitational force becomes:',
        options: ['half', 'one quarter', 'double', 'unchanged'],
        answer: 1,
        explain: 'F ∝ 1/r², so r → 2r gives F → F/4. Triple the distance and it falls to a ninth.'
      },
      {
        q: 'Gravitational field strength g = GM/r² differs from gravitational force F = GMm/r² because:',
        options: ['g is in newtons and F in metres', 'g is the force per unit mass at a point; F needs an actual second mass', 'they are the same quantity', 'g only works on planets'],
        answer: 1,
        explain: 'Divide F by the test mass m and it cancels: g (m/s² = N/kg) describes the location alone, while F (N) is the pull on a specific body placed there.'
      },
      {
        q: 'Compared with its surface value, Earth’s gravitational field at height 400 km (r = 6771 km vs 6371 km) is about:',
        options: ['zero', 'about 11% weaker', 'about half', 'about twice'],
        answer: 1,
        explain: 'g scales as 1/r²: (6371/6771)² ≈ 0.886, so g ≈ 8.7 m/s² — an 11% reduction, not an absence.'
      }
    ],
    faq: [
      { q: 'Why is G so small — and why does gravity still run the universe?', a: 'G is small per kilogram-pair, but mass is always positive and adds up: a planet has ~10²⁴ kg of it. Electric charges cancel almost perfectly in bulk matter, so on large scales gravity, however weak, is the only force left standing.' },
      { q: 'Does the 1/r² law hold inside a planet?', a: 'Not in that simple form. Only the mass below your radius pulls net-inward (shell theorem), so inside a uniform sphere g drops roughly linearly to zero at the centre. The surface is where g is maximal.' },
      { q: 'How do we know the masses of other planets?', a: 'From orbits: a moon (or spacecraft) of a planet follows T² = 4π²r³/GM, so measuring its period and radius yields M = 4π²r³/(GT²). Cavendish calibrated G; the sky supplied the rest.' }
    ]
  };

  /* ---------------- 3.6 Satellite motion ---------------- */
  N.content['satellite-motion'] = {
    intro: [
      'Newton’s own thought experiment still beats any animation: fire a cannonball horizontally from a tall mountain. Faster shots land farther; fast enough and the curvature of its fall matches the curvature of the Earth — the ball keeps falling and keeps missing the ground. That is all an orbit is: free fall without end. Every satellite, the Moon and the ISS are projectiles with a horizontal speed so large that the Earth falls away beneath them.',
      'This lesson derives the two orbit formulas that follow from "gravity is the centripetal force" — orbital speed v = √(GM/r) and Kepler’s third law T² = 4π²r³/GM — then applies them to real machines: the ISS’s 92-minute sprint, GPS satellites ticking around every 12 hours, and the geostationary belt where a satellite hangs permanently over one spot of the equator.'
    ],
    sections: [
      {
        heading: 'Deriving the orbital speed',
        body: [
          'For a circular orbit of radius r (always from the <em>centre</em> of the Earth), gravity supplies exactly the centripetal demand: GMm/r² = mv²/r. The satellite mass cancels — big or small, all satellites at the same radius need the same speed — leaving <strong>v = √(GM/r)</strong>. The mass of the central body sets the scale: orbiting Earth at 400 km altitude (r = 6.77 × 10⁶ m) requires v = √(3.986 × 10¹⁴/6.77 × 10⁶) ≈ 7670 m/s, while the Moon, forty times farther out, ambles along at about 1.0 km/s.',
          'Read the formula’s shape: higher orbits are <em>slower</em>. Speed falls as 1/√r even though the force also falls — a counter-intuitive consequence worth testing in the lab below. Combined with the circumference 2πr, the speed gives the period T = 2πr/v, about 5545 s (92.4 minutes) for the ISS radius. Sixteen sunrises a day is the perk.'
        ]
      },
      {
        heading: 'Kepler’s third law',
        body: [
          'Squaring the period and substituting the speed gives <strong>T² = 4π²r³/(GM)</strong>: the square of the orbital period is proportional to the cube of the orbital radius. Kepler found this pattern in planetary data in 1619, decades before Newton explained it; Newton’s contribution was the constant, 4π²/GM, which turns a proportionality into a working equation and a weighing machine — measure any orbit’s T and r and you have weighed the central body.',
          'Check it on neighbours. The Moon: r = 3.84 × 10⁸ m gives T = 2π√(r³/GM) ≈ 2.36 × 10⁶ s = 27.3 days — correct. A GPS satellite at r = 2.66 × 10⁷ m gives T ≈ 4.32 × 10⁴ s ≈ 11 h 59 min, the familiar half-day rhythm that makes 24-satellite coverage possible. The law is also the astronomer’s ruler: exoplanet orbits yield star masses, and stellar orbits around the galactic centre revealed the four-million-solar-mass black hole there.'
        ]
      },
      {
        heading: 'The geostationary orbit',
        body: [
          'A communications satellite is only useful over one place if its orbit matches Earth’s rotation: one lap per sidereal day (23 h 56 min 4 s = 86 164 s), in the equatorial plane, going the same way (west to east). Solve T² = 4π²r³/GM for r and you get <strong>r ≈ 4.22 × 10⁷ m</strong>, measured from Earth’s centre — about 35 800 km above the equator. The speed there is v = √(GM/r) ≈ 3070 m/s, a leisurely stroll compared with the ISS.',
          'The distance is the point: that single radius (the "Clarke belt", after the science-fiction author who first proposed it in 1945) is the only place where hovering is free. Antennas point once and never move, which is why the belt is crowded, regulated and running out of slots. Off the equator or off the period, and the satellite traces a figure-of-eight in the sky — usable by tracking dishes, useless for broadcast TV.'
        ]
      },
      {
        heading: 'Ellipses and the energy ledger',
        body: [
          'Launch at exactly √(GM/r) and the orbit is a circle; anything else, and Newton’s gravity curves the path into an <em>ellipse</em> with the Earth at one focus (Kepler’s first law). A touch slow and the far side dips toward Earth; a touch fast and it rises. In between, the satellite trades speed for altitude and back — moving fastest at its lowest point (perigee) and slowest at its highest (apogee), as Kepler’s second law (equal areas in equal times) demands.',
          'Speed the launch up by a further factor √2 and the total energy reaches zero: the ellipse opens into a parabola and the craft escapes on a never-returning path — the escape velocity of Topic 4. The bookkeeping uses energy: total mechanical energy of a circular orbit is E = −GMm/(2r), negative because the satellite is bound. Moving a satellite to a higher orbit means <em>adding</em> energy — and counter-intuitively it then travels slower, the energy going into climbing rather than speed.'
        ]
      },
      {
        heading: 'Orbital reality checks',
        body: [
          'Real orbits are perturbed: Earth’s equatorial bulge drags orbital planes around, the atmosphere nibbles low orbits (the ISS loses ~2 km of altitude per month and needs re-boosts), and the Moon and Sun add their tugs. None of this overturns the circular ideal — it decorates it, and mission designers spend their careers on the decorations. For bookwork, the model "point Earth, inverse-square gravity, vacuum" is exactly right.',
          'One more honest note: simulations of orbits, including the lab below, integrate Newton’s law numerically — step by step, not with a closed formula. The ellipse you see is the <em>law’s</em> prediction, emerging from local F = ma at each instant, which is precisely how Newton’s contemporaries first believed the result.'
        ]
      }
    ],
    workedExample: {
      problem: 'A GPS satellite orbits at r = 2.66 × 10⁷ m from Earth’s centre (GM = 3.986 × 10¹⁴ m³/s²). Find (a) its orbital speed and (b) its period in hours.',
      solution: [
        'Step 1 — given: r = 2.66 × 10⁷ m; GM_E = 3.986 × 10¹⁴ m³/s².',
        'Step 2 — principle: v = √(GM/r); T = 2πr/v (or T² = 4π²r³/GM).',
        'Step 3 — substitution (a): GM/r = 3.986 × 10¹⁴/2.66 × 10⁷ = 1.50 × 10⁷; v = √(1.50 × 10⁷) = 3.87 × 10³ m/s.',
        'Step 3 — substitution (b): T = 2π × 2.66 × 10⁷ / 3.87 × 10³ = 4.32 × 10⁴ s = 12.0 h.',
        'Answer: v ≈ 3.87 km/s and T ≈ 12.0 h — the half-day period GPS architecture depends on. Sanity check: r is about 4.2 Earth radii, and 4.2^1.5 ≈ 8.6, so T ≈ (28/8.6)×... the period sits sensibly between the ISS (1.5 h) and the Moon (27 d) on the T ∝ r^1.5 ladder.'
      ]
    },
    keyPoints: [
      'Orbits are free fall: gravity supplies the centripetal force, GMm/r² = mv²/r.',
      'Circular orbital speed v = √(GM/r) — independent of the satellite’s mass; higher orbits are slower.',
      'Kepler’s third law: T² = 4π²r³/GM; r is always from the centre of the central body.',
      'Geostationary: T = 86 164 s (sidereal day), equatorial, west-to-east → r ≈ 4.22 × 10⁷ m, ~35 800 km above the equator.',
      'Off-circular launch speeds give ellipses (Kepler I), with fastest speed at perigee; at √2 × v_circ the orbit escapes.',
      'Total orbital energy E = −GMm/2r; raising an orbit adds energy while the speed itself drops.'
    ],
    misconceptions: [
      { wrong: 'Satellites need a continuous push to keep orbiting.', right: 'In vacuum, the launch momentum is never spent: gravity is always perpendicular to the motion (circular case), changing direction but not speed. Rockets are for launch and orbit changes only.' },
      { wrong: 'Higher orbits must be faster, like a stone whirled on a longer string.', right: 'Gravity weakens with r, and the balance GMm/r² = mv²/r gives v = √(GM/r): higher orbits are slower. The ISS (400 km) races at 7.7 km/s; geostationary craft (35 800 km) manage only 3.1 km/s.' },
      { wrong: 'The geostationary radius is measured from the ground.', right: 'It is from the centre: r ≈ 42 164 km, i.e. 35 800 km of altitude. All orbit formulas use centre-to-centre distance — add Earth’s radius R = 6371 km to any altitude before substituting.' }
    ],
    checks: [
      {
        q: 'A satellite in a circular orbit at radius r has speed v. At radius 4r the circular speed is:',
        options: ['4v', '2v', 'v/2', 'v/4'],
        answer: 2,
        explain: 'v = √(GM/r) falls as 1/√r, so quadrupling r halves the speed. (The period, though, grows as r^1.5 — eightfold here.)'
      },
      {
        q: 'Two satellites — 500 kg and 5000 kg — share the same circular orbit radius. Their speeds are:',
        options: ['the 5000 kg one is ten times slower', 'the 500 kg one is much faster', 'identical', 'impossible to compare without more data'],
        answer: 2,
        explain: 'Setting GMm/r² = mv²/r cancels the satellite mass completely: v = √(GM/r). Orbit geometry, not cargo, sets the speed.'
      },
      {
        q: 'For a satellite to hang motionless over one point of the equator, its orbital period must be:',
        options: ['exactly 24 hours of solar time', 'one sidereal day, 23 h 56 min', 'one year', '12 hours'],
        answer: 1,
        explain: 'Earth turns once relative to the stars in 86 164 s; matching that (not the 24 h solar day, which includes orbital motion around the Sun) puts the satellite at r ≈ 42 164 km, apparently fixed in the sky.'
      }
    ],
    faq: [
      { q: 'Why does the ISS not fall down if it is constantly falling?', a: 'It falls exactly as fast as the Earth curves away beneath its path — that is the definition of an orbit. It does lose altitude slowly to air drag and needs occasional rocket re-boosts.' },
      { q: 'What if you launch a satellite faster than circular speed but below escape speed?', a: 'The path becomes an ellipse with the launch point as its lowest point (perigee). At the opposite end it slows to its minimum speed at apogee, then returns — Kepler’s equal-area law in action. The lab below lets you try exactly this.' },
      { q: 'Is escape velocity really a velocity?', a: 'It is the minimum launch speed for zero total energy (unbound path) from a given radius — a number, not a law about direction. Earth’s surface value is 11.2 km/s; from the ISS orbit it is only √2 × 7.67 ≈ 10.8 km/s.' }
    ]
  };

  /* ---------------- 3.7 Weightlessness ---------------- */
  N.content['weightlessness'] = {
    intro: [
      'Ask any astronaut what they remember and the word is "floating". Yet the previous lesson computed that at the ISS’s altitude Earth’s gravity still pulls with 89% of its surface strength. Nothing about gravity is missing up there — what is missing is the <em>reaction</em> that normally presses you against the floor. Understanding that distinction, between true weight and apparent weight, is the whole of this lesson.',
      'The same physics that explains the float also suggests a cure: if weightlessness is a problem (and for long missions it is — bones thin, muscles slack), then spin the spacecraft. A rotating station presses its occupants against the outer wall, and the wall’s inward push mimics gravity faithfully enough to fool a human body. We will design one, numbers and all.'
    ],
    sections: [
      {
        heading: 'True weight versus apparent weight',
        body: [
          'Your <strong>true weight</strong> is the gravitational force itself, mg, and it follows you everywhere — 700 N for a 70 kg person on the ground, still 620 N at ISS altitude. Your <strong>apparent weight</strong> is what a scale reads: the contact force pushing back on you. Stand still and the two match. Ride a lift accelerating upward at a and the floor must both support you and accelerate you: N = m(g + a) — you feel heavy. Let the lift drop with the cable cut: N = 0, the scale reads zero, and you float <em>while gravity acts on you at full strength</em>.',
          'So "weightlessness" is a misnomer for what physicists call <em>apparent</em> weightlessness, and its cause is always the same: free fall. Any object falling freely under gravity alone (lift, plane in a parabolic arc, spacecraft) provides no floor reaction, and everything inside floats relative to it. Fairground drops and the "vomit comet" aircraft sell this sensation for seconds; orbit makes it permanent.'
        ]
      },
      {
        heading: 'Orbit: falling with style, forever',
        body: [
          'A spacecraft is a projectile in free fall whose horizontal speed (7.7 km/s for the ISS) is so great that the Earth curves away exactly as fast as the ship falls toward it. Gravity remains the only force — it is doing all the work of steering the orbit — and with no contact force anywhere, astronaut and ship and dropped pen all share the same acceleration and drift together. This is why mission control says "microgravity", not "zero-g": tiny residual forces (air drag, tidal differences across the cabin) remain.',
          'The logic inverts a common cartoon. Gravity is not absent in orbit; gravity is <em>essential</em> to it. Switch gravity off and the spacecraft would fly off along a tangent, ending the float in an instant. If you want a place where gravity truly vanishes, you must travel infinitely far from all mass — and even the 89% figure at ISS altitude shows how slowly it fades.'
        ]
      },
      {
        heading: 'Artificial gravity: spin the room',
        body: [
          'A rotating habitat mimics gravity without any mass at all. Stand on the inner wall of a spinning ring of radius r and the wall pushes you inward — toward the rotation axis — with force mω²r, exactly the centripetal push needed to turn you in a circle. You interpret that push as a floor; "down" is outward, away from the axis. The simulated strength is <strong>g_art = ω²r = 4π²r/T²</strong>, so a 100 m radius station turning with period T = 20 s produces 4π² × 100/400 ≈ 9.87 m/s² — a convincing 1 g.',
          'Be honest about what this is. The habitat creates an <em>inertial</em> effect, not gravity: there is no mass attracting you, and a dropped ball does not accelerate toward the floor for a gravitational reason (in the inertial frame it travels straight while the floor curves up to meet it). It also comes with rotating-frame side effects — thrown objects curve, and your head (closer to the axis) feels less "gravity" than your feet. Engineering tolerates this; physics should name it.'
        ]
      },
      {
        heading: 'Designing a station: the trade-offs',
        body: [
          'The design equation follows from solving 4π²r/T² = g for the period: <strong>T = 2π√(r/g)</strong>. For 1 g at r = 100 m, T = 20.1 s; at r = 200 m, T = 28.4 s; at r = 10 m — a small carousel — T = 6.3 s, a violent spin. Big radius buys slow, comfortable rotation at the price of structure and mass, which is why real designs (from von Braun’s wheel to proposals for Mars transit craft) cluster near r = 50–500 m.',
          'Why not just spin fast in a small capsule? Because the human vestibular system objects. Rotation rates above roughly 2 rpm (T below 30 s) induce motion sickness in many people, and the head-to-foot gradient of g_art (it scales with r) plus Coriolis deflections of moving limbs grow worse as r shrinks. The practical floor for a full 1 g is around 20–30 m radius; below that, designs accept partial g — say Mars-grade 3.7 m/s² — to keep the spin gentle. Every constraint is visible live in the lab below.'
        ]
      },
      {
        heading: 'Why weightlessness matters',
        body: [
          'Free fall is not a vacation for the body. Without the daily load of weight, bones lose 1–1.5% of their mineral density per month (ten times osteoporosis rates on Earth), muscles atrophy, and fluids shift headward — the puffy-face, bird-leg syndrome astronauts report. Countermeasures — two hours of daily exercise, resistive devices — are why ISS crews return walking.',
          'Weightlessness is also a scientific tool: with effective gravity near zero, flames burn spherical, fluids form perfect spheres, crystals grow without sedimentation, and protein structures assemble more orderly. The permanently free-falling laboratory is the reason the station exists at all. But note again the honest label: those experiments live in "microgravity", a quiet, drag-limited free fall — not in the absence of the Earth’s field.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rotating space station has a habitable ring of radius 200 m. (a) What rotation period gives artificial gravity equal to 9.81 m/s²? (b) What angular velocity is that? (c) What would the occupants feel at half that radius, on an inner deck at r = 100 m, with the same spin?',
      solution: [
        'Step 1 — given: r = 200 m, target g_art = 9.81 m/s².',
        'Step 2 — principle: g_art = ω²r = 4π²r/T², so T = 2π√(r/g_art).',
        'Step 3 — substitution (a): T = 2π√(200/9.81) = 2π × 4.515 = 28.4 s.',
        'Step 3 — substitution (b): ω = 2π/T = 6.283/28.4 = 0.221 rad/s (about 2.1 rpm — inside the comfort zone).',
        'Step 3 — substitution (c): g_art scales with r, so the inner deck at 100 m feels half: 4.91 m/s² — Mars-grade "gravity".',
        'Answer: T ≈ 28.4 s, ω ≈ 0.22 rad/s; the inner deck’s apparent gravity halves. Reasonableness: 2 rpm is well under the ~2 rpm comfort threshold, and the 200 m radius keeps the head-foot gradient a tolerable few percent.'
      ]
    },
    keyPoints: [
      'True weight = mg (gravitational force); apparent weight = the contact reaction (what a scale reads). They differ only during acceleration.',
      'Free fall ⟹ apparent weight zero: lifts with cut cables, parabolic flights and spacecraft all float while gravity acts fully.',
      'Orbit is perpetual free fall at 7.7 km/s — gravity is essential to it, not absent from it (still ~8.7 m/s² at ISS altitude).',
      'Artificial gravity from rotation: g_art = ω²r = 4π²r/T², directed outward as felt by occupants.',
      'Design period for 1 g: T = 2π√(r/g) — 20.1 s at r = 100 m; 28.4 s at r = 200 m.',
      'Rotation is an inertial simulation, not gravity: head-foot gradients and Coriolis effects remain; comfort caps spin near 2 rpm.'
    ],
    misconceptions: [
      { wrong: 'There is no gravity in space, that is why astronauts float.', right: 'Gravity at ISS altitude is ~89% of surface strength. Astronauts float because they are in continuous free fall with their spacecraft — no contact force exists to press them against anything.' },
      { wrong: 'Artificial gravity from rotation is just gravity made by machines.', right: 'It is centripetal reaction of the floor turning you in a circle — an inertial effect. Nothing attracts you; dropped objects "fall" because the floor curves into their straight paths.' },
      { wrong: 'A smaller station can spin faster for the same artificial g with no penalty.', right: 'The physics permits it (g_art = ω²r), but the body objects: fast spins cause nausea, and the g-difference between head and feet grows as r shrinks. Designers trade radius against comfort.' }
    ],
    checks: [
      {
        q: 'A person stands in a lift whose cable snaps. As the lift falls freely, the normal force from the floor is:',
        options: ['mg, unchanged', 'zero', '2mg', 'mg/2'],
        answer: 1,
        explain: 'Person and lift accelerate together at g; the floor no longer needs to push (N = m(g − a) = 0). Gravity still acts — the apparent weight (scale reading) is what vanishes.'
      },
      {
        q: 'A 100 m radius station rotates with period 20 s. The artificial gravity on the rim is about:',
        options: ['1.0 m/s²', '3.1 m/s²', '9.9 m/s²', '98 m/s²'],
        answer: 2,
        explain: 'g_art = 4π²r/T² = 39.48 × 100/400 = 9.87 m/s². (Or ω = 2π/20 = 0.314 rad/s, then ω²r = 0.0987 × 100.)'
      },
      {
        q: 'At a fixed spin rate, moving inward to half the rim radius changes the artificial gravity to:',
        options: ['half', 'double', 'quarter', 'unchanged'],
        answer: 0,
        explain: 'g_art = ω²r grows linearly with r at fixed ω, so halving the radius halves it. This head-foot gradient is one reason small rotating habitats are uncomfortable.'
      }
    ],
    faq: [
      { q: 'Could a spinning spacecraft make gravity exactly like Earth’s?', a: 'It can match the magnitude and direction (outward), but not the physics: gravity acts on every atom uniformly, while spin acts through the floor with gradients (∝ r) and Coriolis quirks. For everyday motion a large, slow ring feels convincingly normal.' },
      { q: 'Why do astronauts train in pools if water is not weightlessness?', a: 'Pools provide neutral buoyancy — an upward force balancing weight — useful for rehearsing tools and tethers, but the body still feels contact forces and its own weight through internal stresses. True weightlessness is only reproduced in free-fall flights, 20–25 s at a time.' },
      { q: 'At what point between Earth and Moon do you feel weightless?', a: 'Trick question: you feel weightless along the entire coasting trajectory, because you are in free fall the whole way (gravity from both bodies acts, nothing restrains you). Even at the neutral point where the fields cancel, you are weightless for the same reason as anywhere else on the arc.' }
    ]
  };

  /* ---------------- 3.8 Moment of inertia ---------------- */
  N.content['moment-of-inertia'] = {
    intro: [
      'Roll a hoop, a solid disc and a solid sphere of equal mass and radius down the same ramp and release them together. Common sense says a tie — gravity pulls equally on each. The experiment says otherwise: the sphere wins every time, the disc follows, and the hoop trails sadly behind. Mass is not the whole story of rotation; <em>where</em> the mass sits matters just as much.',
      'The quantity that measures it is the moment of inertia I — the rotational analogue of mass. This lesson defines it, tabulates it for the standard shapes, and then uses energy bookkeeping to explain the rolling race, a result so clean that neither the mass nor the radius of the objects appears in the finishing order at all.'
    ],
    sections: [
      {
        heading: 'Rotational inertia: I = Σmr²',
        body: [
          'To set a body spinning you must speed up every piece of it. A piece of mass m at distance r from the axis moves at v = ωr, so its kinetic energy is ½m(ωr)² = ½(mr²)ω². Adding over all pieces, the total is ½Iω² with <strong>I = Σ m r²</strong> — every mass element weighted by the <em>square</em> of its distance from the axis. The units are kg·m², and the squaring is the physics: mass twice as far from the axis is four times as stubborn.',
          'That squaring explains the hoop–disc gap instantly. A hoop keeps all its mass at the full radius r, giving I = mr². A disc spreads its mass from the axis outward, so the average r² is smaller, and integration gives <strong>I = ½mr²</strong> — half the hoop’s, for identical m and r. A solid sphere (mass spread in three dimensions) manages only <strong>⅖mr²</strong>. Same mass, same radius, three different rotational lazinesses: the sphere is the easiest to spin, the hoop the hardest.'
        ]
      },
      {
        heading: 'The standard results',
        body: [
          'Bookwork expects a short table. About the symmetry axes: hoop or thin ring, I = mr²; disc or solid cylinder, ½mr²; solid sphere, ⅖mr²; thin spherical shell, ⅔mr²; rod about its centre, (1/12)mL²; rod about its end, (1/3)mL². Notice none of the sphere/hoop/disc entries contain anything but the shape factor, mass and radius — geometry is destiny in rotation.',
          'Two habits make the table stick. First, always name the axis: a rod about its centre has one quarter the inertia of the same rod about its end. Second, when the axis moves off the centre of mass by distance d, the parallel-axis theorem gives I = I_cm + Md² — so the end-pivot rod follows from the centre-pivot one: 1/12 + 1/4 = 1/3 of mL². The theorem also prices real design choices: moving an engine flywheel’s mass to its rim (larger r) buys I without adding weight, which is exactly how flywheels are built.'
        ]
      },
      {
        heading: 'The rolling race, solved by energy',
        body: [
          'Why does the sphere beat the disc beat the hoop? Write energy conservation for a body rolling without slipping down a drop of height h: mgh = ½mv² + ½Iω², with the no-slip link <strong>v = ωr</strong>. Writing I = cmr² (c = 1 hoop, ½ disc, ⅖ sphere) makes the rotational term ½cmv², so mgh = ½(1 + c)mv² and <strong>v² = 2gh/(1 + c)</strong>.',
          'The mass and radius have cancelled completely — the finishing order depends only on c, the shape factor. The sphere (c = 0.4) converts the smallest share of its energy into rotation and the largest into forward motion; the hoop (c = 1) wastes half of everything on spinning. On a 10° incline (sin 10° = 0.174), the accelerations are a = g sinθ/(1 + c): 1.21 m/s² for the sphere, 1.13 for the disc, 0.85 for the hoop — a 40% spread, huge by lab standards. The Moment of Inertia Lab runs this race live, and lets you build your own shapes with movable masses to break the tie deliberately.'
        ]
      },
      {
        heading: 'Where the energy goes: the split',
        body: [
          'The race also exposes a bookkeeping gem: of the total released energy, the rotational share is c/(1 + c) — 29% for the sphere, 33% for the disc, a full 50% for the hoop. The linear share is 1/(1 + c). A hoop rolling at speed v has exactly as much energy in its spin as in its translation, which is why hoop-like wheels (train wheels, rings) feel so reluctant to accelerate.',
          'A worked number: a 2.0 kg solid sphere of radius 0.10 m rolls 1.0 m down a 10° ramp, dropping h = 1.0 × sin 10° = 0.174 m and releasing mgh = 3.41 J. With c = ⅖, the split is 71.4% translation (2.43 J) and 28.6% rotation (0.97 J), and the exit speed is v = √(2gh/1.4) = 1.56 m/s. Check it backwards: ½mv² = 2.43 J ✓ and ½Iω² with I = ⅖ × 2.0 × 0.01 = 0.008 kg·m², ω = v/r = 15.6 rad/s gives 0.97 J ✓.'
        ]
      },
      {
        heading: 'Where I appears elsewhere — and assumptions',
        body: [
          'The moment of inertia will follow you through the rest of the chapter: torque problems (τ = Iα, Topic 3.9), angular momentum (L = Iω, Topic 3.10), flywheels (E = ½Iω², Topic 3.11) and the skater’s spin (I changes, ω answers). Whenever you meet a rotating body, your first question should be "where is its mass?", because that — not the mass value — sets its rotational character.',
          'The clean table assumes uniform density and rigid bodies rolling without slipping. Real rolling has rolling resistance; real shapes have spokes and hubs that complicate the integration (treated as composite bodies: add the I of each part about the same axis). And a mass distribution only has <em>one</em> I per axis — quote the axis, always, or the number is meaningless.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 2.0 kg solid sphere of radius 0.10 m rolls without slipping down a 1.0 m ramp inclined at 10°. Find (a) the height drop, (b) the speed at the bottom, and (c) how the 3.4 J of released energy splits between translation and rotation.',
      solution: [
        'Step 1 — given: m = 2.0 kg, R = 0.10 m, L = 1.0 m, θ = 10°, solid sphere → I = ⅖mR².',
        'Step 2 — principle: h = L sin θ; mgh = ½mv² + ½Iω² with v = ωR → v² = 2gh/(1 + c), c = ⅖.',
        'Step 3 — substitution (a, b): h = 1.0 × sin 10° = 0.174 m; v² = 2 × 9.8 × 0.174/1.4 = 2.43; v = 1.56 m/s.',
        'Step 3 — substitution (c): total = mgh = 3.41 J; rotational share = c/(1 + c) = 0.4/1.4 = 28.6% → 0.97 J; translational 2.43 J.',
        'Answer: h = 0.17 m, v = 1.56 m/s, split ≈ 2.4 J translating + 1.0 J spinning. Cross-check: ½Iω² = ½ × 0.008 × (15.6)² = 0.97 J — consistent, and independent of mass throughout (halve the mass, the speed is unchanged).'
      ]
    },
    keyPoints: [
      'Moment of inertia I = Σmr² measures rotational inertia; units kg·m²; the axis must always be specified.',
      'Standard shapes: hoop mr², disc ½mr², solid sphere ⅖mr², rod (centre) mL²/12, rod (end) mL²/3.',
      'Mass far from the axis costs squared: same mass and radius, a hoop is twice as rotationally lazy as a disc.',
      'Rolling without slipping: v = ωr, and energy conservation gives v² = 2gh/(1 + c) — the race order (sphere > disc > hoop) depends on shape alone, not m or r.',
      'Rolling acceleration a = g sinθ/(1 + c): ⅔ g sinθ for a disc, 5/7 g sinθ for a sphere.',
      'Parallel-axis: I = I_cm + Md² for an axis displaced by d.'
    ],
    misconceptions: [
      { wrong: 'The heaviest object rolls down fastest.', right: 'Mass cancels in the rolling equation: both the driving force (mg sinθ) and the inertia (linear and rotational) scale with m. A marble beats a cannonball hoop — shape, not size or weight, decides.' },
      { wrong: 'I is a property of a body, like its mass.', right: 'I depends on the axis you spin it about: a rod about its end has four times the inertia of the same rod about its centre. Quote axis and value together or the number is unmoored.' },
      { wrong: 'A disc beats a hoop because it is heavier for its size.', right: 'Equal mass and radius assumed, the disc still wins — its mass sits closer to the axis on average, so its I = ½mr² is half the hoop’s, and less energy is diverted into rotation.' }
    ],
    checks: [
      {
        q: 'Two bodies of identical mass and radius roll down the same ramp: a hoop and a solid sphere. Which reaches the bottom first?',
        options: ['the hoop', 'the sphere', 'simultaneously — equal masses', 'impossible to predict'],
        answer: 1,
        explain: 'v² = 2gh/(1 + c): the sphere’s c = 0.4 gives v² = 2gh/1.4, while the hoop’s c = 1 gives only 2gh/2. The sphere converts more energy into translation and arrives sooner — regardless of the mass value.'
      },
      {
        q: 'Two 1.0 kg point masses are fixed at r = 0.50 m from an axis (massless rod). The moment of inertia about that axis is:',
        options: ['0.25 kg·m²', '0.50 kg·m²', '1.0 kg·m²', '2.0 kg·m²'],
        answer: 1,
        explain: 'I = Σmr² = 2 × (1.0 × 0.50²) = 0.50 kg·m². Each mass contributes 0.25; the rod adds nothing if massless.'
      },
      {
        q: 'A disc rolls without slipping. The fraction of its total kinetic energy that is rotational is:',
        options: ['1/3', '1/2', '2/3', 'depends on the speed'],
        answer: 0,
        explain: 'With I = ½mr² and v = ωr: KE_rot/KE_total = c/(1 + c) = 0.5/1.5 = 1/3 — at any speed. (A hoop reaches 1/2; a sphere 2/7.)'
      }
    ],
    faq: [
      { q: 'Does a larger radius help or hurt in the rolling race?', a: 'Neither — r cancels: a bigger wheel has more I (∝ r²) but also converts v = ωr at a proportionally lower ω. Only the shape factor c survives, which is why the race is a geometry lesson.' },
      { q: 'How is I actually measured?', a: 'Dynamically: apply a known torque τ, measure the angular acceleration, and compute I = τ/α; or by timing oscillations of the body hung as a bifilar or torsional pendulum. Lab measurement beats table lookup for composite objects like a wheel with spokes.' },
      { q: 'Why do speed skaters and divers care about I?', a: 'Angular momentum L = Iω is fixed mid-air or mid-spin (no external torque). Fold the body — smaller I — and ω rises: that is every spin tuck and every pike in diving, and the skater trick of Topic 3.10.' }
    ]
  };

  /* ---------------- 3.9 Torque ---------------- */
  N.content['torque'] = {
    intro: [
      'A door opens to a gentle push at the handle and refuses a stronger push an inch from the hinge. Same force, different result — because the turning effect of a force depends on both its size and <em>where</em> and <em>how</em> it is applied. That turning effect is torque, the rotational counterpart of force, and it governs everything from spanners and bicycle cranks to the balance of bridges and the spin-up of motors.',
      'This lesson defines torque precisely, combines it with the moment of inertia into Newton’s second law for rotation (τ = Iα), and applies the second condition of equilibrium (Στ = 0) to beams and see-saws — the problems where books meet levers and unknown masses reveal themselves.'
    ],
    sections: [
      {
        heading: 'Defining torque: τ = rF sin θ',
        body: [
          'The torque (or moment) of a force about a chosen axis is <strong>τ = r F sin θ</strong>, where r is the distance from the axis to the point where the force acts, and θ is the angle between the force and the radius line. Its unit is the newton-metre, N·m. The sin θ is the lever-arm logic in symbols: pushing perpendicular to the radius (θ = 90°, sin θ = 1) gives the full turning effect; pushing along the radius (θ = 0) gives zero — you are pulling the door off its hinges, not opening it.',
          'Equivalently, τ = F × (r sin θ) = force times perpendicular distance from the axis to the line of action — the "lever arm". This form solves problems by geometry: a 20 N force whose line of action passes 0.50 m from the pivot exerts 10 N·m regardless of where along that line it pushes. By convention, torques tending to rotate the body anticlockwise are positive and clockwise ones negative; pick the convention, mark every torque with it, and never mix.'
        ]
      },
      {
        heading: 'Rotational dynamics: Στ = Iα',
        body: [
          'Newton’s second law survives translation to rotation intact: the net torque on a rigid body equals its moment of inertia times angular acceleration, <strong>Στ = Iα</strong>. The analogy is exact — force ↔ torque, mass ↔ moment of inertia, acceleration ↔ angular acceleration — and it prices design instantly: the same motor torque spins up a light flywheel faster than a heavy one, and a wheel with its mass at the rim (large I) is laziest of all.',
          'A number: a 4.0 kg solid disc of radius 0.20 m has I = ½ × 4.0 × 0.04 = 0.040 kg·m². A motor delivering 0.80 N·m (minus, say, 0.08 N·m of friction) leaves a net 0.72 N·m and α = 0.72/0.040 = 18 rad/s² — from rest, that is 18 rad/s after 1 s and about 2.9 rev. Note how the units discipline the algebra: N·m divided by kg·m² must give rad/s², and it does, because radians are dimensionless.'
        ]
      },
      {
        heading: 'The second condition of equilibrium',
        body: [
          'A body in complete equilibrium satisfies two conditions at once: the forces balance, <strong>ΣF = 0</strong> (no linear acceleration), and the torques balance, <strong>Στ = 0</strong> (no angular acceleration), the latter taken about <em>any</em> axis. The freedom of axis choice is the problem-solver’s best tool: pick the pivot <em>through the point where an unknown force acts</em>, and that force drops out of the torque equation entirely, its lever arm being zero.',
          'The see-saw is the archetype. A 30 kg child sits 2.0 m left of the pivot: torque about the pivot is 30 × 9.8 × 2.0 = 588 N·m clockwise. Balance demands an equal anticlockwise torque; a 50 kg adult must sit at 588/(50 × 9.8) = 1.2 m on the other side. Notice the weight of the see-saw itself, if uniform, contributes nothing about its own centre — one reason "pivot at the centre of mass of the beam" simplifies bookwork. The Torque Balance Lab lets you hang masses anywhere on a metre rule and watch it rotate when the books do not balance.'
        ]
      },
      {
        heading: 'Beams, supports and couples',
        body: [
          'For a uniform beam of weight W on two supports, symmetry (or a torque equation about either support) puts W/2 on each. Move the loads and the shares shift: take torques about one support and the far load’s lever arm dominates. This is the arithmetic of scaffolding, of see-saws with multiple riders, and of the classic examination problem — a metre rule pivoted off-centre, loaded with known masses, one unknown — where two torque equations in two unknowns close the case.',
          'A <em>couple</em> is a special torque source: two equal, opposite, parallel forces (like two hands on a steering wheel) whose net force is zero but whose torque is Fd — force times the separation of the lines of action — about <em>every</em> axis alike. That axis-independence is why engine specs quote torque in N·m without naming an axis: a couple’s 200 N·m is 200 N·m everywhere, and it is pure spin, no shove.'
        ]
      },
      {
        heading: 'Discipline and assumptions',
        body: [
          'Torque problems reward ritual. Draw the body free of its surroundings. Mark every force at its point of application (weight at the centre of mass; normal forces at contact; tension along the string). Choose the axis — through an unknown force if one exists. Compute each torque with its sign from rF sin θ. Then set Στ = 0 (equilibrium) or Στ = Iα (dynamics) and solve. Most lost marks in this topic are geometry slips, not physics errors: the lever arm is perpendicular distance, never the slant distance.',
          'The model assumes a rigid body in a single plane, torques about a fixed axis, and g uniform across the body. Beams that flex, ladders that lean with friction at both ends (there the full treatment needs both ΣF = 0 equations as well) and three-dimensional cranes extend the ideas but not the principle: turning effects add, and equilibrium means they add to zero.'
        ]
      }
    ],
    workedExample: {
      problem: 'A uniform metre rule is pivoted on a knife edge at the 30 cm mark. A 0.20 kg mass hangs at the 80 cm mark. Where must a 0.50 kg mass hang to balance the rule? (Rule mass 0.10 kg, uniform.)',
      solution: [
        'Step 1 — given: pivot at 30 cm; rule’s weight acts at its centre, 50 cm (0.20 m right of pivot); m₁ = 0.20 kg at 80 cm (0.50 m right); m₂ = 0.50 kg at unknown x, to be hung left of the pivot.',
        'Step 2 — principle: second condition of equilibrium, Στ = 0 about the pivot; weights m g at lever arms.',
        'Step 3 — clockwise torques (right side): rule: 0.10 × 9.8 × 0.20 = 0.196 N·m; mass 1: 0.20 × 9.8 × 0.50 = 0.980 N·m; total 1.176 N·m.',
        'Step 3 — anticlockwise needed: 0.50 × 9.8 × d = 1.176 → d = 1.176/4.90 = 0.24 m = 24 cm left of pivot.',
        'Answer: hang the 0.50 kg mass 24 cm left of the pivot, i.e. at the 6 cm mark. Check: 30 − 24 = 6 cm, on the rule — physically possible. (g cancels throughout; only masses and distances matter.)'
      ]
    },
    keyPoints: [
      'Torque τ = rF sin θ = force × lever arm; unit N·m; sign by rotation sense (anticlockwise positive by convention).',
      'Push along the radius line: zero torque. Maximum torque: force perpendicular to the radius.',
      'Rotational second law: Στ = Iα — the exact analogue of ΣF = ma.',
      'Complete equilibrium needs ΣF = 0 AND Στ = 0, and the torque equation holds about any axis.',
      'Choose the axis through an unknown force to eliminate it from the torque equation.',
      'A couple (equal opposite forces, separation d) has net force zero and torque Fd about every axis.'
    ],
    misconceptions: [
      { wrong: 'Torque is just another word for work because both are force times distance.', right: 'Torque multiplies force by the perpendicular distance from an axis (N·m, a vector); work multiplies force by displacement along the force (J, a scalar). Same units dimensionally, different physics entirely.' },
      { wrong: 'The pivot must be at the centre of the object for torques to balance.', right: 'Equilibrium (Στ = 0) can hold about any axis, wherever the pivot sits; the metre-rule worked example balances with the pivot at the 30 cm mark. Off-centre pivots merely add the body’s own weight to the books.' },
      { wrong: 'A bigger force always gives a bigger torque.', right: 'τ = rF sin θ: a force along the radius (sin θ = 0) gives zero torque no matter how large, while a small force at a long lever arm turns the world. Two fingers at a door handle beat a palm at the hinge.' }
    ],
    checks: [
      {
        q: 'A 20 N force acts at the end of a 0.50 m spanner, perpendicular to it. The torque about the bolt is:',
        options: ['10 N·m', '20 N·m', '40 N·m', '0.025 N·m'],
        answer: 0,
        explain: 'τ = rF sin 90° = 0.50 × 20 = 10 N·m. If the same force acted at 30° to the spanner, only 5 N·m would survive (sin 30° = 0.5).'
      },
      {
        q: 'A 2.0 kg mass hangs 0.50 m left of a pivot and a 1.0 kg mass hangs 1.0 m right. The beam is:',
        options: ['unbalanced — the 2 kg side drops', 'unbalanced — the 1 kg side drops', 'balanced', 'balanced only if the beam is massless'],
        answer: 2,
        explain: 'Left torque = 2.0 × 9.8 × 0.50 = 9.8 N·m; right torque = 1.0 × 9.8 × 1.0 = 9.8 N·m. Equal and opposite → Στ = 0. (A uniform beam pivoted at its centre adds nothing.)'
      },
      {
        q: 'To eliminate an unknown reaction force from a torque equation, choose the axis:',
        options: ['at the centre of mass', 'through the point where that force acts', 'as far from that force as possible', 'at the heaviest load'],
        answer: 1,
        explain: 'A force has zero torque about any axis through its own line of action (r sin θ = 0), so pivoting there removes it from the equation — the standard trick for beam and ladder problems.'
      }
    ],
    faq: [
      { q: 'Why do we call it "moment of a force" in some books?', a: 'Same quantity: torque, moment, turning moment. "Torque" dominates engineering; "moment" survives in "moment of inertia" and "moment of a force". Use either, define once.' },
      { q: 'Can a body have ΣF = 0 and still rotate?', a: 'Yes — a couple is exactly that: balanced forces, unbalanced torques, pure angular acceleration. Conversely Στ = 0 with ΣF ≠ 0 gives pure translation (e.g. two collinear forces of unequal size). Full equilibrium needs both sums zero.' },
      { q: 'Does the torque equation really hold about any axis, even one outside the body?', a: 'Yes, for a body in complete equilibrium (ΣF = 0 makes the extra term vanish). That is why you may take moments about the most convenient point — a hinge, a contact, a far corner — to simplify the algebra.' }
    ]
  };

  /* ---------------- 3.10 Angular momentum ---------------- */
  N.content['angular-momentum'] = {
    intro: [
      'Watch a figure skater spin: arms out, slow and stately; arms pulled to the chest, a blur. No one pushed her. Nothing external touched the system. Yet her spin rate multiplied — because something else was conserved while the parts traded places. That something is angular momentum, L = Iω, the rotational twin of linear momentum and the deepest organizing idea of this chapter.',
      'This lesson defines L for rigid bodies and point masses, states the conservation law (angular momentum is constant when no external torque acts), and works the two classic demonstrations: the skater who speeds up by shrinking I, and the rotating collision, where two spinning discs lock together and share one final ω. We end with the cosmic version — a dying star collapsing into a pulsar and spinning hundreds of times per second.'
    ],
    sections: [
      {
        heading: 'Defining angular momentum',
        body: [
          'For a rigid body rotating about a fixed axis, <strong>L = Iω</strong>, with units kg·m²/s — the rotational image of p = mv, with inertia in place of mass and angular velocity in place of velocity. For a point mass m moving at speed v perpendicular to the axis at radius r, the same quantity computes as <strong>L = mvr</strong> (substitute I = mr², ω = v/r): a 60 kg runner at 8 m/s passing 2.0 m from you carries 960 kg·m²/s about your position.',
          'Direction follows the right-hand rule along the rotation axis (for bookwork in a plane, a sign suffices). Like energy and linear momentum, angular momentum is conserved — but under a different condition, and the difference matters: energy is conserved when no work is done; linear momentum when no <em>force</em> acts; angular momentum when no <em>torque</em> acts, which is a weaker demand. Forces may act freely, as long as their torques about the chosen axis vanish.'
        ]
      },
      {
        heading: 'Conservation: I₁ω₁ = I₂ω₂',
        body: [
          'The rotational second law τ = Iα can be written τ = dL/dt — torque is the rate of change of angular momentum. Set the external torque to zero and dL/dt = 0: <strong>L is constant</strong>. For a body whose moment of inertia changes from I₁ to I₂ (a skater folding her arms, a student pulling weights inward on a rotating stool), the angular velocity must compensate: I₁ω₁ = I₂ω₂.',
          'Run the classic numbers. A skater spins at ω₁ = 10 rad/s with arms out, I₁ = 4.8 kg·m²: her L = 48 kg·m²/s. She pulls in to I₂ = 2.4 kg·m² — half the inertia — and the conserved L forces ω₂ = 48/2.4 = 20 rad/s, double the spin. Reverse the move and she slows: extending the arms raises I and damps ω, which is exactly how divers and gymnastics finish a twist to land straight. The lab below tracks L live through the whole manoeuvre; the number never wiggles.'
        ]
      },
      {
        heading: 'The energy question — where does the extra KE come from?',
        body: [
          'Halving I and doubling ω does something suspicious to energy: KE goes from ½I₁ω₁² = ½ × 4.8 × 100 = 240 J to ½ × 2.4 × 400 = 480 J. Angular momentum is conserved; kinetic energy is not — it <em>doubled</em>, and physics demands a payer. The payer is the skater’s muscles: pulling mass inward against the "centrifugal" tendency (in the rotating frame) requires work, and that work appears as rotational kinetic energy.',
          'This is the diagnostic that separates the two conservation laws. In collisions and reconfigurations, L is the banker you can trust; KE must be audited separately and usually changes (it can only decrease in passive collisions, but can increase when internal energy — muscles, springs, explosives — is spent). Any problem claiming both L and KE conserved should be checked: both hold only in special elastic cases.'
        ]
      },
      {
        heading: 'Rotating collisions: sharing the spin',
        body: [
          'Drop a spinning disc onto a stationary one, coaxially, and let friction weld them into a single rotator. No external torque acts about the common axis (friction here is internal), so L is conserved: (I₁ + I₂)ω_f = I₁ω₁, giving <strong>ω_f = I₁ω₁/(I₁ + I₂)</strong>. If the second disc matches the first (I₂ = I₁), the pair settles at half the original speed — the same angular momentum spread over doubled inertia.',
          'The energy audit again shows a loss: ½I₁ω₁² becomes ½(I₁ + I₂)ω_f², and for equal discs exactly half the kinetic energy has gone — as heat where the faces rubbed. This is the rotational twin of a perfectly inelastic collision, and the template for analysing clutches (car, drill), an astronaut catching a spinning wheel, or a child jumping onto a merry-go-round: one conserved L, one shared final ω, energy books balanced by friction.'
        ]
      },
      {
        heading: 'Cosmic spin-up: pulsars',
        body: [
          'A massive star ends its life by collapsing its core into a neutron star some 20 km across. The pre-collapse core rotates slowly, perhaps once a month, but carries enormous angular momentum; the collapse crushes I by factors of ~10¹⁰ (radius down from ~10⁷ m to ~10⁴ m), and conservation demands ω rise by the same factor: once per month becomes once per second. Magnetic gearing then beams radiation past us like a lighthouse — a pulsar. The fastest known spin hundreds of times per second, and the physics is the skater’s, scaled by a factor of a trillion in mass.',
          'Closer to home, the same law stabilizes your bicycle (spinning wheels resist tipping, Topic 3.11), shrinks the Earth’s spin as the Moon’s tides drag it (days lengthen ~2 ms per century), and lets spacecraft re-aim without thrusters by spinning and braking internal reaction wheels. Wherever rotation persists, L = Iω is the quantity nature is keeping an eye on.'
        ]
      }
    ],
    workedExample: {
      problem: 'A skater has I₁ = 4.8 kg·m² with arms extended and spins at ω₁ = 10 rad/s. (a) Find her angular momentum. (b) She pulls her arms in to I₂ = 2.4 kg·m² — find her new angular velocity. (c) Compare her kinetic energies and account for the difference.',
      solution: [
        'Step 1 — given: I₁ = 4.8 kg·m², ω₁ = 10 rad/s, I₂ = 2.4 kg·m², no external torque.',
        'Step 2 — principle: L = Iω conserved → I₁ω₁ = I₂ω₂; KE = ½Iω².',
        'Step 3 — substitution (a): L = 4.8 × 10 = 48 kg·m²/s.',
        'Step 3 — substitution (b): ω₂ = I₁ω₁/I₂ = 48/2.4 = 20 rad/s — double the spin rate.',
        'Step 3 — substitution (c): KE₁ = ½ × 4.8 × 100 = 240 J; KE₂ = ½ × 2.4 × 400 = 480 J.',
        'Answer: L = 48 kg·m²/s (unchanged throughout); ω₂ = 20 rad/s; KE rises 240 J → 480 J, the extra 240 J supplied by muscular work done pulling the arms inward. Momentum-style conservation and energy conservation tell two different, both-true stories.'
      ]
    },
    keyPoints: [
      'Angular momentum L = Iω for a rigid body; L = mvr for a point mass at radius r; unit kg·m²/s.',
      'Conservation: if the net external torque about the axis is zero, L stays constant — even while I and ω trade.',
      'Reconfiguration: I₁ω₁ = I₂ω₂ (halve I → double ω), the skater and the collapsing star.',
      'Rotating inelastic collision: ω_f = I₁ω₁/(I₁ + I₂); energy is lost to friction even though L is conserved.',
      'KE need not be conserved when L is: pulling mass inward costs work that appears as extra rotational KE.',
      'Conservation condition is zero torque, not zero force — forces acting through the axis (or with zero lever arm) do not spoil it.'
    ],
    misconceptions: [
      { wrong: 'The skater speeds up because she does work pushing her arms in.', right: 'The work explains the energy increase, not the speed-up law: ω rises because L = Iω must stay constant as I falls. Even with no muscles (a mass sliding on a frictionless rod, pulled by a string through the axis) the same doubling happens — the work then comes from whatever reels in the string.' },
      { wrong: 'Angular momentum is conserved whenever forces balance.', right: 'The condition is zero net <em>torque</em>, which is different: balanced forces can still form a couple (nonzero torque), and a single force through the pivot has zero torque despite being unbalanced. Audit torques, not forces.' },
      { wrong: 'In the disc-collision, kinetic energy is conserved too.', right: 'Only L is. When equal discs couple, ω halves and KE halves — the missing energy heated the rubbing faces. KE conservation would require a perfectly elastic (bouncy) rotational interaction, which coupling is not.' }
    ],
    checks: [
      {
        q: 'A skater with L = 48 kg·m²/s pulls in, halving her moment of inertia to 2.4 kg·m². Her new angular velocity is:',
        options: ['5 rad/s', '10 rad/s', '20 rad/s', '40 rad/s'],
        answer: 2,
        explain: 'ω₂ = L/I₂ = 48/2.4 = 20 rad/s. With I halved, ω must double to keep the product constant.'
      },
      {
        q: 'A disc (I = 0.20 kg·m², ω = 12 rad/s) is dropped on an identical stationary disc and they couple. The final angular velocity is:',
        options: ['12 rad/s', '6 rad/s', '24 rad/s', '3 rad/s'],
        answer: 1,
        explain: 'ω_f = I₁ω₁/(I₁ + I₂) = 0.20 × 12 / 0.40 = 6 rad/s. Same total L over doubled inertia; half the kinetic energy became heat at the interface.'
      },
      {
        q: 'During the skater’s pull-in, which quantity definitely stays constant (no external torque)?',
        options: ['rotational kinetic energy', 'angular velocity', 'angular momentum', 'both KE and L'],
        answer: 2,
        explain: 'Zero external torque conserves L = Iω only. The KE actually increases (muscles do work), and ω changes — that is the point of the demonstration.'
      }
    ],
    faq: [
      { q: 'Is angular momentum a vector like linear momentum?', a: 'Yes — it points along the rotation axis by the right-hand rule, and true conservation holds for the full vector. In single-axis problems a signed scalar suffices, with anticlockwise positive.' },
      { q: 'Why do cats land on their feet — is that angular momentum conservation?', a: 'Partly: a falling cat has (near) zero total L and keeps it zero by rotating its front and back halves in opposite directions at different inertias (bending at the waist changes each half’s I). No net rotation is created — it is re-allocated.' },
      { q: 'Can angular momentum be negative?', a: 'Yes, with the sign convention: clockwise (negative) spin gives negative L. In conservation problems, keep signs consistent — head-on disc meetings (one +, one −) can even cancel to zero net spin.' }
    ]
  };

  /* ---------------- 3.11 Rotational applications ---------------- */
  N.content['rotational-applications'] = {
    intro: [
      'A bus brakes at a stop and, instead of wearing out brake pads, pours its kinetic energy into a steel wheel spinning in its belly; seconds later, at pull-away, the wheel gives the energy back. A smartphone knows which way is up because a microscopic vibrating mass refuses to change its motion. A spacecraft turns in silence, no thruster flare, by spinning a wheel inside itself the other way. All three machines are Chapter 3 put to work.',
      'This closing lesson assembles the two great applications of rotational physics: the <strong>flywheel</strong>, an energy store built on E = ½Iω², and the <strong>gyroscope</strong>, a direction keeper built on the persistence of angular momentum. Both are honest engineering — and both come with real limits that the simple formulas hide, which we will state plainly.'
    ],
    sections: [
      {
        heading: 'Rotational kinetic energy: E = ½Iω²',
        body: [
          'A spinning body stores energy in exact analogy with the translational form: <strong>E = ½Iω²</strong>, with I in kg·m² and ω in rad/s, giving joules. The physics headline is the square: double the spin speed and you store <em>four times</em> the energy; triple it, nine times. A modest flywheel of I = 4.8 kg·m² at ω = 10 rad/s holds 240 J — unimpressive — but spin the same wheel to 400 rad/s and it banks 384 kJ, enough to run a hairdryer for minutes.',
          'Because E grows with ω² while stresses grow similarly, speed is the flywheel designer’s lever and also the ceiling: a steel rim at high ω is a bomb waiting for a flaw. Modern machines reach for materials with higher specific strength — carbon-fibre composites that fail softly, unravelling instead of shattering — and run in vacuum with magnetic bearings so that air drag and bearing friction do not bleed the store. The lesson formulas stay exact; the engineering is about surviving them.'
        ]
      },
      {
        heading: 'Flywheels at work: smoothing, braking, grid storage',
        body: [
          'The oldest job is smoothing. A single-cylinder engine delivers its power in pulses; a heavy flywheel between pulses absorbs each kick as ω rises slightly and pays it back as ω dips, converting jerk into nearly steady rotation. The same flywheel smooths the jerky stride of a walking person’s energy (some exoskeleton prototypes do exactly this) and the gusty output of a wind turbine.',
          'The modern jobs are storage. Regenerative braking in trams and buses spins a flywheel up during deceleration (converting motion that would have heated brake pads into E = ½Iω²) and returns it at launch — depot shuttle buses ran this way for decades. Grid-scale flywheels buffer seconds-to-minutes fluctuations, bridging the gap between fast batteries and slow pumped hydro. Numbers for scale: a 100 kg steel disc of radius 0.50 m (I = ½mr² = 12.5 kg·m²) at 20 000 rpm (ω = 2094 rad/s) stores ½ × 12.5 × 2094² ≈ 2.7 × 10⁷ J ≈ 7.6 kWh — roughly a household’s evening. The Flywheel Lab lets you charge, watch the power curve, and discharge into a glowing load.'
        ]
      },
      {
        heading: 'Gyroscopic stability',
        body: [
          'Spin a top and it stands; stop it and it falls. The reason is angular momentum’s directional stubbornness: a spinning wheel carries L along its axis, and changing that direction requires a torque (τ = dL/dt). Gravity supplies a topple torque on a balanced spinning wheel only slowly, so the spin axis keeps nearly its direction — the property engineers call <strong>gyroscopic stability</strong>. A bicycle’s wheels, a spun-up spacecraft, a rifle bullet (spun by rifling so it does not tumble) all borrow this persistence.',
          'Push on a spinning gyroscope and it does something eerie: instead of yielding in the push direction, it drifts <em>sideways</em>, rotating about a vertical axis — <strong>precession</strong>. The torque you apply is busy changing L’s direction, and L changes <em>along</em> the torque, not along the push. The precession rate follows Ω = τ/L (torque over angular momentum): faster spin (bigger L) means slower, stiffer precession; bigger torque means faster wobble. This is the trick behind gyroscopic compasses, stabilizers and the feel of a leaning motorcycle — and the lab’s gyroscope toy demonstrates it with an honest "simplified model" label, because full topsy-turvy gyroscope motion (nutation and all) is graduate homework.'
        ]
      },
      {
        heading: 'Reaction wheels and everyday spin',
        body: [
          'Spacecraft cannot grip anything, so they turn by conservation of angular momentum: spin an internal wheel clockwise and the craft responds anticlockwise, L total staying zero (Topic 3.10 at work). Hubble and most Earth-observation satellites hold rock-steady pointing this way, trading wheel speed for attitude; when wheels saturate, magnet torquers lean on Earth’s field to unload them. Nothing is thrown out the back — the spacecraft re-aims itself by lending and borrowing spin from its own parts.',
          'Everyday echoes are everywhere. A drill’s flywheel smooths motor pulses; a potter’s wheel stores momentum so the clay feels steady hands; engines carry flywheels (often integrated with the clutch); hybrid cars are flywheel-and-motor in spirit. Even your hard drive parks its heads against gyroscopic surprises during a fall — a 7200 rpm platter is a small, precise gyroscope. Once you know what to look for, Chapter 3 is the machinery section of modern life.'
        ]
      },
      {
        heading: 'Honest limits of the simple story',
        body: [
          'E = ½Iω² is exact for a rigid body, but real flywheels lose energy to bearing friction, air drag (hence vacuum enclosures) and eddy currents; round-trip efficiency of the best machines is ~85–95%, not 100%. Energy density (per kg) still trails batteries for slow storage — flywheels shine in <em>power</em> density, taking and giving energy in seconds, not in how much they hold per kilogram.',
          'The gyroscope story likewise stops short of the whole truth: real tops nutate (their axis bobs) as well as precess, friction quietly re-aligns the spin axis downward, and "stability" is a timescale statement, not an absolute. For qualitative understanding — why spinning resists tipping, why push produces sideways drift — the simplified model below is faithful; just carry the honesty forward into any serious design.'
        ]
      }
    ],
    workedExample: {
      problem: 'A flywheel has moment of inertia I = 4.8 kg·m². (a) How much energy does it store at ω = 10 rad/s? (b) At 20 rad/s? (c) If it discharges into a 60 W lamp at that high speed with 100% efficiency, for how long does the lamp glow?',
      solution: [
        'Step 1 — given: I = 4.8 kg·m²; ω₁ = 10 rad/s, ω₂ = 20 rad/s; load P = 60 W.',
        'Step 2 — principle: E = ½Iω²; discharge time t = E/P.',
        'Step 3 — substitution (a): E₁ = ½ × 4.8 × 10² = 240 J.',
        'Step 3 — substitution (b): E₂ = ½ × 4.8 × 20² = 960 J.',
        'Step 3 — substitution (c): t = 960/60 = 16 s.',
        'Answer: 240 J at 10 rad/s; 960 J at 20 rad/s — doubling ω quadrupled the store, the ω² law in one line; the lamp glows 16 s (real machines lose 5–15% to friction and drag, so expect a little less).'
      ]
    },
    keyPoints: [
      'Rotational kinetic energy E = ½Iω²; doubling the spin speed stores four times the energy.',
      'Design lever: raise ω (best energy pay-off) and move mass to large r (raises I); the limit is material strength, since stress also grows with ω and r.',
      'Flywheel duties: smoothing pulsing engines, regenerative braking (trams, buses), short-term grid buffering — high power density, lower energy density than batteries.',
      'Gyroscopic stability: a spinning body needs torque to change its spin-axis direction (τ = dL/dt); spin lends persistence to bicycles, bullets and spacecraft.',
      'Precession: a torque on a spinner produces sideways drift of the axis at rate Ω = τ/L — faster spin, slower wobble.',
      'Reaction wheels turn spacecraft by angular momentum conservation with zero propellant.'
    ],
    misconceptions: [
      { wrong: 'A heavier flywheel is always better.', right: 'Energy scales with Iω², and I grows only linearly with mass but with the square of radius — and ω squared. Doubling spin rate beats quadrupling mass. Weight also costs fuel to carry, so engineers prefer speed and radius to mass.' },
      { wrong: 'Gyroscopes resist gravity somehow.', right: 'They resist <em>changing the direction</em> of their angular momentum. Gravity’s torque is still there — it causes precession. A spinning top eventually falls; spin only buys orderly, delayed surrender.' },
      { wrong: 'Flywheels store energy without loss.', right: 'Friction (bearings), air drag and eddy currents drain every real wheel — hence vacuum housings and magnetic bearings. Round-trip efficiency 85–95% is excellent engineering, not perpetual motion.' }
    ],
    checks: [
      {
        q: 'A flywheel stores 240 J at 10 rad/s. At 20 rad/s the same wheel stores:',
        options: ['480 J', '720 J', '960 J', '2400 J'],
        answer: 2,
        explain: 'E = ½Iω²: doubling ω multiplies E by four → 960 J. This quadratic scaling is why flywheel designers chase rotational speed before mass.'
      },
      {
        q: 'A spinning bicycle wheel is hung by one end of its axle. Instead of toppling, it slowly rotates about the vertical. This motion is:',
        options: ['centripetal acceleration', 'precession', 'conservation of energy', 'resonance'],
        answer: 1,
        explain: 'Gravity’s torque changes the direction of L, and the axis swings horizontally at rate Ω = τ/L — precession. The wheel "drifts sideways" from the push, the signature gyroscope behaviour.'
      },
      {
        q: 'A spacecraft spins up an internal reaction wheel clockwise. The spacecraft body:',
        options: ['also rotates clockwise', 'rotates anticlockwise (total L conserved)', 'does not move at all', 'accelerates forward'],
        answer: 1,
        explain: 'With zero external torque, total L stays constant: giving the wheel +L forces the body to −L, an equal anticlockwise rotation. Spacecraft point themselves this way, with no propellant.'
      }
    ],
    faq: [
      { q: 'Why not just use batteries everywhere?', a: 'Batteries store more energy per kilogram but cannot accept or deliver it as fast, and they wear out with cycles. Flywheels excel where power bursts matter — braking a tram every stop, bridging seconds-long grid dips — living for millions of quick cycles.' },
      { q: 'Is a gyroscope ever used as a compass?', a: 'Yes: a gyrocompass spins a wheel and lets Earth’s rotation plus gravity torque it until its axis settles along true north (not magnetic). Ships and aircraft trust it because it is unaffected by the ship’s own magnetism.' },
      { q: 'How fast do real flywheels actually spin?', a: 'Steel wheels run near 10 000 rpm; carbon-fibre machines reach 50 000–100 000 rpm with rim speeds over 1000 m/s. At those speeds the vacuum container is as much a safety feature as an efficiency one.' }
    ]
  };

})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
