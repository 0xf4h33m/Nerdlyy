/* Nerdlyy lesson content — Chapter 6: Heat and Thermodynamics */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 6.1 — Kinetic Theory of Gases */
  N.content['kinetic-theory'] = {
    intro: [
      'The air in a still room looks like nothing at all, yet every cubic centimetre holds about 2.5 × 10<sup>19</sup> molecules, each one racing at several hundred metres per second and colliding with its neighbours billions of times per second. Kinetic theory is the bold idea that this invisible chaos is <em>all</em> there is: pressure, temperature and the gas laws are not separate facts about gases but straight averages over the motion of their molecules.',
      'The theory is powerful because it is quantitative. From two simple assumptions — molecules are tiny hard spheres, and they collide elastically — it predicts the exact pressure of a gas from the speeds of its molecules, and explains why lighter molecules move faster at the same temperature. In the interactive experiment below you can watch a model gas do this bookkeeping for itself: the pressure gauge is fed by nothing except counted molecular collisions with the walls.'
    ],
    sections: [
      {
        heading: 'The ideal-gas model and its assumptions',
        body: [
          'Kinetic theory pictures a gas as a vast number N of identical molecules, each of mass m, moving randomly in a container of volume V. The idealised model makes five working assumptions: the molecules are point-like (their own volume is negligible compared with V); they interact only during brief collisions; all collisions are perfectly elastic (kinetic energy is conserved); the motion is completely random with no preferred direction; and between collisions each molecule moves in a straight line. Real gases obey these assumptions best at low density and high temperature, where molecules are far apart and weak mutual forces barely matter.',
          'None of these assumptions is exactly true, which is why the model is a model. Air at room conditions deviates from ideal behaviour by well under one percent, but the same air compressed to a hundredth of its volume in a diving cylinder shows measurable deviations. The assumptions tell you where to trust the theory and where to expect it to crack.'
        ]
      },
      {
        heading: 'Pressure from momentum: counting the wall hits',
        body: [
          'Pressure is force per unit area, and force is the rate of change of momentum. When a molecule of x-velocity v<sub>x</sub> strikes a wall head-on and rebounds elastically, its momentum changes from m v<sub>x</sub> to −m v<sub>x</sub>, so it delivers an impulse of 2 m v<sub>x</sub> to the wall. Multiply this impulse by the number of hits per second on each square metre of wall — a counting exercise using the random speeds — and the total force per area comes out as P = ⅓ (N m / V) ⟨v²⟩, where ⟨v²⟩ is the mean-square molecular speed. Writing ρ = N m / V for the mass density gives the compact form <strong>P = ⅓ ρ ⟨v²⟩</strong>: pressure is one-third of the density times the mean-square speed.',
          'This single equation is the microscopic meaning of pressure. Nothing flows out of a gas to press on a wall — the wall simply receives a steady drumbeat of tiny momentum packets. In the lab, the pressure gauge works exactly this way: it accumulates the impulse 2 m v<sub>x</sub> from every counted wall collision and divides by the elapsed time and wall area.'
        ]
      },
      {
        heading: 'Temperature is average kinetic energy',
        body: [
          'Comparing P = ⅓ (N m / V) ⟨v²⟩ with the ideal-gas equation P V = N k T (where k = 1.38 × 10<sup>−23</sup> J/K is the Boltzmann constant, the per-molecule version of the gas constant) yields the deepest result of kinetic theory: ½ m ⟨v²⟩ = (3/2) k T. Absolute temperature is nothing but the average translational kinetic energy per molecule — two gases at the same temperature have molecules with the same average kinetic energy, however different their masses.',
          'Solving for the root-mean-square speed gives <strong>v<sub>rms</sub> = √(3 R T / M)</strong>, with M the molar mass in kg/mol and R = 8.314 J/(mol·K). For oxygen (M = 0.032 kg/mol) at T = 300 K this gives √(3 × 8.314 × 300 / 0.032) = 483.6 m/s — faster than a jet airliner. Hydrogen (M = 0.002 kg/mol) at the same temperature manages √(3 × 8.314 × 300 / 0.002) = 1934 m/s: at equal temperature, the lighter the molecule the faster it moves, because v<sub>rms</sub> ∝ 1/√M. This is why hydrogen and helium leak out of the atmosphere over geological time while oxygen and nitrogen stay.'
        ]
      },
      {
        heading: 'The spread of speeds and the limits of the model',
        body: [
          'Molecules do not all move at v<sub>rms</sub>. Collisions constantly redistribute energy, producing the Maxwell–Boltzmann distribution: a lopsided bell curve of speeds with a long tail toward high speeds. The histogram in the lab shows this spread building up in real time from collisions alone. The tail matters practically: chemical reactions and evaporation are powered by the rare fast molecules, not the average ones.',
          'The model breaks down when its assumptions do. At high density the molecules\' own volume is no longer negligible, and near condensation the attractive forces between molecules soften the wall impacts, so the measured pressure falls below ⅓ρ⟨v²⟩. Kinetic theory of the ideal kind is a fair description only while the gas stays a gas.'
        ]
      }
    ],
    workedExample: {
      problem: 'Nitrogen (M = 0.028 kg/mol) fills a room at 300 K. (a) Find v<sub>rms</sub>. (b) The density of air is about 1.2 kg/m³ — check the pressure the kinetic formula predicts.',
      solution: [
        'Step 1 — given: M = 0.028 kg/mol, T = 300 K, R = 8.314 J/(mol·K).',
        'Step 2 — principle: v<sub>rms</sub> = √(3 R T / M) and P = ⅓ ρ ⟨v²⟩ with ⟨v²⟩ = v<sub>rms</sub>².',
        'Step 3 — substitution (a): 3 R T / M = (3 × 8.314 × 300) / 0.028 = 7482.6 / 0.028 = 267,236 m²/s².',
        'Step 4 — square root: v<sub>rms</sub> = √267,236 = 517 m/s.',
        'Step 5 — substitution (b): P = ⅓ × 1.2 × 267,236 = 106,894 Pa ≈ 1.07 × 10<sup>5</sup> Pa.',
        'Answer: v<sub>rms</sub> ≈ 517 m/s and P ≈ 1.1 × 10<sup>5</sup> Pa — essentially atmospheric pressure (1.01 × 10<sup>5</sup> Pa), a genuine prediction of the molecular picture, since air is mostly nitrogen.'
      ]
    },
    keyPoints: [
      'Ideal-gas assumptions: point molecules, elastic collisions, no long-range forces, random motion, huge N.',
      'Pressure is accumulated molecular impulse: P = ⅓ ρ ⟨v²⟩ = ⅓ (N m / V) ⟨v²⟩.',
      'Temperature measures average translational KE: ½ m ⟨v²⟩ = (3/2) k T.',
      'v<sub>rms</sub> = √(3 R T / M); at equal T lighter gases are faster (v<sub>rms</sub> ∝ 1/√M).',
      'Speeds follow the Maxwell–Boltzmann distribution, not a single value.',
      'The model fails at high density and near condensation, where molecular volume and attractions matter.'
    ],
    misconceptions: [
      { wrong: 'All molecules in a gas at temperature T move at the same speed.', right: 'Collisions constantly exchange energy, so speeds spread into the Maxwell–Boltzmann distribution. v<sub>rms</sub> is an average of squares, not a universal speed.' },
      { wrong: 'Heavier gas molecules hit the walls harder, so heavy gases must move faster.', right: 'At the same temperature every molecule has the same average kinetic energy, so a heavier molecule moves more slowly: v<sub>rms</sub> ∝ 1/√M. Oxygen at 300 K averages 484 m/s; hydrogen averages 1934 m/s.' },
      { wrong: 'The pressure gauge reads something different from what molecules deliver.', right: 'In the laboratory below, the gauge is literally a counter: it sums the impulse 2 m v<sub>x</sub> delivered at every wall collision and divides by time and area. The ideal-gas value is what that average converges to.' }
    ],
    checks: [
      {
        q: 'At 300 K, which gas has the highest root-mean-square molecular speed?',
        options: ['Oxygen (M = 0.032 kg/mol)', 'Nitrogen (M = 0.028 kg/mol)', 'Helium (M = 0.004 kg/mol)', 'Carbon dioxide (M = 0.044 kg/mol)'],
        answer: 2,
        explain: 'v<sub>rms</sub> = √(3RT/M) falls as M rises. Helium, the lightest listed, gives √(3 × 8.314 × 300 / 0.004) = 1368 m/s, far above oxygen\u2019s 484 m/s.'
      },
      {
        q: 'The absolute temperature of an ideal gas is doubled while its volume is fixed. The pressure is measured to double. This is consistent with',
        options: ['P = ⅓ρ⟨v²⟩ only if ⟨v²⟩ doubles', 'P = ⅓ρ⟨v²⟩ only if ⟨v²⟩ stays constant', 'the molecules hitting less often', 'the density halving'],
        answer: 0,
        explain: 'At fixed V and N the density ρ is fixed, so doubling P requires ⟨v²⟩ to double — exactly what ½m⟨v²⟩ = (3/2)kT demands when T doubles. Faster molecules hit both harder (2mv<sub>x</sub>) and more often.'
      },
      {
        q: 'Two different gases at the same temperature have molecules with the same',
        options: ['rms speed', 'mass', 'average translational kinetic energy', 'momentum'],
        answer: 2,
        explain: '½m⟨v²⟩ = (3/2)kT fixes the average kinetic energy, not the speed. The lighter gas compensates for its smaller mass with a larger ⟨v²⟩.'
      }
    ],
    faq: [
      { q: 'If air molecules move at ~500 m/s, why does smell spread so slowly?', a: 'Individual molecules are fast but travel only about 70 nm between collisions (the mean free path), constantly changing direction. Net transport is a random walk, so a perfume front advances millimetres per second even though each messenger moves hundreds of metres per second.' },
      { q: 'Is v<sub>rms</sub> the same as the average speed?', a: 'Not quite. v<sub>rms</sub> = √⟨v²⟩ weights fast molecules more heavily than the plain average ⟨v⟩, so v<sub>rms</sub> is a few percent larger. The distinction matters in precise work; for order-of-magnitude reasoning they are close.' },
      { q: 'Why does the lab use only 150 molecules if a real box holds 10<sup>19</sup>?', a: 'A model with 150 particles shows the same statistics in kind — pressure from counted impulses, a speed histogram, v<sub>rms</sub> scaling — while staying animatable. Real-gas numbers are then obtained from the formulas the model demonstrates.' }
    ]
  };

  /* 6.2 — Temperature & Thermal Equilibrium */
  N.content['temperature-equilibrium'] = {
    intro: [
      'Drop a hot spoon into tea and something inevitable happens: the spoon cools, the tea warms, and both settle at one in-between temperature, never the reverse. Nature shows a strict direction — energy flows from hotter to colder until the two agree — and this single observation organises the whole subject of heat. Temperature is the quantity that decides the direction; heat is the energy that moves; thermal equilibrium is the final agreement.',
      'This topic makes those words precise, states the zeroth law that lets thermometers exist at all, and builds the central calculation of calorimetry: mixing hot and cold substances and predicting the final temperature from energy bookkeeping. The mixing laboratory below lets you test the prediction against a live simulation — including the sad real-world correction when your insulation leaks.'
    ],
    sections: [
      {
        heading: 'Temperature, scales and the meaning of zero',
        body: [
          'Temperature is the property that determines the direction of heat flow: heat flows spontaneously from the higher-temperature body to the lower-temperature one. The Celsius scale anchors 0 °C at water\u2019s freezing point and 100 °C at its boiling point at one atmosphere. The Kelvin scale uses the same degree size but starts at absolute zero, the temperature at which molecular thermal motion is minimal: <strong>T (K) = T (°C) + 273.15</strong>. Room temperature of 25 °C is 298.15 K. Every formula in this chapter that multiplies or divides by T — Charles\u2019 law, the Carnot efficiency — demands kelvin.',
          'A thermometer works because some measurable property (mercury column length, wire resistance, thermocouple voltage) changes reproducibly with temperature. Reading it is only meaningful because of the zeroth law.'
        ]
      },
      {
        heading: 'The zeroth law and thermal equilibrium',
        body: [
          'Two bodies placed in contact eventually reach <strong>thermal equilibrium</strong>: a state in which they share a common temperature and the net heat flow between them is zero. The <strong>zeroth law of thermodynamics</strong> states that if body A is in thermal equilibrium with body C, and body B is in thermal equilibrium with C, then A and B are in equilibrium with each other. It sounds obvious, but it is what makes temperature a meaningful, transitive quantity — and what licenses the thermometer: the thermometer is body C, and its reading applies to everything equilibrated with it.',
          'Equilibrium is the endpoint of mixing; the interesting physics is the bookkeeping along the way.'
        ]
      },
      {
        heading: 'Heat, temperature and internal energy are three different things',
        body: [
          'Heat Q is <em>energy in transit</em> because of a temperature difference, measured in joules. Temperature is an intensity — how vigorously molecules move on average. Internal energy is the total store. A bathtub of water at 30 °C contains vastly more thermal energy than a red-hot coin, yet heat still flows from coin to bath, because direction is set by temperature alone, never by total energy.',
          'Raising a body\u2019s temperature costs energy in proportion to its mass and to a material property called the specific heat: <strong>Q = m c Δθ</strong>, where c has units J/(kg·K). Water\u2019s c = 4186 J/(kg·K) is exceptionally large — the same kilogram of copper (c ≈ 385) needs eleven times less energy for the same temperature rise. This is why water is the standard coolant and why coastal climates are mild: the ocean is a enormous, slow-to-change energy reservoir.'
        ]
      },
      {
        heading: 'Calorimetry: mixing and the final temperature',
        body: [
          'In an insulated container, energy lost by the hot body must equal energy gained by the cold one: <strong>m<sub>1</sub>c<sub>1</sub>(T<sub>1</sub> − T<sub>f</sub>) = m<sub>2</sub>c<sub>2</sub>(T<sub>f</sub> − T<sub>2</sub>)</strong>. Solving, T<sub>f</sub> = (m<sub>1</sub>c<sub>1</sub>T<sub>1</sub> + m<sub>2</sub>c<sub>2</sub>T<sub>2</sub>) / (m<sub>1</sub>c<sub>1</sub> + m<sub>2</sub>c<sub>2</sub>) — a weighted average in which the bigger \"thermal mass\" m·c pulls the answer toward its own temperature. Mixing 0.2 kg of water at 90 °C with 0.3 kg at 20 °C gives T<sub>f</sub> = (0.2 × 90 + 0.3 × 20)/(0.5) = 48 °C.',
          'Real calorimeters leak: with imperfect insulation both bodies also exchange energy with the room at T<sub>room</sub>, so the observed final temperature drifts below (or above) the ideal value, and the true mixed temperature is only approached. The lab\u2019s insulation slider lets you watch this correction eat into your prediction.'
        ]
      }
    ],
    workedExample: {
      problem: '0.20 kg of water at 90 °C is mixed with 0.30 kg of water at 20 °C in an insulated cup. Find the final temperature, and the heat exchanged.',
      solution: [
        'Step 1 — given: m<sub>1</sub> = 0.20 kg, T<sub>1</sub> = 90 °C; m<sub>2</sub> = 0.30 kg, T<sub>2</sub> = 20 °C; same substance, so c cancels.',
        'Step 2 — principle: heat lost by hot = heat gained by cold, m<sub>1</sub>c(T<sub>1</sub> − T<sub>f</sub>) = m<sub>2</sub>c(T<sub>f</sub> − T<sub>2</sub>).',
        'Step 3 — substitute: 0.20 (90 − T<sub>f</sub>) = 0.30 (T<sub>f</sub> − 20), giving 18 − 0.20 T<sub>f</sub> = 0.30 T<sub>f</sub> − 6.',
        'Step 4 — solve: 24 = 0.50 T<sub>f</sub>, so T<sub>f</sub> = 48 °C (321.15 K).',
        'Step 5 — check with c = 4186 J/(kg·K): hot loses 0.20 × 4186 × 42 = 35,162 J; cold gains 0.30 × 4186 × 28 = 35,163 J — equal, as required.',
        'Answer: T<sub>f</sub> = 48 °C, with about 3.5 × 10<sup>4</sup> J transferred. Note the answer is closer to 20 °C: the cold side has the larger thermal mass.'
      ]
    },
    keyPoints: [
      'Heat flows spontaneously from higher temperature to lower, until thermal equilibrium.',
      'Zeroth law: equilibrium with a common body is transitive — this is why thermometers work.',
      'T (K) = T (°C) + 273.15; use kelvin whenever T is multiplied or divided.',
      'Q = m c Δθ; water\u2019s c = 4186 J/(kg·K) is unusually large.',
      'Isolated mixing: m<sub>1</sub>c<sub>1</sub>(T<sub>1</sub> − T<sub>f</sub>) = m<sub>2</sub>c<sub>2</sub>(T<sub>f</sub> − T<sub>2</sub>); T<sub>f</sub> is a thermal-mass-weighted average.',
      'Heat (energy in transit), temperature (intensity) and internal energy (store) are distinct concepts.'
    ],
    misconceptions: [
      { wrong: 'Heat and temperature are two words for the same thing.', right: 'Temperature is the property that sets the direction of flow; heat is the energy that actually moves. A spark at 2000 °C holds less energy than a cup of water at 60 °C.' },
      { wrong: 'When you touch cold metal, cold enters your hand.', right: 'Nothing cold enters — energy leaves your hand into the metal. \"Cold\" is our name for the absence of fast heat loss; only heat flows, and only from hot to cold.' },
      { wrong: 'The final mixing temperature is the plain average of the two temperatures.', right: 'Only for equal masses of the same substance. In general T<sub>f</sub> is weighted by m·c, so a large cold mass can dominate: 0.3 kg at 20 °C plus 0.2 kg at 90 °C ends at 48 °C, not 55 °C.' }
    ],
    checks: [
      {
        q: 'Body A is in thermal equilibrium with body C, and body B is in thermal equilibrium with C. The zeroth law concludes that',
        options: ['A and B have the same internal energy', 'A and B are in thermal equilibrium with each other', 'heat flows from A to B', 'C must be a thermometer'],
        answer: 1,
        explain: 'The zeroth law makes equilibrium transitive: A, B and C share a common temperature. It says nothing about equal energies — a bathtub and a thimble can share a temperature while holding very different energies.'
      },
      {
        q: 'Equal masses of water and copper, both at 100 °C, are placed on identical ice blocks. Which melts more ice while cooling to 0 °C?',
        options: ['Copper, because metals are hotter to the touch', 'Water, because its specific heat is much larger', 'They melt the same amount', 'Neither melts ice'],
        answer: 1,
        explain: 'Heat released is m c Δθ. Water\u2019s c (4186) is about eleven times copper\u2019s (≈385), so the water delivers roughly eleven times the energy for the same mass and temperature drop.'
      },
      {
        q: 'You mix 0.5 kg of water at 80 °C with 0.5 kg of water at 40 °C in a perfectly insulated container. The final temperature is',
        options: ['40 °C', '50 °C', '60 °C', '70 °C'],
        answer: 2,
        explain: 'Equal masses of the same substance give the plain average: (80 + 40)/2 = 60 °C. Change either mass and the answer stops being the average — try it in the lab.'
      }
    ],
    faq: [
      { q: 'Why does 90 °C water feel much hotter than a 90 °C oven\u2019s air?', a: ' Two things: water\u2019s large specific heat and its much higher density mean far more energy is delivered per degree of cooling, and water conducts heat to your skin far better than air. Temperature tells you the direction of flow, not how much energy will arrive.' },
      { q: 'Can heat ever flow from cold to hot?', a: 'Not spontaneously. A refrigerator does move heat from its cold interior to the warm kitchen, but only because a compressor feeds in work — the total arrangement never violates the cold-to-hot rule for unaided flow.' },
      { q: 'What does the insulation slider in the lab actually model?', a: 'Newton-style cooling: each body exchanges energy with the room at a rate proportional to its temperature difference from room temperature, with the constant set by insulation quality. Perfect insulation recovers the textbook ideal exactly.' }
    ]
  };

  /* 6.3 — Internal Energy */
  N.content['internal-energy'] = {
    intro: [
      'There are two independent ways to warm a gas: hold a flame under it, or slam a piston into it. The first route feeds energy in as <em>heat</em>, the second as <em>work</em> — yet a thermometer cannot tell you afterwards which route was used. Both change the same hidden ledger: the internal energy U of the gas, the sum of the kinetic and potential energies of every one of its molecules.',
      'Internal energy is the central bookkeeping quantity of thermodynamics. This topic defines it, pins it down for an ideal gas (where it depends on temperature alone), and establishes the crucial distinction between <em>state functions</em> like U, which depend only on where the gas is, and <em>path quantities</em> like heat and work, which depend on how it got there. The laboratory makes the point physical: add 125 J by heating or by compressing, and watch the identical molecular response.'
    ],
    sections: [
      {
        heading: 'What internal energy is',
        body: [
          'The internal energy U of a system is the total energy of its molecules: their translational kinetic energy, the rotational and vibrational energies of polyatomic molecules, and the potential energy of the forces between them. It does <em>not</em> include the kinetic energy of the whole system moving (a tank of gas on a truck) or its gravitational potential energy — U tracks the microscopic agitation only.',
          'For the ideal gas the definition collapses to something beautifully simple. The assumptions of the ideal model — point molecules, no intermolecular forces — delete the potential energy and the internal rotations, leaving only translational kinetic energy. Kinetic theory\u2019s result ½m⟨v²⟩ = (3/2)kT then gives <strong>U = (3/2) n R T = (3/2) N k T</strong> for a monatomic gas. One mole at 300 K holds U = 1.5 × 8.314 × 300 = 3741 J. Double the absolute temperature and you double U.'
        ]
      },
      {
        heading: 'Heat and work are transfer channels, not contents',
        body: [
          'It is tempting to say a gas \"contains heat\" or \"contains work\". It contains neither. Heat Q is energy crossing the boundary because of a temperature difference; work W is energy crossing the boundary because of an applied force moving through a distance (a piston face, typically). Once inside, the energy is simply part of U — the gas keeps no memory of which door it entered by.',
          'This is why U belongs to the gas at each moment, while Q and W only make sense for a <em>process</em>: you must specify \"the heat added during this change\". In the lab\u2019s ledger, heating by 200 J and compressing with 200 J of work leave the same U, the same T and the same molecular speeds — the two channels differ only in their bookkeeping column.'
        ]
      },
      {
        heading: 'State function versus path',
        body: [
          'A <strong>state function</strong> is a property determined entirely by the current state (P, V, T) of the system — altitude on a map, reached by any road. Internal energy is the archetype: for an ideal gas U depends only on T. Whether you reached (P, V, T) by heating at constant volume, by compressing adiabatically, or by any convoluted route, U has the same value.',
          'Heat and work are not state functions: between the same two states, different routes transfer different amounts of Q and W even though ΔU = Q − W is fixed. A cycle — any route that returns to the starting state — therefore always has ΔU = 0, whatever Q and W were along the way. This path-independence is not a philosophical nicety; it is what makes energy conservation usable as an equation.'
        ]
      },
      {
        heading: 'Reading internal energy off the molecules',
        body: [
          'The laboratory shows U directly: the molecular box speeds its dots up when you add energy by either channel and slows them when you remove it, with U computed both ways — as the running ledger ΣQ − ΣW, and as the state formula (3/2)nRT. Watching the two numbers agree is watching the first law of thermodynamics assemble itself, one step before it is formally stated in the next topic.',
          'A practical warning about scope: U = (3/2)nRT holds for <em>monatomic</em> ideal gases (helium, argon). Diatomic gases like air store additional energy in rotation, so their U = (5/2)nRT at room temperature. The temperature-only dependence survives; only the coefficient changes.'
        ]
      }
    ],
    workedExample: {
      problem: 'A monatomic ideal gas of 1.0 mol sits at 300 K. (a) Find its internal energy. (b) The temperature rises by 10.0 K — by how much does U change? (c) Show two different (Q, W) routes that could produce this change.',
      solution: [
        'Step 1 — given: n = 1.0 mol, T = 300 K, ΔT = +10.0 K, R = 8.314 J/(mol·K).',
        'Step 2 — principle: U = (3/2) n R T and ΔU = (3/2) n R ΔT (state function: only endpoints matter).',
        'Step 3 — (a): U = 1.5 × 1.0 × 8.314 × 300 = 3741 J ≈ 3.74 kJ.',
        'Step 4 — (b): ΔU = 1.5 × 1.0 × 8.314 × 10.0 = 124.7 J. (Check: U(310 K) = 3866 J; 3866 − 3741 = 125 J.)',
        'Step 5 — (c) route 1 (pure heating at constant volume): Q = +124.7 J, W = 0. Route 2 (adiabatic compression): Q = 0, W = −124.7 J (work done <em>by</em> the gas is negative when it is compressed). Both give ΔU = 124.7 J.',
        'Answer: U ≈ 3.74 kJ initially; ΔU = 124.7 J for the +10 K rise, reachable by any (Q, W) pair with Q − W = 124.7 J.'
      ]
    },
    keyPoints: [
      'Internal energy U = total microscopic kinetic + potential energy of the molecules.',
      'Monatomic ideal gas: U = (3/2) n R T = (3/2) N k T — temperature only, nothing else.',
      'Diatomic ideal gas at room temperature: U = (5/2) n R T (rotation adds storage).',
      'Heat and work are boundary transfers during a process; a gas never \"contains\" heat or work.',
      'U is a state function (path-independent); Q and W are path quantities.',
      'Over any cycle, ΔU = 0 exactly, whatever Q and W were along the way.'
    ],
    misconceptions: [
      { wrong: 'A hot gas contains a lot of heat.', right: 'It contains internal energy. \"Heat\" names energy in transit due to a temperature difference; once transferred, it is indistinguishable inside U. Saying a gas contains heat is like saying a bank account contains a deposit slip.' },
      { wrong: 'Compressing a gas cannot raise its temperature because no heat was added.', right: 'Work is the second energy channel. Pushing a piston in does negative work by-the-gas, so ΔU = Q − W rises with Q = 0 — the gas warms. A bicycle pump gets hot exactly this way.' },
      { wrong: 'The internal energy change depends on whether you heated the gas first and then compressed it, or vice versa.', right: 'The order changes Q and W individually, but their difference Q − W equals ΔU = (3/2)nRΔT either way, because U depends only on the endpoints. The lab demonstrates this with two recorded paths.' }
    ],
    checks: [
      {
        q: 'The temperature of 2.0 mol of a monatomic ideal gas rises from 300 K to 310 K. ΔU is',
        options: ['124.7 J', '249.4 J', '3741 J', '0 J'],
        answer: 1,
        explain: 'ΔU = (3/2) n R ΔT = 1.5 × 2.0 × 8.314 × 10 = 249.4 J — double the one-mole case, since U scales with the amount of gas.'
      },
      {
        q: 'A gas returns to its initial pressure, volume and temperature after a complicated series of processes. Its internal energy change is',
        options: ['positive', 'negative', 'zero', 'impossible to know without the path'],
        answer: 2,
        explain: 'U is a state function. Same state means same U, so ΔU = 0 over the cycle — no matter how wild the route. (The heat and work totals need not vanish; their difference must.)'
      },
      {
        q: 'Which statement about heat and work is correct?',
        options: ['Both are properties stored in the gas', 'Both are energies transferred across the system boundary during a process', 'Heat is stored; work is transferred', 'Work is stored; heat is transferred'],
        answer: 1,
        explain: 'Neither is a state of the gas: each is a boundary crossing. This is exactly why thermodynamic equations always speak of \"heat added\" and \"work done\" during a specified change.'
      }
    ],
    faq: [
      { q: 'If U depends only on temperature, why do I see U change when I compress the gas in the lab without touching the temperature slider?', a: 'Because the compression itself changes the temperature: doing work on the gas raises U first, and T follows from T = U/((3/2)nR). The slider is not a thermostat here — it is your heating channel.' },
      { q: 'Where does the 3/2 come from?', a: 'From the three independent translational directions (x, y, z), each carrying ½kT by equipartition: 3 × ½kT per molecule. Rotating diatomic molecules have two more quadratic energy terms, giving 5/2 per molecule.' },
      { q: 'Can internal energy ever decrease while temperature rises?', a: 'Not for an ideal gas — they are locked together. For real gases with strong intermolecular forces, potential energy can trade against kinetic energy during expansion or phase change, so the two can drift apart temporarily.' }
    ]
  };

  /* 6.4 — The Gas Laws & the Ideal-Gas Equation */
  N.content['ideal-gas-laws'] = {
    intro: [
      'A syringe seals a thumb over its nozzle and turns stubborn. A sealed water bottle crumples on a cold night. A tyre\u2019s pressure climbs on a long drive. Three everyday scenes, three variables — pressure P, volume V, temperature T — locked in a dance that seventeenth- and eighteenth-century experimenters slowly mapped out, one variable at a time, by holding the third fixed.',
      'This topic assembles Boyle\u2019s, Charles\u2019 and Gay-Lussac\u2019s laws, shows how they merge into a single equation of state P V = n R T, and follows the most elegant payoff of the period: extrapolating measured volumes toward zero temperature and discovering absolute zero on the Celsius axis, at −273.15 °C. The piston apparatus in the lab lets you lock each variable in turn and rediscover all three laws yourself.'
    ],
    sections: [
      {
        heading: 'Boyle\u2019s law: squeeze at constant temperature',
        body: [
          'Robert Boyle (1662) trapped air in a J-shaped tube and found that doubling the squeezed volume\u2019s pressure halved the volume: at fixed temperature, <strong>P₁V₁ = P₂V₂</strong>. Pressure and volume are inversely proportional — a hyperbola on a P–V plot. Kinetically, halving the volume doubles the number density, so the walls are struck twice as often per second by molecules of unchanged speed, doubling the pressure.',
          'Boyle\u2019s law demands a constant temperature, which is why his experiments were slow: the gas must be given time to stay in equilibrium with its surroundings. Compress quickly and the temperature rises, and the simple law no longer describes the state.'
        ]
      },
      {
        heading: 'Charles\u2019 law and the road to absolute zero',
        body: [
          'Jacques Charles (1787) heated gases at constant pressure and watched them expand: <strong>V₁/T₁ = V₂/T₂</strong>, with T in kelvin. Plot volume against Celsius temperature and the points lie on a straight line that, extended backward, crashes into zero volume at −273.15 °C for every gas whatsoever. That universal intercept is <strong>absolute zero</strong> — the temperature at which thermal motion can shrink no further — and it is why the kelvin scale places its zero there.',
          'The lab\u2019s V–T graph draws this extrapolation explicitly. It is a small piece of detective work: no gas remains a gas anywhere near the line\u2019s end, yet the <em>linear pattern</em> of the data announces the existence of a floor beneath all temperatures.'
        ]
      },
      {
        heading: 'Gay-Lussac\u2019s law: heat at constant volume',
        body: [
          'Fix the volume — pin the piston — and heat the gas: pressure climbs in strict proportion to absolute temperature, <strong>P₁/T₁ = P₂/T₂</strong>. This is Gay-Lussac\u2019s law (1802), and it is the tyre-pressure effect: a tyre at 2.0 × 10<sup>5</sup> Pa (gauge aside) warming from 300 K to 330 K climbs to 2.2 × 10<sup>5</sup> Pa. Faster molecules hit the walls both harder and more often, at an unchanged rate per volume.',
          'All three laws are the same statement seen from three chairs: with one variable locked, the other two adjust proportionally. Each also has a signature everyday test — Boyle\u2019s syringe, Charles\u2019 party balloon drifting over a radiator, Gay-Lussac\u2019s pressure gauge on a gas cylinder left in the sun — and each fails in the same instructive way if you forget to hold the third variable still.'
        ]
      },
      {
        heading: 'One equation of state: P V = n R T',
        body: [
          'Combining the three gives the <strong>combined gas law</strong> P₁V₁/T₁ = P₂V₂/T₂ (fixed amount of gas), and introducing the amount n in moles gives the full ideal-gas equation <strong>P V = n R T = N k T</strong>, with R = 8.314 J/(mol·K). One constant, R, ties together pressure, volume, temperature and amount for every gas that behaves ideally — which is most gases under ordinary conditions.',
          'The everyday hazards are unit hazards: temperature must be kelvin (300 K, not 27 °C) whenever it is multiplied or divided; volume must be m³ (1 litre = 10<sup>−3</sup> m³); pressure works in pascals (1 atm = 1.013 × 10<sup>5</sup> Pa). A quick sanity anchor: one mole at 300 K and 10<sup>5</sup> Pa occupies V = nRT/P = 8.314 × 300/10<sup>5</sup> ≈ 2.5 × 10<sup>−2</sup> m³ — about 25 litres, room-filling for a handful of grams.'
        ]
      }
    ],
    workedExample: {
      problem: 'A fixed mass of ideal gas starts at P₁ = 1.0 × 10<sup>5</sup> Pa, V₁ = 2.0 × 10<sup>−3</sup> m³, T₁ = 300 K. Find (a) the new pressure at half the volume and 300 K; (b) the new volume at 600 K and unchanged pressure; (c) the pressure if instead the volume is held fixed and T rises to 600 K.',
      solution: [
        'Step 1 — (a) Boyle: P₂ = P₁V₁/V₂ = (1.0 × 10<sup>5</sup> × 2.0 × 10<sup>−3</sup>)/(0.5 × 10<sup>−3</sup>) = 4.0 × 10<sup>5</sup> Pa.',
        'Step 2 — (b) Charles: V₂ = V₁ × T₂/T₁ = 2.0 × 10<sup>−3</sup> × 600/300 = 4.0 × 10<sup>−3</sup> m³ (double).',
        'Step 3 — (c) Gay-Lussac: P₂ = P₁ × T₂/T₁ = 1.0 × 10<sup>5</sup> × 600/300 = 2.0 × 10<sup>5</sup> Pa.',
        'Step 4 — check with combined law for (a): P₁V₁/T₁ = 200/300 = 0.667; P₂V₂/T₂ = (4.0 × 10<sup>5</sup> × 0.5 × 10<sup>−3</sup>)/300 = 200/300 = 0.667. Consistent.',
        'Answer: (a) 4.0 × 10<sup>5</sup> Pa; (b) 4.0 × 10<sup>−3</sup> m³; (c) 2.0 × 10<sup>5</sup> Pa. Halving V doubles P; doubling T (in K) doubles V or P, depending on what is held fixed.'
      ]
    },
    keyPoints: [
      'Boyle: P₁V₁ = P₂V₂ at constant T — pressure and volume are inversely proportional.',
      'Charles: V₁/T₁ = V₂/T₂ at constant P — volume is proportional to absolute temperature.',
      'Gay-Lussac: P₁/T₁ = P₂/T₂ at constant V — pressure is proportional to absolute temperature.',
      'Combined: P₁V₁/T₁ = P₂V₂/T₂; full equation of state: P V = n R T, R = 8.314 J/(mol·K).',
      'Always kelvin: T(K) = T(°C) + 273.15. Celsius in these laws is the classic error.',
      'Extrapolating V–T lines of any gas to V = 0 lands at −273.15 °C: absolute zero.'
    ],
    misconceptions: [
      { wrong: 'Charles\u2019 law works fine with Celsius temperatures.', right: 'At 0 °C the gas still has volume; V ∝ T only in kelvin. Using °C predicts the gas vanishes at the freezing point of water — an absurdity the kelvin scale removes.' },
      { wrong: 'Heating a gas always raises its pressure.', right: 'Only if volume is fixed (Gay-Lussac). In a balloon, heating raises V at nearly constant P (Charles). Which variable moves depends on what is allowed to move.' },
      { wrong: 'P V = n R T is an exact law of nature.', right: 'It is the limiting law of dilute gases. High pressures and low temperatures bring molecular size and attraction into play (van der Waals corrections), and near condensation it fails outright.' }
    ],
    checks: [
      {
        q: 'A gas at 1.0 × 10<sup>5</sup> Pa and 2.0 × 10<sup>−3</sup> m³ is compressed to 5.0 × 10<sup>−4</sup> m³ at constant temperature. The new pressure is',
        options: ['2.5 × 10<sup>4</sup> Pa', '1.0 × 10<sup>5</sup> Pa', '4.0 × 10<sup>5</sup> Pa', '8.0 × 10<sup>5</sup> Pa'],
        answer: 2,
        explain: 'Boyle: P₂ = P₁V₁/V₂ = (1.0 × 10<sup>5</sup>)(2.0 × 10<sup>−3</sup>)/(5.0 × 10<sup>−4</sup>) = 4.0 × 10<sup>5</sup> Pa — quarter the volume, four times the pressure.'
      },
      {
        q: 'A balloon holds 3.0 L at 27 °C. At constant pressure and 127 °C it holds about',
        options: ['3.0 L', '4.0 L', '14.1 L', '1.5 L'],
        answer: 1,
        explain: 'Convert first: 27 °C = 300 K, 127 °C = 400 K. Then V₂ = 3.0 × 400/300 = 4.0 L. Skipping the kelvin conversion is precisely the trap.'
      },
      {
        q: 'Extrapolating the volume-versus-temperature line of a gas at constant pressure to zero volume gives',
        options: ['0 °C', '−100 °C', '−273.15 °C', 'a different value for every gas'],
        answer: 2,
        explain: 'All ideal-gas V–T lines meet the axis at absolute zero, −273.15 °C — the empirical clue that fixed the kelvin scale\u2019s origin.'
      }
    ],
    faq: [
      { q: 'Why do pressure gauges on tyres read zero when the tyre clearly has air at atmospheric pressure?', a: 'Gauge pressure is measured above the surrounding atmosphere. Physical calculations need absolute pressure: add about 1.0 × 10<sup>5</sup> Pa to a gauge reading before using the gas laws.' },
      { q: 'Does the piston apparatus in the lab really \"lock\" variables?', a: 'Each mode fixes one variable the way real apparatus does: Boyle mode sits in a heat bath (T locked), Charles mode lets the piston float under a fixed load (P locked), and Gay-Lussac mode pins the piston (V locked). The remaining variables then obey the corresponding law exactly.' },
      { q: 'Is n in P V = n R T the mass?', a: 'No — n is the amount in moles: mass divided by molar mass. 4 g of helium is n = 0.001/0.004 = 1 mol; 4 g of oxygen is only 0.125 mol.' }
    ]
  };

  /* 6.5 — Work Done in Volume Changes */
  N.content['work-volume-change'] = {
    intro: [
      'Steam shovels, car engines and bicycle pumps all extract the same trick from a gas: let its pressure push a moving wall. When a gas expands against a piston, the pressure force acts through a distance and delivers mechanical work; when the piston drives inward, the gas is forced to accept work back. Thermodynamic work is thus not an abstraction — it is the area under a curve you can literally shade with a pencil.',
      'This topic defines the work of volume change, W = ∫P dV, computes it for constant-pressure and curved paths, and fixes the sign conventions that chemistry and physics stubbornly disagree about. The laboratory turns the integral into a picture: as you move the piston, the shaded region under the P–V trace grows, and its area is accumulated numerically as the work done.'
    ],
    sections: [
      {
        heading: 'From force-times-distance to P-times-ΔV',
        body: [
          'A gas at pressure P pushes a piston of area A with force F = P A. If the piston advances a distance d, the work delivered is W = F d = P A d = <strong>P ΔV</strong>, since A d is exactly the volume swept out. At constant pressure the formula is exact and effortless: expand 2.0 × 10<sup>−3</sup> m³ at 1.0 × 10<sup>5</sup> Pa and the gas does 200 J of work on the piston.',
          'Note the quiet assumption: the gas pressure must be well-defined and equal to the resisting pressure throughout. That is the <strong>quasi-static</strong> condition — the piston moves slowly enough that the gas is always in equilibrium, never turbulent, never racked by pressure waves. Real engines only approximate it, but every clean thermodynamic calculation lives inside this limit.'
        ]
      },
      {
        heading: 'Curved paths: work is the area under the P–V curve',
        body: [
          'If the pressure changes during the expansion (as it does whenever temperature or volume shifts matter), slice the process into small steps: each contributes P dV, and summing gives <strong>W = ∫ P dV</strong> — the area under the pressure-versus-volume curve. This geometric reading is the great convenience of P–V diagrams: to compare the work of two routes between the same states, just compare the areas under their curves. The isothermal expansion of one mole from 24.9 L to twice that volume at 300 K delivers W = nRT ln(V₂/V₁) = 8.314 × 300 × 0.693 = 1729 J — visibly more than a constant-pressure path at the initial pressure would give over the same span, because the isotherm bulges above it.',
          'The area rule also settles cycles before any algebra: a closed loop on the P–V diagram has work equal to the area <em>enclosed</em>, taken positive when the loop runs clockwise. That number is the net output of every heat engine ever built.'
        ]
      },
      {
        heading: 'Sign conventions: physics versus chemistry',
        body: [
          'Physics convention (used throughout Nerdlyy): W is the work done <em>by</em> the gas. Expansion → ΔV > 0 → W > 0, energy leaves the gas as mechanical work. Compression → W < 0, work is done on the gas. Chemistry convention: w is the work done <em>on</em> the system, the exact opposite sign. The same physical compression is W = −200 J to a physicist and w = +200 J to a chemist.',
          'Neither is wrong; mixing them silently is. The safe habit is to write the convention next to your first equation — ΔU = Q − W (physics) or ΔU = Q + w (chemistry) — and never switch mid-problem.'
        ]
      },
      {
        heading: 'Zero-work cases and the meaning of path',
        body: [
          'Two boundaries of the formula are worth memorising. A free expansion into vacuum — a wall removed, nothing to push — does no work at all, because there is no resisting pressure: W = 0 despite a large ΔV. And a volume held fixed (isochoric process) does no work because dV = 0: the area under a vertical line is zero.',
          'Because different curves between the same endpoints enclose different areas, work is a <em>path</em> quantity, not a state function — a gas can be taken from one state to another along a high-work route or a low-work route with the same endpoints. This fact, paired with energy conservation, is the seed of the first law in the next topic.'
        ]
      }
    ],
    workedExample: {
      problem: 'A gas expands quasi-statically at a constant pressure of 1.0 × 10<sup>5</sup> Pa from 1.0 × 10<sup>−3</sup> m³ to 3.0 × 10<sup>−3</sup> m³. (a) How much work does the gas do? (b) The gas is then compressed back to the original volume along a curved path whose average pressure is 1.4 × 10<sup>5</sup> Pa. What is the net work over the round trip?',
      solution: [
        'Step 1 — (a) principle: constant P, so W = P ΔV.',
        'Step 2 — (a) substitution: W = 1.0 × 10<sup>5</sup> × (3.0 − 1.0) × 10<sup>−3</sup> = 1.0 × 10<sup>5</sup> × 2.0 × 10<sup>−3</sup> = 200 J.',
        'Step 3 — (b) compression: W<sub>back</sub> = P<sub>avg</sub> ΔV = 1.4 × 10<sup>5</sup> × (−2.0 × 10<sup>−3</sup>) = −280 J.',
        'Step 4 — net: W<sub>net</sub> = 200 + (−280) = −80 J. The loop is travelled anticlockwise, so net work is done <em>on</em> the gas.',
        'Answer: the expansion delivers 200 J; the round trip nets −80 J (80 J of work consumed by the gas), illustrating that work depends on the path, not just the endpoints.'
      ]
    },
    keyPoints: [
      'Constant-pressure work: W = P ΔV, exactly the area of the rectangle under the path.',
      'General quasi-static work: W = ∫P dV = area under the P–V curve.',
      'Physics convention: W is work done <em>by</em> the gas; expansion W > 0, compression W < 0. Chemistry reverses the sign.',
      'Quasi-static means slow enough that P is well-defined at every instant.',
      'Free expansion into vacuum does zero work; isochoric (constant-V) processes do zero work.',
      'Work is path-dependent: same endpoints, different curves, different areas.'
    ],
    misconceptions: [
      { wrong: 'Work depends only on the initial and final states.', right: 'Only the area under the <em>whole path</em> counts. Two processes joining the same states can enclose very different areas — the lab lets you compare a constant-pressure route and an isothermal route between identical endpoints.' },
      { wrong: 'A gas expanding into vacuum does work because it moves.', right: 'Work requires a force to act against. Into vacuum there is no resisting pressure, so W = 0. The gas\u2019s energy stays put (for an ideal gas, its temperature does not even change).' },
      { wrong: 'Compression means the work is zero or negative so it \"doesn\u2019t count\".', right: 'It counts with a minus sign: W = −280 J of by-the-gas work is +280 J of on-the-gas work. The sign carries the direction of energy flow, and dropping it destroys the bookkeeping.' }
    ],
    checks: [
      {
        q: 'A gas at 1.0 × 10<sup>5</sup> Pa expands by 2.0 × 10<sup>−3</sup> m³ at constant pressure. The work done by the gas is',
        options: ['50 J', '200 J', '2.0 × 10<sup>5</sup> J', '−200 J'],
        answer: 1,
        explain: 'W = P ΔV = 1.0 × 10<sup>5</sup> × 2.0 × 10<sup>−3</sup> = 200 J. Positive because the gas expands — it pushes the world outward.'
      },
      {
        q: 'On a P–V diagram, the work of any quasi-static process equals',
        options: ['the slope of the curve', 'the area under the curve', 'the length of the curve', 'the area of the rectangle P₁V₁'],
        answer: 1,
        explain: 'Each step contributes P dV — a thin vertical slice of area. Summing the slices is exactly the area under the path from V₁ to V₂.'
      },
      {
        q: 'In the physics sign convention, compressing a gas gives',
        options: ['W > 0 because energy went in', 'W < 0 because the gas did negative work', 'W = 0 because it returned toward its start', 'W = P ΔV > 0'],
        answer: 1,
        explain: 'W is work done <em>by</em> the gas; on compression ΔV < 0, so W = PΔV < 0. The energy certainly entered the gas — as work done <em>on</em> it, the same transaction with the sign flipped.'
      }
    ],
    faq: [
      { q: 'Why does the lab insist on \"quasi-static\"?', a: 'If the piston jerks, the gas near it is briefly at a different pressure from the far side, and no single P exists to integrate. Moving slowly keeps the gas uniform — the price is that truly quasi-static processes take infinite time, so real machines push as gently as they can afford.' },
      { q: 'How can the isothermal work be logarithmic when the rectangle is so simple?', a: 'Along an isotherm, P = nRT/V falls as V grows, so the slices P dV shrink. Integrating 1/V produces the natural logarithm: W = nRT ln(V₂/V₁). Doubling the volume at 300 K for one mole gives 8.314 × 300 × ln 2 ≈ 1729 J.' },
      { q: 'Is the area rule still true for a closed cycle?', a: 'Yes, with a bonus: the net work of a cycle is the area <em>enclosed by the loop</em> — positive clockwise, negative anticlockwise. This single geometric fact is the design target of every engine.' }
    ]
  };

  /* 6.6 — The First Law of Thermodynamics */
  N.content['first-law'] = {
    intro: [
      'James Joule spent his honeymoon, so the story goes, measuring the temperature of waterfalls — proving that falling water\u2019s mechanical energy turned into heat with a fixed exchange rate. His paddle-wheel experiments pinned down the <em>mechanical equivalent of heat</em>: 4.186 J of work for every calorie. Once heat and work were known to be two currencies of the same thing, energy conservation for systems that exchange both became inevitable.',
      'That statement is the first law of thermodynamics: ΔU = Q − W. It is deceptively short. Applied with sign discipline it audits every piston, boiler, compressor and cycle ever built; applied sloppily it produces wrong answers with total confidence. The laboratory below is a live ledger — you choose Q and W for each step, watch ΔU respond, and can drive a full cycle to see ΔU return to exactly zero while Q and W balance in the net.'
    ],
    sections: [
      {
        heading: 'Stating the law with a clean convention',
        body: [
          'For a closed system (fixed amount of gas, say), energy can cross the boundary in exactly two ways: as heat Q (energy transferred because of a temperature difference) and as work W (energy transferred by a force moving a boundary, typically a piston). Since energy is conserved, whatever enters must show up in the internal energy: <strong>ΔU = Q − W</strong>, with Q counted positive when heat flows <em>into</em> the system and W counted positive when the system does work <em>on its surroundings</em> (physics convention). Add 500 J of heat while the gas does 200 J of work and ΔU = 300 J — full stop.',
          'The equation is bookkeeping, not a new force of nature. Its power is that U is a state function: whatever Q and W do along the way, the <em>change</em> in U depends only on the endpoints, so the first law connects any two states regardless of route.'
        ]
      },
      {
        heading: 'The four special cases worth memorising',
        body: [
          'Certain processes recur so often that their first-law shadows should be automatic. <strong>Isochoric</strong> (constant volume): no piston motion, W = 0, so ΔU = Q — all the heat becomes internal energy. <strong>Isothermal</strong> (ideal gas at constant T): U depends only on T, so ΔU = 0 and Q = W — every joule of heat paid in is exported as work. <strong>Adiabatic</strong> (no heat exchange, Q = 0): ΔU = −W — the gas pays for its own expansion out of its internal energy and cools, or banks compression work and warms. <strong>Cyclic</strong>: the system returns to its start, ΔU = 0, so Q<sub>net</sub> = W<sub>net</sub> — the net heat absorbed equals the net work delivered, which is the entire operating principle of heat engines.',
          'These four are not approximations; they are the first law with one term switched off, and each is one slider-move away in the lab.'
        ]
      },
      {
        heading: 'Path dependence made honest',
        body: [
          'Take a gas from state A to state B along two routes. Route 1: heat at constant volume until the temperature of B is reached, then expand isothermally to B\u2019s volume. Route 2: expand isothermally first, then heat at constant volume. Both end at identical (P, V, T) — both give the same ΔU — but the heat and work totals differ, because the areas under the two P–V routes differ. Q and W individually are <em>path</em> quantities; only their difference is anchored.',
          'This is why \"the heat of the gas\" is meaningless but \"the heat added during this process\" is exact. The lab\u2019s step table shows the ledger row by row, and its state audit re-computes U from (3/2)nRT at every stage so you can watch the two bookkeepings stay glued together.'
        ]
      },
      {
        heading: 'Auditing cycles',
        body: [
          'A cycle is any sequence of processes that returns the gas to its initial state. Because U is a state function, <strong>ΔU<sub>cycle</sub> = 0</strong> always — and therefore Q<sub>net</sub> = W<sub>net</sub>. On the P–V diagram, the cycle is a closed loop and W<sub>net</sub> is the enclosed area, positive if clockwise. An engine is nothing but a machine that runs a gas round a clockwise loop: heat Q<sub>h</sub> absorbed in the hot part, Q<sub>c</sub> dumped in the cool part, and the difference delivered as work.',
          'The first law alone does not limit how much of the absorbed heat can become work — that ceiling is the second law\u2019s business, two topics ahead. But every \"impossible engine\" claim is first tested against ΔU = Q − W, and most perpetual-motion proposals fail this trivial audit before physics even gets subtle.'
        ]
      }
    ],
    workedExample: {
      problem: 'A monatomic ideal gas (n = 1.0 mol) undergoes three steps. Step 1: heated by 800 J at constant volume. Step 2: expands and does 300 J of work while absorbing 900 J of heat. Step 3: compressed, with 200 J of work done on the gas and 350 J of heat removed. (a) Find ΔU per step. (b) Is the gas back at its initial state? (c) If the three steps form a cycle, what must the heat in step 3 have been?',
      solution: [
        'Step 1 — given: step 1: Q = +800 J, W = 0. Step 2: Q = +900 J, W = +300 J. Step 3: Q = −350 J, W = −200 J (work done on gas = work by gas with a minus sign).',
        'Step 2 — per-step first law: ΔU₁ = 800 − 0 = +800 J; ΔU₂ = 900 − 300 = +600 J; ΔU₃ = −350 − (−200) = −150 J.',
        'Step 3 — total: ΔU = 800 + 600 − 150 = +1250 J ≠ 0, so the gas is NOT back at its initial state (its temperature is higher by ΔT = 1250/(1.5 × 8.314) = 100 K).',
        'Step 4 — for a true cycle: need ΔU<sub>net</sub> = 0, so Q<sub>net</sub> = W<sub>net</sub> = 0 + 300 − 200 = +100 J, giving Q₃ = 100 − 800 − 900 = −1600 J instead of −350 J.',
        'Answer: ΔU = +800, +600, −150 J; the gas ends 1250 J above its start; making it a cycle requires dumping 1600 J of heat in step 3.'
      ]
    },
    keyPoints: [
      'First law (physics convention): ΔU = Q − W; Q in is positive, W by-the-gas is positive.',
      'Isochoric: W = 0 → ΔU = Q. Isothermal (ideal): ΔU = 0 → Q = W.',
      'Adiabatic: Q = 0 → ΔU = −W (expansion cools the gas, compression warms it).',
      'Cyclic: ΔU = 0 → Q<sub>net</sub> = W<sub>net</sub> = area enclosed by the loop on a P–V diagram.',
      'ΔU is path-independent; Q and W separately are not — only their difference is fixed by the endpoints.',
      'For a monatomic ideal gas, cross-check any ΔU against ΔU = (3/2) n R ΔT.'
    ],
    misconceptions: [
      { wrong: 'The first law says you can\u2019t get more work out than heat in, so it forbids perpetual motion.', right: 'The first law only demands Q − W = ΔU. A machine returning to its start (ΔU = 0) with W > Q<sub>in</sub> passes the first-law audit and fails the <em>second</em> law instead — a subtler rejection.' },
      { wrong: 'Over a cycle everything returns to its start, so the net work must be zero.', right: 'The <em>state</em> returns; the <em>area enclosed</em> by the loop need not. Clockwise cycles deliver net work — that is precisely what an engine is. Only ΔU is guaranteed to vanish.' },
      { wrong: 'Q = 500 J and W = 200 J, so ΔU = 700 J (add them).', right: 'Signs carry the direction of flow: ΔU = Q − W = 300 J. The 200 J left the gas as work done on the surroundings. Adding instead of subtracting is the single most common first-law error.' }
    ],
    checks: [
      {
        q: 'A gas absorbs 500 J of heat and does 200 J of work on its surroundings. Its internal energy changes by',
        options: ['+700 J', '+300 J', '−300 J', '0 J'],
        answer: 1,
        explain: 'ΔU = Q − W = 500 − 200 = +300 J. Energy in minus energy out is the change in the store — the ledger in one line.'
      },
      {
        q: 'In an adiabatic process the gas does +150 J of work. Its internal energy',
        options: ['rises by 150 J', 'falls by 150 J', 'is unchanged', 'doubles'],
        answer: 1,
        explain: 'Adiabatic means Q = 0, so ΔU = −W = −150 J. The expansion is paid for entirely out of the gas\u2019s own energy — it cools.'
      },
      {
        q: 'A cycle consists of steps totalling Q<sub>net</sub> = +450 J. The net work of the cycle is',
        options: ['0 J, because the state returns', '+450 J', '−450 J', 'undetermined'],
        answer: 1,
        explain: 'ΔU<sub>cycle</sub> = 0 forces W<sub>net</sub> = Q<sub>net</sub> = +450 J. The loop must run clockwise on the P–V diagram and enclose exactly this much area.'
      }
    ],
    faq: [
      { q: 'Which sign convention should I use in exams?', a: 'Whichever the paper uses — but declare it. Pakistani boards and most physics texts use ΔU = Q − W with W by the gas; chemistry texts use ΔU = Q + w with w on the system. Both give identical physics when the sign is kept straight.' },
      { q: 'Can the first law predict temperatures?', a: 'Yes, with the ideal-gas link U = (3/2)nRT (monatomic). ΔU from the ledger converts directly into ΔT, which is how the lab\u2019s state audit checks every step.' },
      { q: 'Why is W = 0 in an isochoric step even if the pressure changes hugely?', a: 'Work is P dV — pressure times the change in <em>volume</em>. With the piston pinned, dV = 0 and no amount of pressure can do work, however large it grows.' }
    ]
  };

  /* 6.7 — Isothermal, Adiabatic & Other Processes */
  N.content['thermodynamic-processes'] = {
    intro: [
      'Ask a gas to expand and it will ask you a question first: what do you want held fixed along the way? Hold the temperature and you get an isotherm; hold the pressure, an isobar; pin the volume, an isochor; seal off all heat and let it fend for itself, an adiabat. Four constraints, four differently-shaped paths on the P–V diagram — and four different divisions of the same energy budget between heat, work and internal energy.',
      'This topic characterises the four named processes, derives the adiabatic law P V<sup>γ</sup> = constant that makes adiabats steeper than isotherms, and computes Q, W and ΔU for each. The process explorer in the lab draws all four routes from one starting state on a single P–V diagram and tallies each one, so the geometry and the bookkeeping can be compared line by line.'
    ],
    sections: [
      {
        heading: 'Isothermal: slow expansion in a heat bath',
        body: [
          'An <strong>isothermal</strong> process keeps the temperature constant by keeping the gas in contact with a large heat reservoir throughout — slow enough that heat flows in exactly as fast as work drains it out. On the P–V diagram the path is the hyperbola P V = constant (Boyle\u2019s law, now as a continuous curve). For an ideal gas ΔU = 0, so the first law collapses to Q = W: every joule of work done by the gas is replaced by heat from the bath.',
          'The work integral is <strong>W = n R T ln(V₂/V₁)</strong> — logarithmic because the pressure sags as the volume grows. One mole doubling its volume at 300 K delivers 8.314 × 300 × ln 2 = 1729 J, all of it heat borrowed from the reservoir, none of it from the gas.'
        ]
      },
      {
        heading: 'Adiabatic: the gas pays its own way',
        body: [
          'An <strong>adiabatic</strong> process exchanges no heat with anything: Q = 0, either because the container is insulated or because the change is too fast for heat to matter (sound waves, engine strokes, the first instant of a spray can discharging). The first law gives ΔU = −W, so an expanding adiabatic gas must cool and a compressed one must warm — the bicycle pump effect.',
          'With no heat to buffer it, the pressure falls faster on expansion than an isotherm would allow, and the path obeys <strong>P V<sup>γ</sup> = constant</strong>, with γ = C<sub>p</sub>/C<sub>v</sub> the ratio of molar heat capacities: γ = 5/3 for monatomic gases and 7/5 for diatomic ones like air. Doubling the volume adiabatically from 1.0 × 10<sup>5</sup> Pa drops the pressure to 1.0 × 10<sup>5</sup> × 2<sup>−5/3</sup> = 3.15 × 10<sup>4</sup> Pa — compare the isotherm\u2019s 5.0 × 10<sup>4</sup> Pa. On the P–V diagram the adiabat is visibly <em>steeper</em> than the isotherm through the same point; the companion relations are T V<sup>γ−1</sup> = constant and T<sup>γ</sup> P<sup>1−γ</sup> = constant. The adiabatic work comes out as W = (P₁V₁ − P₂V₂)/(γ − 1).'
        ]
      },
      {
        heading: 'Isobaric and isochoric: the two straight paths',
        body: [
          'An <strong>isobaric</strong> process holds pressure constant (a piston free to move under a fixed load). The path is horizontal on the P–V diagram; the work is the plain rectangle W = P ΔV; and the heat absorbed must both raise U and pay for the work, which is why C<sub>p</sub> exceeds C<sub>v</sub> by exactly R (Mayer\u2019s relation): at constant pressure each mole needs an extra 8.314 J per kelvin to fund the expansion.',
          'An <strong>isochoric</strong> process holds volume fixed (pinned piston): vertical path, W = 0, and Q = ΔU = n C<sub>v</sub> ΔT with C<sub>v</sub> = (3/2)R for monatomic gas. Heating at constant volume is pure banking — every joule lands in U, none leaks out as work.'
        ]
      },
      {
        heading: 'Same destination, different expenses',
        body: [
          'The explorer\u2019s central comparison: take identical starting states and double the volume four ways. Isothermal: W = 1729 J, all supplied as heat, ΔU = 0. Isobaric: W = P₁V₁ = 2494 J (the largest), plus ΔU = 3741 J for the doubled temperature — Q = 6235 J, the biggest bill. Adiabatic: Q = 0, the gas pays W = 1385 J out of its own cooling from 300 K to 189 K. Isochoric: no volume change at all — it is the control case with W = 0.',
          'The deep pattern: <em>ΔU depends only on the endpoints</em> (here, on ΔT), while Q and W are shuffled by the path. Note especially the isobaric–isochoric pair reaching the same final temperature: same ΔU = 3741 J, but the isobaric route had to absorb an extra 2494 J to fund its piston\u2019s travel.'
        ]
      }
    ],
    workedExample: {
      problem: 'One mole of a monatomic ideal gas starts at P₁ = 1.0 × 10<sup>5</sup> Pa, T₁ = 300 K (so V₁ = nRT₁/P₁ = 2.494 × 10<sup>−2</sup> m³) and doubles its volume. Compare (a) isothermal and (b) adiabatic expansion: final pressure, final temperature, Q, W, ΔU.',
      solution: [
        'Step 1 — (a) isothermal: T₂ = 300 K, P₂ = P₁/2 = 5.0 × 10<sup>4</sup> Pa. W = nRT ln 2 = 8.314 × 300 × 0.6931 = 1729 J. ΔU = 0, so Q = +1729 J.',
        'Step 2 — (b) adiabatic with γ = 5/3: P₂ = P₁ 2<sup>−γ</sup> = 1.0 × 10<sup>5</sup> × 2<sup>−5/3</sup> = 3.15 × 10<sup>4</sup> Pa.',
        'Step 3 — (b) temperature: T₂ = T₁ 2<sup>−(γ−1)</sup> = 300 × 2<sup>−2/3</sup> = 189 K.',
        'Step 4 — (b) energies: Q = 0; ΔU = (3/2) n R ΔT = 1.5 × 8.314 × (189 − 300) = −1385 J; W = −ΔU = +1385 J.',
        'Answer: isothermal ends at 5.0 × 10<sup>4</sup> Pa, 300 K with Q = W = 1729 J; adiabatic ends lower — 3.15 × 10<sup>4</sup> Pa, 189 K — with W = 1385 J taken entirely from the gas. The adiabat\u2019s steeper fall is the cooling made visible.'
      ]
    },
    keyPoints: [
      'Isothermal: P V = const, ΔU = 0, Q = W = n R T ln(V₂/V₁) — needs a heat bath and time.',
      'Adiabatic: Q = 0, P V<sup>γ</sup> = const, T V<sup>γ−1</sup> = const; expansion cools, compression warms.',
      'γ = C<sub>p</sub>/C<sub>v</sub>: 5/3 monatomic, 7/5 diatomic; adiabats are steeper than isotherms.',
      'Isobaric: W = P ΔV (largest work for a given expansion); Q = n C<sub>p</sub> ΔT with C<sub>p</sub> = C<sub>v</sub> + R.',
      'Isochoric: W = 0; Q = ΔU = n C<sub>v</sub> ΔT; C<sub>v</sub> = (3/2)R for monatomic gas.',
      'ΔU depends only on endpoints (ΔT); Q and W are redistributed by the path.'
    ],
    misconceptions: [
      { wrong: 'Adiabatic means the temperature stays constant.', right: 'That is isothermal. Adiabatic means no heat is exchanged (Q = 0) — and because the gas then pays for expansion from its own energy, its temperature swings the hardest of all four processes.' },
      { wrong: 'An isothermal expansion does no work because ΔU = 0.', right: 'ΔU = 0 forces Q = W, not W = 0. The isothermal work nRT ln(V₂/V₁) is substantial — 1729 J for the textbook doubling — it is simply all imported as heat.' },
      { wrong: 'γ is a universal constant of all gases.', right: 'γ counts the ways a molecule can store energy: 5/3 for monatomic, 7/5 for diatomic at room temperature, lower still for polyatomic. Changing γ in the lab visibly changes how steep the adiabat is.' }
    ],
    checks: [
      {
        q: 'One mole of ideal gas expands isothermally at 300 K, doubling its volume. The work done by the gas is about',
        options: ['1729 J', '2494 J', '8314 J', '0 J'],
        answer: 0,
        explain: 'W = nRT ln 2 = 1 × 8.314 × 300 × 0.6931 ≈ 1729 J — the logarithm comes from the sagging pressure along the hyperbola.'
      },
      {
        q: 'A monatomic gas doubles its volume adiabatically from 1.0 × 10<sup>5</sup> Pa. The final pressure is about',
        options: ['5.0 × 10<sup>4</sup> Pa (halved)', '3.15 × 10<sup>4</sup> Pa', '6.3 × 10<sup>4</sup> Pa', 'unchanged'],
        answer: 1,
        explain: 'P₂ = P₁ 2<sup>−γ</sup> = 1.0 × 10<sup>5</sup> × 2<sup>−5/3</sup> ≈ 3.15 × 10<sup>4</sup> Pa. Below the isothermal 5.0 × 10<sup>4</sup> Pa because the gas also cooled.'
      },
      {
        q: 'Why is an adiabat steeper than an isotherm through the same point?',
        options: ['Because no work is possible adiabatically', 'Because the temperature drops as the gas expands, pulling the pressure down further', 'Because γ is always less than 1', 'Because the volume cannot change'],
        answer: 1,
        explain: 'On an isotherm only the 1/V dilution lowers P. Adiabatically the gas also cools (ΔU = −W), so P = nRT/V is hit by a falling T as well as a growing V — a double decrease, hence the steeper curve.'
      }
    ],
    faq: [
      { q: 'How fast must a process be to count as adiabatic?', a: 'Fast compared with the heat-leakage timescale of the container. Sound compressions last microseconds — adiabatic. A piston stroke in an engine is a few tens of milliseconds — nearly adiabatic. A slow syringe in your palm — isothermal-ish. It is a race between the process and the heat flow.' },
      { q: 'Where do 5/3 and 7/5 come from?', a: 'From counting energy storage modes: monatomic molecules have 3 translational modes, giving C<sub>v</sub> = (3/2)R and γ = (5/2)R ÷ (3/2)R = 5/3. Diatomic molecules add 2 rotations at room temperature: C<sub>v</sub> = (5/2)R, γ = 7/5.' },
      { q: 'Can a real process be exactly isothermal or adiabatic?', a: 'Only approximately — they are ideal limits (infinitely slow with a perfect bath; perfectly insulated or infinitely fast). Engineering speaks of \"nearly isothermal\" and \"nearly adiabatic\" stages, and the ideal versions set the reference behaviour.' }
    ]
  };

  /* 6.8 — Heat Engines & Thermal Efficiency */
  N.content['heat-engines'] = {
    intro: [
      'A steam locomotive, a car engine, a power-station turbine and the sea breeze are all running the same scam: absorb heat from a hot place, convert part of it to work, and dump the remainder somewhere cooler. The device that does this in a cycle is a <strong>heat engine</strong>, and the fraction of the absorbed heat it converts to work — its efficiency — is the number entire industries are built to nudge upward.',
      'This topic lays out the energy-flow diagram that defines every engine, defines efficiency η = W/Q<sub>h</sub> = 1 − Q<sub>c</sub>/Q<sub>h</sub>, and confronts the stubborn fact that no engine ever built, or buildable, converts all the heat. The waste is not an engineering blemish; it is the second law collecting its fee. The laboratory animates the energy flow and pays out the efficiency live as you move the reservoir temperatures.'
    ],
    sections: [
      {
        heading: 'The three-part anatomy of an engine',
        body: [
          'Every cyclic heat engine, however complicated its machinery, reduces to the same diagram: a <strong>hot reservoir</strong> at temperature T<sub>h</sub> supplies heat Q<sub>h</sub>; the <strong>working substance</strong> (steam, fuel-air mixture, refrigerant) goes around a cycle and delivers net work W; a <strong>cold reservoir</strong> at T<sub>c</sub> receives the exhaust heat Q<sub>c</sub>. Because the working substance returns to its initial state each cycle, its internal energy change is zero, and the first law gives W = Q<sub>h</sub> − Q<sub>c</sub> exactly: the work is the difference between what came in hot and what left cold.',
          'The reservoirs are idealisations — bodies so large that a heat withdrawal or deposit barely changes their temperature — but the furnace flame and the cooling tower of a power plant play the roles faithfully.'
        ]
      },
      {
        heading: 'Efficiency: the score that matters',
        body: [
          'Thermal efficiency is net work out divided by heat in: <strong>η = W/Q<sub>h</sub> = (Q<sub>h</sub> − Q<sub>c</sub>)/Q<sub>h</sub> = 1 − Q<sub>c</sub>/Q<sub>h</sub></strong>. It is a pure ratio, always below 1 for a cycle that must dump heat. An engine absorbing 1000 J per cycle and exhausting 600 J delivers W = 400 J at η = 40%.',
          'Read the formula as an audit: efficiency improves only by shrinking the fraction you must dump. This immediately explains engine design — high combustion temperatures (bigger Q<sub>h</sub> per unit of fuel, and a higher T<sub>h</sub> for the Carnot ceiling ahead) and effective low-temperature exhaust. It also explains why \"just add more fuel\" does nothing for efficiency: it scales W and Q<sub>h</sub> together.'
        ]
      },
      {
        heading: 'Why 100% is forbidden',
        body: [
          'A perfect engine would take Q<sub>h</sub> from the hot reservoir and return it all as work, dumping nothing — a <strong>single-reservoir engine</strong>. The Kelvin–Planck statement of the second law forbids exactly this: no cyclic device can convert heat entirely into work with no other effect. The cold exhaust is not a design flaw; it is the toll the universe charges for converting heat\u2019s disordered energy into ordered motion.',
          'This is why no power station, however lavishly engineered, runs at even 50% of the heat it buys, and why \"engine efficiency 100%\" is the signature of a perpetual-motion proposal. The ceiling on η between two given reservoirs is the Carnot limit of the next topic — but the finite exhaust Q<sub>c</sub> > 0 is already fixed here.'
        ]
      },
      {
        heading: 'Real engines and real numbers',
        body: [
          'Typical thermal efficiencies: a petrol (spark-ignition) engine manages roughly 25–30%; a diesel, running hotter and leaner, 35–40%; a combined-cycle gas power station reaches about 55–60% by stacking a steam turbine on the gas turbine\u2019s exhaust; the humble steam locomotive managed a few percent. The gap to the Carnot ceiling is spent on friction, finite-time heat transfer (real cycles cannot dawdle like ideal ones), and the irreversibilities of real fluids.',
          'Efficiency is not power and not economy of fuel per se — it is work per unit of heat bought. In the lab, sliding the reservoir temperatures moves the ceiling; the engine quality slider decides how much of that ceiling a realistic machine actually achieves, and the meters keep the first-law audit visible at all times.'
        ]
      }
    ],
    workedExample: {
      problem: 'A heat engine absorbs 1200 J of heat per cycle from its hot reservoir and exhausts 850 J to the cold reservoir. (a) Find the work delivered and the efficiency. (b) The exhaust is improved to 600 J. What are the new W and η? (c) What heat input would be needed to deliver the same work as (b) at the original efficiency?',
      solution: [
        'Step 1 — (a) first-law audit of the cycle: W = Q<sub>h</sub> − Q<sub>c</sub> = 1200 − 850 = 350 J.',
        'Step 2 — (a) efficiency: η = W/Q<sub>h</sub> = 350/1200 = 0.292, about 29%. (Check: 1 − Q<sub>c</sub>/Q<sub>h</sub> = 1 − 850/1200 = 0.292.)',
        'Step 3 — (b) improved exhaust: W = 1200 − 600 = 600 J; η = 600/1200 = 0.50. Same heat bought, nearly double the work.',
        'Step 4 — (c) at η = 0.292, delivering W = 600 J needs Q<sub>h</sub> = W/η = 600/0.292 = 2055 J.',
        'Answer: (a) W = 350 J, η ≈ 29%; (b) W = 600 J, η = 50%; (c) 2055 J — more fuel, or better engineering: the same work for very different bills.'
      ]
    },
    keyPoints: [
      'Engine anatomy: hot reservoir supplies Q<sub>h</sub>, cycle delivers W, cold reservoir receives Q<sub>c</sub>.',
      'Cycle audit (first law): W = Q<sub>h</sub> − Q<sub>c</sub> — work is the difference of the two heat streams.',
      'Efficiency: η = W/Q<sub>h</sub> = 1 − Q<sub>c</sub>/Q<sub>h</sub>, always < 1 for a real engine.',
      'Second law (Kelvin–Planck): no cyclic engine converts heat entirely into work; Q<sub>c</sub> > 0 is compulsory.',
      'Real numbers: petrol ≈ 25–30%, diesel ≈ 35–40%, best combined-cycle plants ≈ 60%.',
      'Efficiency is a ratio, not a power rating — more fuel scales W and Q<sub>h</sub> together.'
    ],
    misconceptions: [
      { wrong: 'A perfectly engineered, frictionless engine could reach 100% efficiency.', right: 'Frictionless would help, but the Kelvin–Planck statement forbids zero exhaust <em>in principle</em>. Even an ideal engine must dump Q<sub>c</sub> to a colder reservoir; the second law is not an engineering complaint.' },
      { wrong: 'The waste heat Q<sub>c</sub> is heat that was wasted through poor insulation.', right: 'Q<sub>c</sub> is the thermodynamic exhaust — energy that must leave as heat for the cycle to close. Better insulation redirects a little of it, but the cycle cannot keep it all and still turn.' },
      { wrong: 'An engine with η = 40% and one with η = 30%: the first is more powerful.', right: 'Efficiency says nothing about rate. A giant slow generator at 35% can out-power a motorcycle engine at 30% by orders of magnitude. Power is work per second; efficiency is work per joule of heat.' }
    ],
    checks: [
      {
        q: 'An engine absorbs Q<sub>h</sub> = 1000 J per cycle and exhausts Q<sub>c</sub> = 600 J. Its work output and efficiency are',
        options: ['400 J and 40%', '400 J and 60%', '600 J and 60%', '1600 J and 62.5%'],
        answer: 0,
        explain: 'W = 1000 − 600 = 400 J and η = W/Q<sub>h</sub> = 400/1000 = 40%. The 600 J is the compulsory toll, not a loss you can eliminate.'
      },
      {
        q: 'The Kelvin–Planck statement of the second law says that',
        options: ['heat cannot be converted to work at all', 'no cyclic engine can convert heat entirely into work', 'engines cannot exceed 50% efficiency', 'cold reservoirs are optional'],
        answer: 1,
        explain: 'Some heat can always become work — that is an engine. What is forbidden is the <em>complete</em> conversion in a cycle with no other effect: every engine must exhaust.'
      },
      {
        q: 'You double the fuel burned per cycle in an engine whose efficiency stays the same. The work per cycle',
        options: ['stays the same', 'doubles', 'halves', 'quadruples'],
        answer: 1,
        explain: 'η = W/Q<sub>h</sub> is unchanged, so W = η Q<sub>h</sub> doubles with Q<sub>h</sub>. Efficiency is bought with temperature ratios and design, not with fuel quantity.'
      }
    ],
    faq: [
      { q: 'Is a refrigerator an engine run backwards?', a: 'Yes in structure — it uses work to pump heat from cold to hot. It is the next-but-one topic, and its \"efficiency\" (COP) can exceed 1 without violating anything, because it moves heat rather than creating work.' },
      { q: 'Why do power stations have those huge cooling towers?', a: 'They are the cold reservoir. The cycle\u2019s exhaust heat must go somewhere, and evaporating water is the cheapest way to dump it — visible proof that Q<sub>c</sub> is not optional.' },
      { q: 'What is the difference between thermal efficiency and mechanical efficiency?', a: 'Thermal efficiency is work out divided by heat in. Mechanical efficiency further discounts for friction in bearings and transmission. Both are below the Carnot ceiling, each for its own reasons.' }
    ]
  };

  /* 6.9 — The Carnot Cycle & Carnot's Theorem */
  N.content['carnot'] = {
    intro: [
      'In 1824, decades before the second law was written down, a 28-year-old French engineer named Sadi Carnot asked a dangerously simple question: of all possible engines running between a given furnace and a given river, what is the most work any of them could possibly deliver per joule of heat? His answer — a cycle of four ideal, frictionless, infinitely-slow strokes — is the ceiling under which every engine ever built has lived, and ever will.',
      'This topic walks the four Carnot strokes (two isotherms, two adiabats), tallies the heat and work of each, and emerges with the most famous formula of applied thermodynamics: η<sub>C</sub> = 1 − T<sub>c</sub>/T<sub>h</sub>, depending on nothing but the two reservoir temperatures. The laboratory draws the cycle stroke by stroke and proves the efficiency from your own tallies.'
    ],
    sections: [
      {
        heading: 'The four strokes of the ideal engine',
        body: [
          'The Carnot cycle runs a gas through four quasi-static strokes between reservoirs at T<sub>h</sub> and T<sub>c</sub>. <strong>Stroke 1 — isothermal expansion at T<sub>h</sub></strong>: the gas touches the hot reservoir and expands from V₁ to V₂, absorbing Q<sub>h</sub> = n R T<sub>h</sub> ln(V₂/V₁) and converting all of it to work (ΔU = 0). <strong>Stroke 2 — adiabatic expansion</strong>: insulated now, the gas keeps expanding until its temperature falls from T<sub>h</sub> to T<sub>c</sub>, paying for the work entirely from its internal energy. <strong>Stroke 3 — isothermal compression at T<sub>c</sub></strong>: touching the cold reservoir, the gas is squeezed while heat Q<sub>c</sub> = n R T<sub>c</sub> ln(V₃/V₄) is drained out of it — the compulsory exhaust. <strong>Stroke 4 — adiabatic compression</strong>: insulated again, squeezed until its temperature rises back to T<sub>h</sub> and the cycle closes exactly where it began.',
          'Every stroke is reversible: slow, frictionless, and with the gas always infinitesimally close to equilibrium with whatever it touches. That is what makes the cycle a thought experiment worth taking seriously — it is the standard against which messy reality is measured.'
        ]
      },
      {
        heading: 'The tally: efficiency from bookkeeping',
        body: [
          'Add up the four strokes. The two adiabats contribute equal and opposite changes in U (they cancel over the cycle, as everything must). The heat bookkeeping leaves exactly Q<sub>h</sub> = n R T<sub>h</sub> ln r absorbed hot and Q<sub>c</sub> = n R T<sub>c</sub> ln r dumped cold, where r is the volume ratio of each isotherm — the same r, because the adiabats are arranged to close the loop. The net work is W = Q<sub>h</sub> − Q<sub>c</sub> = n R (T<sub>h</sub> − T<sub>c</sub>) ln r, and the efficiency collapses to <strong>η<sub>C</sub> = 1 − T<sub>c</sub>/T<sub>h</sub></strong>.',
          'The volume ratio cancels — an engine cannot cheat by expanding more; only the reservoir temperatures matter. Between 500 K and 300 K the ceiling is 40%, full stop. Between 800 K and 300 K it is 62.5%. Notice the formula\u2019s demand: absolute temperatures in kelvin. Using Celsius produces nonsense (η = 1 − 27/227 = 88% for a warm kitchen engine).'
        ]
      },
      {
        heading: 'Carnot\u2019s theorem: the unbeatable ceiling',
        body: [
          '<strong>Carnot\u2019s theorem</strong>: no engine operating between two given reservoirs can be more efficient than a Carnot engine between them, and every reversible engine between those reservoirs has exactly the Carnot efficiency — whatever its working substance, its pressure range or its engineering. The proof is the classic reductio: if some engine X beat Carnot, you could drive the Carnot cycle backwards as a heat pump using part of X\u2019s output, and the pair would ferry heat from cold to hot with no net work — violating the second law.',
          'The theorem converts thermodynamics into a design brief: to raise the ceiling, raise T<sub>h</sub> or lower T<sub>c</sub>. This is why materials that survive hotter turbine blades are worth fortunes, and why power stations sit by rivers. Real engines run well below the ceiling because friction and finite-speed heat transfer are irreversibilities — each one a small, permanent tax the ideal cycle refuses to pay.'
        ]
      },
      {
        heading: 'The T<sub>c</sub> → 0 limit, and why it stays a limit',
        body: [
          'The formula tempts: set T<sub>c</sub> = 0 and η → 100%. Two facts hold the line. First, the exhaust heat Q<sub>c</sub> = n R T<sub>c</sub> ln r shrinks to zero only as the cold temperature itself does — reaching T<sub>c</sub> = 0 K would require a reservoir at absolute zero, which the third law of thermodynamics declares unattainable in any finite number of steps. Second, every step of the Carnot cycle is reversible only in the limit of infinite slowness; a zero-temperature isotherm would demand infinite time.',
          'So the ceiling approaches but never reaches unity, and practical engines sit well below it. In the lab, sliding T<sub>c</sub> down shows the efficiency climbing — and the efficiency-versus-ratio plot makes the straight line η = 1 − T<sub>c</sub>/T<sub>h</sub> visible as the boundary no engine crosses.'
        ]
      }
    ],
    workedExample: {
      problem: 'A Carnot engine runs between a hot reservoir at 500 K and a cold reservoir at 300 K. (a) Find its maximum efficiency. (b) If it absorbs 2000 J of heat per cycle, how much work does it deliver and how much heat does it dump? (c) A real engine works between the same reservoirs at 25% efficiency — what fraction of the Carnot ceiling does it achieve?',
      solution: [
        'Step 1 — (a) Carnot formula: η<sub>C</sub> = 1 − T<sub>c</sub>/T<sub>h</sub> = 1 − 300/500 = 1 − 0.6 = 0.40, i.e. 40%.',
        'Step 2 — (b) work: W = η Q<sub>h</sub> = 0.40 × 2000 = 800 J.',
        'Step 3 — (b) exhaust: Q<sub>c</sub> = Q<sub>h</sub> − W = 2000 − 800 = 1200 J (check: Q<sub>c</sub>/Q<sub>h</sub> = T<sub>c</sub>/T<sub>h</sub> = 0.6).',
        'Step 4 — (c) fraction of ceiling: 0.25/0.40 = 0.625 — the real engine achieves 62.5% of the theoretical maximum, a typical figure for machinery that must run at finite speed.',
        'Answer: 40% ceiling; 800 J of work and 1200 J of exhaust per cycle; the real engine reaches 62.5% of Carnot.'
      ]
    },
    keyPoints: [
      'Four strokes: isothermal expansion at T<sub>h</sub>, adiabatic expansion to T<sub>c</sub>, isothermal compression at T<sub>c</sub>, adiabatic compression back.',
      'Heat bookkeeping: Q<sub>h</sub> = n R T<sub>h</sub> ln r, Q<sub>c</sub> = n R T<sub>c</sub> ln r; W<sub>net</sub> = n R (T<sub>h</sub> − T<sub>c</sub>) ln r.',
      'Carnot efficiency: η<sub>C</sub> = 1 − T<sub>c</sub>/T<sub>h</sub> — kelvin only; independent of the working substance.',
      'Carnot\u2019s theorem: no engine between the same reservoirs can exceed it; all reversible engines achieve it.',
      'Raising the ceiling means raising T<sub>h</sub> or lowering T<sub>c</sub>; the volume ratio cancels out.',
      'T<sub>c</sub> = 0 would give η = 1 but is unattainable (third law); real engines fall short through irreversibility.'
    ],
    misconceptions: [
      { wrong: 'A cleverly designed real engine could beat the Carnot efficiency.', right: 'Carnot\u2019s theorem is not an engineering benchmark but a logical consequence of the second law. Between fixed reservoirs, beating it would let you build a cold-to-hot heat pump powered by the surplus — a forbidden arrangement.' },
      { wrong: 'You can use Celsius in η = 1 − T<sub>c</sub>/T<sub>h</sub> if you are consistent.', right: 'Consistency does not save you: with °C the \"zero\" is arbitrary, and the formula would give 1 − 27/227 ≈ 88% for a 25 °C-to-227 °C engine whose true ceiling is 40%. Only kelvin measures temperature from true zero.' },
      { wrong: 'The Carnot engine is a good practical design.', right: 'It is deliberately impractical — infinitely slow, frictionless strokes make its power output essentially zero. Its value is as a ceiling and a proof standard, not a blueprint.' }
    ],
    checks: [
      {
        q: 'A Carnot engine operates between 500 K and 300 K. Its efficiency is',
        options: ['40%', '60%', '20%', '88%'],
        answer: 0,
        explain: 'η = 1 − 300/500 = 0.40. The same temperatures entered in Celsius (227 and 27) would wrongly suggest 88% — kelvin is not optional here.'
      },
      {
        q: 'Two reversible engines, one using steam and one using helium, run between the same two reservoirs. Their efficiencies are',
        options: ['different, because the working substances differ', 'identical, both equal to 1 − T<sub>c</sub>/T<sub>h</sub>', 'higher for the lighter gas', 'impossible to compare'],
        answer: 1,
        explain: 'Carnot\u2019s theorem: every reversible engine between the same reservoirs has the same efficiency, whatever the working substance. The reservoir temperatures alone set the ceiling.'
      },
      {
        q: 'Why does no real engine reach the Carnot efficiency?',
        options: ['Because fuels are imperfect', 'Because friction and finite-speed heat transfer are irreversibilities', 'Because the formula is only approximate', 'Because real engines have no cold reservoir'],
        answer: 1,
        explain: 'The Carnot cycle demands perfectly reversible strokes — infinite time, no friction, no temperature gaps during heat transfer. Real machines must run fast and touch real surfaces, and every shortcut drops them below the line.'
      }
    ],
    faq: [
      { q: 'Why does the volume ratio cancel in the efficiency?', a: 'Both isotherms use the same ratio r (the adiabats are forced to close the loop), so it appears in both Q<sub>h</sub> and Q<sub>c</sub> and divides out. Expanding more buys more work per cycle but buys proportionally more heat — the ratio is fixed by the temperatures alone.' },
      { q: 'What does \"reversible\" mean precisely?', a: 'A reversible process can be run backward with no trace left on the universe: no friction, no heat flow across a finite temperature difference, no turbulence. The Carnot cycle is the only cycle built entirely from such strokes, which is exactly why it is unbeatable.' },
      { q: 'Is the Carnot ceiling why electric cars look better?', a: 'Different accounting: electric drivetrains avoid a heat engine entirely, moving the thermodynamics to the power station. The Carnot limit still governs wherever heat is converted to work — including the plant that charged the battery.' }
    ]
  };

  /* 6.10 — Refrigerators & Heat Pumps */
  N.content['refrigerator'] = {
    intro: [
      'A refrigerator is a heat engine with its gears reversed. Instead of letting heat flow downhill from hot to cold and skimming off work, you feed in work and pump heat uphill — out of the cold box, into the warm kitchen. The inside gets colder, the kitchen gets (slightly) warmer, and the electricity meter records the effort. Nothing about this violates the second law, because the heat never moves cold-to-hot on its own: you pay.',
      'The measure of a refrigerator is not efficiency but the <strong>coefficient of performance</strong>: how many joules of heat are removed from the cold box per joule of work spent. This topic builds the reversed energy-flow diagram, defines COP = Q<sub>c</sub>/W, derives the Carnot limit COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>), and explains the everyday economics of the temperature gap.'
    ],
    sections: [
      {
        heading: 'The reversed cycle and its energy flows',
        body: [
          'A refrigerator\u2019s working substance (a refrigerant) circulates through four stages: it evaporates inside the cold box, absorbing heat Q<sub>c</sub> from your food at the low temperature; a compressor squeezes the vapour, doing work W on it; the hot, compressed fluid condenses in the coils on the back, dumping Q<sub>h</sub> into the room; a throttle lets it expand and cool, ready to return. The first law over one cycle (ΔU = 0) gives the bookkeeping identity: <strong>Q<sub>h</sub> = Q<sub>c</sub> + W</strong> — everything dumped into the room is either heat stolen from the box or the work you paid, converted to heat on the way through.',
          'This identity has a domestic consequence: leave the fridge door open and the kitchen warms overall, because the work W keeps arriving as extra heat even while the box stops being cold. A fridge cannot \"make cold\" — cold is not a substance; it moves heat, and pays rent in work.'
        ]
      },
      {
        heading: 'Coefficient of performance',
        body: [
          'The figure of merit for cooling is <strong>COP = Q<sub>c</sub>/W</strong> — joules of heat removed per joule of work spent. Unlike engine efficiency, COP can exceed 1, and good refrigerators reach 3–5. This is not a violation of energy conservation: the work is not being converted into heat, it is the pumping cost for moving a larger stream of heat that already existed. Compare a bucket brigade: one person\u2019s effort moves a hundred buckets.',
          'For heat pumps — the same machine run to heat a building — the figure of merit is COP<sub>heating</sub> = Q<sub>h</sub>/W = (Q<sub>c</sub> + W)/W = 1 + COP<sub>cooling</sub>: every joule of electricity returns as a joule of delivered heat <em>plus</em> the heat harvested from outside. This is why a heat pump beats any resistive heater, which is stuck at exactly 1.'
        ]
      },
      {
        heading: 'The Carnot limit for refrigerators',
        body: [
          'Run the Carnot cycle backwards and you get the best possible refrigerator between two temperatures. The same bookkeeping that gave η<sub>C</sub> = 1 − T<sub>c</sub>/T<sub>h</sub> now gives <strong>COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>)</strong>, with temperatures in kelvin. A cold box at 273 K (0 °C) in a kitchen at 303 K (30 °C) has COP<sub>max</sub> = 273/30 = 9.1: in principle, 9.1 J of heat removed per joule of work. A deep freezer at 255 K (−18 °C) in the same kitchen gets only 255/48 = 5.3 — the gap widened, and the tax rose.',
          'The pattern to internalise: <em>COP collapses as the gap widens</em>. Pumping heat across a small difference is cheap; across a big difference, expensive. In the limit T<sub>c</sub> → 0 the ideal COP goes to zero — no finite machine can pump heat from absolute zero, the mirror image of the engine efficiency approaching one.'
        ]
      },
      {
        heading: 'The economics of the gap',
        body: [
          'Real refrigerators achieve a fraction of COP<sub>max</sub> (typically 30–50%), losing the rest to compressor friction, heat exchangers that need temperature differences to function, and the throttling loss. The design consequences follow directly from the formula: keep the condenser coils clean and well-ventilated (lowers effective T<sub>h</sub>), keep the freezer full and the door shut (raises effective Q<sub>c</sub> per cycle), and do not over-cool (every degree shaved off T<sub>c</sub> raises the bill disproportionately).',
          'The same physics sizes district heat pumps and explains why geothermal installations bury their cold-side loops underground: even in winter, the ground a few metres down sits near 280 K, a far better heat source than −10 °C air, and COP<sub>max</sub> = 280/(295 − 280) ≈ 19 versus 263/(295 − 263) ≈ 8 for air-source on a cold day.'
        ]
      }
    ],
    workedExample: {
      problem: 'A kitchen at 303 K (30 °C) contains a refrigerator whose cold box is at 273 K (0 °C). (a) Find the ideal COP. (b) A real fridge achieves 3.0; per cycle it removes 900 J from the box — how much work does it consume and how much heat does it dump into the kitchen? (c) The freezer section runs at 255 K (−18 °C). What is its ideal COP?',
      solution: [
        'Step 1 — (a) Carnot limit: COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>) = 273/(303 − 273) = 273/30 = 9.1.',
        'Step 2 — (b) work: W = Q<sub>c</sub>/COP = 900/3.0 = 300 J.',
        'Step 3 — (b) exhaust: Q<sub>h</sub> = Q<sub>c</sub> + W = 900 + 300 = 1200 J into the kitchen.',
        'Step 4 — (c) freezer: COP<sub>max</sub> = 255/(303 − 255) = 255/48 = 5.3.',
        'Answer: ideal COP 9.1; the real fridge spends 300 J per cycle to move 900 J and dumps 1200 J into the room; the colder freezer\u2019s ceiling drops to 5.3 — widening the gap always costs.'
      ]
    },
    keyPoints: [
      'A refrigerator is an engine reversed: work W in pumps heat Q<sub>c</sub> from cold to hot.',
      'Cycle identity: Q<sub>h</sub> = Q<sub>c</sub> + W — the room receives both the stolen heat and the work.',
      'COP (cooling) = Q<sub>c</sub>/W can exceed 1 without violating any law: it moves heat, it does not create it.',
      'COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>) in kelvin — the Carnot limit run backwards.',
      'Widening the inside–outside gap lowers COP: deep freezing costs disproportionately more.',
      'Heat pumps: COP<sub>heating</sub> = Q<sub>h</sub>/W = 1 + COP<sub>cooling</sub>; always beats resistive heating (COP = 1).'
    ],
    misconceptions: [
      { wrong: 'A COP of 4 violates conservation of energy — more heat moved than work supplied.', right: 'The work is not converted into the heat; it is the fee for transporting heat that already exists. Energy accounting closes exactly: Q<sub>h</sub> = Q<sub>c</sub> + W. The second law permits any COP below T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>).' },
      { wrong: 'Leaving the refrigerator door open cools the kitchen.', right: 'With the door open the box stops being cold while the compressor keeps working; the kitchen receives Q<sub>c</sub> + W on balance — net warming by W. The fridge is a room heater with a cold spot inside.' },
      { wrong: 'A colder freezer costs the same to run as a mildly cool one.', right: 'COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>) punishes every extra degree of gap: 273/30 = 9.1 versus 255/48 = 5.3 in a 303 K kitchen. The deep-freeze tax is real and disproportionate.' }
    ],
    checks: [
      {
        q: 'The cold box is at 273 K and the room at 303 K. The best possible coefficient of performance is about',
        options: ['9.1', '3.0', '1.1', '0.11'],
        answer: 0,
        explain: 'COP<sub>max</sub> = 273/(303 − 273) = 9.1. Nine joules of heat pumped per joule of work — in the ideal limit only; real machines land well below.'
      },
      {
        q: 'A refrigerator consumes 200 J of work and removes 600 J of heat from its interior. The heat delivered to the room is',
        options: ['400 J', '600 J', '800 J', '200 J'],
        answer: 2,
        explain: 'Q<sub>h</sub> = Q<sub>c</sub> + W = 600 + 200 = 800 J. The room always gets more than was stolen from the box — the work joins the stream.'
      },
      {
        q: 'Widening the temperature gap between inside and outside causes the ideal COP to',
        options: ['increase', 'decrease', 'stay the same', 'become negative'],
        answer: 1,
        explain: 'COP<sub>max</sub> = T<sub>c</sub>/(T<sub>h</sub> − T<sub>c</sub>) shrinks as the denominator grows: pumping heat uphill across a bigger difference costs more work per joule moved.'
      }
    ],
    faq: [
      { q: 'How can a heat pump deliver 4 kW of heating with 1 kW of electricity?', a: 'Because it is not generating the heat — it is harvesting 3 kW from the outside air (even cold air holds thermal energy) and adding the 1 kW of work. The books balance: 4 kW in, 4 kW out.' },
      { q: 'Why does the refrigerator\u2019s exhaust feel warm?', a: 'That is Q<sub>h</sub> = Q<sub>c</sub> + W leaving the condenser coils. The warmth is the signature of the whole transaction — everything taken from the box plus everything the compressor spent.' },
      { q: 'What limits a real fridge from reaching COP 9?', a: 'The same irreversibilities that dog engines: the compressor has friction, the heat exchangers need finite temperature differences to pass heat at finite rates, and the throttle wastes pressure irreversibly. Reality collects roughly half to two-thirds of the ideal.' }
    ]
  };

  /* 6.11 — Entropy & the Second Law */
  N.content['entropy-second-law'] = {
    intro: [
      'Stir cream into coffee and it swirls, mixes, and settles into a uniform tan — and never, in the entire history of beverages, has a cup of milky coffee separated itself back into black and white. Nothing in Newton\u2019s laws, which work equally well backwards, forbids the un-mixing. What forbids it is statistics — and the quantity that measures it is entropy, the concept that gave time its direction.',
      'This topic states the second law in its two classical forms, defines entropy change by ΔS = Q<sub>rev</sub>/T for reversible heat exchange, connects it to the counting of molecular arrangements (S = k ln W), and shows why the total entropy of the universe never decreases. The laboratory makes the statistics visible: open the partition between two chambers and watch the gases mix — and never unmix — while a live microstate counter translates what you see into joules per kelvin.'
    ],
    sections: [
      {
        heading: 'Two statements of the second law',
        body: [
          'The second law of thermodynamics can be stated in several equivalent ways, each forbidding something intuition might allow. The <strong>Clausius statement</strong>: heat never flows spontaneously from a colder to a hotter body — you can move heat uphill (a refrigerator) only by paying work. The <strong>Kelvin–Planck statement</strong>: no cyclic device converts heat entirely into work — every engine must exhaust. Either statement alone can be used to prove the other, and both are faces of the same underlying asymmetry: nature\u2019s ledger of microscopic arrangements.',
          'Where the first law is an accountant\u2019s equality (energy in = energy out + energy stored), the second law is a customs officer: it inspects the direction of every transaction and confiscates some of it. Both laws together decide which of the processes you can imagine are actually possible.'
        ]
      },
      {
        heading: 'Entropy defined: ΔS = Q_rev / T',
        body: [
          'Entropy change is defined for a <em>reversible</em> process as the heat exchanged divided by the absolute temperature at which it is exchanged: <strong>ΔS = Q<sub>rev</sub>/T</strong>, measured in J/K. Melt 0.1 kg of ice at 273 K: the reversible heat input is Q = m L<sub>f</sub> = 0.1 × 3.34 × 10<sup>5</sup> = 33,400 J, delivered at a constant T = 273 K, so ΔS = 33,400/273 = 122 J/K. The water that forms is entropy-richer by that amount — its molecules have traded a rigid lattice for a disordered liquid.',
          'The definition quietly insists on reversibility because the <em>actual</em> heat of a sloppy process is path-dependent; but entropy itself is a state function. To find ΔS for any real change, sneak alongside it with a imagined reversible route and integrate Q/T along that route. For a reservoir large enough that T barely moves, ΔS is simply Q/T.'
        ]
      },
      {
        heading: 'The statistical reading: S = k ln W',
        body: [
          'Boltzmann\u2019s bridge, carved on his gravestone, is <strong>S = k ln W</strong>: the entropy of a macrostate is the Boltzmann constant times the natural logarithm of W, the number of microscopic arrangements (microstates) that realise it. Twenty gas molecules randomly walking a two-chamber box have about 185,000 ways to sit 10-and-10, and exactly one way to sit all-20-on-the-left. Mixed states vastly outnumber unmixed ones — and that is the whole mystery of mixing. The system is not <em>striving</em> for disorder; it is blindly rattling among arrangements, and almost every arrangement looks mixed.',
          'This is why un-mixing never happens in practice: it is not impossible, merely improbable to the point of absurdity — odds like 1 in 10<sup>28</sup> for a few dozen particles, and unimaginably worse for the 10<sup>25</sup> molecules of a real cup. The second law is a statistical certainty, not a mechanical decree.'
        ]
      },
      {
        heading: 'Entropy and the arrow of time',
        body: [
          'The second law in its widest form: <strong>ΔS<sub>universe</sub> ≥ 0</strong>, with equality only for perfectly reversible processes. Heat flowing from hot (T<sub>h</sub>) to cold (T<sub>c</sub>) transfers entropy Q/T<sub>c</sub> − Q/T<sub>h</sub> > 0 — the cold body gains more entropy than the hot one loses, because the same joules are worth more entropy at the lower temperature. Every engine, fridge, living cell and star runs on transactions that leave the universe\u2019s total entropy higher.',
          'This is the only fundamental law with a direction built in, and it supplies physics\u2019 arrow of time: play any real process backwards and you see entropy decreasing — which is precisely why the film looks wrong. The efficiency ceilings of the previous topics were entropy\u2019s fingerprints all along: an engine dumping no heat at T<sub>c</sub> would hold the universe\u2019s entropy constant while extracting work — the forbidden free lunch.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) Find the entropy change when 0.10 kg of ice melts reversibly at 273 K (L<sub>f</sub> = 3.34 × 10<sup>5</sup> J/kg). (b) A reversible engine\u2019s hot reservoir at 500 K loses 2000 J of heat. Find the entropy change of the hot reservoir, and of the cold reservoir at 300 K if the engine is ideal.',
      solution: [
        'Step 1 — (a) heat of fusion: Q = m L<sub>f</sub> = 0.10 × 3.34 × 10<sup>5</sup> = 33,400 J.',
        'Step 2 — (a) at constant T = 273 K: ΔS = Q/T = 33,400/273 = 122 J/K.',
        'Step 3 — (b) hot reservoir: ΔS<sub>h</sub> = −2000/500 = −4.0 J/K (it lost heat).',
        'Step 4 — (b) ideal (Carnot) engine: it must dump Q<sub>c</sub> = Q<sub>h</sub> × T<sub>c</sub>/T<sub>h</sub> = 2000 × 300/500 = 1200 J at 300 K, so ΔS<sub>c</sub> = +1200/300 = +4.0 J/K.',
        'Step 5 — check: ΔS<sub>total</sub> = −4.0 + 4.0 = 0 — exactly zero, the signature of a reversible engine. Any real engine dumps more and ends positive.',
        'Answer: melting the ice raises entropy by 122 J/K; the ideal engine\u2019s reservoirs break even at 0 J/K total, the boundary case of the second law.'
      ]
    },
    keyPoints: [
      'Clausius: heat never flows spontaneously cold → hot. Kelvin–Planck: no cycle converts heat entirely to work.',
      'Entropy change (reversible): ΔS = Q<sub>rev</sub>/T in J/K; melting 0.1 kg of ice at 273 K gives 122 J/K.',
      'Boltzmann: S = k ln W — entropy counts the microstates behind a macrostate.',
      'Second law: ΔS<sub>universe</sub> ≥ 0, equality only for reversible processes.',
      'Mixing is irreversible because mixed microstates outnumber unmixed ones astronomically.',
      'The same joule of heat carries more entropy at lower temperature (Q/T is larger).'
    ],
    misconceptions: [
      { wrong: 'Life on Earth violates the second law by building order.', right: 'The Earth is not a closed system: it exports waste heat to space while importing concentrated sunlight. The Sun\u2019s nuclear burning raises entropy far more than photosynthesis lowers it locally. Only the <em>total</em> is forbidden from decreasing.' },
      { wrong: 'Entropy is just a fancy word for mess.', right: 'It is a count of microscopic arrangements (S = k ln W) — precise and calculable. A \"messy\" deck of cards is one macrostate with ~10<sup>67</sup> arrangements; entropy is about the counting, not about human tidiness.' },
      { wrong: 'The second law forbids entropy from ever decreasing anywhere.', right: 'It forbids a decrease in the <em>total</em>. A refrigerator lowers the entropy of its contents while raising the room\u2019s more; ice forms in freezers; order grows in crystals — all paid for elsewhere.' }
    ],
    checks: [
      {
        q: 'Melting 0.10 kg of ice at 273 K (L<sub>f</sub> = 3.34 × 10<sup>5</sup> J/kg) changes the entropy of the water by about',
        options: ['12.2 J/K', '122 J/K', '1220 J/K', '33,400 J/K'],
        answer: 1,
        explain: 'ΔS = Q<sub>rev</sub>/T = m L<sub>f</sub>/T = 33,400/273 ≈ 122 J/K. The phase change happens at constant temperature, which makes the division clean.'
      },
      {
        q: 'Heat Q flows spontaneously from a hot body at 500 K to a cold body at 300 K. The total entropy change is',
        options: ['negative', 'zero', 'positive', 'impossible to determine'],
        answer: 2,
        explain: 'The cold body gains Q/300 while the hot one loses Q/500. Since 1/300 > 1/500, the gain outweighs the loss: ΔS = Q(1/300 − 1/500) > 0. Spontaneous heat flow always raises total entropy.'
      },
      {
        q: 'Two gases separated by a partition mix when the partition is removed. They never spontaneously separate because',
        options: ['the molecules repel each other', 'separation would decrease total entropy and is astronomically improbable', 'mixing creates energy', 'the partition cannot be reinserted'],
        answer: 1,
        explain: 'Every collision is reversible in principle, but the number of mixed microstates overwhelms the unmixed ones. The system would need a statistical fluke of unimaginable size — the second law as a law of large numbers.'
      }
    ],
    faq: [
      { q: 'Is entropy why my desk gets messy?', a: 'Halfway seriously, yes: there are vastly more arrangements of papers that count as \"messy\" than as \"ordered\", so random disturbances walk the desk toward mess. Unlike gas molecules, though, you can reorder it — by doing work and dumping heat, raising entropy elsewhere.' },
      { q: 'What is the entropy of a perfectly ordered crystal at 0 K?', a: 'The third law says it can be taken as zero — one perfect arrangement, W = 1, S = k ln 1 = 0. It is the zero of the entropy scale, and it is why absolute zero is special beyond being very cold.' },
      { q: 'How does this connect back to engine efficiency?', a: 'An engine dumping less heat than Q<sub>h</sub>T<sub>c</sub>/T<sub>h</sub> at T<sub>c</sub> would make the universe\u2019s entropy fall. The Carnot efficiency is exactly the setting where ΔS<sub>total</sub> = 0 — the reversible boundary that no real machine can cross.' }
    ]
  };

})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
