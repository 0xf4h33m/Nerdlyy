/* Nerdlyy lesson content — Chapter 4: Work, Energy and Power */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 4.1 — Work Done by a Constant Force */
  N.content['work-constant-force'] = {
    intro: [
      'Push a stalled car and it creeps forward; lean on a wall with exactly the same effort and nothing moves. Everyday language calls both of them work, but physics reserves the word for the first case only: work is the energy a force transfers to a body by acting on it while the body moves. The definition has to answer two questions — how hard did the force push, and how far did the body move while being pushed?',
      'This topic makes the idea precise. The single formula W = F d cos θ covers every constant-force case, explains why carrying a suitcase along a flat corridor transfers no energy from gravity, and tells you why friction is booked with a minus sign. In the interactive experiment below you drag a box with a rope whose angle you control, and a work odometer counts every joule — including the strange cases where it stands still or runs backwards.'
    ],
    sections: [
      {
        heading: 'The definition of work',
        body: [
          'When a constant force F acts on a body while the body undergoes a displacement d, the work done by that force is W = F d cos θ, where θ is the angle between the force vector and the displacement vector. Work is a scalar: it has a size and a sign but no direction, and its SI unit is the joule (1 J = 1 N·m = 1 kg·m²s⁻²). Lifting a 1 kg book slowly through 1 m in standard gravity costs about 9.8 J of work against gravity — a useful human-scale calibration.',
          'The cos θ factor is doing the real physics. Only the component of the force along the displacement, F cos θ, can transfer energy in the direction of motion; the perpendicular component turns the body or curves its path but adds nothing to the energy account. So you may read the definition either as “force times displacement times the cosine of the angle between them”, or as “the component of force along the motion, times the displacement”. Both readings give identical numbers.'
        ]
      },
      {
        heading: 'Zero work: perpendicular forces and no displacement',
        body: [
          'Two situations produce exactly zero work. First, any force perpendicular to the displacement: with θ = 90°, cos 90° = 0, so the work vanishes however large the force may be. The normal force on a box sliding along a level floor is perpendicular to the motion; gravity does zero work on anything moving horizontally; the centripetal force that keeps a satellite in a circular orbit is always perpendicular to the orbital velocity and never does work on it.',
          'Second, zero displacement: a weightlifter holding 150 kg overhead fights hard but transfers no energy to the bar while it is stationary, and pushing against a wall accomplishes nothing no matter how long you try. In both cases d = 0, so W = 0. Your muscles still burn chemical energy internally to maintain the force — biology spends energy, physics books none of it as work done on the object.'
        ]
      },
      {
        heading: 'Negative work and the minus sign',
        body: [
          'When the angle exceeds 90°, cos θ is negative and the work is negative: the force opposes the motion and removes mechanical energy from the body. Kinetic friction on a sliding crate points backwards along every metre of travel, so its work is negative; the brakes on a car do negative work; a parachute dragging on a falling skydiver does negative work that grows until the fall becomes steady.',
          'Negative work is not “failed” work — it is energy leaving the body you are watching, and it must be recorded in the account just as carefully as positive work. A crate pushed forward by 500 J of rope work while friction removes 200 J has received a net 300 J, and that net is what changes its motion. Keeping a signed ledger of every force’s contribution is the whole bookkeeping style that the rest of this chapter builds on.'
        ]
      },
      {
        heading: 'Net work and multiple forces',
        body: [
          'When several forces act, each does its own work and the total (net) work is the ordinary sum of the signed contributions — which is the same as the work done by the resultant force. This superposition is what makes energy methods flexible: you can compute the rope’s work and friction’s work separately, in any order, from the geometry of each force.',
          'One more distinction protects you from classic errors: work depends on the displacement of the point of application, not on the distance walked or the time taken. A porter carrying a suitcase 100 m along a level corridor does zero work on the suitcase against gravity, because gravity’s force is vertical while the displacement is horizontal, even though the porter is tired. Energy questions care about force-through-displacement, nothing else.'
        ]
      }
    ],
    workedExample: {
      problem: 'A warehouse crate is dragged 12 m across a level floor by a rope exerting a constant 80 N at 30° above the horizontal. Kinetic friction on the crate is 20 N. Find the work done by (a) the rope, (b) gravity and the normal force, (c) friction, and (d) the net work.',
      solution: [
        'Step 1 — given: F = 80 N, d = 12 m, θ = 30°, friction f = 20 N opposite to the motion.',
        'Step 2 — rope: W = F d cos 30° = 80 × 12 × 0.866 = 831 J.',
        'Step 3 — gravity and normal force: both are vertical, the displacement is horizontal, so cos 90° = 0 gives W = 0 J for each.',
        'Step 4 — friction: force is anti-parallel to the displacement (θ = 180°), so W_f = −f d = −20 × 12 = −240 J.',
        'Step 5 — net work: W_net = 831 + 0 + 0 − 240 = 591 J.',
        'Answer: W_rope ≈ 831 J, W_gravity = W_normal = 0 J, W_friction = −240 J, W_net ≈ 591 J. Reasonableness check: the rope’s forward component is 80 × 0.866 ≈ 69 N, comfortably larger than the 20 N friction, so a positive net is expected.'
      ]
    },
    keyPoints: [
      'W = F d cos θ for a constant force; the work is a scalar measured in joules (1 J = 1 N·m).',
      'A force perpendicular to the displacement (θ = 90°) does zero work — gravity on horizontal motion, the normal force on a level floor, centripetal forces in circles.',
      'No displacement means no work, however large the force: holding a weight or pushing a wall transfers zero energy.',
      'θ > 90° gives negative work: friction, brakes and drag remove mechanical energy from the moving body.',
      'Net work = the signed sum of every force’s work = the work of the resultant force.',
      'Work depends on force and displacement only — not on time, speed or the path shape (for a constant force).'
    ],
    misconceptions: [
      { wrong: 'Holding a heavy box stationary is hard, so I am doing work on it.', right: 'Physics work needs displacement: with d = 0, W = F d cos θ = 0. Your muscles consume chemical energy to keep generating the force, but none of it is transferred to the box as work.' },
      { wrong: 'Work can never be negative because it is an amount of energy.', right: 'The sign records direction of transfer. Friction on a sliding crate does negative work: mechanical energy leaves the crate and appears as heat. Positive work adds energy, negative work removes it.' },
      { wrong: 'A faster push does more work.', right: 'For the same force over the same displacement the work is identical. Doing it faster changes the power (work per unit time), which is a different quantity introduced in the last topic of this chapter.' }
    ],
    checks: [
      {
        q: 'A 50 N force drags a box 10 m with the force at 60° to the displacement. The work done is:',
        options: ['500 J', '433 J', '250 J', '0 J'],
        answer: 2,
        explain: 'W = F d cos θ = 50 × 10 × cos 60° = 50 × 10 × 0.5 = 250 J. Only the 25 N component of force along the motion transfers energy.'
      },
      {
        q: 'A box slides along a level floor. Which force does zero work on it?',
        options: ['Kinetic friction', 'The normal force from the floor', 'The applied horizontal push', 'The net force'],
        answer: 1,
        explain: 'The normal force is vertical while the displacement is horizontal: θ = 90° and cos 90° = 0. Friction (θ = 180°) and the push (θ = 0°) both do non-zero, signed work.'
      },
      {
        q: 'A 30 N force acts opposite to a 5 m displacement. The work done is:',
        options: ['150 J', '−150 J', '0 J', '35 J'],
        answer: 1,
        explain: 'θ = 180° gives cos θ = −1, so W = 30 × 5 × (−1) = −150 J: the force removes 150 J of mechanical energy, exactly what friction does to a sliding crate.'
      }
    ],
    faq: [
      { q: 'Why cos θ and not sin θ in the formula?', a: 'It is only a naming convention: θ is defined as the angle between the force and the displacement vectors. The factor is the projection of the force onto the direction of motion, which for that definition is F cos θ. If a problem quotes the angle from some other direction, redraw or recompute before substituting.' },
      { q: 'Can the work be zero while the body is moving fast?', a: 'Yes. Any force exactly perpendicular to the velocity does zero work at every instant — the gravity of Earth does no work on a satellite in a perfectly circular orbit even though the satellite moves at kilometres per second.' },
      { q: 'Is work the same as energy?', a: 'Work is energy in transit: a way of transferring energy from one body or account to another by a force acting through a displacement. A body “has” kinetic or potential energy; it does not “have” work — it receives or loses it.' }
    ]
  };

  /* 4.2 — Work Done by a Variable Force */
  N.content['work-variable-force'] = {
    intro: [
      'Stretch a spring and the first centimetre is easy, the tenth is a struggle. The force you exert grows as the spring extends, so no single value of F can be dropped into W = F d cos θ. The same difficulty appears when a rocket burns fuel and gets lighter, or when a pile driver meets increasing resistance as a post sinks into the ground.',
      'The fix is graphical. If you plot force against displacement, the work done by the force is the area under the curve — a rule so general that it survives into calculus as the integral. For the straight line of an ideal spring the area is a triangle, which is where the famous ½kx² of spring energy comes from. The interactive experiment below lets you stretch a spring and watch that triangle grow shaded joule by shaded joule.'
    ],
    sections: [
      {
        heading: 'Work as area under the force–displacement graph',
        body: [
          'Divide the motion into small stretches in each of which the force is nearly constant, compute F Δx cos θ for each strip, and add them up. On a graph of force (in N, vertical) against displacement (in m, horizontal) each strip contributes a tall thin rectangle, and the sum of the rectangles approaches the area under the curve. The rule to memorise: for any force that depends on position, the work is the area under the F–x graph, with areas below the axis counted as negative.',
          'A quick special case confirms the rule: for a constant force the “curve” is a horizontal line and the area is a rectangle, F × d, which is exactly W = F d cos θ when the force acts along the motion. For a force that ramps linearly from F₁ to F₂ over a distance d, the area is a trapezium and the work is the average force times distance: W = ½(F₁ + F₂) d.'
        ]
      },
      {
        heading: 'Springs and Hooke’s law',
        body: [
          'An ideal spring pulls back with a force proportional to its extension: F = k x, where k is the spring constant in newtons per metre (a stiffness — a 200 N/m spring needs 200 N to hold it stretched by 1 m) and x is the extension from the natural length. The force you must apply to stretch it slowly grows along the straight line F = k x on the force–extension graph.',
          'The work needed to stretch from 0 to x is the area under that line: a right triangle with base x and height k x. Triangle area = ½ base × height, so W = ½ k x². That work is stored reversibly in the spring as elastic potential energy, and the ideal spring returns every joule when it relaxes. Note the square: twice the stretch costs four times the work, which is why the last centimetre of a chest expander feels so much worse than the first.'
        ]
      },
      {
        heading: 'Loading, unloading and the elastic limit',
        body: [
          'Real springs obey Hooke’s law only up to the elastic limit (or proportional limit). Beyond it the force–extension curve bends over — the material yields, and each extra centimetre costs less force than Hooke’s law predicts. If you release the spring it no longer retraces the loading curve: the unloading line sits below it, and the loop of area between loading and unloading is energy that never came back. It left as heat in the metal.',
          'This loop, called hysteresis, is the signature of a non-ideal (non-conservative) spring. Below the limit the loop collapses to zero width and the spring is effectively a perfect energy store. The interactive experiment demonstrates both regimes: within the limit the shaded triangle and the ½kx² formula agree exactly; past it the curve flattens and the formula — like the spring — stops being trustworthy.'
        ]
      },
      {
        heading: 'A taste of integration',
        body: [
          'Mathematically, summing F(x) Δx over ever smaller strips is exactly what a definite integral does: W = ∫ F dx from the start position to the end position. You do not need calculus notation to use the idea — counting graph squares or splitting the curve into trapeziums gives the same answer to any accuracy you like — but you should recognise the symbol when it appears later.',
          'The area rule also handles forces that change sign along the way. A bouncing ball’s contact force rises, falls and reverses the work’s direction within milliseconds; the net work is still the total signed area. Keep the bookkeeping signed and the graph does the rest.'
        ]
      }
    ],
    workedExample: {
      problem: 'A spring with stiffness k = 200 N/m is stretched slowly from its natural length to x = 0.30 m (within its elastic limit). (a) What force is needed at the end? (b) How much work is done? (c) How much additional work stretches it from 0.30 m to 0.60 m?',
      solution: [
        'Step 1 — final force: F = k x = 200 × 0.30 = 60 N.',
        'Step 2 — work from 0 to 0.30 m: W = ½ k x² = ½ × 200 × (0.30)² = ½ × 200 × 0.09 = 9.0 J.',
        'Step 3 — total work to 0.60 m: W = ½ × 200 × (0.60)² = ½ × 200 × 0.36 = 36 J.',
        'Step 4 — additional work for the second 0.30 m: 36 − 9 = 27 J.',
        'Answer: F = 60 N, W(0→0.30 m) = 9.0 J, and the next 0.30 m costs another 27 J. Reasonableness check: the extra stretch happens against forces between 60 N and 120 N, so roughly 90 N × 0.30 m ≈ 27 J — the average-force shortcut agrees.'
      ]
    },
    keyPoints: [
      'For a variable force, W = area under the F–x graph (signed: below the axis counts negative).',
      'Linear ramp of force: W = ½(F₁ + F₂) d — average force times distance.',
      'Ideal spring: F = k x (Hooke’s law), so W = ½ k x² to stretch it from the natural length.',
      'Elastic energy is stored reversibly: U_s = ½ k x² below the elastic limit.',
      'Past the limit the curve flattens and loading/unloading form a hysteresis loop whose area is heat.',
      'The area rule is the graph form of the integral W = ∫ F dx.'
    ],
    misconceptions: [
      { wrong: 'To stretch a spring 0.30 m with k = 200 N/m I multiply final force by distance: 60 × 0.3 = 18 J.', right: 'That uses the final force for the whole journey. The force starts at zero, so the average is 30 N and the work is 30 × 0.30 = 9 J — the triangular area ½kx².' },
      { wrong: 'The spring stores k x² of energy.', right: 'The stored energy is ½ k x². The missing ½ is exactly the triangle factor, because the force grows from zero to k x rather than acting at full strength throughout.' },
      { wrong: 'A stiffer spring stores less energy because it is harder to stretch.', right: 'At the same extension x, a stiffer spring (larger k) stores more energy: ½kx² grows with k. It is harder to stretch precisely because you are loading more energy into it per metre.' }
    ],
    checks: [
      {
        q: 'A spring with k = 200 N/m is stretched 0.30 m from its natural length (within the elastic limit). The work done is:',
        options: ['30 J', '9.0 J', '18 J', '60 J'],
        answer: 1,
        explain: 'W = ½ k x² = ½ × 200 × 0.09 = 9.0 J. Equivalently the average force ½ × 60 N = 30 N acting over 0.30 m.'
      },
      {
        q: 'A force ramps linearly from 10 N to 50 N while the body moves 4.0 m in the force’s direction. The work done is:',
        options: ['200 J', '40 J', '120 J', '500 J'],
        answer: 2,
        explain: 'Trapezium area: W = ½(10 + 50) × 4.0 = 30 × 4.0 = 120 J. Average force times distance.'
      },
      {
        q: 'Doubling the extension of an ideal spring changes the stored energy by a factor of:',
        options: ['2', '4', '½', 'unchanged'],
        answer: 1,
        explain: 'U = ½ k x² is proportional to x², so twice the extension stores four times the energy — and the final force doubles too.'
      }
    ],
    faq: [
      { q: 'What does the spring constant k really measure?', a: 'Stiffness. k = F/x in N/m: the force needed per metre of extension. A soft pen spring might be 20 N/m; a car suspension spring tens of thousands of N/m. Same formula, different scales.' },
      { q: 'Why does the unloading curve not retrace the loading curve for a real spring?', a: 'Because some energy was converted to heat through internal friction in the material. The gap between the curves is the hysteresis loop, and its area equals the energy lost per cycle — the same physics that warms a repeatedly bent paperclip.' },
      { q: 'Do I need calculus for variable-force problems?', a: 'Not for the shapes in this course. Straight lines give triangles and trapeziums; other curves can be handled by counting squares or splitting into strips. Calculus generalises the same area idea, but the physics is already complete.' }
    ]
  };

  /* 4.3 — Kinetic Energy */
  N.content['kinetic-energy'] = {
    intro: [
      'A loaded truck crawling at walking pace and a mosquito at full buzz can carry comparable momenta, but their energies are wildly different stories. The difference is the square: kinetic energy grows with the speed squared, so fast things hold enormously more energy than slow things of the same momentum. This single fact sets braking distances, crash severity and why “just a bit faster” is never just a bit more dangerous.',
      'This topic derives K = ½ m v² rather than merely stating it. The derivation comes straight from Newton’s second law combined with the third equation of motion, and it reveals kinetic energy as exactly the quantity that work buys: push with a net force through a distance, and ½ m v² is what appears. The interactive experiment below lets you do the pushing and check the account to the joule.'
    ],
    sections: [
      {
        heading: 'Deriving K = ½ m v²',
        body: [
          'Start with a constant net force F on a body of mass m that moves a distance S while speeding up from v₀ to v. Newton’s second law gives F = m a, and the time-free equation of motion gives 2 a S = v² − v₀². Multiply the two together through the acceleration: F S = m a S = ½ m (v² − v₀²) = ½ m v² − ½ m v₀².',
          'The left side is the net work done; the right side is the change of a new quantity. So define the kinetic energy K = ½ m v², and the result reads W_net = K_f − K_i — the work–energy theorem treated in the next topic. The derivation also shows why the ½ must be there: it is the echo of the ½ in 2 a S = v² − v₀², which itself comes from averaging v₀ and v over the acceleration.'
        ]
      },
      {
        heading: 'Reading the formula',
        body: [
          'Kinetic energy is always positive (or zero) because v is squared, and it is zero only when the body is at rest in the chosen frame. Its unit is the joule, matching work — the two quantities are two sides of one transaction. Mass enters linearly: at the same speed, a 1200 kg car carries twice the kinetic energy of a 600 kg kei car, but four times the mass carries four times the energy.',
          'Speed enters squared: doubling the speed multiplies the kinetic energy by four, tripling it by nine. A 1200 kg car at 20 m/s (72 km/h) carries K = ½ × 1200 × 400 = 240 kJ; at 40 m/s it carries 960 kJ. Kinetic energy is also frame-dependent — a passenger walking at 1.5 m/s along a train has more kinetic energy in the ground frame than in the train frame — so always state the frame, which for this course is almost always the ground.'
        ]
      },
      {
        heading: 'The speed-squared rule in practice',
        body: [
          'Because kinetic energy grows as v² and braking force is roughly fixed, stopping distance grows as v² too. A car that stops from 30 km/h in 10 m needs about 40 m from 60 km/h and 160 m from 120 km/h — quadrupling the speed at sixteen times the distance. This is why motorway crash statistics are so unforgiving about modest speed excesses.',
          'The rule also runs backwards, through work: give a body a fixed amount of work and the speed it reaches falls as the mass rises, like 1 over the square root of m. Two hundred forty joules of net work takes a 1200 kg cart from rest to 0.63 m/s but a 300 kg cart to 1.26 m/s. The interactive experiment demonstrates this with a mass selector: same push, different masses, and the speed-squared accounting still balances.'
        ]
      },
      {
        heading: 'Energy units and human scale',
        body: [
          'The joule is small by everyday standards — an apple falling one metre delivers about 1 J — so kilojoules (kJ) and megajoules (MJ) do most daily bookkeeping. A 1200 kg car at city speed carries a few hundred kJ; at motorway speed several MJ; a cup of tea’s worth of heat is about 70 kJ. Food energy is quoted in kilocalories (1 kcal = 4184 J), and electricity in kilowatt-hours (1 kWh = 3.6 MJ) — different accounts, one currency.',
          'A useful habit: before computing, estimate whether the answer should be J, kJ or MJ. An energy six orders of magnitude wrong usually means a speed was entered in km/h instead of m/s — the square then multiplies the error by (3.6)² ≈ 13.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) A net work of 240 J is done on a 1200 kg cart starting from rest. Find its final speed. (b) How much kinetic energy does the same 1200 kg cart carry at 20 m/s?',
      solution: [
        'Step 1 — (a) given: W_net = ΔK = 240 J, m = 1200 kg, v₀ = 0.',
        'Step 2 — apply: ½ m v² = 240, so v² = 2 × 240 / 1200 = 0.40 m²/s².',
        'Step 3 — solve: v = √0.40 = 0.632 m/s.',
        'Step 4 — (b) K = ½ m v² = ½ × 1200 × (20)² = ½ × 1200 × 400 = 240 000 J.',
        'Answer: (a) v ≈ 0.63 m/s; (b) K = 240 kJ. Reasonableness check: 240 J is a tiny push for a tonne — a slow shuffle is right — while 20 m/s is motorway speed, where hundreds of kJ are expected.'
      ]
    },
    keyPoints: [
      'K = ½ m v², in joules — derived from F = ma together with 2aS = v² − v₀².',
      'Kinetic energy is never negative and is frame-dependent; always state the frame (usually the ground).',
      'Mass doubles K at fixed speed; speed doubles K by a factor of four (the speed-squared rule).',
      'At fixed net work, the final speed scales as 1/√m — heavier bodies need more work to reach the same speed.',
      'Braking distance at fixed friction force grows as v², which is the road-safety consequence of the squared energy.',
      '1 kJ = 10³ J, 1 MJ = 10⁶ J; check that speeds are in m/s before squaring.'
    ],
    misconceptions: [
      { wrong: 'Doubling the speed doubles the kinetic energy.', right: 'The square doubles the exponent’s effect: (2v)² = 4v², so the energy quadruples. Tripling the speed gives nine times the energy.' },
      { wrong: 'A heavier object always carries more kinetic energy.', right: 'Only at the same speed. K = ½mv² compares mass and speed² on equal footing: a 50 g bullet at 400 m/s (4 kJ) beats a 2 kg brick at 10 m/s (100 J).' },
      { wrong: 'Kinetic energy can be negative when the object moves backwards.', right: 'The velocity is squared, so direction never enters. Motion to the left has exactly the same kinetic energy as motion to the right at that speed; momentum is the quantity that carries the sign.' }
    ],
    checks: [
      {
        q: 'A 1200 kg car travels at 20 m/s. Its kinetic energy is:',
        options: ['12 kJ', '240 kJ', '24 kJ', '4.8 MJ'],
        answer: 1,
        explain: 'K = ½ × 1200 × (20)² = ½ × 1200 × 400 = 240 000 J = 240 kJ. Square the speed first, then halve the product with mass.'
      },
      {
        q: 'A 240 J net push starts a 1200 kg cart from rest. Its final speed is about:',
        options: ['0.20 m/s', '0.63 m/s', '0.40 m/s', '2.0 m/s'],
        answer: 1,
        explain: 'v = √(2W/m) = √(480/1200) = √0.40 ≈ 0.632 m/s. Note the square root: energy 240 J “buys” surprisingly little speed for a tonne.'
      },
      {
        q: 'If an object’s speed triples, its kinetic energy becomes:',
        options: ['3 times larger', '6 times larger', '9 times larger', 'unchanged'],
        answer: 2,
        explain: 'K ∝ v², and 3² = 9. This is why crash energy grows so steeply with speed — and why speed limits exist.'
      }
    ],
    faq: [
      { q: 'Why does the ½ appear in K = ½mv²?', a: 'It comes from the kinematics of uniform acceleration, where distance relates to the average velocity ½(v₀ + v). Multiplying F = ma through 2aS = v² − v₀² carries that ½ into the energy. It is not a convention you could drop.' },
      { q: 'What is the difference between momentum and kinetic energy?', a: 'Momentum mv is a vector that tracks direction and is conserved in all collisions; kinetic energy ½mv² is a scalar that tracks the capacity to do work and is conserved only in elastic ones. A body can have large momentum and modest energy (freight train at walking pace) or the reverse (bullet).' },
      { q: 'Can kinetic energy be zero while the body accelerates?', a: 'Yes, instantaneously: at the top of a vertical toss the speed is zero, so K = 0, while the acceleration remains g downwards. Energy is an instant-by-instant account, not a guarantee about the next instant.' }
    ]
  };

  /* 4.4 — Work–Energy Theorem */
  N.content['work-energy-theorem'] = {
    intro: [
      'Newton’s second law tells you how forces shape acceleration moment by moment; the work–energy theorem skips all of that and audits only the totals. It says: the net work done on a body equals the change in its kinetic energy. Push a cart with 100 J of work while friction steals 30 J, and the cart ends with exactly 70 J of kinetic energy — no timing, no acceleration, no vectors.',
      'This topic states the theorem, wires gravity and friction into its ledger, and applies it to the classic problem it was born for: how far does a moving body travel before friction stops it? The interactive experiment below runs a push-then-friction track with a live ledger so you can watch net work and ΔK agree to the joule.'
    ],
    sections: [
      {
        heading: 'The theorem and the meaning of “net”',
        body: [
          'The theorem reads W_net = ΔK = ½ m v² − ½ m v₀², where W_net is the signed sum of the work of every force acting. It was derived in the previous topic by multiplying F = ma through the equation of motion, so it is Newton’s second law in energy clothing — no new physics, a new accounting system.',
          'The word net carries the theorem’s whole power. A lifting crane does positive work while gravity does exactly balancing negative work, and a body rising at constant speed has ΔK = 0 — not because no forces worked, but because their works cancelled. Only the imbalance of work changes speed; individual entries in the ledger may be large and still sum to nothing.'
        ]
      },
      {
        heading: 'Gravity and friction in the ledger',
        body: [
          'Gravity near Earth’s surface does work W_g = − m g Δh, where Δh is the change in height: descending (Δh < 0) gives positive work, ascending negative. This entry is path-independent — slide, fall or zigzag between two heights and gravity contributes the same number, a fact that becomes the definition of potential energy in the next topic.',
          'Kinetic friction does W_f = − f d = − μ N d, where d is the total distance slid (not the displacement): friction’s work depends on the length of the path, not just its endpoints. An applied push contributes F d cos θ as usual. Add the entries with their signs and the sum must equal ΔK — the check the lab performs continuously.'
        ]
      },
      {
        heading: 'Stopping distance',
        body: [
          'Braking is the theorem’s showcase. A body moving at speed v has kinetic energy ½ m v²; the friction force μ m g removes energy at the rate μ m g per metre, so it stops after d = v² / (2 μ g). The mass cancels: at the same speed and the same tyre–road coefficient, a loaded truck and a motorcycle need the same stopping distance — road-safety courses build on this identity.',
          'The v on top is squared, so stopping distance grows as the square of speed. Doubling from 30 km/h to 60 km/h quadruples the distance; from 20 m/s with μ = 0.8 on dry asphalt (g = 9.8 m/s²), d = 400 / (2 × 0.8 × 9.8) = 25.5 m. Wet roads (μ ≈ 0.4) double all of these distances.'
        ]
      },
      {
        heading: 'Why the theorem is the tool of choice',
        body: [
          'The theorem connects force-through-distance to speed without ever mentioning time. Kinematics would need the deceleration and the duration; energy bookkeeping needs only the two endpoints. That economy is why engineers audit collisions, slides and launches energetically before touching vectors.',
          'Its limits are the mirror image of its strengths: it cannot tell you when or in which direction something happened, only the energy totals. When the problem asks for time, angle or direction, go back to Newton and kinematics; when it asks “how fast after how far” or “how far before it stops”, the ledger is the shortest route.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 20 kg crate is pushed from rest with 100 J of net-positive applied work along a rough floor; friction does −30 J over the same stretch. (a) Find ΔK and the final speed. (b) The push then stops and the crate slides on with μ = 0.25 (g = 9.8 m/s²). How far does it coast?',
      solution: [
        'Step 1 — (a) ledger: W_net = W_applied + W_friction = 100 − 30 = 70 J, so ΔK = 70 J.',
        'Step 2 — final speed: ½ m v² = 70 → v = √(2 × 70 / 20) = √7 = 2.65 m/s.',
        'Step 3 — (b) coasting: friction force f = μ m g = 0.25 × 20 × 9.8 = 49 N removes the remaining 70 J.',
        'Step 4 — stopping distance: d = K / f = 70 / 49 = 1.43 m. Equivalently d = v²/(2μg) = 7 / (2 × 0.25 × 9.8) = 7 / 4.9 = 1.43 m.',
        'Answer: ΔK = 70 J, v ≈ 2.65 m/s, and the crate coasts about 1.4 m. Reasonableness check: the 70 J divided by a 49 N force must give metres — it does.'
      ]
    },
    keyPoints: [
      'W_net = ΔK = ½mv² − ½mv₀² — the signed work of all forces equals the change in kinetic energy.',
      'Only net work changes speed; balanced positive and negative works give ΔK = 0 (constant-speed motion).',
      'Gravity’s entry is W_g = −mgΔh (path independent); friction’s is W_f = −μNd (path length dependent).',
      'Stopping distance from speed v: d = v²/(2μg), independent of mass, growing as the square of speed.',
      'The theorem skips time entirely: ideal for how-far/how-fast problems, useless for how-long.'
    ],
    misconceptions: [
      { wrong: 'Any force that does work changes the body’s speed.', right: 'Only the net work does. A crane lifting at constant speed does large positive work while gravity does equal negative work; ΔK = 0 and the speed never changes.' },
      { wrong: 'The theorem only holds for constant forces.', right: 'It holds for any forces: variable-force work is the area under the F–x graph, and the total signed area still equals ΔK. Constant-force formulas are just the special case.' },
      { wrong: 'A heavier vehicle needs a longer stopping distance.', right: 'With the same μ and speed, mass cancels: both the kinetic energy (½mv²) and the braking force (μmg) grow in proportion. Aerodynamics and brake limits spoil the ideal identity in reality, but the theorem’s core prediction stands.' }
    ],
    checks: [
      {
        q: 'A net-positive applied work of 100 J is done on a crate while friction does −30 J. The change in kinetic energy is:',
        options: ['130 J', '100 J', '70 J', '30 J'],
        answer: 2,
        explain: 'W_net = 100 + (−30) = 70 J, and the theorem makes ΔK = 70 J exactly. The lab shows this equality holding continuously, not just at the end.'
      },
      {
        q: 'A car brakes from 20 m/s with μ = 0.8 (g = 9.8 m/s²). The stopping distance is about:',
        options: ['12.8 m', '25.5 m', '51.0 m', '5.1 m'],
        answer: 1,
        explain: 'd = v²/(2μg) = 400 / (2 × 0.8 × 9.8) = 400 / 15.68 ≈ 25.5 m. Note the mass never entered.'
      },
      {
        q: 'A box slides at constant speed down a long conveyor. Over any interval, its ΔK is:',
        options: ['positive and growing', 'negative', 'zero, because the net work is zero', 'equal to the friction work'],
        answer: 2,
        explain: 'Constant speed means ΔK = 0, so the works must balance: friction’s negative entry is exactly offset by the positive work of gravity (or the belt). The ledger always sums to ΔK.'
      }
    ],
    faq: [
      { q: 'How is the theorem different from conservation of energy?', a: 'The theorem is completely general — it is Newton’s second law restated — and works with friction and applied forces included. Conservation of mechanical energy is the special case where all the net work can be tucked into a potential-energy term, which needs conservative forces.' },
      { q: 'Why does the friction term use distance slid, not displacement?', a: 'Friction always opposes the instantaneous motion, so every metre of path removes energy μNd worth. Slide 3 m right then 3 m left: displacement zero, but 6 m of friction work — six metres of energy gone.' },
      { q: 'Can I use the theorem when the force changes direction along the path?', a: 'Yes, if you track the signed work piecewise. Split the motion into legs where each force keeps a constant angle with the displacement, compute each leg’s work, and add. The total still equals ΔK.' }
    ]
  };
  /* 4.5 — Conservative & Non-Conservative Forces */
  N.content['conservative-forces'] = {
    intro: [
      'Lend a book to gravity and you get it back. Let a puck slide down a frictionless ramp and it arrives with kinetic energy exactly equal to the height energy it gave up; send it back up and gravity returns every joule, so it reaches its starting height precisely. Lend the same joules to friction and nothing comes back — the energy leaves the mechanical account as heat, and the longer the path you took, the more of it is gone.',
      'This is the dividing line of the whole energy chapter: forces for which round trips cost nothing (conservative) and forces that always charge by the metre (non-conservative). The classification decides when “potential energy” is even meaningful. The interactive experiment below sends a puck around a two-ramp loop with and without friction and audits the round trip to the joule.'
    ],
    sections: [
      {
        heading: 'The round-trip test',
        body: [
          'Take a body from point A to point B and back to A along any route, adding up the work one force does along the whole journey. If the total is always zero, the force is conservative. Gravity passes: going down a metre gravity gives you m g of joules per kilogram, and climbing that metre back takes exactly the same amount away, so the round-trip sum cancels to zero no matter which paths you used.',
          'Friction fails the test spectacularly. Its force always points against the motion, so every leg of every trip contributes negative work: drag a box 5 m out and 5 m back, and friction has taken payment for 10 m. There is no route, however clever, on which friction returns what it took. That asymmetry — not the size of the force — is what makes it non-conservative.'
        ]
      },
      {
        heading: 'Path independence',
        body: [
          'The round-trip test has an equivalent, often more useful form: a force is conservative exactly when its work between two fixed points A and B is the same on every path connecting them. Slide a puck from a shelf to the floor down a steep ramp, a shallow ramp, or a frictionless corkscrew — gravity’s work is −mgΔh = +mgh in every case, because only the height change enters.',
          'The classification for this course: gravity (near Earth or universal), the ideal spring force, and the electrostatic force are conservative. Kinetic friction, air drag and the pushing of a motor or a hand are not. The last two are not failings of nature — they simply transfer energy in a way that depends on the route, so they cannot be pre-paid into a store.'
        ]
      },
      {
        heading: 'Why potential energy demands a conservative force',
        body: [
          'Potential energy is a promise: energy banked now, retrievable later, in full. The banking rule is ΔU = −W_c, the work the conservative force does comes out of (or goes into) the store. This only makes sense if W_c between two configurations is a single well-defined number — which is exactly path independence. If the work depended on the route, asking “how much energy is stored with the puck at height h?” would have no answer, because the deposit would depend on how it got there.',
          'That is why there is no “friction potential energy”. You can compute the work friction did on a particular trip, but you cannot write a function of position whose changes give that work, because two different routes between the same endpoints would claim different stores. Potential energy exists only where the force is conservative — the definition is not a preference but a logical requirement.'
        ]
      },
      {
        heading: 'Auditing a loop with friction present',
        body: [
          'When both kinds of force act, keep two columns. The conservative column (gravity, springs) nets to zero around any closed loop. The non-conservative column accumulates: with constant kinetic friction f, the loss around a round trip is W_f = −f × (total path length) — proportional to metres travelled, not to displacement.',
          'A puck that leaves height h with speed v₀ and loops back to its start therefore returns with kinetic energy ½mv₀² minus f times the loop length: slower, never faster, and if the loop is long enough it stops partway. The honest energy statement is (K + U)_final = (K + U)_start − f·L_total, the form used for every real slide, sledge run and bearing in engineering.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 10 kg crate is dragged 5.0 m across a floor and then 5.0 m back to its start, along the same line. The coefficient of kinetic friction is 0.20 (g = 9.8 m/s²). Compare the round-trip work done by (a) gravity, (b) friction, and (c) state the returning speed if the crate had 250 J of kinetic energy at the farthest point.',
      solution: [
        'Step 1 — (a) gravity: the floor is level, so gravity is perpendicular to every displacement: W_g = 0 J (and it would also be 0 over any round trip, since heights match).',
        'Step 2 — (b) friction force: f = μ m g = 0.20 × 10 × 9.8 = 19.6 N, opposing the motion on both legs.',
        'Step 3 — friction’s work: W_f = −f × (total path) = −19.6 × (5.0 + 5.0) = −196 J.',
        'Step 4 — (c) energy audit on the return: K_return = 250 − 19.6 × 5.0 = 250 − 98 = 152 J.',
        'Answer: W_g = 0 J, W_f = −196 J, and the crate arrives back with K = 152 J (v = √(2 × 152 / 10) = 5.5 m/s). Reasonableness check: friction charged by the metre, so the return leg alone cost about 98 J.'
      ]
    },
    keyPoints: [
      'Conservative test: the work around any closed loop is zero ⇔ the work between two points is path-independent.',
      'Gravity, ideal springs and electrostatic forces are conservative; friction, drag and applied pushes are not.',
      'Potential energy can be defined only for conservative forces: ΔU = −W_c requires a single path-independent value.',
      'Gravity’s work depends only on Δh: W_g = −mgΔh, on any route.',
      'Friction’s round trip costs W_f = −f × (total path length) — it charges by the metre, always negatively.',
      'With friction, (K + U) decreases by exactly the friction loss around any loop.'
    ],
    misconceptions: [
      { wrong: 'Friction destroys energy, so energy conservation fails.', right: 'Friction converts mechanical energy into thermal energy; total energy is conserved. What fails is conservation of mechanical energy alone — the heat must be added to the audit.' },
      { wrong: 'Gravity is conservative only when things fall straight down.', right: 'Gravity is conservative on every path: its work is −mgΔh whether the body falls, slides or zigzags. That is precisely what path independence means.' },
      { wrong: 'The normal force is always zero-work, so it is conservative.', right: 'Zero work on a particular motion does not make a force conservative. The normal force from a stationary ramp does no work, but the normal force from a moving escalator or a hand does positive work — it is a contact constraint, not an energy store with a potential.' }
    ],
    checks: [
      {
        q: 'A puck slides without friction down ramp 1 and back up ramp 2 to its exact starting point. The total work done by gravity over the round trip is:',
        options: ['+mgh', '−mgh', '0 J', 'it depends on which ramps'],
        answer: 2,
        explain: 'Descending gives +mgh and climbing back takes −mgh: the sum is zero on any closed loop. That is the round-trip signature of a conservative force.'
      },
      {
        q: 'Which of these forces is non-conservative?',
        options: ['The force of an ideal spring', 'Gravity near Earth’s surface', 'Kinetic friction', 'The electrostatic force'],
        answer: 2,
        explain: 'Friction’s work grows with the total distance slid and is always negative — no round trip can cancel it. The other three depend only on configuration, so loops return zero net work.'
      },
      {
        q: 'With friction present, a puck that loops from A back to A returns with:',
        options: ['the same kinetic energy it left with', 'less kinetic energy, by f × (path length)', 'more kinetic energy', 'zero kinetic energy always'],
        answer: 1,
        explain: 'Gravity nets zero around the loop, so only friction changes the account: K_return = K_leave − f·L. It may stop early if the loop is long enough, but it can never gain energy.'
      }
    ],
    faq: [
      { q: 'Is air drag conservative?', a: 'No. Like friction, drag always opposes the motion, so its work is negative on every metre of every path — round trips always lose. Drag is further complicated because its size depends on speed, but the sign of its bookkeeping is what disqualifies it.' },
      { q: 'Are real springs conservative?', a: 'Almost, below their elastic limit: loading and unloading retrace the same line and loops cost nothing. Past the limit, hysteresis appears and a loading–unloading cycle leaves heat behind — the real spring becomes slightly non-conservative.' },
      { q: 'Why do we care so much about this classification?', a: 'Because it decides which problems can be solved in one line. If only conservative forces work, K + U is constant and the whole path collapses to two heights; if friction is present, you must additionally know how far the body slid.' }
    ]
  };

  /* 4.6 — Gravitational Potential Energy */
  N.content['gravitational-pe'] = {
    intro: [
      'For a book on a shelf, a climber on a cliff and a lift in a building, m g h is all the gravitational bookkeeping you need. But m g h quietly assumes g never changes — and g weakens as you leave the Earth. By one Earth radius up, g has fallen to a quarter of its surface value, and the formula built on constant g is no longer trustworthy. Satellites, probes and planetary science need the exact expression.',
      'This topic builds both versions of gravitational potential energy and reconciles them. The absolute form U = −GMm/r comes with a strange convention — zero at infinity, negative everywhere else — that turns out to make orbital bookkeeping beautifully simple. The interactive experiment below lifts a mass on a radial line from the surface to several Earth radii and shows mgh and −GMm/r agreeing near the ground and parting ways higher up.'
    ],
    sections: [
      {
        heading: 'Near Earth: U = m g h',
        body: [
          'Near the surface, gravity is close enough to constant that its work depends only on the change in height: W_g = −m g Δh, where Δh is the final height minus the initial height. Define the change in gravitational potential energy as ΔU = −W_g = m g Δh and you have the workhorse formula of this chapter. A 5 kg mass raised 20 m in g = 9.8 m/s² gains ΔU = 5 × 9.8 × 20 = 980 J — energy that is fully refundable if the mass descends.',
          'The reference level is yours to choose, because only differences ever enter a calculation. Set U = 0 at the floor, the tabletop or sea level; the physics is identical as long as one problem uses one convention. What m g h cannot do is survive large height changes, since it was derived by treating g as a constant — and g varies as 1/r².'
        ]
      },
      {
        heading: 'The absolute convention: U = −GMm/r',
        body: [
          'Newtonian gravity gives the exact potential energy of two masses M (Earth) and m separated by centre-to-centre distance r as U = −G M m / r, where G = 6.674 × 10⁻¹¹ N·m²/kg². The convention fixes U = 0 at infinite separation, which forces U to be negative at every finite distance: you would have to add energy to pull the pair completely apart and reach the zero line.',
          'The minus sign is not decoration — it encodes binding. A satellite with total energy E = K + U < 0 cannot escape (it is bound to Earth); E = 0 is the knife-edge of escape; E > 0 means the body is unbound and will leave even from rest at that distance. For a 1 kg mass at Earth’s surface (GM = 3.986 × 10¹⁴ m³/s², R = 6.371 × 10⁶ m), U = −GMm/R = −6.25 × 10⁷ J: fifty million joules of binding per kilogram, which is exactly the energy escape demands.'
        ]
      },
      {
        heading: 'Reconciling the two formulas',
        body: [
          'The exact change in potential energy between r₁ and r₂ is ΔU = GMm(1/r₁ − 1/r₂), positive when r₂ > r₁. Let r₂ = R + h with h small compared to R and expand: 1/R − 1/(R + h) ≈ h/R², so ΔU ≈ (GM/R²) m h = m g h, where g = GM/R² is the local surface gravity. The everyday formula is the first term of the exact one — that is the reconciliation.',
          'The approximation fails gracefully but surely. At h = R (one radius up), the exact lift from R to 2R costs ΔU = GMm/2R, while m g h with surface g claims GMm/R — twice too much, because g along the climb averages far less than its surface value. At h = 20 m the two versions differ by three parts in a million; at h = 20 000 m by a third of a percent; near one radius, they disagree by factors. Choose the tool by the altitude.'
        ]
      },
      {
        heading: 'Escape energy and the shape of U(r)',
        body: [
          'The curve of U against r rises from −GMm/R at the surface toward zero at infinity, steeply at first and flattening as it climbs. The energy to move a mass m from the surface to infinity is GMm/R, the full depth of the potential well. This “binding energy” previews the next topic: launch a body fast enough that its kinetic energy equals this depth and it never comes back.',
          'A useful mental picture: the Earth sits in a gravity well whose walls are the U(r) curve. Everyday life happens in a scratch on the wall 6.4 × 10⁶ m deep where the wall happens to look straight (mgh); satellites and probes swim on the curve itself. Every diagram of an orbital manoeuvre is a drawing of motion along this energy landscape.'
        ]
      }
    ],
    workedExample: {
      problem: 'Use GM = 3.986 × 10¹⁴ m³/s², R = 6.371 × 10⁶ m, g = 9.8 m/s². (a) A 5 kg mass is lifted 20 m near the surface; find ΔU from mgh. (b) Find U for 1 kg at the surface using U = −GMm/r. (c) Lift 1 kg from R to 2R: find the exact ΔU and compare with the mgh estimate using surface g.',
      solution: [
        'Step 1 — (a) ΔU = m g h = 5 × 9.8 × 20 = 980 J.',
        'Step 2 — (b) U = −GMm/R = −3.986 × 10¹⁴ / 6.371 × 10⁶ = −6.25 × 10⁷ J for m = 1 kg.',
        'Step 3 — (c) exact: ΔU = GMm(1/R − 1/2R) = GMm/2R = 3.986 × 10¹⁴ / (2 × 6.371 × 10⁶) = 3.13 × 10⁷ J.',
        'Step 4 — comparison: mgh with h = R claims m g R = 9.8 × 6.371 × 10⁶ = 6.24 × 10⁷ J — about twice the exact value.',
        'Answer: (a) 980 J; (b) U ≈ −6.25 × 10⁷ J; (c) exact ΔU ≈ 3.13 × 10⁷ J, and mgh overestimates by a factor of 2 at that altitude. Reasonableness check: 20 m is 3 parts in a million of R, so (a) needed no correction.'
      ]
    },
    keyPoints: [
      'Near Earth: ΔU = m g Δh, valid while h ≪ R; the reference level is arbitrary because only differences matter.',
      'Absolute form: U = −GMm/r, with U = 0 at infinite separation and U < 0 at every finite r.',
      'The minus sign means bound: E = K + U < 0 keeps a body tied to the planet; escape needs E ≥ 0.',
      'Exact change: ΔU = GMm(1/r₁ − 1/r₂), which reduces to mgh for h ≪ R.',
      'At h = R the mgh estimate is twice the exact lift cost — the approximation fails long before orbital altitudes.',
      'g itself falls as GM/r²: 9.8 m/s² at the surface, 2.45 m/s² at 2R, and toward zero far away.'
    ],
    misconceptions: [
      { wrong: 'Energy cannot be negative, so U = −GMm/r must be wrong.', right: 'The sign is a consequence of choosing U = 0 at infinity — a convention. Only changes in U are measured, and those come out with the expected signs; the negative values simply flag bound systems.' },
      { wrong: 'The potential energy at the surface is really zero because mgh = 0 there.', right: 'With the zero-at-infinity convention it is −6.25 × 10⁷ J per kilogram. You may shift the zero anywhere for convenience, but then the formula is no longer −GMm/r — conventions and formulas travel together.' },
      { wrong: 'mgh works for satellites because they are “near” Earth.', right: 'At 400 km altitude the mgh error is about 6% — often acceptable — but at one Earth radius it is a factor of 2. “Near” means h ≪ R = 6371 km, and the tolerance of your problem decides how small that must be.' }
    ],
    checks: [
      {
        q: 'A 5 kg mass is lifted 20 m near Earth’s surface (g = 9.8 m/s²). The gain in gravitational potential energy is:',
        options: ['98 J', '980 J', '196 J', '9.8 J'],
        answer: 1,
        explain: 'ΔU = mgh = 5 × 9.8 × 20 = 980 J. The absolute-formula route gives the same to one part in a million at this tiny altitude.'
      },
      {
        q: 'Using U = −GMm/r with zero at infinity, the potential energy of a 1 kg mass at Earth’s surface is about:',
        options: ['+6.25 × 10⁷ J', '0 J', '−6.25 × 10⁷ J', '−9.8 J'],
        answer: 2,
        explain: 'U = −GMm/R = −3.986 × 10¹⁴ / 6.371 × 10⁶ ≈ −6.25 × 10⁷ J. Negative because energy must be supplied to reach the zero line at infinity.'
      },
      {
        q: 'You lift 1 kg from distance R to 2R from Earth’s centre. Compared with the exact ΔU, the estimate mgh using surface g is:',
        options: ['nearly equal', 'about half', 'about twice too large', 'exactly equal'],
        answer: 2,
        explain: 'Exact: GMm/2R ≈ 3.13 × 10⁷ J. The mgh estimate claims mgR ≈ 6.24 × 10⁷ J — double — because g weakens along the climb, which mgh ignores.'
      }
    ],
    faq: [
      { q: 'Why choose zero at infinity of all places?', a: 'Because it is the only distance every problem shares. Zero at the surface works for one planet but breaks for comparisons between orbits, planets or escape problems; the infinity convention gives one universal formula, U = −GMm/r, at the price of negative values.' },
      { q: 'Does mgh apply on the Moon or Mars?', a: 'Yes — with the local g (1.62 m/s² on the Moon, 3.71 m/s² on Mars) and for heights small compared with that body’s radius. The absolute form GMm/r is the same law everywhere; only the constants change.' },
      { q: 'Where does the “missing” energy go when mgh overestimates a big climb?', a: 'Nowhere — mgh was never valid there. The true work is the exact ΔU; the formula m g h simply assumed a constant g that does not exist over large altitude changes.' }
    ]
  };

  /* 4.7 — Escape Velocity */
  N.content['escape-velocity'] = {
    intro: [
      'Throw a ball up and gravity reclaims it. Fire a rocket fast enough and gravity never quite finishes the job: the rocket slows forever yet reaches any distance you name. The boundary between those fates is the escape velocity — the minimum launch speed that carries a body out of a planet’s gravity well with zero speed to spare.',
      'For Earth the number is about 11.19 km/s, roughly 40 000 km/h. Remarkably it does not depend on the mass of the escaping object, and — in the idealized vacuum-and-lone-planet model — not on the direction of launch either. This topic derives the formula from energy conservation, computes it for Earth, the Moon and Jupiter, and explains the honest fine print behind the famous number.'
    ],
    sections: [
      {
        heading: 'Deriving v_esc from energy conservation',
        body: [
          'Consider a mass m launched from the surface of a planet of mass M and radius R, with no air and no other bodies. Its total mechanical energy is E = ½ m v² − G M m / r. Escape means reaching r → ∞ with at least zero speed; at infinity both the potential energy (by convention) and the kinetic energy are then zero, so E = 0 is the threshold case.',
          'Setting the launch energy equal to this threshold: ½ m v_esc² − GMm/R = 0, which gives v_esc = √(2GM/R). Written with surface gravity g = GM/R², it is v_esc = √(2gR). The launched mass m cancels completely — a coin and a cargo ship need the same speed. For Earth, √(2 × 3.986 × 10¹⁴ / 6.371 × 10⁶) = 11 186 m/s ≈ 11.19 km/s.'
        ]
      },
      {
        heading: 'Numbers that matter',
        body: [
          'The Moon, with GM = 4.90 × 10¹² m³/s² and R = 1.737 × 10⁶ m, has v_esc = √(2 × 4.90 × 10¹² / 1.737 × 10⁶) ≈ 2.38 km/s — one twenty-first of Earth’s. That is why the Apollo lunar module could ascend on a small engine while Earth launches need monster rockets, and it is why the Moon keeps no atmosphere: at that escape speed, warm light gas molecules leak away over geological time.',
          'Jupiter demands √(2 × 1.267 × 10¹⁷ / 7.149 × 10⁷) ≈ 59.5 km/s, which is why the giant planets are hydrogen-rich while small worlds are not. Escape speed grows with a body’s mass and shrinks with radius only as a square root, so compact heavy worlds are the hardest to leave — a neutron star’s escape speed is a healthy fraction of the speed of light.'
        ]
      },
      {
        heading: 'The √2 connection to circular orbits',
        body: [
          'A circular orbit just above the surface needs speed v_circ = √(GM/R). Compare with v_esc = √(2GM/R) and you find v_esc = √2 × v_circ — escape is exactly 1.414 times circular speed. For Earth’s surface values: v_circ ≈ 7.91 km/s, v_esc ≈ 11.19 km/s.',
          'This factor is why orbit is cheaper than escape. Going from low Earth orbit (about 7.8 km/s at real altitudes) to an interplanetary trajectory costs only about 41% more speed — but because kinetic energy grows as v², it costs twice the energy per kilogram. Energy thinking, not speed thinking, is what mission planners use.'
        ]
      },
      {
        heading: 'What the number honestly ignores',
        body: [
          'The textbook 11.19 km/s is an idealization in three ways. First, air: at such speeds atmospheric drag and heating would destroy a naive launch, so real rockets rise slowly through the thick air and gain speed later — the ballistic figure is a bookkeeping threshold, not a flight plan. Second, Earth’s rotation gives a free boost of up to 0.465 km/s at the equator, which is why launch sites cluster near the equator and fire east. Third, other bodies (the Sun’s field dominates beyond a few million km) slightly redraw the boundary.',
          'One more subtlety: because energy is a scalar, the escape threshold does not care about direction — any launch angle that misses the planet works, which is why the requirement is properly called escape speed. And it is the speed for an unpowered, single-impulse departure: a craft with continuous thrust can crawl out of the well at any speed, paying the same total energy GMm/R over a longer time. The interactive experiment below integrates the true inverse-square gravity numerically so you can probe the threshold yourself.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) Compute Earth’s escape speed using GM = 3.986 × 10¹⁴ m³/s² and R = 6.371 × 10⁶ m. (b) Compute the Moon’s with GM = 4.90 × 10¹² m³/s² and R = 1.737 × 10⁶ m. (c) Show that Earth’s value equals √2 times the surface circular-orbit speed.',
      solution: [
        'Step 1 — (a) Earth: 2GM/R = 2 × 3.986 × 10¹⁴ / 6.371 × 10⁶ = 1.251 × 10⁸ m²/s².',
        'Step 2 — take the root: v_esc = √(1.251 × 10⁸) = 1.119 × 10⁴ m/s ≈ 11.19 km/s.',
        'Step 3 — (b) Moon: 2GM/R = 2 × 4.90 × 10¹² / 1.737 × 10⁶ = 5.64 × 10⁶ m²/s², so v_esc = √(5.64 × 10⁶) ≈ 2 375 m/s ≈ 2.38 km/s.',
        'Step 4 — (c) circular speed at the surface: v_circ = √(GM/R) = √(6.256 × 10⁷) = 7 910 m/s, and 7 910 × 1.414 = 11 186 m/s ✓.',
        'Answer: Earth ≈ 11.19 km/s, Moon ≈ 2.38 km/s, and v_esc = √2 · v_circ as derived. Reasonableness check: the Moon is lighter and smaller; both effects lower its escape speed far below Earth’s.'
      ]
    },
    keyPoints: [
      'Escape speed: v_esc = √(2GM/R) = √(2gR), found by setting total energy E = ½mv² − GMm/R to zero.',
      'Earth: ≈ 11.19 km/s; Moon: ≈ 2.38 km/s; Jupiter: ≈ 59.5 km/s — small worlds lose their atmospheres, giants keep theirs.',
      'The escaping mass cancels: every object needs the same speed from the same planet.',
      'v_esc = √2 × v_circular: escaping costs exactly twice the energy of orbiting at the same radius.',
      'Escape is a speed, not a direction: energy is a scalar, so any launch angle that clears the planet works.',
      'The textbook number idealizes away air drag, planetary rotation and other bodies — real missions account for all three.'
    ],
    misconceptions: [
      { wrong: 'You must launch straight up to escape.', right: 'Energy is a scalar; the threshold ½mv² ≥ GMm/R does not mention direction. Any angle that misses the planet escapes at the same speed — straight up is merely the geometry that avoids hitting the ground.' },
      { wrong: 'A rocket must exceed 11.19 km/s to reach space.', right: 'It must exceed it only for an unpowered, single-impulse escape to infinity. Rockets with continuous thrust reach orbit and beyond at lower instantaneous speeds; 11.19 km/s is the ballistic energy threshold, not a legal speed limit.' },
      { wrong: 'At escape speed the rocket stops feeling Earth’s gravity.', right: 'Gravity never switches off — it falls as 1/r² but stays finite forever. Escape means the rocket’s speed is always sufficient to keep pulling away, slowing toward but never reaching zero.' }
    ],
    checks: [
      {
        q: 'Earth’s escape speed is closest to:',
        options: ['7.91 km/s', '11.19 km/s', '2.38 km/s', '59.5 km/s'],
        answer: 1,
        explain: 'v_esc = √(2GM/R) = √(2 × 3.986 × 10¹⁴ / 6.371 × 10⁶) ≈ 11 186 m/s ≈ 11.19 km/s. The 7.91 km/s option is the surface circular-orbit speed.'
      },
      {
        q: 'If a planet’s circular-orbit speed at its surface is v, its escape speed is:',
        options: ['v', '2v', '√2 · v', 'v/√2'],
        answer: 2,
        explain: 'v_esc = √(2GM/R) = √2 × √(GM/R) = √2 · v. Escape needs twice the energy per kilogram of orbiting, which is only a 41% speed increase because energy goes as v².'
      },
      {
        q: 'Doubling the mass of the escaping projectile changes the required escape speed by:',
        options: ['a factor of 2', 'a factor of ½', '√2', 'nothing at all'],
        answer: 3,
        explain: 'The mass m cancels in ½mv² = GMm/R. A coin and a space station need the same launch speed from the same planet — only the energy bill differs.'
      }
    ],
    faq: [
      { q: 'Why does the Moon have no atmosphere if it has gravity?', a: 'It has gravity, but its escape speed is only 2.38 km/s. Gas molecules at lunar surface temperatures have thermal speeds that are a meaningful fraction of that for light gases, so over billions of years they leak away. Massive Jupiter (59.5 km/s) holds even hydrogen.' },
      { q: 'Is 11.19 km/s exact?', a: 'It follows from whatever GM and R you adopt. With GM = 3.986 × 10¹⁴ m³/s² and R = 6.371 × 10⁶ m you get 11 186 m/s; other standard constants shift the third digit. The physics — √(2GM/R) — is exact for the idealized model.' },
      { q: 'What happens if you launch at exactly the escape speed?', a: 'You coast outward, slowing forever and approaching zero speed as r → ∞. It is the knife-edge case with exactly zero total energy; any hair less and you fall back, any hair more and you arrive with speed to spare.' }
    ]
  };
  /* 4.8 — Conservation of Mechanical Energy */
  N.content['energy-conservation'] = {
    intro: [
      'A roller coaster is dragged slowly up its first hill and then released into a ride that is one long spending spree: every metre of height is traded for speed, and every climb is paid for out of speed banked earlier. The engineer’s whole design problem is that the first hill is the ride’s entire energy budget — no later point can exceed it (on a frictionless idealization).',
      'That is conservation of mechanical energy: while only conservative forces (gravity, ideal springs) do work, the sum K + U never changes. The principle turns multi-stage motion problems into single-line accounting between two instants. This topic states it precisely, applies it to drops, slides and swings, and shows what to do when friction takes its cut.'
    ],
    sections: [
      {
        heading: 'The statement and its condition',
        body: [
          'When the net work of non-conservative forces is zero, mechanical energy is constant: ½ m v₀² + m g h₀ = ½ m v² + m g h. The reference level for h is yours to choose — the ground, the table top, the lowest point of the swing — because only differences survive the subtraction between the two instants.',
          'The condition deserves respect. Gravity may work freely (it is conservative — its work is already inside U); the normal force may act provided it does no work (as on a fixed frictionless track); but any friction, drag, motor push or hand toss breaks the conservation and must be booked separately. In exchanges, “energy is conserved” always means the total including heat; “mechanical energy is conserved” is the stronger, conditional claim used here.'
        ]
      },
      {
        heading: 'One-line solves: drops, slides and swings',
        body: [
          'A body released from height h arrives at the reference level with v = √(2 g h), whatever path it took: straight fall, frictionless ramp, curved chute or swing on a light rope. Set v₀ = 0 and h₀ = h at the start, v at h = 0 at the end, and the equation solves itself. From 20 m (g = 9.81 m/s²), v = √(2 × 9.81 × 20) = 19.8 m/s — the number the Work & Energy Lab confirms bar by bar.',
          'The same bookkeeping runs time-reversed and at intermediate heights: at half the drop, the kinetic energy is exactly half the initial potential energy. A pendulum released from 15° swings to 15° on the other side with the same speed at the bottom every pass, and a bead on a frictionless loop-the-loop needs only h ≥ 2.5 r at the release point to keep contact around the top — every such classic is one energy equation, not a page of dynamics.'
        ]
      },
      {
        heading: 'When friction takes a share',
        body: [
          'Add friction and the honest statement becomes K₀ + U₀ − f·d = K + U, where d is the total distance slid along the surfaces. The energy is not destroyed — it has moved into the thermal account — so the full audit K₀ + U₀ = K + U + E_diss with E_diss = f·d is still a conservation statement, just not of mechanical energy alone.',
          'A 2 kg block sliding from rest down a 10 m ramp angled at 30° (a 20 m slope) with μ = 0.10 illustrates the arithmetic. It starts with U₀ = 2 × 9.8 × 10 = 196 J; friction removes μ m g cos 30° × 20 = 0.10 × 2 × 9.8 × 0.866 × 20 ≈ 34 J; so it arrives with K ≈ 162 J, giving v = √(2 × 162 / 2) ≈ 12.7 m/s instead of the frictionless 14.0 m/s. Notice that the mass appears in both the potential energy and the friction loss — heavier blocks arrive at the same speed, a fact worth testing in the lab.'
        ]
      },
      {
        heading: 'Energy chains in real machines',
        body: [
          'The conservation habit scales up. A pumped-storage plant buys energy by pumping water uphill and sells it back through turbines at 70–85% round-trip efficiency; a flywheel stores ½ I ω² and returns it through a motor-generator; a trampoline athlete trades elastic energy for height on every bounce. In each case the analysis is the same audit — track the accounts, apply the known transfers, and require the books to balance.',
          'The lab below is the pure case: drop or launch a mass with gravity as the only worker and watch the KE and PE bars trade while their sum holds a straight line on the graph. Then revisit it after the dissipation topic and you will read the same graph as the special case where the thermal bar simply has nothing in it.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 2 kg block slides from rest down a frictionless ramp of height 10 m, then along a level floor where friction (μ = 0.15) brings it to rest. Use g = 9.8 m/s². Find (a) the speed at the bottom of the ramp, (b) the kinetic energy there, and (c) how far along the floor it slides.',
      solution: [
        'Step 1 — (a) conservation on the ramp: m g h = ½ m v² → v = √(2 g h) = √(2 × 9.8 × 10) = √196 = 14.0 m/s.',
        'Step 2 — (b) K at the bottom equals the initial PE: K = m g h = 2 × 9.8 × 10 = 196 J (check: ½ × 2 × 14.0² = 196 J ✓).',
        'Step 3 — (c) friction force on the level floor: f = μ m g = 0.15 × 2 × 9.8 = 2.94 N.',
        'Step 4 — the floor audit: K = f d → d = 196 / 2.94 = 66.7 m.',
        'Answer: v = 14.0 m/s, K = 196 J, d ≈ 66.7 m. Reasonableness check: 196 J divided by a force of about 3 N must give a long slide — tens of metres is right.'
      ]
    },
    keyPoints: [
      'With only conservative forces working: ½mv₀² + mgh₀ = ½mv² + mgh — mechanical energy is constant.',
      'Drop speed from height h: v = √(2gh), independent of mass and of the shape of the frictionless path.',
      'The reference level for h is arbitrary; pick one per problem and keep it.',
      'The normal force may act but must do no work (fixed frictionless surfaces qualify).',
      'With friction: K₀ + U₀ = K + U + E_diss, with E_diss = f·d — mechanical energy alone is not conserved.',
      'Heavier bodies on the same friction-affected path arrive at the same speed: mass cancels on both sides of the audit.'
    ],
    misconceptions: [
      { wrong: 'Energy is always conserved, so the pendulum should swing forever.', right: 'Total energy is conserved, but air drag and pivot friction steadily transfer mechanical energy to heat and sound. The mechanical account drains even though the universal account balances.' },
      { wrong: 'A heavier object released from the same height arrives faster.', right: 'In the idealized drop, m g h = ½ m v² — the mass cancels and v = √(2gh) for everything. With friction present the cancellation survives (both sides scale with m), so arrival speed is still mass-independent.' },
      { wrong: 'Kinetic energy can exceed the initial potential energy if the track is steep.', right: 'With no pushes, K can never exceed the U that was released — the steepness only sets how quickly the trade happens, not the exchange rate.' }
    ],
    checks: [
      {
        q: 'A stone is released from 20 m with no initial speed (g = 9.81 m/s², no air). Its speed at the ground is about:',
        options: ['19.8 m/s', '14.0 m/s', '39.2 m/s', 'it depends on the mass'],
        answer: 0,
        explain: 'v = √(2gh) = √(2 × 9.81 × 20) = √392.4 ≈ 19.8 m/s. The mass cancels and the drop path — straight, ramped or curved — does not matter.'
      },
      {
        q: 'Mechanical energy is conserved only if:',
        options: ['no forces act at all', 'the net work of non-conservative forces is zero', 'the body moves slowly', 'the path is a straight line'],
        answer: 1,
        explain: 'Gravity and ideal springs may work freely (their work is stored as U); the normal force may act if it does no work. What breaks conservation is non-conservative work: friction, drag, motors.'
      },
      {
        q: 'A block slides down a ramp with friction. At the bottom its kinetic energy is:',
        options: ['equal to mgh', 'less than mgh by f·d', 'greater than mgh', 'zero'],
        answer: 1,
        explain: 'The audit reads mgh = ½mv² + f·d, so K = mgh − f·d. The missing joules are in the thermal account — they did not vanish.'
      }
    ],
    faq: [
      { q: 'Why does a real pendulum eventually stop?', a: 'Air drag and friction at the pivot do negative work on every swing, converting mechanical energy to heat and sound. Energy conservation still holds universally; only the mechanical part drains.' },
      { q: 'Can I use energy conservation on a loop-the-loop?', a: 'Yes — the normal force from a fixed track does no work, so K + U is constant. At the top of the loop, requiring N ≥ 0 supplies the extra condition (v² ≥ g r) that pure energy bookkeeping cannot know about.' },
      { q: 'Does the conservation principle apply with springs?', a: 'Yes: include the spring’s elastic potential energy ½kx² in U. A mass oscillating on an ideal spring trades K and ½kx² exactly as a pendulum trades K and mgh.' }
    ]
  };

  /* 4.9 — Energy Dissipation & Resistive Forces */
  N.content['energy-dissipation'] = {
    intro: [
      'Grab a rope and lower yourself quickly down a wall, and the rope warms in your hands. Brake hard from speed and the discs glow. Watch a meteor and you see dissipation written across the sky: tens of kilometres of air doing negative work, converting a rock’s kinetic energy into light, heat and ionized gas. Wherever motion is checked, energy is not destroyed — it is transferred into forms that are hard to get back.',
      'This topic makes that transfer a bookkeeping line. Dissipated energy is exactly the work of resistive forces: E_diss = f·d for friction, and the time integral of drag force times velocity for air resistance. The audit K₀ + U₀ = K + U + E_diss always balances, and its most elegant consequence is terminal velocity — the speed at which drag drains energy exactly as fast as gravity supplies it.'
    ],
    sections: [
      {
        heading: 'The dissipation ledger',
        body: [
          'Friction acting over a sliding distance d removes mechanical energy E_diss = f d = μ N d, all of it converted to thermal energy in the two surfaces (and a little to sound and wear). Unlike gravity’s work, this entry depends on the length of the path — doubling the slide doubles the heat — which is the non-conservative signature met in the classification topic.',
          'The full audit for any motion is K₀ + U₀ = K + U + E_diss: the energy a body starts with equals what it still has mechanically plus what resistive forces have converted. Nothing is missing and nothing is mysterious; “lost” energy is energy that left the account you were watching. In the interactive experiment below, the same ball runs a track whose friction you control, and a third bar — thermal — grows exactly as the mechanical bars shrink.'
        ]
      },
      {
        heading: 'Drag and terminal velocity',
        body: [
          'Air resistance grows with speed — roughly as v for slow, viscous motion and as v² for everyday speeds. As a falling body accelerates, the drag force climbs until it balances the weight; from then on the acceleration is zero and the speed holds at the terminal velocity. A skydiver’s typical value is around 55 m/s belly-down; a raindrop’s is a few metres per second; a ping-pong ball manages barely 9 m/s.',
          'Terminal velocity is an energy steady state, not a force oddity. At speed v_term, gravity delivers energy at the rate m g v_term (power P = F v), and drag removes it at exactly the same rate — the flows match, the accounts balance, and nothing accumulates. In the lab’s drop mode you can watch the drag force approach the weight line while the KE bar flattens: accumulation has stopped because inflow equals outflow.'
        ]
      },
      {
        heading: 'Where the heat actually goes',
        body: [
          'Dissipated energy raises temperature according to Q = m c ΔT, where c is the specific heat capacity (about 900 J/(kg·K) for aluminium, 380 for copper, 4 186 for water). The reason sliding blocks do not visibly glow is that joules are small and heat capacities large: the 98 J dissipated by a 2 kg block sliding to rest would warm the block itself by only about 0.1 K, and in reality it is shared with the floor and the air.',
          'Scale up the energy and the same physics becomes dramatic. Aircraft brakes on a rejected takeoff absorb tens of megajoules and reach hundreds of degrees; a spacecraft re-entering at 7.8 km/s carries about 30 MJ per kilogram, which is why heat shields ablate and meteors burn. Re-entry temperatures are dissipation doing exactly what it did to the sliding block — just at orbital energy densities.'
        ]
      },
      {
        heading: 'Why we still say energy is conserved',
        body: [
          'The first law of thermodynamics guarantees the total: mechanical energy converted by friction appears as internal energy of the surfaces, the air and (faintly) sound waves that themselves decay into heat. The books always balance; what friction destroys is not energy but the usefulness and organization of it — the possibility of getting the motion back without outside help.',
          'That irreversibility is the honest boundary of this chapter. Energy accounting with an E_diss column is complete and exact for mechanics, but the fact that dissipated energy never spontaneously reorganizes into a sliding block is a statement about probability and entropy, treated in the thermodynamics chapters. For now the rule is: audit everything, sign every entry, and treat friction’s column as a one-way street out of the mechanical account.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 2 kg block slides from rest down a frictionless ramp of height 5.0 m onto a long level floor with μ = 0.40 (g = 9.8 m/s²). Find (a) its speed at the bottom of the ramp, (b) the total energy dissipated by the time it stops, and (c) how far it slides on the floor.',
      solution: [
        'Step 1 — (a) energy conservation down the frictionless ramp: v = √(2 g h) = √(2 × 9.8 × 5.0) = √98 = 9.9 m/s.',
        'Step 2 — (b) all of it ends as heat: E_diss = m g h = 2 × 9.8 × 5.0 = 98 J.',
        'Step 3 — (c) friction force on the floor: f = μ m g = 0.40 × 2 × 9.8 = 7.84 N.',
        'Step 4 — slide distance: d = E_diss / f = 98 / 7.84 = 12.5 m. Cross-check with kinematics: d = v²/(2μg) = 98 / (2 × 0.40 × 9.8) = 12.5 m ✓.',
        'Answer: v = 9.9 m/s, E_diss = 98 J, d = 12.5 m. Reasonableness check: a fairly slick floor (μ = 0.4 is like a smooth concrete) letting a 9.9 m/s block slide about a dozen metres feels right.'
      ]
    },
    keyPoints: [
      'Dissipated energy is the work of resistive forces: E_diss = f·d = μNd for friction, always out of the mechanical account.',
      'Full audit: K₀ + U₀ = K + U + E_diss — the books balance when the thermal column is included.',
      'Friction’s heat depends on path length: longer slides, more dissipation (non-conservative).',
      'Terminal velocity: drag grows with speed until it balances weight; then a = 0 and energy flows through at mg·v_term.',
      'Temperature rise from dissipation: Q = m c ΔT — usually small because heat capacities are large.',
      'Dissipation is irreversible: total energy is conserved, but the mechanical organization is not coming back on its own.'
    ],
    misconceptions: [
      { wrong: 'Friction destroys energy.', right: 'Friction converts mechanical energy into thermal energy. Add the heat column and the audit closes exactly; what friction destroys is useful organization, not the quantity.' },
      { wrong: 'At terminal velocity gravity has stopped working.', right: 'Gravity still pulls with the full weight; drag has merely grown to match it, so the net force and acceleration are zero. Energy keeps flowing: gravity puts it in at mg·v_term and drag takes it out at the same rate.' },
      { wrong: 'A sliding block’s heat all goes into the block.', right: 'It is shared between the block, the floor and the surrounding air, which is why temperature rises are usually modest — the same joules spread over more mass.' }
    ],
    checks: [
      {
        q: 'A 2 kg block slides from rest down a frictionless 5.0 m ramp onto a rough floor where it stops (g = 9.8 m/s²). The total energy dissipated is:',
        options: ['49 J', '98 J', '9.8 J', 'zero — energy is conserved'],
        answer: 1,
        explain: 'Every joule of the initial PE = mgh = 2 × 9.8 × 5.0 = 98 J ends up dissipated once the block stops. Total energy is conserved — 98 J of it is now heat.'
      },
      {
        q: 'The block arrives at the bottom of the frictionless 5.0 m ramp with a speed of about:',
        options: ['5.0 m/s', '9.9 m/s', '22 m/s', 'depends on its mass'],
        answer: 1,
        explain: 'v = √(2gh) = √(2 × 9.8 × 5.0) = √98 ≈ 9.9 m/s — mass-independent, like every ideal drop.'
      },
      {
        q: 'A skydiver falls at constant terminal velocity. The rate at which gravity supplies energy compares with the rate drag removes it as:',
        options: ['gravity supplies more', 'drag removes more', 'they are equal', 'both are zero'],
        answer: 2,
        explain: 'Constant speed means no energy is accumulating in the body, so the flows must match: P_gravity = mg·v_term equals P_drag exactly. Terminal velocity is an energy steady state.'
      }
    ],
    faq: [
      { q: 'Why does a meteor burn while a returning capsule needs a heat shield but a falling stone does not?', a: 'Dissipation scales with kinetic energy, which grows as v². At 11–70 km/s a meteor carries millions of joules per kilogram; a falling stone reaches terminal velocity at a few hundred joules per kilogram. Same physics, wildly different energy densities.' },
      { q: 'Can dissipated energy ever be recovered?', a: 'Partially, never completely. Some heat can be converted back to work with a heat engine, but the second law caps the fraction — and the fraction of friction’s heat specifically is usually negligible. This is why “friction loss” is a practical dead end.' },
      { q: 'Does sound count as dissipation?', a: 'Yes: sliding and rolling noise is mechanical energy leaving through pressure waves, which then decay into heat. It is usually a small slice (under a percent) of the dissipation budget.' }
    ]
  };

  /* 4.10 — Power */
  N.content['power'] = {
    intro: [
      'Two porters carry identical crates up the same four-metre staircase; one takes a minute, the other takes five. They do the same work — same force, same displacement — but nobody would hire the slow one at the fast one’s wage. What differs is power: the rate at which work is done. Engines, motors, athletes and power stations are all rated by this rate, because in the real world time is part of every job.',
      'This topic defines power as P = W/t, derives the workhorse instantaneous form P = F v, and tours the units that surround it: the watt, the horsepower and the kilowatt-hour — which, despite living on electricity bills, is a unit of energy. Efficiency closes the topic, because real machines always draw more power than they deliver.'
    ],
    sections: [
      {
        heading: 'Defining power',
        body: [
          'Average power is work divided by the time taken: P = W/t, measured in watts (1 W = 1 J/s). Lifting 100 J’s worth of weight in 4 s averages 25 W; doing it in 2 s averages 50 W. The watt is small, so life is quoted in kilowatts (a kettle is about 2 kW, a family car engine 100 kW) and machines in megawatts (a small power station delivers hundreds of MW).',
          'Power is a scalar like work, and the same signed bookkeeping applies: braking removes mechanical energy, and the braking power is negative in the body’s account. Instantaneous power is the limit of W/t as the interval shrinks — for a force F on a body moving at velocity v it becomes P = F v cos θ, the force’s component along the velocity times the speed.'
        ]
      },
      {
        heading: 'P = F v at work',
        body: [
          'The instantaneous form P = F v explains machine behaviour that puzzles beginners. A car engine delivering roughly constant power pushes with a force that must fall as the speed rises — F = P/v — which is why acceleration is furious in low gear and gentle at motorway speed, and why gearboxes exist at all. At 100 kW and 10 m/s the available drive force is about 10 kN; at 40 m/s only 2.5 kN.',
          'The same identity prices every steady climb and cruise. A 500 N crate hoisted at 8 m/s costs P = F v = 4 000 W; a 700 N cyclist pushing 5 m/s against air and rolling resistance delivers 3 500 W — unrealistically heroic, which is how you know air drag at 5 m/s must be well under 700 N. Whenever a force and a speed are known, the power follows in one multiplication, and the watt is the honest currency.'
        ]
      },
      {
        heading: 'Horsepower, watts and electricity bills',
        body: [
          'The horsepower (1 hp = 746 W) survives from James Watt’s marketing of steam engines against draft horses: a healthy horse working a mill delivers about that power for hours. To convert, divide watts by 746 — the 4 000 W hoist is 4 000 / 746 ≈ 5.36 hp, and a 100 kW car is about 134 hp. Humans belong far down the scale: a fit adult sustains roughly 100–200 W and peaks near 1 kW for seconds.',
          'Electricity is sold in kilowatt-hours — energy, not power. One kWh is the energy drawn by a 1 kW appliance running for one hour: 1 kWh = 1000 W × 3600 s = 3.6 × 10⁶ J. A 2 kW heater running 3 hours consumes 6 kWh ≈ 21.6 MJ. Keeping power (the rate) and energy (the rate × time) separate is the single most useful habit for reading bills and battery specs — an EV battery quoted in kWh is quoting joules in disguise.'
        ]
      },
      {
        heading: 'Efficiency',
        body: [
          'No machine delivers as much useful power as it draws. Efficiency is the ratio η = P_out / P_in × 100%: an 80%-efficient hoist motor drawing 5 000 W delivers 4 000 W to the cable, and the missing 1 000 W leaves as heat in windings, gears and noise. Electric motors are excellent (80–95%), internal combustion engines mediocre (25–40%), and the difference ends up in the same thermal account that friction fills.',
          'Efficiency multiplies along chains: motor into gearbox into pump gives η_total = η₁ η₂ η₃, so every stage costs its share. The design lesson is to remove stages, not to hunt for perfect components — which is why direct-drive machines exist. In the interactive experiment below, a crane with an adjustable-efficiency motor shows the input power climbing as you lower η while the useful output stays fixed.'
        ]
      }
    ],
    workedExample: {
      problem: 'A crane lifts a 500 N crate at a steady 8.0 m/s (g = 9.8 m/s², crate ≈ 51 kg). Its motor runs at 80% efficiency. Find (a) the useful output power, (b) the input power drawn, (c) the output in horsepower, and (d) the energy (in kWh) consumed during a 20 m lift. (e) A 70 kg student climbs 4.0 m of stairs in 10 s — compare their useful power.',
      solution: [
        'Step 1 — (a) useful power: P_out = F v = 500 × 8.0 = 4 000 W.',
        'Step 2 — (b) input: P_in = P_out / η = 4 000 / 0.80 = 5 000 W.',
        'Step 3 — (c) horsepower: 4 000 / 746 ≈ 5.36 hp.',
        'Step 4 — (d) lift time t = 20 / 8.0 = 2.5 s, so energy drawn E = P_in t = 5 000 × 2.5 = 12 500 J = 12 500 / 3.6 × 10⁶ ≈ 0.0035 kWh.',
        'Step 5 — (e) student: P = m g h / t = 70 × 9.8 × 4.0 / 10 ≈ 274 W ≈ 0.37 hp — about 7% of the crane’s output, and the crane does not even get tired.',
        'Answer: P_out = 4 000 W (5.36 hp), P_in = 5 000 W, E ≈ 0.0035 kWh, and the stair-climbing student manages about 274 W. Reasonableness check: a 51 kg crate moving at 8 m/s is a serious industrial hoist, so kilowatts are expected.'
      ]
    },
    keyPoints: [
      'Power is the rate of doing work: P = W/t (average) in watts, 1 W = 1 J/s.',
      'Instantaneous power: P = F v cos θ — force component along the velocity times speed.',
      'At fixed power, available force falls as speed rises (F = P/v) — the reason gearboxes exist.',
      '1 hp = 746 W; humans sustain on the order of 100–200 W and peak near 1 kW.',
      'The kilowatt-hour is energy: 1 kWh = 3.6 × 10⁶ J — power multiplied by time, not power.',
      'Efficiency: η = P_out / P_in × 100%; the deficit leaves as heat, and efficiencies multiply along chains.'
    ],
    misconceptions: [
      { wrong: 'A more powerful machine does more work.', right: 'It does work faster. Work = power × time, so a 2 kW hoist running twice as long as a 4 kW one does the same total work. Power compares rates, not totals.' },
      { wrong: 'The kilowatt-hour on my bill is a unit of power.', right: 'It is energy: 1 kWh = 3.6 MJ. The kilowatt is the power; multiply by the hours of use and you get what you pay for.' },
      { wrong: 'At constant speed the engine produces no power.', right: 'Constant speed means zero net force, but the engine still pushes against friction and drag. Its power output is F·v, exactly balancing the resistive forces’ negative power.' }
    ],
    checks: [
      {
        q: 'A 500 N force raises a crate at a steady 8.0 m/s. The useful power is:',
        options: ['62.5 W', '4 000 W', '500 W', '8 000 W'],
        answer: 1,
        explain: 'P = F v = 500 × 8.0 = 4 000 W ≈ 5.36 hp. One multiplication whenever a force and a speed are known.'
      },
      {
        q: 'Which of these is a unit of energy, not power?',
        options: ['the watt', 'the kilowatt', 'the kilowatt-hour', 'the horsepower'],
        answer: 2,
        explain: '1 kWh = 1 kW × 1 h = 3.6 × 10⁶ J. The others are rates (joules per second, in the horsepower’s case 746 J/s).'
      },
      {
        q: 'A motor is 80% efficient and delivers 4 000 W to its load. The power it draws is:',
        options: ['3 200 W', '4 000 W', '5 000 W', '8 000 W'],
        answer: 2,
        explain: 'P_in = P_out / η = 4 000 / 0.80 = 5 000 W. The missing 1 000 W leaves as heat in the motor — the same thermal account friction fills.'
      }
    ],
    faq: [
      { q: 'Why is horsepower still used?', a: 'History and marketing: James Watt needed a horse-based yardstick to sell steam engines to mill owners in the 1780s, and the unit stuck in the automotive world. Physicists and engineers work in watts; 1 hp = 746 W converts between the two worlds.' },
      { q: 'Why does my car accelerate weakly at high speed even at full throttle?', a: 'At roughly constant engine power, the available force is P/v — halve the speed and the force doubles. In low gear v is small, so force and acceleration are large; at motorway speed the same power buys only a quarter of the force.' },
      { q: 'Can a machine be 100% efficient?', a: 'No — friction, electrical resistance and drag always divert some input power into heat. The best large electric motors reach about 95–99%, but the last few percent get exponentially expensive, which is why perfection is a limit, not a target.' }
    ]
  };
})(window.NERDLYY = window.NERDLYY || {});
