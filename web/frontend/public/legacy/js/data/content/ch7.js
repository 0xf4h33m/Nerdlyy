/* Nerdlyy lesson content — Chapter 7: Waves and Vibrations */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 7.1 — Oscillatory Motion & Simple Harmonic Motion */
  N.content['oscillatory-motion'] = {
    intro: [
      'Pluck a guitar string, push a child on a swing, strike a tuning fork — in every case something is displaced from its rest position and, instead of settling straight back, it overshoots, returns, overshoots again. This back-and-forth motion about an equilibrium position is <em>oscillatory motion</em>, and it is one of the most repeated patterns in physics: bridges sway in wind, atoms in a solid vibrate about their lattice sites, and a quartz crystal in a wristwatch oscillates over a million times per second to keep time.',
      'The special case that deserves its own name is <strong>simple harmonic motion</strong> (SHM): oscillation in which the restoring force is exactly proportional to the displacement. Its mathematics is astonishingly clean — one equation, a = −ω<sup>2</sup>x, describes the mass on a spring, the small-amplitude pendulum, and vibrating molecules alike. In the SHM oscillator lab below you can hang a mass on a spring, displace it, and watch the live displacement trace confirm every formula on this page.'
    ],
    sections: [
      {
        heading: 'Vibrations, equilibrium and restoring forces',
        body: [
          'An oscillator always has an <strong>equilibrium position</strong> — a place where the net force on it is zero and it can rest indefinitely. Pull it away from that position and a <strong>restoring force</strong> appears, so named because it always points back toward equilibrium. A stretched spring pulls back on the mass; a pendulum lifted to one side feels a component of gravity dragging it back down the arc. Give the oscillator some speed as it passes equilibrium and it sails through, the restoring force then slows it on the far side, and the cycle repeats.',
          'Three quantities describe any oscillation. The <strong>amplitude</strong> A is the maximum displacement from equilibrium, measured in metres (m). The <strong>period</strong> T is the time for one complete back-and-forth cycle, in seconds (s). The <strong>frequency</strong> f counts cycles per second, f = 1/T, measured in hertz (Hz). A pendulum that completes one full swing every 2 s has T = 2 s and f = 0.5 Hz.'
        ]
      },
      {
        heading: 'The SHM condition: a = −ω²x',
        body: [
          'Simple harmonic motion is defined by how the restoring force grows with displacement. For a mass on a spring, Hooke’s law gives F = −kx, where k is the spring constant in newtons per metre (N/m) and the minus sign records that the force opposes the displacement. Newton’s second law, F = ma, then yields <strong>a = −(k/m)x</strong>, customarily written a = −ω<sup>2</sup>x with ω<sup>2</sup> = k/m. The acceleration is proportional to the displacement and always directed back toward equilibrium.',
          'That innocent-looking equation is the whole subject. It says the oscillator’s acceleration is biggest at the extremes (where it points inward, braking the motion) and zero at the centre (where the speed is greatest). The only family of functions whose second derivative is a negative constant times the function itself is the sine and cosine family — which is why every graph on this page is a sinusoid.'
        ]
      },
      {
        heading: 'The sinusoidal solution and its relatives',
        body: [
          'Solving a = −ω<sup>2</sup>x gives the displacement as <strong>x = A sin(ωt)</strong>, with A the amplitude and ω the angular frequency in radians per second (rad/s), ω = √(k/m). Differentiating once gives the velocity <strong>v = Aω cos(ωt)</strong>, so the maximum speed is v<sub>max</sub> = Aω, reached as the mass shoots through equilibrium. Differentiating again gives a = −ω<sup>2</sup>A sin(ωt), so the maximum acceleration is a<sub>max</sub> = ω<sup>2</sup>A, at the turning points where the displacement is largest.',
          'The period follows by asking how long the argument of the sine takes to grow by 2π: since ωt advances by ω each second, one cycle takes <strong>T = 2π/ω = 2π√(m/k)</strong>. Notice what is missing from that formula: the amplitude. A stiff spring snapped a short distance and the same spring pulled far both complete a cycle in the same time — a property called <em>isochronism</em>, which is exactly what a clock needs. The SHM oscillator lab below lets you change m, k and A independently and check each prediction against the live trace.'
        ]
      },
      {
        heading: 'Where the model holds — and where it fails',
        body: [
          'No real system obeys F = −kx perfectly. The pendulum satisfies it only approximately and only for small angles (Topic 7.4 makes this precise). Real springs depart from Hooke’s law when stretched far, and every real oscillator loses energy to friction and air drag, so its amplitude decays slowly rather than holding steady — the damping treated in Topic 7.12.',
          'The model survives these insults because so many systems spend their working lives close to equilibrium, where <em>any</em> smooth restoring force is, to good approximation, linear in displacement. That is why SHM describes not just classroom springs but the vibration of atoms in molecules, the trembling of a bridge deck, and the oscillation of charge in the tuning circuit of a radio.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 0.5 kg mass hangs from a spring of stiffness k = 200 N/m and is pulled down 0.1 m from equilibrium, then released. Find (a) the angular frequency ω, (b) the period T and frequency f, (c) the maximum speed, and (d) the maximum acceleration.',
      solution: [
        'Step 1 — given: m = 0.5 kg, k = 200 N/m, A = 0.1 m.',
        'Step 2 — principle: ω = √(k/m), T = 2π√(m/k), v<sub>max</sub> = Aω, a<sub>max</sub> = ω<sup>2</sup>A.',
        'Step 3 — (a): ω = √(200/0.5) = √400 = 20 rad/s.',
        'Step 4 — (b): T = 2π√(0.5/200) = 2π√0.0025 = 2π × 0.05 = 0.314 s; f = 1/T = 1/0.314 = 3.18 Hz.',
        'Step 5 — (c) and (d): v<sub>max</sub> = Aω = 0.1 × 20 = 2 m/s (at the equilibrium point); a<sub>max</sub> = ω<sup>2</sup>A = 400 × 0.1 = 40 m/s<sup>2</sup> (at the highest and lowest points).',
        'Answer: ω = 20 rad/s, T = 0.314 s, f ≈ 3.2 Hz, v<sub>max</sub> = 2 m/s, a<sub>max</sub> = 40 m/s<sup>2</sup>. Reasonableness check: a<sub>max</sub> ≈ 4g for a gentle 10 cm pull sounds large, but a stiff 200 N/m spring on half a kilogram is genuinely snappy — and ω<sup>2</sup> = k/m = 400 checks out dimensionally as (N/m)/kg = s<sup>−2</sup>.'
      ]
    },
    keyPoints: [
      'Oscillatory motion is repeated back-and-forth movement about an equilibrium position, driven by a restoring force.',
      'SHM is the special case with restoring force proportional to displacement: F = −kx, giving a = −ω<sup>2</sup>x with ω = √(k/m).',
      'Solutions are sinusoidal: x = A sin(ωt), v = Aω cos(ωt); v<sub>max</sub> = Aω at equilibrium, a<sub>max</sub> = ω<sup>2</sup>A at the extremes.',
      'Mass–spring period T = 2π√(m/k) — independent of amplitude (isochronism).',
      'Amplitude A in metres, period T in seconds, frequency f = 1/T in hertz; ω = 2πf in rad/s.',
      'The model is an approximation: small angles for pendulums, Hooke-region for springs, no damping — yet it matches countless near-equilibrium systems.'
    ],
    misconceptions: [
      { wrong: 'SHM means moving at constant speed back and forth.', right: 'The speed changes continuously: maximum at the centre, zero at the turning points. What stays constant is the period, not the speed.' },
      { wrong: 'A bigger amplitude makes the oscillation take longer, since there is more distance to cover.', right: 'For ideal SHM the period does not depend on amplitude at all. A larger amplitude means a larger restoring force and proportionally larger speeds, and the two effects cancel exactly: T = 2π√(m/k) contains no A.' },
      { wrong: 'At maximum displacement the velocity and acceleration are both maximum.', right: 'They are out of step by a quarter cycle. At the extremes the displacement and acceleration are maximum but the velocity is momentarily zero; at the centre the velocity is maximum and the acceleration is zero.' }
    ],
    checks: [
      {
        q: 'Which condition defines simple harmonic motion?',
        options: ['The net force is constant in magnitude', 'The restoring force is proportional to displacement and opposite to it', 'The acceleration is zero throughout the motion', 'The velocity is proportional to displacement'],
        answer: 1,
        explain: 'F = −kx, equivalently a = −ω<sup>2</sup>x, is the defining condition. Constant net force produces parabolic motion, not oscillation.'
      },
      {
        q: 'A 0.5 kg mass on a 200 N/m spring oscillates. Its period is',
        options: ['0.314 s', '3.14 s', '0.05 s', '6.28 s'],
        answer: 0,
        explain: 'T = 2π√(m/k) = 2π√(0.5/200) = 2π × 0.05 = 0.314 s. Note the amplitude plays no role.'
      },
      {
        q: 'Where in its cycle does an SHM oscillator have its greatest speed?',
        options: ['At maximum displacement', 'As it passes through equilibrium', 'Halfway between equilibrium and maximum displacement', 'The speed is the same everywhere'],
        answer: 1,
        explain: 'At equilibrium the restoring force (and hence the deceleration) is zero, so all the slowing happens beyond the centre. Speed grows approaching the centre and peaks there: v<sub>max</sub> = Aω.'
      }
    ],
    faq: [
      { q: 'Why use ω instead of plain frequency f?', a: 'Because the natural time unit of the sine function is the radian. Writing x = A sin(ωt) with ω = 2πf keeps every derivative clean (v = Aω cos ωt) and avoids writing 2πf in every formula. ω is measured in radians per second, f in hertz — two units for the same underlying rate.' },
      { q: 'Is a pendulum really in SHM?', a: 'Only approximately. Its restoring force is mg sin θ, which is proportional to displacement only when sin θ ≈ θ, true for small angles. Below about 10° the error is under a percent, which is why the pendulum is treated as an SHM system in Topic 7.4.' },
      { q: 'Does the mass of the spring itself matter?', a: 'A little. The standard formula assumes a massless spring. A real spring’s own mass effectively adds roughly a third of it to the oscillating mass — a small correction you would only notice with a heavy spring and a light load.' }
    ]
  };

  /* 7.2 — Displacement, Phase & SHM Kinematics */
  N.content['shm-parameters'] = {
    intro: [
      'Two identical pendulums hang side by side. You release one, then the other a moment later. They swing with the same amplitude and the same period, yet they are clearly doing different things at any instant — one rising while the other falls. The missing ingredient is <em>phase</em>: the information about where in its cycle an oscillator is, measured relative to some reference. Amplitude, period and frequency tell you the size and timing of an oscillation; phase tells you its state.',
      'This topic builds the full kinematic toolkit for reading oscillations. You will learn to pull amplitude, period and phase off a displacement–time graph, to shift two oscillators in and out of step using the phase constant φ, and to compute the speed at any displacement from v = ±ω√(A² − x²). The phase lab below displays two oscillators with an adjustable phase difference so you can watch them lock in step, drift into antiphase, or sit in quadrature.'
    ],
    sections: [
      {
        heading: 'Reading the displacement–time graph',
        body: [
          'Plot displacement x against time t for an SHM oscillator and a sinusoid appears. Its <strong>amplitude</strong> A is the height of the crests above the axis — the maximum displacement in metres. The <strong>period</strong> T is the horizontal distance from one crest to the next, the time of one complete cycle in seconds; the <strong>frequency</strong> is f = 1/T. The <strong>angular frequency</strong> ω = 2πf = 2π/T converts the period into radians per second.',
          'The slope of the graph carries physical meaning: slope is velocity. Where the curve is steepest — crossing the time axis — the oscillator moves fastest. At each crest and trough the curve flattens momentarily: zero velocity at maximum displacement. A single measured graph therefore hands you A, T, f, ω and the locations of maximum speed, all in one picture.'
        ]
      },
      {
        heading: 'Phase and the phase constant φ',
        body: [
          'The completely general SHM solution is <strong>x = A sin(ωt + φ)</strong>, where φ (the Greek letter phi, in radians) is the <strong>phase constant</strong>. It fixes where in its cycle the oscillator was at t = 0. The quantity in brackets, (ωt + φ), is the instantaneous phase — the oscillator’s exact state, advancing at ω radians every second. Two oscillators of the same frequency whose phase constants differ by 2π (or any multiple) trace the identical curve; φ = 0 starts the motion at the centre moving positively, while φ = π/2 starts it at a crest.',
          'The <strong>phase difference</strong> Δφ between two same-frequency oscillators is constant and sorts their relationship into three named cases. Δφ = 0: <em>in phase</em> — they rise and fall together. Δφ = π rad (180°): <em>antiphase</em> — one is at its crest exactly when the other is at its trough. Δφ = π/2 (90°): <em>quadrature</em> — when one is at a crest, the other passes through equilibrium. The image of two runners on a circular track helps: identical speeds, constant separation, never catching each other.'
        ]
      },
      {
        heading: 'Speed at any displacement: v = ±ω√(A² − x²)',
        body: [
          'How fast is the oscillator when it sits at displacement x? Combine position and velocity for the same instant. Squaring and adding the identities x = A sin(ωt) and v = Aω cos(ωt) — using sin<sup>2</sup> + cos<sup>2</sup> = 1 — eliminates time entirely: <strong>v = ±ω√(A² − x²)</strong>. The two signs record the two passages through each displacement per cycle: once moving each way.',
          'The formula rewards inspection. At x = ±A the square root vanishes: zero speed at the extremes. At x = 0 the speed peaks at v<sub>max</sub> = Aω. Halfway out, at x = A/2, the speed has fallen to ω√(A² − A²/4) = ωA√(3)/2 ≈ 0.87 v<sub>max</sub> — the oscillator is still almost as fast as its maximum. Plotting v against x traces a closed ellipse (the phase-space loop shown in the lab), a favourite picture because one glance shows speed trading off against displacement.'
        ]
      },
      {
        heading: 'Why phase runs the rest of physics',
        body: [
          'Phase looks like bookkeeping, but it is the quantity that decides every wave phenomenon in this chapter. Whether two overlapping waves add constructively or destructively (Topic 7.8) is a statement about their phase difference. Whether an interference pattern has a maximum or a minimum at a given point (Topic 7.9) is set by the phase difference accumulated along two paths. Whether a driven swing grows or stalls (Topic 7.12) depends on the phase between push and motion.',
          'The habit to build now: when comparing two oscillations of the same frequency, always ask for their phase difference in radians. Time lags, head starts and path differences are all secretly phase differences in disguise, and converting them early keeps the later algebra honest.'
        ]
      }
    ],
    workedExample: {
      problem: 'An oscillator with amplitude A = 0.1 m and angular frequency ω = 20 rad/s follows x = A sin(ωt + φ). (a) Find its speed at displacement x = 0.06 m. (b) At t = 0 the oscillator sits at x = +0.05 m moving in the positive direction; find φ. (c) A second identical oscillator runs a quarter period behind the first; state their phase difference and what that means physically.',
      solution: [
        'Step 1 — (a) principle: v = ω√(A² − x²), evaluated at x = 0.06 m.',
        'Step 2 — substitution: A² − x² = 0.01 − 0.0036 = 0.0064 m²; √0.0064 = 0.08 m; v = 20 × 0.08 = 1.6 m/s.',
        'Step 3 — (b) principle: at t = 0 the equation reads x₀ = A sin φ, so sin φ = 0.05/0.1 = 0.5.',
        'Step 4 — solving: φ = 30° = π/6 rad (chosen over 5π/6 because the mass is moving in the positive direction at t = 0, which requires a positive velocity, v = Aω cos φ > 0).',
        'Step 5 — (c): a quarter period is a phase difference of Δφ = (2π)(T/4)/T = π/2 rad — quadrature. The second oscillator reaches every stage of its cycle a quarter period late: when the first is at a crest, the second is passing through equilibrium.',
        'Answer: v = 1.6 m/s; φ = π/6; Δφ = π/2 (quadrature). Check: at x = 0.06 = 0.6A the speed 1.6 m/s is 80% of v<sub>max</sub> = 2 m/s — consistent with the square-root shape, which keeps the speed high until x approaches A.'
      ]
    },
    keyPoints: [
      'General SHM: x = A sin(ωt + φ), with amplitude A, angular frequency ω = 2πf and phase constant φ in radians.',
      'Amplitude, period and frequency are read directly off the displacement–time graph; slope of that graph is velocity.',
      'Phase constant φ sets the state at t = 0; phase difference Δφ between same-frequency oscillators is constant.',
      'Δφ = 0 (in phase), π (antiphase), π/2 (quadrature) are the three benchmark relationships.',
      'Speed at displacement x: v = ±ω√(A² − x²) — zero at the extremes, maximum Aω at the centre.',
      'Phase difference is the master variable behind superposition, interference and resonance.'
    ],
    misconceptions: [
      { wrong: 'Two oscillations with different amplitudes must have different frequencies.', right: 'Amplitude and frequency are independent. A gentle and a vigorous push of the same swing give different amplitudes at the same frequency; for SHM, T = 2π√(m/k) does not contain A.' },
      { wrong: 'Phase difference of π means one oscillator is half a cycle behind, so they are identical.', right: 'Half a cycle behind means one is at its crest exactly when the other is at its trough — antiphase, the most opposite two oscillations can be. Only a full 2π difference restores identical motion.' },
      { wrong: 'The speed is zero whenever the displacement is zero.', right: 'It is the reverse: x = 0 is where the speed is greatest, v = Aω. The velocity is zero only at the turning points x = ±A.' }
    ],
    checks: [
      {
        q: 'Two identical oscillators have a phase difference of π/2 rad. This means',
        options: ['they reach their crests simultaneously', 'when one is at a crest the other passes through equilibrium', 'they move in exact opposition', 'they must have different frequencies'],
        answer: 1,
        explain: 'π/2 is a quarter cycle — quadrature. Antiphase (π) is exact opposition; identical timing requires Δφ = 0 (or 2π).'
      },
      {
        q: 'An oscillator with A = 0.1 m and ω = 20 rad/s sits at x = 0.06 m. Its speed is',
        options: ['2.0 m/s', '1.6 m/s', '1.2 m/s', '0.8 m/s'],
        answer: 1,
        explain: 'v = ω√(A² − x²) = 20√(0.01 − 0.0036) = 20 × 0.08 = 1.6 m/s. Maximum speed 2 m/s occurs only at x = 0.'
      },
      {
        q: 'On a displacement–time graph, the oscillator’s velocity is greatest',
        options: ['at each crest', 'where the curve crosses the time axis', 'halfway up each rise', 'nowhere — velocity is not shown on this graph'],
        answer: 1,
        explain: 'Velocity is the slope of the x–t curve, and the sinusoid is steepest where it crosses zero displacement — the equilibrium point, where v = Aω.'
      }
    ],
    faq: [
      { q: 'Radians or degrees for phase?', a: 'Always radians in formulas. The phase constant φ and phase differences appear inside sin(ωt + φ), and the sine function in physics is defined with radian argument. A useful conversion: 180° = π rad, 90° = π/2 rad, and one full cycle = 2π rad.' },
      { q: 'Can the phase difference between two oscillators change with time?', a: 'Only if their frequencies differ. Two same-frequency oscillators keep a constant Δφ forever — that is what makes stable interference patterns possible. Different frequencies make the phase difference drift through all values, which is exactly the mechanism behind beats in Topic 7.14.' },
      { q: 'Why does the v–x graph form an ellipse?', a: 'Because v = ω√(A² − x²) rearranges to (x/A)² + (v/Aω)² = 1 — the equation of an ellipse with semi-axes A and Aω. The oscillator runs around this loop once per cycle, and the loop encodes the whole kinematics at a glance.' }
    ]
  };

  /* 7.3 — Energy in Simple Harmonic Motion */
  N.content['shm-energy'] = {
    intro: [
      'Watch a child on a swing in slow motion and follow the energy. At the highest points the child is momentarily still — all energy is gravitational. Plunging toward the lowest point, speed builds to its maximum — all energy is kinetic. The swing trades one form for the other twice every cycle, and the total never changes (ignoring friction). Every oscillator performs this bookkeeping, and for the mass on a spring it can be written down exactly.',
      'The payoff of doing so is a single formula with a surprisingly strong punch: the total energy of SHM is E = ½kA². Double the amplitude and you store four times the energy — which is why a modestly harder pluck of a guitar string makes it very much louder. The SHM energy lab below shows the kinetic and potential bars trading places twice per cycle while the total bar holds rock steady at ½kA².'
    ],
    sections: [
      {
        heading: 'The energy bank: kinetic and potential',
        body: [
          'For a mass on a spring displaced by x, the stored elastic potential energy is <strong>U = ½kx²</strong>, the work done against the spring’s pull in stretching it that far (the factor ½ appears because the force grows from zero to kx during the stretch). The kinetic energy is K = ½mv², as always. With no friction, mechanical energy is conserved: <strong>E = K + U = constant</strong> throughout the motion.',
          'The two partners hand over energy smoothly. Pull the mass to x = A and hold it: U = ½kA², K = 0. Release: the spring accelerates the mass, U drains into K, and at x = 0 the transfer is complete — K = ½kA², the speed at its maximum Aω. Beyond the centre the spring is being compressed rather than stretched, the force reverses, and the mass pays its kinetic energy back into potential until it stops at x = −A. Two complete exchanges per cycle.'
        ]
      },
      {
        heading: 'E = ½kA² and the amplitude-squared law',
        body: [
          'Because the turning point is where all the energy is potential, the total energy is simply <strong>E = ½kA²</strong>, or equivalently <strong>E = ½mω²A²</strong> since k = mω². The dependence on <em>amplitude squared</em> is the physics to remember: energy quadruples when amplitude doubles. This is not a quirk of springs — waves of every kind carry energy proportional to amplitude squared, a fact that returns for sound loudness and light intensity.',
          'Combining E = K + U with U = ½kx² gives the energy at any displacement: <strong>U = ½kx²</strong> and <strong>K = ½k(A² − x²)</strong>. Halfway out, at x = A/2, the potential holds ¼ of the total and the kinetic holds ¾ — a ratio of 3:1. The kinetic fraction (1 − x²/A²) is an inverted parabola in x: flat-topped near the centre, plunging to zero at the extremes, mirroring the speed formula of Topic 7.2.'
        ]
      },
      {
        heading: 'Energy in time and in position',
        body: [
          'Plotted against time, K and U each oscillate as sin² and cos² curves — they <em>double</em> the oscillation frequency, peaking twice per cycle (the mass is fastest moving right through the centre and again moving left). Their sum stays a flat line, which is the visual signature of energy conservation. Plotted against displacement x, U is a parabola and K is the same parabola flipped upside down: the two curves fit together into a rectangle of height E, slicing it at the current position.',
          'This rectangular picture is the deep one. An oscillator of energy E is a ball rolling in the U-shaped potential well ½kx², turning back where the parabola reaches E — at x = ±A, which is precisely why amplitude fixes energy. The energy lab draws exactly these curves: watch the marker ride the parabola as the bars swing.'
        ]
      },
      {
        heading: 'Damping: energy leaking away',
        body: [
          'Real oscillators lose energy to friction and air resistance, a leakage called <strong>damping</strong>. Each cycle converts a little of the ½kA² into heat and sound, so the amplitude steps down gradually. The dying swing still keeps excellent time: for light damping the period barely changes while the amplitude decays, which is why a pendulum clock can run for days between windings and still keep seconds.',
          'Damping is not always the enemy. A car’s shock absorbers are deliberately heavy dampers — they drain the spring’s energy within a cycle or two so the body does not keep bouncing after every bump. The design question, taken up properly in Topic 7.12, is how much damping to install: too little and the system rings; too much and it barely moves at all.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 0.5 kg mass oscillates on a spring of stiffness k = 200 N/m with amplitude A = 0.1 m. Find (a) the total energy, (b) the kinetic and potential energies at x = A/2, and (c) the speed at x = A/2.',
      solution: [
        'Step 1 — (a) principle: E = ½kA², all energy being potential at the turning point.',
        'Step 2 — substitution: E = ½ × 200 × (0.1)² = 100 × 0.01 = 1 J.',
        'Step 3 — (b) principle: U = ½kx² at x = 0.05 m; K = E − U.',
        'Step 4 — substitution: U = ½ × 200 × (0.05)² = 100 × 0.0025 = 0.25 J; K = 1 − 0.25 = 0.75 J. The ratio K : U = 0.75 : 0.25 = 3 : 1.',
        'Step 5 — (c) principle: K = ½mv², so v = √(2K/m) = √(2 × 0.75/0.5) = √3 = 1.73 m/s.',
        'Answer: E = 1 J; at half-amplitude U = 0.25 J, K = 0.75 J (ratio 3:1); v = 1.73 m/s. Cross-check with kinematics: v = ω√(A² − x²) = 20√(0.01 − 0.0025) = 20√0.0075 = 1.73 m/s — the two routes agree, as energy conservation demands.'
      ]
    },
    keyPoints: [
      'Elastic potential energy U = ½kx²; kinetic K = ½mv²; with no friction, E = K + U stays constant.',
      'Total energy of SHM: E = ½kA² = ½mω²A² — proportional to amplitude <em>squared</em>.',
      'At displacement x: K = ½k(A² − x²) and U = ½kx²; at x = A/2 the KE:PE ratio is 3:1.',
      'Kinetic energy peaks at equilibrium; potential peaks at x = ±A; K and U oscillate at twice the motion’s frequency.',
      'The v–x relationship v = ω√(A² − x²) is the energy statement in disguise.',
      'Damping drains E into heat, so amplitude decays — but lightly damped oscillators keep their period to excellent accuracy.'
    ],
    misconceptions: [
      { wrong: 'At the equilibrium position the energy is zero because the displacement is zero.', right: 'Only the potential energy is zero there. The total energy is unchanged — it has all become kinetic, which is exactly why the speed is maximum at the centre.' },
      { wrong: 'Doubling the amplitude doubles the energy.', right: 'E = ½kA² quadruples when A doubles. To store twice the energy you increase the amplitude by a factor of √2, not 2.' },
      { wrong: 'When a damped oscillator loses energy, it slows down uniformly — smaller amplitude means slower motion.', right: 'The peak speed Aω shrinks with the amplitude, but the time per cycle stays essentially the same. The motion becomes smaller, not slower: that is why damping ruins loudness long before it ruins a clock’s timekeeping.' }
    ],
    checks: [
      {
        q: 'The amplitude of an SHM oscillator is doubled. Its total energy becomes',
        options: ['twice as large', 'four times as large', 'unchanged', 'half as large'],
        answer: 1,
        explain: 'E = ½kA² is proportional to A², so doubling A multiplies E by 4. The same amplitude-squared law governs the energy carried by waves.'
      },
      {
        q: 'At displacement x = A/2, the ratio of kinetic to potential energy is',
        options: ['1:1', '1:3', '3:1', '4:1'],
        answer: 2,
        explain: 'U = ½k(A/2)² = ¼E, so K = ¾E. The ratio K:U = 3:1 — most of the energy is still kinetic at half amplitude.'
      },
      {
        q: 'When the oscillator is at maximum displacement,',
        options: ['its kinetic energy is greatest', 'its kinetic energy is zero and all energy is potential', 'kinetic and potential energies are equal', 'its total energy has dropped to half'],
        answer: 1,
        explain: 'At x = ±A the mass is momentarily at rest (K = 0) and the spring is at maximum stretch, so E = ½kA² is entirely potential.'
      }
    ],
    faq: [
      { q: 'Why do K and U oscillate at twice the frequency of the motion?', a: 'Because each form depends on a square. The mass is fastest at the centre moving right and again moving left — two kinetic-energy peaks per cycle, at times separated by half a period. Squaring a sinusoid halves its period: sin² completes a full pattern every π radians.' },
      { q: 'Where does the ½ in ½kx² come from?', a: 'From work done against a force that grows linearly from zero. Stretching from 0 to x against an average force of kx/2 gives W = (kx/2) × x = ½kx². Graphically it is the area of the triangle under the Hooke’s-law line.' },
      { q: 'Is the amplitude-squared law true for waves too?', a: 'Yes. The energy carried by a wave — a sound’s loudness, a light’s intensity — is proportional to the square of its amplitude. Doubling a wave’s amplitude delivers four times the energy flow, for the same underlying reason: energy depends on speed squared, and speed is proportional to amplitude.' }
    ]
  };

  /* 7.4 — The Simple Pendulum */
  N.content['simple-pendulum'] = {
    intro: [
      'Around 1583, the teenager Galileo reportedly timed a swinging lamp in the cathedral of Pisa against his own pulse and noticed something nobody had: the lamp completed large arcs and small arcs in the same time. That observation — the period does not depend on the amplitude, and apparently not on the weight of the bob either — eventually put pendulums inside clocks and kept humanity’s time for three centuries.',
      'The pendulum earns its place in this chapter because it is a mass–spring oscillator in disguise. Gravity supplies the restoring force along the arc, and after one honest approximation the motion is exactly SHM with period T = 2π√(L/g). The formula is also a gravity meter: time a pendulum of known length and you have measured g, the classic laboratory experiment you can repeat in the Pendulum & SHM Lab below.'
    ],
    sections: [
      {
        heading: 'The restoring force along the arc',
        body: [
          'A simple pendulum is a point mass m on a light, inextensible string of length L, free to swing in a plane. At angular displacement θ from vertical, two forces act: the tension along the string and the weight mg straight down. Only the component of weight <em>along the arc</em> — mg sin θ — pushes the bob back toward the lowest point; the perpendicular component merely tensions the string. The restoring force is therefore F = −mg sin θ, always pointing toward equilibrium.',
          'This is almost, but not exactly, the Hooke’s-law form. The honest small-angle approximation rescues it: for θ measured in radians, sin θ ≈ θ to better than one part in a thousand below 10°. With that substitution, F ≈ −mgθ = −(mg/L)(Lθ) = −(mg/L)x, where x = Lθ is the displacement along the arc. This is Hooke’s law with effective spring constant k = mg/L.'
        ]
      },
      {
        heading: 'T = 2π√(L/g) — and what is missing',
        body: [
          'Dropping k = mg/L into the mass–spring period T = 2π√(m/k) gives the pendulum formula <strong>T = 2π√(L/g)</strong>. Read it as a list of testable predictions. The mass cancels — a heavy bob and a light one keep identical time, because the same m appears in the driving force (mg) and in the inertia it must accelerate. The period grows as the square root of length: quadruple L and T doubles. And the period shrinks with gravity: on the Moon, with g = 1.62 m/s², the same pendulum runs slow by the factor √(9.8/1.62) ≈ 2.5.',
          'A pendulum of length L = 0.994 m at g = 9.8 m/s² has T = 2π√(0.994/9.8) ≈ 2.0 s — one second per swing — the historic “seconds pendulum” once proposed as the definition of the metre. Note the validity condition stamped on everything above: θ ≲ 10°. At 60° the true period is about 7% longer than the small-angle formula predicts, an error no clockmaker would tolerate.'
        ]
      },
      {
        heading: 'Measuring g with a pendulum',
        body: [
          'Inverting the formula gives <strong>g = 4π²L/T²</strong>, so a measured length and a measured period determine the local gravitational field. The craft is in the timing. One swing is too brief to time accurately, so you time N = 10 or 20 complete swings and divide — a random timing error of 0.2 s then contaminates each period by only 0.02 s or less. Always measure L to the centre of the bob, from the pivot.',
          'The professional version plots T² against L for several lengths. Since T² = (4π²/g)L, the graph is a straight line through the origin whose slope is 4π²/g — and extracting g from a slope averages away most of the scatter in individual timings. In the pendulum lab below you can shorten and lengthen the string and watch the small-angle prediction track the fully simulated swing, seeing exactly where large amplitudes begin to betray the formula.'
        ]
      },
      {
        heading: 'Pendulums in other places, and the limits',
        body: [
          'Because g is the only environmental variable, the pendulum doubles as a gravity probe and a thought-experiment device. In a lift accelerating upward at 2 m/s², the effective gravity is g + 2 = 11.8 m/s² and our 0.994 m pendulum quickens from 2.0 s to 2π√(0.994/11.8) ≈ 1.8 s. In free fall (effective g = 0) the pendulum stops swinging altogether — astronauts on the International Space Station cannot use one.',
          'The idealisation ignores the string’s own mass, air drag on the bob, and the buoyancy of air — all small but real. The clockmaking era engineered around them: heavy bobs to dominate air drag, stiff suspension springs, and pressure-compensated cases. The largest deliberate limit remains the small-angle requirement: release gently.'
        ]
      }
    ],
    workedExample: {
      problem: 'A pendulum has length 0.994 m. Take g = 9.8 m/s² for parts (a) and (b). (a) Find its small-angle period. (b) The same pendulum swings on the Moon, where g = 1.62 m/s² — find its period there. (c) A student times 10 complete swings of the Earth pendulum as 20.0 s; using the pendulum formula, what value of g does the student obtain?',
      solution: [
        'Step 1 — (a) principle: T = 2π√(L/g) for small amplitudes.',
        'Step 2 — substitution: L/g = 0.994/9.8 = 0.1014 s²; √0.1014 = 0.3185 s; T = 2π × 0.3185 = 2.00 s.',
        'Step 3 — (b) on the Moon: T = 2π√(0.994/1.62) = 2π√0.6136 = 2π × 0.7833 = 4.92 s — about 2.5 times slower than on Earth.',
        'Step 4 — (c) principle: from the timing, T = 20.0/10 = 2.00 s; then g = 4π²L/T².',
        'Step 5 — substitution: g = 4π² × 0.994/(2.00)² = 39.48 × 0.994/4.00 = 39.24/4.00 = 9.81 m/s².',
        'Answer: T = 2.00 s on Earth, 4.92 s on the Moon, and the timing experiment yields g ≈ 9.81 m/s². Sanity check: T² = 4.00 s² and L ≈ 1 m demand g ≈ 4π²/4 ≈ 9.87 m/s² to zeroth order — close to the exact 9.81, as expected for a near-metre pendulum.'
      ]
    },
    keyPoints: [
      'Restoring force along the arc: F = −mg sin θ ≈ −(mg/L)x for small angles — SHM with effective k = mg/L.',
      'Pendulum period: T = 2π√(L/g) — independent of the bob’s mass and (approximately) of amplitude.',
      'Small-angle validity: θ ≲ 10°; at 10° the period is only 0.2% long, but at 60° it is about 7% long.',
      'Gravity meter: g = 4π²L/T²; time many swings and divide, or plot T² against L and use the slope 4π²/g.',
      'Quadrupling length doubles the period; weaker gravity lengthens it (Moon: ≈2.5× Earth’s period).',
      'In free fall the pendulum does not oscillate — no effective gravity, no restoring force.'
    ],
    misconceptions: [
      { wrong: 'A heavier bob swings faster, so its period is shorter.', right: 'Mass cancels exactly: the weight drives the motion (force ∝ m) but inertia resists it (also ∝ m). Big bobs and small bobs of the same length keep identical time — Galileo’s point.' },
      { wrong: 'Pulling the bob farther back gives it more distance to cover, so each swing takes longer.', right: 'For small angles the period is independent of amplitude: the bob also moves proportionally faster. Only beyond about 10° does the period creep upward — 7% long at 60°.' },
      { wrong: 'To make a pendulum clock tick twice as fast you double the length.', right: 'The dependence is a square root, so T ∝ √L: doubling length multiplies the period by √2 ≈ 1.41. To halve the period you must quarter the length.' }
    ],
    checks: [
      {
        q: 'To halve the period of a pendulum you should',
        options: ['halve its length', 'quarter its length', 'double its length', 'halve the bob’s mass'],
        answer: 1,
        explain: 'T ∝ √L, so T halves only when L falls to a quarter. Mass has no effect at all.'
      },
      {
        q: 'A pendulum clock is moved to the Moon, where g is about one-sixth of Earth’s. Its period',
        options: ['decreases', 'stays the same', 'increases', 'becomes zero'],
        answer: 2,
        explain: 'T = 2π√(L/g): smaller g under the square root gives a larger T — about 2.5 times larger for the Moon, so the clock runs slow.'
      },
      {
        q: 'The small-angle approximation sin θ ≈ θ (θ in radians) underlies the pendulum formula. It is reliable for',
        options: ['amplitudes up to about 10°', 'any amplitude below 90°', 'all amplitudes whatsoever', 'only amplitudes above 45°'],
        answer: 0,
        explain: 'Below 10° (0.17 rad) sin θ and θ differ by under 0.5%, keeping the period within about 0.2% of the formula. The error grows rapidly beyond that — about 7% at 60°.'
      }
    ],
    faq: [
      { q: 'Why measure 10 or 20 swings instead of one?', a: 'Timing uncertainty is roughly constant per measurement, so spreading it over many swings shrinks the error per period. If your reaction time is 0.2 s, one 2-second swing carries a 10% error; the same 0.2 s spread over 10 swings is 1% per period.' },
      { q: 'Does the pendulum formula work for a swing of any size?', a: 'No — it is the small-angle limit. The exact period grows with amplitude, by about 0.2% at 10°, 1% at 22°, and 7% at 60°. This is why demonstration pendulums are released gently and why the lab compares the exact simulation against the small-angle prediction.' },
      { q: 'What happens to a pendulum in an orbiting spacecraft?', a: 'Both bob and pivot are in free fall, so there is no effective gravity to create a restoring force. The pendulum just floats. Timekeeping in orbit instead uses mass–spring or atomic systems, where gravity plays no role.' }
    ]
  };

  /* 7.5 — Mechanical Waves & Propagation */
  N.content['wave-propagation'] = {
    intro: [
      'Do the wave in a stadium and every spectator stands and sits exactly once — yet nothing travels around the ground except the pattern. Flick the end of a rope and a bump races to the far end while the rope itself never leaves your hand. This is the essence of a mechanical wave: <em>energy travelling through a medium without the medium travelling with it</em>. The rope’s particles oscillate about fixed average positions; what moves down the rope is the disturbance.',
      'Because a mechanical wave is powered by the interactions between the particles of the medium, it cannot exist without one — sound dies in the vacuum of space however loudly the spaceship explodes in the movie. This topic sets up the vocabulary of wave motion, the master equation v = fλ, and the two properties of a string that set its wave speed. The wave-on-a-string lab below lets you drive one end with any frequency and tension and measure the speed for yourself.'
    ],
    sections: [
      {
        heading: 'What a mechanical wave requires',
        body: [
          'Every mechanical wave is an oscillation handed from one bit of medium to the next, and it needs two properties of that medium. <strong>Elasticity</strong>: each element, when displaced, pulls or pushes its neighbour back — without forces between particles a nudge given to one particle stays with that particle. <strong>Inertia</strong>: each element resists acceleration, so the nudge takes time to transfer, and the disturbance propagates at a finite speed rather than instantly.',
          'The competing demands of these two properties explain every wave speed in this chapter: stiffer coupling between neighbours (more elasticity) passes the disturbance along faster, while heavier particles (more inertia) slow it down. Sound outruns the wave on a Slinky because air’s stiffness-to-density ratio is larger. Nothing about the source appears in the speed — that fact organises everything that follows.'
        ]
      },
      {
        heading: 'Transverse and longitudinal waves',
        body: [
          'Waves are sorted by how the medium moves relative to the travel direction. In a <strong>transverse wave</strong> the particles oscillate perpendicular to the direction of propagation: the rope bump travels horizontally while the rope’s segments move vertically. Waves on strings, ripples on water and all of light (which needs no medium) are transverse.',
          'In a <strong>longitudinal wave</strong> the particles oscillate along the propagation direction, compressing and stretching the medium in bands — sound in air is the leading example, and Topic 7.6 examines it in detail. Push one coil of a stretched Slinky toward the far end and watch a compression travel: the coils move briefly in the propagation direction, then back. Most wave phenomena in this chapter — superposition, interference, standing waves — treat both kinds identically, because both are travelling disturbances obeying the same equations.'
        ]
      },
      {
        heading: 'v = fλ — and who sets what',
        body: [
          'Three numbers describe a travelling wave: its frequency f (cycles per second, set entirely by the <em>source</em> — how fast the hand shakes or the speaker cone vibrates), its wavelength λ (metres between successive crests, set by the <em>medium</em>), and its speed v, set by the medium alone. The three are locked together by <strong>v = fλ</strong>: in one period T = 1/f the wave advances exactly one wavelength, so its speed is λ/T = fλ.',
          'The division of responsibility is the source of endless exam questions. When a wave crosses into a new medium it keeps its frequency (the boundary is shaken at the source’s rate, whatever it is made of) while the speed changes, so the wavelength must change in proportion. For a stretched string the speed is <strong>v = √(T/μ)</strong>, where T is the tension in newtons and μ the mass per unit length in kg/m (a 4 m string of mass 0.04 kg has μ = 0.01 kg/m). Tighter or lighter strings carry waves faster — which is why tightening a guitar string raises its pitch, as the standing waves it supports (Topic 7.10) speed up.'
        ]
      },
      {
        heading: 'Applications and honest limits',
        body: [
          'The string formula and v = fλ between them run the physics of music: a string’s tension and thickness fix its wave speed, its fixed length fixes which wavelengths fit, and frequency follows. The same logic scaled up treats seismic waves — the ground is the medium, and earthquake waves race around the planet at kilometres per second, slower in softer rock, faster in stiff rock.',
          'Limits: v = √(T/μ) describes an ideal flexible string; real strings add stiffness, which makes very high frequencies travel slightly faster (why a badly made piano sounds sharp in the treble). The formula also assumes the amplitude is small enough not to change the tension. And no mechanical wave outranks its medium’s rules — reduce the medium to nothing and the speed, along with the wave, vanishes.'
        ]
      }
    ],
    workedExample: {
      problem: 'A string is stretched with tension T = 100 N and has mass per unit length μ = 0.01 kg/m. (a) Find the wave speed. (b) The far end is driven at f = 50 Hz — what wavelength appears on the string? (c) The tension is quadrupled to 400 N. Find the new speed and the new wavelength at the same 50 Hz.',
      solution: [
        'Step 1 — (a) principle: v = √(T/μ) for a stretched string.',
        'Step 2 — substitution: T/μ = 100/0.01 = 10,000 m²/s²; v = √10,000 = 100 m/s.',
        'Step 3 — (b) principle: the medium sets v and the source sets f; the wavelength adjusts as λ = v/f.',
        'Step 4 — substitution: λ = 100/50 = 2.0 m.',
        'Step 5 — (c): v = √(400/0.01) = √40,000 = 200 m/s (square root of four times the tension gives twice the speed); then λ = 200/50 = 4.0 m.',
        'Answer: 100 m/s and λ = 2.0 m originally; 200 m/s and λ = 4.0 m after retensioning. Check the pattern: the frequency never changed — the medium, not the source, owns the speed, and wavelength follows it.'
      ]
    },
    keyPoints: [
      'A mechanical wave transports energy through a medium without net transport of matter.',
      'It requires elasticity (forces between particles) and inertia — no medium, no mechanical wave.',
      'Transverse: oscillation perpendicular to travel (strings, water, light). Longitudinal: oscillation along travel (sound).',
      'v = fλ: frequency is set by the source, speed by the medium, wavelength by their product.',
      'String wave speed: v = √(T/μ); T in newtons, μ = mass per unit length in kg/m.',
      'Crossing into a new medium changes v and λ but never f.'
    ],
    misconceptions: [
      { wrong: 'Waves carry the medium along with them from source to receiver.', right: 'The medium oscillates about fixed average positions. A floating ball bobs in place as a water wave passes under it; only the pattern and its energy travel.' },
      { wrong: 'Shaking the end of a rope harder (larger amplitude) makes the wave travel faster.', right: 'Amplitude changes neither the speed nor the frequency. Speed belongs to the medium through v = √(T/μ) — only changing tension or density changes it.' },
      { wrong: 'A higher-frequency wave always moves faster than a lower-frequency one.', right: 'In a given medium all frequencies travel at the same v (ignoring dispersion), so higher f simply means shorter λ — their product is pinned to the medium’s speed.' }
    ],
    checks: [
      {
        q: 'For a wave travelling on a string, which quantity is fixed by the source (the hand or driver shaking the end)?',
        options: ['The wave speed', 'The frequency', 'The wavelength', 'The tension'],
        answer: 1,
        explain: 'The source sets how often it shakes — the frequency. The medium’s tension and density set the speed, and the wavelength follows from λ = v/f.'
      },
      {
        q: 'A string with tension 100 N and μ = 0.01 kg/m carries a wave at',
        options: ['10 m/s', '100 m/s', '1000 m/s', '1 m/s'],
        answer: 1,
        explain: 'v = √(T/μ) = √(100/0.01) = √10,000 = 100 m/s.'
      },
      {
        q: 'Which of these cannot travel through the vacuum of space?',
        options: ['Sunlight', 'Radio signals from a satellite', 'Sound from an exploding spaceship', 'X-rays from a distant galaxy'],
        answer: 2,
        explain: 'Sound is a mechanical wave that needs a medium to compress and rarefy. Light, radio and X-rays are electromagnetic waves and travel through vacuum fine.'
      }
    ],
    faq: [
      { q: 'Why does tightening a guitar string raise its pitch?', a: 'Tension raises the wave speed v = √(T/μ) while the string’s vibrating length stays fixed, so the wavelengths of its standing waves cannot change. Frequency f = v/λ must rise with v — a higher note.' },
      { q: 'Is water’s “wave” transverse or longitudinal?', a: 'Genuine deep-water waves are a mixture: each water particle moves in a small circle, combining transverse and longitudinal components. In this chapter’s ripple-tank contexts the transverse picture is what the surface shape shows, which is why ripples are drawn like string waves.' },
      { q: 'Does a wave ever move faster than the particles of its medium?', a: 'Usually, yes, and there is no contradiction: the wave speed is the speed of the pattern, not of any particle. Your hand moves the rope end up and down at under a metre per second while the bump races away at tens of metres per second.' }
    ]
  };

  /* 7.6 — Longitudinal Waves & Sound */
  N.content['longitudinal-waves'] = {
    intro: [
      'Clap your hands and something invisible races outward at roughly 340 metres per second, reaches a friend’s ear a moment later, and — if you clapped hard enough — stings their eardrum. Sound is the flagship longitudinal wave: the air does not fly from your hands to their ear, but is squeezed and released in bands as the disturbance passes, each air molecule shuttling back and forth by a microscopic distance along the direction of travel.',
      'Because the motion hides along the propagation direction, longitudinal waves need two graphs to see properly — one tracking where the molecules sit, the other tracking the pressure they create — and the two are strikingly out of step. This topic builds those pictures, states the speed of sound in air and its dependence on temperature, and sets out how amplitude, frequency and overtone mixture map onto loudness, pitch and timbre. The sound lab below shows a driven chain of air molecules with both graphs drawn live.'
    ],
    sections: [
      {
        heading: 'Compressions and rarefactions',
        body: [
          'Picture a loudspeaker cone pushing forward. It crowds the air just ahead of it into a band of higher pressure — a <strong>compression</strong> — and that crowded band, pushing outward on the air in front of it and pulling back on the air behind, launches the disturbance onward. As the cone retreats it thins the air into a <strong>rarefaction</strong>, a band of below-average pressure, which follows the compression out. A continuous tone is an alternating train of these bands streaming away at the speed of sound.',
          'The molecules themselves barely commute: at conversational volumes each air molecule drifts a fraction of a millimetre about its home position, while the pattern they carry travels hundreds of metres. The <strong>wavelength</strong> of a sound is the distance from one compression to the next (equivalently, rarefaction to rarefaction) — the same λ that appears in v = fλ, where f is the number of compressions passing a point each second.'
        ]
      },
      {
        heading: 'Two graphs of one wave — displacement and pressure',
        body: [
          'A longitudinal wave is usually drawn twice. The <strong>displacement graph</strong> plots how far each molecule sits from its home position against distance along the wave. The <strong>pressure graph</strong> plots the local pressure against the same distance. The two curves look like the same sinusoid shifted by a quarter wavelength — and the shift is the physics.',
          'Where displacement is greatest, neighbouring molecules are displaced by nearly the same amount, so the spacing — and pressure — is close to normal. Pressure extremes occur where the displacement curve is <em>steepest</em>: there, neighbours are displaced by very different amounts, crowding together (compression, pressure maximum) or spreading apart (rarefaction, pressure minimum). So pressure maxima sit a quarter wavelength ahead of displacement maxima. Both graphs describe the same wave; the ear, being a pressure detector, hears the pressure version.'
        ]
      },
      {
        heading: 'The speed of sound and its temperature dependence',
        body: [
          'Sound speed in air follows the elasticity-versus-inertia logic of Topic 7.5: at 0 °C it is close to 331 m/s. Warm air carries sound faster, because hotter molecules move quicker and pass the disturbance along sooner, and the dependence is neatly linear over everyday ranges: <strong>v ≈ 331 + 0.6 T(°C)</strong> m/s. At 20 °C this gives 331 + 12 = 343 m/s; on a 40 °C afternoon, 355 m/s.',
          'The medium’s identity matters even more than its temperature. Sound travels about 1500 m/s in water and roughly 5000 m/s in steel — stiff materials with tightly coupled atoms pass the squeeze along enthusiastically. In helium gas the speed is about three times that in air, which is why a helium-filled voice sounds bright and squeaky: the gas column in the throat resonates at higher frequencies. A 100 Hz tone in 20 °C air has wavelength λ = v/f = 343/100 = 3.43 m; the concert-A of 440 Hz has λ = 343/440 ≈ 0.78 m.'
        ]
      },
      {
        heading: 'Loudness, pitch, timbre — and the edges of hearing',
        body: [
          'Three perceptual labels map onto three physical properties. <strong>Loudness</strong> tracks the amplitude of the pressure swing — the height of the pressure graph — with energy flow proportional to amplitude squared, as for all waves. <strong>Pitch</strong> tracks frequency: young human ears hear from about 20 Hz to 20,000 Hz, with dog ears extending far above and elephants far below. <strong>Timbre</strong> — why a violin and a flute playing the same note sound different — is the mixture of overtones riding above the fundamental frequency.',
          'The vocabulary beyond the band: ultrasound above 20 kHz (medical imaging, sonar) and infrasound below 20 Hz (earthquakes, elephant calls). And the hard limit inherited from Topic 7.5: no medium, no sound. The silent explosion in space is not cinematic license — it is the correct physics.'
        ]
      }
    ],
    workedExample: {
      problem: 'A tuning fork vibrates at 100 Hz in air. (a) Find the wavelength of its sound at 20 °C. (b) Find the wavelength of the same note on a cold 0 °C day. (c) A distant lightning flash is seen, and thunder is heard 3.0 s later at 20 °C — how far away was the strike?',
      solution: [
        'Step 1 — (a) principle: v ≈ 331 + 0.6 T(°C) gives the speed; then λ = v/f.',
        'Step 2 — substitution: v = 331 + 0.6 × 20 = 331 + 12 = 343 m/s; λ = 343/100 = 3.43 m.',
        'Step 3 — (b): v = 331 + 0.6 × 0 = 331 m/s; λ = 331/100 = 3.31 m — colder air is slower, so the same frequency squeezes into a shorter wavelength.',
        'Step 4 — (c) principle: light arrives essentially instantly, so the 3.0 s delay is the sound’s travel time; distance = v × t.',
        'Step 5 — substitution: d = 343 × 3.0 = 1029 m ≈ 1.0 km.',
        'Answer: λ = 3.43 m at 20 °C, 3.31 m at 0 °C, and the lightning struck about 1.0 km away. Field check: the rule “3 seconds per kilometre” follows directly from 1000/343 ≈ 2.9 s.'
      ]
    },
    keyPoints: [
      'Sound is a longitudinal wave: air molecules oscillate along the propagation direction in compressions (high pressure) and rarefactions (low pressure).',
      'Wavelength is the compression-to-compression distance; v = fλ applies exactly as for string waves.',
      'Displacement and pressure graphs describe the same wave shifted by a quarter wavelength; pressure extremes sit where the displacement curve is steepest.',
      'Speed of sound in air: v ≈ 331 + 0.6 T(°C) m/s — 343 m/s at 20 °C; much faster in water (≈1500 m/s) and steel (≈5000 m/s).',
      'Loudness tracks pressure amplitude (energy ∝ amplitude²), pitch tracks frequency (20 Hz–20 kHz audible), timbre tracks the overtone mixture.',
      'Sound requires a medium: it cannot travel through vacuum.'
    ],
    misconceptions: [
      { wrong: 'Sound travels as a transverse wave, like ripples on a pond.', right: 'Air molecules shuttle back and forth along the direction of travel — longitudinal, not transverse. Transverse sound waves cannot exist in plain air because air has no stiffness against shear.' },
      { wrong: 'The air between speaker and listener moves with the sound.', right: 'Each molecule oscillates about a fixed home position, drifting a fraction of a millimetre. Only the band pattern of compressions and rarefactions travels the room.' },
      { wrong: 'Sound travels faster on a cold day because cold air is denser.', right: 'Cold air is denser but its molecules move more slowly, and the molecular speed wins: 331 m/s at 0 °C versus 343 m/s at 20 °C. Sound is slower in the cold.' }
    ],
    checks: [
      {
        q: 'In a sound wave travelling to the east, the air molecules oscillate',
        options: ['north and south', 'east and west, along the travel direction', 'in circles', 'not at all'],
        answer: 1,
        explain: 'Sound is longitudinal: the oscillation is along the propagation direction, producing the compressions and rarefactions the ear detects.'
      },
      {
        q: 'The speed of sound in air at 20 °C is about',
        options: ['331 m/s', '343 m/s', '355 m/s', '1500 m/s'],
        answer: 1,
        explain: 'v ≈ 331 + 0.6 × 20 = 343 m/s. The 331 value belongs to 0 °C, and 1500 m/s is water.'
      },
      {
        q: 'A compression is a region where',
        options: ['pressure and density are above average', 'pressure is below average', 'molecules are permanently displaced forward', 'the displacement is maximum'],
        answer: 0,
        explain: 'Compressions crowd molecules together, raising both pressure and density. Displacement itself is largest where pressure is normal — the two graphs are a quarter wavelength out of step.'
      }
    ],
    faq: [
      { q: 'Why can’t sound travel through space?', a: 'Space is not empty enough to be mysterious about it — it is too empty. With essentially no molecules to compress and rarefy, there is no medium to hand the disturbance along. Astronauters communicate by radio, an electromagnetic wave that needs no medium.' },
      { q: 'Why does the pressure graph matter if displacement already describes the wave?', a: 'Because the ear is a pressure gauge: the eardrum is pushed by pressure differences, not by tracking any molecule’s position. Both graphs carry the same information — frequency, wavelength, speed — but the pressure version is the one your ear actually reads.' },
      { q: 'Does sound travel faster in warm air because warm air is less dense?', a: 'The temperature effect wins through molecular speed, not density: hotter molecules collide more often and pass the disturbance along faster. The density change with temperature is small and acts the other way, but is overwhelmed.' }
    ]
  };

  /* 7.7 — Wave Parameters: Amplitude, Wavelength, Frequency & Speed */
  N.content['wave-parameters'] = {
    intro: [
      'To know a wave completely you need two photographs, not one. Freeze the scene at a single instant — a snapshot of the sea from a cliff — and you can read the shape in space: how tall the crests are and how far apart they sit. Instead, park yourself at one point and record how the surface rises and falls with time — a buoy’s log — and you can read the rhythm: how long each cycle takes. Neither view alone tells you how fast the wave is moving; together they fix everything.',
      'This topic assembles the complete parameter set of a travelling wave and the algebra that connects it: amplitude and wavelength from the snapshot, period and frequency from the history, and the wave number k and angular frequency ω that compress both into radian language. The wave parameter workbench below displays the same wave side by side as a snapshot and as a point’s history, so you can watch which knobs move which graph.'
    ],
    sections: [
      {
        heading: 'The snapshot: amplitude and wavelength',
        body: [
          'Take the instant photograph — the graph of displacement <em>against position</em> at a fixed time. The <strong>amplitude</strong> A is the maximum displacement of the medium from its rest level, read off the crests (or troughs) in metres; it measures the violence of the disturbance, not its size in space. The <strong>wavelength</strong> λ is the distance between successive corresponding points — crest to adjacent crest, or trough to trough — in metres; it measures the spatial footprint of one complete cycle of the wave.',
          'Crests and troughs are the vocabulary for the extremes: a crest is a point of maximum positive displacement, a trough maximum negative. Two points of the wave separated by a whole number of wavelengths are doing exactly the same thing at the same time — they are <em>in phase</em> in the spatial sense, a phrase that becomes powerful in Topic 7.8.'
        ]
      },
      {
        heading: 'The history: period and frequency at a point',
        body: [
          'Now ignore the rest of the wave and watch one point of the medium — the buoy bobbing in place. Its displacement plotted <em>against time</em> is a sinusoid whose <strong>period</strong> T is the time for one complete up-and-down cycle, in seconds, and whose <strong>frequency</strong> f = 1/T counts cycles per second in hertz. The period and frequency of this history are set by the source: the point oscillates exactly as often as the source drives it, whatever the medium.',
          'The distinction between the two graphs is the distinction between space and time, and mixing them up is the commonest error in wave physics. The snapshot’s horizontal axis is position; the history’s is time. Wavelength (metres) belongs to the snapshot; period (seconds) to the history. Same wave, same sinusoid shape — different question answered.'
        ]
      },
      {
        heading: 'v = fλ and the radian toolkit',
        body: [
          'Link the two views with one sentence: in one period, the wave advances one wavelength. Hence the speed is <strong>v = λ/T = fλ</strong> — metres per second. It is worth deriving rather than memorising, because the derivation shows which side each parameter sits on: frequency belongs to the source, speed to the medium, and wavelength is whatever the two force it to be.',
          'Physics also compresses both graphs into radians. The <strong>wave number</strong> k = 2π/λ (radians per metre) counts how many radians of the spatial pattern fit in one metre; the <strong>angular frequency</strong> ω = 2πf (radians per second) does the same for time. The full travelling wave then takes the compact form y = A sin(kx − ωt), and the speed falls out as <strong>v = ω/k</strong> — check it: ω/k = (2πf)/(2π/λ) = fλ. A wave with λ = 0.5 m and T = 0.02 s has f = 50 Hz, v = 25 m/s, k = 12.6 rad/m and ω = 314 rad/s — one wave, four numbers, all consistent.'
        ]
      },
      {
        heading: 'Using the parameters — and abusing them',
        body: [
          'Two cautions keep the parameter set honest. First, amplitude is not intensity: the energy a wave carries grows with the <em>square</em> of amplitude (Topic 7.3’s law, universal for waves), so “twice as tall” means four times as energetic. Second, frequency and wavelength are not independent knobs — in a given medium their product is nailed to the wave speed, so only one of them can be freely chosen.',
          'The discipline pays off across physics. Radio stations are named by frequency (100 MHz) because the source fixes it; the matching wavelength (3 m for 100 MHz) is decided by the medium. Ocean swells, seismic waves and light are all described by exactly this parameter set, and every interference and diffraction formula of Topics 7.8–7.13 is written in terms of λ, k, ω and phase.'
        ]
      }
    ],
    workedExample: {
      problem: 'A travelling wave on a string has wavelength 0.5 m. A point on the string completes one full oscillation every 0.02 s. Find (a) the frequency, (b) the wave speed, (c) the wave number k, and (d) the angular frequency ω. Verify that v = ω/k agrees with (b).',
      solution: [
        'Step 1 — (a) principle: f = 1/T from the history graph.',
        'Step 2 — substitution: f = 1/0.02 = 50 Hz.',
        'Step 3 — (b) principle: v = fλ, linking history (f) to snapshot (λ).',
        'Step 4 — substitution: v = 50 × 0.5 = 25 m/s.',
        'Step 5 — (c) and (d): k = 2π/λ = 2π/0.5 = 12.6 rad/m; ω = 2πf = 2π × 50 = 314 rad/s.',
        'Step 6 — cross-check: v = ω/k = 314/12.6 = 25 m/s — agreeing with (b), as it must, since ω/k = (2πf)/(2π/λ) = fλ.'
      ]
    },
    keyPoints: [
      'Snapshot graph (displacement vs position): reads amplitude A and wavelength λ.',
      'History graph (displacement vs time at one point): reads period T and frequency f = 1/T.',
      'Wave speed: v = fλ = λ/T — frequency from the source, speed from the medium, wavelength the consequence.',
      'Radian forms: k = 2π/λ (rad/m), ω = 2πf (rad/s); the wave is y = A sin(kx − ωt) and v = ω/k.',
      'Amplitude sets violence (energy ∝ A²), wavelength sets spatial size — different ideas, both in metres.',
      'Points separated by a whole number of wavelengths oscillate in phase.'
    ],
    misconceptions: [
      { wrong: 'Wavelength is the time a wave takes to pass a point.', right: 'That is the period. Wavelength is a distance — the spatial gap between crests read from the snapshot graph. Time belongs to the history graph.' },
      { wrong: 'Increasing the frequency makes the wave travel faster.', right: 'In a given medium the speed is fixed, so raising f shortens λ instead: their product v = fλ cannot change. Only changing the medium (its tension, density, stiffness) changes v.' },
      { wrong: 'Amplitude and wavelength are the same thing on a graph.', right: ' Amplitude is the vertical height of a crest; wavelength is the horizontal crest-to-crest distance. A wave can be tall and short-spaced, or gentle and long-spaced — the two are independent.' }
    ],
    checks: [
      {
        q: 'A wave has wavelength 0.5 m and period 0.02 s. Its speed is',
        options: ['25 m/s', '0.01 m/s', '100 m/s', '10 m/s'],
        answer: 0,
        explain: 'f = 1/T = 50 Hz, so v = fλ = 50 × 0.5 = 25 m/s. Alternatively v = ω/k = 314/12.6 = 25 m/s.'
      },
      {
        q: 'Which pair of quantities is read from a snapshot graph (displacement versus position)?',
        options: ['Period and frequency', 'Amplitude and wavelength', 'Speed and frequency', 'Angular frequency and period'],
        answer: 1,
        explain: 'The snapshot is the space picture: crest height (amplitude) and crest-to-crest distance (wavelength). Period and frequency need the time history at one point.'
      },
      {
        q: 'The wave number k of a wave with λ = 0.5 m is',
        options: ['12.6 rad/m', '0.08 rad/m', '3.14 rad/s', '25 m/s'],
        answer: 0,
        explain: 'k = 2π/λ = 2π/0.5 = 4π ≈ 12.6 rad/m. Note the unit: radians per metre, a spatial frequency — not a speed and not a temporal one.'
      }
    ],
    faq: [
      { q: 'Why do waves come in both f and ω versions?', a: 'Convenience. Counting cycles per second (f, in hertz) matches how sources are specified; radians per second (ω = 2πf) makes the sine arguments and derivatives clean. Every formula in this book states which it wants — the conversion is always multiplying or dividing by 2π.' },
      { q: 'Can two waves have the same wavelength but different speeds?', a: 'Yes — wavelength belongs to the wave, speed to the medium. A 3 m wave on a tight string and a 3 m wave on a slack one share λ but travel at different v, so their frequencies must differ too (f = v/λ).' },
      { q: 'How do I tell which direction a wave travels from y = A sin(kx − ωt)?', a: 'Watch the sign between the terms. In sin(kx − ωt) a constant phase (kx − ωt) requires x to increase as t grows — the pattern moves in the +x direction. Flip the sign to sin(kx + ωt) and the wave runs the other way.' }
    ]
  };

  /* 7.8 — Superposition of Waves */
  N.content['superposition'] = {
    intro: [
      'Drop two pebbles into a pond and watch the ring patterns sweep through each other. Where both waves lift the surface, the water rises higher than either alone; where one lifts while the other dips, the surface can barely stir. Yet each pattern emerges from the collision perfectly intact, rings continuing outward as if nothing happened. Waves do not collide like billiard balls — they <em>add</em>, pass through, and carry on.',
      'The rule behind this is the single most powerful idea in wave physics: the <strong>principle of superposition</strong>. When two waves occupy the same region, the displacement of the medium at every point and every instant is the sum of the displacements each wave would have caused alone. From this rule come interference fringes, standing waves, beats — the entire second half of this chapter. The superposition lab below adds two travelling waves with adjustable phase and amplitude so you can build the resultant crest by crest.'
    ],
    sections: [
      {
        heading: 'The principle: displacements add',
        body: [
          'Formally: if wave 1 alone would produce displacement y<sub>1</sub>(x, t) and wave 2 alone y<sub>2</sub>(x, t), then together they produce <strong>y = y<sub>1</sub> + y<sub>2</sub></strong> at every point and time. Displacement is a signed quantity — positive on one side of equilibrium, negative on the other — so “adding” includes cancelling: a +3 mm crest meeting a −3 mm trough gives exactly zero.',
          'The principle works because most media are <em>linear</em>: the restoring force is proportional to displacement (Hooke’s law again), so two disturbances simply chase their own restorations without distorting each other. This is why waves pass through one another unchanged. In very loud sound or extreme water waves, linearity eventually fails and waves genuinely do distort one another — the interesting exception, not the rule, at our level.'
        ]
      },
      {
        heading: 'Constructive and destructive addition',
        body: [
          'For two waves of equal wavelength, everything about their sum is decided by the <strong>phase difference</strong> Δφ between them. When they are <em>in phase</em> (Δφ = 0), crest aligns with crest and trough with trough: the result is a wave of amplitude <strong>A<sub>result</sub> = A<sub>1</sub> + A<sub>2</sub></strong> — constructive superposition, louder or brighter than either wave alone.',
          'When they are in <em>antiphase</em> (Δφ = π rad), crest meets trough everywhere: the amplitudes subtract, <strong>A<sub>result</sub> = |A<sub>1</sub> − A<sub>2</sub>|</strong> — destructive superposition, and if the amplitudes are equal the medium does not move at all. Between those extremes the resultant amplitude follows A² = A<sub>1</sub>² + A<sub>2</sub>² + 2A<sub>1</sub>A<sub>2</sub>cos Δφ; at quadrature (Δφ = π/2) the cosine term vanishes and A<sub>result</sub> = √(A<sub>1</sub>² + A<sub>2</sub>²). Constructive and destructive are the two ends of a continuum, not a dichotomy.'
        ]
      },
      {
        heading: 'Where phase differences come from',
        body: [
          'Waves can arrive at a point out of step for two reasons: they were <em>launched</em> out of step (the sources have a phase difference), or they travelled <em>different distances</em> to get there. A path difference Δx corresponds to a phase difference <strong>Δφ = (2π/λ)Δx</strong> — each full wavelength of extra travel delays the wave by one whole cycle, 2π radians.',
          'The bookkeeping is worth doing once slowly. A wave that travels 2.5λ farther than its twin arrives with Δφ = 2π × 2.5 = 5π rad, equivalent to π — antiphase, and the pair cancels if their amplitudes match. This single calculation, path difference converted to phase difference and then to a verdict of reinforce or cancel, is the entire mechanism of Topic 7.9’s interference patterns and Topic 7.10’s standing waves.'
        ]
      },
      {
        heading: 'Superposition at work — and its boundary',
        body: [
          'The principle earns its keep everywhere. Noise-cancelling headphones listen to ambient sound and synthesise an antiphase copy: the two waves destructively superpose near your ear and the cabin falls quiet (the energy is redirected to other regions, not destroyed). Crossing sea waves from two storm systems can momentarily stack into a freak wave — constructive superposition at its most dangerous. Radio receivers tune by making desired signals add constructively in a circuit and unwanted ones cancel.',
          'The boundary of the rule is linearity. When amplitudes are large enough that the medium’s restoring force stops being proportional to displacement, superposition fails and waves interact — shock waves from supersonic aircraft and the breaking of very large ocean waves live beyond it. For everything in this chapter, the linear rule holds to high accuracy.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two waves of the same frequency occupy the same string. Their amplitudes are A₁ = 3 mm and A₂ = 2 mm. Find the resultant amplitude when their phase difference is (a) 0, (b) π rad, and (c) π/2 rad.',
      solution: [
        'Step 1 — (a) principle: in phase (Δφ = 0), displacements always match sign — amplitudes add.',
        'Step 2 — substitution: A = A₁ + A₂ = 3 + 2 = 5 mm (fully constructive).',
        'Step 3 — (b) principle: antiphase (Δφ = π) means crest always meets trough — amplitudes subtract.',
        'Step 4 — substitution: A = |A₁ − A₂| = |3 − 2| = 1 mm (partly destructive; total cancellation needs equal amplitudes).',
        'Step 5 — (c) principle: general law A² = A₁² + A₂² + 2A₁A₂ cos Δφ; at Δφ = π/2, cos Δφ = 0.',
        'Step 6 — substitution: A² = 9 + 4 + 0 = 13 mm²; A = √13 = 3.6 mm.',
        'Answer: 5 mm in phase, 1 mm in antiphase, 3.6 mm in quadrature. Check the trend: the resultant slides smoothly between the extremes as Δφ turns — 3.6 mm sits between 5 and 1, closer to 5 because π/2 preserves most of the constructive overlap.'
      ]
    },
    keyPoints: [
      'Principle of superposition: y<sub>result</sub> = y<sub>1</sub> + y<sub>2</sub> at every point and time — displacements add algebraically.',
      'In phase (Δφ = 0): A<sub>result</sub> = A₁ + A₂ (constructive). Antiphase (Δφ = π): A<sub>result</sub> = |A₁ − A₂| (destructive).',
      'General resultant: A² = A₁² + A₂² + 2A₁A₂ cos Δφ; at Δφ = π/2, A = √(A₁² + A₂²).',
      'Path difference converts to phase difference by Δφ = (2π/λ)Δx.',
      'Waves pass through each other unchanged; superposition is instantaneous, not an interaction.',
      'The principle requires a linear medium — very large amplitudes break it.'
    ],
    misconceptions: [
      { wrong: 'When two waves collide they bounce off each other like balls.', right: 'They pass through one another unchanged. While they overlap their displacements add, but each wave emerges with its original amplitude, shape and direction.' },
      { wrong: 'Destructive superposition destroys energy.', right: 'It destroys displacement at that location, not energy. The energy missing from the quiet zones reappears in the loud zones — globally, superposition merely redistributes energy.' },
      { wrong: 'Two waves of different amplitude in antiphase cancel completely.', right: 'Complete cancellation requires equal amplitudes. A 3 mm and a 2 mm wave in antiphase leave a 1 mm resultant — the mismatch survives.' }
    ],
    checks: [
      {
        q: 'Two waves with amplitudes 3 mm and 2 mm are exactly in antiphase. The resultant amplitude is',
        options: ['5 mm', '1 mm', '2.5 mm', '0 mm'],
        answer: 1,
        explain: 'In antiphase, amplitudes subtract: |3 − 2| = 1 mm. Complete cancellation (0 mm) would require equal amplitudes.'
      },
      {
        q: 'The principle of superposition states that when two waves overlap, the resultant displacement is',
        options: ['the sum of the individual displacements', 'the product of the individual displacements', 'always the average of the two', 'the larger of the two displacements'],
        answer: 0,
        explain: 'Displacements add algebraically, signed values included — which is why adding a negative displacement (a trough) can shrink or cancel the total.'
      },
      {
        q: 'Two in-phase sources emit waves of wavelength 2 cm. A point receives the waves with a path difference of 5 cm. The phase difference at that point is',
        options: ['5π/2 rad, giving destructive addition', '5π/2 rad, giving constructive addition', '2π rad, giving constructive addition', 'π/2 rad, giving destructive addition'],
        answer: 0,
        explain: 'Δφ = (2π/λ)Δx = (2π/2) × 5 = 5π rad, equivalent to π after removing whole cycles (5π − 4π = π): antiphase, so the waves destructively superpose there.'
      }
    ],
    faq: [
      { q: 'How can two waves cancel at one point but not everywhere?', a: 'The phase difference between them generally varies from place to place (because path differences vary), so the same pair of waves is constructive here and destructive there. A stable pattern of loud and quiet zones is exactly what Topic 7.9 calls an interference pattern.' },
      { q: 'Does superposition work for three or more waves?', a: 'Yes — the principle extends without limit: the total displacement is the sum over all waves present. Add a third wave and you simply add its displacement to the two-wave resultant, point by point.' },
      { q: 'Why does superposition hold at all?', a: 'Because the wave equation of a linear medium is itself linear: if two disturbances each satisfy it, so does their sum. The physical content is that the medium’s response (restoring force) is proportional to displacement — the same Hooke’s-law condition behind SHM.' }
    ]
  };

  /* 7.9 — Interference of Waves */
  N.content['interference'] = {
    intro: [
      'Walk around a room while two identical loudspeakers play a single steady tone, and you will cross zones where the note booms and zones where it nearly vanishes — with the speakers still blasting the whole time. Step two metres and the loudness can flip. The room is displaying <strong>interference</strong>: the two sound waves arrive at each spot with slightly different path lengths, and whether they reinforce or cancel depends on that geometry.',
      'Interference is superposition made geographical — the principle of Topic 7.8, mapped onto positions in space. This topic turns the phase arithmetic into two clean conditions (whole wavelengths reinforce, half wavelengths cancel), names the requirement that makes patterns stable (coherence), and connects the water-wave patterns of a ripple tank to the light fringes that settle the wave nature of light. The interference lab below places two circular sources on a field and lets you probe the path difference at every point.'
    ],
    sections: [
      {
        heading: 'Path difference decides',
        body: [
          'Consider two sources emitting identical waves of wavelength λ, in phase with each other. At any point P, the wave from the nearer source has travelled a shorter distance; the difference between the two distances is the <strong>path difference</strong> Δ. If Δ is a whole number of wavelengths — Δ = mλ with m = 0, 1, 2, … — the crests of one wave arrive exactly in step with the crests of the other: <strong>constructive interference</strong>, and P sits at a maximum of disturbance.',
          'If Δ is an odd number of half wavelengths — Δ = (m + ½)λ — then a crest of one arrives with a trough of the other: <strong>destructive interference</strong>, and (for equal amplitudes) P is still. The two conditions are the whole subject: <em>whole wavelengths reinforce, half wavelengths cancel</em>. For a 2 cm water wave, a point 3 cm farther from one source than the other sits at Δ = 1.5λ — destructive; a point 4 cm farther sits at Δ = 2λ — constructive.'
        ]
      },
      {
        heading: 'Coherence: the quiet requirement',
        body: [
          'The neat conditions above silently assumed the sources maintain a <em>constant</em> phase relationship. Sources that do are called <strong>coherent</strong>. Two speakers wired to the same amplifier are coherent. Two independent tuning forks struck separately are not: their phases drift irregularly against each other, so the pattern of loud and quiet zones shuffles faster than the ear can follow and only an average blur remains.',
          'Coherence is why interference demonstrations are built with care. A laser’s light emerges with its phase locked for enormous stretches, which is why laser light makes spectacular fringes. White light from a bulb is a jumble of wavelengths, each making its own pattern; only a few coloured fringes near zero path difference survive the averaging. Whenever a stable interference pattern is observed, you may infer coherent sources and a single steady wavelength.'
        ]
      },
      {
        heading: 'Nodal and antinodal lines',
        body: [
          'Map the verdicts for every point in the plane of two sources and structure appears: curves along which the path difference is exactly mλ — lines of constructive interference, called <strong>antinodal lines</strong> — interlaced with curves of Δ = (m + ½)λ — <strong>nodal lines</strong>, along which the surface is undisturbed. The central antinodal line (m = 0, equal paths) bisects the source pair; counting outward, the lines alternate louder, quieter, louder.',
          'For two sources separated by distance d, the direction θ to the m-th antinodal line far from the sources obeys <strong>d sin θ = mλ</strong> — the geometry that Topic 7.13 measures in a ripple tank and Topic 8.1 scales down to light. Small λ compared with d squeezes all the structure into narrow angles; λ comparable with d spreads it generously — the same competition that rules diffraction.'
        ]
      },
      {
        heading: 'From water to light — and the energy audit',
        body: [
          'Interference is wavelength-blind: water waves, sound, radio and light all obey the same two conditions, which is what makes the ripple tank in Topic 7.13 a legitimate laboratory for optics. When Young passed light through two slits in 1801 and collected fringes of brightness and darkness, the verdict was unavoidable — light bends and combines like a wave, and the fringe spacing even measures its wavelength.',
          'One bookkeeping point deserves honesty: destructive interference does not destroy energy. In the two-speaker room, every joule the speakers emit arrives somewhere — the quiet zones are paid for by extra-loud neighbours. Interference redistributes energy in space; the total, summed over the whole pattern, is exactly what the sources supplied.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two in-phase sources S₁ and S₂ emit 2 cm water waves. Point A lies 21 cm from S₁ and 24 cm from S₂. Point B lies 22 cm from S₁ and 26 cm from S₂. For each point, state the path difference, its value in wavelengths, and whether the interference is constructive or destructive.',
      solution: [
        'Step 1 — principle: Δ = |distance to S₂ − distance to S₁|; compare with mλ (constructive) and (m + ½)λ (destructive).',
        'Step 2 — point A: Δ = 24 − 21 = 3 cm = 3/2 = 1.5λ — an odd number of half wavelengths (m = 1).',
        'Step 3 — verdict A: Δ = (1 + ½)λ → destructive interference; the surface at A stays nearly still.',
        'Step 4 — point B: Δ = 26 − 22 = 4 cm = 4/2 = 2λ — a whole number of wavelengths (m = 2).',
        'Step 5 — verdict B: Δ = mλ → constructive interference; the surface at B swings with doubled amplitude.',
        'Answer: A — Δ = 1.5λ, destructive; B — Δ = 2λ, constructive. Check: since the sources are in phase, only whole-vs-half wavelengths matter here; had the sources themselves been out of phase, every verdict would flip.'
      ]
    },
    keyPoints: [
      'Interference is superposition mapped over space: path difference converts to phase difference, and the verdict follows.',
      'Constructive: path difference Δ = mλ (m = 0, 1, 2, …). Destructive: Δ = (m + ½)λ.',
      'Coherent sources — constant phase difference, single steady wavelength — are required for a stable pattern.',
      'Two coherent sources produce alternating antinodal (loud/bright) and nodal (quiet/dark) lines; far away, d sin θ = mλ.',
      'Interference works identically for water waves, sound, radio and light — the basis of Young’s double-slit experiment.',
      'Energy is redistributed, never destroyed: quiet zones are balanced by louder neighbours.'
    ],
    misconceptions: [
      { wrong: 'Interference only happens with light.', right: 'It happens with every wave: two-speaker audio, overlapping water ripples, radio reflections. Interference is a property of waves in general, demonstrated most precisely with light only because lasers are so coherent.' },
      { wrong: 'Destructive interference means the waves stop and the energy is gone.', right: 'The waves pass through and continue; only the displacement at the nodal line cancels. Energy flows around the quiet zones and concentrates in the antinodal ones — the total is conserved.' },
      { wrong: 'Any two sources of the same frequency make a stable interference pattern.', right: 'They must also be coherent — maintaining a constant phase relationship. Two separate, unlinked oscillators drift in phase and the pattern washes out, even at identical nominal frequencies.' }
    ],
    checks: [
      {
        q: 'Two in-phase sources emit 4 cm waves. A point lies 10 cm farther from one source than from the other. The interference there is',
        options: ['constructive (Δ = 2.5λ)', 'destructive (Δ = 2.5λ)', 'constructive (Δ = 2λ)', 'neither constructive nor destructive'],
        answer: 1,
        explain: 'Δ = 10 cm = 2.5λ, an odd number of half wavelengths — the (m + ½)λ condition — so a crest arrives with a trough: destructive.'
      },
      {
        q: 'Two loudspeakers are driven by the same amplifier. This guarantees they are',
        options: ['coherent, so a stable interference pattern can form in the room', 'incoherent, so no pattern can form', 'destructive at all points', 'of different frequencies'],
        answer: 0,
        explain: 'A single drive signal locks their phases together — the definition of coherence. The room then fills with fixed loud and quiet zones whose positions depend on path difference.'
      },
      {
        q: 'In a two-source interference pattern, the antinodal lines are the places where',
        options: ['the path difference is an odd number of half wavelengths', 'the path difference is a whole number of wavelengths', 'the two sources are equidistant, always', 'the amplitude is zero'],
        answer: 1,
        explain: 'Antinodal lines follow Δ = mλ: crests meet crests and the disturbance is maximal. The equidistant central line (m = 0) is just the first of the family; nodal lines carry the half-wavelength condition.'
      }
    ],
    faq: [
      { q: 'Why don’t two ordinary torches pointed at a wall make fringes?', a: 'They are incoherent: their light is a jumble of wavelengths with phases that change billions of times per second, so any interference pattern averages away instantly. Young’s trick — splitting one beam into two — guarantees the two halves are coherent.' },
      { q: 'Does the m in Δ = mλ count something physical?', a: 'Yes — it counts how many whole extra wavelengths one wave travelled, which is exactly how many cycles of phase lead it accumulated. m = 0 is the equal-path line; m = 1 is one wavelength of path difference; and so on outward from the centre.' },
      { q: 'Can interference happen with three or more sources?', a: 'Yes, and it is richer: each pair imposes its own geometry, and the total pattern is the superposition of all contributions. Phased-array radars and telescope arrays exploit exactly this — many coherent sources (or receivers) whose patterns can be steered by adjusting phases.' }
    ]
  };

  /* 7.10 — Stationary (Standing) Waves */
  N.content['stationary-waves'] = {
    intro: [
      'Pluck a guitar string and you hear a clear note, not a noise. The reason is geometry: both ends of the string are clamped, so the wave you launch reflects back and forth between the fixes, and the returning wave superposes with the original. At exactly the right frequencies, the superposition locks into a stationary pattern — a <strong>standing wave</strong> — with fixed points that never move and others that swing wildly. Each such pattern is a note the string is allowed to play.',
      'Standing waves are not a new kind of wave but a new <em>arrangement</em> of travelling waves: two identical waves moving in opposite directions, added everywhere at once. This topic shows how reflection manufactures the pair, how superposition weaves it into nodes and antinodes, and how the end conditions of a string quantise its frequencies into the harmonic series. The standing-wave lab below lets you vibrate a string at each harmonic and count the nodes for yourself.'
    ],
    sections: [
      {
        heading: 'Reflection plus superposition',
        body: [
          'Send a pulse down a string whose far end is fixed and watch it return inverted: the fixed end cannot move, and the reflected pulse cancels the incoming one there, emerging upside down. Now sustain a sinusoidal wave instead of a single pulse. Each reflected wave overlaps the ones still arriving, and the string carries two identical sinusoids travelling in opposite directions.',
          'Superposition then does something remarkable. At evenly spaced points the two waves are always in antiphase — the string never moves. These are <strong>nodes</strong>. Halfway between, the waves are always in phase and the string swings with maximum amplitude: <strong>antinodes</strong>. The pattern of nodes and antinodes stays bolted in place while the string between them oscillates — the wave shape does not travel, which is why the arrangement is called stationary (or standing).'
        ]
      },
      {
        heading: 'Node spacing and the end conditions',
        body: [
          'Distance from a node to the nearest antinode is a quarter wavelength; node to neighbouring node is half a wavelength: <strong>adjacent nodes are λ/2 apart</strong>. This single fact converts a photograph of a vibrating string into a wavelength measurement — count the node-to-node gaps and multiply by two.',
          'A string fixed at <em>both</em> ends must have a node at each end. The longest pattern that fits is a single antinode between two end nodes — half a wavelength stretched across the length L, so λ₁ = 2L. After that, any whole number n of half-wavelengths fits equally well: λ<sub>n</sub> = 2L/n, giving one, two, three … antinodes. The fixed ends have discretised the string’s possibilities — only these patterns exist.'
        ]
      },
      {
        heading: 'The harmonic series: fₙ = nv/2L',
        body: [
          'Each allowed pattern must still satisfy v = fλ, so each has its own frequency: <strong>f<sub>n</sub> = v/λ<sub>n</sub> = nv/2L</strong>, with n = 1, 2, 3, … The n = 1 pattern is the <strong>fundamental</strong>; n = 2 is the second harmonic (first overtone), n = 3 the third, and so on in an arithmetic ladder: 25 Hz, 50 Hz, 75 Hz for a string with v = 100 m/s and L = 2 m.',
          'The ladder explains music. A string sounds its fundamental plus a mixture of higher harmonics — the mixture is the timbre. Pressing a string against a fret shortens L, raising every f<sub>n</sub> together (shorter ladder, higher notes). Tightening the string raises v = √(T/μ) and again lifts the whole ladder — tuning. The standing-wave lab below steps through the harmonics one by one: watch the node count rise in step with n while each new frequency adds v/2L to the last.'
        ]
      },
      {
        heading: 'Stationary versus progressive — and real strings',
        body: [
          'A stationary wave differs from a progressive wave in three signature ways. Amplitude: stationary waves have amplitude that varies with position (zero at nodes, A at antinodes), while every point of a progressive wave oscillates with the same amplitude. Energy: stationary waves store energy locally rather than transporting it onward. Phase: between adjacent nodes every point moves together (in phase), while a progressive wave’s phase advances continuously along its length.',
          'Real instruments add honest complications: strings have bending stiffness that nudges high harmonics slightly sharp; the bridge and soundbox extract energy (the damping that gives each note its decay); plucking position chooses which harmonics dominate. None of this disturbs the core result — the frequency ladder nv/2L — which survives as the working physics of every stringed instrument and every microwave cavity.'
        ]
      }
    ],
    workedExample: {
      problem: 'A string of length L = 2 m carries transverse waves at speed v = 100 m/s; both ends are fixed. (a) Find the first three harmonic frequencies. (b) Find the wavelength of the third harmonic. (c) How far apart are adjacent nodes in the third-harmonic pattern, and how many nodes does the whole string carry?',
      solution: [
        'Step 1 — (a) principle: f<sub>n</sub> = nv/2L for a string fixed at both ends.',
        'Step 2 — substitution: f₁ = 1 × 100/(2 × 2) = 100/4 = 25 Hz; f₂ = 2 × 100/4 = 50 Hz; f₃ = 3 × 100/4 = 75 Hz.',
        'Step 3 — (b) principle: λ<sub>n</sub> = 2L/n, so λ₃ = 2 × 2/3 = 4/3 = 1.33 m.',
        'Step 4 — check via v = fλ: v = 75 × 1.33 = 100 m/s — consistent.',
        'Step 5 — (c) principle: adjacent nodes are λ/2 apart, here (4/3)/2 = 2/3 = 0.67 m. The third harmonic fits three half-wavelengths into 2 m (3 × 2/3 = 2 m), so the nodes sit at 0, 0.67 m, 1.33 m and 2 m — four nodes including the two fixed ends, with three antinodes between them.',
        'Answer: 25, 50 and 75 Hz; λ₃ = 1.33 m; node spacing 0.67 m; four nodes in total.'
      ]
    },
    keyPoints: [
      'Standing waves arise when two identical waves travel in opposite directions — typically a wave and its own reflection.',
      'Nodes never move; antinodes oscillate with maximum amplitude; adjacent nodes are λ/2 apart (node to antinode λ/4).',
      'Fixed ends force nodes: allowed wavelengths λ<sub>n</sub> = 2L/n for a string fixed at both ends.',
      'Harmonic frequencies: f<sub>n</sub> = nv/2L — an equally spaced ladder (25, 50, 75 Hz for v = 100 m/s, L = 2 m).',
      'Unlike progressive waves: amplitude varies with position, no net energy transport, all points between adjacent nodes in phase.',
      'Tuning and fretting are this formula in action: tension changes v, fretting changes L, and every harmonic moves together.'
    ],
    misconceptions: [
      { wrong: 'A standing wave is a wave that stands still, so nothing moves.', right: 'The pattern stands still — the nodes and antinodes stay put — but the string between them oscillates vigorously. Antinodes are the fastest-moving points on the instrument.' },
      { wrong: 'Adjacent nodes are one wavelength apart.', right: 'They are half a wavelength apart: node → antinode is λ/4, antinode → node another λ/4. Counting node gaps and doubling gives λ, which is the standard way to measure wavelength on a vibrating string.' },
      { wrong: 'A string can vibrate at any frequency whatsoever.', right: 'Only at the harmonic frequencies fₙ = nv/2L. The fixed end conditions quantise the possibilities — drive the string at an in-between frequency and no standing pattern forms.' }
    ],
    checks: [
      {
        q: 'In a standing wave, adjacent nodes are separated by',
        options: ['λ', 'λ/2', 'λ/4', '2λ'],
        answer: 1,
        explain: 'Node to neighbouring node spans half a wavelength (with an antinode exactly halfway). Node to antinode is λ/4.'
      },
      {
        q: 'A 2 m string fixed at both ends carries waves at 100 m/s. Its third harmonic frequency is',
        options: ['25 Hz', '50 Hz', '75 Hz', '100 Hz'],
        answer: 2,
        explain: 'f₃ = 3v/2L = 3 × 100/4 = 75 Hz. The ladder runs 25, 50, 75 Hz in steps of v/2L = 25 Hz.'
      },
      {
        q: 'Which statement is true of a standing wave but not a progressive wave?',
        options: ['Every point oscillates with the same amplitude', 'The amplitude varies from zero at nodes to maximum at antinodes', 'The pattern travels along the string at the wave speed', 'The wave transports energy continuously along the string'],
        answer: 1,
        explain: 'Position-dependent amplitude is the standing wave’s signature: nodes are pinned at zero while antinodes swing with full amplitude. Progressive waves give every point the same amplitude and do transport energy.'
      }
    ],
    faq: [
      { q: 'Why does the reflected wave come back inverted at a fixed end?', a: 'The fixed end cannot move, so the reflected wave must exactly cancel the arriving wave at that point at every instant — which requires equal and opposite displacement there. The inversion is the only way the superposition honours the clamp.' },
      { q: 'Do standing waves violate energy conservation by not transporting energy?', a: 'No: energy sloshes locally between kinetic and elastic form within each loop, exactly as in the SHM energy exchange of Topic 7.3. On average no net energy flows past a node, but the string still holds the energy its waves carried in.' },
      { q: 'Why does plucking a string at different places change its tone?', a: 'A pluck at an antinode of a given harmonic excites it strongly; a pluck at one of its nodes can barely excite it at all. Plucking mid-string favours the fundamental; plucking near the bridge loads the sound with high harmonics — same string, different recipe, different timbre.' }
    ]
  };

  /* 7.11 — Standing Waves in Air Columns (Organ Pipes) */
  N.content['organ-pipes'] = {
    intro: [
      'Blow across the mouth of an empty bottle and it honks a note. Slide a trombone’s tube longer and the note sinks. Pipe organs — the instruments that gave this topic its name — sound majestic precisely because each pipe is an air column that resonates at its own standing-wave frequencies, and an organist has thousands of pipes to command. The physics is Topic 7.10 transplanted from strings to air: waves reflect at the ends of the column, and the reflected waves weave stationary patterns.',
      'One new ingredient changes everything: air columns have two kinds of end. An <em>open</em> end and a <em>closed</em> end impose opposite boundary conditions, so open pipes and closed pipes resonate at different frequencies — and a closed pipe sounds a whole octave lower than an open pipe of the same length, singing only its odd harmonics. The organ-pipe lab below lets you change length, gas and end conditions and sweep the frequency until the pipe rings.'
    ],
    sections: [
      {
        heading: 'Boundary conditions: open ends and closed ends',
        body: [
          'At an <strong>open end</strong>, the air meets the atmosphere: pressure is pinned near ambient, so the pressure variations must vanish there. In the language of Topic 7.6, an open end is a <em>pressure node</em> — and since pressure and displacement are a quarter cycle out of step, it is simultaneously a <em>displacement antinode</em>: the air molecules surge in and out of the pipe mouth most freely there.',
          'At a <strong>closed end</strong> (a cap, or the water surface in a resonance tube), the wall stops the air from moving: displacement must be zero — a <em>displacement node</em> — and correspondingly the pressure swings are largest there, a pressure antinode. The rule of thumb: <em>open end = displacement antinode; closed end = displacement node</em>. Every pipe problem is solved by asking which pattern of nodes and antinodes fits between the ends.'
        ]
      },
      {
        heading: 'Open pipes: the full harmonic series',
        body: [
          'A pipe open at both ends needs a displacement antinode at each end. The longest fitting pattern is a single central node with antinodes at both mouths — half a wavelength spanning the pipe, so the fundamental is <strong>f₁ = v/2L</strong>. Any odd number of extra half-wavelengths also fits, giving the open-pipe series <strong>f<sub>n</sub> = nv/2L</strong>, n = 1, 2, 3, …',
          'The ladder is complete: every harmonic, odd and even, is present, spaced v/2L apart — exactly the string’s ladder, because the end conditions (antinode–antinode) mirror the string’s (node–node) with the pattern shifted by a quarter wavelength. For a 0.85 m pipe carrying 340 m/s sound, f₁ = 340/(2 × 0.85) = 200 Hz, then 400 Hz, 600 Hz, … — the rich, bright voicing of organ flue pipes.'
        ]
      },
      {
        heading: 'Closed pipes: odd harmonics only',
        body: [
          'A pipe closed at one end must combine a displacement node at the cap with an antinode at the mouth. The fundamental now spans only a <em>quarter</em> wavelength: <strong>f₁ = v/4L</strong>. The next fitting pattern adds a full wavelength (three quarter-wavelengths total), the one after adds another — so the allowed frequencies are <strong>f<sub>n</sub> = (2n − 1)v/4L</strong>, n = 1, 2, 3, …: the odd multiples only.',
          'Two consequences deserve headlines. First, the octave shift: at equal length, the closed fundamental is half the open one (v/4L versus v/2L) — a closed 0.85 m pipe sounds 100 Hz where the open version sounds 200 Hz. Second, the missing evens: a closed pipe sounds 100, 300, 500 Hz …, a hollower tone because every second harmonic is absent. Clarinets (reed closing the mouth end) exploit exactly this: their even harmonics are weak, which is why they sound distinctly unlike flutes.'
        ]
      },
      {
        heading: 'Resonance lengths: the water-column experiment',
        body: [
          'Hold a vibrating tuning fork over a tube whose bottom end dips into water and you can slide the resonance up and down: the water surface is the closed end, so raising the water level shortens the air column. Loudness peaks whenever the column length satisfies its standing-wave conditions — L = λ/4, 3λ/4, 5λ/4, … successive resonances spaced λ/2 apart, since each adds one half-wavelength of pattern.',
          'This is the classic laboratory measurement of the speed of sound: a fork of known frequency f gives λ = v/f; find the shortest resonant length, and v = 4L₁f. A 512 Hz fork over a water column in 340 m/s air first resonates at L₁ = λ/4 = (340/512)/4 = 0.166 m. Real pipes also play slightly <em>longer</em> than their physical length — the antinode sits a little outside the open end (an “end correction” of roughly 0.6 × radius) — which careful work either measures or cancels by using the spacing between successive resonances.'
        ]
      }
    ],
    workedExample: {
      problem: 'Take the speed of sound as 340 m/s. A pipe is 0.85 m long. (a) Find the fundamental and the next two harmonics if the pipe is closed at one end. (b) Find the fundamental and next two harmonics if the pipe is open at both ends. (c) A 512 Hz tuning fork is held over a closed-end water column; at what shortest water-to-rim length will the column resonate loudly?',
      solution: [
        'Step 1 — (a) principle: closed pipes resonate at f<sub>n</sub> = (2n − 1)v/4L — odd multiples of v/4L.',
        'Step 2 — substitution: v/4L = 340/(4 × 0.85) = 340/3.4 = 100 Hz; so the series is 100 Hz, 300 Hz, 500 Hz (n = 1, 2, 3).',
        'Step 3 — (b) principle: open pipes resonate at f<sub>n</sub> = nv/2L — all multiples of v/2L.',
        'Step 4 — substitution: v/2L = 340/(2 × 0.85) = 340/1.7 = 200 Hz; so the series is 200 Hz, 400 Hz, 600 Hz.',
        'Step 5 — (c) principle: the first resonance of a closed column is a quarter wavelength, L₁ = λ/4 with λ = v/f.',
        'Step 6 — substitution: λ = 340/512 = 0.664 m; L₁ = 0.664/4 = 0.166 m (about 16.6 cm of air column).',
        'Answer: closed — 100, 300, 500 Hz; open — 200, 400, 600 Hz; water column resonates at 0.166 m. Sanity check: the closed pipe’s 100 Hz is exactly half the open pipe’s 200 Hz at the same length, the octave shift promised by the quarter-versus-half-wavelength fundamentals.'
      ]
    },
    keyPoints: [
      'Open end: pressure node and displacement antinode. Closed end: displacement node and pressure antinode.',
      'Open pipe: f<sub>n</sub> = nv/2L — all harmonics, spaced v/2L (0.85 m at 340 m/s: 200, 400, 600 Hz).',
      'Closed pipe: f<sub>n</sub> = (2n − 1)v/4L — odd harmonics only (same pipe: 100, 300, 500 Hz).',
      'Closed pipe of a given length sounds an octave below the open one (v/4L versus v/2L).',
      'Water-column resonances occur at L = λ/4, 3λ/4, 5λ/4, … — successive lengths λ/2 apart; measure them to find v.',
      'End correction: the effective length exceeds the physical length by about 0.6 × radius at each open end.'
    ],
    misconceptions: [
      { wrong: 'An open end of a pipe is where the air stops, so it must be a displacement node.', right: 'The opposite: at an open end the air is free to rush in and out, making it a displacement antinode (and a pressure node). The closed, blocked end is the displacement node.' },
      { wrong: 'A closed pipe produces all the same harmonics as an open pipe, just quieter.', right: 'Its even harmonics are structurally forbidden: no pattern with an even number of quarter-wavelengths can satisfy node-at-cap and antinode-at-mouth simultaneously. The series is 1, 3, 5, … times v/4L.' },
      { wrong: 'The resonant length of a water column equals a whole number of wavelengths.', right: 'The first resonance is a quarter wavelength, then three quarters, then five — odd quarter-wavelengths only, because the water surface is a closed end. Adjacent resonances differ by λ/2, which is why that spacing is measured in precision work.' }
    ],
    checks: [
      {
        q: 'At the closed end of an organ pipe, the air molecules',
        options: ['oscillate with maximum amplitude', 'do not move along the pipe axis — a displacement node', 'experience zero pressure variation', 'form a pressure node'],
        answer: 1,
        explain: 'The wall blocks the motion, forcing a displacement node — and correspondingly a pressure antinode, since the arriving compressions pile against it.'
      },
      {
        q: 'A closed pipe 0.85 m long, with sound speed 340 m/s, has a fundamental frequency of',
        options: ['50 Hz', '100 Hz', '200 Hz', '400 Hz'],
        answer: 1,
        explain: 'f₁ = v/4L = 340/3.4 = 100 Hz. The open pipe of the same length would sound 200 Hz — an octave higher.'
      },
      {
        q: 'Which frequencies can resonate in a closed-end pipe of fundamental frequency f₁?',
        options: ['f₁, 2f₁, 3f₁, 4f₁, …', 'f₁, 3f₁, 5f₁, 7f₁, …', '2f₁, 4f₁, 6f₁, …', 'f₁ only'],
        answer: 1,
        explain: 'f<sub>n</sub> = (2n − 1)v/4L generates only odd multiples: f₁, 3f₁, 5f₁, … The even harmonics cannot satisfy the boundary conditions.'
      }
    ],
    faq: [
      { q: 'Why does a clarinet overblow at the twelfth rather than the octave?', a: 'The clarinet behaves as a closed pipe (the reed closes off the mouth end), so its resonances are 1, 3, 5, … — the next strong resonance above the fundamental is the third harmonic, a twelfth. A flute, open at both ends, goes to the second harmonic, an octave.' },
      { q: 'Does the pipe’s width matter?', a: 'Not much for the frequencies — the ladder is set by length — but it sets the end correction (wider mouth extends the effective length slightly) and the loudness, since a wider column moves more air. Very wide pipes can also lose the clean standing-wave structure.' },
      { q: 'Why measure the spacing between resonances instead of the first length?', a: 'Because the end correction offsets every length by the same unknown amount. Subtracting two successive resonant lengths cancels the offset and leaves a clean λ/2 — which is why the two-length method gives the speed of sound more accurately.' }
    ]
  };

  /* 7.12 — Resonance & Damping */
  N.content['resonance'] = {
    intro: [
      'Push a child on a swing. Shove at random moments and the swing barely builds — your pushes fight its motion as often as they help. Time the pushes to the swing’s natural rhythm, one small push per cycle, and the amplitude climbs until the swing flies alarmingly high. Nothing about the pushes changed except their <em>timing</em>; the reward for pushing in step with the system is energy deposited cycle after cycle without being taken back.',
      'This is <strong>resonance</strong>: driving an oscillator at (or near) its natural frequency and watching the response explode. It is the operating principle of radio tuning and MRI scanners, the daily danger of soldiers marching in step across bridges, and the reason a trained voice can break a wine glass. The resonance lab below lets you sweep the driving frequency across the natural frequency and chart the amplitude peak yourself — then add damping and watch the mountain flatten.'
    ],
    sections: [
      {
        heading: 'Natural frequency and forced oscillations',
        body: [
          'Left alone, every oscillator vibrates at its own <strong>natural frequency</strong> f₀ — the mass–spring system at f₀ = (1/2π)√(k/m), the pendulum at 2π√(L/g)’s reciprocal. Left alone, real oscillators also slowly die away as damping drains their energy. To keep something vibrating indefinitely you must drive it: apply a periodic force at some chosen driving frequency f<sub>drive</sub>, pumping energy in as fast as the damping removes it.',
          'The driven oscillator’s response depends on one comparison: f<sub>drive</sub> versus f₀. Drive far below f₀ and the mass simply follows the force quasistatically, barely moving relative to what a slow push achieves. Drive far above f₀ and the inertia of the mass cannot keep up — the oscillator hardly responds at all, like a playground swing pushed a hundred times per second. The interesting regime is the crossing point.'
        ]
      },
      {
        heading: 'Resonance: pushes arriving in step',
        body: [
          'At f<sub>drive</sub> ≈ f₀, something special happens to the <em>phase</em> of the response. The oscillator’s velocity locks into step with the driving force: every push arrives exactly when the mass is already moving the way the push wants. Work done by the force is then positive throughout the cycle — energy accumulates — and the amplitude grows until the damping’s faster drain (which strengthens with amplitude) balances it. The steady result is a dramatically large oscillation at essentially the driving frequency: <strong>resonance</strong>.',
          'The resonance condition for the mass–spring system is f<sub>drive</sub> ≈ f₀ = <strong>(1/2π)√(k/m)</strong>. The square-root dependence is worth internalising: quadrupling the mass halves f₀, and a stiffer system resonates higher. A 1 kg mass on a 100 N/m spring has f₀ = (1/2π)√100 = 10/6.28 = 1.59 Hz — sedate, because the mass is heavy for the spring. The wine glass, with tiny effective mass and stiff glass walls, sits near 800–1000 Hz — musically reachable.'
        ]
      },
      {
        heading: 'The amplitude–frequency curve and damping’s veto',
        body: [
          'Sweep f<sub>drive</sub> slowly from zero upward and record the steady amplitude: the result is the signature resonance curve. Amplitude stays modest, climbs steeply to a sharp peak near f₀, then collapses. The peak is the resonance; its height and width are set entirely by the damping.',
          'Light damping gives a tall, narrow peak — spectacular amplification, but only within a slim band of frequencies (a bell rings at almost exactly one note; a radio station occupies a sliver of the dial). Heavy damping gives a low, broad peak, shifted slightly below f₀ — the system responds feebly everywhere but tolerates a wide range (a car suspension deliberately lives here, sacrificing amplification for never resonating at all). Damping is the designer’s volume knob: it cannot move f₀ much, but it caps how high the mountain grows.'
        ]
      },
      {
        heading: 'Good, bad and famous resonances',
        body: [
          'Useful resonance is everywhere once you look. Radio and TV tuners are resonant circuits whose f₀ is adjusted to match a broadcast, so only that station’s frequency is amplified. Microwave ovens drive a resonance of water molecules at 2.45 GHz. Magnetic resonance imaging drives the precession of hydrogen nuclei. Every instance relies on the same trick: match the drive to the natural frequency and let the energy accumulate where you want it.',
          'Destructive resonance is equally real. Wind gusts and marching soldiers excited resonant swings in bridges — the Angers Bridge collapse of 1850 killed over 200 soldiers, and regulations now require marching troops to break step crossing bridges. The famous 1940 Tacoma Narrows collapse is often blamed on resonance; the careful verdict is subtler — its ruin came from <em>aeroelastic flutter</em>, a self-excited wind–structure interaction, though the mathematics of driven oscillation still describes the runaway. Engineering against resonance means either shifting f₀ away from likely drives or adding damping — often both.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 1.0 kg mass hangs from a spring of stiffness k = 100 N/m. (a) Find the natural frequency f₀. (b) The system is driven at f_drive = 1.59 Hz; describe the expected response. (c) The mass is quadrupled to 4.0 kg; find the new natural frequency. (d) What stiffness would tune the original 1.0 kg system to f₀ = 2.0 Hz?',
      solution: [
        'Step 1 — (a) principle: f₀ = (1/2π)√(k/m).',
        'Step 2 — substitution: √(k/m) = √(100/1.0) = 10 rad/s; f₀ = 10/(2π) = 10/6.283 = 1.59 Hz.',
        'Step 3 — (b): f_drive = 1.59 Hz equals f₀ — resonance. The amplitude grows cycle by cycle until limited by damping; the response peaks sharply on the amplitude–frequency curve.',
        'Step 4 — (c): f₀ = (1/2π)√(100/4.0) = (1/2π)√25 = 5/6.283 = 0.80 Hz — quadrupling the mass halves the natural frequency.',
        'Step 5 — (d) principle: rearrange f₀ = (1/2π)√(k/m) to k = 4π²f₀²m.',
        'Step 6 — substitution: k = 4π² × (2.0)² × 1.0 = 39.48 × 4 = 158 N/m.',
        'Answer: f₀ = 1.59 Hz; driving there means resonance; 4 kg lowers f₀ to 0.80 Hz; targeting 2.0 Hz requires k ≈ 158 N/m. Check the trend in (d): a stiffer spring raises f₀, so k must grow well beyond 100 N/m — as found.'
      ]
    },
    keyPoints: [
      'Every oscillator has a natural frequency f₀ (mass–spring: (1/2π)√(k/m)); damping alone governs how fast free oscillations die.',
      'A driven oscillator responds strongly only near f<sub>drive</sub> ≈ f₀ — resonance, where force and velocity stay in step and energy accumulates.',
      'The amplitude–frequency curve peaks near f₀; light damping = tall, narrow peak; heavy damping = low, broad peak slightly below f₀.',
      'Resonance is exploited by radio tuners, MRI and microwave ovens, and feared in bridges and tall structures.',
      'Defences against destructive resonance: shift f₀ away from likely drives, or add damping to cap the peak.',
      'Tacoma Narrows (1940) is the classic cautionary tale — strictly a self-excited flutter, not pure resonance.'
    ],
    misconceptions: [
      { wrong: 'Resonance means pushing harder and harder on the oscillator.', right: 'The pushes can be tiny. Resonance is about timing, not strength: a small force delivered in step with the motion each cycle accumulates energy without limit (until damping caps it). Off resonance, even large pushes largely cancel themselves.' },
      { wrong: 'Heavy damping shifts the natural frequency dramatically, so damped systems stop resonating entirely.', right: 'Damping mainly caps the peak height and broadens it; the resonance survives near f₀, slightly shifted down. A damped system still responds most strongly near its natural frequency — just not alarmingly so.' },
      { wrong: 'A resonating system breaks because energy appears from nowhere.', right: 'The energy is the summed work of the driving force, deposited over many cycles. Resonance is a funnel, not a source: it routes steadily supplied energy into one mode of vibration.' }
    ],
    checks: [
      {
        q: 'A 1.0 kg mass on a 100 N/m spring has a natural frequency of about',
        options: ['10 Hz', '1.59 Hz', '15.9 Hz', '0.159 Hz'],
        answer: 1,
        explain: 'f₀ = (1/2π)√(k/m) = (1/2π)√100 = 10/6.28 ≈ 1.59 Hz. The square root of 100 is 10 rad/s; the 2π converts rad/s to cycles/s.'
      },
      {
        q: 'Increasing the damping of a driven oscillator makes its resonance peak',
        options: ['taller and narrower', 'lower and broader', 'disappear entirely', 'move far above f₀'],
        answer: 1,
        explain: 'Damping caps how much energy can accumulate (lower peak) and spreads the strong response over a wider band (broader), with only a slight downward shift of the peak frequency.'
      },
      {
        q: 'A swing attains its largest amplitude when you push it',
        options: ['as hard as possible at random times', 'once per cycle, timed to its natural rhythm', 'many times during each cycle', 'only at the top of each swing, opposite to its motion'],
        answer: 1,
        explain: 'One push per cycle, delivered in step with the motion, does positive work every time — the resonance condition f<sub>drive</sub> = f₀. Random pushes help and hinder equally.'
      }
    ],
    faq: [
      { q: 'Can resonance be used to generate energy?', a: 'No — resonance concentrates and amplifies a response to energy that is already being supplied. The energy in the resonating swing came entirely from the pushes; resonance just ensured none of it was wasted pushing against the motion.' },
      { q: 'Why do wine glasses break at their resonant frequency but survive louder music at other pitches?', a: 'At f₀, each pressure cycle adds energy to the glass’s own vibration mode, and the amplitude grows until the glass’s strain exceeds its strength. Off resonance, the same sound power produces far smaller vibrations that the glass easily survives.' },
      { q: 'What exactly is “critical damping”?', a: 'The amount of damping that returns a displaced system to equilibrium in the shortest time without oscillating. Door closers and car suspensions aim for it: any less and the system rings; any more and it crawls home. Overdamped is safe but sluggish; critically damped is the ideal compromise.' }
    ]
  };

  /* 7.13 — Ripple Tank: Reflection, Diffraction & Interference of Water Waves */
  N.content['ripple-tank'] = {
    intro: [
      'Light travels a hundred million times faster than a water ripple and its wavelength is a million times smaller, which is why wave behaviour is invisible in a sunbeam but obvious in a bathtub. The <strong>ripple tank</strong> is physics’ answer to that mismatch: a shallow glass-bottomed tray of water, lit from above, where water waves crawl along at a few centimetres per second with wavelengths you can measure with a ruler. Every wave phenomenon in this chapter — reflection, refraction, diffraction, interference — can be staged in it and watched with the naked eye.',
      'This topic is the practical one: how the tank makes its waves, what reflection and refraction look like from above, the single condition that decides when waves bend around obstacles (diffraction), and how two sources draw an interference pattern you can measure. The ripple tank lab below gives you the tray, the wave sources, an adjustable barrier editor and a wavelength control — the whole apparatus, without the wet floor.'
    ],
    sections: [
      {
        heading: 'Making waves you can see',
        body: [
          'A straight bar dipped rhythmically into the water launches <strong>plane waves</strong> — straight wavefronts marching forward in parallel, like crests of light from a distant lamp. A point source bobbing up and down launches <strong>circular waves</strong> — expanding rings, like crests from a nearby bulb. Wavefronts are the lines of simultaneous crest; the wave travels perpendicular to them. This straight-versus-circular vocabulary maps directly onto optics, where plane and circular wavefronts define distant and near sources.',
          'Aim plane waves at a flat barrier and they reflect with the law of reflection intact — angle of incidence equals angle of reflection, measured between each ray and the normal. Slope the tank floor so the water shallows gradually and the waves slow (shallow water acts as a denser medium: v = √(gh), with h the depth) and the wavefronts bend toward the normal, precisely as light bends entering glass. This is why ocean waves always turn to break nearly parallel to a beach: the end in shallower water slows first.'
        ]
      },
      {
        heading: 'Diffraction: waves bend around edges',
        body: [
          'Send plane waves at a barrier with a gap and watch what passes through. A <em>wide</em> gap lets a broad, nearly straight beam through — the wavefronts behind the barrier are mostly flat, with only slight curving at the edges. A gap <em>about one wavelength wide</em> transforms the passage completely: the emerging wavefronts are near-circles, spreading in all directions as if the gap were a point source. This spreading around obstacles is <strong>diffraction</strong>, and its rule of thumb is compact: <strong>noticeable when the gap width d is comparable to the wavelength (d ≈ λ, or smaller)</strong>.',
          'The rule explains the everyday asymmetry that sound bends around corners but light seems not to. A doorway is about 1 m wide — hundreds of wavelengths of light (λ ≈ 5 × 10<sup>−7</sup> m) but only a few wavelengths of 100 Hz sound (λ ≈ 3.4 m). Sound diffracts strongly through it; light emerges as a beam, casting the sharp shadows that fooled physicists for centuries. In the lab’s slit editor you can slide the gap from many wavelengths down to a fraction of one and watch the beam turn into a fan.'
        ]
      },
      {
        heading: 'Two-source interference in the tank',
        body: [
          'Replace the barrier with two point sources bobbing in step, and Topic 7.9’s geometry draws itself on the water: antinodal lines where the two wave trains reinforce (path difference mλ) run loud and lively; between them, nodal lines where the trains cancel (path difference (m + ½)λ) lie glassy and still. Seen from above, the pattern is a fan of radiating calm and violent stripes — the direct ancestor of Young’s fringes.',
          'The pattern is also a wavelength meter. Far from the sources, the m-th antinodal line lies at angle θ with <strong>sin θ = mλ/d</strong>, where d is the source separation. Measure the angle (or the stripe positions on the far wall of the tank), know d, count m, and λ follows. With sources 3 cm apart emitting 1.5 cm waves, the first-order line sits at sin θ = 1 × 1.5/3 = 0.5, that is θ = 30° — a generous, easily measured spread. Widen the source separation to 15 cm (10λ) and the same order collapses to sin θ = 0.1, θ ≈ 5.7°: the stripes squeeze together, exactly as light fringes crowd when the double slit is widened.'
        ]
      },
      {
        heading: 'Why the ripple tank earns its place',
        body: [
          'The tank’s value is not that water waves are special — it is that they are <em>slow and visible</em>. Every result staged there transfers by scale: diffraction of sound through doorways, of light through single slits, of X-rays through crystal lattices; interference of radio waves between antennas; refraction of seismic waves through the planet’s layered interior. The tank is a laboratory you can hold in your head.',
          'The honest limits: water waves are dispersive (deeper water carries longer wavelengths faster, so a ripple group changes shape as it travels), the shallow-water refraction model is two-dimensional, and surface tension matters for very short wavelengths. None of this disturbs the qualitative physics — but it is why precision wavelength measurements in optics use light, not water.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two point sources in a ripple tank bob in phase, 3.0 cm apart, producing water waves. (a) The first-order antinodal line is observed at 30° from the central line; find the wavelength. (b) What happens to the first-order angle if the source separation is widened to 15 cm with the same wavelength? (c) Plane waves of this wavelength meet a slit of width 2.0 cm — how will the transmitted wave behave?',
      solution: [
        'Step 1 — (a) principle: for two in-phase sources, d sin θ = mλ, so λ = d sin θ / m.',
        'Step 2 — substitution: λ = (3.0 × sin 30°)/1 = 3.0 × 0.5 = 1.5 cm.',
        'Step 3 — (b) principle: same λ, new d = 15 cm: sin θ₁ = mλ/d = 1 × 1.5/15 = 0.1.',
        'Step 4 — evaluation: θ₁ = arcsin 0.1 ≈ 5.7° — the interference stripes crowd in toward the central line by roughly a factor of five.',
        'Step 5 — (c): the slit width d_slit = 2.0 cm is close to λ = 1.5 cm, satisfying the diffraction condition d ≈ λ. The transmitted wave spreads out strongly, emerging as near-circular wavefronts rather than a straight beam.',
        'Answer: λ = 1.5 cm; the first-order angle shrinks from 30° to about 5.7°; a 2 cm slit strongly diffracts the wave. Cross-check: with λ = 1.5 cm the original separation was 2λ, giving sin θ₁ = 0.5 — consistent with (a).'
      ]
    },
    keyPoints: [
      'The ripple tank makes wave behaviour visible: plane waves from a bar, circular waves from a point source; wavefronts are lines of simultaneous crest.',
      'Reflection obeys angle of incidence = angle of reflection; shallow water slows waves (v = √(gh)) and refracts them toward the normal.',
      'Diffraction is significant when the gap or obstacle size is comparable to the wavelength: d ≈ λ or smaller.',
      'Widening a slit to many wavelengths kills the spreading; narrowing it to below a wavelength makes the gap act like a point source.',
      'Two in-phase sources draw antinodal and nodal lines with d sin θ = mλ — a wavelength meter built from geometry.',
      'Water waves are dispersive; the tank demonstrates the physics qualitatively, but precision work scales up to light.'
    ],
    misconceptions: [
      { wrong: 'Waves stop at a barrier, so a gap only lets waves through in a straight line.', right: 'Waves passing a gap bend around its edges — diffraction. The straight-through beam is only seen when the gap is many wavelengths wide; near d ≈ λ the wave fans out almost circularly.' },
      { wrong: 'Diffraction depends on how fast the wave travels.', right: 'It depends on the ratio of wavelength to obstacle size. Sound diffracts around a doorway not because it is slow but because its metres-long wavelength is comparable to the door’s size.' },
      { wrong: 'The still lines in a two-source ripple pattern are places where the water is protected from the waves.', right: 'Both wave trains arrive at those lines — perfectly in antiphase, so their superposed displacement is zero at every instant. It is cancellation by timing, not shelter.' }
    ],
    checks: [
      {
        q: 'Diffraction through a slit becomes significant when',
        options: ['the slit is much wider than the wavelength', 'the slit width is comparable to the wavelength (d ≈ λ or less)', 'the wave is transverse', 'the water is very deep'],
        answer: 1,
        explain: 'The spreading is governed by the ratio λ/d. Many-wavelength gaps pass a nearly straight beam; a gap near one wavelength turns the transmitted wave into near-circular fronts.'
      },
      {
        q: 'Two in-phase ripple sources 3.0 cm apart emit 1.5 cm waves. The first-order antinodal line lies at',
        options: ['15°', '30°', '45°', '60°'],
        answer: 1,
        explain: 'sin θ = mλ/d = 1 × 1.5/3.0 = 0.5, so θ = 30°. Doubling the separation to 6 cm would drop it to sin θ = 0.25, about 14.5°.'
      },
      {
        q: 'Water waves slow down as they enter shallow water. As a result, the wavefronts',
        options: ['speed up and bend away from the normal', 'bend toward the normal, like light entering glass', 'reflect completely and never enter the shallows', 'keep travelling straight at the same speed'],
        answer: 1,
        explain: 'The frequency is fixed at the boundary, so slower speed means shorter wavelength and the front must pivot — bending toward the normal. It is why waves turn to break parallel to beaches.'
      }
    ],
    faq: [
      { q: 'Why does light cast sharp shadows if it is a wave?', a: 'Because everyday obstacles are enormous compared with light’s wavelength (≈ 5 × 10<sup>−7</sup> m). Diffraction is a λ/d effect, so it is negligible at the scale of hand-sized objects. Shrink the obstacle to slits a few wavelengths wide — Young’s experiment — and light fans out like the ripple tank’s water.' },
      { q: 'What is a wavefront, exactly?', a: 'A line (in 2D) or surface (in 3D) connecting points of the wave that are in phase — usually drawn along crests. The wave advances perpendicular to its wavefronts. Plane wavefronts come from distant or bar sources; circular or spherical ones from point sources.' },
      { q: 'Can I measure wavelength in the ripple tank without measuring angles?', a: 'Yes — freeze the pattern mentally at any instant and measure crest-to-crest distance directly with a ruler on the water surface. The two-source geometry (d sin θ = mλ) is the alternative when the waves are moving and only the stripe directions are stable.' }
    ]
  };

  /* 7.14 — Beats & Beat Frequency */
  N.content['beats'] = {
    intro: [
      'Play two guitar strings tuned almost — but not exactly — alike, and you don’t hear two notes. You hear one note whose loudness swells and fades: <em>wah-wah-wah</em>, a slow throb in the sound. Piano tuners hunt this throb deliberately, tightening or loosening a string until the pulsing slows, slows, and finally melts into a pure steady tone — proof that the two frequencies now match exactly.',
      'The phenomenon is <strong>beats</strong>, and it is superposition in slow motion. Two waves of slightly different frequencies drift in and out of step, alternating between constructive addition (loud) and destructive cancellation (quiet). The rate of the throb counts the frequency difference with stopwatch precision: f<sub>beat</sub> = |f₁ − f₂|. The beats lab below slides two frequencies together and displays the loudness envelope, with a tuning challenge to match a hidden target frequency by driving the beat rate to zero.'
    ],
    sections: [
      {
        heading: 'Walking in and out of step',
        body: [
          'Set two tuning forks ringing at 440 Hz and 436 Hz. At one instant their crests coincide — the combined sound is loud. A moment later the faster fork has gained a fraction of a cycle on the slower one; a quarter cycle of mismatch softens the tone; half a cycle brings crest on trough and near-silence; then the drift continues until they coincide again, loud once more.',
          'The cycle of loud–soft–loud is the beat. The physics is pure phase bookkeeping from Topic 7.2: the two oscillations have a phase difference that grows steadily at a rate of (f₁ − f₂) cycles per second, because the faster fork gains one full cycle on the slower one that often. Each full cycle of relative phase — loud to quiet and back — therefore repeats exactly that many times per second: <strong>f<sub>beat</sub> = |f₁ − f₂|</strong>, and the beat period is T<sub>beat</sub> = 1/f<sub>beat</sub>.'
        ]
      },
      {
        heading: 'Reading the beat pattern',
        body: [
          'Graphed against time, the combined displacement is a fast oscillation — roughly at the <em>average</em> frequency (f₁ + f₂)/2 — wearing a slow amplitude envelope that rises to |A₁ + A₂| at each constructive moment and falls to |A₁ − A₂| at each destructive one. For 440 Hz and 436 Hz, the carrier oscillates near 438 Hz while the envelope pulses at 4 Hz: four loudness maxima every second, one every 0.25 s.',
          'Note what the ear perceives. Below roughly 10 Hz the pulsing is heard as separate beats — countable, which is what makes the effect a measuring instrument. Between about 10 and 20 Hz it blurs into “roughness”; beyond that the ear separates the tones entirely and the beats vanish as a sensation, though the mathematics never stops. Beats also require the frequencies to be <em>close</em>: two notes a whole octave apart have a beat rate equal to the lower frequency itself — far too fast to throb.'
        ]
      },
      {
        heading: 'Tuning by beats — the practical art',
        body: [
          'The tuner’s procedure follows directly from the formula. Sound the reference (440 Hz) and the instrument string together; count the beats; adjust the string; count again. If the beat rate <em>falls</em>, the frequencies are converging — keep going in the same direction. When the beats slow below one per second and finally vanish into a steady tone, the string is at 440 Hz to sub-hertz accuracy. No ear, however trained, can judge absolute pitch that finely; the beat count can.',
          'One subtlety earns its place in the method: beats tell you the <em>size</em> of the mismatch but not its sign. Three beats per second against 440 Hz means 443 Hz or 437 Hz — the pattern is identical. The standard disambiguation is deliberately disturbing the unknown: attach a small mass to the string (lowering its frequency) or tighten slightly, and watch whether the beat rate rises or falls. A rising rate means the unknown was on the far side of the reference and is being pushed farther; falling means nearer.'
        ]
      },
      {
        heading: 'Where beats appear — and where they end',
        body: [
          'Beyond the music shop: organ tuners use beat-free unisons as their reference; aviation’s obsolete radio beacons let pilots hear the beat between a received signal and an internal oscillator to find their bearing; heterodyne receivers in radio and light-based instruments shift inconveniently high frequencies down to countable beats — the same trick at GHz and beyond.',
          'The limits are those already stated: the ear hears beats only for small differences (up to the tens of hertz), and truly stable beat patterns require both sources to be steady — a warbling fork makes a warbling beat rate. And beats are not confined to sound: any two close-frequency oscillations, mechanical or electrical or optical, beat by this same arithmetic.'
        ]
      }
    ],
    workedExample: {
      problem: 'A guitar string and a 440 Hz reference fork sound together. (a) The listener counts 4 loudness maxima per second; what is the beat frequency and the string’s possible frequencies? (b) What is the beat period, and approximately what pitch is perceived? (c) The string is tightened slightly and the beat rate falls to 2 per second; what was the string’s original frequency, and what should the tuner do next?',
      solution: [
        'Step 1 — (a) principle: f<sub>beat</sub> = |f₁ − f₂|; four maxima per second means f<sub>beat</sub> = 4 Hz.',
        'Step 2 — possibilities: the string is at 440 − 4 = 436 Hz or 440 + 4 = 444 Hz — beats give the mismatch, not its sign.',
        'Step 3 — (b): T<sub>beat</sub> = 1/f<sub>beat</sub> = 1/4 = 0.25 s between successive loudness peaks; the perceived pitch is near the average (436 + 440)/2 = 438 Hz, pulsing in loudness.',
        'Step 4 — (c) principle: tightening raises the string’s frequency. The beat rate <em>fell</em> (4 → 2), so the frequencies moved closer — the string must have been below the fork and is climbing toward it.',
        'Step 5 — conclusion: the string was at 436 Hz; after tightening it is at 438 Hz. The tuner should keep tightening gently until the beats vanish entirely, which will occur exactly at 440 Hz.',
        'Answer: f<sub>beat</sub> = 4 Hz; string at 436 or 444 Hz; beat period 0.25 s, pitch ≈ 438 Hz; the falling rate reveals 436 Hz originally — continue tightening to 440 Hz.'
      ]
    },
    keyPoints: [
      'Beats arise when two close frequencies drift in and out of phase: loud at constructive moments, quiet at destructive ones.',
      'Beat frequency: f<sub>beat</sub> = |f₁ − f₂|; beat period T<sub>beat</sub> = 1/f<sub>beat</sub> (440 and 436 Hz beat at 4 Hz, period 0.25 s).',
      'The perceived pitch sits near the average (f₁ + f₂)/2, pulsing in loudness.',
      'Tuning by beats: adjust until the beat rate falls to zero — sub-hertz accuracy no ear could match directly.',
      'Beats reveal the size of a mismatch but not its sign; disturb the unknown (add mass, tighten) to find which side it is on.',
      'The ear hears beats only for small differences (roughly below 10–20 Hz); beyond that, two separate tones are perceived.'
    ],
    misconceptions: [
      { wrong: 'The beat frequency is the average of the two frequencies.', right: 'The beat rate is the difference |f₁ − f₂|; the average is (approximately) the pitch you hear. For 440 and 436 Hz: 4 Hz throb around a 438 Hz note.' },
      { wrong: 'Beats happen because one wave physically strikes the other.', right: 'No interaction is needed — the waves pass through each other unchanged (superposition). What pulses is the combined sum at your ear, as their relative phase slowly rotates.' },
      { wrong: 'Hearing no beats proves two frequencies are equal.', right: 'It proves the difference is below your ability to resolve the pulsing — a few hertz at best for a good ear. Counting beats gets you to fractions of a hertz; silence of beats alone does not guarantee exact equality.' }
    ],
    checks: [
      {
        q: 'Tuning forks of 440 Hz and 436 Hz sound together. The beat frequency is',
        options: ['2 Hz', '4 Hz', '876 Hz', '438 Hz'],
        answer: 1,
        explain: 'f<sub>beat</sub> = |440 − 436| = 4 Hz — four loudness maxima per second. The 438 Hz figure is the average pitch heard, not the beat rate.'
      },
      {
        q: 'While tuning, the beat rate between string and reference steadily decreases. This means',
        options: ['the frequencies are getting closer together', 'the frequencies are getting farther apart', 'the string is going silent', 'the beat period is shrinking'],
        answer: 0,
        explain: 'A falling beat rate is a shrinking |f₁ − f₂|. Continue the same adjustment until the beats disappear — the tuner’s goal.'
      },
      {
        q: 'Two tones beat at 5 Hz. The time between successive loudness maxima is',
        options: ['5 s', '0.5 s', '0.2 s', '0.1 s'],
        answer: 2,
        explain: 'T<sub>beat</sub> = 1/f<sub>beat</sub> = 1/5 = 0.2 s — five pulses per second.'
      }
    ],
    faq: [
      { q: 'Why do the beats vanish when the frequencies match exactly?', a: 'Because the relative phase stops changing. Two equal-frequency oscillations hold a constant phase difference, so their sum has a constant amplitude — a steady tone. Beats are the sound of relative phase in motion.' },
      { q: 'Can beats be used to measure an unknown frequency?', a: 'Only against a known reference, and only up to the sign ambiguity: an unknown beating at 3 Hz against a 440 Hz standard is at 437 or 443 Hz. Resolve the sign by perturbing the unknown and watching the beat rate, as tuners do.' },
      { q: 'Do beats happen with light too?', a: 'Yes — any pair of close frequencies beats. Optical heterodyne detection beats laser light against a reference to measure tiny frequency shifts, and it is sensitive enough to detect the Doppler shifts of moving mirrors or even gravitational-wave-induced length changes.' }
    ]
  };

  /* 7.15 — The Doppler Effect */
  N.content['doppler'] = {
    intro: [
      'An ambulance approaches with its siren wailing, and as it passes you the note drops — not gradually, but in a single noticeable slide around the moment of closest approach. The driver hears no such change; the siren produces one steady frequency the whole time. What changed was <em>your</em> measurement of it, because the source was moving toward you before the pass and away from you after it.',
      'This is the <strong>Doppler effect</strong>: the shift in observed frequency caused by relative motion between source, observer and the medium. The mechanism is pure wavefront geometry — a moving source chases the crests it emits ahead of itself and abandons those behind — and the formula that follows powers radar speed traps, weather radar, medical blood-flow imaging and, at the grandest scale, the redshift that revealed the expanding universe. The Doppler lab below sends a honking source past you at any speed so you can watch the wavefronts pile up and stretch in real time.'
    ],
    sections: [
      {
        heading: 'Wavefront compression and stretching',
        body: [
          'Picture the source emitting one crest per period T, so successive crests leave one wavelength apart — <em>in the source’s own frame</em>. If the source is stationary, the crests spread as concentric circles, wavelength λ = vT, and a stationary observer anywhere receives frequency f = 1/T.',
          'Now let the source move. Each new crest is emitted from a position closer to the observer than the last, so along the direction of motion the crests crowd together — the observed wavelength shrinks below λ, and since the crests still travel at the medium’s speed v, more of them arrive per second: the observed pitch rises. Behind the source each crest starts farther away than its predecessor: the wavefronts stretch, fewer arrive per second, and the pitch falls. Nothing about the emitted sound changed — only the geometry of where each crest began its journey.'
        ]
      },
      {
        heading: 'The moving-source formula and its sign logic',
        body: [
          'For a source moving at speed v<sub>s</sub> through still air (wave speed v) and a stationary observer, the observed frequency is <strong>f′ = f v/(v ∓ v<sub>s</sub>)</strong> — minus sign in the denominator when approaching (divide by something smaller, frequency rises), plus sign when receding (divide by something larger, frequency falls). A 400 Hz siren approaching at 20 m/s in air (v = 340 m/s) is heard at 400 × 340/(340 − 20) = 400 × 340/320 = 425 Hz; receding, it drops to 400 × 340/360 ≈ 377.8 Hz.',
          'The formula warns of its own limit: as v<sub>s</sub> approaches v, the approaching denominator collapses toward zero and the predicted frequency explodes — the real-world event is a <strong>sonic boom</strong>, where the source keeps pace with its own crests and they pile onto one another into a shock front. The formula is honest only below the wave speed; at and beyond it, the neat picture of separated wavefronts fails.'
        ]
      },
      {
        heading: 'The moving observer',
        body: [
          'Motion of the observer is a different mechanism: the wavefronts in the air are evenly spaced, but you sweep through them at your own speed. Moving toward the source at v<sub>o</sub>, you meet crests at the combined rate (v + v<sub>o</sub>)/λ, giving <strong>f′ = f(v + v<sub>o</sub>)/v</strong> — plus sign approaching, minus receding.',
          'Remarkably, the two cases give different answers at the same speed: our 20 m/s observer moving toward the stationary 400 Hz source hears 400 × 360/340 ≈ 423.5 Hz, not the 425 Hz a 20 m/s source would produce. The difference is small at everyday speeds but conceptually vital — it tells you the Doppler effect is not symmetric between source and observer, because the medium provides a frame in which the wave speed is fixed and the two motions are genuinely distinct.'
        ]
      },
      {
        heading: 'From radar guns to redshifts',
        body: [
          'Police radar fires a known frequency at a car and measures the shift of the reflection — which doubles the effect, since the car acts first as a moving observer and then as a moving source of the reflected wave; the shift directly reads the speed. Medical Doppler ultrasound listens to the frequency change of echoes from moving blood cells to map flow through the heart. Weather radar watches precipitation scatter its signal and reads storm winds from the shift.',
          'The grandest application is cosmic. Galaxy spectra show the familiar fingerprint of atomic lines shifted toward the red end — longer wavelengths, exactly the receding-source signature. The fractional shift z = Δλ/λ measures the recession speed: a line normally at 656 nm observed at 721 nm has z = 65/656 ≈ 0.10, a recession at about one-tenth the speed of light. Hubble’s discovery that farther galaxies redshift faster is the observational foundation of the expanding universe — the Doppler effect, scaled to cosmology. The fine print for these speeds is relativity, but the intuition — receding sources stretch their wavefronts — survives the upgrade intact.'
        ]
      }
    ],
    workedExample: {
      problem: 'A source emits f = 400 Hz and moves at v_s = 20 m/s through still air with v = 340 m/s. A stationary listener sits ahead of it. (a) Find the observed frequency as the source approaches. (b) Find it after the source has passed and recedes. (c) Instead, keep the source stationary and have the listener drive toward it at 20 m/s; what frequency is heard now?',
      solution: [
        'Step 1 — (a) principle: approaching source, f′ = f v/(v − v<sub>s</sub>) — the source chases its crests, shortening the wavelength ahead.',
        'Step 2 — substitution: f′ = 400 × 340/(340 − 20) = 400 × 340/320 = 400 × 1.0625 = 425 Hz.',
        'Step 3 — (b) principle: receding source, f′ = f v/(v + v<sub>s</sub>).',
        'Step 4 — substitution: f′ = 400 × 340/(340 + 20) = 400 × 340/360 = 400 × 0.944 = 377.8 Hz.',
        'Step 5 — (c) principle: moving observer toward stationary source, f′ = f(v + v<sub>o</sub>)/v — the listener sweeps through the evenly spaced crests faster.',
        'Step 6 — substitution: f′ = 400 × (340 + 20)/340 = 400 × 360/340 = 400 × 1.0588 = 423.5 Hz.',
        'Answer: 425 Hz approaching, 377.8 Hz receding, 423.5 Hz for the moving observer — a 1.5 Hz reminder that source motion and observer motion are physically distinct. Sanity check: the pass-by drop from 425 to 377.8 Hz is about 47 Hz, close to a semitone — the classic siren slide.'
      ]
    },
    keyPoints: [
      'The Doppler effect is the shift in observed frequency caused by relative motion through the medium; the emitted frequency never changes.',
      'Mechanism: a moving source compresses the wavefronts ahead (higher f) and stretches those behind (lower f).',
      'Moving source: f′ = f v/(v ∓ v<sub>s</sub>) — minus approaching, plus receding (400 Hz at 20 m/s in air: 425 Hz approaching, 377.8 Hz receding).',
      'Moving observer: f′ = f(v ± v<sub>o</sub>)/v — plus approaching, minus receding; same 20 m/s gives 423.5 Hz, not 425 Hz.',
      'Source motion and observer motion give different shifts at the same speed — the medium breaks the symmetry.',
      'Applications: radar speed traps (doubled shift on reflection), medical flow imaging, weather radar, and galactic redshift z = Δλ/λ.'
    ],
    misconceptions: [
      { wrong: 'The siren’s pitch really changes as it passes — the driver hears it too.', right: 'The source emits one constant frequency the whole time; only the observed frequency shifts. The driver, at rest relative to the siren, hears the true pitch without any slide.' },
      { wrong: 'A moving source changes the speed of its sound waves.', right: 'Sound speed is set by the medium, not the source — every crest travels at v regardless. What the motion changes is the spacing of the crests, and hence how many arrive per second.' },
      { wrong: 'Whether the source or the observer moves makes no difference — only the relative speed matters.', right: 'For waves in a medium it does matter, because the medium singles out a rest frame: at 20 m/s the moving-source shift is 425 Hz but the moving-observer shift is 423.5 Hz. (Only in relativity, where there is no medium, does pure relative speed govern.)' }
    ],
    checks: [
      {
        q: 'A 400 Hz source approaches a stationary listener at 20 m/s; sound speed is 340 m/s. The listener hears',
        options: ['400 Hz', '425 Hz', '377.8 Hz', '380 Hz'],
        answer: 1,
        explain: 'f′ = f v/(v − v<sub>s</sub>) = 400 × 340/320 = 425 Hz. Division by less than v is the signature of an approaching source.'
      },
      {
        q: 'Ahead of a moving sound source, the wavefronts are',
        options: ['stretched to longer wavelengths', 'compressed to shorter wavelengths', 'unchanged in spacing', 'travelling faster than the sound speed'],
        answer: 1,
        explain: 'The source chases its own outgoing crests, crowding those ahead into shorter wavelengths — hence a higher observed frequency. Behind, they stretch.'
      },
      {
        q: 'Galaxy spectra show atomic lines at longer wavelengths than measured in the laboratory. This redshift indicates that the galaxies are',
        options: ['approaching us', 'receding from us', 'hotter than the laboratory', 'rotating rapidly'],
        answer: 1,
        explain: 'Stretched wavefronts are the receding-source signature. Hubble’s finding that redshift grows with distance is the foundation of the expanding-universe picture.'
      }
    ],
    faq: [
      { q: 'Why does the pitch drop so abruptly as the siren passes?', a: 'The observed frequency flips between the approaching and receding formulas at the moment of closest approach, so the drop equals the difference between them — about 47 Hz in our worked example. The transition sounds sudden because the swap happens as the source sweeps past, not gradually through it.' },
      { q: 'Does the Doppler effect work for light?', a: 'Yes, but the formulas change: light has no medium, so by relativity only the relative speed between source and observer matters, and the effect is written as a fractional wavelength shift z. The intuition — approach compresses, recession stretches — carries over exactly.' },
      { q: 'Why does a radar gun double the Doppler shift?', a: 'The reflection makes the car play both roles: first it receives the radar frequency shifted as a moving observer, then it re-emits the reflection as a moving source. The two shifts compound, so the returned signal’s shift corresponds to twice the car’s speed.' }
    ]
  };

})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
