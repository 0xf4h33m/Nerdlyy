/* Nerdlyy — flashcard deck for spaced repetition (one deck per chapter).
   { id, front, back, kind: 'formula' | 'concept' } — front shows a formula
   or a question; back gives the meaning/answer. Pure data, no DOM. */
(function (N) {
  'use strict';

  var D = {
    'measurements': [
      { id: 'm1', front: 'Pressure', back: 'P = F/A — newton per square metre (pascal). Force acting normal to a surface per unit area.', kind: 'formula' },
      { id: 'm2', front: '1 N in base units', back: 'kg\u00b7m\u00b7s\u207b\u00b2 — the force giving 1 kg an acceleration of 1 m/s\u00b2.', kind: 'concept' },
      { id: 'm3', front: 'km/h → m/s', back: 'Multiply by 5/18 (and reverse: m/s → km/h, multiply by 18/5).', kind: 'formula' },
      { id: 'm4', front: 'Least count', back: 'The smallest value an instrument can measure reliably — sets the limit of precision of a single reading.', kind: 'concept' },
      { id: 'm5', front: 'Systematic vs random error', back: 'Systematic: constant, same direction, correctable (zero error). Random: unpredictable scatter, reduced by averaging repeats.', kind: 'concept' },
      { id: 'm6', front: 'Dimensional check of T = 2\u03c0\u221a(L/g)', back: '\u221a(m / (m\u00b7s\u207b\u00b2)) = \u221a(s\u00b2) = s — dimensions consistent, so the equation is at least dimensionally correct.', kind: 'concept' },
      { id: 'm7', front: 'Prefixes: pico to tera', back: 'p 10\u207b\u00b9\u00b2, n 10\u207b\u2079, \u03bc 10\u207b\u2076, m 10\u207b\u00b3, k 10\u00b3, M 10\u2076, G 10\u2079, T 10\u00b9\u00b2.', kind: 'concept' },
      { id: 'm8', front: 'Percentage error in x = a\u00b2b', back: '%error(x) = 2\u00b7%error(a) + %error(b) — powers multiply the error contribution.', kind: 'formula' }
    ],
    'force-motion': [
      { id: 'f1', front: 'v = u + at', back: 'First equation of motion (constant a): final velocity from initial velocity and time.', kind: 'formula' },
      { id: 'f2', front: 'S = ut + \u00bdat\u00b2', back: 'Second equation of motion: displacement under constant acceleration.', kind: 'formula' },
      { id: 'f3', front: 'v\u00b2 = u\u00b2 + 2aS', back: 'Third equation of motion — use when time is unknown.', kind: 'formula' },
      { id: 'f4', front: 'Projectile range', back: 'R = v\u2080\u00b2 sin2\u03b8/g — maximum at 45\u00b0; equal for complementary angles.', kind: 'formula' },
      { id: 'f5', front: 'Newton\u2019s second law', back: 'F(net) = ma = dp/dt — net force equals rate of change of momentum.', kind: 'formula' },
      { id: 'f6', front: 'Impulse', back: 'J = F\u0394t = \u0394p — force acting over a time changes momentum (why airbags save lives).', kind: 'formula' },
      { id: 'f7', front: 'Elastic vs inelastic collision', back: 'Elastic: momentum AND kinetic energy conserved. Inelastic: momentum conserved, some KE becomes heat/deformation.', kind: 'concept' },
      { id: 'f8', front: 'Friction on a slope at constant speed', back: 'f = mg sin\u03b8 — friction exactly balances the along-slope weight component.', kind: 'formula' }
    ],
    'circular-rotational': [
      { id: 'c1', front: 'Centripetal force', back: 'F = mv\u00b2/r = m\u03c9\u00b2r — always towards the centre of the circular path.', kind: 'formula' },
      { id: 'c2', front: 'Angular kinematics', back: '\u03c9 = \u03c9\u2080 + \u03b1t, \u03b8 = \u03c9\u2080t + \u00bd\u03b1t\u00b2 — same structure as linear equations with \u03b8, \u03c9, \u03b1.', kind: 'formula' },
      { id: 'c3', front: 'Moment of inertia', back: 'I = \u03a3mr\u00b2 — rotational inertia; depends on mass distribution about the axis.', kind: 'formula' },
      { id: 'c4', front: 'Torque', back: '\u03c4 = rF sin\u03b8 = I\u03b1 — the rotational analogue of force.', kind: 'formula' },
      { id: 'c5', front: 'Angular momentum conservation', back: 'I\u03c9 = constant when no external torque acts — skaters spin faster pulling arms in.', kind: 'concept' },
      { id: 'c6', front: 'Orbital speed of a satellite', back: 'v = \u221a(GM/r) — independent of the satellite\u2019s own mass.', kind: 'formula' },
      { id: 'c7', front: 'Rotational KE', back: 'K = \u00bdI\u03c9\u00b2 — the rotational counterpart of \u00bdmv\u00b2.', kind: 'formula' },
      { id: 'c8', front: 'Why a centrifuge separates particles', back: 'Required centripetal force depends on mass; denser particles need more force and are flung outward harder.', kind: 'concept' }
    ],
    'work-energy-power': [
      { id: 'w1', front: 'Work', back: 'W = Fs cos\u03b8 — zero when force \u22a5 displacement; negative when force opposes motion.', kind: 'formula' },
      { id: 'w2', front: 'Work\u2013energy theorem', back: 'W(net) = \u0394KE = \u00bdmv\u00b2 \u2212 \u00bdmu\u00b2.', kind: 'formula' },
      { id: 'w3', front: 'Gravitational PE near Earth', back: 'U = mgh (near surface); exact: U = \u2212GMm/r between masses.', kind: 'formula' },
      { id: 'w4', front: 'Power', back: 'P = W/t = Fv — measured in watts (1 W = 1 J/s).', kind: 'formula' },
      { id: 'w5', front: 'Escape velocity', back: 'v\u2091 = \u221a(2GM/R) = \u221a(2gR) \u2248 11.2 km/s for Earth.', kind: 'formula' },
      { id: 'w6', front: 'Spring PE', back: 'U = \u00bdkx\u00b2 from Hooke\u2019s law F = kx.', kind: 'formula' },
      { id: 'w7', front: 'Conservative force', back: 'Work is path-independent (gravity, spring). Non-conservative (friction) dissipates mechanical energy.', kind: 'concept' },
      { id: 'w8', front: 'kWh', back: '1 kWh = 3.6 \u00d7 10\u2076 J — the commercial unit of electrical energy.', kind: 'concept' }
    ],
    'solids-fluids': [
      { id: 's1', front: 'Young\u2019s modulus', back: 'Y = (F/A)/( \u0394L/L) = stress/strain — stiffness of a material, units Pa.', kind: 'formula' },
      { id: 's2', front: "Pascal's principle", back: 'Pressure applied to an enclosed fluid transmits equally in all directions — the hydraulic lift: F\u2082 = F\u2081A\u2082/A\u2081.', kind: 'concept' },
      { id: 's3', front: 'Archimedes\u2019 principle', back: 'Buoyant force = weight of displaced fluid. Float if density < fluid\u2019s density.', kind: 'concept' },
      { id: 's4', front: 'Bernoulli equation', back: 'P + \u00bd\u03c1v\u00b2 + \u03c1gh = constant — energy conservation for streamline flow.', kind: 'formula' },
      { id: 's5', front: 'Continuity equation', back: 'A\u2081v\u2081 = A\u2082v\u2082 — incompressible flow speeds up in narrow sections.', kind: 'formula' },
      { id: 's6', front: 'Terminal velocity', back: 'v_t = 2r\u00b2g(\u03c1_s \u2212 \u03c1_f)/9\u03b7 (Stokes) — weight balanced by drag + upthrust; net force zero.', kind: 'formula' },
      { id: 's7', front: 'Gauge pressure at depth h', back: 'P = \u03c1gh — independent of container shape.', kind: 'formula' },
      { id: 's8', front: 'Stress vs strain graph', back: 'Linear elastic region (obeys Hooke) → yield point → plastic flow → fracture.', kind: 'concept' }
    ],
    'heat-thermodynamics': [
      { id: 'h1', front: 'Gas laws', back: 'Boyle (T const): PV = const. Charles (P const): V/T = const. Gay-Lussac (V const): P/T = const.', kind: 'formula' },
      { id: 'h2', front: 'Ideal gas equation', back: 'PV = nRT with R = 8.314 J/(mol\u00b7K); T must be in kelvin.', kind: 'formula' },
      { id: 'h3', front: 'First law', back: '\u0394U = Q \u2212 W — energy conservation for thermodynamic systems.', kind: 'formula' },
      { id: 'h4', front: 'Adiabatic vs isothermal', back: 'Adiabatic: Q = 0, steeper PV curve (PV\u03b3 = const). Isothermal: T constant (PV = const).', kind: 'concept' },
      { id: 'h5', front: 'Carnot efficiency', back: '\u03b7 = 1 \u2212 T_c/T_h — the maximum any engine between those temperatures can reach.', kind: 'formula' },
      { id: 'h6', front: 'Specific heat', back: 'c = Q/(m\u0394T) — energy per kg per kelvin; water\u2019s 4186 J/(kg\u00b7K) is unusually high.', kind: 'formula' },
      { id: 'h7', front: 'Second law', back: 'Heat flows spontaneously hot → cold; entropy of an isolated system never decreases.', kind: 'concept' },
      { id: 'h8', front: 'Why kelvin is mandatory', back: 'Gas laws and Carnot use ratios of temperatures — only the absolute scale has a true zero.', kind: 'concept' }
    ],
    'waves-vibrations': [
      { id: 'v1', front: 'Pendulum period', back: 'T = 2\u03c0\u221a(L/g) — independent of mass and of small amplitude.', kind: 'formula' },
      { id: 'v2', front: 'Wave equation', back: 'v = f\u03bb — the universal link between speed, frequency and wavelength.', kind: 'formula' },
      { id: 'v3', front: 'Wave speed on a string', back: 'v = \u221a(T/\u03bc) — tension over mass per unit length.', kind: 'formula' },
      { id: 'v5', front: 'SHM acceleration', back: 'a = \u2212\u03c9\u00b2x — restoring, proportional to displacement, opposite in direction.', kind: 'formula' },
      { id: 'v5', front: 'Standing waves on a string (both ends fixed)', back: 'f_n = n\u00b7v/2L — harmonics are whole-number multiples of the fundamental.', kind: 'formula' },
      { id: 'v6', front: 'Beats', back: 'f_beat = |f\u2081 \u2212 f\u2082| — amplitude wobble from two close frequencies.', kind: 'formula' },
      { id: 'v7', front: 'Doppler effect', back: 'Approach \u2192 higher observed frequency; recede \u2192 lower. Same logic for light (redshift/blueshift).', kind: 'concept' },
      { id: 'v8', front: 'Nodes and antinodes', back: 'Nodes: points of zero amplitude (never move). Antinodes: maximum amplitude — separated by \u03bb/2.', kind: 'concept' }
    ],
    'physical-optics-gw': [
      { id: 'o1', front: 'Fringe spacing (double slit)', back: '\u0394y = \u03bbL/d — wider fringes for longer \u03bb, closer screen distance L, larger slit separation d.', kind: 'formula' },
      { id: 'o2', front: 'Bright fringe condition', back: 'Path difference = n\u03bb (waves in phase).', kind: 'formula' },
      { id: 'o3', front: 'Dark fringe condition', back: 'Path difference = (n + \u00bd)\u03bb (waves out of phase).', kind: 'formula' },
      { id: 'o4', front: 'Thin lens equation', back: '1/f = 1/u + 1/v with magnification m = \u2212v/u.', kind: 'formula' },
      { id: 'o5', front: "Malus's law", back: 'I = I\u2080cos\u00b2\u03b8 — intensity through a second polarizer at angle \u03b8.', kind: 'formula' },
      { id: 'o6', front: 'Diffraction grating', back: 'd sin\u03b8 = n\u03bb — sharper, brighter orders than a double slit.', kind: 'formula' },
      { id: 'o7', front: 'Why light diffracts around obstacles poorly', back: '\u03bb of visible light (\u2248500 nm) is tiny compared with everyday objects \u2014 shadows look sharp.', kind: 'concept' },
      { id: 'o8', front: 'What LIGO detects', back: 'Gravitational waves \u2014 ripples of spacetime from accelerating masses, seen as minute arm-length changes.', kind: 'concept' }
    ],
    'electrostatics-current': [
      { id: 'e1', front: "Coulomb's law", back: 'F = kq\u2081q\u2082/r\u00b2 with k = 8.99\u00d710\u2079 N\u00b7m\u00b2/C\u00b2.', kind: 'formula' },
      { id: 'e2', front: 'Electric field of a point charge', back: 'E = kq/r\u00b2, directed away from + and towards \u2212. Units N/C.', kind: 'formula' },
      { id: 'e3', front: 'Ohm\u2019s law', back: 'V = IR at constant temperature \u2014 ohmic conductors give a straight V\u2013I line.', kind: 'formula' },
      { id: 'e4', front: 'Resistivity', back: 'R = \u03c1L/A \u2014 longer and thinner wires resist more; \u03c1 is material property.', kind: 'formula' },
      { id: 'e5', front: 'Series vs parallel resistors', back: 'Series: R = R\u2081+R\u2082+…; Parallel: 1/R = 1/R\u2081+1/R\u2082+… (result always smaller than the smallest).', kind: 'formula' },
      { id: 'e6', front: 'Kirchhoff\u2019s rules', back: 'Junction rule: charge conserved (currents). Loop rule: energy conserved (voltages sum to zero).', kind: 'concept' },
      { id: 'e7', front: 'Electric potential energy', back: 'U = kq\u2081q\u2082/r — positive for like charges, negative for unlike.', kind: 'formula' },
      { id: 'e8', front: 'Why birds survive on power lines', back: 'No potential difference across their bodies \u2014 current needs a voltage difference to flow.', kind: 'concept' }
    ],
    'electromagnetism': [
      { id: 'b1', front: 'Force on a moving charge', back: 'F = qvB sin\u03b8 — direction by the right-hand rule; zero when v \u2225 B.', kind: 'formula' },
      { id: 'b2', front: 'Force on a current-carrying wire', back: 'F = BIL sin\u03b8 — the working principle of electric motors.', kind: 'formula' },
      { id: 'b3', front: 'Magnetic flux', back: '\u03a6 = BA cos\u03b8 — weber (Wb). Only the perpendicular component of B counts.', kind: 'formula' },
      { id: 'b4', front: "Faraday's law", back: '\u03b5 = \u2212N d\u03a6/dt — EMF from changing flux; the minus sign is Lenz\u2019s law.', kind: 'formula' },
      { id: 'b5', front: "Lenz's law", back: 'Induced effects oppose the change that causes them \u2014 energy conservation in disguise.', kind: 'concept' },
      { id: 'b6', front: 'Transformer relation', back: 'V\u209b/V\u209a = N\u209b/N\u209a — ideal transformers conserve power (V\u209aI\u209a = V\u209bI\u209b).', kind: 'formula' },
      { id: 'b7', front: 'Solenoid field', back: 'B = \u03bc\u2080nI inside a long solenoid — strong, uniform, along the axis.', kind: 'formula' },
      { id: 'b8', front: 'Why AC is used for power grids', back: 'Voltage steps up/down easily with transformers, cutting I\u00b2R transmission losses.', kind: 'concept' }
    ],
    'special-relativity': [
      { id: 'r1', front: 'Time dilation', back: '\u0394t = \u03b3\u0394t\u2080 with \u03b3 = 1/\u221a(1 \u2212 v\u00b2/c\u00b2) — moving clocks run slow.', kind: 'formula' },
      { id: 'r2', front: 'Length contraction', back: 'L = L\u2080/\u03b3 — contracted only along the direction of motion.', kind: 'formula' },
      { id: 'r3', front: 'Mass\u2013energy equivalence', back: 'E = mc\u00b2 — rest mass is congealed energy (1 g \u2248 9\u00d710\u00b9\u00b3 J).', kind: 'formula' },
      { id: 'r4', front: 'Postulate 1', back: 'The laws of physics are the same in every inertial (non-accelerating) frame.', kind: 'concept' },
      { id: 'r5', front: 'Postulate 2', back: 'Light in vacuum travels at the same speed c for all observers, regardless of motion.', kind: 'concept' },
      { id: 'r6', front: 'Why nothing reaches c', back: 'Relativistic energy diverges as v \u2192 c — infinite energy would be needed.', kind: 'concept' },
      { id: 'r7', front: 'Muon evidence', back: 'Fast atmospheric muons reach the ground because their lifetime is dilated in our frame.', kind: 'concept' },
      { id: 'r8', front: 'Relativity of simultaneity', back: 'Events simultaneous in one frame may not be in another — "now" is frame-dependent.', kind: 'concept' }
    ],
    'nuclear-particle': [
      { id: 'n1', front: 'Half-life', back: 'Time for half the radioactive nuclei to decay; after n half-lives, (1/2)\u207f remains.', kind: 'formula' },
      { id: 'n2', front: 'Alpha particle', back: 'Helium nucleus (\u00b2He\u2082) — heavy, +2 charge, stopped by paper, strongly ionising.', kind: 'concept' },
      { id: 'n3', front: 'Beta minus decay', back: 'n → p + e\u207b + antineutrino; atomic number Z increases by 1, mass number unchanged.', kind: 'concept' },
      { id: 'n4', front: 'Mass defect & binding energy', back: 'E_b = \u0394mc\u00b2 — missing mass holds the nucleus together; higher E_b per nucleon = more stable (peak at iron-56).', kind: 'formula' },
      { id: 'n5', front: 'Gamma radiation', back: 'High-energy photon, no charge or mass, most penetrating; emitted after de-excitation of a nucleus.', kind: 'concept' },
      { id: 'n6', front: 'Fission vs fusion', back: 'Fission: heavy nucleus splits (reactors). Fusion: light nuclei merge (stars) — both release energy by \u0394mc\u00b2.', kind: 'concept' },
      { id: 'n7', front: 'Isotopes', back: 'Same Z (protons), different N (neutrons) — nearly identical chemistry, different nuclear stability.', kind: 'concept' },
      { id: 'n8', front: 'Standard Model', back: '6 quarks + 6 leptons + force carriers (gluon, photon, W/Z, Higgs) — matter\u2019s current periodic table.', kind: 'concept' }
    ]
  };

  N.flashcards = { decks: D, count: Object.keys(D).reduce(function (n, k) { return n + D[k].length; }, 0) };
})(window.NERDLYY = window.NERDLYY || {});
