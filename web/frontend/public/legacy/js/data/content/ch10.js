/* Nerdlyy lesson content — Chapter 10: Electromagnetism */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 10.1 — Magnetic Fields & Their Representation */
  N.content['magnetic-fields'] = {
    intro: [
      'In April 1820, preparing a lecture demonstration in Copenhagen, Hans Christian Oersted closed a switch and a compass needle lying beside the wire twitched — staying deflected while the current flowed. Magnetism, until then the private property of lodestones and the Earth itself, turned out to be a side effect of moving electric charge. The same discovery now hides in every earphone, motor and MRI scanner: wherever charge moves, it fills the space around it with a magnetic field that pushes on any other moving charge placed in it.',
      'This topic builds the map language for that invisible influence: what the quantity B — magnetic flux density, measured in tesla — means, how to draw the field patterns of a bar magnet, straight wire, loop and solenoid, and how two right-hand rules predict the direction of a current-made field with no apparatus at all. Two formulas join the toolkit: the field of a long straight wire, B = μ₀I/2πr, and the field at the centre of a solenoid, B = μ₀nI. The Magnetic Field Lab below surrounds all four arrangements with compass needles and iron filings you can scatter yourself.'
    ],
    sections: [
      {
        heading: 'The field idea and the tesla',
        body: [
          'A magnetic field is a region of space in which a moving charge, or a current-carrying wire, feels a force that is not electric in origin. Like the electric field E, it is a vector at every point, written <strong>B</strong> and measured in <strong>tesla (T)</strong>: one tesla is the field that pushes on a one-metre wire carrying one ampere perpendicular to it with a force of one newton, so 1 T = 1 N/(A·m). The name “flux density” anticipates Topic 10.5 — B measures how tightly field lines are packed.',
          'Field lines are the map symbols: the direction of the line gives the direction of B, and their closeness indicates the strength — crowded lines mean a strong field. Two rules survive every test. Field lines never cross, because a compass needle cannot point two ways at once. And they always close on themselves, running north-to-south outside a magnet but continuing south-to-north inside it — cut a magnet in half and you get two smaller complete magnets, never an isolated pole. For scale: the Earth’s surface field is about 5 × 10<sup>−5</sup> T, a refrigerator magnet some 5 × 10<sup>−3</sup> T, an MRI scanner 1.5–3 T, and a neutron star’s field around 10<sup>8</sup> T.'
        ]
      },
      {
        heading: 'Currents make fields: the right-hand grip rule',
        body: [
          'Oersted’s compass showed that a current surrounds itself with circular field lines centred on the wire, lying in planes perpendicular to it. The sense of the circles is given by the <strong>right-hand grip rule</strong>: grip the wire with your right hand, thumb along the conventional current, and your curled fingers give the direction of the circles. Reverse the current and every compass flips — the sense of the pattern, not its shape, depends on the current’s direction.',
          'The strength of the circular field follows a clean law. For a long straight wire, <strong>B = μ₀I / (2πr)</strong>, where I is the current in amperes, r the perpendicular distance in metres, and μ₀ = 4π × 10<sup>−7</sup> T·m/A the permeability of free space. Since μ₀/2π = 2 × 10<sup>−7</sup>, a 10 A current at 5 cm gives B = (2 × 10<sup>−7</sup> × 10)/0.05 = 4 × 10<sup>−5</sup> T — comparable to the Earth’s own field, which is exactly why Oersted needed his wire placed right over the needle. The field falls off as 1/r: twice as far from the wire, half the field.'
        ]
      },
      {
        heading: 'The solenoid: stacking loops into a dial-up magnet',
        body: [
          'Bend the wire into a loop and the circular fields of every element cooperate, reinforcing through the centre and partly cancelling outside. Stack many loops into a helix — a <strong>solenoid</strong> — and the interior field becomes strong and nearly uniform while the exterior resembles a bar magnet’s. A second right-hand rule gives the polarity: curl the fingers of your right hand around the coil in the sense of the current, and the thumb points along the interior field toward the north-pole end.',
          'At the centre of a long solenoid the field is <strong>B = μ₀nI</strong>, where n is the number of turns per metre (not the total) and I the current. A coil wound with n = 1000 turns/m carrying 2 A produces B = 4π × 10<sup>−7</sup> × 1000 × 2 ≈ 2.51 × 10<sup>−3</sup> T — a few times a fridge magnet, reversible and switchable at will. That controllability is why electromagnets, not permanent magnets, run relays, cranes, loudspeakers and MRI machines. Slip a core of soft iron inside (Topic 10.9) and the field is amplified hundreds of times over.'
        ]
      },
      {
        heading: 'Reading the patterns — and knowing their limits',
        body: [
          'Sprinkle iron filings on a card held over a magnet and each filing, magnetised by induction, chains end to end with its neighbours along the local field — the filings draw the map for you. A compass does the same job one point at a time, which is how the Earth’s field was charted centuries before its cause was guessed. Comparing the patterns of a bar magnet and a solenoid shows why the two are interchangeable: outside the coil they are indistinguishable.',
          'Treat the two formulas as idealisations. B = μ₀I/2πr describes a wire that is long compared with the distance r and far from its return path; near bends, junctions or batteries the circles distort. B = μ₀nI holds at the centre of a solenoid whose length greatly exceeds its diameter; near the ends the field falls to roughly half its central value and the outside field fringes out in loops. Real geometries sit somewhere between the textbook patterns — the Magnetic Field Lab below lets you probe the ideals and their fringing edges.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) A long straight wire carries a current of 10 A. Find the magnetic flux density at a point 5.0 cm perpendicular from the wire, and again at 10 cm. (b) A long solenoid of 1000 turns per metre carries 2.0 A. Find B at its centre, and compare it with the wire value at 5 cm.',
      solution: [
        'Step 1 — given (a): I = 10 A, r₁ = 0.050 m, r₂ = 0.100 m, μ₀ = 4π × 10<sup>−7</sup> T·m/A, so μ₀/2π = 2 × 10<sup>−7</sup> T·m/A.',
        'Step 2 — principle: field of a long straight wire, B = μ₀I/(2πr).',
        'Step 3 — substitution: B₁ = (2 × 10<sup>−7</sup> × 10)/0.050 = 4.0 × 10<sup>−5</sup> T; B₂ = (2 × 10<sup>−7</sup> × 10)/0.100 = 2.0 × 10<sup>−5</sup> T.',
        'Step 4 — given (b): n = 1000 m<sup>−1</sup>, I = 2.0 A; principle: B = μ₀nI.',
        'Step 5 — substitution: B = 4π × 10<sup>−7</sup> × 1000 × 2.0 = 2.51 × 10<sup>−3</sup> T.',
        'Answer: 4.0 × 10<sup>−5</sup> T at 5 cm (rival to Earth’s ~5 × 10<sup>−5</sup> T) and 2.0 × 10<sup>−5</sup> T at 10 cm; the solenoid delivers 2.51 × 10<sup>−3</sup> T, about 63 times the wire’s field at 5 cm (2.51 × 10<sup>−3</sup> ÷ 4.0 × 10<sup>−5</sup> ≈ 63). Reasonableness: doubling the distance halved the wire’s field, exactly as the 1/r law demands; stacking a thousand turns per metre buys the solenoid its decisive advantage.'
      ]
    },
    keyPoints: [
      'B is magnetic flux density, unit tesla: 1 T = 1 N/(A·m); field-line density indicates strength.',
      'Magnetic field lines are closed loops with no start or end — there are no magnetic monopoles; they never cross, and inside a magnet they run S to N.',
      'Long straight wire: B = μ₀I/2πr with μ₀ = 4π × 10⁻⁷ T·m/A; the grip rule gives the sense of the circular field.',
      'Solenoid centre: B = μ₀nI with n = turns per metre; curl fingers with the current and the thumb points to the north pole.',
      'A 10 A wire at 5 cm gives 4 × 10⁻⁵ T — comparable to Earth’s ~5 × 10⁻⁵ T; a solenoid of n = 1000/m at 2 A gives 2.51 × 10⁻³ T.',
      'Both formulas are idealisations: long wire measured far from ends and returns; long solenoid measured at its centre, not its ends.'
    ],
    misconceptions: [
      { wrong: 'Magnetic field lines start on the north pole and end on the south pole, like electric field lines on charges.', right: 'They are closed loops. Outside a magnet they run N to S, but they continue through the magnet from S back to N. There is no magnetic pole for a line to begin or end on — break a magnet in half and you create two new complete magnets.' },
      { wrong: 'Iron filings show the field lines, so the field only exists along those lines.', right: 'The filings are a sampling device: each chain marks the local direction, but the field is continuous, existing at every point with a definite strength and direction whether or not a filing sits there.' },
      { wrong: 'The field inside a solenoid is strongest at the ends, where the lines bunch together on their way out.', right: 'The interior field is strongest and most uniform at the centre; at the ends it drops to about half the central value. The crowding of the external lines reflects flux leaking out of the coil, not a stronger field inside.' }
    ],
    checks: [
      {
        q: 'A long vertical wire carries a current directed upward. Looking down on the wire from directly above, the magnetic field lines circle it',
        options: ['clockwise', 'anticlockwise', 'radially outward from the wire', 'parallel to the current'],
        answer: 1,
        explain: 'Right-hand grip rule: thumb up along the current, fingers curl around the wire. Viewed from above — looking opposite to the current — the circles run anticlockwise.'
      },
      {
        q: 'At 5.0 cm from a long straight wire the field is 4.0 × 10⁻⁵ T. At 10 cm from the same wire it is',
        options: ['8.0 × 10⁻⁵ T', '4.0 × 10⁻⁵ T', '2.0 × 10⁻⁵ T', '1.0 × 10⁻⁵ T'],
        answer: 2,
        explain: 'B ∝ 1/r, so doubling the distance halves the field: 4.0 × 10⁻⁵ ÷ 2 = 2.0 × 10⁻⁵ T.'
      },
      {
        q: 'In a solenoid, both the current and the turns per metre are doubled. The field at the centre',
        options: ['is unchanged', 'doubles', 'halves', 'quadruples'],
        answer: 3,
        explain: 'B = μ₀nI depends on the product nI. Doubling each factor multiplies the field by 2 × 2 = 4.'
      }
    ],
    faq: [
      { q: 'Why does a compass needle line up with the field instead of pointing at the wire or magnet?', a: 'A compass needle is itself a small magnet, and the field exerts a torque — not a straight push — on it. The only orientation in which that twisting vanishes is with the needle along the local field line, so the needle swings until it points that way.' },
      { q: 'If a 10 A wire only makes a field as big as Earth’s, how do electromagnets ever get strong?', a: 'Stack the contributions. One wire gives ~10⁻⁵ T at hand distance, but a solenoid adds the effect of every turn (B = μ₀nI), and inserting an iron core multiplies the result by hundreds (Topic 10.9). MRI scanners reach 1.5–3 T with superconducting windings carrying hundreds of amperes.' },
      { q: 'Is the Earth just a giant bar magnet buried inside?', a: 'The field pattern outside the Earth does resemble a bar magnet’s, but the interior cannot be a permanent magnet: it is far too hot — well past iron’s Curie temperature (Topic 10.9). The field is generated dynamically by circulating currents of molten iron in the outer core, a self-sustaining dynamo that slowly drifts and occasionally reverses.' }
    ]
  };

  /* 10.2 — Magnetic Force on a Moving Charge */
  N.content['force-on-charge'] = {
    intro: [
      'Point a beam of electrons at a screen and it paints a picture; slide a magnet alongside the tube and the picture bends and smears. A charged particle at rest in a magnetic field feels absolutely nothing — but set it moving and a force appears, always pushing sideways, never along the motion. Magnetism is not a force on charge; it is a force on <em>moving</em> charge, and its direction — perpendicular to both the velocity and the field — is the least intuitive thing in the whole course.',
      'This topic states the force law F = qvB sin θ, works out directions with the right-hand palm rule, and settles the sign question for electrons and other negative carriers. Two consequences carry most of the physics: the force vanishes for motion along the field and peaks for motion across it, and — because the force is always perpendicular to the velocity — it can never change a particle’s speed, only its direction. The Lorentz Force Lab below fires charges of either sign into fields you control so you can watch the sideways shove for yourself.'
    ],
    sections: [
      {
        heading: 'The force law: F = qvB sin θ',
        body: [
          'The magnitude of the magnetic force on a charge q moving with speed v through a uniform field B is <strong>F = qvB sin θ</strong>, where θ is the angle between the velocity vector and the field. With q in coulombs, v in metres per second and B in tesla, F comes out in newtons — the tesla was defined in Topic 10.1 precisely so that this works. The sin θ factor encodes the pickiness: motion along the field (θ = 0°) feels nothing at all, and motion perpendicular to it (θ = 90°) feels the maximum, F = qvB.',
          'Numbers make the strength honest. A proton (q = 1.602 × 10<sup>−19</sup> C) moving at 2 × 10<sup>6</sup> m/s perpendicular to a 0.5 T field feels F = 1.602 × 10<sup>−19</sup> × 2 × 10<sup>6</sup> × 0.5 ≈ 1.6 × 10<sup>−13</sup> N. That sounds tiny until you compare it with the proton’s weight, mg ≈ 1.6 × 10<sup>−26</sup> N: the magnetic force is about 10<sup>13</sup> times larger. For particles, gravity is a rounding error — which is why mass spectrometers and accelerators are designed entirely around electric and magnetic forces, with weight ignored completely.'
        ]
      },
      {
        heading: 'Direction: the palm rule and the sign of the charge',
        body: [
          'Magnitude is only half the answer; the direction is what makes this topic feel new. The force acts perpendicular to the plane containing v and B — a direction no earlier force in this course has used. The standard tool is the <strong>right-hand palm rule</strong>: hold your right hand flat, fingers pointing along B, thumb along the velocity of a positive charge; the force pushes out of the palm. A negative charge — an electron, a negative ion — feels the force into the palm instead, so the quick recipe is: solve the positive case, then reverse the answer (or use the left hand for negative carriers).',
          'The sign reversal is not a footnote; it is an experimental result. Beams of electrons and positrons moving the same way through the same field curve in opposite directions — which is how experiments tell negative from positive carriers apart. The same physics running through a slab of semiconductor is the Hall effect: the side of the slab on which charge accumulates reveals the sign of the carriers inside, information no ordinary resistance measurement can give.'
        ]
      },
      {
        heading: 'Why the magnetic force never does work',
        body: [
          'Because F is always perpendicular to v, every bit of the particle’s displacement is perpendicular to the force acting on it. Work is W = Fd cos θ with θ the angle between force and displacement, so every increment of work the magnetic force might do is multiplied by cos 90° = 0. <strong>The magnetic force does no work — ever.</strong> It cannot change a particle’s speed or kinetic energy; it can only re-aim the velocity.',
          'This one fact organises the next topic, where the perpendicular force turns straight paths into circles run at constant speed. It also keeps accelerators honest: a cyclotron’s magnetic field steers particles in circles, but all the speeding-up is done by electric fields, which can do work. When you hear that a magnetic field “accelerates” a particle, translate: it changes the direction of the velocity — the technical meaning of acceleration — but never the magnitude.'
        ]
      },
      {
        heading: 'Electric versus magnetic deflection',
        body: [
          'Both kinds of field can steer a beam, but they do it differently, and the differences are diagnostic. An electric field pushes with F = qE whatever the speed, does work, changes the speed, and bends fast and slow charges alike into parabolic paths — projectile motion with charge swapped in for gravity. A magnetic field pushes in proportion to speed, does no work, leaves the speed untouched, and bends faster particles into larger circles. Electric deflection is speed-blind; magnetic deflection is speed-sensitive.',
          'That contrast built whole industries. Cathode-ray tubes steered electron beams with combined fields to paint pictures; mass spectrometers use magnetic curvature to weigh ions; magnetrons drive microwave ovens with electrons circling in a field. In each case the designer asks one question: do I want to change the particle’s speed (use E) or only its direction (use B)? Crossing the two fields so that only one speed passes undeflected gives the velocity selector of Topic 10.6.'
        ]
      }
    ],
    workedExample: {
      problem: 'A proton moves at 2.0 × 10⁶ m/s through a uniform field of 0.50 T. (a) Find the magnetic force when the velocity is perpendicular to the field. (b) Find it when the velocity makes 30° with the field. (c) Compare the force in (a) with the proton’s weight (m = 1.673 × 10⁻²⁷ kg).',
      solution: [
        'Step 1 — given: q = 1.602 × 10<sup>−19</sup> C, v = 2.0 × 10<sup>6</sup> m/s, B = 0.50 T; θ = 90°, then 30°.',
        'Step 2 — principle: F = qvB sin θ for the magnetic force; W = mg for the weight.',
        'Step 3 — (a): F = 1.602 × 10<sup>−19</sup> × 2.0 × 10<sup>6</sup> × 0.50 × sin 90° = 1.6 × 10<sup>−13</sup> N.',
        'Step 4 — (b): F = 1.6 × 10<sup>−13</sup> × sin 30° = 1.6 × 10<sup>−13</sup> × 0.5 = 8.0 × 10<sup>−14</sup> N.',
        'Step 5 — (c): W = 1.673 × 10<sup>−27</sup> × 9.8 = 1.6 × 10<sup>−26</sup> N.',
        'Answer: 1.6 × 10<sup>−13</sup> N perpendicular to the motion (a); 8.0 × 10<sup>−14</sup> N at 30° (b), halved because sin 30° = 0.5; and the magnetic force beats gravity by 1.6 × 10<sup>−13</sup> ÷ 1.6 × 10<sup>−26</sup> ≈ 10<sup>13</sup> times (c). Reasonableness: electromagnetic forces dominating gravity at particle scale is exactly what we expect — gravity only re-enters when enormous neutral masses are involved.'
      ]
    },
    keyPoints: [
      'F = qvB sin θ, always perpendicular to both v and B: zero for motion along the field, maximum F = qvB across it.',
      'Right-hand palm rule: fingers along B, thumb along v of a positive charge, force out of the palm; reverse the direction for negative charges.',
      'A stationary charge feels no magnetic force — motion is the entry ticket.',
      'The magnetic force never does work: speed and kinetic energy stay constant; only the direction of motion changes.',
      'At particle scale the magnetic force dwarfs gravity — by a factor of about 10¹³ for a proton at 2 × 10⁶ m/s in 0.5 T.',
      'Electric deflection is speed-blind and changes speed; magnetic deflection is speed-sensitive and preserves it — the seed of the velocity selector.'
    ],
    misconceptions: [
      { wrong: 'The magnetic force on a charged particle acts along the magnetic field, pulling it toward a pole.', right: 'It acts perpendicular to both the velocity and the field — out of the plane containing them. A particle moving along the field feels nothing at all, even in a very strong field, because sin 0° = 0.' },
      { wrong: 'A strong magnetic field can speed up a charged particle, the way gravity speeds up a falling ball.', right: 'Because the force is always perpendicular to the motion, it does no work: speed and kinetic energy never change. Only electric fields (or other forces) can change a particle’s speed.' },
      { wrong: 'An electron and a proton moving side by side through the same field are deflected the same way.', right: 'The electron’s negative charge reverses the force, so it curves opposite to the proton. It also has far less mass, so its path curves enormously more tightly for the same speed (r = mv/qB, Topic 10.3).' }
    ],
    checks: [
      {
        q: 'A proton moves parallel to a uniform magnetic field. The magnetic force on it is',
        options: ['maximum, along B', 'maximum, perpendicular to B', 'zero', 'equal to qvB'],
        answer: 2,
        explain: 'F = qvB sin θ with θ = 0° gives sin 0° = 0. Only the component of velocity perpendicular to B produces a force.'
      },
      {
        q: 'A proton moves at 2.0 × 10⁶ m/s perpendicular to a 0.50 T field. The force on it is about',
        options: ['1.6 × 10⁻¹³ N', '1.6 × 10⁻¹⁹ N', '8.0 × 10⁻¹⁴ N', '6.4 × 10⁻¹³ N'],
        answer: 0,
        explain: 'F = qvB = 1.602 × 10⁻¹⁹ × 2 × 10⁶ × 0.50 ≈ 1.6 × 10⁻¹³ N. (8.0 × 10⁻¹⁴ N would be the value at 30°; 1.6 × 10⁻¹⁹ N forgets v and B.)'
      },
      {
        q: 'A charged particle moves in a circle inside a uniform magnetic field. Its kinetic energy',
        options: ['increases steadily', 'decreases steadily', 'stays constant', 'oscillates each half-turn'],
        answer: 2,
        explain: 'The magnetic force is always perpendicular to the velocity, so it does no work. It changes the direction of motion but never the speed — and kinetic energy depends on speed alone.'
      }
    ],
    faq: [
      { q: 'How do I avoid getting the hand rules backwards in an exam?', a: 'Fix one convention and never vary it: fingers of the right hand along B, thumb along the velocity of a positive charge, force out of the palm. Then remember the single amendment — for electrons and negative ions, reverse the result. Drill two cases until the recipe is automatic instead of reasoning it out fresh each time.' },
      { q: 'Why is the force perpendicular to the velocity? It feels arbitrary.', a: 'It is the deepest structural fact about magnetism: the magnetic force is not a separate fundamental push but an electric force seen from a moving frame, transformed by relativity — and the transformation lands the force perpendicular to the motion. At this level the honest evidence is that every experiment, from Oersted’s needle to modern particle detectors, finds it pointing that way, and F = qvB sin θ with the perpendicular direction is the law summarising them all.' },
      { q: 'Does a bigger magnetic field make particles move faster?', a: 'No — it curves them more tightly. Since the force does no work, speed is untouched; a stronger field only shrinks the radius of the circular path (r = mv/qB in Topic 10.3) while the speed stays exactly what it was.' }
    ]
  };

  /* 10.3 — Charged Particles in Magnetic Fields */
  N.content['particle-motion'] = {
    intro: [
      'Fire an electron across a magnetic field and something eerie happens: instead of curving like a thrown ball or flying straight, it locks into a perfect circle at constant speed — a particle too small to see, running laps more than a hundred billion times each second. The sideways force of Topic 10.2 never lets up and never tires: always perpendicular to the motion, always the same size, it is precisely the centripetal force that circular motion has been waiting for.',
      'This is one of the most satisfying topics in electromagnetism, because a single equation — r = mv/qB, found by equating magnetic force to centripetal force — explains cyclotrons, mass spectrometers and the aurora at a stroke. You will also meet the strangest result of the chapter: the period of the orbit, T = 2πm/qB, does not depend on speed at all. The Charged-Particle Orbits Lab below lets you vary mass, speed, charge and field and watch the circles answer.'
    ],
    sections: [
      {
        heading: 'From sideways force to circle: r = mv/qB',
        body: [
          'Take a charge q moving with speed v perpendicular to a uniform field B. The magnetic force qvB points perpendicular to v — and as the particle turns, the force turns with it, always aimed at one point. That is uniform circular motion, so set the magnetic force equal to mass times centripetal acceleration: <strong>qvB = mv²/r</strong>, which rearranges to <strong>r = mv/(qB)</strong>. Nothing could be simpler: heavier or faster particles circle wider; stronger fields or bigger charges circle tighter. Since the force does no work (Topic 10.2), the speed stays constant all the way round.',
          'Put numbers on it. An electron (m = 9.11 × 10<sup>−31</sup> kg) at v = 2 × 10<sup>6</sup> m/s in a 0.5 T field orbits with r = (9.11 × 10<sup>−31</sup> × 2 × 10<sup>6</sup>)/(1.602 × 10<sup>−19</sup> × 0.5) ≈ 2.3 × 10<sup>−5</sup> m — a fiftieth of a millimetre. Send a proton round at the same speed and the radius balloons by the mass ratio, 1836, to about 4.2 cm. Run the same equation backwards — measure r, knowing v and B — and you have weighed the particle: that is the mass spectrometer’s whole trick.'
        ]
      },
      {
        heading: 'The clock that ignores speed: T = 2πm/qB',
        body: [
          'How long does one lap take? Circumference divided by speed: T = 2πr/v. Substitute r = mv/qB and the speed cancels: <strong>T = 2πm/(qB)</strong>. Fast particles travel bigger circles, slow particles smaller ones, but every particle of a given mass and charge in a given field finishes a lap in the same time. The electron above completes a circuit in T = 2π × 9.11 × 10<sup>−31</sup>/(1.602 × 10<sup>−19</sup> × 0.5) ≈ 7.1 × 10<sup>−11</sup> s — some 1.4 × 10<sup>10</sup> laps every second.',
          'This speed-independence is why the <strong>cyclotron</strong> works. A cyclotron accelerates particles with an alternating electric field across a gap between two D-shaped magnets, and the particle must cross the gap in step with the alternations. Because the orbital period never changes as the particle speeds up and spirals outward, a fixed radio frequency stays in step automatically — the machine needs no retuning. (Until relativity makes very fast particles effectively heavier; then the timing drifts and synchrotrons, which retune continuously, take over.)'
        ]
      },
      {
        heading: 'The mass spectrometer: weighing by radius',
        body: [
          'A mass spectrometer measures the masses of atoms and molecules, and its core is pure Topic-10.3 physics. Ions are first given a known speed — usually by passing them through the velocity selector of Topic 10.6 — then fired perpendicular into a known field B. Each ion follows a semicircle of radius r = mv/qB and lands on a detector plate; where it lands fixes r, and m = qrB/v follows at once. Lighter ions curve sharply and land close to the slit; heavier ones barely bend and land far out.',
          'Isotopes — atoms of the same element with different neutron counts — are chemically identical, so chemistry cannot separate them, but the mass term in r = mv/qB can. Singly charged carbon-12 and carbon-14 ions moving at 1 × 10<sup>5</sup> m/s in a 0.5 T field land at radii of 2.49 cm and 2.90 cm: separate spots on the detector, from which carbon dating and countless analyses count isotopes atom by atom. The same machines identify trace drugs, pollutants and rock samples purely by mass.'
        ]
      },
      {
        heading: 'Helices: when velocity has a component along B',
        body: [
          'Everything above assumed v perpendicular to B. If the velocity also has a component <em>along</em> the field, remember Topic 10.2: parallel motion feels no force. The perpendicular component circles as before while the parallel component glides straight through, and the sum is a <strong>helix</strong> — a circle stretched along the field direction like a spring, advancing one pitch per period, with pitch = v<sub>∥</sub>T.',
          'Helical motion explains the aurora. Charged particles from the Sun spiral along the Earth’s field lines and are guided toward the magnetic poles, where they collide with air and set it glowing — which is why auroras ring the poles instead of blanketing the globe. The same guiding action traps plasma in the magnetic “bottles” studied for fusion reactors. One honest limitation: this chapter’s orbit formulas assume a uniform field and non-relativistic speeds; in the Earth’s gently curving field, or near light speed, the tidy circles distort into more complicated spirals.'
        ]
      }
    ],
    workedExample: {
      problem: 'An electron (m = 9.11 × 10⁻³¹ kg, q = 1.602 × 10⁻¹⁹ C) moves at 2.0 × 10⁶ m/s perpendicular to a uniform 0.50 T field. (a) Find the radius of its circular path. (b) Find its orbital period and frequency. (c) Repeat both for a proton (m = 1.673 × 10⁻²⁷ kg) at the same speed in the same field.',
      solution: [
        'Step 1 — given: v = 2.0 × 10<sup>6</sup> m/s, B = 0.50 T; electron and proton data as listed.',
        'Step 2 — principle: r = mv/(qB) from qvB = mv²/r; T = 2πm/(qB); f = 1/T.',
        'Step 3 — electron radius: r = (9.11 × 10<sup>−31</sup> × 2.0 × 10<sup>6</sup>)/(1.602 × 10<sup>−19</sup> × 0.50) = 1.822 × 10<sup>−24</sup>/8.01 × 10<sup>−20</sup> = 2.28 × 10<sup>−5</sup> m.',
        'Step 4 — electron period: T = 2π × 9.11 × 10<sup>−31</sup>/8.01 × 10<sup>−20</sup> = 7.1 × 10<sup>−11</sup> s, so f = 1/T = 1.4 × 10<sup>10</sup> Hz.',
        'Step 5 — proton: r = (1.673 × 10<sup>−27</sup> × 2.0 × 10<sup>6</sup>)/8.01 × 10<sup>−20</sup> = 4.2 × 10<sup>−2</sup> m; T = 2π × 1.673 × 10<sup>−27</sup>/8.01 × 10<sup>−20</sup> = 1.3 × 10<sup>−7</sup> s.',
        'Answer: the electron circles at r ≈ 2.28 × 10<sup>−5</sup> m with T ≈ 7.1 × 10<sup>−11</sup> s (1.4 × 10<sup>10</sup> Hz); the proton, 1836 times heavier, at r ≈ 4.2 cm with T ≈ 1.3 × 10<sup>−7</sup> s. Check: the radius ratio 4.2 × 10<sup>−2</sup>/2.28 × 10<sup>−5</sup> ≈ 1830, essentially the proton-to-electron mass ratio — exactly what r ∝ m predicts at equal speed and charge.'
      ]
    },
    keyPoints: [
      'Equate magnetic force to centripetal force: qvB = mv²/r gives r = mv/(qB) — more momentum, wider circle; stronger field, tighter circle.',
      'The magnetic force does no work, so the speed is constant around the entire orbit.',
      'Period T = 2πm/(qB) is independent of speed — fast and slow particles lap together. This is what makes the cyclotron possible.',
      'Mass spectrometer: with v and B known, measured r gives m = qrB/v; isotopes separate because r ∝ m.',
      'A velocity component along B feels no force, so the path becomes a helix of pitch v∥T — auroras and magnetic bottles.',
      'The formulas assume a uniform field and non-relativistic speeds; near light speed, relativistic mass growth inflates r and the period.'
    ],
    misconceptions: [
      { wrong: 'A faster particle completes its circle in less time.', right: 'The period T = 2πm/qB contains no v. A faster particle travels a proportionally larger circle (r ∝ v) at proportionally higher speed, and the two effects cancel exactly: every lap takes the same time.' },
      { wrong: 'The magnetic field in a cyclotron is what accelerates the particles.', right: 'The magnetic field only bends the path — it can do no work. The accelerating is done by the electric field across the gap, timed to the speed-independent orbital period that the fixed field guarantees.' },
      { wrong: 'A stronger magnetic field flings particles into wider orbits.', right: 'The opposite: r = mv/qB shrinks as B grows. Stronger fields mean tighter circles and — since the speed is untouched — a higher orbital frequency.' }
    ],
    checks: [
      {
        q: 'In a uniform magnetic field, the speed of an electron on its circular path is doubled. Its orbital radius and period respectively',
        options: ['double; halve', 'double; stay the same', 'halve; stay the same', 'stay the same; double'],
        answer: 1,
        explain: 'r = mv/qB is proportional to v, so the radius doubles; but T = 2πm/qB is independent of speed, so the period is unchanged — the electron simply covers the bigger circle at the higher speed.'
      },
      {
        q: 'Singly charged ions move at the same speed perpendicular to the same field and follow semicircles to a detector. The ion landing farthest from the entry slit is the one with the',
        options: ['largest charge', 'largest mass', 'smallest mass', 'largest speed'],
        answer: 1,
        explain: 'With v, q and B fixed, r = mv/qB grows with mass: heavier ions bend less and land farther out — the mass-spectrometer principle.'
      },
      {
        q: 'A charged particle moves at 45° to a uniform field, neither along nor across it. Its path is',
        options: ['a straight line', 'a circle', 'a helix advancing along the field', 'a parabola'],
        answer: 2,
        explain: 'The velocity component across the field circles; the component along the field feels no force and glides straight on. Together they trace a helix whose pitch is set by the parallel component.'
      }
    ],
    faq: [
      { q: 'Why do auroras happen at the poles and not everywhere?', a: 'Solar charged particles spiral along the Earth’s field lines as helices. Those field lines converge on the magnetic poles, so the guided particles are delivered there, where they excite atmospheric atoms and molecules into glowing. Near the equator the field runs roughly horizontal and mostly shuttles the particles past us.' },
      { q: 'If the period never depends on speed, why do big accelerators not just use cyclotrons forever?', a: 'At speeds approaching light speed, relativity makes particles effectively heavier, so the true period grows beyond what T = 2πm/qB computed with the rest mass. The neat radio-frequency timing breaks down. Synchrotrons solve this by continuously retuning field and frequency as the beam gains energy.' },
      { q: 'How can a mass spectrometer tell isotopes apart if they have identical chemistry?', a: 'It never asks the atoms to react — it races them through a magnetic field. Same charge and speed but different mass means different radius (r = mv/qB), so the isotopes land at different positions on the detector. The machine weighs; it does not do chemistry.' }
    ]
  };

  /* 10.4 — Force on a Current-Carrying Conductor */
  N.content['force-on-conductor'] = {
    intro: [
      'Stretch a wire between the poles of a strong magnet and switch on the current: the wire jumps. Nothing about the wire is magnetic — copper never sticks to a refrigerator — yet the instant charge flows, the field pushes. The reason is Topic 10.2 in bulk: a current is a marching column of charges, each feeling a sideways magnetic force, and the lattice of the wire collects the sum of them. A force on every drifting electron becomes a force on the wire itself.',
      'That single idea, F = BIL sin θ, is the muscle inside every electric motor — fans, drills, washing machines, electric cars, and the industrial motors that turn a large share of the world’s generated electricity into motion. This topic derives the wire force from the drift picture, states the palm rule for its direction, and follows the logic one step further: bend the wire into a loop and the forces on opposite sides push opposite ways, twisting the loop — a torque, and with a current-flipping commutator, continuous rotation. The Force on a Current-Carrying Wire Lab below puts the jumping wire on your screen with sliders for B, I and L.'
    ],
    sections: [
      {
        heading: 'From drifting charges to F = BIL sin θ',
        body: [
          'Picture the wire as a pipe packed with carriers, n per cubic metre, each of charge q drifting at speed v<sub>d</sub>. A length L of wire contains nAL carriers (A the cross-sectional area); each feels a magnetic force qv<sub>d</sub>B when the drift cuts across the field, so the total force is nAL × qv<sub>d</sub>B = B(nqv<sub>d</sub>A)L. The bracket is exactly the current — I = nqv<sub>d</sub>A is the drift relation from Chapter 9 — so the force on the wire is <strong>F = BIL sin θ</strong>, with θ the angle between the wire and the field: maximum when they are perpendicular, zero when parallel.',
          'Numbers: a 0.2 m wire carrying 4 A perpendicular to a 0.5 T field feels F = 0.5 × 4 × 0.2 = 0.4 N — about the weight of 41 grams. Suddenly the jumping-wire demonstration makes sense: it takes a strong magnet and a few amperes, but the push is entirely visible. Direction comes from the palm rule with one simplification — point the thumb along the conventional current; fingers along B, force out of the palm, exactly as for a positive charge moving with the current.'
        ]
      },
      {
        heading: 'The motor principle: forces on a loop make a torque',
        body: [
          'Bend the wire into a rectangular loop and place it in a uniform field. The two sides lying across the field carry the current in opposite directions, so their forces are opposite — a couple that twists the loop about its central axis. The torque is greatest when the loop’s plane lies along the field and falls to zero when the plane is perpendicular to it; for a coil of N turns and area A carrying current I, the torque is τ = NBIA sin θ, with θ now the angle between the field and the loop’s normal. More turns, larger area, more current — each multiplies the twist.',
          'Left alone, the loop would rock into alignment and stop — every motor must solve this. The <strong>DC motor</strong> solves it with a <strong>commutator</strong>: a split-ring connector whose brushes reverse the current in the loop every half-turn, flipping the forces at exactly the moment they would otherwise oppose the rotation. The loop never finds equilibrium; it spins continuously, and a shaft fixed to it delivers steady mechanical power. Run the logic in reverse — spin the coil mechanically and it generates an EMF (Topic 10.7) — and you have a generator: motor and generator are the same machine wearing two uniforms.'
        ]
      },
      {
        heading: 'Parallel currents: attraction, repulsion and the ampere',
        body: [
          'Two long parallel wires each sit inside the circular field of the other, and the palm rule predicts the outcome: currents in the <em>same</em> direction attract; currents in <em>opposite</em> directions repel. The force per metre of wire works out to F/L = μ₀I₁I₂/2πd — Topic 10.1’s wire field feeding today’s wire force. Two 10 A wires 5 cm apart pull on each other with 4 × 10<sup>−4</sup> N per metre: gentle, but measurable with ordinary instruments.',
          'That measurability once defined the unit of current: before 2019, one ampere was the current that, flowing in each of two parallel wires one metre apart in vacuum, produced exactly 2 × 10<sup>−7</sup> N of force per metre between them. Power engineers have a more urgent interest: during a short circuit, currents of thousands of amperes make cable bundles and busbars slam together or whip apart — the parallel-wire force is a real structural load, not a curiosity.'
        ]
      },
      {
        heading: 'Limits and practical notes',
        body: [
          'The formula F = BIL sin θ is exact only for a straight wire of length L in a uniform field — and L means the length actually inside the field. A 2 m wire passing through a 5 cm magnet gap counts only 5 cm of force-producing length; the rest experiences no field and contributes nothing. Curved wires and non-uniform fields must be handled piece by piece, and where B varies strongly the simple product becomes an average.',
          'The smallness of everyday forces explains motor design. A household wire in the Earth’s field feels BIL ≈ 5 × 10<sup>−5</sup> × 1 × 1 = 0.00005 N — nothing at all. To get useful torque from affordable currents, motors multiply every factor: strong permanent or electromagnets for B, many turns for the effective length, iron geometries to concentrate the flux, and tens of amperes through the windings at start-up. Nothing in F = BIL sin θ forbids big forces — the engineering is about making B, I and L big at the same time.'
        ]
      }
    ],
    workedExample: {
      problem: 'A straight wire 0.20 m long carries a current of 4.0 A in a uniform field of 0.50 T. (a) Find the force when the wire is perpendicular to the field. (b) Find it when the wire makes 30° with the field. (c) State the direction of the force in (a), and what hanging mass it could support against gravity.',
      solution: [
        'Step 1 — given: B = 0.50 T, I = 4.0 A, L = 0.20 m; θ = 90°, then 30°.',
        'Step 2 — principle: F = BIL sin θ; palm rule for direction; equivalent mass m = F/g.',
        'Step 3 — (a): F = 0.50 × 4.0 × 0.20 × sin 90° = 0.40 N.',
        'Step 4 — (b): F = 0.40 × sin 30° = 0.40 × 0.5 = 0.20 N.',
        'Step 5 — (c): fingers along B, thumb along the current: the force pushes perpendicular to both the wire and the field. Equivalent mass = 0.40/9.8 ≈ 0.041 kg.',
        'Answer: 0.40 N with the wire across the field; 0.20 N at 30° (halved, since sin 30° = 0.5); the force is sideways — perpendicular to wire and field alike — and 0.40 N equals the weight of about 41 grams. Reasonableness: a strong magnet plus a few amperes gives a kick you can see, which is precisely the jumping-wire demonstration.'
      ]
    },
    keyPoints: [
      'F = BIL sin θ for a straight wire in a uniform field; θ lies between the wire and B — maximum perpendicular, zero parallel.',
      'The wire force is the drift-picture sum of qv_dB on the carriers; I = nqv_dA bridges Topic 10.2’s charge force to the wire.',
      'Palm rule: fingers along B, thumb along the conventional current, force out of the palm.',
      'A current loop feels equal, opposite forces on opposite sides — a torque τ = NBIA sin θ; a commutator reversing the current each half-turn makes the DC motor.',
      'Parallel currents attract (same direction) or repel (opposite); F/L = μ₀I₁I₂/2πd once defined the ampere.',
      'Only the length of wire inside the field counts, and the field must be uniform for the simple product to hold.'
    ],
    misconceptions: [
      { wrong: 'The force on a current-carrying wire points along the magnetic field, from north to south.', right: 'It is perpendicular to both the wire and the field — sideways, out of the plane containing them. A wire lying exactly along the field feels no force at all, because sin 0° = 0.' },
      { wrong: 'A wire parallel to the field feels the maximum force because the field flows along it.', right: 'The reverse is true: F = BIL sin θ gives zero for θ = 0°. Maximum force needs the wire stretched across the field, so the drifting charges cut across the field lines.' },
      { wrong: 'The whole length of a long wire counts in F = BIL, even the part outside the magnet.', right: 'Only the portion sitting in the field contributes. A 2 m wire passing through a 5 cm gap takes L = 0.05 m in the formula; the rest is in negligible field and feels no force.' }
    ],
    checks: [
      {
        q: 'A 0.20 m wire carrying 4.0 A lies perpendicular to a uniform 0.50 T field. The force on it is',
        options: ['0.040 N', '0.20 N', '0.40 N', '4.0 N'],
        answer: 2,
        explain: 'F = BIL sin 90° = 0.50 × 4.0 × 0.20 = 0.40 N. (0.20 N would be the value at 30°.)'
      },
      {
        q: 'Two long parallel wires carry currents in the same direction. The wires',
        options: ['repel each other', 'attract each other', 'feel no force', 'first attract, then repel'],
        answer: 1,
        explain: 'Each wire sits in the circular field of the other, and the palm rule gives a force pushing them together. Opposite currents would push apart.'
      },
      {
        q: 'A rectangular current loop sits in a uniform field with its plane parallel to B. The loop',
        options: ['feels no net force or torque', 'feels a net force but no torque', 'rotates, because opposite sides feel opposite forces', 'is squeezed uniformly inward'],
        answer: 2,
        explain: 'The two sides crossing the field carry current in opposite directions, so they feel equal and opposite forces — a couple that torques the loop about its axis. That twisting is the motor principle.'
      }
    ],
    faq: [
      { q: 'If the force comes from forces on the drifting electrons, why does the wire move instead of just the electrons?', a: 'The electrons cannot leave the wire. Each one’s sideways magnetic push is handed on to the lattice through collisions with the metal ions, and the sum of billions of such transfers is the force F = BIL acting on the wire as a whole.' },
      { q: 'Why do motors need a commutator — why not just let the loop turn?', a: 'Without current reversal, the loop would swing into alignment with the field and stop there, the rotating forces becoming holding forces. The commutator reverses the current every half-turn so the torque always acts the same rotational way, turning oscillation into continuous spin.' },
      { q: 'Where does a motor’s mechanical energy actually come from?', a: 'From the power supply. The battery pumps charge; the magnetic field merely converts current into torque, and when the motor works harder it draws more current to pay. The bookkeeping is checked in Topic 10.7, where the same machine run backwards returns electrical energy as a generator.' }
    ]
  };

  /* 10.5 — Magnetic Flux & Flux Linkage */
  N.content['magnetic-flux'] = {
    intro: [
      'Hold a picture frame up in the rain and ask: how much rain passes through it? The answer depends on how hard it rains, how big the frame is, and how it is tilted — face the sky and you catch the most, turn it edge-on and you catch nothing. Magnetic flux asks the identical question about a magnetic field: how much of it threads through a loop? The answer — field strength times effective area — is a single number, and it is about to become the most important quantity in the chapter.',
      'Because Faraday’s great discovery, arriving in Topic 10.7, is that <em>changing</em> this number generates electricity. Every generator in every power station is a machine for changing magnetic flux through rotating coils, and every transformer on every utility pole is a machine for changing it through stationary ones. This topic defines flux carefully — Φ = BA cos θ, measured in webers — along with its multi-turn extension, flux linkage NΦ, so the induction laws have something precise to act on. The Magnetic Flux Lab below lets you tilt, resize and re-strengthen the field through a loop while a live meter reads the flux.'
    ],
    sections: [
      {
        heading: 'Counting field through a loop',
        body: [
          'The magnetic flux through a surface is <strong>Φ = BA cos θ</strong>, where B is the (uniform) flux density in tesla, A the area of the loop in square metres, and θ the angle between <em>B and the normal to the loop</em> — the perpendicular to its plane, not the plane itself. The unit is the weber (Wb), with 1 Wb = 1 T·m². The definition is deliberately the “rain through a frame” answer: field strength times the area effectively presented to it.',
          'Run the cases. A loop whose normal lies along the field (θ = 0°) catches the maximum, Φ = BA. Tilt it and the catch shrinks as cos θ; when the loop lies edge-on to the field (θ = 90°) the flux is zero — the field skims along the surface, threading through nothing. For B = 0.5 T through an area of 0.02 m² at θ = 30°: Φ = 0.5 × 0.02 × cos 30° = 0.01 × 0.866 = 8.66 × 10<sup>−3</sup> Wb.'
        ]
      },
      {
        heading: 'Tilt is projected area',
        body: [
          'The cos θ has a geometric reading: a loop tilted by θ from the field direction presents to the field only its projected area A cos θ — the shadow it would cast on a plane perpendicular to B. Flux is field times shadow: <strong>Φ = B × (projected area)</strong>. This one sentence resolves most exam traps. If a problem quotes instead the angle between the field and the <em>plane</em> of the loop, remember that the normal stands 90° from the plane: a 30° tilt quoted from the plane means θ = 60° from the normal, and Φ = BA cos 60° = BA/2.',
          'The same idea extends in principle to non-uniform fields and curved surfaces: slice the surface into pieces small enough that B is effectively constant over each, flux each piece, and add. At this level you are safe treating Φ = BA cos θ as an average-field statement — flux equals the average component of B along the normal, multiplied by area.'
        ]
      },
      {
        heading: 'Flux linkage: multiplying by turns',
        body: [
          'One loop of wire catches Φ; a coil of N tightly wound turns catches the same flux N times over, once per turn. The product <strong>NΦ is the flux linkage</strong>, measured in weber-turns, and it is linkage — not bare flux — that Faraday’s law will differentiate. A 200-turn coil with 8.66 × 10<sup>−3</sup> Wb through each turn carries a linkage of 200 × 8.66 × 10<sup>−3</sup> ≈ 1.73 Wb-turns; double the turns and you double the EMF that the same flux change will later induce.',
          'The multiplication assumes tight winding — turns stacked so closely that each embraces essentially the same flux. A long, loosely wound coil, or a buckled one, does not share its flux so democratically, and engineers then speak of an effective turns count. For every coil met in this chapter, tight winding is understood.'
        ]
      },
      {
        heading: 'Three ways to change flux — the whole of induction',
        body: [
          'Stare at Φ = BA cos θ and notice that it contains exactly three dials: <strong>B</strong>, <strong>A</strong> and <strong>θ</strong>. Change the field — move a magnet toward the loop, or vary the current in a neighbouring coil — and flux changes. Change the area — let a sliding rod widen the loop — and flux changes. Change the angle — rotate the loop in a fixed field — and flux oscillates. Every generator ever built is one of these strategies executed industrially: transformers work the B dial, sliding-rod and rail setups work the A dial, and the rotating coils of power-station alternators sweep the θ dial round and round.',
          'One caution before the machinery arrives. Flux is a static accounting quantity — a measure of field through area at an instant. Nothing flows, whatever the name suggests; “flux” is inherited from an analogy, not a mechanism. And a huge steady flux induces exactly nothing: a magnet parked inside a coil holds Φ at its maximum while the galvanometer sits at zero. Only <em>change</em> in Φ does any work — which is the entire subject of Topic 10.7.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rectangular loop 10 cm × 20 cm sits in a uniform field of 0.50 T. (a) Find the flux when the loop’s normal is parallel to the field. (b) Find the flux when the normal makes 30° with the field. (c) The loop is wound as a 200-turn coil at that same 30° orientation: find the flux linkage.',
      solution: [
        'Step 1 — given: A = 0.10 × 0.20 = 0.020 m<sup>2</sup>; B = 0.50 T; θ = 0°, then 30°; N = 200.',
        'Step 2 — principle: Φ = BA cos θ; flux linkage = NΦ.',
        'Step 3 — (a): Φ = 0.50 × 0.020 × cos 0° = 1.0 × 10<sup>−2</sup> Wb.',
        'Step 4 — (b): Φ = 0.50 × 0.020 × cos 30° = 0.010 × 0.866 = 8.66 × 10<sup>−3</sup> Wb.',
        'Step 5 — (c): linkage = NΦ = 200 × 8.66 × 10<sup>−3</sup> = 1.73 Wb-turns.',
        'Answer: 1.0 × 10<sup>−2</sup> Wb face-on; 8.66 × 10<sup>−3</sup> Wb at 30° (87% of maximum — cos 30° declines gently); 1.73 Wb-turns of linkage for the 200-turn coil. Check the tilt logic: at 60° the flux would be 0.50 × 0.020 × cos 60° = 5.0 × 10<sup>−3</sup> Wb, exactly half the face-on value.'
      ]
    },
    keyPoints: [
      'Flux is Φ = BA cos θ, unit weber (1 Wb = 1 T·m²); θ is measured from the normal to the loop, not from its plane.',
      'Maximum Φ = BA with the normal along the field; zero when the loop lies edge-on.',
      'cos θ is projected area: flux = B × the shadow the loop casts on a plane perpendicular to the field.',
      'Flux linkage = NΦ for N tightly wound turns — the quantity Faraday’s law acts on.',
      'Only three dials change flux: B, A or θ — the three strategies behind every generator and transformer.',
      'Flux is not a flow, and a large steady flux induces nothing; only its change matters.'
    ],
    misconceptions: [
      { wrong: 'θ in Φ = BA cos θ is the angle between the field and the plane of the loop.', right: 'It is the angle between the field and the normal to the loop. The two conventions differ by 90°, which swaps sine for cosine and quietly halves or zeroes an answer. If given the angle to the plane, subtract it from 90° before taking the cosine.' },
      { wrong: 'Zero flux through a loop means there is no magnetic field there.', right: 'It means no component of the field threads the loop — the field can be strong but parallel to the loop’s plane. Flux measures the through-the-loop component, not the field’s existence.' },
      { wrong: 'A bigger flux automatically means a bigger induced EMF.', right: 'EMF depends on how fast flux changes, not on how large it is. An enormous steady flux induces nothing; a tiny flux changing fast induces plenty — the distinction is the whole point of Faraday’s law in Topic 10.7.' }
    ],
    checks: [
      {
        q: 'A loop of area 0.020 m² sits in a 0.50 T field, its normal at 30° to the field. The flux through it is',
        options: ['5.0 × 10⁻³ Wb', '8.66 × 10⁻³ Wb', '1.0 × 10⁻² Wb', '2.5 × 10⁻³ Wb'],
        answer: 1,
        explain: 'Φ = BA cos 30° = 0.50 × 0.020 × 0.866 = 8.66 × 10⁻³ Wb. (5.0 × 10⁻³ Wb uses cos 60° — the angle-from-the-plane trap.)'
      },
      {
        q: 'A loop lies with its plane parallel to a uniform field. The flux through it is',
        options: ['BA', 'BA/2', 'zero', 'equal to B × perimeter'],
        answer: 2,
        explain: 'Edge-on to the field, the loop’s normal is perpendicular to B, so θ = 90° and Φ = BA cos 90° = 0. The field skims along the loop without threading it.'
      },
      {
        q: 'A 500-turn coil has 2.0 × 10⁻⁴ Wb through each turn. Its flux linkage is',
        options: ['2.0 × 10⁻⁴ Wb', '1.0 × 10⁻³ Wb', '0.10 Wb-turns', '500 Wb'],
        answer: 2,
        explain: 'Linkage = NΦ = 500 × 2.0 × 10⁻⁴ = 0.10 Wb-turns. Each turn catches the same flux, and the coil catches it 500 times over.'
      }
    ],
    faq: [
      { q: 'Why measure the angle from the normal instead of from the loop’s surface, which feels more natural?', a: 'Because the normal defines the loop’s orientation as a vector — the area vector — and flux is then a clean scalar product of B with it. It also makes rotation continuous: as the loop turns steadily, θ advances steadily and Φ = BA cos θ traces a smooth cosine, which is exactly the shape of generator output in Topic 10.7.' },
      { q: 'What is the point of flux if nothing flows?', a: 'It is bookkeeping that pays off one topic later. Faraday’s law says induced EMF is proportional to the rate of change of linkage — so flux is the quantity whose changing you engineer. Naming it and measuring it is what lets you design a generator on paper before building one.' },
      { q: 'Does a bigger loop always catch more flux?', a: 'Only in a uniform field that covers it. Enlarging a loop in a non-uniform field — near a small magnet, say — may add area that sits where the field is weak, so the flux grows less than proportionally. The formula Φ = BA cos θ assumes the same B everywhere on the loop.' }
    ]
  };

  /* 10.6 — The Velocity Selector */
  N.content['velocity-selector'] = {
    intro: [
      'A stream of ions arrives at your instrument carrying a mystery: each particle’s mass is encoded in how it bends, but the bending depends on speed too — and the ions left the source with a whole scatter of speeds. Before you can weigh them, you must make them all move at one speed. The solution is one of the most elegant devices in physics: two fields, electric and magnetic, crossed at right angles and arranged to push opposite ways, cancelling for a single speed and for no other.',
      'The velocity selector passes exactly those particles whose speed satisfies v = E/B, whatever their charge or mass, and sweeps every other speed aside into the walls. This topic derives the balance condition, traces what happens to particles that are too fast or too slow, and follows the selected beam into the mass spectrometer, where Topic 10.3’s r = mv/qB finishes the analysis. The Velocity Selector Lab below hands you the plate voltage, the field and the exit slits to tune.'
    ],
    sections: [
      {
        heading: 'Two forces, one balance',
        body: [
          'Set up a region with a uniform electric field E — say, from parallel plates — and a uniform magnetic field B perpendicular to it, both perpendicular to the beam direction. A positive particle crossing this region feels two forces at once: the electric force qE, fixed, along the field lines; and the magnetic force qvB, growing with speed, perpendicular to the velocity. Arrange the fields so the two forces point in <em>opposite</em> directions, and exactly one speed makes them cancel: <strong>qE = qvB</strong>, so <strong>v = E/B</strong>.',
          'Notice what is missing from the answer: q. The charge cancels — the selected speed is the same for a proton, an electron or a doubly charged ion — and mass never appears at all. The selector is perfectly democratic about what a particle is; it cares only about how fast it moves. With E = 3000 V/m and B = 5 × 10<sup>−3</sup> T — thirty volts across plates one centimetre apart, and a modest magnet — the passed speed is v = 3000/0.005 = 6 × 10<sup>5</sup> m/s. Check the balance in forces: qE = 1.602 × 10<sup>−19</sup> × 3000 = 4.8 × 10<sup>−16</sup> N, and qvB = 1.602 × 10<sup>−19</sup> × 6 × 10<sup>5</sup> × 0.005 = 4.8 × 10<sup>−16</sup> N. Equal, as the balance condition demands.'
        ]
      },
      {
        heading: 'Too fast, too slow',
        body: [
          'Send in a particle faster than E/B and the magnetic force, which grows with v, overpowers the fixed electric force: the particle veers toward the magnetic-force side and strikes the wall. Slower than E/B, the electric force wins and the particle drifts the other way to the opposite wall. Only the particle at precisely v = E/B glides between the walls and out through the slit — and since the net force on it is zero, it crosses the region undeflected and at unchanged speed.',
          'The geometry is forgiving in one respect and strict in another. Forgiving about charge: reverse the particle’s sign and <em>both</em> forces reverse together — the electric force flips along E, the magnetic force flips with it — so the balance survives untouched. Strict about speed: widen the slits and a band of speeds passes, degrading your resolution; tilt the fields out of perpendicularity and the balance shifts from trajectory to trajectory. Real selectors are rated by their speed spread — often a fraction of a percent.'
        ]
      },
      {
        heading: 'Gatekeeper of the mass spectrometer',
        body: [
          'In the mass spectrometer of Topic 10.3, r = mv/qB lets you weigh an ion only if you know v. The velocity selector supplies that: it guarantees every ion entering the analyzer has v = E/B, whatever scatter they left the source with. Downstream, the analyzer field bends each ion into r = mv/qB = mE/(qB²), and the detector plate records where each mass lands. The two-stage machine — selector, then analyzer — is the classic layout of the Bainbridge mass spectrometer.',
          'The same crossed-field trick serves wherever a monoenergetic beam is wanted: preparing ion beams for precision experiments, energy-filtering electrons in older tube instruments, and velocity-sorting charged dust in plasma and space-physics apparatus. Wherever knowing the speed is a prerequisite for measuring anything else, E over B is the tool of choice.'
        ]
      },
      {
        heading: 'Design notes and honest limits',
        body: [
          'Designing a selector means choosing E and B for the target speed, since the ratio alone fixes v: bigger fields for faster particles. The plates must be long enough, and the magnet uniform enough, that the crossed region really is uniform over the whole transit; fringing fields at the edges bend paths slightly on entry and exit, which careful pole-piece design and the slits minimise. And the arithmetic assumes non-relativistic particles — near light speed, the magnetic force formula itself needs correcting and the selected velocity shifts accordingly.',
          'One blind spot is fundamental: the selector cannot see neutral particles. With no charge there is no qE and no qvB, and a neutral molecule sails through every field combination identically — which is why mass spectrometers ionise their samples first. Chapter 9’s ionisation exists to feed this chapter’s fields.'
        ]
      }
    ],
    workedExample: {
      problem: 'A velocity selector has parallel plates 1.0 cm apart with 30 V across them, and a magnetic field of 5.0 × 10⁻³ T perpendicular to both the electric field and the beam. (a) Find the selected speed. (b) Show that the two forces on a proton moving at that speed are equal. (c) A proton enters at half the selected speed: which force wins, and what happens to it?',
      solution: [
        'Step 1 — given: d = 0.010 m, V = 30 V, so E = V/d = 30/0.010 = 3000 V/m; B = 5.0 × 10<sup>−3</sup> T; q = 1.602 × 10<sup>−19</sup> C.',
        'Step 2 — principle: balance qE = qvB gives v = E/B; off-speed, compare qE with qvB.',
        'Step 3 — (a): v = E/B = 3000/(5.0 × 10<sup>−3</sup>) = 6.0 × 10<sup>5</sup> m/s.',
        'Step 4 — (b): qE = 1.602 × 10<sup>−19</sup> × 3000 = 4.8 × 10<sup>−16</sup> N; qvB = 1.602 × 10<sup>−19</sup> × 6.0 × 10<sup>5</sup> × 5.0 × 10<sup>−3</sup> = 4.8 × 10<sup>−16</sup> N — equal.',
        'Step 5 — (c): at 3.0 × 10<sup>5</sup> m/s, qvB = 2.4 × 10<sup>−16</sup> N, which is less than qE = 4.8 × 10<sup>−16</sup> N: the electric force dominates.',
        'Answer: selected speed 6.0 × 10<sup>5</sup> m/s; the balanced forces each equal 4.8 × 10<sup>−16</sup> N; the half-speed proton is shoved aside by the unbalanced electric force and ends on a plate — it never reaches the exit slit. Reasonableness: halving v halves qvB while qE stands still, so the mismatch is a clean factor of two.'
      ]
    },
    keyPoints: [
      'Crossed uniform fields, both perpendicular to the beam: electric force qE and magnetic force qvB oppose; balance gives v = E/B.',
      'The selected speed is independent of charge and mass — the selector filters speed only.',
      'Too fast: the magnetic force wins and the particle veers to the magnetic-force side. Too slow: the electric force wins, opposite wall.',
      'The selected particle passes with zero net force — undeflected and at unchanged speed.',
      'Feeding a mass analyzer: with v fixed at E/B, r = mv/qB sorts ions by mass (Bainbridge spectrometer).',
      'Real selectors have a finite speed spread from slit width, field fringing and misalignment; neutral particles pass through untouched.'
    ],
    misconceptions: [
      { wrong: 'Heavier particles need a different field setting to pass the selector.', right: 'Mass appears nowhere in v = E/B. A proton and a uranium ion at the same speed pass together. What the selector cannot do is compensate for different speeds — that is its entire job.' },
      { wrong: 'The velocity selector only works for positive charges.', right: 'For a negative charge both forces reverse — the electric force points opposite to E, and the magnetic force flips as well — so they still oppose each other and still cancel at v = E/B. The exit slit never asks for the particle’s sign.' },
      { wrong: 'A particle that passes the selector has been slowed down to the selected speed.', right: 'Nothing slows it. The selected particle crosses with zero net force, so its speed is untouched; off-speed particles are simply deflected out of the beam — discarded, not corrected.' }
    ],
    checks: [
      {
        q: 'A selector has E = 3000 V/m and B = 5.0 × 10⁻³ T. The speed that passes undeflected is',
        options: ['1.67 × 10⁻⁶ m/s', '6.0 × 10⁵ m/s', '1.5 × 10⁶ m/s', '6.0 × 10⁸ m/s'],
        answer: 1,
        explain: 'v = E/B = 3000/0.005 = 6.0 × 10⁵ m/s. (1.67 × 10⁻⁶ m/s is B/E — the inverted ratio, a classic slip.)'
      },
      {
        q: 'A particle travels through the selector faster than E/B. It',
        options: ['passes straight through', 'is deflected toward the side the magnetic force pushes', 'is deflected toward the side the electric force pushes', 'slows down to E/B and then passes'],
        answer: 1,
        explain: 'qvB grows with v, so above E/B the magnetic force exceeds the fixed qE and the particle veers toward the magnetic-force side — into a wall, not through the slit.'
      },
      {
        q: 'In a Bainbridge mass spectrometer, the velocity selector sits before the analyzing field because',
        options: ['it accelerates the ions to high energy', 'it makes all ions enter the analyzer at one known speed, so r depends only on mass', 'it filters out ions of the wrong charge', 'it focuses the beam onto the detector'],
        answer: 1,
        explain: 'With v fixed at E/B, the analyzer radius r = mv/qB is set by mass alone (for singly charged ions), so the landing position measures mass — the whole purpose of the machine.'
      }
    ],
    faq: [
      { q: 'Why cross the fields at right angles — would another angle work?', a: 'The cancellation needs the two forces to lie along one line, opposite in sense. Since the magnetic force is perpendicular to the velocity while the electric force lies along E, the clean geometry makes E, B and the beam mutually perpendicular. Other angles leave a residual sideways component at every speed, with no complete balance anywhere.' },
      { q: 'How do you choose E and B in practice?', a: 'From the speed you want, since v = E/B. A proton accelerated through 1000 V arrives near 4.4 × 10⁵ m/s; with B = 5 × 10⁻³ T you would set E ≈ 2200 V/m — about 22 V across plates 1 cm apart. Conveniently laboratory-scale numbers.' },
      { q: 'What limits how narrow the selected speed band can be?', a: 'Geometry and field quality: slit widths set how much deflection is tolerated before a particle misses the exit; fringing fields at the region’s edges perturb slow and fast particles differently; any misalignment of E and B from exact perpendicularity tilts the balance. Precision instruments hold speed spreads well below one percent.' }
    ]
  };

  /* 10.7 — Electromagnetic Induction & Faraday’s Law */
  N.content['electromagnetic-induction'] = {
    intro: [
      'In August 1831 Michael Faraday wound a coil around an iron ring, closed a switch, and watched the galvanometer connected to a second coil on the same ring. Nothing — except at the very moment of switching, when the needle kicked, and again, the other way, when he opened the switch. He spent the following weeks discovering the rule the kick obeyed: electricity appears only while magnetic flux through a circuit is changing. Move the magnet, move the coil, vary a neighbouring current — anything that changes Φ — and EMF appears; hold everything steady and the needle sleeps.',
      'That rule, Faraday’s law of induction, is the hinge of modern civilisation: every generator in every power station is a machine for changing flux through rotating coils, and every transformer on every utility pole is a machine for changing it through stationary ones. This topic states ε = −NΔΦ/Δt, works it for changing fields and for rods sliding through fields (motional EMF, ε = BLv), learns to read EMF–time graphs, and follows a rotating coil all the way to alternating current. The Faraday Induction Lab below drops magnets through coils and slides rods through fields while live graphs trace every induced EMF.'
    ],
    sections: [
      {
        heading: 'Faraday’s law: EMF from changing flux',
        body: [
          'The average EMF induced in a coil of N turns is <strong>ε = −N ΔΦ/Δt</strong>: the change in flux linkage divided by the time taken, with the minus sign whose meaning is Lenz’s law — the next topic, which fixes the direction of the induced current. Read the equation as a rate: it is not the size of the flux that matters but the steepness of its change. A flux that grows by 10<sup>−3</sup> Wb through a 100-turn coil in 0.2 s induces ε = 100 × 10<sup>−3</sup>/0.2 = 0.5 V while it changes — and zero forever after, however large the flux sits.',
          'Every mechanism for changing Φ from Topic 10.5 is a mechanism for inducing EMF: vary B (a magnet approaching, or a neighbouring coil’s current changing — the transformer), vary A (a rod sliding along rails, widening the loop), vary θ (a coil rotating — the generator), or translate the loop through a non-uniform field (a coil entering or leaving a field region). One law covers all of them, which is why Faraday’s modest iron ring grew into the electrical age.'
        ]
      },
      {
        heading: 'Motional EMF: the sliding rod',
        body: [
          'The cleanest case to compute is a rod of length L sliding at speed v across a field B, on rails that close a circuit. As the rod moves, the free charges inside it are carried sideways through the field and pushed toward one end by the magnetic force qvB; charge piles up until the electric field between the ends pushes back equally. The potential difference across the rod — the <strong>motional EMF</strong> — is <strong>ε = BLv</strong>, valid when the rod, its velocity and the field are mutually perpendicular. A 0.5 m rod at 3 m/s across 0.4 T generates 0.4 × 0.5 × 3 = 0.6 V.',
          'Follow the energy and the books balance exactly. Close the rail circuit with a resistance of 0.6 Ω and the rod drives I = ε/R = 1 A. That current in the field makes the rod feel a retarding force F = BIL = 0.4 × 1 × 0.5 = 0.2 N, so holding the speed takes mechanical power Fv = 0.2 × 3 = 0.6 W — precisely the electrical power εI = 0.6 W dissipated in the resistance. Generation is not free: you push the rod, the field resists, and your pushing pays the bill. Why the force opposes the motion is Lenz’s law, next topic.'
        ]
      },
      {
        heading: 'Reading EMF–time graphs',
        body: [
          'Drop a bar magnet through a stationary coil and record EMF against time. The trace shows two opposite-polarity pulses: one as the magnet approaches and flux through the coil grows, the other as it leaves and flux decays. The EMF at any instant is proportional to the <em>slope</em> of the flux–time curve — zero while the magnet is far away, peaking where the flux changes fastest, momentarily zero at the instant the flux is maximal with the magnet centred in the coil, and flipping sign on exit. Tall narrow pulses mean a fast magnet; low broad pulses a slow one; the sign of each pulse tells you which pole led.',
          'Two habits prevent most mistakes. First, always ask “what is ΔΦ/Δt right now?” — never “how big is Φ?”. A huge flux changing lazily induces less than a small flux changing quickly. Second, remember the N: the same flux change through a 1000-turn coil induces a thousand times the EMF of a single turn, which is why practical machines are wound with hundreds of turns of necessarily thin wire.'
        ]
      },
      {
        heading: 'The generator: Faraday turned by a turbine',
        body: [
          'Rotate a coil of N turns and area A at angular velocity ω in a uniform field B, and the flux through it is Φ = BA cos ωt — Topic 10.5’s θ advancing steadily. Faraday’s law turns that oscillating flux into an oscillating EMF: ε = NBAω sin ωt, peaking at <strong>ε₀ = NBAω</strong>. A 100-turn coil of area 0.01 m² spinning at 50 revolutions per second (ω = 2π × 50 ≈ 314 rad/s) in a 0.5 T field peaks at ε₀ = 100 × 0.5 × 0.01 × 314 ≈ 157 V — the anatomy of an alternator.',
          'Connect the coil through slip rings and the alternator delivers AC; replace them with a commutator (Topic 10.4) and the output is rectified into lumpy DC. And the machine is perfectly reversible: spin it mechanically and it generates; drive current through it and it motors. Real machines add imperfections — coil resistance wastes power as heat, flux leaks around the iron, friction drags the bearings — but the formulas above are the idealised core every one of them is built around.'
        ]
      }
    ],
    workedExample: {
      problem: 'Part 1: a 100-turn coil sits where the flux through each turn rises steadily from zero to 1.0 × 10⁻³ Wb in 0.20 s; find the average EMF. Part 2: a 0.50 m rod slides at 3.0 m/s perpendicular to a 0.40 T field, on rails of total resistance 0.60 Ω. Find (a) the motional EMF, (b) the current, (c) the force needed to keep the rod moving, and (d) check the power balance.',
      solution: [
        'Step 1 — part 1, given: N = 100, ΔΦ = 1.0 × 10<sup>−3</sup> Wb, Δt = 0.20 s.',
        'Step 2 — principle: magnitude |ε| = NΔΦ/Δt (the minus sign fixes direction — Topic 10.8).',
        'Step 3 — substitution: |ε| = 100 × (1.0 × 10<sup>−3</sup>)/0.20 = 0.50 V.',
        'Step 4 — part 2(a): ε = BLv = 0.40 × 0.50 × 3.0 = 0.60 V. (b): I = ε/R = 0.60/0.60 = 1.0 A.',
        'Step 5 — (c): F = BIL = 0.40 × 1.0 × 0.50 = 0.20 N, opposing the motion. (d): mechanical power in = Fv = 0.20 × 3.0 = 0.60 W; electrical power out = εI = 0.60 × 1.0 = 0.60 W.',
        'Answer: 0.50 V average EMF in the coil; 0.60 V from the rod, driving 1.0 A, needing a 0.20 N push, with 0.60 W of mechanical power arriving as 0.60 W of electrical power. Reasonableness: the books balance to the last decimal — as they must, because the retarding force is nature’s invoice for the energy generated.'
      ]
    },
    keyPoints: [
      'Faraday’s law: ε = −NΔΦ/Δt — induced EMF equals the rate of change of flux linkage.',
      'Only changing flux induces; the mechanisms are changing B, A, θ, or moving the circuit through a non-uniform field.',
      'Motional EMF of a rod cutting field lines: ε = BLv (rod, velocity and field mutually perpendicular).',
      'EMF tracks the slope of Φ(t), not its size; the pulses flip sign as a magnet enters and leaves a coil.',
      'Rotating coil (generator): ε = NBAω sin ωt with peak ε₀ = NBAω; slip rings give AC, a commutator gives DC.',
      'Energy is honest: the force needed to keep a generator turning matches its electrical output (Lenz’s law, next topic).'
    ],
    misconceptions: [
      { wrong: 'A strong magnet held still inside a coil induces a large steady current.', right: 'A magnet at rest gives steady flux, and ΔΦ/Δt = 0 means zero EMF and zero current. Induction pays for change, not for presence — the galvanometer only moves while the magnet is moving.' },
      { wrong: 'A bigger flux change always means a bigger EMF.', right: 'The EMF depends on the rate of change. Doubling ΔΦ while taking four times as long halves the EMF. Stretch the same change over enough time and the induced EMF becomes as small as you like.' },
      { wrong: 'An EMF requires a closed circuit with current flowing.', right: 'The EMF — the work per unit charge from changing flux — exists whether or not current flows. An open coil still shows a voltage across its ends; only the current needs a closed path.' }
    ],
    checks: [
      {
        q: 'The flux through each turn of a 100-turn coil changes by 1.0 × 10⁻³ Wb in 0.20 s. The average induced EMF is',
        options: ['0.050 V', '0.50 V', '5.0 V', '50 V'],
        answer: 1,
        explain: '|ε| = NΔΦ/Δt = 100 × 10⁻³/0.20 = 0.50 V. (5.0 V forgets the 0.2 s; 0.050 V forgets the turns.)'
      },
      {
        q: 'A bar magnet is held stationary inside a coil connected to a galvanometer. The reading is',
        options: ['a steady nonzero EMF', 'zero, because the flux is not changing', 'zero, because the magnet is too weak', 'large, because flux through the coil is maximum'],
        answer: 1,
        explain: 'Induction needs ΔΦ/Δt ≠ 0. With the magnet at rest the flux is constant — even at its maximum — and the EMF is exactly zero.'
      },
      {
        q: 'A rod moves at 3.0 m/s perpendicular to a 0.40 T field, with 0.50 m of its length in the field. The motional EMF is',
        options: ['0.060 V', '0.20 V', '0.60 V', '6.0 V'],
        answer: 2,
        explain: 'ε = BLv = 0.40 × 0.50 × 3.0 = 0.60 V.'
      }
    ],
    faq: [
      { q: 'What does the minus sign in ε = −NΔΦ/Δt actually do?', a: 'It encodes the direction of the induced EMF and current: they always act to oppose the flux change that creates them. That is Lenz’s law, the subject of the next topic — and it is energy conservation speaking, because generating electricity must cost the generator something.' },
      { q: 'Does doubling the turns double the EMF?', a: 'Yes — the linkage NΦ doubles, so the same rate of flux change induces twice the EMF. This is why machines that must generate from feeble flux changes, like the seismometer of Topic 10.10, are wound with thousands of turns.' },
      { q: 'If a generator spins with nothing plugged in, where does the energy go?', a: 'Nowhere — that is the point. An unloaded generator produces EMF but no current, feels no opposing torque, and coasts almost freely. Connect a load, current flows, and the shaft at once becomes harder to turn: the turbine must supply exactly the electrical power being drawn.' }
    ]
  };

  /* 10.8 — Lenz’s Law */
  N.content['lenzs-law'] = {
    intro: [
      'Drop a small magnet down a plastic tube and it clatters out the bottom in half a second. Drop the same magnet down a thick copper tube — a metal with no magnetic attraction whatsoever — and it drifts down in dreamy slow motion, taking several seconds, as if falling through honey. Nothing magnetic about the copper is responsible. The falling magnet’s own changing flux induces currents in the tube, and those currents push back against the very motion that creates them.',
      'That push-back has a name and a law. Lenz’s law: the direction of an induced current is always such that its own magnetic field opposes the change in flux that produced it. It is Faraday’s minus sign made verbal, and it is energy conservation wearing a magnetic disguise — the opposition is the price the universe charges for generating electricity, and the price is exactly the work you must do against it. This topic applies the law to magnets and coils, then follows its bulk-metal form — eddy currents — into brakes, cooktops and metal detectors. The Lenz’s Law Lab below drops magnets through coils and tubes while you watch the induced current choose its direction.'
    ],
    sections: [
      {
        heading: 'The rule: oppose the change',
        body: [
          'Lenz’s law is a three-step procedure, not a formula. First, identify the flux change: is the flux through the loop increasing or decreasing, and in which direction? Second, ask which sense of induced current would create a field of its own that <em>opposes that change</em> — reinforcing the loop’s flux while it shrinks, fighting the loop’s flux while it grows. Third, that sense is the induced current — always. Note the asymmetry: the induced field never simply “opposes the flux”; it opposes the <em>change</em> in flux. When flux is collapsing, the induced current actually works to prop it up.',
          'Apply it to a bar magnet’s north pole approaching the face of a coil. Downward flux through the coil grows; the induced current must make its own upward flux; by the right-hand rule of Topic 10.1, that current circulates anticlockwise as seen from the magnet’s side, making the near face of the coil a north pole. The coil repels the approaching magnet — and this needs no memorising, because the pole assignment follows from the opposition requirement alone.'
        ]
      },
      {
        heading: 'Why opposition must hold: energy conservation',
        body: [
          'Suppose the law ran the other way — the induced current <em>aided</em> the change. Nudge a magnet toward a coil and the flux would grow, inducing a current that pulled the magnet in faster, growing the flux faster still, inducing more current: a runaway manufacturing electrical energy and kinetic energy out of nothing. Conservation of energy forbids this, so nature runs the arrow the only other way it can — induced effects always demand to be paid.',
          'The accounting is exact and checkable. In the sliding-rod example of Topic 10.7, the induced current made the rod feel a backward force of 0.2 N; the 0.6 W of mechanical power supplied pushing against it emerged as 0.6 W of electrical power in the circuit. The copper tube’s slow-motion fall works identically: the magnet’s gravitational potential energy is spent driving eddy currents, which dissipate it as heat in the copper. Nothing is created; the opposition is the bookkeeping that keeps the ledger balanced.'
        ]
      },
      {
        heading: 'Approach and retreat: the polarity flip',
        body: [
          'Track the magnet-through-coil experiment through its whole journey. North pole approaching from above: near face becomes north — repulsion, resisting the approach. Once the magnet is leaving through the far side, the flux is no longer growing but decaying; the induced current reverses so the near face becomes a south pole — attraction, resisting the retreat. Approach meets repulsion, retreat meets attraction: both phases oppose the motion, and the galvanometer needle swings one way then the other — the two-pulse EMF graph of Topic 10.7, now with its signs explained.',
          'The same flip is the operating logic of electromagnetic damping: any relative motion between a coil and a magnet induces currents whose effects drag that motion toward zero. The seismometer of Topic 10.10 will choose its damping by exactly this means — Lenz’s law harnessed as a feature rather than fought as a loss.'
        ]
      },
      {
        heading: 'Eddy currents: Lenz’s law in bulk metal',
        body: [
          'The coil is not essential. Any changing flux through a solid conductor — a plate, a tube, a spinning disc — drives circulating <strong>eddy currents</strong> in the metal itself, and by Lenz’s law they always act to oppose the change. Sweep a magnet past a copper sheet and the sheet is tugged along after it, because the induced currents fight the <em>relative</em> motion; drag a conducting plate between magnet poles and it is braked; drop a magnet down that copper tube and it floats on its own induced cushion.',
          'Industries exploit every face of eddy currents. <strong>Magnetic braking</strong>: trains and roller coasters drop magnets onto conducting rails or discs — no contact, no wear, force rising with speed and fading gracefully to zero as the vehicle slows (which is why friction brakes still handle the final stop). <strong>Induction cooking</strong>: a coil beneath the glass carries rapidly alternating current, inducing eddy currents in the ferrous pan bottom, whose resistance heats the pan directly — the pan is the heating element, and the cooktop surface stays comparatively cool. <strong>Metal detectors</strong>: alternating fields induce eddy currents in hidden metal, which re-radiates a faint signal the gate picks up. And where eddy currents are unwanted — transformer and motor cores — engineers laminate the metal into thin insulated sheets to break the loops, cutting the losses.'
        ]
      }
    ],
    workedExample: {
      problem: 'A bar magnet falls north-pole-first toward a flat coil connected in a closed circuit. Viewing the coil from above (from the magnet side), state (a) the sense of the induced current while the north pole approaches, (b) the sense just after the magnet has passed through and is leaving below, and (c) where the energy dissipated in the circuit comes from in each phase.',
      solution: [
        'Step 1 — set up: with the north pole approaching from above, the magnet’s field points downward through the coil (field lines leave a north pole), so the downward flux is increasing during the approach.',
        'Step 2 — (a) Lenz: oppose the increase, so the induced current must create upward flux. By the right-hand rule, a coil viewed from above makes upward flux when its current is anticlockwise.',
        'Step 3 — (a) answer: anticlockwise as seen from above; the top face of the coil acts as a north pole and repels the falling magnet.',
        'Step 4 — (b) after passage: the magnet hangs below with its south pole nearest; the flux through the coil is still directed downward but now decreasing. The current must make downward flux of its own — clockwise viewed from above — and the bottom face acts as a north pole attracting the receding south pole: the retreat is resisted.',
        'Step 5 — (c) energy: in both phases the magnet feels an upward force, so gravity does extra work as the magnet falls through it; that extra gravitational potential energy is exactly the electrical energy generated, finally dissipated as heat in the circuit’s resistance.',
        'Answer: anticlockwise while approaching (repulsion), clockwise while leaving (attraction), both viewed from above; the dissipated energy is the magnet’s gravitational potential energy, spent doing work against the induced forces. Neither phase violates energy conservation — and neither outcome could be otherwise.'
      ]
    },
    keyPoints: [
      'Lenz’s law: the induced current’s own field opposes the CHANGE in flux — growth is fought, collapse is propped up.',
      'The opposition is energy conservation: generating electrical energy always costs mechanical work against the induced forces.',
      'Approaching magnet: the near face becomes a like pole (repulsion). Retreating magnet: the near face becomes an unlike pole (attraction).',
      'Eddy currents are Lenz’s law in bulk conductors — swirling induced currents opposing relative motion.',
      'Applications: magnetic brakes (contactless, fading with speed), induction cooktops (the pan is the heater), metal detectors; laminated cores suppress eddy losses in transformers.'
    ],
    misconceptions: [
      { wrong: 'Lenz’s law says the induced current opposes the magnetic flux.', right: 'It opposes the CHANGE in flux. When flux is decreasing, the induced current reinforces it — propping up the collapsing field. The target is always the change, whether growth or decay.' },
      { wrong: 'The copper tube slows the falling magnet because copper is magnetic.', right: 'Copper is not ferromagnetic — it barely responds to magnets at rest. The slowing is done by eddy currents the falling magnet induces in the copper, whose fields oppose the magnet’s motion. Stop the magnet and everything vanishes; stationary copper attracts nothing.' },
      { wrong: 'Lenz’s law creates a force from nothing, violating energy conservation.', right: 'The force is paid for. Whatever the induced force opposes — a falling magnet, a sliding rod, a spinning disc — must be pushed harder by an external agent, and the extra work done is exactly the electrical energy generated. The law is energy conservation enforcing itself.' }
    ],
    checks: [
      {
        q: 'A magnet’s north pole approaches a coil. The face of the coil nearest the magnet becomes',
        options: ['a south pole, attracting the magnet', 'a north pole, repelling the magnet', 'an unmagnetised face', 'alternately N and S'],
        answer: 1,
        explain: 'Lenz requires opposition to the approach: an induced current whose field repels the incoming north pole. The near face must therefore act as a north pole.'
      },
      {
        q: 'A bar magnet falls slowly down a thick copper tube because',
        options: ['copper is ferromagnetic and drags it', 'air resistance in the narrow tube dominates', 'induced eddy currents in the copper oppose its motion', 'the magnet is shielded from gravity inside the tube'],
        answer: 2,
        explain: 'The moving magnet changes the flux through the tube walls, inducing eddy currents whose fields oppose the relative motion. The magnet’s gravitational energy is dissipated as heat in the copper as it drifts down.'
      },
      {
        q: 'As a magnet is pulled AWAY from a coil, the current induced in the coil',
        options: ['flows in the same direction as when the magnet approached', 'flows in the opposite direction to when the magnet approached', 'is zero because the magnet is outside the coil', 'depends only on the coil resistance'],
        answer: 1,
        explain: 'Approach: flux increasing, so the induced current fights the growth. Retreat: the same flux decreasing, so the induced current props it up. The two situations demand opposite current directions — which is why the galvanometer kicks opposite ways.'
      }
    ],
    faq: [
      { q: 'Why does a magnet fall slowly through copper while a stone does not?', a: 'Only changing flux induces currents. The stone is essentially non-magnetic, so it barely changes the flux in the tube and no eddy currents arise to oppose it — it falls freely. The magnet is the source of the flux that starts the whole cycle, so only it is braked.' },
      { q: 'Can eddy-current brakes bring a train to a complete stop?', a: 'No — and by design. The braking force comes from changing flux, so it fades as the speed falls and vanishes at rest. Eddy brakes are superb at bleeding off high speed without wear, but the final halt is left to friction brakes, which hold their force even at zero speed.' },
      { q: 'Why do induction cooktops heat the pan but not the glass surface?', a: 'The alternating field beneath the glass induces eddy currents in the pan’s ferromagnetic bottom, and the pan’s own resistance converts them to heat — the pan is the heating element. The glass merely transmits the field; carrying no induced loops of its own, it stays cool enough to touch, apart from warmth conducted back from the pan.' }
    ]
  };

  /* 10.9 — Magnetic Materials & Ferrofluids */
  N.content['magnetic-materials'] = {
    intro: [
      'Hold the same magnet near three blocks — bismuth, aluminium and iron — and watch three different stories: the bismuth leans faintly away, the aluminium drifts weakly closer, and the iron slams into your hand. Three responses, three families of material, and the taxonomy is one of the most useful sorting principles in applied physics. What is happening inside each block is a contest between the applied field, the atoms’ own magnetic character, and thermal agitation.',
      'This topic classifies materials as diamagnetic, paramagnetic and ferromagnetic; explains the strongest family — iron, cobalt, nickel — with the domain picture; marks the thermal cliff-edge where ferromagnetism dies (the Curie temperature); and meets ferrofluids, engineered liquid magnets that spike in fields and cool loudspeakers for a living. The Magnetic Materials Lab below animates domains growing and collapsing as you sweep the applied field.'
    ],
    sections: [
      {
        heading: 'Three responses to a field',
        body: [
          'Classify by relative permeability μ<sub>r</sub> — the factor by which a material multiplies the free-space field (B = μ₀μ<sub>r</sub>nI inside a filled solenoid). <strong>Diamagnetic</strong> materials have μ<sub>r</sub> slightly below 1 (bismuth, copper, water): the applied field induces in their atoms a weak opposite magnetisation, so they are gently <em>repelled</em> from strong-field regions. <strong>Paramagnetic</strong> materials have μ<sub>r</sub> slightly above 1 (aluminium, platinum, liquid oxygen): their atoms carry permanent tiny magnetic moments that partially align with the field, giving weak <em>attraction</em> that fades as temperature rises — Curie’s law, heat rattling the alignment apart.',
          'Both effects are feeble — a fraction of a percent — with one spectacular exception: a superconductor is a <em>perfect</em> diamagnet (μ<sub>r</sub> = 0), expelling flux entirely in the Meissner effect and levitating magnets as a laboratory signature. Then comes the third family: <strong>ferromagnetic</strong> materials, with μ<sub>r</sub> from a few hundred in ordinary iron to over 100,000 in special alloys. Their response is not a slight bias but a self-reinforcing alignment of whole neighbourhoods of atoms — the domains — strong enough that a small solenoid field can be amplified a thousandfold. Iron, cobalt, nickel and gadolinium are the elemental members; countless alloys and ferrites extend the list.'
        ]
      },
      {
        heading: 'Ferromagnetism: the domain picture',
        body: [
          'In ferromagnets, quantum mechanics locks neighbouring atoms’ magnetic moments parallel — an alignment that persists in tiny volumes called <strong>domains</strong>, each fully magnetised and typically micrometres across. An unmagnetised iron nail is not magnetic because its thousands of domains point every which way, cancelling in bulk. Apply an external field and the domain walls move: domains aligned with the field grow by swallowing their misaligned neighbours, and at large fields the stubborn domains rotate into line. The net magnetisation climbs steeply.',
          'Three consequences follow. <strong>Saturation</strong>: once every domain is aligned, magnetisation cannot grow further — stronger fields add almost nothing, which is why B inside an iron-cored solenoid flattens off near 1.6–2 T regardless of current. <strong>Remanence</strong>: after the field is removed, domain walls do not fully retreat — some alignment remains, and the material is a permanent magnet; hard magnetic materials (fridge-magnet alloys, loudspeaker rings) are engineered to hang on to it, while soft materials like transformer iron give it up easily. <strong>Hysteresis</strong>: magnetisation depends on history — the material remembers what was done to it, tracing the loop-shaped magnetisation curve engineers must design around.'
        ]
      },
      {
        heading: 'The Curie temperature',
        body: [
          'Heat a material and thermal agitation fights the alignment. In paramagnets the decline is gradual (Curie’s law); in ferromagnets it ends at a sharp threshold: the <strong>Curie temperature T<sub>C</sub></strong>, above which the domain structure collapses entirely and the material becomes merely paramagnetic. For iron, T<sub>C</sub> = 1043 K (770 °C); for nickel, 631 K; for gadolinium, remarkably, 293 K — near room temperature, so a chilled Gd magnet is ferromagnetic and a gently warmed one is not.',
          'The transition is real and demonstrable: heat an iron nail past 770 °C and it drops off the magnet it clung to; let it cool and it clings again. Nothing is damaged — the domains re-form on cooling. This is why magnets in engines, ovens and loudspeakers carry temperature ratings, and why the Earth’s iron core, thousands of degrees past T<sub>C</sub>, cannot be a permanent magnet — the geodynamo makes the field with currents instead (Topic 10.1).'
        ]
      },
      {
        heading: 'Ferrofluids: liquid magnets with jobs',
        body: [
          'A <strong>ferrofluid</strong> is a colloid: nanoscale particles of magnetite (Fe<sub>3</sub>O<sub>4</sub>), around 10 nanometres across, each coated with a surfactant and suspended in an oil. Every particle is a single tiny magnet, but the coating keeps them from clumping, so with no applied field the fluid is an unremarkable black liquid. Apply a field and the particles align along the field lines; the surface bristles into stable spikes — the normal-field instability — and the liquid as a whole is drawn into strong-field regions, clinging to the magnet in shapes no solid would take.',
          'The jobs are real. In loudspeakers, ferrofluid sits in the gap around the voice coil: held there by the field, it conducts heat away from the coil — substantially raising power handling — and damps unwanted resonance. In rotating machinery, ferrofluid rings seal spinning shafts against vacuum or pressure; the classic hard-disk-drive spindle seal is a ferrofluid O-ring that never wears because it is liquid. Engineers also use ferrofluids in dampers and to manage fuel slosh, while medicine deploys related iron-oxide nanoparticles as MRI contrast agents and in targeted-therapy research. The honest limitation: the liquid itself is not “a liquid magnet” — it is billions of tiny solid magnets granted liquid freedom by the carrier, and if the surfactant fails and the particles clump, the magic is over.'
        ]
      }
    ],
    workedExample: {
      problem: 'A long solenoid has 1000 turns per metre and carries 2.0 A. (a) Find B at its centre when empty. (b) The solenoid is filled with iron of relative permeability 500 (typical of transformer iron at moderate fields): find B. (c) The iron core is then heated past its Curie temperature (1043 K). What happens to B, and why?',
      solution: [
        'Step 1 — given: n = 1000 m<sup>−1</sup>, I = 2.0 A, μ₀ = 4π × 10<sup>−7</sup> T·m/A, μ<sub>r</sub> = 500.',
        'Step 2 — principle: B = μ₀nI for the empty solenoid; B = μ₀μ<sub>r</sub>nI with a core — valid while the core is unsaturated.',
        'Step 3 — (a): B = 4π × 10<sup>−7</sup> × 1000 × 2.0 = 2.51 × 10<sup>−3</sup> T.',
        'Step 4 — (b): B = μ<sub>r</sub> × 2.51 × 10<sup>−3</sup> = 500 × 2.51 × 10<sup>−3</sup> = 1.26 T.',
        'Step 5 — (c): above the Curie temperature the domains collapse; iron becomes paramagnetic with μ<sub>r</sub> ≈ 1, so B falls back to roughly 2.51 × 10<sup>−3</sup> T.',
        'Answer: 2.51 × 10<sup>−3</sup> T empty; 1.26 T with the iron core — a 500-fold amplification; and back to about the empty value past the Curie point. Reasonableness: 1.26 T sits safely below iron’s saturation (~1.6–2 T), so the linear multiplication is legitimate here; push the current far higher and saturation would clamp B no matter what μ<sub>r</sub> promises.'
      ]
    },
    keyPoints: [
      'Classify by μ_r: diamagnetic slightly below 1 (weakly repelled — bismuth, water; superconductors perfectly at 0), paramagnetic slightly above 1 (weakly attracted — aluminium, platinum), ferromagnetic far above (iron, cobalt, nickel, gadolinium).',
      'Ferromagnetism is the domain picture: regions of aligned atomic moments; applied fields move domain walls, then saturate; remanence leaves permanent magnetisation; hysteresis means history matters.',
      'Above the Curie temperature a ferromagnet becomes paramagnetic — iron at 1043 K (770 °C); the transition is sharp and reverses on cooling.',
      'Iron-cored solenoids: B = μ₀μ_rnI while unsaturated; real cores saturate near 1.6–2 T.',
      'Ferrofluids: surfactant-coated magnetite nanoparticles in oil; loudspeaker voice-coil cooling and rotating-shaft (hard-drive) seals are the flagship applications.',
      'Paramagnetism weakens as temperature rises (Curie’s law) — thermal agitation is magnetism’s lifelong enemy.'
    ],
    misconceptions: [
      { wrong: 'All metals are attracted to magnets.', right: 'Only the ferromagnetic few — iron, nickel, cobalt, gadolinium — respond strongly. Copper, aluminium, zinc and most metals are diamagnetic or weakly paramagnetic: a magnet at rest ignores them (until relative motion induces eddy currents, Topic 10.8).' },
      { wrong: 'Heating a magnet just makes it gradually weaker, like a battery running down.', right: 'Below the Curie temperature the weakening is modest and recoverable; at the Curie temperature the domain structure collapses sharply and the material becomes paramagnetic — magnetism effectively switches off, then returns on cooling. It is a phase transition, not a gradual drain.' },
      { wrong: 'A ferrofluid is a liquid that has become one big magnet.', right: 'It is a suspension of billions of nanoscale solid magnets in oil, kept apart by surfactant. The carrier liquid is not ferromagnetic; the collection of particles responds — which is why the fluid can flow and spike at the same time.' }
    ],
    checks: [
      {
        q: 'A material with μ_r = 0.99998 is placed near a strong magnet. It will be',
        options: ['strongly attracted', 'weakly repelled', 'strongly repelled', 'completely unaffected'],
        answer: 1,
        explain: 'μ_r slightly below 1 marks a diamagnetic: the applied field induces a weak opposing magnetisation, so the material is pushed — very gently — away from strong-field regions. Only superconductors (μ_r = 0) are dramatically repelled.'
      },
      {
        q: 'An unmagnetised piece of iron shows no net magnetisation because',
        options: ['its atoms have no magnetic moments', 'its domains point in random directions and cancel', 'the atoms are at rest', 'iron is diamagnetic below saturation'],
        answer: 1,
        explain: 'Each domain is fully magnetised, but thousands of domains orient randomly and their fields cancel in bulk. Magnetising means growing the domains aligned with the applied field — not creating atomic magnetism from nothing.'
      },
      {
        q: 'A ferromagnetic material is heated above its Curie temperature. It becomes',
        options: ['diamagnetic', 'a permanent magnet', 'paramagnetic', 'non-conducting'],
        answer: 2,
        explain: 'Thermal agitation destroys the aligned domains; the atomic moments remain but now respond only weakly and independently — the definition of paramagnetic. Cool it below T_C and the domains re-form.'
      }
    ],
    faq: [
      { q: 'Why does a red-hot nail stop sticking to a magnet?', a: 'The glowing nail is past iron’s Curie temperature (770 °C): its domains have collapsed and it is paramagnetic, far too weakly responsive to cling. Cool it below T_C and it sticks again — the heating changed nothing permanently.' },
      { q: 'Is the water in my body really diamagnetic? Can it be levitated?', a: 'Yes — water is measurably diamagnetic, and in extreme fields of about 16 T even a live frog has been levitated against gravity in a famous experiment. The forces are tiny because diamagnetism is a fraction-of-a-percent effect; superconductors, being perfect diamagnets, manage dramatic levitation with far less extreme fields.' },
      { q: 'Do ferrofluids have medical uses, or are they just a physics toy?', a: 'Beyond the striking demonstrations, engineered iron-oxide nanoparticles are working medicine: MRI contrast agents that sharpen images, and research vehicles for magnetically targeted drug delivery and tumour heating. The speaker-coolant and hard-drive-seal fluids are engineering-grade, not medical-grade — same physics, different purity.' }
    ]
  };

  /* 10.10 — Application: The Seismometer */
  N.content['seismometer'] = {
    intro: [
      'An earthquake strikes a thousand kilometres away, and the problem facing any instrument is almost philosophical: you want to measure the ground using a device that stands on the ground. Everything shakes together — pen, paper, electronics — so what could a pointer possibly point to? The answer is the one thing the shaking ground cannot drag along with it: inertia. Suspend a heavy mass from a spring, and when the ground lurches, the mass simply declines to follow.',
      'That stubbornness — the relative motion between a suspended inertial mass and the shaking frame — is the raw signal of every seismometer ever built. This topic assembles the instrument from pieces you already own: the spring–mass system of Chapter 7 sets the natural frequency, Faraday’s law of Topic 10.7 converts relative motion into voltage, and Lenz’s law of Topic 10.8 supplies the carefully chosen damping that keeps the record honest. The Seismometer Lab below shakes the ground while you watch the mass lag and the trace draw itself.'
    ],
    sections: [
      {
        heading: 'The inertial trick: measure what the mass refuses to do',
        body: [
          'Bolt a frame to bedrock and suspend from it, on a soft spring, a substantial mass. Ground motion shakes the frame; the mass, obeying Newton’s first law, tends to stay still. The result is <em>relative</em> motion between mass and frame — and that relative motion, not the ground’s absolute motion, is what any seismometer records. The suspension’s physics decides which ground motions it can catch: a 2 kg mass on a 50 N/m spring has natural period T = 2π√(m/k) ≈ 1.3 s, so for shaking much faster than that — say 5 Hz — the mass barely stirs while the frame dances around it: ideal. For slow ground tilt and creep the mass follows along, and the instrument goes nearly blind.',
          'This is the honest limitation of the design, and the reason instrument catalogues quote a period: short-period seismometers catch sharp, local shaking; long-period instruments with floppy suspensions catch the slow swell of distant, giant quakes. Modern broadband instruments cheat cleverly, sensing the force needed to hold the mass centred (feedback) and so extending honest response across an enormous range — but the inertia principle is unchanged: the ground moves, the mass resists.'
        ]
      },
      {
        heading: 'From motion to voltage: Faraday as transducer',
        body: [
          'Recording the relative motion needs a transducer, and electromagnetism supplies a natural one: fix a permanent magnet to the inertial mass and a coil of N turns to the frame — or the reverse. As ground motion changes their relative position, the flux through the coil changes, and Faraday’s law gives an EMF proportional to the <em>rate</em> of relative motion: the faster the coil and magnet separate or close, the larger the voltage. Amplified and plotted against time, that voltage is the seismogram — every wiggle a calibrated echo of the shaking, its sign tracking direction and its amplitude tracking speed of motion.',
          'Numbers from a realistic instrument: if the relative motion makes the flux through each of 500 turns oscillate with amplitude 1 × 10<sup>−6</sup> Wb at 5 Hz, the peak EMF is ε₀ = NΦ₀ω = 500 × 10<sup>−6</sup> × 2π × 5 ≈ 1.6 × 10<sup>−2</sup> V — about 16 millivolts, needing clean amplification before it can drive a recorder. Millivolt-scale output is why seismometers live in electrically quiet vaults, far from motors and power lines whose fields would drown the signal they are trying to read.'
        ]
      },
      {
        heading: 'Reading the trace: P, S and distance',
        body: [
          'An earthquake radiates several wave species at once, and they race at different speeds. Compressional P waves — about 6 km/s in the crust — arrive first and jiggle the ground along the travel direction. Shear S waves, about 3.5 km/s, arrive later and shake the ground sideways. Surface waves trail behind and roll the ground hardest of all. The seismogram therefore opens with a small, sharp P onset, then a larger S arrival, then the long heavy surface-wave train — and the distance to the quake reads directly from the S–P time gap: the farther away, the more the faster P has outrun the slower S.',
          'One station gives distance but not direction — the quake lies somewhere on a circle of that radius. Triangulate with three or more stations and the circles cross at the epicentre. The same traces do quieter work: oil explorers read reflections from deliberate thumper-truck sources; nuclear-test monitors match seismograms against explosion signatures; and planetary scientists have run the experiment off-world — the Apollo astronauts left seismometers on the Moon, and the InSight lander recorded marsquakes, where the dry, quiet ground rang for minutes on end.'
        ]
      },
      {
        heading: 'Damping: the Lenz-controlled touch',
        body: [
          'An undamped mass on a spring rings at its own natural frequency long after the ground has moved on — the record would be the instrument’s opinion, not the Earth’s. Overdamp it, and the mass sluggishly follows the frame: relative motion dies, and sensitivity dies with it. The engineering compromise is damping near critical — enough that the mass settles within roughly an oscillation, preserving both fidelity across the working band and usable sensitivity. Too little damping lies by ringing; too much lies by silence.',
          'And the damping is electromagnetic, courtesy of Topic 10.8: a conducting coil or plate moving in the magnet’s field induces eddy currents whose Lenz-law opposition dissipates energy in proportion to velocity — exactly the velocity-proportitional damping the ideal model calls for, with no touching parts to wear or stick, and adjustable with nothing more than a resistor across the coil. It is a fitting last stop for the chapter: Oersted’s compass twitch, Faraday’s iron ring and Lenz’s opposing currents, all assembled into a machine that listens to the Earth itself.'
        ]
      }
    ],
    workedExample: {
      problem: 'A seismometer has a 2.0 kg inertial mass on a spring of stiffness 50 N/m. A 500-turn coil moves in a magnet’s field so that the flux through it oscillates with amplitude 1.0 × 10⁻⁶ Wb when the ground shakes at 5.0 Hz. (a) Find the natural period of the mass–spring system. (b) Is the instrument well matched to 5.0 Hz shaking? (c) Find the peak induced EMF. (d) At a station, an earthquake’s S wave arrives 40 s after its P wave; taking v_P = 6.0 km/s and v_S = 3.5 km/s, estimate the distance to the epicentre.',
      solution: [
        'Step 1 — given: m = 2.0 kg, k = 50 N/m, N = 500, Φ₀ = 1.0 × 10<sup>−6</sup> Wb, f = 5.0 Hz; v<sub>P</sub> = 6.0 km/s, v<sub>S</sub> = 3.5 km/s, Δt = 40 s.',
        'Step 2 — principle: T = 2π√(m/k); good matching needs shaking much faster than the natural frequency; ε₀ = NΦ₀ω with ω = 2πf; distance from Δt = d(1/v<sub>S</sub> − 1/v<sub>P</sub>).',
        'Step 3 — (a): T = 2π√(2.0/50) = 2π × 0.20 = 1.26 s (natural frequency 0.79 Hz).',
        'Step 4 — (b): ground period at 5.0 Hz is 0.20 s — about six times faster than the natural period — so the mass stays nearly still while the frame shakes: well matched.',
        'Step 5 — (c): ε₀ = 500 × 1.0 × 10<sup>−6</sup> × 2π × 5.0 = 1.6 × 10<sup>−2</sup> V ≈ 16 mV.',
        'Step 6 — (d): d = Δt/(1/v<sub>S</sub> − 1/v<sub>P</sub>) = 40/(0.286 − 0.167) = 40/0.119 ≈ 336 km.',
        'Answer: natural period 1.26 s; well matched to 5 Hz shaking; peak EMF ≈ 16 mV; epicentre about 3.4 × 10² km away. Check (d): the P wave covers 336 km in 56 s and the S wave in 96 s — a 40 s gap, exactly as observed.'
      ]
    },
    keyPoints: [
      'A seismometer records the relative motion between a shaking frame and a suspended inertial mass that lags it by Newton’s first law.',
      'The suspension’s natural period T = 2π√(m/k) sets the working band: shaking much faster than the natural frequency leaves the mass nearly stationary.',
      'Magnet-and-coil conversion: EMF ∝ N dΦ/dt ∝ relative velocity — Faraday’s law as the transducer; outputs are millivolts, needing quiet amplification.',
      'P waves outrun S waves; the S–P gap grows with distance; three stations’ distance circles triangulate the epicentre.',
      'Damping is chosen near critical: undamped instruments ring at their own frequency, overdamped ones lose sensitivity.',
      'Electromagnetic (eddy-current) damping gives velocity-proportional, contactless, resistor-adjustable braking — Lenz’s law in service.'
    ],
    misconceptions: [
      { wrong: 'A seismometer directly records the ground’s displacement.', right: 'It records the relative motion of frame and suspended mass — and a moving-coil instrument’s voltage is actually proportional to relative velocity. Recovering true ground motion means folding in the instrument’s calibration: its mass, spring and damping.' },
      { wrong: 'The suspended mass simply never moves, so the record is pure ground motion.', right: 'That approximation holds only for shaking much faster than the natural frequency. Slow ground motion carries the mass along, and near the natural frequency the mass amplifies and distorts — which is why the suspension and its damping are engineered, not incidental.' },
      { wrong: 'Maximum damping gives the best seismometer.', right: 'Overdamping kills the very relative motion the instrument lives on; an undamped instrument rings at its own frequency and lies about the ground. Near-critical damping is the deliberate compromise between fidelity and sensitivity.' }
    ],
    checks: [
      {
        q: 'The suspended mass in a seismometer exists to',
        options: ['add weight so the frame does not tip over', 'provide an inertial reference that lags the shaking frame', 'damp the ground motion directly', 'generate the instrument’s magnetic field'],
        answer: 1,
        explain: 'By Newton’s first law the mass tends to stay still while the frame shakes with the ground; the instrument records the resulting relative motion. The whole design rests on that lag.'
      },
      {
        q: 'At a station, the S wave arrives 40 s after the P wave. This gap is larger for earthquakes that are',
        options: ['deeper', 'farther away', 'stronger', 'shallower'],
        answer: 1,
        explain: 'P waves travel faster than S waves, so the gap grows with travel distance: the farther the quake, the more time the P wave has to open its lead. Depth and strength barely affect the gap.'
      },
      {
        q: 'A seismometer’s mass–spring system is left undamped. The main defect of its records will be',
        options: ['total loss of sensitivity', 'oscillations at the instrument’s own natural frequency contaminating the trace', 'no voltage output at all', 'excessive heating of the coil'],
        answer: 1,
        explain: 'Without damping, the mass rings at its natural frequency after every disturbance, imprinting its own oscillation on the record. Electromagnetic damping near critical suppresses the ringing without smothering the signal.'
      }
    ],
    faq: [
      { q: 'Can a single seismic station locate an earthquake?', a: 'No — the S–P gap gives only the distance, placing the epicentre somewhere on a circle of that radius around the station. Three or more stations triangulate the epicentre, and pinning down the depth needs still more analysis of the recorded waves.' },
      { q: 'Why are seismometers installed in quiet vaults and deep boreholes?', a: 'Because the signals are millivolt-scale, while traffic, machinery and even wind shaking trees move the ground at comparable levels. Vaults and boreholes get below that noise. The instrument’s inertia trick cannot distinguish an earthquake from a passing lorry — that separation is left to data analysis.' },
      { q: 'Where else does the inertial-mass idea appear?', a: 'Everywhere measurement meets motion: car airbag sensors and smartphone accelerometers are inertial masses on micro-machined springs, and the geophones of oil exploration are compact coil-and-magnet seismometers tuned for man-made sources. Suspend a mass, measure its reluctance — one of physics’ most recycled designs.' }
    ]
  };

})(window.NERDLYY = window.NERDLYY || {});
