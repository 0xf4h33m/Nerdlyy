/* Nerdlyy lesson content — Chapter 9: Electrostatics and Current Electricity */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 9.1 — Electric Charge */
  N.content['electric-charge'] = {
    intro: [
      'Rub a balloon on your hair and it will hang from the ceiling as if glued there. Shuffle across a carpet in dry weather and the next door handle you touch pays you back with a sting. Lightning tears the sky apart with the same invisible property. Thales of Miletus noticed it twenty-six centuries ago: rubbed amber — <em>elektron</em> in Greek, the word behind “electricity” — picks up bits of straw. The common thread in all of these is <strong>electric charge</strong>: a fundamental property of matter that can be shuffled from one object to another by contact and friction.',
      'This topic establishes the rules that every later idea in the chapter stands on: charge comes in exactly two kinds, it is <em>quantized</em> — built from indivisible packets counted by q = ne — and it is <em>conserved</em>, never created or destroyed. You will meet the three ways of charging a body — friction, conduction and induction — watch a gold-leaf electroscope betray the invisible, and test every rule in the interactive experiment below, where you move charge between rods, spheres and an electroscope while counters keep the accounts honest.'
    ],
    sections: [
      {
        heading: 'One property, two signs',
        body: [
          'Rub a glass rod with silk and hold it near another rubbed-glass rod: the two rods push apart. Rub an ebonite (or plastic) rod with fur and two such rods also repel. But hold the rubbed glass near the rubbed ebonite and they attract. There must be two kinds of charge — Benjamin Franklin named them <strong>positive</strong> and <strong>negative</strong> — and the rule that falls out of every such experiment is simple: <strong>like charges repel, unlike charges attract</strong>.',
          'The microscopic picture explains where these signs come from. Atoms contain positive protons locked in the nucleus and negative electrons swarming around them; in ordinary matter the two balance exactly, and the object is neutral. When two different materials are rubbed together, the atoms of one hold their outer electrons more tightly than the atoms of the other, so electrons physically transfer. Glass rubbed with silk <em>loses</em> electrons and is left positive; ebonite rubbed with fur <em>gains</em> them and goes negative. In solids only the electrons are free to move — the positive charge stays put in the nuclei.'
        ]
      },
      {
        heading: 'Charge comes in packets: q = ne',
        body: [
          'Is there a smallest coin in the currency of charge? Yes. Robert Millikan’s oil-drop experiments (1909–1913) showed that charge appears only in whole-number multiples of one elementary unit, the charge of a single proton or the negative of an electron’s: <strong>e = 1.602 × 10<sup>−19</sup> C</strong>. Any charge can therefore be written <strong>q = ne</strong>, where n is a positive or negative whole number and the unit is the coulomb (C). Nothing in nature has ever been found to carry a free charge smaller than e.',
          'The coulomb is an enormous unit on this scale: one coulomb is the charge of 6.24 × 10<sup>18</sup> electrons, and even a modest static charge of one <em>nano</em>coulomb still represents 6.24 × 10<sup>9</sup> — more than six thousand million — electrons. That is why rubbing never feels like it is moving anything countable: you are transferring astronomically many particles while shifting the object’s total by a negligible fraction of the charge it already contains in balance. Quantization is invisible in everyday life precisely because e is so small.'
        ]
      },
      {
        heading: 'Conservation of charge',
        body: [
          'When the glass rod goes positive, the silk it was rubbed with goes negative by exactly the same amount — measure it and the two charges always cancel to zero. Friction does not <em>create</em> charge; it <strong>separates</strong> charge that was already present in equal amounts. This is the principle of <strong>conservation of charge</strong>: the total charge of an isolated system never changes. Charge can move around inside the system, or cancel against its opposite, but the algebraic sum stays fixed.',
          'The principle survives even where common sense fails. A high-energy gamma-ray photon, given enough energy, can convert into an electron and a positron — two particles created from pure energy — but they carry −e and +e, so the net charge remains zero, exactly what the photon carried. Conversely, an electron and a positron can annihilate into photons, again conserving the net zero. Every reaction ever observed, from chemistry labs to particle accelerators, obeys this rule; it is one of the deepest bookkeeping laws in physics.'
        ]
      },
      {
        heading: 'Charging by conduction, induction — and the electroscope',
        body: [
          'Touch a charged rod to a neutral metal sphere and the sphere ends up charged with the <strong>same sign</strong> as the rod: charging by <strong>conduction</strong> shares the available charge between the two bodies in contact. There is a subtler way that needs no contact at all. Hold a negative rod near a neutral sphere: it repels the sphere’s free electrons to the far side, leaving the near side positive. Now connect the far side to earth for a moment — the repelled electrons drain away — then remove the earth connection, and finally take the rod away. The sphere is left with a net <strong>positive</strong> charge, opposite to the rod: charging by <strong>induction</strong>, the cleanest way to charge without ever transferring charge from the source.',
          'The classic detector of all this is the <strong>gold-leaf electroscope</strong>: a metal cap, a conducting stem, and two thin gold leaves hanging side by side. Charge the cap — by contact or induction — and the charge spreads over the whole conductor, including both leaves; since like charges repel, the leaves stand apart. More charge means more divergence. Bring an oppositely charged object near the cap and the leaves fall as charge is drawn back up; the electroscope therefore reads not just the presence of charge but, with care, its sign. Every one of these manoeuvres — friction, conduction, induction, and the electroscope’s verdict — can be replayed in the lab below, with live charge counters proving conservation at each step.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) How many excess electrons does a body carry if its total charge is −1.0 nC? (b) A neutral metal sphere is given 2.0 × 10¹² excess electrons. What charge does it now carry? (c) Two identical conducting spheres carry +6 µC and −2 µC. They are touched together and separated. Find the final charge on each, and how many electrons each sphere then lacks.',
      solution: [
        'Step 1 — given (a): q = −1.0 × 10<sup>−9</sup> C, e = 1.602 × 10<sup>−19</sup> C.',
        'Step 2 — principle: charge is quantized, q = ne, so the electron count is n = |q|/e.',
        'Step 3 — substitution (a): n = 1.0 × 10<sup>−9</sup> / 1.602 × 10<sup>−19</sup> = 6.24 × 10<sup>9</sup> electrons.',
        'Step 4 — (b): q = ne = 2.0 × 10<sup>12</sup> × 1.602 × 10<sup>−19</sup> = 3.2 × 10<sup>−7</sup> C = −0.32 µC (negative — they are excess electrons).',
        'Step 5 — (c): identical spheres share their total equally: q<sub>each</sub> = (+6 − 2)/2 = +2 µC.',
        'Step 6 — (c) electron deficit: n = 2 × 10<sup>−6</sup> / 1.602 × 10<sup>−19</sup> ≈ 1.25 × 10<sup>13</sup> electrons missing from each sphere.',
        'Answer: 6.24 × 10<sup>9</sup> electrons; −0.32 µC; +2 µC each, with about 1.25 × 10<sup>13</sup> electrons lacking per sphere. Conservation check: the pair started with a net +4 µC and still owns +4 µC after the sharing — charge moved, it was not created.'
      ]
    },
    keyPoints: [
      'Charge is a fundamental property of matter with exactly two kinds: like charges repel, unlike charges attract.',
      'Charge is quantized: <strong>q = ne</strong> with e = 1.602 × 10<sup>−19</sup> C; 1 nC corresponds to 6.24 × 10<sup>9</sup> electrons.',
      'Charge is conserved: the net charge of an isolated system never changes; friction separates charge, it does not create it.',
      'Charging happens three ways: friction (electron transfer between rubbed surfaces), conduction (contact, same sign), induction (no contact, opposite sign).',
      'In solids only electrons move; a positive charge always means a deficit of electrons, never a surplus of drifting protons.',
      'A gold-leaf electroscope detects charge by leaf divergence; larger divergence means more charge, and nearby opposite charge collapses the leaves.'
    ],
    misconceptions: [
      { wrong: 'Rubbing a rod creates charge out of nothing.', right: 'Rubbing transfers electrons from one material to the other. The rod and the cloth end up with equal and opposite charges, and their total remains exactly what it was before: zero.' },
      { wrong: 'A positively charged body has picked up extra positive particles.', right: 'It has lost electrons. In a solid the protons are locked inside nuclei and cannot migrate; only the outer electrons are transferable. Positive charge is always a shortage, not a surplus.' },
      { wrong: 'A neutral object contains no charge at all.', right: 'It contains enormous amounts of both signs in perfect balance. A charged object is one whose tiny imbalance — a fraction of a nanocoulomb in a billion of either sign — has been disturbed.' }
    ],
    checks: [
      {
        q: 'A glass rod rubbed with silk acquires a charge of +3.2 nC. This happened because the rod',
        options: ['gained 2.0 × 10¹⁰ protons from the silk', 'lost 2.0 × 10¹⁰ electrons to the silk', 'gained 2.0 × 10¹⁰ electrons from the silk', 'created positive charge by friction'],
        answer: 1,
        explain: 'n = q/e = 3.2 × 10<sup>−9</sup>/1.602 × 10<sup>−19</sup> ≈ 2.0 × 10<sup>10</sup>. Positive charge on a solid means electrons left: silk, which grips electrons more tightly, took them from the glass.'
      },
      {
        q: 'A charged rod is held near a neutral metal sphere. The sphere is earthed, the earth wire is removed, and then the rod is taken away. The sphere is left',
        options: ['uncharged', 'charged oppositely to the rod', 'charged with the same sign as the rod', 'charged only if it touched the rod'],
        answer: 1,
        explain: 'With the rod nearby, like charge in the sphere is repelled to earth and drains away. Removing the earth connection traps the remaining opposite charge, so the sphere is left with charge opposite to the rod — charging by induction.'
      },
      {
        q: 'Two identical conducting spheres carrying +8 µC and −2 µC are touched together and separated. Each sphere ends with',
        options: ['+6 µC', '+3 µC', '−3 µC', '+5 µC'],
        answer: 1,
        explain: 'Total charge = +6 µC is conserved and shared equally between identical spheres: each keeps +3 µC.'
      }
    ],
    faq: [
      { q: 'If one coulomb is 6.24 × 10¹⁸ electrons, why do we never notice charge arriving in steps?', a: 'Because every practical charge is a sum of astronomically many electrons. One nanocoulomb is already over six thousand million of them, so the steps are far too fine to see — the same way water feels continuous even though it is made of molecules.' },
      { q: 'Why does rubbing charge some pairs of materials but not others?', a: 'It charges every pair, but unequally. Materials sit on a triboelectric scale by how strongly their atoms hold outer electrons; rubbing two that sit far apart transfers many electrons and gives a strong charge, while rubbing two that sit close together transfers so few that you never notice. Both transfers happen — only the size differs.' },
      { q: 'Can charge be created from energy, as in particle accelerators?', a: 'Particles can indeed be created, but always in matched pairs: a gamma photon of sufficient energy becomes an electron and a positron, charges −e and +e. The net charge before and after stays the same, so conservation of charge is never violated even when new charged particles appear.' }
    ]
  };

  /* 9.2 — Coulomb’s Law */
  N.content['coulombs-law'] = {
    intro: [
      'How strong is electricity? A balloon rubbed on your hair defeats the gravity of the entire planet — every gram of Earth pulling on that balloon loses to the pull of a whisper of separated charge. In 1785 the French engineer Charles-Augustin de Coulomb set out to measure that strength, using a torsion balance: a delicate horizontal arm suspended by a thin fibre, with charged spheres at its end repelling each other and twisting the fibre through an angle he could read. Thirteen years before Cavendish used a near-identical instrument to weigh the Earth, Coulomb had measured the basic law of electric force.',
      'The law he found mirrors Newton’s gravitation in form but overwhelms it in strength: <strong>F = kq<sub>1</sub>q<sub>2</sub>/r<sup>2</sup></strong>, with k = 8.99 × 10<sup>9</sup> N·m<sup>2</sup>/C<sup>2</sup>. This topic states the law, works with its inverse-square character, compares it honestly against gravity, and applies it to systems of several charges through superposition. In the Coulomb’s Law Lab below you can set two charges and their separation, watch the force respond, and check the inverse-square curve on a live plot — including a third charge to test superposition.'
    ],
    sections: [
      {
        heading: 'The law in symbols and in words',
        body: [
          'Coulomb’s law says that the force between two point charges is <strong>directly proportional to each charge and inversely proportional to the square of their separation</strong>: F = kq<sub>1</sub>q<sub>2</sub>/r<sup>2</sup>, where q<sub>1</sub> and q<sub>2</sub> are in coulombs, r is the centre-to-centre distance in metres, and k = 1/(4πε<sub>0</sub>) = 8.99 × 10<sup>9</sup> N·m<sup>2</sup>/C<sup>2</sup> is the electrostatic constant. The constant ε<sub>0</sub> = 8.85 × 10<sup>−12</sup> C<sup>2</sup>/N·m<sup>2</sup> is the permittivity of free space — a measure of how much electric field vacuum permits.',
          'The force acts along the straight line joining the two charges. If the charges have the same sign the product q<sub>1</sub>q<sub>2</sub> is positive and the force pushes them apart; if opposite, the product is negative and they are pulled together. And the arrangement is always an action–reaction pair: the force on q<sub>1</sub> from q<sub>2</sub> has exactly the same magnitude as the force on q<sub>2</sub> from q<sub>1</sub>, however unequal the charges — Newton’s third law holds without exception.'
        ]
      },
      {
        heading: 'An inverse-square force — and a monstrous constant',
        body: [
          'Because of the r<sup>2</sup> in the denominator, distance is leverage. Double the separation and the force falls to a quarter; halve it and the force grows fourfold. This is the same inverse-square geometry as gravity and as light spreading from a source: anything that spreads evenly over spheres of growing area dilutes as 1/r<sup>2</sup>. The practical consequence is that electrostatic forces are ferocious at close range and negligible at arm’s length — which is exactly why atoms are small and stable but charged balloons do not pull furniture across the room.',
          'Compare the constants. For two electrons, the electric repulsion is stronger than their gravitational attraction by a factor of about 4 × 10<sup>42</sup> — electricity beats gravity by forty-two orders of magnitude. Yet the universe is held together by gravity, not electricity, for one reason: charge comes in two signs and bulk matter is almost perfectly neutral, so the tremendous electric forces cancel, while mass comes in only one sign and always adds. Electricity rules the atom; gravity rules the galaxy.'
        ]
      },
      {
        heading: 'Superposition: forces from many charges',
        body: [
          'With three or more charges, Coulomb’s law still works — you simply apply it pair by pair. The <strong>principle of superposition</strong> says that the force on any one charge is the vector sum of the forces each other charge exerts on it, each computed as if the others were absent. There are no three-body complications in electrostatics: the pairs are independent, and the only bookkeeping is vector addition.',
          'The procedure is mechanical and worth making mechanical in your hands. For each pair, write the magnitude from F = kq<sub>1</sub>q<sub>2</sub>/r<sup>2</sup>; attach a direction along the joining line, remembering that a positive test charge is pushed away from positive and pulled toward negative; then add the vectors, component by component if they are not collinear. For charges in a straight line, the algebra collapses to signed addition along the line — the lab’s superposition mode lets you place a third charge and compare your prediction with the computed net force before you trust your intuition.'
        ]
      },
      {
        heading: 'Where the law is honest — and where it needs care',
        body: [
          'Coulomb’s law in its clean form applies to <em>point</em> charges: objects whose size is negligible compared with their separation. Happily, it also holds exactly for uniformly charged spheres, provided r is measured between centres — a gift of the same symmetry that Newton proved for gravity. Two charged spheres 5 cm apart with radii of a few millimetres are safely in this regime; two charged plates 5 cm apart are not.',
          'Three further conditions matter. The charges should be at rest (moving charges create magnetic effects that modify the force, treated in Chapter 10). The law as written is for vacuum or air; placing the charges in an insulating medium reduces k by the medium’s relative permittivity — water, for example, weakens the force about eightyfold, which is part of why salts dissolve in it. And no influence travels faster than light, so a charge moved suddenly does not inform a distant partner instantly — irrelevant for statics, essential in advanced work.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two point charges, q₁ = +2.0 µC and q₂ = +3.0 µC, rest 5.0 cm apart in air. (a) Find the magnitude of the force each exerts on the other. (b) The separation is halved to 2.5 cm — find the new force. (c) How does the force on q₁ compare with the force on q₂?',
      solution: [
        'Step 1 — given: q<sub>1</sub> = 2.0 × 10<sup>−6</sup> C, q<sub>2</sub> = 3.0 × 10<sup>−6</sup> C, r = 0.050 m, k = 8.99 × 10<sup>9</sup> N·m<sup>2</sup>/C<sup>2</sup>.',
        'Step 2 — principle: F = kq<sub>1</sub>q<sub>2</sub>/r<sup>2</sup>.',
        'Step 3 — substitution (a): F = (8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup> × 3.0 × 10<sup>−6</sup>)/(0.050)<sup>2</sup> = 5.394 × 10<sup>−2</sup>/2.5 × 10<sup>−3</sup> = 21.6 N.',
        'Step 4 — (b): F ∝ 1/r<sup>2</sup>, so halving r multiplies the force by 4: F′ = 4 × 21.6 = 86.3 N. Direct check: 5.394 × 10<sup>−2</sup>/(0.025)<sup>2</sup> = 5.394 × 10<sup>−2</sup>/6.25 × 10<sup>−4</sup> = 86.3 N.',
        'Step 5 — (c): both are 21.6 N (or 86.3 N) in magnitude, directed away from each other along the joining line — an action–reaction pair, equal and opposite even though the charges are unequal.',
        'Answer: 21.6 N of mutual repulsion; 86.3 N at half the separation; the two forces are always equal and opposite. Reasonableness: about the weight of 2 kg across charges a thousandth the size of a coulomb — the constant k is doing the heavy lifting.'
      ]
    },
    keyPoints: [
      'Coulomb’s law: <strong>F = kq<sub>1</sub>q<sub>2</sub>/r<sup>2</sup></strong>, along the line joining the charges; attraction for unlike signs, repulsion for like.',
      'k = 1/(4πε<sub>0</sub>) = 8.99 × 10<sup>9</sup> N·m<sup>2</sup>/C<sup>2</sup>, with ε<sub>0</sub> = 8.85 × 10<sup>−12</sup> C<sup>2</sup>/N·m<sup>2</sup>.',
      'Inverse-square: double the separation, quarter the force; halve it, four times the force.',
      'Electric force between two electrons is ~4 × 10<sup>42</sup> times their gravitational attraction; bulk matter is neutral, so gravity wins at large scales.',
      'Superposition: the net force on a charge is the vector sum of the pair forces from all others.',
      'Valid for point charges (or uniformly charged spheres, r centre-to-centre) at rest in vacuum or air; insulating media reduce the force.'
    ],
    misconceptions: [
      { wrong: 'The larger charge exerts the larger force on the smaller one.', right: 'The two forces are always equal in magnitude and opposite in direction — a Newton’s third-law pair. The product q₁q₂ is common to both sides of the interaction, so neither charge owns a stronger pull.' },
      { wrong: 'Doubling the distance halves the electrostatic force.', right: 'It quarters it. The force falls as 1/r², so doubling r divides F by 4; going from 5 cm to 2.5 cm multiplies it by 4. Only an inverse-first-power law would halve.' },
      { wrong: 'Coulomb’s law applies to any two charged objects at any separation.', right: 'It is a point-charge law. It extends to uniformly charged spheres measured centre-to-centre, but for nearby irregular bodies, plates, or moving charges the plain formula does not apply without correction.' }
    ],
    checks: [
      {
        q: 'Two point charges repel each other with 12 N at separation r. At separation 2r the force is',
        options: ['3 N', '6 N', '24 N', '48 N'],
        answer: 0,
        explain: 'F ∝ 1/r<sup>2</sup>: doubling r divides the force by 2<sup>2</sup> = 4, giving 12/4 = 3 N.'
      },
      {
        q: 'The comparison k = 8.99 × 10⁹ N·m²/C² with G = 6.67 × 10⁻¹¹ N·m²/kg² implies that for two electrons',
        options: ['electric and gravitational forces are of similar size', 'the electric repulsion is about 4 × 10⁴² times the gravitational attraction', 'gravity is stronger because kilograms are bigger than coulombs', 'the ratio depends on how far apart the electrons are'],
        answer: 1,
        explain: 'The ratio ke²/(Gm<sub>e</sub><sup>2</sup>) comes out near 4 × 10<sup>42</sup>, independent of separation because both forces are inverse-square. Electricity is overwhelmingly stronger; matter is neutral, which is why gravity still rules the sky.'
      },
      {
        q: 'Charges +2 µC, +1 µC and −2 µC sit in a line, 10 cm between neighbours, with the +1 µC in the middle. The net force on the +1 µC charge',
        options: ['is zero', 'is 1.8 N toward the +2 µC charge', 'is 3.6 N toward the −2 µC charge', 'is 3.6 N toward the +2 µC charge'],
        answer: 2,
        explain: 'The +2 µC repels it with k(2 × 10<sup>−6</sup>)(1 × 10<sup>−6</sup>)/(0.10)<sup>2</sup> = 1.8 N away from it; the −2 µC attracts it with the same 1.8 N — and both point toward the −2 µC. Superposition gives 3.6 N in that direction.'
      }
    ],
    faq: [
      { q: 'Why does Coulomb’s law look so much like Newton’s law of gravitation?', a: 'Both describe fields that spread uniformly through three-dimensional space, so both dilute over spheres of area 4πr² — which forces the 1/r² shape. The constants differ enormously, and charge has two signs while mass has one, but the geometry of space is the common cause of the shared form.' },
      { q: 'Does the medium between the charges matter?', a: 'Yes. The constant k as written belongs to vacuum (and very nearly to air). An insulating material between the charges is polarized by them and partially cancels the force — the force is divided by the medium’s relative permittivity, about 80 for water, which is one reason ionic solids dissolve in water.' },
      { q: 'How did Coulomb measure such small forces in 1785?', a: 'With the torsion balance: the repulsion between like charges twists a suspended fibre, and the twist angle calibrates the force — the fibre’s stiffness having been measured beforehand. The same instrument design later let Cavendish weigh the Earth, which tells you how sensitive it was.' }
    ]
  };

  /* 9.3 — The Electric Field */
  N.content['electric-field'] = {
    intro: [
      'Newton’s contemporaries were uneasy about gravity: how can the Sun pull on the Earth without touching it? The same discomfort applies to two charges pulling each other across empty space. Michael Faraday, a bookbinder’s apprentice turned experimental genius, could not follow the mathematics of his day, so he invented a picture instead — one that turned out to be deeper than the algebra it accompanied. He imagined every charge filling the space around it with a state of readiness, an <em>electric field</em>, so that a second charge anywhere in that space feels a local push, delivered by the field at its own location.',
      'The field idea converts the physics of forces into the physics of landscapes. In this topic the field is defined precisely as force per unit charge, E = F/q; the field of a point charge is derived from Coulomb’s law; field lines are drawn by strict rules; and the uniform field between parallel plates — the workhorse of instruments from oscilloscopes to ink-jet printers — is introduced as E = V/d. In the Electric Field Lab below you can place charges on a canvas, watch the field vectors and lines rebuild as you drag them, and launch a test charge to see the landscape’s effect on a real passenger.'
    ],
    sections: [
      {
        heading: 'From action at a distance to a field: E = F/q',
        body: [
          'Define the electric field at a point operationally: place a small positive <strong>test charge</strong> q<sub>0</sub> there, measure the force F on it, and divide. The quotient <strong>E = F/q<sub>0</sub></strong> is the field at that point, measured in newtons per coulomb (N/C), equivalent to volts per metre (V/m). The test charge must be small so that it does not disturb the charges creating the field — a thermometer analogy helps: a fat thermometer heats the water it measures.',
          'Two features make this definition powerful. First, the field exists whether or not anything is there to feel it: the charge that creates it has modified the space around it, full stop. Second, once E is known at a point, <em>any</em> charge placed there responds instantly by F = qE — positive charges along the field, negative charges against it. The direction of E is by convention the direction of the force on a <em>positive</em> test charge, which is why field arrows everywhere point away from positive charges and toward negative ones.'
        ]
      },
      {
        heading: 'The field of a point charge',
        body: [
          'Coulomb’s law hands us the field of a point charge for free. A source charge q creates a force F = kq q<sub>0</sub>/r<sup>2</sup> on a test charge q<sub>0</sub> at distance r; divide by q<sub>0</sub> and the test charge vanishes from the result: <strong>E = kq/r<sup>2</sup></strong>, the field depending only on the source. A 2.0 µC point charge produces a field of 1.798 × 10<sup>6</sup> N/C at 0.10 m — and only a quarter of that, 4.50 × 10<sup>5</sup> N/C, at 0.20 m, because fields of point charges also fall off as 1/r<sup>2</sup>.',
          'Because E is a vector, several charges combine by the same superposition as forces: the field of an arrangement is the vector sum of the individual fields, each computed as if its source stood alone. This is the step that makes field mapping a routine job rather than a fresh calculation each time — and it is exactly what the lab below automates, showing each charge’s contribution arrow before summing them into the net field.'
        ]
      },
      {
        heading: 'Field lines: drawing the landscape',
        body: [
          'A field line is a curve whose direction everywhere is the direction of E. Four rules keep the pictures honest. Lines <strong>begin on positive charge and end on negative charge</strong> (or run off to infinity). Lines <strong>never cross</strong> — if they did, the field at the crossing point would have two directions at once, and the force on a test charge there would be ambiguous, which nature does not allow. The lines are drawn so that their <strong>density</strong> (lines per unit area pierced) represents <strong>strength</strong>: where lines crowd together the field is strong. And the number of lines leaving a charge is chosen proportional to the charge’s magnitude, so a +2q charge wears twice as many lines as a +q.',
          'The simplest important pattern is the <strong>uniform field</strong>: equally spaced parallel straight lines, constant in magnitude and direction. Two oppositely charged parallel plates produce it in the region between them (away from the edges), and its strength is fixed by the plate voltage and spacing alone: <strong>E = V/d</strong>. Plates 2.0 cm apart with 100 V across them create E = 100/0.020 = 5000 V/m. This geometry powers every device that needs a predictable shove on charged particles.'
        ]
      },
      {
        heading: 'Charges in fields: deflectors and catapults',
        body: [
          'A charge q in a field E feels F = qE regardless of how it is moving — the force is set by position, not velocity. Between parallel plates an electron experiences a = eE/m toward the positive plate: with E = 5000 V/m that is 1.602 × 10<sup>−19</sup> × 5000/9.11 × 10<sup>−31</sup> ≈ 8.8 × 10<sup>14</sup> m/s<sup>2</sup>, roughly a hundred billion billion times g. Launched sideways into the gap, the electron traces a parabola — accelerated across, unaccelerated along — exactly like a projectile, which is how cathode-ray tubes steered electron beams to paint a picture and how ink-jet printers aim charged ink droplets at the page.',
          'Honest limits close the topic. The point-charge field is an idealization — real charge is spread over surfaces. The uniform field between plates is only approximately uniform, degrading near the edges where the lines bow outward. And when the deflected charge moves fast, magnetic effects of its own motion begin to matter (Chapter 10 again). Within its range, though, the field picture is not a metaphor but the standard way physics actually writes electricity.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) Find the electric field 0.10 m from a point charge of +2.0 µC. (b) A test charge of +0.50 µC is placed at that point — what force acts on it? (c) Separately, an electron sits between parallel plates 2.0 cm apart with 100 V across them. Find the field strength, the force on the electron, and its acceleration.',
      solution: [
        'Step 1 — principle (a): point-charge field E = kq/r<sup>2</sup>; direction radially away from a positive charge.',
        'Step 2 — substitution (a): E = 8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup>/(0.10)<sup>2</sup> = 1.798 × 10<sup>4</sup>/1.0 × 10<sup>−2</sup> = 1.798 × 10<sup>6</sup> N/C ≈ 1.8 × 10<sup>6</sup> N/C.',
        'Step 3 — (b): F = qE = 0.50 × 10<sup>−6</sup> × 1.798 × 10<sup>6</sup> = 0.90 N, directed away from the source charge.',
        'Step 4 — (c) field between plates: E = V/d = 100/0.020 = 5000 V/m, pointing from the positive plate to the negative plate.',
        'Step 5 — (c) force on the electron: F = eE = 1.602 × 10<sup>−19</sup> × 5000 = 8.01 × 10<sup>−16</sup> N, toward the positive plate.',
        'Step 6 — (c) acceleration: a = F/m = 8.01 × 10<sup>−16</sup>/9.11 × 10<sup>−31</sup> = 8.8 × 10<sup>14</sup> m/s<sup>2</sup>.',
        'Answer: 1.8 × 10<sup>6</sup> N/C; 0.90 N; 5000 V/m, 8.01 × 10<sup>−16</sup> N and 8.8 × 10<sup>14</sup> m/s<sup>2</sup>. Reasonableness: the field question and the force question differ by the passenger — divide by q to go from force to field, multiply to go back.'
      ]
    },
    keyPoints: [
      'Electric field = force per unit positive test charge: <strong>E = F/q</strong>, in N/C (equivalently V/m); direction = force on a positive charge.',
      'Point-charge field: <strong>E = kq/r<sup>2</sup></strong>, radially outward from positive, inward toward negative; 2 µC at 0.10 m gives 1.8 × 10<sup>6</sup> N/C.',
      'Fields superpose as vectors: each source contributes as if alone, then arrows add.',
      'Field-line rules: begin on + and end on −; never cross; density = strength; line count ∝ charge.',
      'Parallel plates give a uniform field <strong>E = V/d</strong>: 100 V across 2 cm = 5000 V/m.',
      'Any charge in a known field feels F = qE; an electron in 5000 V/m accelerates at ~8.8 × 10<sup>14</sup> m/s<sup>2</sup> — the basis of CRTs and ink-jet printing.'
    ],
    misconceptions: [
      { wrong: 'The field depends on the test charge you use to probe it.', right: 'Both the force and the charge scale together, so the ratio E = F/q is a property of the point in space alone. Double the test charge and you double the force — the field, and the source that made it, do not change.' },
      { wrong: 'Field lines are physical objects that charges travel along.', right: 'They are a drawing convention — a continuous summary of arrow directions. A charge released from rest initially moves along the local field direction, but once it has speed it follows a trajectory that need not coincide with any line.' },
      { wrong: 'Where a field line is absent, the field is zero.', right: 'A finite drawing shows only a sample of the infinitely many lines. The field exists everywhere; the picture is a sparse census of it, governed by the density rule rather than by the presence or absence of an inked line.' }
    ],
    checks: [
      {
        q: 'The field is defined as E = F/q with a small test charge q. If the test charge is doubled, the field at that point',
        options: ['doubles', 'halves', 'stays the same', 'quadruples'],
        answer: 2,
        explain: 'The measured force doubles with the charge, so the ratio F/q is unchanged. The field belongs to the source charges and the point in space, not to the probe.'
      },
      {
        q: 'Electric field lines can never cross because',
        options: ['like charges would repel them', 'the field at any point has one unique direction', 'lines carry energy along their length', 'charges move only on the lines'],
        answer: 1,
        explain: 'A crossing would give the field two directions at one point — two different forces on the same test charge — which is impossible. The field is a single-valued vector at every point in space.'
      },
      {
        q: 'At 0.20 m from a point charge the field is E. At 0.10 m from the same charge the field is',
        options: ['E/2', 'E/4', '2E', '4E'],
        answer: 3,
        explain: 'E = kq/r<sup>2</sup>: halving the distance divides r<sup>2</sup> by 4, so the field is four times stronger.'
      }
    ],
    faq: [
      { q: 'Is the electric field real, or just a mathematical trick?', a: 'Real in every operational sense: it carries energy and momentum, and waves of it travel across empty space as light (Chapter 13 of the wider story). Whether you call it a bookkeeping device or a physical entity, it behaves exactly like something that exists — physics takes the second option and never looks back.' },
      { q: 'Why N/C and V/m as two names for one unit?', a: 'They measure the same thing from two directions. Force per unit charge (N/C) is the field’s push on a coulomb; volts per metre is the potential drop per metre of travel through the field. The identity 1 N/C = 1 V/m follows from W = qV = Fd, and the second form becomes natural once potential is defined.' },
      { q: 'Why must the test charge be small?', a: 'So it does not disturb what it measures. A large test charge would push or pull the source charges into new positions, and the field you compute would be the field of the rearranged system rather than the one you set out to probe — like a thermometer so big it boils the water.' }
    ]
  };

  /* 9.4 — Field Superposition & Field Mapping */
  N.content['field-superposition'] = {
    intro: [
      'One charge alone is a textbook luxury. Real arrangements — molecules, capacitor edges, the charged belt of a Van de Graaff generator — involve several charges at once, and the question becomes: what does the landscape look like when several landscape-makers work simultaneously? The answer is the quiet miracle of electrostatics: each charge contributes its own field as if the others did not exist, and nature simply adds the arrows. No mixing, no interference, no saturation — just vector addition, point by point.',
      'This topic exercises that rule until it feels like reflex. You will add the fields of two and three charges, discover <strong>neutral points</strong> where the contributions cancel exactly, and learn to sketch the two most important two-charge patterns: the like-charge pair and the <strong>dipole</strong>. The Field Superposition Lab below is built for exactly this — arrange up to three charges, see each one’s contribution drawn separately before the sum, use the neutral-point locator, and launch test charges across your own map.'
    ],
    sections: [
      {
        heading: 'Adding fields arrow by arrow',
        body: [
          'The principle is the same one that governed force superposition, one level up: the net field at any point is <strong>E<sub>net</sub> = ΣE<sub>i</sub></strong>, a vector sum of the fields each source would produce alone. Working the rule is a discipline of three steps per source: magnitude from E = kq/r<sup>2</sup>, direction along the line to or from that source (away from positive, toward negative), then vector addition — head-to-tail or by components. It is tedious for humans and instant for computers, which is why field-mapping software is a standard physicist’s tool.',
          'A quick example fixes the bookkeeping. Suppose two equal positive charges each contribute 4.50 × 10<sup>5</sup> N/C at a point where their directions happen to be perpendicular. The resultant has magnitude √2 × 4.50 × 10<sup>5</sup> = 6.36 × 10<sup>5</sup> N/C and points along the diagonal between them — a right-triangle addition you could do on graph paper. The lab below draws precisely these per-charge arrows, so you can watch the parallelogram close with your own eyes before believing it.'
        ]
      },
      {
        heading: 'Neutral points: where the map flattens',
        body: [
          'Between two <em>equal like</em> charges there is a point where their fields exactly cancel: the <strong>midpoint</strong>, where the two charges sit at equal distances, the two magnitudes are equal, and the two directions — one pointing away from each charge — are opposite. It is a genuine null in the landscape: a test charge placed there feels no electric force at all, though the potential is not zero (a distinction Topic 9.5 sharpens).',
          'Unequal like charges still have a neutral point between them, but it slides <em>closer to the weaker charge</em> — only near a small charge can its smaller kq compete with the big charge’s. The condition is kq<sub>1</sub>/x<sup>2</sup> = kq<sub>2</sub>/(d − x)<sup>2</sup>, solved in the worked example below. For <em>unlike</em> charges the fields between them point the same way (from the positive toward the negative), so no cancellation is possible in between; the neutral point moves outside the pair, beyond the smaller charge, where the directions finally oppose. Knowing where nulls must live is one of the fastest ways to sanity-check any field map.'
        ]
      },
      {
        heading: 'The dipole: two equal charges, opposite signs',
        body: [
          'Take +q and −q a small distance apart and you have the <strong>electric dipole</strong>, the single most important two-charge pattern in physics because it is what most molecules are: a water molecule is a dipole, and so is any atom in an external field. Between the charges the two contributions <em>add</em> — both point from + toward − — so the field there is strong and there is no neutral point anywhere on the axis between them. Far away, the dipole field falls off faster than a single charge’s (as 1/r<sup>3</sup> rather than 1/r<sup>2</sup>), because from a distance the two opposite charges almost cancel.',
          'The field-line portrait is worth learning to draw from memory. Lines emerge from +q in all directions, curve around, and plunge into −q; along the dipole axis they run straight from + to −, and around the waist they arch in wide loops. The pattern has perfect mirror symmetry about the axis and about the perpendicular bisector — but note that every line direction reverses if you swap which end is positive. The strength of the pattern is summarized in the dipole moment p = q × (separation), which points from − to +; the lab lets you build this map charge by charge and compare.'
        ]
      },
      {
        heading: 'From maps to trajectories — with care',
        body: [
          'A field map invites a tempting shortcut: release a positive test charge and assume it travels along a field line. That is true only in special cases. The field at each point tells you the <em>acceleration</em>, not the velocity; a charge launched with some sideways speed follows a path that cuts across the lines, just as a projectile’s parabola is not the direction of gravity. Only a charge released from rest in a straight-line field, or in a field whose lines are gentle curves traversed slowly, approximately follows the lines.',
          'This distinction matters in the lab below, where you can fire test charges with chosen initial speeds into your own charge arrangements and trace their trajectories. Watch how a fast charge sails past a neutral point almost undisturbed while a slow one lingers and turns — the same field, two very different journeys. The lesson generalizes: the field is the landscape, the trajectory is the road actually driven, and confusing the two is one of the classic errors this chapter exists to prevent.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two positive point charges are fixed 30 cm apart in air: q₁ = +4.0 µC at the left, q₂ = +1.0 µC at the right. (a) Find where on the line between them the electric field is zero. (b) Verify the answer by computing both fields at that point. (c) Where would the neutral point be if the two charges were equal?',
      solution: [
        'Step 1 — principle: at the neutral point the fields cancel, so kq<sub>1</sub>/x<sup>2</sup> = kq<sub>2</sub>/(d − x)<sup>2</sup>, where x is the distance from q<sub>1</sub> and d = 0.30 m.',
        'Step 2 — equation: 4.0/x<sup>2</sup> = 1.0/(0.30 − x)<sup>2</sup>. Take square roots: 2/x = 1/(0.30 − x).',
        'Step 3 — solve: 2(0.30 − x) = x, so 0.60 − 2x = x, giving 3x = 0.60 and x = 0.20 m — that is, 20 cm from the 4.0 µC charge and 10 cm from the 1.0 µC charge.',
        'Step 4 — verify: E<sub>1</sub> = kq<sub>1</sub>/x<sup>2</sup> = 8.99 × 10<sup>9</sup> × 4.0 × 10<sup>−6</sup>/(0.20)<sup>2</sup> = 9.0 × 10<sup>5</sup> N/C. E<sub>2</sub> = 8.99 × 10<sup>9</sup> × 1.0 × 10<sup>−6</sup>/(0.10)<sup>2</sup> = 9.0 × 10<sup>5</sup> N/C. Equal magnitudes, opposite directions — net field zero.',
        'Step 5 — (c): equal charges give a symmetric situation, so the neutral point is the midpoint, 15 cm from each charge.',
        'Answer: 20 cm from the 4 µC charge — nearer the smaller charge, exactly as the physics demands; and the midpoint for equal charges.'
      ]
    },
    keyPoints: [
      'Superposition: the net field at a point is the vector sum of the fields of all charges, each computed as if it stood alone.',
      'Between two equal like charges the field is zero at the <strong>midpoint</strong>; for unequal like charges the neutral point lies nearer the smaller charge.',
      'Between unlike charges the fields add (both point from + to −), so no neutral point exists between them; it moves outside, beyond the smaller charge.',
      'Neutral-point condition on the line: kq<sub>1</sub>/x<sup>2</sup> = kq<sub>2</sub>/(d − x)<sup>2</sup>.',
      'A dipole (+q and −q close together) has no neutral point between its charges; its field falls as 1/r<sup>3</sup> at large distance and is summarized by the moment p = q × separation.',
      'Trajectories are not field lines: the field sets acceleration, not velocity — fast charges cut across the lines they are launched through.'
    ],
    misconceptions: [
      { wrong: 'The neutral point between two charges means the potential is zero there too.', right: 'The fields cancel — a statement about slopes — but the potential, a sum of scalars, generally does not. Between two equal positive charges the midpoint has zero field yet a large positive potential; the distinction is the whole subject of the next topic.' },
      { wrong: 'A test charge released from rest will follow a field line even when the lines are curved.', right: 'The charge accelerates along the local field direction, but once it gains velocity it overshoots the curving line, the way a ball on a hill does not follow the steepest-descent contour once rolling. Only straight field lines, or slow releases, give line-following trajectories.' },
      { wrong: 'Between a positive and a negative charge there must be a neutral point somewhere.', right: 'Between them both fields point the same way — from + toward − — so they reinforce everywhere in between. The neutral point of an unlike pair lies outside the pair, beyond the smaller-magnitude charge, where the two contributions finally oppose.' }
    ],
    checks: [
      {
        q: 'Two equal positive charges sit 20 cm apart. On the line joining them, the electric field is zero',
        options: ['everywhere between them', 'nowhere between them', 'at the midpoint between them', 'at two points, one near each charge'],
        answer: 2,
        explain: 'At the midpoint the two contributions have equal magnitude (equal q at equal r) and opposite direction (each pointing away from its own charge), so they cancel exactly.'
      },
      {
        q: 'For two unequal like charges, the neutral point between them lies',
        options: ['exactly midway', 'nearer the larger charge', 'nearer the smaller charge', 'outside the pair'],
        answer: 2,
        explain: 'The weaker charge needs the shorter distance to match the stronger one’s field, since E = kq/r<sup>2</sup>. The null therefore sits closer to the smaller charge.'
      },
      {
        q: 'Between the positive and negative charge of a dipole, the fields of the two charges',
        options: ['cancel to zero', 'add, both pointing from + to −', 'add, pointing from − to +', 'act perpendicular to the axis'],
        answer: 1,
        explain: 'The positive charge pushes a positive test charge away from itself (toward −); the negative charge pulls it toward itself (also toward −). Same direction, so the fields add — no neutral point in between.'
      }
    ],
    faq: [
      { q: 'Does superposition ever fail — can one charge screen another’s field?', a: 'For fixed source charges in vacuum, never: fields add linearly, however strong. In matter, though, the sources are not fixed — loose charges in a conductor rearrange in response to the total field, and their rearranged fields can cancel an external field inside a cage. That is screening by moving the players, not a failure of the addition rule.' },
      { q: 'Why does the dipole field fall off faster than 1/r²?', a: 'Because from far away the two opposite charges are seen at nearly the same distance, and their 1/r² fields nearly cancel. The small residual is proportional to their separation, leaving a 1/r³ law. This faster fade is why distant neutral molecules attract each other only feebly.' },
      { q: 'How do I quickly sketch a two-charge field map without software?', a: 'Start on the axis: near each charge the field is dominated by that charge and points away from it if positive. Between like charges the arrows must turn to meet head-on at the neutral point; between unlike charges they flow from + to −. Fill in a few off-axis points the same way, then join the arrows smoothly, respecting the never-cross rule and the density rule.' }
    ]
  };

  /* 9.5 — Electric Potential & Potential Difference */
  N.content['electric-potential'] = {
    intro: [
      'Why does a ball roll downhill? Not because anything pushes it from the top, exactly — but because the height landscape stores energy at the top and releases it downhill, and physics always spends stored energy. Electricity has exactly the same landscape, painted not in metres but in <em>volts</em>. Every point in space around a charge has an <strong>electric potential</strong> — an energy-per-charge — and positive charges roll down the potential hills exactly as balls roll down real ones. A 1.5 V battery is a tiny artificial hill, 1.5 joules of energy imparted to every coulomb that walks through it.',
      'The energy view is more than a metaphor; it is often the only practical way to compute. Potential is a <em>scalar</em> — no directions, no vector triangles — so adding the contributions of many charges is plain arithmetic. This topic defines potential and potential difference, derives V = kq/r for a point charge, links work to potential difference through W = qΔV, introduces the electron-volt, and teaches you to read equipotential maps. In the Electric Potential Lab below you drag charges around a live potential surface and probe it anywhere with a voltmeter, watching the equipotential rings redraw as you work.'
    ],
    sections: [
      {
        heading: 'Potential is energy per charge',
        body: [
          'Define the electric potential at a point as the work done per unit positive charge in bringing a test charge from infinity to that point: <strong>V = W/q</strong>. The unit is the <strong>volt</strong>, where 1 V = 1 J/C — one joule of energy per coulomb of charge transported. The reference at infinity is chosen because the field of any finite charge arrangement vanishes there, making it the natural zero of the landscape; in circuits, any convenient node can serve as zero instead, since only <em>differences</em> of potential ever do physical work.',
          'Notice what the definition buys: potential is a <strong>scalar</strong> field. There are no directions to resolve, no components to project — the potential of a point is just a number of volts, positive or negative. A 9 V battery, a mountain of 9 joules-per-coulomb, will drive any positive charge around a circuit from its positive terminal to its negative one, and drive negative charges the other way; the direction information is carried by the <em>slope</em> of the potential, which is the next topic’s business.'
        ]
      },
      {
        heading: 'Point-charge potential and the gentle 1/r',
        body: [
          'For a point charge q, the potential at distance r works out to <strong>V = kq/r</strong> — the same symbols as Coulomb’s law but with a single power of r, not r<sup>2</sup>. The reason for the gentler fall is physical: bringing a test charge in from infinity, the force weakens as you approach, so each metre of approach costs less work than the last; summing those shrinking contributions leaves 1/r rather than the 1/r<sup>2</sup> of the force itself. A 2.0 µC charge holds its neighbourhood at 1.798 × 10<sup>5</sup> V at 0.10 m, and still at 5.99 × 10<sup>4</sup> V as far out as 0.30 m.',
          'The sign of V carries real information: near a positive charge the potential is positive (work must be supplied to approach), near a negative charge it is negative (work is released). Best of all, potentials from several sources simply <strong>add as numbers</strong> — the scalar sum, no geometry. Two charges’ contribution at a point is V<sub>1</sub> + V<sub>2</sub>, each computed alone. This is the computational kindness that makes the energy view the professional’s default for anything beyond two charges.'
        ]
      },
      {
        heading: 'Potential difference, work, and the electron-volt',
        body: [
          'What a charge actually experiences is the <strong>potential difference</strong> ΔV between two points, and the work done on (or by) the charge is <strong>W = qΔV</strong>. Move a positive charge to a higher potential and you must push, storing energy; let it slide to a lower potential and the field does positive work on it. A 12 V car battery gives every coulomb 12 J; a 2 kV television tube gives every electron 2000 eV of energy on its way to the screen.',
          'At atomic scales the joule is absurdly large, so the natural unit is the <strong>electron-volt</strong>: the energy gained by one electron crossing 1 volt, <strong>1 eV = 1.602 × 10<sup>−19</sup> J</strong>. An electron accelerated through 100 V gains 100 eV = 1.602 × 10<sup>−17</sup> J, which corresponds to a speed of about 5.9 × 10<sup>6</sup> m/s — fast, yet under 2% of light speed, so the classical arithmetic is still honest. Particle physicists price everything in eV (and MeV, GeV) because one number then does for energy what the volt does for circuits.'
        ]
      },
      {
        heading: 'Equipotential surfaces: the contour lines of electricity',
        body: [
          'Join all points at the same potential and you trace an <strong>equipotential surface</strong>. For a point charge these are concentric spheres; for parallel plates they are planes parallel to the plates. Two properties rule them. First, <strong>the electric field is everywhere perpendicular to the equipotential surface</strong> — any parallel component would do work along the surface, contradicting the constant potential. Second, <strong>no work is needed to move a charge along an equipotential</strong>, exactly as no work is needed to walk a contour line around a mountain.',
          'A field-line map and an equipotential map are therefore two readings of the same landscape, and each generates the other: field lines cut every equipotential at right angles. Equipotentials far from a point charge are widely spaced (gentle slope, weak field) and crowd in close near it (steep slope, strong field) — a pattern you can verify directly in the lab below, where dragging the voltmeter probe around a charge shows the rings thinning with distance while the reading falls as 1/r. Conductors, having free charges that instantly null any internal field, are entire <em>volumes</em> of constant potential — the reason you are safe inside a car in a thunderstorm.'
        ]
      }
    ],
    workedExample: {
      problem: 'A point charge q = +2.0 µC sits in air. (a) Find the potential at 0.10 m from it. (b) Find the potential at 0.30 m. (c) How much work must an external agent do to move a charge of +0.50 µC slowly from the 0.30 m point to the 0.10 m point?',
      solution: [
        'Step 1 — principle: point-charge potential V = kq/r; work against the field W = qΔV with ΔV = V<sub>final</sub> − V<sub>initial</sub>.',
        'Step 2 — substitution (a): V = 8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup>/0.10 = 1.798 × 10<sup>5</sup> V ≈ 1.8 × 10<sup>5</sup> V.',
        'Step 3 — substitution (b): V = 8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup>/0.30 = 5.99 × 10<sup>4</sup> V.',
        'Step 4 — potential difference (c): ΔV = 1.798 × 10<sup>5</sup> − 5.99 × 10<sup>4</sup> = 1.199 × 10<sup>5</sup> V (a climb — the target point sits higher on the hill).',
        'Step 5 — work: W = qΔV = 0.50 × 10<sup>−6</sup> × 1.199 × 10<sup>5</sup> = 6.0 × 10<sup>−2</sup> J.',
        'Answer: 1.8 × 10<sup>5</sup> V; 6.0 × 10<sup>4</sup> V; 0.060 J of work done by the agent, stored as potential energy of the pair. Reasonableness: pushing positive charge toward positive charge must cost work, and 60 mJ for a half-microcoulomb climbing 120 kV is exactly the bookkeeping qΔV promises.'
      ]
    },
    keyPoints: [
      'Potential = work per unit positive charge: <strong>V = W/q</strong>, unit volt = J/C; zero is chosen at infinity (or any circuit node).',
      'Point charge: <strong>V = kq/r</strong> — a 1/r law, gentler than the 1/r<sup>2</sup> field; 2 µC gives 1.798 × 10<sup>5</sup> V at 0.10 m.',
      'Potential is a scalar: contributions from several charges add as plain signed numbers — no vector work.',
      'Work and potential difference: <strong>W = qΔV</strong>; the electron-volt is 1 eV = 1.602 × 10<sup>−19</sup> J.',
      'Equipotential surfaces meet field lines at right angles; motion along an equipotential costs no work.',
      'Conductors in electrostatics are equipotential volumes — constant potential throughout, field perpendicular at the surface.'
    ],
    misconceptions: [
      { wrong: 'Zero potential means zero electric field.', right: 'Potential is a height, field is a slope. A point can sit at zero potential on a steep part of the landscape — between a +q and a −q at equal distances, V is zero but the fields add. Only a constant potential everywhere means E = 0.' },
      { wrong: 'Potential and potential energy are the same thing.', right: 'Potential is energy per unit charge — a property of the point in space. Potential energy is energy of a specific charge placed there: U = qV. Same landscape, different passengers.' },
      { wrong: 'A negative potential means a negative or backwards field.', right: 'The sign only records whether the point lies above or below the chosen zero. A negative charge creates negative potential everywhere around it, and its field still points perfectly normally inward.' }
    ],
    checks: [
      {
        q: 'When the distance from a point charge is doubled, the potential at that point',
        options: ['falls to a quarter', 'falls to a half', 'is unchanged', 'doubles'],
        answer: 1,
        explain: 'V = kq/r falls as 1/r — one power, not two. Doubling r halves V. The field, by contrast, would quarter: that is the difference between the slope and the height.'
      },
      {
        q: 'A charge is moved along an equipotential surface. The work done by the electric field is',
        options: ['zero', 'positive', 'negative', 'equal to qV'],
        answer: 0,
        explain: 'Every point on the surface is at the same potential, so ΔV = 0 and W = qΔV = 0 — the electrical analogue of walking a contour line around a mountain.'
      },
      {
        q: 'An electron is accelerated from rest through a potential difference of 50 V. Its kinetic energy becomes',
        options: ['50 J', '50 eV, about 8.0 × 10⁻¹⁸ J', '50 × 1.602 × 10⁻¹⁹ eV', 'zero, since electrons are negative'],
        answer: 1,
        explain: 'W = qΔV: the electron’s charge magnitude e through 50 V gives 50 eV = 50 × 1.602 × 10<sup>−19</sup> J ≈ 8.0 × 10<sup>−18</sup> J, appearing as kinetic energy.'
      }
    ],
    faq: [
      { q: 'Why does potential fall off as 1/r while the field falls as 1/r²?', a: 'Work is force times distance summed along the approach from infinity. The force weakens as you come in, so the total work sums to a gentler law than the force itself — the 1/r potential is literally the accumulated 1/r² effort, the way distance travelled is the accumulated speed.' },
      { q: 'Is it meaningful to talk about potential at a point where there is no charge?', a: 'Absolutely — that is the whole point of a field description. Every point of space around a charge arrangement carries a potential value, whether or not anything is there to sample it. Placing a charge there simply converts the reading into energy via U = qV.' },
      { q: 'Why are conductors equipotential volumes?', a: 'Any potential difference inside a conductor would drive its free electrons along it — but electrostatics means nothing is moving. The charges rearrange until every internal field component cancels, which flattens the potential throughout the body and leaves the field perpendicular at the surface.' }
    ]
  };

  /* 9.6 — Potential Gradient & Field–Potential Relation */
  N.content['potential-gradient'] = {
    intro: [
      'A contour map of a mountain shows no arrows — just closed loops with heights printed on them. Yet from that map alone an experienced reader can tell you which way water will flow and how steep the terrain is: closely spaced contours mean a cliff, widely spaced ones mean a meadow. Electricity has exactly the same map. The equipotential lines of the previous topic are the contours, and the electric field is the slope of the hill — its direction of steepest descent and its steepness.',
      'This topic makes that relation exact. The field is the <strong>potential gradient</strong>: <strong>E = −ΔV/Δr</strong>, the rate at which potential falls per metre of travel, with the minus sign meaning that the field points downhill. Between parallel plates the gradient is uniform and reduces to E = V/d; around a point charge it steepens dramatically as you approach. You will read field strength straight off the spacing of equipotential lines, and understand why a conductor — a flat place in the landscape — can hide no field inside. The Potential Gradient Lab below gives you a probe to march between the plates and measure E from your own spaced readings.'
    ],
    sections: [
      {
        heading: 'From work to the gradient relation E = −ΔV/Δr',
        body: [
          'The link between the two views of the landscape is the work formula itself. Move a charge q a distance d along a uniform field E, and the field does work W = qEd; but the same work is also W = qΔV, where ΔV is the potential difference crossed. Setting these equal, the charge cancels: <strong>Ed = ΔV</strong>, or <strong>E = ΔV/d</strong> in the uniform case. In full generality the field is the rate of change of potential with distance, <strong>E = −ΔV/Δr</strong>, a <em>gradient</em> in volts per metre — which is why 1 V/m is a legal unit for E alongside N/C.',
          'The minus sign is the physics. The field always points from high potential to low — downhill — because that is the direction a positive charge is pushed, and the gradient of a falling quantity is negative. So a plate at +100 V facing a plate at 0 V, 2.0 cm away, has E = (100 − 0)/0.020 = 5000 V/m directed from the hot plate toward the cold one. Say it both ways until both feel natural: the field is the force per unit charge, and it is the volts dropped per metre.'
        ]
      },
      {
        heading: 'Reading strength from the spacing of equipotentials',
        body: [
          'Cartographers draw contour lines at equal height intervals — say every 20 m. Draw equipotentials at equal <em>voltage</em> intervals and the map reads like terrain. Where the lines crowd together, the same ΔV is packed into a small Δr, so E = ΔV/Δr is large: steep country, strong field. Where they spread apart, the gradient is gentle. Around a point charge, equal-voltage rings bunch tightly near the charge and fan out far away, picturing the 1/r<sup>2</sup> collapse of the field without a single arrow being drawn.',
          'This is the standard way real instruments map fields. In the lab below you step a probe along a line between charged plates, recording the potential at each position; plotting V against position, the slope of the graph is −E. Between parallel plates the graph is a straight line — uniform field — while around a point charge it curves, its steepness growing as you close in. Measuring heights and differentiating is often far easier than measuring forces directly, which is why the potential route is the experimental route.'
        ]
      },
      {
        heading: 'When the hill is not a ramp: the point charge again',
        body: [
          'For a point charge, V = kq/r and E = kq/r<sup>2</sup>, and the gradient relation connects them: the slope of the 1/r curve at any radius is indeed kq/r<sup>2</sup>. But the relation is <em>local</em>, and misusing it as an average is a classic error worth dissecting with numbers. Around a 2.0 µC charge, the potential drops from 1.798 × 10<sup>5</sup> V at r = 0.10 m to 8.99 × 10<sup>4</sup> V at r = 0.20 m — an average gradient of (1.798 × 10<sup>5</sup> − 8.99 × 10<sup>4</sup>)/0.10 = 8.99 × 10<sup>5</sup> V/m over that stretch.',
          'Compare that with the true field at the middle of the stretch, r = 0.15 m: E = kq/r<sup>2</sup> = 8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup>/0.0225 = 7.99 × 10<sup>5</sup> N/C. The average overshoots the midpoint value, because the hill is steeper on the inner half than the outer half — an average slope of a curve is not the slope at its middle. Only in the limit of tiny Δr does ΔV/Δr become the local field, which is exactly what the notation E = −dV/dr means in calculus terms.'
        ]
      },
      {
        heading: 'Conductors: flat places hide no slopes',
        body: [
          'A conductor is stuffed with charges free to move, and they move at the slightest excuse. If any potential difference existed inside a conductor at rest, its free electrons would race along it — but electrostatics means nothing races. The conclusion is unavoidable: throughout the material of a charged conductor the potential is <em>constant</em>, the gradient is zero, and <strong>E = 0 inside</strong>. The whole conductor is one equipotential volume, and any excess charge it carries must live on the surface, where the field exits perpendicular.',
          'This single fact has consequences everywhere. It is why a metal car body protects its occupants from lightning — the interior is a field-free cavity. It is why the safest place to stand in a storm is inside a conductor, not under a tree. And it explains a subtle feature of maps: equipotential surfaces hug conductor surfaces exactly, never cutting through them, because cutting through would require a potential difference that the electrons would instantly erase. The lab’s probe will confirm it — every reading on or inside a conducting object is one number.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two parallel plates 2.0 cm apart in vacuum carry +100 V and 0 V. (a) Find the field between them. (b) Find the force on, and acceleration of, an electron in that field. (c) The electron drifts 0.50 cm across the gap. How much potential does it cross, and how much work is done on it?',
      solution: [
        'Step 1 — principle (a): uniform field between plates, E = V/d, pointing from the +100 V plate toward the 0 V plate.',
        'Step 2 — substitution (a): E = 100/0.020 = 5000 V/m.',
        'Step 3 — (b) force: F = eE = 1.602 × 10<sup>−19</sup> × 5000 = 8.01 × 10<sup>−16</sup> N, directed toward the positive plate.',
        'Step 4 — (b) acceleration: a = F/m<sub>e</sub> = 8.01 × 10<sup>−16</sup>/9.11 × 10<sup>−31</sup> = 8.8 × 10<sup>14</sup> m/s<sup>2</sup>.',
        'Step 5 — (c) potential crossed: ΔV = E × Δr = 5000 × 0.0050 = 25 V.',
        'Step 6 — (c) work: W = qΔV = 1.602 × 10<sup>−19</sup> × 25 = 4.0 × 10<sup>−18</sup> J = 25 eV.',
        'Answer: 5000 V/m; F = 8.01 × 10<sup>−16</sup> N and a = 8.8 × 10<sup>14</sup> m/s<sup>2</sup>; 25 V crossed, 25 eV (4.0 × 10<sup>−18</sup> J) of work done on the electron. Check: 25 V is a quarter of the 100 V gap, exactly matching the quarter of the distance — the hallmark of a uniform gradient.'
      ]
    },
    keyPoints: [
      'The field is the potential gradient: <strong>E = −ΔV/Δr</strong>; in the uniform parallel-plate case, <strong>E = V/d</strong>.',
      'Direction: E always points from high potential to low — downhill on the volt landscape.',
      'Units: 1 V/m = 1 N/C — the same field measured as volts dropped per metre or force per coulomb.',
      'On an equipotential map, closely spaced lines mean strong field; the spacing encodes ΔV/Δr.',
      'An average gradient over a stretch of curved potential is not the field at the middle of the stretch — the relation is local, exact only in the small-Δr limit.',
      'Inside a conductor at electrostatic equilibrium, potential is constant, gradient zero, <strong>E = 0</strong>; excess charge and the exiting field live on the surface.'
    ],
    misconceptions: [
      { wrong: 'E = V/d works for any arrangement if you take V and the total distance.', right: 'It is a uniform-field formula. For a point charge the potential falls as 1/r and the field as 1/r², so no single V-over-distance quotient gives the field — only the local gradient does, and averages can mislead badly.' },
      { wrong: 'The field points from low potential to high potential, the way potential increases.', right: 'The field points downhill in potential, from high V to low V — that is what the minus sign in E = −ΔV/Δr is for. A positive charge released in the field slides toward lower potential, gaining kinetic energy as potential energy is spent.' },
      { wrong: 'If the potential is zero at a point, the field there must be zero.', right: 'Zero is just the reference level — the height of the beach, not the flatness of the land. Between equal positive and negative charges the midpoint can sit at zero potential while the field is strong; slope, not height, is what the field reads.' }
    ],
    checks: [
      {
        q: 'In E = −ΔV/Δr, the minus sign tells you that the electric field points',
        options: ['from low potential toward high potential', 'from high potential toward low potential', 'along the equipotential surfaces', 'away from negative charge'],
        answer: 1,
        explain: 'The field is the downhill direction of the potential landscape: from the +100 V plate toward the 0 V plate, from high V to low V, which is precisely the direction a positive charge is pushed.'
      },
      {
        q: 'The voltage across a pair of parallel plates is kept fixed while the plate separation is doubled. The field between them',
        options: ['doubles', 'halves', 'quarters', 'is unchanged'],
        answer: 1,
        explain: 'E = V/d with V fixed: doubling d halves E. The same volts are now spread over twice the distance — a gentler gradient.'
      },
      {
        q: 'On an equipotential map, the electric field is strongest where the equipotential lines are',
        options: ['closest together', 'farthest apart', 'straightest', 'most nearly circular'],
        answer: 0,
        explain: 'E = ΔV/Δr with ΔV fixed between drawn lines: smaller Δr between neighbours means larger gradient, exactly as tightly packed contour lines on a map mean steep ground.'
      }
    ],
    faq: [
      { q: 'Why do we need the potential at all, if the field already tells us the forces?', a: 'Because potential is a scalar — it adds by simple arithmetic, stores energy bookkeeping, and is what voltmeters actually measure. Many problems that are brutal in vectors (arrays of charges, conductors of odd shape) become routine when solved for V first and differentiated once at the end.' },
      { q: 'Can the field be strong where the potential is small, or zero?', a: 'Easily. Field is slope, potential is height. Far outside a charged conductor the potential may still be tens of kilovolts while the field is feeble; midway between +q and −q the potential can be zero while the field is strong. Never read strength from the height alone.' },
      { q: 'Why is the interior of a conductor field-free even when the conductor is charged?', a: 'Any internal field would move its free electrons, contradicting equilibrium. The charges rearrange on the surface until their combined field cancels everywhere inside — flattening the potential to one value throughout the body. That is the working principle of the Faraday cage and of electrostatic shielding.' }
    ]
  };

  /* 9.7 — Gauss’s Law */
  N.content['gauss-law'] = {
    intro: [
      'Hold a wire loop out in the rain, tilted at an angle: the amount of rain passing through depends on the rain’s density, the loop’s area, and how squarely it faces the downpour. Now imagine the rain replaced by an electric field, the loop closed into a bag, and a charge hidden somewhere inside. Here is the remarkable bookkeeping: the <em>net</em> amount of field passing out through the bag depends on one thing only — how much charge is inside. Move the charge around, warp the bag into any shape, add charges outside; the net count is untouched.',
      'That statement, made precise, is <strong>Gauss’s law</strong>: the total electric flux through any closed surface equals the enclosed charge divided by ε<sub>0</sub>. It is Coulomb’s law reborn in a form that solves, almost by inspection, the most symmetric problems in electrostatics — the charged sphere, the charged line, the charged sheet. In the Gauss’s Law Lab below you wrap charges in adjustable surfaces, watch the flux counter respond only to what is inside, and see outside charges contribute exactly nothing to the net.'
    ],
    sections: [
      {
        heading: 'Electric flux: measuring field through a surface',
        body: [
          'For a flat area A bathed in a uniform field E, the <strong>electric flux</strong> is Φ = EA cos θ, where θ is the angle between the field and the <em>normal</em> (perpendicular) to the area. Face the field squarely (θ = 0) and the flux is maximal; edge-on (θ = 90°) nothing passes through and the flux is zero. Units are N·m<sup>2</sup>/C. The rain picture is honest: flux counts how many field lines cross the surface, and the cos θ simply records how much of the area the field actually sees.',
          'For a <em>closed</em> surface — a sphere, a box, any bag — we count the <em>net</em> flux: lines going out count positive, lines coming in count negative. Picture field lines as a fluid of arrows being pumped out by positive charge and drained in by negative. Whatever enters a closed bag must either stay inside (trapped on a charge) or come back out — and this image, made quantitative, is the whole law.'
        ]
      },
      {
        heading: 'Gauss’s law: the count equals the contents',
        body: [
          'The law states: <strong>Φ<sub>closed</sub> = q<sub>enclosed</sub>/ε<sub>0</sub></strong>, with ε<sub>0</sub> = 8.85 × 10<sup>−12</sup> C<sup>2</sup>/N·m<sup>2</sup>. Enclose a charge of 2.0 µC in <em>any</em> closed surface — a lumpy balloon, a fishbowl, a shoebox — and the net flux out is 2.0 × 10<sup>−6</sup>/8.85 × 10<sup>−12</sup> = 2.26 × 10<sup>5</sup> N·m<sup>2</sup>/C, regardless of the surface’s shape or of where inside the charge sits. Enclose no net charge and the net flux is exactly zero.',
          'Two consequences deserve immediate attention. Charges <em>outside</em> the surface contribute nothing to the net flux: every one of their field lines that enters must also exit, and the in-count cancels the out-count. And the law is blind to positions inside: a charge hugging the wall and the same charge dead centre give the same total. What the law does not give directly is the field at any particular point — for that, you must choose a surface cleverly, which is the next section’s theme.'
        ]
      },
      {
        heading: 'Symmetry hands you the field',
        body: [
          'Gauss’s law is always true but only sometimes <em>useful</em>. It earns its living on charge distributions symmetric enough that the field’s direction and constancy are known on some simple closed surface. The showcase is the charged sphere. Wrap a spherical surface of radius r around a total charge Q: by symmetry, E is uniform over the sphere and perpendicular to it everywhere, so the flux is E × 4πr<sup>2</sup>. Setting this equal to Q/ε<sub>0</sub> gives <strong>E = Q/(4πε<sub>0</sub>r<sup>2</sup>) = kQ/r<sup>2</sup></strong> outside — the sphere behaves as a point charge at its centre, a result Newton proved for gravity by harder means.',
          'For a <em>conducting</em> charged sphere, add the conductor rule from Topic 9.6: inside the metal, E = 0, so a Gaussian surface drawn within the material encloses no net charge — all excess charge must sit on the outer surface. A hollow conductor with a charge inside its cavity develops induced charge on the inner surface too, and the algebra still closes. A 2.0 µC sphere of radius 0.10 m carries E = 1.8 × 10<sup>6</sup> N/C just outside its surface and exactly zero everywhere within the metal — the sharpest possible illustration of electrostatic shielding.'
        ]
      },
      {
        heading: 'Choosing the surface: the craft of the method',
        body: [
          'The working skill is picking a <em>Gaussian surface</em> on which E is either constant and perpendicular, or zero, so that the flux integral collapses to arithmetic. Sphere for sphere, cylinder for line, pillbox for sheet: match the surface to the symmetry of the charge, never to the shape of the object you are curious about. For an infinitely long charged line, a coaxial cylinder works, giving E = λ/(2πε<sub>0</sub>r); for an infinite charged sheet, a flat pillbox gives E = σ/2ε<sub>0</sub> — constant, not fading with distance at all.',
          'Know the limits of the tool. For a lone charge off-centre in a lumpy surface, the law still holds but no piece of the surface has simple E on it, and you learn nothing usable — Coulomb’s law with superposition remains the method there. Gauss’s law also assumes electrostatics; with time-varying fields a correction term enters (Chapter 10’s story). Used within its powers, though, it is the sledgehammer of electrostatics: three lines of symmetry argument replace a page of integration. Practice by wrapping and warping the surfaces in the lab below until the in/out rule is reflex.'
        ]
      }
    ],
    workedExample: {
      problem: 'A closed surface encloses a point charge q = +2.0 µC. (a) Find the total electric flux through the surface. (b) Suppose the surface happens to be a sphere of radius 0.10 m centred on the charge. Find E on it — twice, once from Coulomb and once from the flux. (c) The charge is now moved outside the surface. What is the net flux?',
      solution: [
        'Step 1 — principle (a): Gauss’s law, Φ = q<sub>enc</sub>/ε<sub>0</sub>, with ε<sub>0</sub> = 8.85 × 10<sup>−12</sup> C<sup>2</sup>/N·m<sup>2</sup>.',
        'Step 2 — substitution (a): Φ = 2.0 × 10<sup>−6</sup>/8.85 × 10<sup>−12</sup> = 2.26 × 10<sup>5</sup> N·m<sup>2</sup>/C — for any shape of surface enclosing the charge.',
        'Step 3 — (b) via Coulomb: E = kq/r<sup>2</sup> = 8.99 × 10<sup>9</sup> × 2.0 × 10<sup>−6</sup>/(0.10)<sup>2</sup> = 1.8 × 10<sup>6</sup> N/C.',
        'Step 4 — (b) via the flux: on the sphere E is uniform and perpendicular, so Φ = EA and E = Φ/A = 2.26 × 10<sup>5</sup>/(4π × 0.010) = 2.26 × 10<sup>5</sup>/0.126 = 1.8 × 10<sup>6</sup> N/C. Same answer, two routes.',
        'Step 5 — (c): with no charge enclosed, Φ<sub>net</sub> = 0. Field lines from the outside charge enter and leave in equal numbers; every entry is cancelled by an exit.',
        'Answer: Φ = 2.26 × 10<sup>5</sup> N·m<sup>2</sup>/C; E = 1.8 × 10<sup>6</sup> N/C by both methods — a built-in consistency check; and zero net flux once the charge is outside.'
      ]
    },
    keyPoints: [
      'Flux through a flat surface: <strong>Φ = EA cos θ</strong> (N·m<sup>2</sup>/C) — the count of field lines crossing, weighted by orientation.',
      'Gauss’s law: <strong>Φ<sub>closed</sub> = q<sub>enclosed</sub>/ε<sub>0</sub></strong>; a 2 µC charge gives 2.26 × 10<sup>5</sup> N·m<sup>2</sup>/C through any enclosing surface.',
      'Charges outside a closed surface contribute zero net flux — what enters leaves; position inside does not matter either.',
      'Charged sphere: outside, <strong>E = kQ/r<sup>2</sup></strong> (acts like a point charge at the centre); inside the conducting material, <strong>E = 0</strong>, with charge residing on the surface.',
      'Symmetry is the price of usefulness: pick Gaussian surfaces — sphere, cylinder, pillbox — that match the charge distribution.',
      'The law is universally true in electrostatics; it is only <em>computable</em> when symmetry collapses the flux integral to arithmetic.'
    ],
    misconceptions: [
      { wrong: 'If the net flux through a closed surface is zero, there is no field anywhere on it.', right: 'Zero net flux only means zero <em>enclosed</em> charge. An external charge’s field threads the surface perfectly — nonzero E at every point — yet its lines enter and exit in equal numbers, cancelling in the count.' },
      { wrong: 'Gauss’s law says the field at a point depends only on the enclosed charge.', right: 'The law fixes only the total flux. The field at a given point on the surface is set by all charges everywhere — enclosed and outside alike. Symmetry is what lets us connect the flux total to a field value, and symmetry is exactly what asymmetric arrangements lack.' },
      { wrong: 'A charged conducting sphere has zero field inside because Gauss’s law fails there.', right: 'Gauss’s law works perfectly there — that is how we prove the field is zero. A Gaussian surface inside the metal encloses no net charge (all excess sits on the outer surface), and by symmetry the enclosed zero flux forces E = 0 at every point.' }
    ],
    checks: [
      {
        q: 'A point charge sits outside a closed surface. The net electric flux through the surface is',
        options: ['zero', 'positive, since field lines cross it', 'negative', 'impossible to say without the shape'],
        answer: 0,
        explain: 'Every field line from the outside charge that enters the surface must also leave it — in-count equals out-count — so the contributions cancel exactly, whatever the surface’s shape.'
      },
      {
        q: 'The charge enclosed by a closed surface is doubled. The total flux through the surface',
        options: ['doubles', 'halves', 'quarters', 'is unchanged'],
        answer: 0,
        explain: 'Flux is directly proportional to enclosed charge, Φ = q<sub>enc</sub>/ε<sub>0</sub>. Doubling q<sub>enc</sub> doubles Φ, independent of the surface itself.'
      },
      {
        q: 'Inside the material of a charged conducting sphere at electrostatic equilibrium, the electric field is',
        options: ['kQ/r², as if at the centre', 'zero everywhere', 'equal to kQ/R² throughout', 'zero only at the exact centre'],
        answer: 1,
        explain: 'Free electrons would move under any internal field, contradicting equilibrium. Gauss’s law applied within the metal — enclosing no net charge, all of which sits on the surface — gives E = 0 at every internal point.'
      }
    ],
    faq: [
      { q: 'Is Gauss’s law more fundamental than Coulomb’s law?', a: 'In electrostatics they are equivalent — either can be derived from the other. But Gauss’s law survives into time-varying electromagnetism (as one of Maxwell’s equations) where Coulomb’s plain form fails, so in that sense the flux statement is the deeper one.' },
      { q: 'Why does an infinite charged sheet produce a field that does not weaken with distance?', a: 'Symmetry: the sheet looks the same from any height, and its field lines have nowhere to spread but directly outward, parallel forever. The 1/r² dilution we see for point charges comes from lines spreading over spheres — geometry that an infinite plane simply does not share.' },
      { q: 'Does a Faraday cage have to be solid metal?', a: 'No. A mesh works almost as well provided its holes are small compared with the wavelengths and distances involved — the charge crowds onto the wires and the interior field still cancels to excellent approximation. That is why your microwave’s door window is a perforated grid, not glass alone.' }
    ]
  };

  /* 9.8 — Electric Current */
  N.content['electric-current'] = {
    intro: [
      'A lightning bolt and a torch battery both deliver charge — but the bolt empties its account in a hundred microseconds while the battery spends its charge at a trickle for hours. Statics is charge sitting still; civilization runs on charge <em>moving</em> in a controlled stream. The stream has a name — <strong>electric current</strong> — and its size is measured exactly the way a river’s flow is: how much passes a point per second. One ampere is one coulomb per second, and the wiring in your house is engineered so that tens of those coulombs-per-second can flow for decades without anything getting warm enough to matter.',
      'The microscopic picture beneath the everyday one is a surprise worth the whole topic. The electrons in a current-carrying wire drift — literally creep — at about a tenth of a millimetre per second, slower than a snail’s pace; yet the light comes on the instant you flick the switch. This topic explains that paradox with <strong>I = nqAv<sub>d</sub></strong>, distinguishes conventional current from electron flow, and shows what a current genuinely requires. In the Electric Current Lab below you control the carrier density, wire area and drift speed and watch the ammeter respond to each.'
    ],
    sections: [
      {
        heading: 'Current: charge in transit',
        body: [
          'Define the current through a cross-section of conductor as the charge flowing past per unit time: <strong>I = Q/t</strong>, or more precisely I = ΔQ/Δt for a rate. The unit is the <strong>ampere</strong> (A), with 1 A = 1 C/s — a substantial flow: every ampere conveys 6.24 × 10<sup>18</sup> electrons past the point each second. Current is measured by an <em>ammeter</em> spliced into the circuit in series, so that the very current being measured passes through the instrument.',
          'One historical wrinkle matters daily. Franklin fixed the convention before anyone knew the carrier: <strong>conventional current</strong> flows the way positive charge would move — from the positive terminal of a battery through the external circuit to the negative. In metals the actual carriers are electrons, so they march the opposite way. Both descriptions give identical predictions for every circuit quantity, and the convention is now immovable — so when a circuit diagram shows an arrow, read it as the direction positive charge would drift, and remember the electrons are going the other way.'
        ]
      },
      {
        heading: 'The microscopic engine: I = nqAv_d',
        body: [
          'How does a wire’s current depend on what its electrons are doing? Picture the wire as a cylinder of free electrons with number density n (carriers per cubic metre — about 8.5 × 10<sup>28</sup> for copper), all drifting with speed v<sub>d</sub> along it. In a time Δt, every electron within a distance v<sub>d</sub>Δt of a given cross-section will pass through it. Those electrons fill a cylinder of volume A·v<sub>d</sub>Δt, they number nAv<sub>d</sub>Δt, and they carry charge nqAv<sub>d</sub>Δt. Divide by Δt and the current is <strong>I = nqAv<sub>d</sub></strong>.',
          'Insert laboratory-scale numbers and the current sounds enormous for such a crawl: with n = 8.5 × 10<sup>28</sup> m<sup>−3</sup>, a modest 1.0 mm<sup>2</sup> cross-section, and a drift speed of 1.0 × 10<sup>−4</sup> m/s, I = 8.5 × 10<sup>28</sup> × 1.602 × 10<sup>−19</sup> × 1.0 × 10<sup>−6</sup> × 1.0 × 10<sup>−4</sup> = 1.36 A. The trick is that n is astronomically large — a cubic millimetre of copper holds about 10<sup>17</sup> free electrons — so even a snail’s-pace drift of all of them together is a river. Thicker wires carry more current at the same drift speed because A grows; that is why heater cables are fat.'
        ]
      },
      {
        heading: 'Drift is slow, signal is fast',
        body: [
          'At 10<sup>−4</sup> m/s, an electron needs 10<sup>4</sup> s — nearly three hours — to cover one metre of wire. Yet the lamp across the room lights the instant you hear the click. Both facts are true because the wire is <em>already full</em> of electrons, as a pipe is already full of water: push at one end (with a battery, which creates an electric field along the conductor) and the pressure wave travels down the pipe at close to the speed of light, setting every electron along the path drifting at once.',
          'So two speeds coexist in every circuit. The <em>signal</em> — the establishment of the field that commands the drift — propagates at near light speed; the <em>carriers</em> crawl behind it. When you switch off, the field collapses everywhere almost instantly and the drift stops everywhere almost instantly. Nothing is ever waiting for electrons to arrive from the switch; the switch’s job is only to authorize the field, and the wire’s electrons — the ones already in the filament — do the glowing.'
        ]
      },
      {
        heading: 'What a current needs — and where the picture bends',
        body: [
          'A sustained current requires three things: a supply of mobile charge, a complete conducting path, and something to push — an electromotive source such as a battery or generator. Break the path anywhere (a switch, a blown filament) and the current stops everywhere at once; there is no such thing as current flowing part of the way around a series loop and piling up. Charge is conserved at every junction of every circuit — a fact Kirchhoff will turn into an equation in Topic 9.12.',
          'The electron-drift picture, for all its power, is a <em>metal</em> picture. In electrolytes and ionic liquids the carriers are both positive <em>and</em> negative ions drifting in opposite directions, each contributing to the current. In semiconductors the carriers are electrons plus curious positive vacancies called holes. In a vacuum tube a beam of electrons crosses empty space with no wire at all. The definition I = Q/t covers every case; the microscopic story simply adapts to whatever is doing the moving — one reason the topic is worth closing with the lab’s adjustable carrier density.'
        ]
      }
    ],
    workedExample: {
      problem: 'A copper wire of cross-sectional area 1.0 mm² carries a current. Take the free-electron density as n = 8.5 × 10²⁸ m⁻³ and the drift speed as 1.0 × 10⁻⁴ m/s. (a) Find the current. (b) How many electrons pass a cross-section each second? (c) How long would one electron take to drift 1.0 m? (d) How much charge flows past a point in 2.0 minutes?',
      solution: [
        'Step 1 — given: n = 8.5 × 10<sup>28</sup> m<sup>−3</sup>, q = e = 1.602 × 10<sup>−19</sup> C, A = 1.0 × 10<sup>−6</sup> m<sup>2</sup>, v<sub>d</sub> = 1.0 × 10<sup>−4</sup> m/s.',
        'Step 2 — principle (a): I = nqAv<sub>d</sub>.',
        'Step 3 — substitution (a): I = 8.5 × 10<sup>28</sup> × 1.602 × 10<sup>−19</sup> × 1.0 × 10<sup>−6</sup> × 1.0 × 10<sup>−4</sup> = 1.36 A.',
        'Step 4 — (b): N = I/e = 1.36/1.602 × 10<sup>−19</sup> = 8.5 × 10<sup>18</sup> electrons per second.',
        'Step 5 — (c): t = distance/v<sub>d</sub> = 1.0/1.0 × 10<sup>−4</sup> = 1.0 × 10<sup>4</sup> s ≈ 2.8 hours.',
        'Step 6 — (d): Q = It = 1.36 × 120 = 163 C.',
        'Answer: 1.36 A; 8.5 × 10<sup>18</sup> electrons/s; about 2.8 hours per metre; 163 C in two minutes. Reasonableness: over a hundred coulombs pass in two minutes, yet nothing is depleted — the same electrons circulate, and the count at every cross-section is identical.'
      ]
    },
    keyPoints: [
      'Current is the rate of charge flow: <strong>I = Q/t</strong>, unit ampere = 1 C/s; 1 A means 6.24 × 10<sup>18</sup> electrons per second past a point.',
      'Microscopic form: <strong>I = nqAv<sub>d</sub></strong> — carrier density × charge × area × drift speed.',
      'Copper offers about n = 8.5 × 10<sup>28</sup> free electrons per m<sup>3</sup>; 1 mm<sup>2</sup> at v<sub>d</sub> = 10<sup>−4</sup> m/s already carries 1.36 A.',
      'Conventional current points the way positive charge would move; electron flow in metals is opposite — predictions are unaffected.',
      'Drift speeds are tiny (~10<sup>−4</sup> m/s) but the electric <em>signal</em> travels near light speed: the wire is already full of carriers.',
      'Current requires mobile charge, a complete path and an EMF; in electrolytes and semiconductors both signs of carrier can contribute.'
    ],
    misconceptions: [
      { wrong: 'Electrons race down the wire from the switch to the lamp, which is why the light comes on instantly.', right: 'The electrons drift at about 0.1 mm/s and would need hours to cover a metre. What travels fast is the electric field that sets them all drifting at once — the pipe is already full, and pressure travels, not the water.' },
      { wrong: 'Current gets used up as it goes round a circuit, so less leaves a lamp than enters it.', right: 'Charge is conserved everywhere: the current entering any element equals the current leaving it, always. What the lamp consumes is energy — volts times charge — not charge itself.' },
      { wrong: 'Conventional current is wrong and should be replaced by electron flow.', right: 'It is a sign convention, not a physical claim — like choosing which way is positive on a number line. Every circuit law works identically with either choice, and the conventional direction ties directly to the definitions of the volt and the ampere.' }
    ],
    checks: [
      {
        q: 'In a metal wire, conventional current flows opposite to the electron motion because',
        options: ['electrons move too slowly to matter', 'the convention defines current as the direction positive charge would flow, and electrons are negative', 'the wire pushes electrons backward', 'protons travel in the opposite direction'],
        answer: 1,
        explain: 'Franklin’s convention predates the discovery of the electron and fixes current along the would-be motion of positive charge. Since electrons carry charge −e, their drift direction is opposite to the current arrow — with no effect on any prediction.'
      },
      {
        q: 'In a certain wire the drift speed doubles while n, q and A stay fixed. The current',
        options: ['halves', 'doubles', 'quadruples', 'is unchanged'],
        answer: 1,
        explain: 'I = nqAv<sub>d</sub> is directly proportional to drift speed: twice the drift, twice the charge delivered per second.'
      },
      {
        q: 'A current of 0.50 A flows through a wire. The charge passing a fixed point in 10 s is',
        options: ['0.05 C', '5.0 C', '20 C', '0.5 C'],
        answer: 1,
        explain: 'Q = It = 0.50 × 10 = 5.0 C — about 3 × 10<sup>19</sup> electrons, arriving at the same 0.5 A rate at every point of the series circuit.'
      }
    ],
    faq: [
      { q: 'If electrons drift so slowly, why do fuses blow so fast?', a: 'Because the field — and therefore the drift — starts everywhere at once the circuit closes. The fuse’s thin wire has a small A, so for a given current its electrons drift faster and it concentrates I²R heating; it reaches melting temperature within milliseconds of the current appearing, with no waiting for electron delivery.' },
      { q: 'Why does a thicker wire carry more current for the same drift speed?', a: 'Current counts carriers passing per second, and a fatter cross-section presents more of them in every metre of length: I = nqAv<sub>d</sub> grows in direct proportion to A. This is also why the drift speed in thick mains cable is far slower than in the thin filament it feeds — the same current, shared among enormously more carriers.' },
      { q: 'Can current flow without electrons?', a: 'Yes. In salt water, currents are carried by drifting positive and negative ions in opposite directions; in semiconductors, by electrons and positive holes; in a vacuum tube, by a pure electron beam crossing space. The ampere cares only how much charge crosses per second, not what carries it.' }
    ]
  };

  /* 9.9 — Ohm’s Law & Its Limitations */
  N.content['ohms-law'] = {
    intro: [
      'In 1826 a German schoolmaster named Georg Ohm, equipped with borrowed batteries and a home-made galvanometer, published a claim so modest-sounding it is easy to miss its audacity: for a metal wire at fixed temperature, the current is exactly proportional to the voltage across it. Double the electrical push, double the flow. That proportionality — <strong>V = IR</strong> — became the workhorse equation of circuit analysis, the first tool every engineer reaches for and the first law every student must learn to distrust at the right moments.',
      'The distrust is the point of this topic. Ohm’s law is not a law of nature on par with conservation of charge; it is a <em>material habit</em> that metals happen to have and many useful components deliberately lack. You will learn the precise conditions of validity, the graphical test that separates <strong>ohmic</strong> from <strong>non-ohmic</strong> behaviour, and the two classic rule-breakers: the filament lamp, whose resistance climbs as it glows, and the diode, which refuses to conduct backwards at all. The Ohm’s Law Lab below sweeps the voltage across each component and lets you plot the three V–I curves yourself.'
    ],
    sections: [
      {
        heading: 'The law and its small print',
        body: [
          'Ohm’s law states that the current through a conductor between two points is proportional to the potential difference across them: <strong>V = IR</strong>, where the constant of proportionality R is the <strong>resistance</strong>, measured in <strong>ohms</strong> (Ω), with 1 Ω = 1 V/A. A resistance of 10 Ω means 10 V drives 1 A — or equivalently that each ampere costs 10 volts of push. Rearranged, R = V/I reads as a definition: resistance is volts per ampere, the electrical equivalent of a narrow pipe.',
          'The small print is essential. The proportionality holds for <em>metallic conductors</em> kept at <em>constant temperature</em> — and, more fundamentally, for components whose physical condition does not change as current passes. The moment a component warms up appreciably, or has carrier physics that responds to the applied voltage, R becomes a variable and the tidy proportionality dies. An ohmic conductor is one whose V–I graph is a <strong>straight line through the origin</strong>: constant slope, constant R, current reversing cleanly when the voltage is reversed.'
        ]
      },
      {
        heading: 'Ohmic or not: the V–I graph tells',
        body: [
          'The test is graphical and unforgiving. Plot the applied voltage against the measured current for a component. If the points lie on a straight line through the origin, the component is <em>ohmic</em>: its resistance is the slope, V/I, the same at every operating point. If the graph curves, or is a straight line that misses the origin, or refuses one half of the plane entirely, the component is <em>non-ohmic</em> — you may still quote R = V/I at a particular point, but that ratio changes from point to point and must not be treated as a constant.',
          'Data-table discipline makes this concrete. A resistor drawing 0.30 A at 3.0 V and 0.45 A at 4.5 V has R = 3.0/0.30 = 4.5/0.45 = 10 Ω at both points — the ratio holding steady is the signature of ohmic behaviour, and the pair of points already sketches the straight line. A component whose ratio drifts (2.5 Ω at one voltage, 10 Ω at another, as the worked example shows) is announcing that something inside it is changing with the current itself.'
        ]
      },
      {
        heading: 'The filament lamp: a resistor with a fever',
        body: [
          'Pass current through a fine tungsten filament and it glows — because it is hot, around 2500 °C. The heat is I<sup>2</sup>R dissipation doing its work, and it feeds back on the very resistance doing the dissipating. For metals, higher temperature means a more strongly vibrating lattice, which scatters drifting electrons more effectively: resistance <em>rises</em> with temperature. So as the lamp brightens, its resistance climbs, and each additional volt buys less additional current — the V–I curve bends over, flattening at the top.',
          'The numbers are dramatic. A small lamp may measure 2.5 Ω cold and 10 Ω at full brightness, a fourfold change. The practical consequence is the <em>inrush surge</em>: in the instant after switching on, the cold filament’s low resistance lets through several times the running current, and the filament heats to operating temperature in a flash — which is precisely why lamps usually fail at switch-on, at the moment of maximum stress. A curve that looks almost boring from outside is, inside the glass, a temperature-control story.'
        ]
      },
      {
        heading: 'The diode: a one-way street',
        body: [
          'The diode is deliberately, magnificently non-ohmic. Forward-connected (positive terminal toward its anode), it conducts freely once the voltage exceeds a small threshold — about 0.7 V for silicon. Reverse-connected, it conducts essentially nothing, refusing hundreds of volts of polite invitation. Its V–I graph is a flat zero on one side of the origin and a steep climb on the other: the graph occupies half the plane, and the concepts of slope-through-the-origin never get started.',
          'This asymmetric characteristic is a feature, not a defect: it is how alternating current is converted to direct current (each diode clips one half of the AC cycle), how signals are steered in logic circuits, and how batteries are protected from being charged backwards. Alongside the lamp and the thermistor of Topic 9.15, the diode completes the family album of components you must know on sight. The professional habit: quote R = V/I only at a stated operating point, and never call a non-ohmic component “a resistance” without saying at what voltage and temperature.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two components are tested with a variable supply. Resistor: at 3.0 V it draws 0.30 A; at 4.5 V it draws 0.45 A. Filament lamp: at 1.0 V it draws 0.40 A; at 5.0 V it draws 0.50 A. (a) Show that the resistor is ohmic and find its resistance. (b) Find the lamp’s resistance cold and hot. (c) What power does the lamp dissipate at 5.0 V?',
      solution: [
        'Step 1 — (a) first point: R = V/I = 3.0/0.30 = 10 Ω.',
        'Step 2 — (a) second point: R = 4.5/0.45 = 10 Ω. Same ratio at both operating points → ohmic; the V–I graph is a straight line of slope 10 Ω through the origin.',
        'Step 3 — (b) lamp cold: R = 1.0/0.40 = 2.5 Ω.',
        'Step 4 — (b) lamp hot: R = 5.0/0.50 = 10 Ω — four times the cold value, so the lamp is non-ohmic.',
        'Step 5 — (c): P = VI = 5.0 × 0.50 = 2.5 W.',
        'Answer: the resistor is ohmic at 10 Ω; the lamp runs 2.5 Ω cold → 10 Ω hot; it dissipates 2.5 W at 5.0 V. Interpretation: as current heats the filament, R climbs and the curve flattens — every extra volt buys less extra current, which is exactly what the lab’s lamp trace shows.'
      ]
    },
    keyPoints: [
      'Ohm’s law: <strong>V = IR</strong>; resistance R in ohms (Ω), 1 Ω = 1 V/A, defined as R = V/I at a stated operating point.',
      'Conditions of validity: metallic conductors at constant temperature — the law is a material habit, not a universal law of nature.',
      'Ohmic test: V–I graph is a <strong>straight line through the origin</strong> with constant slope; if the ratio V/I drifts, the component is non-ohmic.',
      'Filament lamp: self-heating raises resistance as current grows (2.5 Ω cold → 10 Ω hot is typical), so the V–I curve flattens; cold-filament inrush explains switch-on failures.',
      'Diode: conducts above ~0.7 V forward, blocks reverse — extreme non-ohmic behaviour used for rectification.',
      'For non-ohmic components, quote R = V/I only at a specific point; it is a ratio, not a constant.'
    ],
    misconceptions: [
      { wrong: 'Ohm’s law is a fundamental law of physics, like conservation of energy.', right: 'It is an empirical property that metals happen to obey under fixed conditions. Many essential components — lamps, diodes, thermistors — violate it happily, and no conservation law is broken when they do.' },
      { wrong: 'A component’s resistance is found from one voltage-current reading, always.', right: 'One reading gives the ratio at that operating point only. To claim ohmic behaviour you need at least two points agreeing — or better, a whole straight line through the origin.' },
      { wrong: 'The filament lamp’s curve flattens because the battery gets tired.', right: 'The battery is unchanged; the filament heats, its lattice vibrates harder, electrons scatter more, and resistance rises. The flattening is the component editing its own resistance in real time — temperature is the hidden variable.' }
    ],
    checks: [
      {
        q: 'A component is declared ohmic if its V–I graph is',
        options: ['any straight line whatsoever', 'a straight line through the origin with constant slope', 'any smooth curve through the origin', 'a curve that flattens at high voltage'],
        answer: 1,
        explain: 'Ohmic means I ∝ V at all times, which graphically forces the line through the origin (zero volts, zero amps) with one unchanging slope. A straight line offset from the origin, or any curve, is non-ohmic.'
      },
      {
        q: 'As a filament lamp warms up to full brightness, its resistance',
        options: ['falls', 'remains constant', 'rises', 'first falls, then rises'],
        answer: 2,
        explain: 'In metals, higher temperature means stronger lattice vibrations and more electron scattering, so resistance rises — a lamp can quadruple its resistance between cold and glowing.'
      },
      {
        q: 'A silicon diode is connected with its anode to the negative terminal of a supply. It will',
        options: ['obey V = IR exactly', 'conduct fully in this reverse direction', 'conduct almost no current', 'be destroyed immediately'],
        answer: 2,
        explain: 'Reverse-biased, the diode blocks: only a negligible leakage current flows even at substantial reverse voltage. Its one-way characteristic is what makes it useful for rectifying AC.'
      }
    ],
    faq: [
      { q: 'Is water a good example of an ohmic conductor?', a: 'Pure water is barely a conductor at all, and tap water with dissolved ions is only roughly ohmic over a narrow range — electrolysis at the electrodes and heating complicate things. Metals are the clean case, which is why the law’s conditions specify metallic conductors.' },
      { q: 'Why do lamps usually blow at the moment you switch them on?', a: 'The cold filament has its lowest resistance, so the switch-on current briefly runs several times the running current. The sudden thermal stress on the thinned, aged part of the filament is the killing blow — after years of service, that is exactly when it lets go.' },
      { q: 'Can I use R = V/I for a diode at one point?', a: 'You can compute the ratio, but handle it with care: it is the static resistance at that point only, and it changes completely if the voltage changes even slightly. Diode work normally uses the small-signal (dynamic) resistance ΔV/ΔI instead — a preview of how engineers live with non-linear components.' }
    ]
  };

  /* 9.10 — Resistivity & Factors Affecting Resistance */
  N.content['resistivity'] = {
    intro: [
      'Take two wires of identical length and thickness — one copper, one nichrome — and connect each in turn to the same battery. The copper wire barely notices; the nichrome wire grows hot enough to glow, which is why it is the metal of toaster elements and heater coils. Same geometry, wildly different resistance: the difference lives not in the wires’ shape but in their substance. There is a material property, called <strong>resistivity</strong>, that quantifies how stubbornly a substance opposes the drift of charge — and it spans one of the widest ranges of any physical property, from silver’s friendliness to glass’s twenty-order-of-magnitude refusal.',
      'This topic separates the two questions every resistance calculation silently answers: how does geometry shape resistance (R = ρL/A), and what does the material contribute (ρ)? You will rank the practical materials, learn why copper wires and nichrome elements are each exactly right for their jobs, and see how temperature stirs every value. In the Resistivity Lab below you change material, length and gauge of a wire and watch R respond, with a bridge-style meter to extract ρ from your own measurements.'
    ],
    sections: [
      {
        heading: 'Geometry first: R = ρL/A',
        body: [
          'Two experiments with one spool of wire fix the geometry laws. Double the length of a wire and its resistance doubles — a longer wire is two such wires in series, and series resistances add. Double the cross-sectional area and the resistance halves — a fatter wire is two such wires side by side, parallel roads for the drifting electrons. Combine both observations and the resistance must take the form <strong>R = ρL/A</strong>, where ρ — the <strong>resistivity</strong> — absorbs everything that is not geometry: the material, its purity, its temperature.',
          'The units follow from solving for ρ = RA/L: ohm-metres (Ω·m). For copper, ρ = 1.7 × 10<sup>−8</sup> Ω·m, a number so small that household lengths of fat copper wire contribute almost nothing to a circuit’s resistance — which is the entire design point of wiring. Note the reciprocal: a material’s <em>conductivity</em> σ = 1/ρ rewards the same ranking from the other end, and both languages are common in engineering.'
        ]
      },
      {
        heading: 'The league table of materials',
        body: [
          'Rank the familiars by resistivity and a pattern emerges. Silver is best (1.6 × 10<sup>−8</sup> Ω·m) but too costly for cabling; copper (1.7 × 10<sup>−8</sup> Ω·m) is nearly as good and infinitely more workable; aluminium (2.8 × 10<sup>−8</sup> Ω·m) is worse per metre but so light that power lines favour it, with steel strands carrying the mechanical load. Then a jump: nichrome, an alloy of nickel and chromium, sits at 1.1 × 10<sup>−6</sup> Ω·m — about 65 times copper — and stays stable while glowing hot, which is why heater elements are made of it.',
          'Beyond the conductors lies a chasm. Glass spans 10<sup>10</sup> to 10<sup>14</sup> Ω·m, rubber and dry wood similar magnitudes: roughly a hundred million million million million times the resistivity of copper. Nothing else in everyday physics spreads so far — which is why the same chapter that computes fractions of an ohm in house wiring also explains why you can hold a glass rod in a thunderstorm. The spread is not an accident: metals carry a sea of free electrons, insulators hold their electrons in bonds, and ρ simply counts how easily charge can be persuaded to move.'
        ]
      },
      {
        heading: 'Temperature stirs the pot',
        body: [
          'For a metal, heat the wire and the resistance rises: the lattice ions vibrate with larger amplitude about their sites, presenting a fuzzier obstacle course to the drifting electrons. Over ordinary ranges the effect is nearly linear, written R<sub>T</sub> = R<sub>0</sub>(1 + αΔT), with the temperature coefficient α ≈ 0.004 per °C for copper — a 100 °C rise adds about 40% to the resistance. This is measurable, budgeted for in real installations, and it is the physics behind the filament lamp’s curve in the previous topic.',
          'Materials outside the metal family misbehave in useful ways. In semiconductors and in the <strong>thermistors</strong> built from them, heating liberates additional charge carriers faster than scattering impedes them, so resistance <em>falls</em> with temperature — the opposite sign, and a much steeper curve, which Topic 9.15 turns into thermometer circuits. And below a critical temperature some materials lose all resistance entirely — superconductivity, in which ρ is not merely small but exactly zero, the gift that makes hospital MRI magnets possible.'
        ]
      },
      {
        heading: 'Measuring ρ: the laboratory determination',
        body: [
          'Because ρ is a material constant, one honest measurement of a known wire pins it down. Measure the length L with a metre rule; compute the area A from the wire’s diameter measured with a micrometer screw gauge, A = πd<sup>2</sup>/4 (a “0.5 mm<sup>2</sup>” wire has d ≈ 0.80 mm); measure the resistance R — with an ohmmeter, or better, by the bridge methods of Topic 9.13, which excel at small resistances. Then ρ = RA/L. Repeating at several lengths and plotting R against L gives a straight line of slope ρ/A — the graph shares out the errors that a single pair of readings would concentrate.',
          'The error budget deserves respect. Contact resistance at the terminals can swamp sub-ohm wires, so measure between firmly clamped points well inside the ends. The wire’s temperature is not under your control unless you make it so — carry current only briefly, or the I<sup>2</sup>R heating will inflate ρ as you watch. And real “copper” wire is alloyed and work-hardened enough that handbook values are targets, not guarantees. The lab below lets you vary material, length and gauge freely and watch how tightly R tracks ρL/A in either direction.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) Find the resistance of a 10 m copper wire of cross-section 0.50 mm² (ρ = 1.7 × 10⁻⁸ Ω·m). (b) The same wire is instead drawn from nichrome (ρ = 1.1 × 10⁻⁶ Ω·m) — find R. (c) A copper wire of the same length but 1.5 mm² cross-section — find R.',
      solution: [
        'Step 1 — convert: A = 0.50 mm<sup>2</sup> = 0.50 × 10<sup>−6</sup> m<sup>2</sup> = 5.0 × 10<sup>−7</sup> m<sup>2</sup>; L = 10 m.',
        'Step 2 — principle: R = ρL/A.',
        'Step 3 — (a): R = 1.7 × 10<sup>−8</sup> × 10/5.0 × 10<sup>−7</sup> = 1.7 × 10<sup>−7</sup>/5.0 × 10<sup>−7</sup> = 0.34 Ω.',
        'Step 4 — (b): R = 1.1 × 10<sup>−6</sup> × 10/5.0 × 10<sup>−7</sup> = 1.1 × 10<sup>−5</sup>/5.0 × 10<sup>−7</sup> = 22 Ω — about 65 times the copper value.',
        'Step 5 — (c): tripling the area divides the resistance by 3: R = 0.34/3 ≈ 0.11 Ω.',
        'Answer: 0.34 Ω; 22 Ω; 0.11 Ω. Checks: 22/0.34 ≈ 65 matches the ratio of resistivities (1.1 × 10<sup>−6</sup>/1.7 × 10<sup>−8</sup>), and the geometry rule (same material, same length, three times the area → one third the R) closes the books.'
      ]
    },
    keyPoints: [
      'Geometry law: <strong>R = ρL/A</strong> — resistance grows with length, shrinks with cross-sectional area.',
      'Resistivity ρ = RA/L is a material property in Ω·m: copper 1.7 × 10<sup>−8</sup>, nichrome 1.1 × 10<sup>−6</sup> (~65× copper), glass 10<sup>10</sup>–10<sup>14</sup>.',
      'Copper for delivery (negligible loss), nichrome for heating (high R and heat-stable), aluminium for overhead lines (light); ρ spans more than 20 orders of magnitude overall.',
      'Metals: resistance rises with temperature, R<sub>T</sub> = R<sub>0</sub>(1 + αΔT), α ≈ 0.004/°C for copper — the physics of the filament lamp’s curve.',
      'Semiconductors and thermistors reverse the sign: their resistance falls as temperature rises.',
      'Determining ρ: measure R, L and A = πd<sup>2</sup>/4, then ρ = RA/L; plot R against several lengths to share out errors; guard against contact resistance and self-heating.'
    ],
    misconceptions: [
      { wrong: 'A longer wire of the same material always has the same resistance.', right: 'Resistance scales with length: double the wire, double the R. Only the resistivity ρ is fixed by the material — R additionally depends on L and A, so “the resistance of copper” is not a meaningful phrase.' },
      { wrong: 'Thicker wire means more resistance because there is more metal to push through.', right: 'The opposite: a fatter wire gives the drifting electrons more parallel paths, and R = ρL/A falls as A rises. That is why high-current cable is thick — to keep resistance, and I²R heating, down.' },
      { wrong: 'Heating any material increases its resistance.', right: 'It increases resistance in metals, where more lattice vibration means more scattering. In semiconductors and thermistors, heating frees extra carriers and resistance falls — which is why those materials make useful temperature sensors rather than useful wires.' }
    ],
    checks: [
      {
        q: 'A wire’s length is doubled and its diameter is doubled. Its resistance becomes',
        options: ['unchanged', 'half of the original', 'double the original', 'one quarter of the original'],
        answer: 1,
        explain: 'Doubling L doubles R; doubling d quadruples A (A = πd<sup>2</sup>/4), which quarters R. Combined: 2 × 1/4 = 1/2 — half the original resistance.'
      },
      {
        q: 'Nichrome rather than copper is used for heating elements mainly because nichrome',
        options: ['has very low resistivity, so it carries current easily', 'has high resistivity and stays stable when glowing hot', 'is cheaper than copper', 'has resistance that falls as it heats'],
        answer: 1,
        explain: 'ρ ≈ 1.1 × 10<sup>−6</sup> Ω·m — about 65 times copper — turns electrical energy into heat efficiently in a short, compact element, and the alloy neither melts nor oxidises away at operating temperature.'
      },
      {
        q: 'When a metal wire is heated (not to destruction), its resistance',
        options: ['falls because electrons are freed', 'rises because lattice ions vibrate more and scatter electrons more', 'remains exactly constant', 'falls to zero'],
        answer: 1,
        explain: 'For metals the carrier count is already enormous and fixed; heating only increases the amplitude of lattice vibrations, obstructing the drift. R = R<sub>0</sub>(1 + αΔT) with positive α.'
      }
    ],
    faq: [
      { q: 'Why are power lines made of aluminium with a steel core?', a: 'Aluminium has only modestly higher resistivity than copper but weighs far less per metre, so for a given strength-to-resistance budget the lighter metal wins on towers. The steel core carries almost no current — it is there for tensile strength, supporting the aluminium strands that do the conducting.' },
      { q: 'What exactly is superconductivity?', a: 'Below a critical temperature, certain materials enter a state where lattice scattering switches off entirely and resistivity drops to exactly zero — current persists for years without a battery. Powerful MRI and particle-accelerator magnets use it; the engineering challenge is refrigeration to the critical temperature.' },
      { q: 'Does resistivity depend on the wire’s shape?', a: 'No — that is the whole point of the concept. Shape affects R through L and A; ρ isolates the material’s own contribution. Two copper wires of absurdly different dimensions share the same ρ, which is what lets tables of material properties be short.' }
    ]
  };

  /* 9.11 — Series & Parallel Combinations */
  N.content['series-parallel'] = {
    intro: [
      'Every circuit ever built, from a torch to a supercomputer, is woven from exactly two stitches. Connect components end to end in a single path and you have <strong>series</strong>: one road, no junctions, and whatever charge enters the first component must exit the last. Connect them between the same two nodes, offering alternative paths, and you have <strong>parallel</strong>: many roads between the same start and finish. There is no third stitch — only these two, nested and repeated, and the whole craft of circuit analysis is knowing what each stitch does to current, voltage and resistance.',
      'This topic derives the combination rules from nothing but charge and energy conservation, then applies them to reduce mixed networks step by step. It closes with the wiring of your own house — the most consequential piece of parallel design you live inside — and the reasons fuses and breakers sit in series on purpose. In the Series & Parallel Circuits Lab below you build either topology, watch the animated current split and merge, and read the full solution table of every element’s current, voltage and power.'
    ],
    sections: [
      {
        heading: 'Series: one road, shared current, divided voltage',
        body: [
          'In a series chain there are no junctions, so charge has nowhere to branch: the current leaving each element equals the current entering the next, and <strong>the same current I flows everywhere</strong>. What the elements share out is the supply’s energy. Crossing a resistor R, each coulomb spends IR volts, so the battery’s voltage divides into drops that sum to the total: V = IR<sub>1</sub> + IR<sub>2</sub> + IR<sub>3</sub> + …',
          'Factor out the common current and the drops add the same way the resistances do: <strong>R<sub>t</sub> = R<sub>1</sub> + R<sub>2</sub> + R<sub>3</sub> + …</strong> — the series total is the plain sum, always exceeding the largest member (adding a component in series always makes it harder for current to flow). Each element’s share of the voltage follows its share of the resistance: V<sub>1</sub> = V·R<sub>1</sub>/R<sub>t</sub>, the <em>voltage divider</em> rule. This is the arrangement of old-style fairy lights — and the reason one failed bulb darkened the whole chain, the break opening the only road.'
        ]
      },
      {
        heading: 'Parallel: shared voltage, divided current',
        body: [
          'Between the same two nodes, every branch sees the <em>same potential difference</em> V — the nodes do not care how many roads leave them. What divides is the current: at the junction, charge conservation (Kirchhoff’s preview) demands that the currents in the separate branches re-add to the total the battery supplies. Each branch takes I<sub>k</sub> = V/R<sub>k</sub> according to its own resistance, and the total is I = V/R<sub>1</sub> + V/R<sub>2</sub> + …',
          'Divide through by V and the parallel-combination rule appears: <strong>1/R<sub>t</sub> = 1/R<sub>1</sub> + 1/R<sub>2</sub> + 1/R<sub>3</sub> + …</strong> Because the reciprocals add, the total is always <em>smaller than the smallest branch</em> — every added branch is one more road, so the crowd flows more easily. Two equal resistors in parallel give exactly half each (two 10 Ω in parallel make 5 Ω); three make a third. It is conductance, 1/R, that adds — roads add, and resistance is the price of a road, not the road itself.'
        ]
      },
      {
        heading: 'Mixed networks: reduce and conquer',
        body: [
          'A real network mixes both stitches, and the method is always the same: identify a pure parallel block or a pure series run, replace it with its single equivalent, and repeat until one resistance faces the battery. Then walk back out: the total current sets the voltage across each block you created, and each block’s voltage sets the branch currents inside it. Every step uses only the two rules above — the skill is bookkeeping, not brilliance.',
          'The worked example below does a complete circuit of this kind: a parallel pair feeding a series resistor from a 12 V battery. Follow it once with pencil and paper, then run the same numbers in the lab’s solution table and watch each prediction land. The habit of checking — junction currents re-adding, loop voltages re-summing to the supply — is worth building now, because Kirchhoff’s rules in Topic 9.12 are nothing but these checks promoted to universal laws.'
        ]
      },
      {
        heading: 'Topology with consequences: the wiring of your house',
        body: [
          'Your household sockets are wired in <strong>parallel</strong>, and every consequence of that choice is familiar. Each appliance receives the full supply voltage (220 V in Pakistan and much of the world) and works independently — the kettle does not dim when you switch on a lamp. But parallel also means that every appliance switched on adds another road: total resistance falls, total current climbs, and too many roads at once would let the supply wiring dissipate dangerous I<sup>2</sup>R heat. That is why each circuit carries a fuse or breaker — a deliberately weak, series-placed link that opens the path when the total current exceeds its rating, protecting the walls, not the appliances.',
          'Series connections survive where their peculiar properties are wanted: chains of decorative lamps sharing one supply voltage, a switch in series with everything it controls, an ammeter in series because it must carry the very current it measures. The design lesson generalizes — <em>choose the topology for the behaviour you want</em>: parallel for independent, full-voltage operation; series for shared current, division of voltage, and the guarantee that one break stops everything.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 12 V battery of negligible internal resistance drives a network: two 10 Ω resistors in parallel, that block in series with a 7 Ω resistor. Find (a) the total resistance, (b) the battery current, (c) the voltage across the parallel block and across the 7 Ω resistor, (d) the current in each 10 Ω branch, and (e) the total power delivered.',
      solution: [
        'Step 1 — parallel block: 1/R<sub>p</sub> = 1/10 + 1/10 = 2/10, so R<sub>p</sub> = 5 Ω.',
        'Step 2 — (a) series sum: R<sub>t</sub> = 5 + 7 = 12 Ω.',
        'Step 3 — (b) battery current: I = V/R<sub>t</sub> = 12/12 = 1.0 A — the same 1.0 A through the battery, the 7 Ω, and the parallel block as a whole.',
        'Step 4 — (c) voltages: V<sub>p</sub> = IR<sub>p</sub> = 1.0 × 5 = 5 V; V<sub>7</sub> = 1.0 × 7 = 7 V. Check: 5 + 7 = 12 V — the loop rule.',
        'Step 5 — (d) branch currents: each 10 Ω branch sees the same 5 V, so I<sub>branch</sub> = 5/10 = 0.50 A each; 0.50 + 0.50 = 1.0 A — the junction rule.',
        'Step 6 — (e) power: P = VI = 12 × 1.0 = 12 W total, split as 5 W in the parallel block and 7 W in the series resistor.',
        'Answer: R<sub>t</sub> = 12 Ω; I = 1.0 A; 5 V and 7 V; 0.50 A per branch; 12 W. Every conservation law audited: currents re-add at the junction, voltages re-sum around the loop, and the power partitions consistently.'
      ]
    },
    keyPoints: [
      'Series: same current everywhere; voltages add; <strong>R<sub>t</sub> = R<sub>1</sub> + R<sub>2</sub> + …</strong>, always greater than the largest member.',
      'Voltage divider: V<sub>1</sub> = V·R<sub>1</sub>/R<sub>t</sub> — each series element takes its proportional share.',
      'Parallel: same voltage across every branch; currents add; <strong>1/R<sub>t</sub> = 1/R<sub>1</sub> + 1/R<sub>2</sub> + …</strong>, always smaller than the smallest branch.',
      'Two equal resistors in parallel give R/2 (two 10 Ω → 5 Ω); n equal resistors give R/n.',
      'Mixed networks: collapse pure blocks stepwise, then walk the currents and voltages back out — checks at every junction and loop.',
      'Houses wire sockets in parallel (full, independent 220 V; total R falls as appliances switch on, so fuses/breakers guard the current); switches and ammeters sit in series on purpose.'
    ],
    misconceptions: [
      { wrong: 'Adding any resistor to a circuit increases the total resistance.', right: 'True only in series. In parallel each new branch is another road: 1/R<sub>t</sub> grows, so R<sub>t</sub> falls, and the total stays below the smallest branch. Whether resistance rises depends entirely on which stitch you use.' },
      { wrong: 'Current is used up as it passes through each resistor in series.', right: 'Charge is conserved: the current leaving every series element equals the current entering it. What drops is the <em>voltage</em> — energy per coulomb — which the battery replenishes once per round trip.' },
      { wrong: 'In parallel, the biggest resistor carries the biggest current.', right: 'The opposite: each branch takes I = V/R with the same V, so the smallest resistance hogs the current. The lazy road with the least opposition carries the most traffic.' }
    ],
    checks: [
      {
        q: 'Two 10 Ω resistors connected in parallel are equivalent to a single',
        options: ['20 Ω resistor', '10 Ω resistor', '5 Ω resistor', '0.1 Ω resistor'],
        answer: 2,
        explain: '1/R<sub>t</sub> = 1/10 + 1/10 = 2/10, so R<sub>t</sub> = 10/2 = 5 Ω. Identical resistors in parallel divide by the count — and the total is always below the smallest branch.'
      },
      {
        q: 'In a series circuit, which quantity is the same through every element?',
        options: ['voltage', 'current', 'resistance', 'power'],
        answer: 1,
        explain: 'With no junctions, charge has nowhere to branch: the same current passes through each element in turn. Voltage, resistance-share and power generally differ from element to element.'
      },
      {
        q: 'You switch on a second appliance in a parallel household circuit. The total resistance of the house network',
        options: ['rises', 'falls', 'stays the same', 'becomes zero'],
        answer: 1,
        explain: 'Each appliance adds a parallel branch: recipocals add, so R<sub>t</sub> falls, total current rises — which is precisely why the circuit breaker stands guard over the total.'
      }
    ],
    faq: [
      { q: 'Why is one failed bulb enough to kill a whole series chain of decorative lights?', a: 'A series chain is one road; a broken filament opens that road and the current stops everywhere at once. Modern strings shunt each lamp with a small parallel link so the others survive — and the “one gone dark” symptom instantly tells you the wiring is series.' },
      { q: 'Can the parallel total ever be larger than one of the branches?', a: 'Never. Adding branches adds conductance (1/R), so the equivalent resistance can only decrease. Mathematically the smallest branch already contributes the largest reciprocal; every extra term pushes the sum of reciprocals — and hence the inverted total — further down.' },
      { q: 'Which connection should I use for a chain of identical lamps, and why?', a: 'It depends what you want to guarantee. Series shares one current among all lamps (they dim together if one is added) and a single break stops everything; parallel gives every lamp full voltage and independence. Illumination design almost always chooses parallel for those two reasons.' }
    ]
  };

  /* 9.12 — Kirchhoff’s Rules */
  N.content['kirchhoff'] = {
    intro: [
      'Series and parallel reduction can dismantle many circuits, but connect two batteries in different branches of the same network and the tidy recipes stall: no pure blocks remain, and no amount of redrawing helps. What is wanted is not a smarter trick but something more honest — conservation laws applied directly to the circuit. In 1845 a university student named Gustav Kirchhoff, still in his twenties, wrote down the two rules that do it, and they have carried every circuit analysis since.',
      'The rules are refreshingly unmysterious. The <strong>junction rule</strong> — currents in equal currents out — is charge conservation standing at a crossroads. The <strong>loop rule</strong> — potential changes summing to zero around any closed path — is energy conservation ensuring a coulomb cannot gain free energy by walking in a circle. This topic states both, fixes the sign conventions that trip beginners, and solves a full two-loop circuit in which one battery turns out to be <em>charging</em> rather than discharging. The Kirchhoff’s Rules Lab below runs the same network with live ammeters, so every sign you predict is put on trial.'
    ],
    sections: [
      {
        heading: 'The junction rule: charge conservation at a crossroads',
        body: [
          'At any junction (node) of a circuit, charge cannot pile up and cannot be created: whatever flows in must flow out in the same instant. The <strong>junction rule</strong> states it as an equation: <strong>ΣI<sub>in</sub> = ΣI<sub>out</sub></strong>. Three amperes entering along two wires and leaving along one means 3 A out, not 2.9 or 3.1 — the books balance exactly, always, at every junction, in every circuit ever built.',
          'The rule turns topology into equations. A circuit with j junctions supplies j − 1 independent junction equations (the last one is automatically implied by the others, since whatever charge the whole circuit gains from one junction it loses at another). Combined with loop equations to match the number of unknown currents, the system is always solvable in principle — the algebra may grow, but the physics never runs out of bookkeeping.'
        ]
      },
      {
        heading: 'The loop rule: energy conservation around a lap',
        body: [
          'Walk a closed lap of any circuit, adding up every potential change as you go. You return to your starting point — the same place, hence the same potential — so the changes must cancel: <strong>ΣΔV = 0</strong> around any closed loop. A coulomb that went round and arrived with net energy would be a perpetual-motion machine; nature declines the offer.',
          'The working form is a sign convention, learned once. Traverse a battery from its negative terminal to its positive: +E (a rise, the battery doing work on the charge). Traverse it the other way: −E. Traverse a resistor in the direction of its assumed current: −IR (a drop, energy delivered to the resistor); against the assumed current: +IR. The assumed directions are exactly that — <em>assumed</em>. Choose any directions you like, write the equations faithfully, and a negative answer simply reports that the actual flow is opposite to your guess. Nothing has gone wrong; the mathematics is correcting your assumptions for free.'
        ]
      },
      {
        heading: 'A two-loop circuit, solved from scratch',
        body: [
          'Consider the network of the worked example: two branches, each with a battery and a 1 Ω resistor, joined at a top and bottom node, with a 2 Ω resistor bridging the middle. Three unknown currents call for three equations: one junction equation at the top node, and two loop equations — one around the left window, one around the right. Solve the pair of simultaneous equations that remain, and the currents fall out: 4 A from the 10 V battery, 3 A down the middle resistor, and −1 A in the right branch.',
          'That minus sign is the circuit telling a story. The 10 V battery is pushing current <em>backwards</em> through the 5 V battery — the smaller EMF is being <strong>charged</strong>, absorbing 5 W of the 40 W the larger battery delivers, exactly as a car’s alternator recharges its battery while the engine runs. The power audit in the worked example closes the books to the watt, which is the professional’s way of knowing the solution is right before any meter confirms it.'
        ]
      },
      {
        heading: 'Meters, signs and the habits of honest checking',
        body: [
          'Kirchhoff analysis earns its keep at the workbench, where meters report on your algebra. An ammeter splices <em>in series</em> with the branch it measures — it must carry the current it reports, so its own resistance is made tiny. A voltmeter bridges <em>in parallel</em> across the element of interest — it must barely disturb the circuit, so its resistance is made enormous. A negative predicted current shows on the meter as a reading opposite to the meter’s marked polarity: label your assumed directions before you compute, and the comparison stays honest.',
          'Two limitations frame the method’s domain. The rules assume <em>lumped</em> circuit elements — resistances and EMFs concentrated at points, with connecting wires of negligible resistance — which is excellent for bench-scale DC circuits and hopeless for a transmission line hundreds of kilometres long, where the wires themselves are the circuit. And the rules as written describe steady currents; alternating and high-frequency circuits need the full Maxwell treatment. Within their kingdom, though, the two rules are not merely useful but complete: no DC circuit ever escapes them.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two branches meet at nodes A (top) and B (bottom). Left branch: battery E₁ = 10 V (positive terminal toward A) in series with R₁ = 1 Ω. Right branch: battery E₂ = 5 V (positive toward A) in series with R₂ = 1 Ω. Middle branch between A and B: R₃ = 2 Ω. Find all three branch currents.',
      solution: [
        'Step 1 — define currents: I₁ upward in the left branch (through E₁ from − to +), I₂ upward in the right branch, I₃ downward through R₃.',
        'Step 2 — junction rule at A: I₁ + I₂ = I₃.',
        'Step 3 — left loop (up through E₁, down through R₃): 10 − 1·I₁ − 2·I₃ = 0. With I₃ = I₁ + I₂: 3I₁ + 2I₂ = 10.',
        'Step 4 — right loop (up through E₂, down through R₃): 5 − 1·I₂ − 2·I₃ = 0 → 2I₁ + 3I₂ = 5.',
        'Step 5 — eliminate: multiply the first by 3 (9I₁ + 6I₂ = 30) and the second by 2 (4I₁ + 6I₂ = 10); subtract: 5I₁ = 20, so I₁ = 4 A.',
        'Step 6 — back-substitute: 2(4) + 3I₂ = 5 → I₂ = −1 A; then I₃ = 4 + (−1) = 3 A.',
        'Step 7 — interpret: I₂ is negative — one ampere actually flows down the right branch, through E₂ from + to −: the 5 V battery is being charged. Power audit: E₁ delivers 10 × 4 = 40 W; resistors take 4²(1) + 3²(2) + 1²(1) = 16 + 18 + 1 = 35 W; the remaining 5 W (5 V × 1 A) charges E₂. Books balance: 40 = 35 + 5.',
        'Answer: I₁ = 4 A up the left branch; I₂ = 1 A downward (E₂ charging); I₃ = 3 A down the middle. Verify both loops: 10 − 4 − 6 = 0 and 5 − (−1) − 6 = 0. ✓'
      ]
    },
    keyPoints: [
      'Junction rule: <strong>ΣI<sub>in</sub> = ΣI<sub>out</sub></strong> — charge conservation at every node; a circuit with j junctions gives j − 1 independent junction equations.',
      'Loop rule: <strong>ΣΔV = 0</strong> around any closed path — energy conservation; +E crossing a battery − to +, −IR crossing a resistor along the current.',
      'Assumed current directions are free choices: a negative result just means the flow is opposite to the guess — not an error.',
      'Solve strategy: label all branch currents, write junction equations, write one loop equation per window, solve simultaneously, audit with power.',
      'A battery with current forced through it backwards is being <em>charged</em> — it absorbs power (E × I) instead of delivering it.',
      'Ammeters go in series (near-zero resistance); voltmeters in parallel (near-infinite resistance); the rules assume lumped elements and steady currents.'
    ],
    misconceptions: [
      { wrong: 'A negative current means the calculation has gone wrong.', right: 'It means only that the actual flow is opposite to your arbitrarily chosen arrow. The magnitude and the corrected direction together are the full answer — one of the genuine strengths of the method.' },
      { wrong: 'The loop rule says the voltage across each element is zero.', right: 'It says the <em>sum</em> of potential changes around a complete lap is zero — rises and drops cancelling. Individual elements can carry any voltage; only the round trip is guaranteed to break even.' },
      { wrong: 'When two batteries face each other in a network, the bigger one always wins and the smaller one is just an obstacle.', right: 'The smaller battery is not an obstacle but a load being charged: current is pushed through it backwards, and it <em>absorbs</em> power (5 W in the worked example). The “winner” does work on the “loser” — the principle behind every battery charger.' }
    ],
    checks: [
      {
        q: 'The junction rule ΣI_in = ΣI_out is a direct statement of',
        options: ['energy conservation', 'charge conservation', 'Ohm’s law', 'momentum conservation'],
        answer: 1,
        explain: 'Charge cannot accumulate at a node: in each instant, what arrives must leave. Energy conservation appears separately, as the loop rule.'
      },
      {
        q: 'Walking a loop, you cross a resistor in the same direction as its assumed current. Its contribution to ΣΔV is',
        options: ['+IR', '−IR', '+E', 'zero'],
        answer: 1,
        explain: 'Current through a resistor always runs downhill in potential, so walking with the current means experiencing a drop: −IR. Walking against the assumed current would give +IR.'
      },
      {
        q: 'After solving, a branch current comes out negative. The correct reading is',
        options: ['the calculation is wrong, start again', 'the actual current flows opposite to the assumed direction', 'that branch carries no current', 'that branch violates charge conservation'],
        answer: 1,
        explain: 'Direction assumptions were arbitrary; the mathematics simply reports the truth with a sign. The magnitude is the answer’s size, and the arrow should be redrawn the other way.'
      }
    ],
    faq: [
      { q: 'How do I choose the loop directions and current arrows?', a: 'Any way you like — the answer is the same whatever you choose. Practical habit: guess current directions by inspecting the largest EMF, and walk each loop clockwise. Wrong guesses cost you nothing beyond a few minus signs that correct themselves in the algebra.' },
      { q: 'Why j − 1 junction equations and not j?', a: 'The last junction’s equation is the sum of the others with signs reversed — it carries no new information. Writing it anyway is harmless but marks you as counting equations without checking independence.' },
      { q: 'When do Kirchhoff’s rules actually fail?', a: 'When the circuit stops being “lumped and steady”: transmission-scale lines where the wires’ own resistance and inductance matter, and rapidly varying currents where fields take time to propagate. Those regimes need the full Maxwell equations — Kirchhoff’s rules are their tidy, low-frequency shadow.' }
    ]
  };

  /* 9.13 — The Wheatstone Bridge */
  N.content['wheatstone'] = {
    intro: [
      'Suppose you must measure a resistance to four significant figures. The direct route — apply a voltage, read the current, divide — inherits the errors of two meters, and each meter is only good to a percent or so. The engineers of the nineteenth century faced this constantly, and their answer was characteristically sly: do not measure the resistance at all. Instead arrange four resistors so that, at one special setting, a sensitive needle sits perfectly still — and compute the unknown from the <em>ratio</em> of three known resistances. No meter calibration enters the answer.',
      'That arrangement is the <strong>Wheatstone bridge</strong>, and the still needle is a galvanometer reading exactly zero. This topic derives the balance condition P/Q = R/S, shows why the null survives changes in battery voltage, builds the practical <strong>meter bridge</strong> that replaces two resistors with a stretched wire, and weighs the method’s sensitivity against its limits. In the Wheatstone Bridge Lab below you hunt the balance point yourself, sliding the unknown until the galvanometer settles, and read your four-figure answer off the null.'
    ],
    sections: [
      {
        heading: 'The circuit: two potential dividers racing',
        body: [
          'The bridge is a diamond of four resistors. Across the top and bottom points goes a battery; across the left and right points goes the galvanometer. The left pair of arms, P above Q, forms one potential divider; the right pair, R above S, forms another. Both dividers are fed by the same battery, and each taps off some fraction of the supply voltage to present at the galvanometer’s terminals. The galvanometer, a current detector of extreme sensitivity, reports on the <em>difference</em> between the two taps.',
          'Think of it as two racing teams delivering voltage to a judge. If the dividers are matched — each tapping the same fraction — the two galvanometer terminals sit at the same potential, no current flows through the judge, and the needle does not move. That silence, the <strong>null</strong> or balance, is the signal we hunt: not a reading to be interpolated, but an absence so sharp that the eye can place it to a fraction of a millimetre.'
        ]
      },
      {
        heading: 'Balance, and why P/Q = R/S',
        body: [
          'At balance no current flows through the galvanometer, which means its two terminals are at the <em>same potential</em>. Then the same current I<sub>1</sub> flows through P and Q in series, and the same current I<sub>2</sub> flows through R and S. Matching potentials across each divider: the drop through P equals the drop through R (both connect the top rail to the galvanometer node), so I<sub>1</sub>P = I<sub>2</sub>R; and the drop through Q equals the drop through S, so I<sub>1</sub>Q = I<sub>2</sub>S.',
          'Divide the two equations and the currents cancel, leaving the <strong>balance condition</strong>: <strong>P/Q = R/S</strong>. Solve for the unknown, say S in the fourth arm, and <strong>S = QR/P</strong> — a ratio of three known resistances, with no battery voltage, no ammeter and no voltmeter anywhere in the answer. That is the whole secret of the bridge’s accuracy: the quantities that limit meter-based measurements have been designed out of the result entirely. Change the battery, run it half-drained, use a different one — the balance point does not move.'
        ]
      },
      {
        heading: 'The meter bridge: wire instead of resistors',
        body: [
          'The laboratory workhorse form replaces the two ratio arms with a single uniform wire one metre long, stretched along a calibrated scale, with a sliding contact — the <em>jockey</em> — tapped along it. A known resistor R occupies the left gap of the bridge, the unknown S the right; the wire’s two portions, of lengths l and (100 − l) centimetres, play the roles of P and Q. Because a uniform wire’s resistance is proportional to length, the balance condition becomes <strong>R/S = l/(100 − l)</strong>, and the unknown follows from a length measurement — the one quantity a metre scale delivers superbly.',
          'Technique matters at this level of precision. Tap the jockey briefly rather than dragging it (dragging wears the wire unevenly and destroys the proportionality); keep the connecting leads thick and their contacts clean (stray resistance in the gaps sits in series with the unknowns); and approach the null from both sides, bracketing it. Notice that the balance is sharpest near the middle of the wire, which is why the known R is chosen close to the expected S — a point the lab below makes vivid when you try to balance with a badly chosen known.'
        ]
      },
      {
        heading: 'Sensitivity, merits and limits',
        body: [
          'Why is the bridge <em>accurate</em>? Because at balance the answer is a pure ratio of like quantities — resistance divided by resistance — so systematic errors common to all arms cancel, and the null itself needs no calibration. Why is it <em>sensitive</em>? Because the galvanometer detects microamp currents, far below anything an ordinary ammeter resolves, and near balance a tiny resistance change produces a healthy deflection: shifting the worked example’s unknown by 1% moves the null point by about 3 mm on the wire — plainly visible. Best sensitivity comes with all four arms of similar magnitude.',
          'The limits are equally worth knowing. The four arms drift with temperature (and with the self-heating of the bridge current), so precision work swaps currents quickly and uses low-power operation. Junctions of dissimilar metals generate small thermoelectric EMFs that masquerade as imbalance; reversing the battery and averaging cancels them. And the plain bridge suits only moderate resistances — very large ones starve the galvanometer, very small ones drown in contact resistance, and both extremes call for modified bridges. Within its range, though, it remains the reference method: simple, battery-independent, and accurate to four figures from a wire and a rule.'
        ]
      }
    ],
    workedExample: {
      problem: 'In a meter bridge, a known resistor R = 6.0 Ω occupies the left gap and an unknown resistor S the right gap. The bridge balances when the jockey taps at l = 40.0 cm from the left end. (a) Find S. (b) As a separate check on the box form of the bridge: with arms P = 10 Ω, Q = 100 Ω and R = 25 Ω, what unknown S balances the bridge? (c) By roughly how much does the null point move if S is 1% larger than the value found in (a)?',
      solution: [
        'Step 1 — principle (a): meter-bridge balance, R/S = l/(100 − l), the gaps mirroring the wire lengths on their side.',
        'Step 2 — substitution (a): R/S = 40.0/60.0 = 2/3, so S = R × 60/40 = 6.0 × 1.5 = 9.0 Ω.',
        'Step 3 — (b) principle: box-bridge balance requires P/Q = R/S, i.e. S = QR/P.',
        'Step 4 — substitution (b): S = 100 × 25/10 = 250 Ω. Verify: P/Q = 10/100 = 0.10 and R/S = 25/250 = 0.10 — equal, so the bridge balances.',
        'Step 5 — (c) sensitivity: with S = 9.09 Ω (1% up), R/S = 6.0/9.09 = 0.660, so l/(100 − l) = 0.660 gives l = 39.7 cm.',
        'Answer: S = 9.0 Ω; S = 250 Ω; and a 1% change in S shifts the null by about 0.3 cm — 3 mm, easily located on a metre scale. That visible shift from an invisible resistance change is exactly how the bridge buys its fourth significant figure.'
      ]
    },
    keyPoints: [
      'The bridge is two potential dividers (arms P, Q and R, S) compared by a galvanometer across their taps.',
      'Balance condition: <strong>P/Q = R/S</strong>, derived by equating the two divider taps; unknown <strong>S = QR/P</strong>.',
      'At balance the galvanometer reads zero because its terminals sit at the same potential — not because it is disconnected.',
      'The balance condition contains no battery voltage or meter calibration: ratios of resistances (or lengths) carry the whole answer.',
      'Meter bridge: a uniform 1 m wire replaces the ratio arms; <strong>R/S = l/(100 − l)</strong>, with the jockey tapped, never dragged.',
      'Most sensitive when all four arms are of similar magnitude; limited by temperature drift, thermoelectric EMFs, and unsuitability for very large or very small resistances.'
    ],
    misconceptions: [
      { wrong: 'The galvanometer reads zero at balance because no current flows anywhere in the bridge.', right: 'Current flows freely through both divider arms the whole time. Only the <em>bridging</em> current through the galvanometer is zero, because its two terminals happen to sit at the same potential.' },
      { wrong: 'A weaker battery shifts the balance point.', right: 'The balance condition P/Q = R/S contains no battery term. A weaker battery delivers less current through the arms but in the same proportions, so the null — and the resistance computed from it — does not move. The battery must merely be alive enough to deflect the galvanometer off balance.' },
      { wrong: 'The bridge measures resistance more accurately because its resistors are more expensive.', right: 'It measures accurately because the answer is a pure ratio of like quantities, immune to meter calibration and battery state. The accuracy lives in the method — the null — not in the price of the parts.' }
    ],
    checks: [
      {
        q: 'At balance, the galvanometer current is zero because',
        options: ['the battery has been disconnected', 'both galvanometer terminals are at the same potential', 'the galvanometer has infinite resistance', 'the four arms carry no current'],
        answer: 1,
        explain: 'Each divider taps the same fraction of the supply, so the two nodes joined by the galvanometer sit at identical potential — no potential difference, no current, still needle. The arms themselves conduct normally.'
      },
      {
        q: 'A balanced Wheatstone bridge has P = 10 Ω, Q = 20 Ω and R = 30 Ω. The unknown S is',
        options: ['15 Ω', '60 Ω', '45 Ω', '90 Ω'],
        answer: 1,
        explain: 'S = QR/P = 20 × 30/10 = 60 Ω. Check the ratios: P/Q = 0.5 and R/S = 30/60 = 0.5 — matched, so the bridge balances.'
      },
      {
        q: 'The balance condition of a Wheatstone bridge is independent of',
        options: ['the EMF of the driving battery', 'the values of the four resistive arms', 'the temperature of the arms', 'the position of the galvanometer'],
        answer: 0,
        explain: 'The battery sets how much current circulates, but both dividers scale together, so the balance ratios — and the resistance computed from them — are untouched by the battery’s EMF.'
      }
    ],
    faq: [
      { q: 'Why is the null method more trustworthy than reading a meter?', a: 'A meter reading must be calibrated, and its errors enter your answer directly. A null is an absence: you need only know that the galvanometer is sensitive, not what it would read off balance. The measured quantity then comes from ratios of similar things, where systematic errors cancel.' },
      { q: 'What is the jockey, and why tap instead of slide?', a: 'The jockey is the knife-edge contact that selects a point on the meter-bridge wire. Tapping protects the wire: sliding abrades it, making its resistance per centimetre uneven — and the whole method stands on the wire being uniform, since length stands in for resistance.' },
      { q: 'Where does the modern world still use bridge circuits?', a: 'Everywhere a resistance is a sensor: strain gauges on bridges and aircraft (a Wheatstone bridge with tiny resistance changes), platinum resistance thermometers, and load cells in every digital scale. The bridge converts a small resistance change into a clean voltage difference — the null principle working in reverse.' }
    ]
  };

  /* 9.14 — The Potentiometer */
  N.content['potentiometer'] = {
    intro: [
      'Ask a voltmeter for a battery’s EMF and it will lie to you — politely, and by a calculable amount. The voltmeter must draw a little current to work at all, and that current pushes through the battery’s internal resistance, so the meter reads the terminal voltage, somewhat below the true EMF. For a fresh battery the error is small; for precision work it is fatal. What is wanted is a way to compare potentials without drawing any current whatsoever.',
      'The <strong>potentiometer</strong> delivers exactly that. A driving battery pushes a steady current through a long uniform wire, painting a known gradient of potential along it; the unknown cell is connected in opposition, and a sliding contact is moved until a galvanometer falls silent. At that <strong>null point</strong> the wire’s drop over the tapped length exactly equals the cell’s EMF, and since no current flows, the internal resistance never enters. Comparing two cells this way reduces to comparing two lengths. The Potentiometer Lab below hands you the driver wire, the jockey and the null hunt, with a two-cell comparison mode to finish.'
    ],
    sections: [
      {
        heading: 'The instrument: a voltage ruler made of wire',
        body: [
          'The heart of the potentiometer is simplicity itself: a uniform resistance wire of length L (commonly a metre) driven by a cell of EMF greater than anything to be measured. The steady current deposits a total potential difference along the wire, and because the wire is uniform, that drop is spread evenly — so the potential falls linearly from one end to the other. The <strong>potential gradient</strong> along the wire is k = V<sub>driver</sub>/L, in volts per metre, and a point l metres from the low end sits at potential kl. The wire is, in effect, a ruler that measures voltage in centimetres.',
          'A sliding contact — the jockey — taps any point of this ruler, and a sensitive galvanometer connects the tap to the cell under test, arranged so that the cell opposes the wire’s potential. The reading strategy is unique to this instrument: you do not read the galvanometer, you <em>silence</em> it. Slide the jockey until the needle rests at zero and record the length. That length, times the gradient, is the EMF of the cell — obtained while the cell delivers no current at all.'
        ]
      },
      {
        heading: 'Comparing EMFs: E₁/E₂ = l₁/l₂',
        body: [
          'Why does the null work? With the cell connected against the wire, the galvanometer sees the difference between the wire’s local potential and the cell’s EMF. On one part of the wire the difference drives current one way; further along, the other way. At exactly one length — the balance length l — the two potentials match, the difference vanishes, and the galvanometer rests: <strong>E = kl</strong>, where k is the gradient. The driver battery must simply have EMF larger than any cell measured, so that a matching point exists somewhere along the wire.',
          'Now compare two cells on the same wire, one after another, finding balance lengths l<sub>1</sub> and l<sub>2</sub>. Each balance says E<sub>1</sub> = kl<sub>1</sub> and E<sub>2</sub> = kl<sub>2</sub>, and dividing eliminates the gradient entirely: <strong>E<sub>1</sub>/E<sub>2</sub> = l<sub>1</sub>/l<sub>2</sub></strong>. The ratio of two EMFs is just the ratio of two lengths measured on the same scale — no calibration of the wire, no knowledge of the driver voltage, no meter reading beyond the needle’s silence. If one cell is a standard of known EMF, the other follows absolutely. This is measurement reduced almost to geometry.'
        ]
      },
      {
        heading: 'Why null beats the voltmeter',
        body: [
          'A voltmeter across a cell of EMF E and internal resistance r draws current I and therefore reads V = E − Ir: the terminal voltage, always below the EMF, by an amount that depends on both r and the meter’s own resistance. A good voltmeter makes the error small; no voltmeter makes it zero. The potentiometer at balance draws <em>no current from the cell under test</em> — Ir is exactly zero — so it reads the true EMF. This is the general power of <strong>null methods</strong>: the instrument that compares without consuming is invisible to the circuit it measures.',
          'The same instrument measures internal resistance, by deliberately abandoning the null. Connect a known resistance R across the cell, so it now delivers current I = E/(R + r); its terminal voltage V = ER/(R + r) is below E, and the potentiometer finds a new, shorter balance length l<sub>2</sub> proportional to V. From the two balance lengths, r follows — the derivation sits in the worked example, and the laboratory lets you take both readings on the same wire before computing r.'
        ]
      },
      {
        heading: 'Uses, refinements and honest limits',
        body: [
          'Historically the potentiometer was the precision voltage instrument of the physical laboratory: standard cells were intercompared, thermocouple EMFs charted, and ammeters calibrated through known shunts — all by length ratio. The same word names its descendant, the rotary or slide potentiometer in every audio amplifier: a resistive track and a wiper tapping a variable fraction of a voltage — the <em>potential divider</em> of Topic 9.15, working not at null but as an adjustable tap. The family resemblance is the wire; the difference is the job.',
          'The method’s limits are the mirror of its assumptions. The wire must be uniform and its temperature steady, or the gradient k varies along the length (in careful work the wire is calibrated or the current standardized against a standard cell). The driver cell must hold its EMF constant during the comparison — drift between the two balance readings goes straight into the ratio. Sensitivity grows with wire length, one reason ten-wire potentiometers existed. And the galvanometer must be genuinely sensitive, since the whole authority of the measurement rests on its silence. Given those, a metre of wire outclasses a panel voltmeter by two significant figures.'
        ]
      }
    ],
    workedExample: {
      problem: 'A potentiometer wire is 100 cm long. A standard cell of EMF 1.5 V gives a null at l₁ = 60.0 cm. (a) Find the potential gradient along the wire. (b) An unknown cell balances at l₂ = 84.0 cm — find its EMF. (c) A 5.0 Ω resistor is now connected across the unknown cell, and the null point moves to 70.0 cm. Find the internal resistance of the cell.',
      solution: [
        'Step 1 — (a) principle: gradient k = E<sub>standard</sub>/l<sub>standard</sub>.',
        'Step 2 — (a) substitution: k = 1.5/0.600 = 2.5 V/m (that is, 0.025 V per cm).',
        'Step 3 — (b): E = kl = 2.5 × 0.840 = 2.1 V.',
        'Step 4 — (c) loaded: the terminal voltage now appears at the shorter null: V = 2.5 × 0.700 = 1.75 V.',
        'Step 5 — (c) principle: V = ER/(R + r), so r = R(E − V)/V.',
        'Step 6 — (c) substitution: r = 5.0 × (2.1 − 1.75)/1.75 = 5.0 × 0.35/1.75 = 1.0 Ω.',
        'Step 7 — cross-checks: load current I = V/R = 1.75/5.0 = 0.35 A, and E − Ir = 2.1 − 0.35 × 1.0 = 1.75 V = the measured terminal voltage. Length rule: r = R(l₁ − l₂)/l₂ = 5.0 × (84 − 70)/70 = 1.0 Ω. ✓',
        'Answer: k = 2.5 V/m; E = 2.1 V; r = 1.0 Ω — reached by three independent routes that agree exactly.'
      ]
    },
    keyPoints: [
      'A potentiometer is a uniform wire carrying a steady current: potential falls linearly along it, gradient <strong>k = V<sub>driver</sub>/L</strong> volts per metre.',
      'At the null point the wire’s drop over length l equals the cell’s EMF while <em>zero current</em> flows: <strong>E = kl</strong>.',
      'Comparing two cells on one wire: <strong>E₁/E₂ = l₁/l₂</strong> — the gradient cancels, leaving a pure ratio of lengths.',
      'Null method advantage: no current drawn from the cell under test, so its internal resistance never distorts the reading — the true EMF, unlike any voltmeter’s terminal-voltage reading.',
      'Internal resistance by loading: with a known R across the cell, <strong>r = R(l₁ − l₂)/l₂</strong>, where l₁ is the open-circuit null and l₂ the loaded null.',
      'Requirements: uniform wire, steady driver EMF, sensitive galvanometer, and a driver EMF exceeding the largest cell to be measured.'
    ],
    misconceptions: [
      { wrong: 'A voltmeter connected across a battery reads its EMF.', right: 'It reads the terminal voltage E − Ir, reduced by whatever current the meter itself draws through the battery’s internal resistance. Only a null instrument, drawing zero current, reveals the true EMF.' },
      { wrong: 'The potentiometer works by passing current through the cell being measured.', right: 'The opposite — the cell is connected in opposition, and the contact is moved until the two potentials cancel exactly. At the null the cell delivers no current at all; that is the entire source of the method’s accuracy.' },
      { wrong: 'The driver battery’s voltage must be known precisely for the ratio method.', right: 'It must only be steady and larger than the cells measured. In E₁/E₂ = l₁/l₂ the gradient cancels: the driver could be any healthy voltage, and the length ratio is unaffected.' }
    ],
    checks: [
      {
        q: 'At the null point of a potentiometer, the current through the cell under test is',
        options: ['at its maximum', 'zero', 'equal to the driver current', 'half the driver current'],
        answer: 1,
        explain: 'The cell’s EMF is exactly matched by the potential tapped from the wire, so there is no potential difference to drive current through the galvanometer branch — the cell rests, delivering nothing.'
      },
      {
        q: 'Two cells give null points at 45 cm and 60 cm on the same potentiometer wire. The ratio of their EMFs, E₁/E₂, is',
        options: ['45/60 = 0.75', '60/45 = 1.33', 'impossible to find without knowing the driver voltage', '105'],
        answer: 0,
        explain: 'Each EMF equals the same gradient times its balance length, so E₁/E₂ = l₁/l₂ = 45/60 = 0.75. The gradient — and the driver voltage inside it — cancels in the ratio.'
      },
      {
        q: 'The potentiometer measures a cell’s true EMF while a voltmeter cannot, because the potentiometer',
        options: ['is more expensive and better shielded', 'draws no current from the cell at balance, so no internal drop occurs', 'uses a longer wire, which averages out errors', 'compensates by adding the internal resistance back'],
        answer: 1,
        explain: 'With zero current, the term Ir in the terminal voltage V = E − Ir vanishes, and the measured voltage equals the EMF exactly. The voltmeter must draw current to deflect at all, so it always reads low.'
      }
    ],
    faq: [
      { q: 'Why must the driver cell’s EMF exceed the EMF of any cell being measured?', a: 'The null requires a point on the wire whose potential matches the cell. The wire spans potentials from zero up to the driver EMF; a cell larger than that would have no matching point anywhere along it — the galvanometer would never fall silent, no matter how far the jockey travels.' },
      { q: 'Is the volume knob on an amplifier really the same device?', a: 'It is the same geometry — a resistive track with a sliding tap selecting a fraction of a voltage — but used as a live divider rather than at null. The lesson-topic potentiometer compares EMFs by cancelling them; the audio potentiometer produces an adjustable output. Same wire, different philosophy.' },
      { q: 'Why is the potentiometer’s null sharper near the middle of the wire?', a: 'Deflection per centimetre of jockey movement depends on the gradient k and the circuit’s sensitivity; with a uniform wire k is constant, but the galvanometer responds most cleanly when the balance lands well inside the wire, away from end effects and contact-resistance quirks at the terminals. Practical guidance: choose the driver EMF so balances fall in the middle half of the wire.' }
    ]
  };

  /* 9.15 — Thermistors, LDRs & Non-Ohmic Components */
  N.content['thermistor-ldr'] = {
    intro: [
      'Your phone dims its screen in sunlight and brightens it in the dark. A streetlight switches itself on at dusk without anyone touching it. An oven holds 180 °C to within a few degrees, and a fire alarm screams the instant a room grows too hot. None of these machines has senses — each has, instead, a component whose <em>resistance</em> listens to the world: falling when the temperature climbs, or when light arrives, and rising when either departs. Electronics turns those resistance changes into decisions, and the bridge between the two is one humble circuit you are about to master.',
      'This topic introduces the two classic sensing components — the <strong>NTC thermistor</strong> (resistance falls as temperature rises) and the <strong>LDR</strong> (resistance falls as light intensity rises) — and the <strong>potential divider</strong> that converts their resistance into a voltage any circuit can read. It closes the family album of non-ohmic components begun in Topic 9.9. In the Thermistor & LDR Lab below you heat, cool, light and shade the sensors on a virtual bench, trace their R–T and R–lux curves, and wire them into a working divider.'
    ],
    sections: [
      {
        heading: 'The thermistor: resistance that falls as it warms',
        body: [
          'A thermistor is a semiconductor resistor deliberately built so that temperature dominates its behaviour. In the common <strong>NTC</strong> (negative temperature coefficient) type, heating the material liberates additional charge carriers — electrons promoted across the semiconductor’s small energy gap — far faster than the extra lattice vibration scatters them. The carrier flood wins, and resistance falls <em>steeply</em>: a typical bead thermistor might run tens of kilohms in cool air and a fraction of that when warm. Contrast this with a metal (Topic 9.10), where carrier count is fixed and heating only adds scattering — the two curves have opposite signs, and the difference is the signature of the carrier mechanism.',
          'The R–T curve is not a line: it falls steeply at first, then more gently — a fast-changing, non-linear relationship that is a feature for sensing. Around any chosen operating temperature, a small change in temperature produces a large change in resistance, which is precisely what a thermometer circuit wants. (There exist PTC thermistors too, whose resistance rises near a sharp threshold; they guard motors and degauss television screens. The sensing logic below works for either, with the sign of the response flipped.)'
        ]
      },
      {
        heading: 'The LDR: resistance that falls with light',
        body: [
          'The <strong>light-dependent resistor</strong> is the thermistor’s twin in philosophy: a semiconductor (typically cadmium sulfide) whose absorbed photons promote electrons into conduction. Darkness leaves few carriers, and a dark LDR reads hundreds of kilohms — effectively an insulator. Bright illumination floods the film with carriers and drags the resistance down to a few hundred ohms. Between the extremes, the resistance tracks light intensity smoothly over several decades, which is exactly the dynamic range an automatic lamp or an exposure meter needs.',
          'Two practical quirks matter in real designs. The LDR responds with a lag — tens of milliseconds for a CdS cell, since carriers must be freed and then recombined — fast enough for dusk but useless for measuring a strobe. And it is most sensitive in a band around visible green-yellow light, chosen by its chemistry; matched filters widen its reach. As a circuit element it is otherwise a plain resistor at any fixed light level — the non-ohmic behaviour is against <em>illumination</em>, not against voltage.'
        ]
      },
      {
        heading: 'The potential divider: turning R into V',
        body: [
          'A microcontroller or comparator cannot read resistance directly — it reads voltage. The conversion circuit is the <strong>potential divider</strong>: the sensor in one arm, a fixed resistor in the other, the pair across a supply, and the output tapped between them. By the voltage-divider rule (Topic 9.11’s series split, applied here), <strong>V<sub>out</sub> = V·R<sub>2</sub>/(R<sub>1</sub> + R<sub>2</sub>)</strong>, where R<sub>2</sub> is the lower arm. As the sensor’s resistance swings, the fraction of the supply delivered at the tap swings with it — resistance has become a readable voltage.',
          'Design has one honest decision: where to put the sensor. With an NTC thermistor in the <em>upper</em> arm and a fixed resistor below, warming (thermistor falling) <em>raises</em> V<sub>out</sub>; swap the positions and warming lowers it — the same sensor, opposite logic. And the fixed resistor’s value sets the sensitivity: the output swings fastest when it is chosen near the sensor’s resistance at the temperature (or light level) you care about, so the divider works around its steepest point. The worked example runs both sensor types through both regimes; the lab below lets you heat and illuminate each and watch the tap voltage respond.'
        ]
      },
      {
        heading: 'The component zoo, catalogued',
        body: [
          'The chapter’s non-ohmic family now assembles for a group portrait. The <strong>filament lamp</strong>: R rises as the current heats it — V–I curve flattening. The <strong>diode</strong>: conducts forward above ~0.7 V, blocks reverse — a one-way valve. The <strong>NTC thermistor</strong>: R falls with temperature — steeply, non-linearly. The <strong>LDR</strong>: R falls with light intensity — over decades of range. Beside them, the plain resistor sits as the reference case, V = IR, a straight line. The skill being built is reading a V–I (or R–T, or R–lux) curve and naming the component and the mechanism behind its shape.',
          'Applications tie the physics to daily life. A thermistor plus divider plus comparator is a thermostat, a fire alarm’s heat sensor, a battery charger’s temperature guard, the ink-temperature monitor in a photo printer. An LDR plus the same skeleton is a streetlight at dusk, a phone’s auto-brightness, a count-the-beam school gate. The limitations are the honest small print: the sensor’s own current heats it (keep divider current small, or the thermistor reads its own warmth), responses lag by milliseconds to seconds, curves are non-linear and may need calibration or lookup tables, and CdS LDRs face environmental restrictions in new designs. None of this dulls the idea: a resistance that listens, and a divider that speaks for it.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 9.0 V supply drives a divider: an NTC thermistor in the upper arm and a fixed 4.0 kΩ resistor in the lower arm, with V_out measured across the fixed resistor. At 20 °C the thermistor reads 8.0 kΩ; when warmed it falls to 2.0 kΩ. (a) Find V_out at 20 °C. (b) Find V_out when warm. (c) The thermistor is replaced by an LDR (2.0 kΩ in bright light, 100 kΩ in darkness) with the same 4.0 kΩ lower resistor. Find V_out in bright light and in darkness.',
      solution: [
        'Step 1 — principle: potential divider, V<sub>out</sub> = V·R<sub>2</sub>/(R<sub>1</sub> + R<sub>2</sub>) with R<sub>2</sub> = 4.0 kΩ the lower arm.',
        'Step 2 — (a) at 20 °C: V<sub>out</sub> = 9.0 × 4.0/(8.0 + 4.0) = 36/12 = 3.0 V.',
        'Step 3 — (b) warm: V<sub>out</sub> = 9.0 × 4.0/(2.0 + 4.0) = 36/6.0 = 6.0 V — the output climbs as the thermistor warms.',
        'Step 4 — (c) LDR bright: V<sub>out</sub> = 9.0 × 4.0/(2.0 + 4.0) = 6.0 V.',
        'Step 5 — (c) LDR dark: V<sub>out</sub> = 9.0 × 4.0/(100 + 4.0) = 36/104 = 0.35 V.',
        'Answer: 3.0 V → 6.0 V as temperature rises; the LDR delivers 6.0 V in bright light and 0.35 V in darkness. A 17-fold voltage swing from a 50-fold resistance swing — more than enough for any comparator to distinguish day from night, which is the whole art of sensor electronics.'
      ]
    },
    keyPoints: [
      'NTC thermistor: resistance <strong>falls</strong> as temperature rises — heat liberates carriers faster than scattering impedes them; steep, non-linear R–T curve.',
      'Metals are the opposite (R rises with T): the sign of the response reveals the carrier mechanism.',
      'LDR: resistance <strong>falls</strong> as light intensity rises — photons promote carriers; hundreds of kΩ dark, a few hundred Ω bright, response lagging tens of milliseconds.',
      'Potential divider: <strong>V<sub>out</sub> = V·R<sub>2</sub>/(R<sub>1</sub> + R<sub>2</sub>)</strong> with the sensor in one arm — the circuit that converts resistance into readable voltage.',
      'Sensor position sets the logic: thermistor on top → warming raises V<sub>out</sub>; on the bottom it lowers it. Choose the fixed resistor near the sensor’s mid-range for maximum sensitivity.',
      'Family album of non-ohmics: lamp (R rises hot), diode (one-way), thermistor (R falls hot), LDR (R falls with light) — read the curve, name the mechanism.'
    ],
    misconceptions: [
      { wrong: 'A thermistor works like a metal wire, whose resistance also changes with temperature.', right: 'The signs are opposite. In a metal, heating adds scattering to a fixed carrier population and R rises; in an NTC thermistor, heating liberates new carriers and R falls steeply. Same stimulus, different machinery, opposite response.' },
      { wrong: 'The divider’s output voltage is taken across the sensor.', right: 'The output is taken across whichever arm you choose — and the choice sets the direction of the response. In the worked example the 4.0 kΩ fixed resistor is the lower arm, so warming the upper thermistor raises V<sub>out</sub>; tapping the thermistor instead would invert the signal.' },
      { wrong: 'A dark LDR conducts better because there is nothing to interfere with the current.', right: 'The opposite: light, not darkness, frees carriers in an LDR. In the dark the film has almost no free charge and reads hundreds of kilohms; illumination is what makes it conduct.' }
    ],
    checks: [
      {
        q: 'An NTC thermistor is heated from 20 °C to 60 °C. Its resistance',
        options: ['rises steadily', 'falls steeply', 'remains constant', 'first rises, then falls'],
        answer: 1,
        explain: 'Heat promotes more carriers across the semiconductor gap faster than extra scattering impedes them, so resistance falls — steeply and non-linearly, which is what makes the device a good sensor.'
      },
      {
        q: 'A divider runs from 9 V with a 6 kΩ sensor in the upper arm and a 3 kΩ fixed resistor below. V_out across the fixed resistor is',
        options: ['6 V', '4.5 V', '3 V', '1.5 V'],
        answer: 2,
        explain: 'V<sub>out</sub> = 9 × 3/(6 + 3) = 27/9 = 3 V — one third of the supply, matching the fixed resistor’s one-third share of the total series resistance.'
      },
      {
        q: 'In darkness, the resistance of a typical LDR is',
        options: ['very low', 'very high — hundreds of kilohms', 'exactly equal to its bright value', 'zero'],
        answer: 1,
        explain: 'With no photons to promote carriers, the semiconductor film has almost no free charge: a dark LDR reads hundreds of kilohms, dropping to a few hundred ohms only when brightly lit.'
      }
    ],
    faq: [
      { q: 'Why does a thermistor “read its own temperature” if you push too much current through it?', a: 'The divider current dissipates I²R in the sensor itself, warming it above the surroundings it is meant to measure — self-heating. Designers keep the divider current small and accept a smaller signal, or mount the thermistor where the surroundings can carry the heat away.' },
      { q: 'How would I make a fire alarm from this topic’s parts?', a: 'Thermistor in the upper arm of a divider, fixed resistor below, comparator watching V<sub>out</sub> against a threshold set just above normal room behaviour. As ambient temperature climbs, the thermistor’s resistance falls and V<sub>out</sub> rises; crossing the threshold trips the alarm. The lab below is the bench version of exactly this circuit.' },
      { q: 'Why not just use a thermometer and a light meter instead of these components?', a: 'Because the outputs must feed electronics, and electronics speaks voltage. A mercury thermometer gives a length; a light meter gives a reading. The thermistor and LDR give resistance — which a two-resistor divider converts to a live voltage a comparator, transistor or microcontroller can act on in microseconds.' }
    ]
  };

})(window.NERDLYY = window.NERDLYY || {});
