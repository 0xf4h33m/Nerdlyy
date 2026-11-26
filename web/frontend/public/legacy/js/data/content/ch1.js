/* Nerdlyy lesson content — Chapter 1: Measurements */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* ============================== 1.1 Physical Quantities & Unit Analysis ============================== */
  N.content['physical-quantities'] = {
    intro: [
      'Physics is the science of things you can measure. Before a single law of motion or a single circuit can be studied, there must be an agreed language for measurements — and that language is the physical quantity. A physical quantity is always a <em>number together with a unit</em>: "the rope is 12" tells you nothing, while "the rope is 12 m" can be checked, compared and combined with other measurements anywhere on Earth.',
      'This topic builds that language from the ground up. You will meet the small set of <strong>base quantities</strong> that cannot be defined through anything simpler, and then the algebra by which every other quantity — force, energy, pressure, charge — is assembled from them. The payoff is a skill you will use in every later chapter: looking at any equation and knowing instantly whether its units can possibly be right.'
    ],
    sections: [
      {
        heading: 'Quantities versus pure numbers',
        body: [
          'A pure number like 7 answers "how many". A physical quantity answers "how much of what": 7 s, 7 kg, 7 A are three completely different statements about the world. Whenever you write a measurement in physics, the unit is part of the value, and dropping it is as serious an error as dropping a factor of ten.',
          'Quantities combine algebraically just like their units do. Adding 3 m and 2 m gives 5 m because the units are identical and can be treated as a common factor: 3 m + 2 m = (3 + 2) m. But 3 m + 2 s cannot be simplified at all — the sum is physically meaningless. This simple observation, extended, becomes the powerful test called <strong>unit homogeneity</strong> later in this lesson.'
        ]
      },
      {
        heading: 'The seven SI base quantities',
        body: [
          'The Système International picks seven quantities that are defined independently of each other and declares their units <strong>base units</strong>. In mechanics you constantly use the first four: length measured in the metre (m), mass in the kilogram (kg), time in the second (s) and electric current in the ampere (A). The remaining three are temperature in the kelvin (K), amount of substance in the mole (mol) and luminous intensity in the candela (cd).',
          'Two details are worth fixing early. First, the unit of mass is the <em>kilogram</em>, not the gram — it is the only base unit whose name carries a prefix, a historical accident you simply memorize. Second, base does not mean unimportant: temperature and current are just as fundamental as length; they simply belong to other parts of the syllabus.'
        ]
      },
      {
        heading: 'Derived quantities and derived units',
        body: [
          'Every quantity that <em>can</em> be defined through other quantities is a derived quantity, and its unit is built by multiplying and dividing base units. The definition of force, F = ma, builds the newton: one newton is the force that accelerates a 1 kg mass at 1 m/s<sup>2</sup>, so 1 N = 1 kg&middot;m&middot;s<sup>-2</sup>. Multiplying that force by a distance gives work, so 1 joule = 1 N&middot;m = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup>. Dividing work by time gives power, so 1 watt = 1 J/s = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-3</sup>.',
          'The same ladder builds pressure: force per unit area gives 1 pascal = 1 N/m<sup>2</sup> = 1 kg&middot;m<sup>-1</sup>&middot;s<sup>-2</sup>. Electric charge comes from current multiplied by time: 1 coulomb = 1 A&middot;s. Notice the pattern — you never memorize the base-unit expression of a derived unit separately; you <em>derive</em> it from the defining equation every time, which is exactly what the lab below trains you to do.'
        ]
      },
      {
        heading: 'Checking unit homogeneity',
        body: [
          'A correct equation must have the same units on both sides — and the same units in every term that is added or subtracted. This is the rule of unit homogeneity, and it is the cheapest error-check in physics. Take v = v<sub>0</sub> + at. The left side is a speed, m/s. The first term on the right is also m/s. The second is (m/s<sup>2</sup>)&times;s = m/s. Every term matches, so the equation survives the test.',
          'Now test the near-miss v = v<sub>0</sub> + at<sup>2</sup>. The last term is (m/s<sup>2</sup>)&times;s<sup>2</sup> = m, a length — which cannot be added to speeds. The equation is wrong, and you knew it without a single number. One caution: homogeneity is a necessary condition, not a guarantee — an equation can have matching units and still be physically wrong, as you will see again in the dimensional-analysis lesson.'
        ]
      },
      {
        heading: 'Scalar or vector: read it from the definition',
        body: [
          'Quantities also differ in whether they need a direction. A <strong>scalar</strong> is complete once magnitude and unit are stated: mass, time, temperature, energy, charge. A <strong>vector</strong> is incomplete without a direction: displacement, velocity, acceleration, force, momentum. The classification is not decoration — adding "walk 3 m then 4 m" leaves you anywhere from 1 m to 7 m from the start, and only the directions decide where.',
          'You classify from the definition, not from intuition. Speed is distance over time — scalars all the way down, so speed is a scalar. Velocity is displacement over time, and displacement carries direction, so velocity is a vector. The same reasoning makes work (force&middot;displacement&middot;cos&thinsp;&theta;) a scalar even though force is a vector — the definition decides.'
        ]
      }
    ],
    workedExample: {
      problem: 'Express the unit of power, the watt (W), in terms of SI base units.',
      solution: [
        'Step 1 — start from the definition: power is work done per unit time, P = W/t.',
        'Step 2 — express work in base units: work = force &times; distance, and force F = ma, so 1 N = 1 kg&middot;m&middot;s<sup>-2</sup>.',
        'Step 3 — build the joule: 1 J = 1 N &times; 1 m = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup>.',
        'Step 4 — divide by time: 1 W = 1 J / 1 s = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup> / s = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-3</sup>.',
        'Answer: 1 W = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-3</sup>. Check: a 100 W bulb does 100 J of work each second — the units say exactly that.'
      ]
    },
    keyPoints: [
      'A physical quantity is a number times a unit; "12" without a unit is not a physics statement.',
      'SI base units: metre (m), kilogram (kg), second (s), ampere (A), kelvin (K), mole (mol), candela (cd).',
      'Derived units come from defining equations: 1 N = 1 kg&middot;m&middot;s<sup>-2</sup>, 1 J = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup>, 1 W = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-3</sup>, 1 Pa = 1 kg&middot;m<sup>-1</sup>&middot;s<sup>-2</sup>, 1 C = 1 A&middot;s.',
      'A defining equation must be unit-homogeneous: same units on both sides and in every added term.',
      'Scalars (mass, energy, temperature) need no direction; vectors (velocity, force, momentum) are incomplete without one.',
      'Classify a quantity as scalar or vector from its definition, never from how it feels.'
    ],
    misconceptions: [
      { wrong: 'The gram must be the base unit of mass because "kilo" is just a prefix.', right: 'The kilogram is the base unit — the one base unit whose name contains a prefix, kept for historical reasons. Prefix multipliers of the kilogram (mg, Mg) attach to the gram instead.' },
      { wrong: 'If an equation has correct units on both sides, it must be the correct physical law.', right: 'Homogeneity is necessary but not sufficient. F = mv<sup>2</sup> and F = ma both pass simple unit checks in careless hands, yet only one is Newton\u2019s second law. Dimensions catch many mistakes, not all of them.' },
      { wrong: 'Energy and force are basically the same thing since both "push things around".', right: 'They are different quantities with different units: force is measured in newtons (kg&middot;m&middot;s<sup>-2</sup>), energy in joules (kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup>). Energy is force multiplied by a distance — the units differ by exactly that factor of metres.' }
    ],
    checks: [
      {
        q: 'Which of these is a derived unit expressed correctly in SI base units?',
        options: ['1 Pa = 1 kg&middot;m&middot;s<sup>-2</sup>', '1 Pa = 1 kg&middot;m<sup>-1</sup>&middot;s<sup>-2</sup>', '1 Pa = 1 kg&middot;m<sup>2</sup>&middot;s<sup>-2</sup>', '1 Pa = 1 kg&middot;m<sup>-2</sup>&middot;s<sup>-1</sup>'],
        answer: 1,
        why: 'Pressure = force/area = kg&middot;m&middot;s<sup>-2</sup> / m<sup>2</sup> = kg&middot;m<sup>-1</sup>&middot;s<sup>-2</sup>. The first option is the newton, the third is the joule.'
      },
      {
        q: 'Which quantity is a base quantity of the SI?',
        options: ['Force', 'Energy', 'Electric current', 'Pressure'],
        answer: 2,
        why: 'Electric current (ampere) is one of the seven base quantities. Force, energy and pressure are all derived from the base set through their defining equations.'
      },
      {
        q: 'The equation x = x<sub>0</sub> + vt + &frac12;at<sup>2</sup> is tested for unit homogeneity. The term at<sup>2</sup> has units of',
        options: ['m/s', 'm/s<sup>2</sup>', 'm', 'm<sup>2</sup>/s<sup>2</sup>'],
        answer: 2,
        why: '(m/s<sup>2</sup>) &times; s<sup>2</sup> = m — a length, which is exactly what it must be to be added to x and vt (m/s &times; s = m). Every term in the equation is a length.'
      }
    ],
    faq: [
      { q: 'Why is the kilogram the base unit and not the gram?', a: 'History: the kilogram was the physical artefact chosen in 1795. Changing the name now would break a century of published values, so the odd name stays. In practice this means you write 3 mg rather than 3 &times; 10<sup>-3</sup> kg or "3 microkilograms".' },
      { q: 'Is a degree Celsius a base unit?', a: 'No. Temperature differences in Celsius degrees equal kelvin differences, but the SI base unit of temperature is the kelvin, which starts from absolute zero. Celsius is an accepted derived scale for everyday use.' },
      { q: 'Do I need all seven base units for mechanics?', a: 'No — mechanics needs only m, kg, s (and A once electromagnetism appears). The other base units matter for chemistry (mol), lighting (cd) and thermal physics (K).' }
    ]
  };

  /* ============================== 1.2 SI Units, Prefixes & Conversions ============================== */
  N.content['si-units-prefixes'] = {
    intro: [
      'Physics spans more than forty powers of ten: a nuclear radius is about 10<sup>-15</sup> m, the Sun sits 10<sup>11</sup> m away, and household electricity is metered in units of 3.6&times;10<sup>6</sup> J. Writing every length in bare metres would drown the numbers. SI prefixes compress this range into readable form — and the conversion-factor method lets you move between units without ever trusting a memorized shortcut.',
      'This is the most practical topic of the chapter. Every later calculation — speeds in kinematics, energies in thermal physics, wavelengths in optics — silently assumes you can slide between units correctly. The classic traps (km/h to m/s, cm<sup>2</sup> to m<sup>2</sup>, kWh to J) are exactly where marks are lost, and each trap has a cure: write the conversion factor so the units visibly cancel.'
    ],
    sections: [
      {
        heading: 'The prefix ladder from pico to tera',
        body: [
          'A prefix is a power-of-ten multiplier glued to a unit name. The ladder you must know runs from pico (p, 10<sup>-12</sup>) through nano (n, 10<sup>-9</sup>), micro (&mu;, 10<sup>-6</sup>), milli (m, 10<sup>-3</sup>), centi (c, 10<sup>-2</sup>), deci (d, 10<sup>-1</sup>), then up through kilo (k, 10<sup>3</sup>), mega (M, 10<sup>6</sup>), giga (G, 10<sup>9</sup>) to tera (T, 10<sup>12</sup>). Thus 1 nm = 10<sup>-9</sup> m and 1 GHz = 10<sup>9</sup> Hz.',
          'Symbols are case-sensitive and this is a genuine safety issue: M is mega (10<sup>6</sup>) while m is milli (10<sup>-3</sup>), so 5 MW is a power station and 5 mW is a laser pointer — a factor of a billion apart. Note also that the kilogram already contains "kilo"; prefixes attach to the gram (1 mg = 10<sup>-3</sup> g = 10<sup>-6</sup> kg), never stacked (there is no "micro-kilogram").'
        ]
      },
      {
        heading: 'Conversion factors: multiplying by one',
        body: [
          'Every conversion is done by multiplying by a carefully chosen form of the number 1. Because 1 km = 1000 m, the fraction (1000 m)/(1 km) equals 1, and multiplying by it changes the unit without changing the quantity. The method is to write the factors so that unwanted units cancel like algebraic symbols.',
          'Convert 72 km/h to m/s: 72 km/h &times; (1000 m / 1 km) &times; (1 h / 3600 s). The km cancels top-against-bottom, the h cancels, and what survives is 72 &times; 1000 / 3600 m/s = 20 m/s. The same choreography converts anything. Never "move the decimal point by memory" — write the factor and let the units do the work. Once fluent you may use the compiled shortcut: divide km/h by 3.6 to get m/s (so 90 km/h = 25 m/s).'
        ]
      },
      {
        heading: 'Trap one: squared and cubed units',
        body: [
          'When a unit is squared, its conversion factor is squared too. One square centimetre is the area of a square 1 cm on a side: (10<sup>-2</sup> m)<sup>2</sup> = 10<sup>-4</sup> m<sup>2</sup>, not 10<sup>-2</sup> m<sup>2</sup>. Converting 25 cm<sup>2</sup> to m<sup>2</sup> gives 25 &times; 10<sup>-4</sup> = 2.5&times;10<sup>-3</sup> m<sup>2</sup>. This single mistake is among the most common in all of school physics.',
          'Cubed units make it worse: 1 cm<sup>3</sup> = 10<sup>-6</sup> m<sup>3</sup>, which is why 1 litre = 10<sup>-3</sup> m<sup>3</sup> (a litre is 1000 cm<sup>3</sup>). Densities illustrate the payoff: the density of water is 1 g/cm<sup>3</sup> = 1000 kg/m<sup>3</sup>, a conversion you will perform constantly in the fluids chapter.'
        ]
      },
      {
        heading: 'Trap two: compound units and energy bills',
        body: [
          'Compound units convert factor by factor. A household "unit" of electricity is 1 kilowatt-hour: 1 kWh = 1 kW &times; 1 h = 1000 J/s &times; 3600 s = 3.6&times;10<sup>6</sup> J. The seconds cancel, which is the whole trick — the unit "watt" hides a division by seconds that must be undone when you multiply by hours.',
          'Speeds hide a division by time in the same way, which is why km/h &rarr; m/s divides by 3.6 while m/s &rarr; km/h multiplies by 3.6. Sanity-check directions: 20 m/s should be <em>more</em> km/h (it is 72), because a second is shorter than an hour, so the metre-per-second unit packs more speed into one number.'
        ]
      },
      {
        heading: 'Choosing sensible units',
        body: [
          'Part of fluency is choosing units that fit the job: nanometres for visible wavelengths (about 400–700 nm), megapascals or gigapascals for stresses in materials, terabytes for disks. A well-chosen unit puts the numbers you care about between 0.1 and 1000, which makes orders of magnitude and mistakes equally visible.',
          'The SI also accepts a few everyday non-SI units where they are entrenched: the minute, hour, day, degree, litre and tonne. They are legal, but inside formulas you almost always convert to SI first — the equations of physics are stated in SI units.'
        ]
      }
    ],
    workedExample: {
      problem: 'A microwave oven is rated 1.2 kW and runs for 15 minutes. Express the energy it consumes in (a) kWh and (b) joules.',
      solution: [
        'Step 1 — given: P = 1.2 kW, t = 15 min = 0.25 h.',
        'Step 2 — energy in billing units: E = P &times; t = 1.2 kW &times; 0.25 h = 0.3 kWh.',
        'Step 3 — convert with a factor of one: 0.3 kWh &times; (1000 W / 1 kW) &times; (3600 s / 1 h) = 0.3 &times; 1000 &times; 3600 W&middot;s.',
        'Step 4 — evaluate: 0.3 &times; 3.6&times;10<sup>6</sup> = 1.08&times;10<sup>6</sup> J.',
        'Answer: 0.3 kWh = 1.1&times;10<sup>6</sup> J (to 2 s.f.). Check: one kWh is 3.6 MJ, so a third of one is about 1.1 MJ — consistent.'
      ]
    },
    keyPoints: [
      'Prefix ladder: p 10<sup>-12</sup>, n 10<sup>-9</sup>, &mu; 10<sup>-6</sup>, m 10<sup>-3</sup>, c 10<sup>-2</sup>, d 10<sup>-1</sup>, k 10<sup>3</sup>, M 10<sup>6</sup>, G 10<sup>9</sup>, T 10<sup>12</sup>.',
      'Prefix symbols are case-sensitive: M (mega) versus m (milli) differ by 10<sup>9</sup>.',
      'Convert by multiplying by forms of 1 and letting units cancel; 72 km/h = 72 &times; 1000/3600 = 20 m/s.',
      'Squared units square their factor: 1 cm<sup>2</sup> = 10<sup>-4</sup> m<sup>2</sup>; cubed cube it: 1 cm<sup>3</sup> = 10<sup>-6</sup> m<sup>3</sup>.',
      'Compound units convert factor by factor: 1 kWh = 3.6&times;10<sup>6</sup> J.',
      'Convert to SI before substituting into physics formulas.'
    ],
    misconceptions: [
      { wrong: '1 cm<sup>2</sup> = 0.01 m<sup>2</sup>, since one centimetre is one hundredth of a metre.', right: 'The factor must be squared with the unit: 1 cm<sup>2</sup> = (10<sup>-2</sup> m)<sup>2</sup> = 10<sup>-4</sup> m<sup>2</sup>. Areas shrink by 10<sup>4</sup>, volumes by 10<sup>6</sup>.' },
      { wrong: 'To convert km/h to m/s you multiply by 3.6 because the number should get bigger.', right: 'It is the opposite: 72 km/h = 20 m/s. A metre-per-second is a bigger chunk of speed than a km-per-hour, so the numeric value shrinks. If unsure, write out the cancellation factors.' },
      { wrong: 'The prefix "k" in kHz means the same thing as the "k" in kg.', right: 'Both mean 10<sup>3</sup>, but the kilogram is the base unit itself — you never stack prefixes on it. Write 5 mg or 5&times;10<sup>-6</sup> kg, never "5 &mu;kg".' }
    ],
    checks: [
      {
        q: 'A wire has a cross-sectional area of 2.0 mm<sup>2</sup>. In m<sup>2</sup> this is',
        options: ['2.0&times;10<sup>-3</sup> m<sup>2</sup>', '2.0&times;10<sup>-6</sup> m<sup>2</sup>', '2.0&times;10<sup>-4</sup> m<sup>2</sup>', '2.0&times;10<sup>-2</sup> m<sup>2</sup>'],
        answer: 1,
        why: '1 mm = 10<sup>-3</sup> m, so 1 mm<sup>2</sup> = (10<sup>-3</sup>)<sup>2</sup> = 10<sup>-6</sup> m<sup>2</sup>. Squaring the unit squares the factor.'
      },
      {
        q: 'Which conversion is correct?',
        options: ['108 km/h = 30 m/s', '108 km/h = 389 m/s', '30 m/s = 8.3 km/h', '54 km/h = 5.4 m/s'],
        answer: 0,
        why: 'Divide by 3.6: 108/3.6 = 30 m/s. Equivalently 54 km/h = 15 m/s, and multiplying instead would give the wrong direction (option B).'
      },
      {
        q: 'A hard drive stores 2.0 TB. Expressed with the next prefix down, this is',
        options: ['200 GB', '2000 GB', '20 GB', '2.0&times;10<sup>3</sup> MB'],
        answer: 1,
        why: 'tera = 10<sup>12</sup>, giga = 10<sup>9</sup>; the ratio is 10<sup>3</sup>, so 2.0 TB = 2000 GB. (Drive makers use powers of ten; some operating systems count powers of 2 — a known source of "missing" gigabytes.)'
      }
    ],
    faq: [
      { q: 'Is there a fast mental check for km/h &rarr; m/s?', a: 'Divide by 4 and add 10% — dividing by 3.6 exactly. So 144 km/h &rarr; 36 &rarr; about 40 m/s (exactly 40). Use it for sanity checks, but in written work show the factor cancellation.' },
      { q: 'Why does my calculator give 1 cm<sup>2</sup> = 0.01 when I square 0.01?', a: 'It gives 0.0001 = 10<sup>-4</sup> if you actually apply the square. The error of 0.01 comes from converting the <em>side</em> only. Always convert the unit, then square the whole converted factor.' },
      { q: 'Are minutes and hours acceptable in physics formulas?', a: 'As inputs to formulas like v = s/t, convert to SI seconds first. Formulas stated with SI units assume SI inputs; mixing hours into a formula expecting seconds is a silent factor-of-3600 error.' }
    ]
  };

  /* ============================== 1.3 Scientific Notation ============================== */
  N.content['scientific-notation'] = {
    intro: [
      'A proton has mass 1.67&times;10<sup>-27</sup> kg; the Sun has mass 1.99&times;10<sup>30</sup> kg. Between those two numbers lies a factor of about 10<sup>57</sup>, and physics refuses to trim its subject matter to human-sized numbers. <strong>Scientific notation</strong> is the compact notation that keeps such values writable, comparable and safe to compute with — a number written as a &times; 10<sup>n</sup> with 1 &le; a &lt; 10 and n an integer.',
      'Beyond compactness, the notation separates what matters from what does not. The mantissa a carries the precision of the measurement; the exponent n carries its order of magnitude. When you compare a 10<sup>-3</sup> m raindrop to a 10<sup>-9</sup> m molecule, the exponent alone tells you the raindrop is a million times wider — no long division needed.'
    ],
    sections: [
      {
        heading: 'The standard form and how to reach it',
        body: [
          'To write a value in standard form, move the decimal point until exactly one non-zero digit stands to its left, and count the moves as the exponent. The speed of light, 299 792 458 m/s, becomes 2.99792458&times;10<sup>8</sup> m/s — the point moved 8 places left, so the exponent is +8. Conversely 0.00045 m becomes 4.5&times;10<sup>-4</sup> m: moving the point 4 places right gives the exponent -4.',
          'The normalization rule 1 &le; a &lt; 10 is a convention, not decoration: it guarantees each value has exactly one standard-form spelling, which makes eyeball comparison possible. The exponent equals the order of magnitude of the value, and the mantissa tells you how far inside that decade you are.'
        ]
      },
      {
        heading: 'Multiplying and dividing: add the exponents',
        body: [
          'When two powers of ten multiply, the exponents add: 10<sup>7</sup> &times; 10<sup>-3</sup> = 10<sup>4</sup>, because you are counting total factors of ten. So a product is done in two independent pieces: multiply the mantissas with ordinary arithmetic, add the exponents, then renormalize if the mantissa product reached 10 or beyond.',
          'Worked micro-example: (3.2&times;10<sup>7</sup>) &times; (4&times;10<sup>-3</sup>). Mantissas: 3.2 &times; 4 = 12.8. Exponents: 7 + (-3) = 4. Raw product 12.8&times;10<sup>4</sup>, which renormalizes to 1.28&times;10<sup>5</sup>. For division, subtract exponents: (6&times;10<sup>8</sup>) / (3&times;10<sup>-2</sup>) gives mantissa 6/3 = 2 and exponent 8 - (-2) = 10, so the quotient is 2&times;10<sup>10</sup>. The two halves of the calculation never interfere — that is the entire power of the notation.'
        ]
      },
      {
        heading: 'Adding and subtracting: align first',
        body: [
          'Addition does not combine exponents; only like powers of ten can be added. Align the smaller number to the larger exponent first: 4.2&times;10<sup>8</sup> + 1.5&times;10<sup>7</sup> = 4.2&times;10<sup>8</sup> + 0.15&times;10<sup>8</sup> = 4.35&times;10<sup>8</sup>. The rule mirrors ordinary decimals — you add ones to ones and hundreds to hundreds.',
          'The practical consequence is important: adding a small quantity to a much larger one barely changes it. 3&times;10<sup>9</sup> + 4&times;10<sup>3</sup> is 3.000004&times;10<sup>9</sup> to seven digits, and to any sensible precision it is simply 3&times;10<sup>9</sup>. Conversely, subtracting two nearly equal large numbers cancels most digits and exposes the small difference — the situation where guard digits matter most.'
        ]
      },
      {
        heading: 'Orders of magnitude',
        body: [
          'Two quantities are "the same order of magnitude" when their ratio is close to a power of ten. The common convention rounds 10<sup>k</sup> &times; &radic;10 down and everything above it up, which is why the curriculum states: if 3&times;10<sup>k</sup> &le; x &lt; 3&times;10<sup>k+1</sup>, then x is of order 10<sup>k+1</sup>. Thus 2.5&times;10<sup>3</sup> is order 10<sup>3</sup> while 4.5&times;10<sup>3</sup> is order 10<sup>4</sup>.',
          'Order-of-magnitude comparison is how physicists argue before any precise calculation exists: is the air drag on this pendulum a 10<sup>-1</sup> N effect or a 10<sup>-5</sup> N effect? If the answer is four orders below the driving forces, it can be ignored — and that decision, made early, saves enormous effort.'
        ]
      },
      {
        heading: 'Using a calculator correctly',
        body: [
          'Scientific calculators have a dedicated key (marked EE, EXP or &times;10<sup>x</sup>) that enters "times ten to the" as a single operation. Typing 3.2 EE 7 stores the number 3.2&times;10<sup>7</sup> as one value; typing 3.2 &times; 10 ^ 7 usually works too but invites bracketing disasters when the exponent is negative and followed by more operations.',
          'The classic entry error: typing 6 &times; 10 ^ 8 / 3 &times; 10 ^ -2 and expecting 2&times;10<sup>10</sup>. The calculator reads this left to right as (6&times;10<sup>8</sup>/3)&times;10<sup>-2</sup> = 2&times;10<sup>6</sup> — wrong by four orders of magnitude. Enter exponents with EE and use brackets, and read your display as a&times;10<sup>n</sup> with the exponent shown separately from the mantissa.'
        ]
      }
    ],
    workedExample: {
      problem: 'Light takes 1.28 s to travel from the Moon to the Earth, a distance of 3.844&times;10<sup>8</sup> m. Find the speed of light and check it against the accepted 3.00&times;10<sup>8</sup> m/s.',
      solution: [
        'Step 1 — principle: speed = distance / time, with both values already in scientific notation.',
        'Step 2 — mantissas: 3.844 / 1.28 = 3.00 (since 1.28 &times; 3 = 3.84).',
        'Step 3 — exponents: 10<sup>8</sup> / 10<sup>0</sup> = 10<sup>8-0</sup> = 10<sup>8</sup> (1.28 s = 1.28&times;10<sup>0</sup> s).',
        'Step 4 — combine: c = 3.00&times;10<sup>8</sup> m/s.',
        'Answer: 3.00&times;10<sup>8</sup> m/s, matching the accepted value. Check: the mantissa arithmetic (3.844/1.28) being suspiciously clean is itself evidence the numbers were engineered from c.'
      ]
    },
    keyPoints: [
      'Standard form: a &times; 10<sup>n</sup> with 1 &le; a &lt; 10; the exponent counts decimal-point moves.',
      'Multiplying: multiply mantissas, add exponents; dividing: divide mantissas, subtract exponents.',
      'Renormalize when the mantissa leaves [1, 10): 12.8&times;10<sup>4</sup> = 1.28&times;10<sup>5</sup>.',
      'Adding/subtracting: align exponents first — never add the exponents themselves.',
      'Order of magnitude follows the 3&times;10<sup>k</sup> boundary: 2.5&times;10<sup>3</sup> ~ 10<sup>3</sup> but 4.5&times;10<sup>3</sup> ~ 10<sup>4</sup>.',
      'On a calculator use the EE/EXP key so each exponent binds to its own number.'
    ],
    misconceptions: [
      { wrong: '10<sup>3</sup> + 10<sup>2</sup> = 10<sup>5</sup>, "because you add exponents".', right: 'Exponents add only when the powers multiply. For addition, align: 10&times;10<sup>2</sup> + 1&times;10<sup>2</sup> = 11&times;10<sup>2</sup> = 1.1&times;10<sup>3</sup>. The answer is eleven hundred, not a hundred thousand.' },
      { wrong: 'A negative exponent means the number is negative.', right: 'The exponent only fixes the size: 4.5&times;10<sup>-4</sup> is a small positive number. Sign lives in the mantissa: -4.5&times;10<sup>-4</sup> is the negative one.' },
      { wrong: '0.00032 has been "put in scientific notation" as 32&times;10<sup>-5</sup>.', right: 'It is a valid product, but not standard form: the mantissa must satisfy 1 &le; a &lt; 10, so write 3.2&times;10<sup>-4</sup>. Standard form is what makes two values instantly comparable.' }
    ],
    checks: [
      {
        q: '(3.2&times;10<sup>7</sup>) &times; (4&times;10<sup>-3</sup>) equals',
        options: ['12.8&times;10<sup>4</sup> only', '1.28&times;10<sup>5</sup>', '1.28&times;10<sup>4</sup>', '12.8&times;10<sup>5</sup>'],
        answer: 1,
        why: '3.2 &times; 4 = 12.8 and 7 + (-3) = 4, giving 12.8&times;10<sup>4</sup>; renormalizing shifts one power of ten into the mantissa: 1.28&times;10<sup>5</sup>.'
      },
      {
        q: 'Which is the correct evaluation of (6&times;10<sup>8</sup>) / (3&times;10<sup>-2</sup>)?',
        options: ['2&times;10<sup>6</sup>', '2&times;10<sup>10</sup>', '2&times;10<sup>-10</sup>', '1.8&times;10<sup>7</sup>'],
        answer: 1,
        why: 'Mantissas 6/3 = 2; exponents 8 - (-2) = 10. Dividing by 10<sup>-2</sup> multiplies by 10<sup>+2</sup> — subtracting a negative exponent grows the number.'
      },
      {
        q: 'The mass of a bacterium is about 1&times;10<sup>-15</sup> kg and a mosquito about 2.5&times;10<sup>-6</sup> kg. Roughly how many bacteria balance one mosquito?',
        options: ['10<sup>9</sup>', '10<sup>8</sup>', '10<sup>10</sup>', '10<sup>21</sup>'],
        answer: 0,
        why: '2.5&times;10<sup>-6</sup> / 1&times;10<sup>-15</sup> = 2.5&times;10<sup>9</sup> — order of magnitude 10<sup>9</sup> (since 2.5 &lt; 3, it stays in the 10<sup>9</sup> decade).'
      }
    ],
    faq: [
      { q: 'My calculator shows 3.2E7. Is that the same as 3.2&times;10<sup>7</sup>?', a: 'Yes — E stands for "exponent of ten". Reading displays is part of fluency: 1.28E5 means 1.28&times;10<sup>5</sup>, and -4.5E-3 means -4.5&times;10<sup>-3</sup>.' },
      { q: 'How many digits should the mantissa carry?', a: 'As many as the measurement justifies — the topic of the significant-figures lesson. In this lesson keep all digits while practising the exponent mechanics; rounding comes later.' },
      { q: 'What is "engineering notation"?', a: 'A cousin where the exponent is always a multiple of 3 so prefixes can be read off directly: 12.8&times;10<sup>4</sup> Pa would be written 128&times;10<sup>3</sup> Pa = 128 kPa. Useful in engineering; physics courses normally ask for standard form.' }
    ]
  };

  /* ============================== 1.4 Estimation & Orders of Magnitude ============================== */
  N.content['estimation-orders'] = {
    intro: [
      'How much does the air in your classroom weigh? Nobody has weighed it, and yet a physicist will answer "a few hundred kilograms" in under a minute — and be right. <strong>Fermi estimation</strong> is the craft of decomposing an unfamiliar quantity into factors you already know, rounding aggressively, and tracking the powers of ten. The answer is deliberately approximate: correct to a factor of ten, not a factor of one percent.',
      'Far from being a party trick, estimation is the professional\u2019s first line of defence. Before committing a week to a detailed calculation, a physicist estimates to learn whether the effect is worth calculating at all. In reverse, estimation is the lie detector for answers: if a computed power-plant output comes out at 10<sup>20</sup> W — the Sun\u2019s total output — something in the arithmetic is wrong, and the estimate catches it before the examiner does.'
    ],
    sections: [
      {
        heading: 'The method: factor, round, track',
        body: [
          'Every Fermi estimate has the same skeleton. Write the target quantity as a product of factors you can estimate; round each factor to one convenient significant figure (preferably one that makes the arithmetic trivial); multiply the powers of ten separately from the leading digits; and only then, if needed, refine.',
          'Rounding is not optional sloppiness — it is the technique. Rounding one factor up and the next down lets errors partially cancel, and single-digit arithmetic keeps every step checkable in your head. The final claim is a <em>bracket</em>: the true value almost certainly lies within a factor of ten on either side, and usually much closer.'
        ]
      },
      {
        heading: 'Worked Fermi problem: air in a classroom',
        body: [
          'Target: the mass of air in a classroom. Factors: volume of the room and density of air. A typical classroom is about 10 m &times; 8 m &times; 3 m, so V &asymp; 240 m<sup>3</sup> — round to 2&times;10<sup>2</sup> m<sup>3</sup>. Air density at sea level is about 1.2 kg/m<sup>3</sup> (a memorized benchmark: call it 1 kg/m<sup>3</sup> for the estimate).',
          'Then m = &rho;V &asymp; 1 &times; 2&times;10<sup>2</sup> = 2&times;10<sup>2</sup> kg. Keeping the 1.2 gives 288 kg &asymp; 2.9&times;10<sup>2</sup> kg. Either way the order of magnitude is 10<sup>2</sup> kg: the air in the room has roughly the mass of three adults. Most people guess "a few kilograms" — four orders of experience wrong — which is exactly why the estimate is worth doing.'
        ]
      },
      {
        heading: 'Steps to the Moon and heartbeats in a life',
        body: [
          'Two more classics. Walking steps to the Moon: the Moon orbits 3.8&times;10<sup>8</sup> m away and a comfortable stride is about 0.7 m, so the journey is 3.8&times;10<sup>8</sup> / 0.7 &asymp; 5&times;10<sup>8</sup> steps — half a billion, order 10<sup>8</sup> or 10<sup>9</sup> depending on rounding, and the honest answer keeps that humility.',
          'Heartbeats in a lifetime: at 72 beats per minute the heart beats 72 &times; 60 &asymp; 4&times;10<sup>3</sup> times per hour, so about 10<sup>5</sup> per day (exactly 1.04&times;10<sup>5</sup>). Over a 70-year life — roughly 2.6&times;10<sup>4</sup> days — that is 1.04&times;10<sup>5</sup> &times; 2.6&times;10<sup>4</sup> &asymp; 2.7&times;10<sup>9</sup> beats: order 10<sup>9</sup>, a few billion. The beating heart does a billion repetitions per decade of life — a fact that recalibrates how you think about cardiac muscle.'
        ]
      },
      {
        heading: 'Judging reasonableness',
        body: [
          'An estimate earns trust by comparison with benchmarks: known masses (person 70 kg, car 10<sup>3</sup> kg), powers (kettle 10<sup>3</sup> W, power station 10<sup>9</sup> W), distances (city block 10<sup>2</sup> m, Earth–Moon 10<sup>8</sup> m, Earth–Sun 10<sup>11</sup> m). After any serious calculation, spend ten seconds bracketing the expected answer with these anchors; a result that escapes its bracket hides an error.',
          'Units are part of every check: an answer with the wrong units is wrong no matter how elegant the algebra, and an answer whose units only survive because a factor was silently dropped is worse. The dimensional-analysis lesson at the end of this chapter turns that instinct into a formal tool.'
        ]
      },
      {
        heading: 'When a factor of ten matters',
        body: [
          'Estimates are quoted "to within a factor of ten", and for strategic questions that is enough: whether the dam stores 10<sup>12</sup> J or 10<sup>13</sup> J changes the engineering conversation less than whether it stores 10<sup>10</sup> J or 10<sup>14</sup> J. Orders of magnitude decide go/no-go questions: is this effect measurable with our instrument, is this radiation dose dangerous, is this machine profitable.',
          'Precision has a cost, and estimation tells you where spending it pays. If two candidate designs differ by 10<sup>2</sup> in expected output, you do not need decimal places to choose. If they differ by 10 percent, you need the full calculation — and the estimate told you so before you invested a week in it.'
        ]
      }
    ],
    workedExample: {
      problem: 'Estimate the total mass of water drunk by one person in a year, and check it against a sensible benchmark.',
      solution: [
        'Step 1 — factor it: mass = volume per day &times; days per year &times; density of water.',
        'Step 2 — estimate factors: a person drinks roughly 2 L per day (call it 2&times;10<sup>-3</sup> m<sup>3</sup>, using 1 L = 10<sup>-3</sup> m<sup>3</sup>); a year has about 400 convenient days (365 exactly); water has &rho; &asymp; 10<sup>3</sup> kg/m<sup>3</sup>.',
        'Step 3 — multiply powers and digits: 2&times;10<sup>-3</sup> &times; 4&times;10<sup>2</sup> &times; 10<sup>3</sup> kg = 8&times;10<sup>2</sup> kg.',
        'Step 4 — exact check: 2&times;10<sup>-3</sup> &times; 365 &times; 10<sup>3</sup> = 730 kg &asymp; 7.3&times;10<sup>2</sup> kg.',
        'Answer: about 7&times;10<sup>2</sup> kg — roughly one tonne of water per person per year, the mass of a small car. Reasonable: eight glasses a day is a real habit, and the unit check (m<sup>3</sup> &times; kg/m<sup>3</sup> = kg) closes.'
      ]
    },
    keyPoints: [
      'Factor the unknown into quantities you know, round to one convenient digit, multiply powers of ten separately.',
      'Round some factors up and others down so errors partially cancel.',
      'The claim is an order-of-magnitude bracket: the true value should sit within a factor of ten.',
      'Benchmarks to memorize: person 70 kg, car ~10<sup>3</sup> kg, air 1.2 kg/m<sup>3</sup>, water 10<sup>3</sup> kg/m<sup>3</sup>, Earth–Moon 3.8&times;10<sup>8</sup> m.',
      'Always sanity-check units and compare against a benchmark — an estimate is a check, not a guess.',
      'Estimates decide which calculations are worth doing precisely.'
    ],
    misconceptions: [
      { wrong: 'Estimating is just guessing with extra steps.', right: 'A guess has no structure and no error control. A Fermi estimate is a chain of defensible factors; if the final bracket misses, you can locate <em>which</em> factor was wrong and fix it. That auditability is the difference.' },
      { wrong: 'Being within a factor of ten is useless precision.', right: 'For choosing between 10<sup>4</sup> and 10<sup>6</sup>, a factor-of-ten answer is decisive. Most strategic questions in science and engineering are exactly such comparisons, not one-percent comparisons.' },
      { wrong: 'I should round every factor up to be safe.', right: 'Rounding everything in one direction compounds the error in that direction. Honest Fermi practice rounds each factor to whatever single digit is closest, letting over- and under-estimates cancel across the product.' }
    ],
    checks: [
      {
        q: 'A classroom is 8 m &times; 6 m &times; 3 m. Using &rho; &asymp; 1.2 kg/m<sup>3</sup>, the mass of its air has order of magnitude',
        options: ['10<sup>2</sup> kg', '10<sup>3</sup> kg', '10<sup>1</sup> kg', '10<sup>4</sup> kg'],
        answer: 0,
        why: 'V = 8 &times; 6 &times; 3 = 144 m<sup>3</sup>, so m &asymp; 1.2 &times; 144 &asymp; 1.7&times;10<sup>2</sup> kg. Since 1.7 &lt; 3, the value stays inside the 10<sup>2</sup> decade — order 10<sup>2</sup> kg, roughly the mass of two adults.'
      },
      {
        q: 'Which factorization is the right skeleton for estimating how many piano tuners work in a city?',
        options: ['city population &times; tuners per person', 'pianos per person &times; population &times; tunings per piano per year &divide; tunings one tuner can do per year', 'piano prices &times; population &divide; tuner wages', 'city area &times; pianos per km<sup>2</sup>'],
        answer: 1,
        why: 'The chain must end at "tuners", so the last factor converts tunings-per-year-needed into tuners. Fermi\u2019s original answer for Chicago (~150) came from exactly this chain.'
      },
      {
        q: 'Your detailed calculation says a human radiates 10<sup>6</sup> W. Your estimate says 10<sup>2</sup> W. You should',
        options: ['trust the detailed calculation — estimates are rough', 'check the calculation — four orders of magnitude demands an audit', 'average the two answers', 'conclude humans radiate 5&times;10<sup>5</sup> W'],
        answer: 1,
        why: 'A factor-of-10 gap might be rounding; a factor of 10<sup>4</sup> is almost certainly a slipped exponent or unit. The estimate\u2019s whole job is to catch this: a resting human radiates on the order of a 100 W bulb.'
      }
    ],
    faq: [
      { q: 'How do I know which factors to use?', a: 'Write the target\u2019s units, then multiply known quantities until the units match. For a mass, you need a density times a volume; for a time, a distance over a speed. The units literally draw the factorization for you.' },
      { q: 'What if I am off by a factor of 100?', a: 'Locate the culprit factor and ask what benchmark you misremembered. The estimate is still useful: it now tells you <em>which</em> piece of your worldview needs repair, which no blind guess could.' },
      { q: 'Are estimates acceptable in examinations?', a: 'When a question says "estimate" or "order of magnitude", the marker expects factors with stated assumptions, not a magic number. Show the chain — method marks dominate these questions.' }
    ]
  };

  /* ============================== 1.5 Measurement Instruments & Resolution ============================== */
  N.content['measurement-instruments'] = {
    intro: [
      'A measurement can never be more precise than the instrument that produced it. Before you quote a length to 0.01 mm, some device must genuinely resolve 0.01 mm — and before you trust that device, you must have checked where it reads zero. This lesson is a working tour of the four instruments of introductory physics: the metre rule, the vernier caliper, the micrometer screw gauge and the stopwatch, plus the measuring cylinder.',
      'Each instrument contributes two ideas. The first is <strong>resolution</strong> (or least count): the smallest change the instrument can indicate, which sets the floor under your uncertainty. The second is <strong>reading technique</strong>: the specific, learnable procedure — vernier coincidence, sleeve-plus-thimble, meniscus — that extracts the full resolution the maker built in. The flagship lab below lets you drag fully working models of both precision instruments.'
    ],
    sections: [
      {
        heading: 'The metre rule: read it honestly',
        body: [
          'A standard metre rule is graduated in millimetres, so its resolution is 1 mm = 0.1 cm. A careful reader quotes to the nearest half division, so a pencil measured with a rule might be reported as 17.65 cm &plusmn; 0.05 cm. Two techniques matter: place the rule along the object (not sighting across a gap), and view the scale perpendicular to it to avoid <strong>parallax</strong> — the apparent shift of the mark when your eye is off to the side.',
          'A hidden systematic error lurks in worn rules: the zero end may be worn or ungraduated. The professional habit is to align the object with the 1 cm mark instead and subtract — any rule error then cancels, because you used the same damaged region twice.'
        ]
      },
      {
        heading: 'The vernier caliper',
        body: [
          'The vernier caliper carries a sliding secondary scale whose trick is a deliberate mismatch: 10 vernier divisions span exactly 9 mm, so each vernier division is 0.9 mm — 0.1 mm shorter than a main-scale millimetre. When the jaws close on an object, exactly one vernier division lines up perfectly with a main-scale division, and <em>which</em> one reveals the fractional millimetre. The least count is 1 mm &minus; 0.9 mm = 0.1 mm = 0.01 cm.',
          'The reading procedure has two steps. Read the main-scale mark immediately left of the vernier zero (the whole millimetres, and the half-centimetre), then find the coinciding vernier division and multiply it by 0.01 cm. Example: main mark 2.3 cm, coinciding division 6 &rarr; reading = 2.30 + 0.06 = 2.36 cm. The caliper also carries inside jaws and a depth probe, extending its reach to internal diameters and hole depths with the same 0.01 cm resolution.'
        ]
      },
      {
        heading: 'The micrometer screw gauge',
        body: [
          'The micrometer converts rotation into tiny linear motion. Its screw advances 0.5 mm per full turn, and the rotating thimble is divided into 50 parts, so one thimble division is 0.5/50 = 0.01 mm — ten times finer than the caliper. The sleeve behind the thimble carries millimetre marks above the axis and half-millimetre marks below it.',
          'Read it in two steps as well: take the last fully visible sleeve mark (whole and half millimetres), then add the thimble division at the reference line &times; 0.01 mm. Sleeve reading 5.5 mm with thimble 28 &rarr; 5.5 + 0.28 = 5.78 mm. Always close the jaws using the ratchet, not your fingers: the ratchet slips at a calibrated torque, protecting both the screw and the object from over-tightening, which is a classic source of systematically small readings.'
        ]
      },
      {
        heading: 'Zero errors and how to correct them',
        body: [
          'Close the jaws of a healthy caliper and it reads exactly zero. If it instead reads, say, +0.02 cm, the instrument has a <strong>positive zero error</strong>: every subsequent reading is too large by that amount. The correction is subtraction — true reading = raw reading &minus; zero error. A vernier zero sitting left of the main zero is a negative zero error, and subtracting a negative adds it back.',
          'The same check applies to the micrometer (close the anvils gently with the ratchet) and even to the measuring cylinder (baseline meniscus resting on zero). Recording the zero error at the start of every session is professional habit: it converts a hidden systematic error into a small, corrected, documented one.'
        ]
      },
      {
        heading: 'Cylinders, stopwatches and choosing instruments',
        body: [
          'A measuring cylinder is read at the bottom of the <strong>meniscus</strong>, the curved surface water climbs into, with the eye level with that bottom to kill parallax. A laboratory stopwatch displays 0.01 s, but a human thumb reacts in about 0.2 s, so a hand-timed interval carries &plusmn;0.2 s no matter what the display says — resolution of the display is not the uncertainty of the measurement.',
          'Instrument choice is the final skill: the micrometer for wire diameters and foil thicknesses (0.01 mm), the caliper for machined parts and small depths (0.1 mm), the rule for anything longer than a few centimetres where 1 mm is already adequate. Reaching for the finest instrument always is not rigour — it is slower, risks over-tightening, and pretends to precision the rest of the measurement never had.'
        ]
      }
    ],
    workedExample: {
      problem: 'A vernier caliper with a zero error of &minus;0.03 cm is used to measure a rod. The main-scale mark left of the vernier zero is 2.3 cm and the 6th vernier division coincides. Find the true diameter.',
      solution: [
        'Step 1 — raw reading: main-scale mark 2.30 cm plus coinciding division 6 &times; 0.01 cm = 0.06 cm, so raw = 2.36 cm.',
        'Step 2 — apply the correction: true = raw &minus; zero error = 2.36 &minus; (&minus;0.03) = 2.36 + 0.03 cm.',
        'Step 3 — evaluate: true = 2.39 cm.',
        'Answer: 2.39 cm. Check the sign: a negative zero error means the instrument reads <em>low</em>, so the correction must raise the reading — subtracting &minus;0.03 does exactly that.'
      ]
    },
    keyPoints: [
      'Resolution (least count) is the smallest change an instrument can show; it sets the floor under your quoted uncertainty.',
      'Metre rule: 1 mm resolution, read perpendicular to avoid parallax, quote to half a division.',
      'Vernier: reading = main-scale mark + (coinciding division &times; 0.01 cm); least count 0.1 mm.',
      'Micrometer: reading = sleeve + (thimble division &times; 0.01 mm); close with the ratchet.',
      'True reading = raw reading &minus; zero error; record the zero error before measuring.',
      'Display resolution is not measurement uncertainty — hand timing is &plusmn;0.2 s regardless of the 0.01 s display.'
    ],
    misconceptions: [
      { wrong: 'A digital stopwatch reading to 0.01 s measures time intervals to 0.01 s.', right: 'The display resolves 0.01 s, but your reaction time (~0.2 s to start and stop) dominates. The honest uncertainty for one hand-timed interval is about &plusmn;0.2 s, and only repeated timing reduces it.' },
      { wrong: 'Zero error means the instrument is broken and unusable.', right: 'It means the instrument is <em>uncorrected</em>. Measure the zero error by closing the jaws, then subtract it from every reading. Broken is when the scale is bent or the slide sticks.' },
      { wrong: 'The vernier reading is whatever division on the vernier scale is nearest to aligning.', right: 'Only the <em>exactly</em> coinciding division counts — that is the entire design of the vernier. Where two divisions seem equally close, record the ambiguity as genuine uncertainty (&plusmn;0.01 cm).' }
    ],
    checks: [
      {
        q: 'A vernier caliper reads main mark 4.2 cm with the 7th division coinciding. The raw reading is',
        options: ['4.27 cm', '4.9 cm', '4.207 cm', '4.27 mm'],
        answer: 0,
        why: '4.20 cm + 7 &times; 0.01 cm = 4.27 cm. The coincidence replaces the doubtful second decimal with an exact count of 0.01 cm steps.'
      },
      {
        q: 'A micrometer (no zero error) shows sleeve 5.5 mm and thimble 28. The reading is',
        options: ['5.53 mm', '5.78 mm', '5.028 mm', '8.5 mm'],
        answer: 1,
        why: '5.5 mm + 28 &times; 0.01 mm = 5.5 + 0.28 = 5.78 mm. The thimble contributes hundredths of a millimetre, not thousandths.'
      },
      {
        q: 'With jaws closed, a caliper reads +0.04 cm. A rod then measures a raw 3.10 cm. The true diameter is',
        options: ['3.14 cm', '3.06 cm', '3.10 cm', '2.96 cm'],
        answer: 1,
        why: 'Positive zero error inflates every reading, so subtract: 3.10 &minus; 0.04 = 3.06 cm. The instrument was reading 0.04 cm too large the whole session.'
      }
    ],
    faq: [
      { q: 'Why does the vernier work — what is really happening?', a: 'Because vernier divisions are 0.9 mm, the k-th division sits 0.1k mm from the nearest main mark. When the k-th division coincides, the jaws\u2019 fractional offset is exactly 0.1k mm. The scale performs a mechanical comparison instead of asking your eye to estimate.' },
      { q: 'When must I use the ratchet on a micrometer?', a: 'Every time you close it on an object. The ratchet slips at a fixed torque, giving repeatable, gentle contact. Fingertip closing squeezes soft objects and strains the screw — both make readings systematically too small.' },
      { q: 'My caliper has a 20-division vernier, not 10. What changes?', a: 'The least count becomes 1 mm &minus; 19/20 mm = 0.05 mm, read as coinciding division &times; 0.05 mm. Always compute the least count from the scales in front of you rather than assuming 0.01 cm.' }
    ]
  };

  /* ============================== 1.6 Accuracy, Precision & Errors ============================== */
  N.content['accuracy-precision-errors'] = {
    intro: [
      'Two archers shoot ten arrows each. The first groups every arrow within a coin\u2019s width — around a point two rings left of the bullseye. The second scatters arrows across the whole target, centred on the bullseye on average. Which archer is "better"? The question is genuinely ambiguous, and physics resolves it by splitting the compliment in two: the first archer is <strong>precise</strong> but inaccurate; the second is <strong>accurate</strong> on average but imprecise.',
      'The same two words describe every measurement ever made, and confusing them is the most expensive vocabulary error in experimental science. This lesson defines accuracy and precision independently, then classifies the enemies of each — systematic errors that drag all readings the same direction, and random errors that scatter them — and closes with the arithmetic of repeated readings: mean and spread.'
    ],
    sections: [
      {
        heading: 'Two independent qualities',
        body: [
          '<strong>Accuracy</strong> is closeness to the true value. <strong>Precision</strong> is closeness of repeated readings to one another — the scatter, or repeatability, of the measurement process. They are independent because a measurement can be tight around the wrong place, loose around the right place, tight around the right place (the goal), or loose around the wrong place (the disaster).',
          'In numbers: accuracy is judged against the (often unknown) true value, while precision is judged purely among the readings themselves. That asymmetry has a practical consequence — you can always <em>measure</em> precision from your own data by repeating, but you can only <em>infer</em> accuracy by hunting down systematic errors, calibrating against a standard, or comparing with another method entirely.'
        ]
      },
      {
        heading: 'Systematic errors: same direction every time',
        body: [
          'A systematic error shifts every reading by the same amount or in the same direction. The classics: an uncorrected zero error on a caliper, a stopwatch that runs slow, a ruler whose end is worn, a thermometer immersed to the wrong depth, and — the most universal — reading a scale at an angle so parallax always biases one way. If you weigh yourself on a scale that reads 2 kg heavy, taking two hundred readings will not help: the average is still 2 kg heavy.',
          'The defences against systematic error are structural, not statistical. Calibrate against a known standard (a known mass, a gauge block, the melting point of ice); check the zero before measuring; swap the technique and see if the answer moves. A result that survives a change of method has earned some trust — a result that never met an alternative method has not.'
        ]
      },
      {
        heading: 'Random errors: scatter both ways',
        body: [
          'Random errors scatter readings around some centre, now high, now low. Their sources are the small uncontrollables of laboratory life: the wobble in your sighting angle, the millisecond jitter in starting and stopping a stopwatch, flickers in mains voltage, drafts on a balance. One reading is untrustworthy; many readings have a trustworthy centre.',
          'The statistics is kind here: averaging n readings reduces the random scatter of the <em>mean</em> roughly as 1/&radic;n. Four readings halve the scatter of the average; sixteen quarter it. This is why repeat-and-average is the standard response to noise — and why it is powerless against bias, which does not average away.'
        ]
      },
      {
        heading: 'Mean and spread of repeated readings',
        body: [
          'Given n repeated readings x<sub>1</sub>, x<sub>2</sub>, &hellip;, x<sub>n</sub>, the best estimate of the true value is the mean: x&#772; = (x<sub>1</sub> + x<sub>2</sub> + &hellip; + x<sub>n</sub>)/n. The uncertainty attached to it is estimated from the spread of the raw readings, and the working rule at this level is half the range: &Delta;x &asymp; (x<sub>max</sub> &minus; x<sub>min</sub>)/2.',
          'Work the standard example: readings 12.1, 12.3, 12.2, 12.4 cm. Mean = (12.1 + 12.3 + 12.2 + 12.4)/4 = 49.0/4 = 12.25 cm. Spread = (12.4 &minus; 12.1)/2 = 0.15 cm. The result is quoted as 12.25 &plusmn; 0.15 cm (with the caveat that the uncertainty is usually rounded to one significant figure and the mean to match its decimal places: 12.25 &plusmn; 0.15 keeps both at two decimals, which is already consistent). The spread rule deliberately overestimates for many readings, which is the safe direction for an uncertainty to err.'
        ]
      },
      {
        heading: 'Reading the four-way table',
        body: [
          'Every experimental situation lands in one of four cells. Tight and centred: accurate and precise — the ideal; quote the mean and a small spread. Tight but off-centre: precise, inaccurate; suspect a zero error or calibration issue and hunt it, because averaging will not move the centre. Loose but centred: accurate on average, imprecise; take more readings and average. Loose and off-centre: neither; fix technique before trusting anything.',
          'The diagnosis step is what examiners actually test. Given a table of repeated readings and the true value, compute the mean and the spread, compare mean to truth (accuracy question) and spread to itself (precision question), and name the likely culprit — a constant offset means systematic; pure scatter means random.'
        ]
      }
    ],
    workedExample: {
      problem: 'The length of a metal rod is measured five times: 8.42, 8.36, 8.44, 8.38, 8.40 cm (true value 8.71 cm). Find the mean and spread, and diagnose the measurement.',
      solution: [
        'Step 1 — mean: x&#772; = (8.42 + 8.36 + 8.44 + 8.38 + 8.40)/5 = 42.00/5 = 8.40 cm.',
        'Step 2 — spread: x<sub>max</sub> = 8.44, x<sub>min</sub> = 8.36, so &Delta;x &asymp; (8.44 &minus; 8.36)/2 = 0.04 cm.',
        'Step 3 — precision: readings span only 0.08 cm, so the process is precise.',
        'Step 4 — accuracy: mean 8.40 cm versus true 8.71 cm — off by 0.31 cm, eight times the spread.',
        'Answer: 8.40 &plusmn; 0.04 cm as measured, but the measurement is precisely wrong: a tight cluster far from the truth is the signature of a systematic error (here, a zero error of about &minus;0.31 cm).'
      ]
    },
    keyPoints: [
      'Accuracy = closeness to the true value; precision = closeness of repeated readings to each other.',
      'Systematic errors (zero error, calibration, parallax at a fixed angle) shift all readings the same way.',
      'Random errors (reaction time, sighting wobble, noise) scatter readings and are reduced by averaging.',
      'Averaging never removes a systematic error — calibration and method changes do.',
      'Mean: x&#772; = &Sigma;x/n; spread rule: &Delta;x &asymp; (x<sub>max</sub> &minus; x<sub>min</sub>)/2.',
      'A tight cluster far from the true value means: precise but inaccurate — hunt the systematic error.'
    ],
    misconceptions: [
      { wrong: 'A precise instrument is an accurate one.', right: 'Precision says nothing about truth. A caliper with an uncorrected +0.04 cm zero error gives beautifully repeatable readings that are all wrong by the same 0.04 cm.' },
      { wrong: 'Taking many readings and averaging removes all errors.', right: 'Averaging attacks random scatter only, and even that only as 1/&radic;n. A systematic bias survives any amount of averaging, fully intact.' },
      { wrong: 'If readings disagree, one of them must be a mistake.', right: 'Genuine random error produces disagreement without any single reading being a mistake. A mistake is a dropped digit or misread scale; scatter is the honest signature of noise, and the correct response is to keep all readings and average.' }
    ],
    checks: [
      {
        q: 'Readings of a quantity known to be 12.00 cm come back 13.92, 13.94, 13.91, 13.93 cm. The situation is',
        options: ['accurate and precise', 'precise but inaccurate', 'accurate but imprecise', 'neither accurate nor precise'],
        answer: 1,
        why: 'The readings agree within 0.03 cm — excellent precision — but sit 1.9 cm from the truth. Textbook systematic error; averaging 13.92 cm forever will never reach 12.00 cm.'
      },
      {
        q: 'The spread (random uncertainty) of the readings 12.1, 12.3, 12.2, 12.4 cm is',
        options: ['0.30 cm', '0.15 cm', '0.05 cm', '0.075 cm'],
        answer: 1,
        why: '&Delta;x &asymp; (x<sub>max</sub> &minus; x<sub>min</sub>)/2 = (12.4 &minus; 12.1)/2 = 0.3/2 = 0.15 cm. The full range is 0.3 cm; half of it is the working uncertainty.'
      },
      {
        q: 'Which action reduces random error in a hand-timed sprint?',
        options: ['Calibrating the stopwatch against a radio time signal', 'Having the same timer repeat the timing and averaging', 'Using a stopwatch with more display digits', 'Subtracting a previously measured reaction time'],
        answer: 1,
        why: 'Repeated timing plus averaging attacks the scatter of reaction time (as 1/&radic;n). Calibration fixes bias, extra digits resolve nothing human thumbs cannot deliver, and subtracting a reaction time is an attempt to remove a systematic offset.'
      }
    ],
    faq: [
      { q: 'Can a measurement be accurate without being precise?', a: 'Yes — many scattered readings can average almost exactly onto the true value. The single best estimate is then excellent, but any one reading is poor, and you must quote a large uncertainty to be honest about it.' },
      { q: 'Why use half the range instead of the standard deviation?', a: 'At this level the half-range rule is the agreed working convention: it is simple, needs no statistics tables, errs on the cautious side for small samples, and matches what the syllabus expects. A-level and beyond replace it with the standard deviation.' },
      { q: 'Is parallax systematic or random?', a: 'It depends how you sight. Always reading from the same wrong angle gives a constant offset — systematic. Uncontrolled sighting that varies trial to trial contributes scatter — random. The cure for both is the same: eye level with the reading.' }
    ]
  };

  /* ============================== 1.7 Uncertainty in Measurements ============================== */
  N.content['uncertainty'] = {
    intro: [
      'No measurement is a single number. When you write L = 4.5 cm you are really asserting an interval — "the true length lies between 4.4 and 4.6 cm" — and honest physics carries that interval through every calculation built on it. <strong>Uncertainty propagation</strong> is the set of rules that tells you how intervals combine: what happens to the uncertainty of a product, a difference, a power.',
      'The rules are few, learnable, and — once you see why they exist — almost obvious. Sums and differences move uncertainties around in <em>absolute</em> terms; products, quotients and powers move them in <em>percentage</em> terms. Half of all student mistakes reduce to reaching for the wrong currency at the wrong step, so this lesson keeps the two ledgers visibly separate throughout.'
    ],
    sections: [
      {
        heading: 'Absolute, fractional and percentage uncertainty',
        body: [
          'A measurement is quoted as value &plusmn; absolute uncertainty: L = 4.5 &plusmn; 0.1 cm means the true value is believed to lie in [4.4, 4.6] cm. The same information rescales: the fractional uncertainty is &Delta;x/x = 0.1/4.5 &asymp; 0.022, and the percentage uncertainty is %U = (&Delta;x/x) &times; 100% &asymp; 2.2%.',
          'The three forms carry identical information, but each is natural in a different place. Absolute uncertainty belongs to sums and differences (centimetres add to centimetres); percentage uncertainty belongs to products, quotients and powers. Converting between them is trivial arithmetic, and fluency in that conversion is half of this topic: %U = &Delta;x/x &times; 100% forward, &Delta;x = x &times; %U/100 back.'
        ]
      },
      {
        heading: 'Sums and differences: absolute uncertainties add',
        body: [
          'Add two lengths, A = 4.5 &plusmn; 0.1 cm and B = 6.3 &plusmn; 0.1 cm, and the worst cases bracket the answer: the sum could be as large as 4.6 + 6.4 = 11.0 and as small as 4.4 + 6.2 = 10.6, so A + B = 10.8 &plusmn; 0.2 cm. The uncertainties added, even though nothing was subtracted. The rule: &Delta;(A &plusmn; B) = &Delta;A + &Delta;B — always the sum of the absolute uncertainties.',
          'The subtraction case is where intuition fails and marks are lost. Compute A &minus; B = 4.5 &minus; 6.3 = &minus;1.8 cm; the uncertainty is still 0.1 + 0.1 = 0.2 cm. Subtracting nearly equal quantities makes this brutal: two lengths 200.0 &plusmn; 0.1 cm and 199.0 &plusmn; 0.1 cm differ by 1.0 &plusmn; 0.2 cm — inputs accurate to 0.05% produce a difference uncertain by 20%. Cancellation is the enemy of precision, and the rule warns you before your calculator hides it.'
        ]
      },
      {
        heading: 'Products and quotients: percentage uncertainties add',
        body: [
          'Multiply L = 4.5 &plusmn; 0.1 cm by W = 6.3 &plusmn; 0.1 cm for a rectangle\u2019s area. The nominal value is A = 4.5 &times; 6.3 = 28.35 cm<sup>2</sup>. The uncertainties combine in percentage currency: %U(L) = 0.1/4.5 &times; 100% = 2.22% and %U(W) = 0.1/6.3 &times; 100% = 1.59%, so %U(A) = 2.22% + 1.59% = 3.81%. Convert back: &Delta;A = 28.35 &times; 0.0381 &asymp; 1.08 cm<sup>2</sup>.',
          'Quotients follow the same rule — percentage uncertainties still add, they do not subtract. Dividing by an uncertain quantity is pouring in uncertainty, not cancelling it. The full procedure for any product or quotient: compute the nominal value from the measured values; convert each input\u2019s uncertainty to a percentage; add the percentages; convert the total back to an absolute uncertainty on the nominal result.'
        ]
      },
      {
        heading: 'Powers and the propagation workflow',
        body: [
          'Raising a measurement to a power n multiplies its percentage uncertainty by n: %U(x<sup>n</sup>) = n &times; %U(x). A period T = 2.0 &plusmn; 0.05 s has %U = 2.5%; then T<sup>2</sup> = 4.0 s<sup>2</sup> carries %U = 2 &times; 2.5% = 5%, an absolute &Delta; = 0.2 s<sup>2</sup>, so T<sup>2</sup> = 4.0 &plusmn; 0.2 s<sup>2</sup>. Square roots halve it: %U(&radic;x) = &frac12; %U(x).',
          'Formulas are walked factor by factor. The pendulum period T = 2&pi;&radic;(L/g) with L = 1.000 &plusmn; 0.005 m (%U = 0.5%) and g = 9.8 &plusmn; 0.1 m/s<sup>2</sup> (%U &asymp; 1.0%) propagates as %U(T) = &frac12;(0.5% + 1.0%) = 0.75%. The constant 2&pi; is exact and contributes nothing. This "write the formula, apply one rule per operation" workflow is exactly what the uncertainty workbench below automates, step visible at every stage.'
        ]
      },
      {
        heading: 'Reporting results honestly',
        body: [
          'Two rounding conventions close the topic. Uncertainties are conventionally quoted to one significant figure, rounded <em>up</em> when borderline (caution should not shrink), and the value is then rounded to the same decimal place as its uncertainty. The area example closes as A = 28.4 &plusmn; 1.1 cm<sup>2</sup>: &Delta;A = 1.08 becomes 1.1 (one s.f., up), and 28.35 follows to one decimal place.',
          'Never report more precision than the propagated uncertainty supports, and never less: the uncertainty and the value\u2019s last digit must share their decimal place. A result written as 28.35 &plusmn; 1.08 cm<sup>2</sup> claims more certainty than the inputs contain, while 28 &plusmn; 1 cm<sup>2</sup> throws away a digit the measurements genuinely earned.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rectangle is measured as L = 4.5 &plusmn; 0.1 cm and W = 6.3 &plusmn; 0.1 cm. Find its area with its propagated uncertainty, properly rounded.',
      solution: [
        'Step 1 — nominal value: A = L &times; W = 4.5 &times; 6.3 = 28.35 cm<sup>2</sup>.',
        'Step 2 — convert inputs to %U: %U(L) = 0.1/4.5 &times; 100% = 2.22%; %U(W) = 0.1/6.3 &times; 100% = 1.59%.',
        'Step 3 — apply the product rule: %U(A) = 2.22% + 1.59% = 3.81%.',
        'Step 4 — back to absolute: &Delta;A = 28.35 &times; 3.81/100 = 1.08 cm<sup>2</sup>.',
        'Step 5 — round for reporting: &Delta;A &rarr; 1.1 cm<sup>2</sup> (one s.f.), A &rarr; 28.4 cm<sup>2</sup> (matching decimal place).',
        'Answer: A = 28.4 &plusmn; 1.1 cm<sup>2</sup>. Check: 28.4/1.1 is about 3.7% — consistent with the 3.81% we propagated, so value and uncertainty now tell one coherent story.'
      ]
    },
    keyPoints: [
      'Quote measurements as value &plusmn; &Delta;x; %U = (&Delta;x/x) &times; 100%, and &Delta;x = x &times; %U/100.',
      'Sums and differences: absolute uncertainties add — &Delta;(A &plusmn; B) = &Delta;A + &Delta;B, even for subtraction.',
      'Products and quotients: percentage uncertainties add — %U(AB) = %U(A) + %U(B), and likewise for A/B.',
      'Powers: %U(x<sup>n</sup>) = n &times; %U(x); roots halve it: %U(&radic;x) = &frac12; %U(x).',
      'Exact constants (2, &pi;, counts) carry no uncertainty.',
      'Report uncertainty to one significant figure (rounded up) and the value to the matching decimal place: 28.4 &plusmn; 1.1 cm<sup>2</sup>.'
    ],
    misconceptions: [
      { wrong: 'When you subtract two measurements, their uncertainties subtract too.', right: 'Absolute uncertainties always add — worst case rules. Subtracting 6.3 &plusmn; 0.1 and 4.5 &plusmn; 0.1 gives 1.8 &plusmn; 0.2 cm, not &plusmn; 0 cm. If uncertainties cancelled, every difference would be perfectly known.' },
      { wrong: 'Multiplying two 1% measurements gives a 1% product — errors wash out.', right: 'Percentage uncertainties add under multiplication: two 1% inputs give a 2% product. Uncertainty only ever grows through calculation, never shrinks (the factor 1/&radic;n reduction belongs to averaging repeated readings, a different tool).' },
      { wrong: 'The uncertainty of T&sup2; is the same as that of T.', right: 'Squaring doubles the percentage uncertainty: %U(T<sup>2</sup>) = 2&times;%U(T). That is why experiments that measure T<sup>2</sup> against L plot the square — it concentrates the physics but doubles the relative noise.' }
    ],
    checks: [
      {
        q: 'Two resistors R<sub>1</sub> = 100 &plusmn; 1 &Omega; and R<sub>2</sub> = 50 &plusmn; 1 &Omega; are connected in series. The total resistance is',
        options: ['150 &plusmn; 1 &Omega;', '150 &plusmn; 2 &Omega;', '150 &plusmn; 0.5 &Omega;', '150 &plusmn; 1.5 &Omega;'],
        answer: 1,
        why: 'Series is addition, so absolute uncertainties add: 1 + 1 = 2 &Omega;. The nominal value is 100 + 50 = 150 &Omega;.'
      },
      {
        q: 'A time is measured as T = 2.0 &plusmn; 0.1 s. The percentage uncertainty of T<sup>2</sup> is',
        options: ['5%', '10%', '2.5%', '20%'],
        answer: 1,
        why: '%U(T) = 0.1/2.0 &times; 100% = 5%; squaring doubles it: %U(T<sup>2</sup>) = 2 &times; 5% = 10%. T<sup>2</sup> = 4.0 &plusmn; 0.4 s<sup>2</sup>.'
      },
      {
        q: 'Which propagation chain is correct for P = V<sup>2</sup>/R?',
        options: ['%U(P) = %U(V) + %U(R)', '%U(P) = 2&times;%U(V) + %U(R)', '%U(P) = 2&times;%U(V) &minus; %U(R)', '%U(P) = %U(V)/2 + %U(R)'],
        answer: 1,
        why: 'Walk the formula: V<sup>2</sup> doubles %U(V), then division by R adds %U(R). Every operation only ever adds uncertainty in its own currency.'
      }
    ],
    faq: [
      { q: 'Why do we always add uncertainties — isn\u2019t that worst-case pessimism?', a: 'It is deliberately conservative and it is the syllabus convention. Statistically, independent random errors combine in quadrature (&radic;(&Delta;A&sup2; + &Delta;B&sup2;)), which is smaller, but quoting the worst case guarantees your interval contains the truth even when errors conspire. Board-level marking expects the simple sum.' },
      { q: 'How do I handle a formula with both sums and products?', a: 'Work from the inside out, one operation at a time, converting currency as needed: sum the inner terms with absolute rules, then feed the result into the product rules as a percentage. The workbench lab below shows every intermediate step of exactly this workflow.' },
      { q: 'Does an uncertainty of &plusmn; 0.1 cm mean I made a 0.1 cm mistake?', a: 'No — it quantifies the honest limits of the measurement process (resolution, scatter, propagation), not a blunder. A mistake is a wrong reading; an uncertainty is the width of your honest claim about a correctly made reading.' }
    ]
  };

  /* ============================== 1.8 Significant Figures & Rounding ============================== */
  N.content['significant-figures'] = {
    intro: [
      'The digits you write are a promise. "4.50 m" promises the tenths and hundredths are trustworthy; "4.5 m" promises only the tenths. Same value, different honesty — and the difference is not cosmetic, because every calculation inherits the weakest promise of its inputs. <strong>Significant figures</strong> are the bookkeeping system for those promises.',
      'This lesson has three parts: counting significant figures correctly (the zero rules carry all the difficulty), rounding to a stated number of them, and applying the two arithmetic rules — fewest significant figures after multiplication and division, fewest decimal places after addition and subtraction. Both rules exist for the same reason: a chain is only as strong as its least-informed link.'
    ],
    sections: [
      {
        heading: 'Counting: the three zero rules',
        body: [
          'Non-zero digits are always significant — that much is easy. The difficulty is zeros, and there are exactly three cases. <strong>Leading zeros</strong> merely locate the decimal point and never count: 0.00450 m has its first significant figure at the 4. <strong>Captive zeros</strong> sandwiched between non-zero digits always count: 5.008 m has four significant figures. <strong>Trailing zeros</strong> count only when a decimal point is present: 2.0 m (two s.f.), 1.200 m (four s.f.), but 1200 m is ambiguous — two, three or four — which is why careful writers break the tie with standard form: 1.2&times;10<sup>3</sup> m.',
          'So 0.00450 m carries three significant figures (the 4, the 5, and the trailing zero after the decimal point), and its implied claim is "between 0.004495 and 0.004505 m". Counting is not pedantry; it is reading the promise the writer made.'
        ]
      },
      {
        heading: 'Rounding to significant figures',
        body: [
          'To round to n significant figures: keep the first n digits beginning at the first non-zero one, and drop the rest, rounding the kept digit up if the first dropped digit is 5 or more. Thus 0.004567 to 2 s.f. keeps the 4 and the 5, and the following 6 bumps the 5 up, giving 0.0046. Similarly 1234.5 to 2 s.f. keeps the 1 and the 2 and rounds down (next digit 3), giving 1200 — written 1.2&times;10<sup>3</sup> to be unambiguous.',
          'Two disciplines make rounding safe. Round only once, at the very end of a calculation: intermediate roundings compound their damage, so carry one or two <strong>guard digits</strong> through your working. And when the digit to drop is exactly 5, round up (the school convention); note that rounding uncertainty of &plusmn; half a unit in the last kept place is itself an uncertainty, which is why the previous lesson\u2019s rules take priority whenever you actually know your uncertainties.'
        ]
      },
      {
        heading: 'Rule one: multiplication and division',
        body: [
          'After multiplying or dividing, the result keeps the fewest significant figures among its inputs. The reason is the percentage-uncertainty logic of the previous lesson: fewer significant figures means larger percentage uncertainty, and a product\u2019s percentage uncertainty is set by its weakest input.',
          'Example: 2.0 m &times; 3.45 m. The calculator says 6.90 m<sup>2</sup>, but 2.0 m carries only two significant figures, so the honest product is 6.9 m<sup>2</sup> — not 6.90, which would claim a trustworthiness the 2.0 m measurement never had. Note that exact numbers are exempt: counting 3 identical tiles multiplies by an exact 3, and &pi;, 2 and unit definitions (1 m = 100 cm) never limit the result.'
        ]
      },
      {
        heading: 'Rule two: addition and subtraction',
        body: [
          'After adding or subtracting, the result keeps the fewest <em>decimal places</em> among its inputs — decimal places, not significant figures, because addition aligns columns rather than multiplying relative errors. The absolute uncertainty of a sum is set by the coarsest input, and decimal places are the visible proxy for absolute coarseness.',
          'Example: 12.3 s + 0.045 s. The calculator says 12.345 s, but 12.3 s is quoted only to tenths, so the sum is 12.3 s — the milliseconds were never real information at the tenths level. The mixed example that shows both rules in one problem: a 2.0 m &times; 3.45 m rectangle has area 6.9 m<sup>2</sup> (multiplication rule) but perimeter 2.0 + 2.0 + 3.45 + 3.45 = 10.90 &rarr; 10.9 m (addition rule, because the tenths column is the weakest).'
        ]
      },
      {
        heading: 'Choosing how many to quote',
        body: [
          'When a question specifies "give your answer to 3 significant figures", obey it exactly — stated precision overrides the arithmetic rules. When nothing is stated, follow the rules: match the weakest input for multiplication chains, the coarsest decimal place for sums. When you genuinely know your uncertainties (from the previous lesson), the uncertainty itself decides: quote the value to the decimal place of its &Delta;x.',
          'A final discipline: never let intermediate display truncation eat your guard digits. Calculators showing 8 digits are generous; spreadsheets and mental arithmetic are not. The professional habit is to write intermediate values with one extra digit beyond what will be reported, and round exactly once at the end.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rectangle measures 2.0 m by 3.45 m. Quote its area and its perimeter to honest precision.',
      solution: [
        'Step 1 — count input precision: 2.0 m has 2 s.f.; 3.45 m has 3 s.f.',
        'Step 2 — area (multiplication): A = 2.0 &times; 3.45 = 6.90 m<sup>2</sup> on the calculator.',
        'Step 3 — apply the fewest-s.f. rule: the 2 s.f. input caps the product, so A = 6.9 m<sup>2</sup>.',
        'Step 4 — perimeter (addition): P = 2.0 + 2.0 + 3.45 + 3.45 = 10.90 m on the calculator.',
        'Step 5 — apply the fewest-decimal-places rule: the 2.0 m inputs are quoted to tenths, so P = 10.9 m.',
        'Answer: A = 6.9 m<sup>2</sup> (2 s.f.) and P = 10.9 m (1 d.p.). Check: the two rules gave two different precisions for the same rectangle — because area inherits relative error while perimeter inherits absolute error.'
      ]
    },
    keyPoints: [
      'Leading zeros never count; captive zeros always count; trailing zeros count only with a decimal point.',
      '0.00450 has 3 s.f.; 2.0 has 2; 1.200 has 4; 1200 is ambiguous — write 1.2&times;10<sup>3</sup>.',
      'Multiplication/division: result keeps the fewest significant figures of any input — 2.0 &times; 3.45 &rarr; 6.9.',
      'Addition/subtraction: result keeps the fewest decimal places — 12.3 + 0.045 &rarr; 12.3.',
      'Exact numbers (counts, &pi;, 2, unit definitions) do not limit the result.',
      'Carry guard digits through working; round once, at the end.'
    ],
    misconceptions: [
      { wrong: '0.00450 has six significant figures — one per character written.', right: 'Leading zeros are placeholders marking the scale, not measurements. Only 4, 5 and the trailing zero (after the decimal point) are significant: three s.f.' },
      { wrong: 'Trailing zeros never count, so 2.0 and 2 are the same statement.', right: 'With a decimal point present, trailing zeros count: 2.0 (two s.f.) claims tenths are known, 2 (one s.f.) claims only whole units. The writer of 2.0 knew something the writer of 2 did not.' },
      { wrong: 'After 12.3 + 0.045 I should round to 2 significant figures because 12.3 has 3 s.f. and 0.045 has 2.', right: 'Addition follows decimal places, not significant figures. 12.3 is precise to tenths; the thousandths of 0.045 cannot survive that column, so the sum is 12.3 s.' }
    ],
    checks: [
      {
        q: 'How many significant figures are in 0.00450 m?',
        options: ['3', '5', '6', '2'],
        answer: 0,
        why: 'The two leading zeros and the zero before the decimal are placeholders. Significant: 4, 5, and the trailing zero (decimal point present) — three in total.'
      },
      {
        q: 'Compute 2.0 &times; 3.45 and report honestly.',
        options: ['6.90', '6.9', '7', '6.900'],
        answer: 1,
        why: 'Multiplication caps the product at the fewest significant figures of the inputs: 2 s.f. from 2.0. So 6.9 — 6.90 would overclaim, 7 would underclaim.'
      },
      {
        q: 'A jogger runs 12.3 s for the first lap and 0.045 s is added electronically for a late start. The honest total is',
        options: ['12.345 s', '12.3 s', '12.35 s', '12 s'],
        answer: 1,
        why: 'Addition rounds to the fewest decimal places: 12.3 s is known to tenths only, so the total is 12.3 s. The extra 0.045 s is real but smaller than the tenths resolution of the measurement.'
      }
    ],
    faq: [
      { q: 'What about numbers like 100 — how many significant figures?', a: 'Without a decimal point it is ambiguous (1, 2 or 3). If precision matters, write 1.0&times;10<sup>2</sup> (2 s.f.) or 100. (three, with the decimal point). In a formula, a bare 100 from a definition or count is exact.' },
      { q: 'Does 5 round up or down when it is exactly the dropped digit?', a: 'The school convention rounds it up, so 6.75 to 2 s.f. is 6.8. (Some statistical traditions round to the even digit; examinations expect the simple rule unless they say otherwise.)' },
      { q: 'Why do the two arithmetic rules differ?', a: 'Multiplication compounds <em>relative</em> error, tracked by significant figures; addition compounds <em>absolute</em> error, tracked by decimal places. One system per error currency — which is also exactly how the uncertainty rules of the previous lesson divide.' }
    ]
  };

  /* ============================== 1.9 Dimensional Analysis ============================== */
  N.content['dimensional-analysis'] = {
    intro: [
      'You are halfway through an algebra-heavy derivation when a suspicion arrives: did I drop a factor of t, or square something that should have stayed linear? Rather than redo three pages, you ask one question — <em>do the dimensions still balance?</em> If mass, length and time do not appear with matching powers on both sides, the formula cannot be right, and the error is caught in seconds. That is dimensional analysis: algebra checking by bookkeeping.',
      'The method is more than a spell-checker. Given nothing but a list of the variables a phenomenon depends on, dimensional analysis can <em>derive</em> the structure of the governing formula — famously producing T &prop; &radic;(L/g) for the pendulum before any mechanics is done at all. And its blind spot (the dimensionless constants it cannot see) is itself a lesson in what physics actually does.'
    ],
    sections: [
      {
        heading: 'Dimensions are not units',
        body: [
          'The <em>dimension</em> of a mechanical quantity is its recipe in terms of mass M, length L and time T, independent of the unit system. Speed is L T<sup>-1</sup> whether measured in m/s, km/h or furlongs per fortnight — the units convert, the dimension is invariant. Writing [v] = L T<sup>-1</sup> says "any speed has the dimension of length over time".',
          'Dimensions come from defining equations. Velocity is distance over time: [v] = L/T. Acceleration is velocity over time: [a] = L T<sup>-2</sup>. Force is mass times acceleration: [F] = M L T<sup>-2</sup>. Work is force times distance: [W] = M L<sup>2</sup> T<sup>-2</sup>. Pressure is force over area: [P] = M L<sup>-1</sup> T<sup>-2</sup>. Density is mass over volume: [&rho;] = M L<sup>-3</sup>. Learn to derive these on demand rather than memorize them — the derivation is one line each.'
        ]
      },
      {
        heading: 'Testing homogeneity',
        body: [
          'A physically meaningful equation must be <strong>dimensionally homogeneous</strong>: every additive term shares the dimension of both sides. Test the familiar v = v<sub>0</sub> + at: [v] = [v<sub>0</sub>] = L T<sup>-1</sup>, and [at] = (L T<sup>-2</sup>)(T) = L T<sup>-1</sup>. All terms agree — the equation passes. Test the corrupted v = v<sub>0</sub> + at<sup>2</sup>: the last term is (L T<sup>-2</sup>)(T<sup>2</sup>) = L, a pure length that cannot join two speeds. The formula is wrong, and no amount of numerical substitution would have rescued it.',
          'The check extends to derived quantities inside equations. In v<sup>2</sup> = v<sub>0</sub><sup>2</sup> + 2aS, the term aS has dimension (L T<sup>-2</sup>)(L) = L<sup>2</sup> T<sup>-2</sup>, which is exactly the dimension of a squared speed — so the equation is homogeneous, and you can even read off the dimension of a itself if v<sup>2</sup> and S were known: [a] = L<sup>2</sup>T<sup>-2</sup>/L = L T<sup>-2</sup>.'
        ]
      },
      {
        heading: 'Deriving the pendulum period',
        body: [
          'Dimensional analysis becomes creative when you ask what a quantity can depend on. The period T of a pendulum might plausibly depend on its mass m, its length L and the gravitational strength g: assume T = C m<sup>a</sup> L<sup>b</sup> g<sup>c</sup>, with C a dimensionless constant. Now demand dimensional balance in each dimension separately.',
          'Mass: the left side has no M, so a = 0 — the period cannot depend on mass. Length: b + c = 0 (both L and g supply a length). Time: only g contributes time, as T<sup>-2</sup>, so &minus;2c = 1, giving c = &minus;&frac12; and then b = +&frac12;. The conclusion: T = C&radic;(L/g) — the exact structure of the true formula, obtained with no mechanics at all. The full theory supplies C = 2&pi;, which no dimensional argument could ever produce.'
        ]
      },
      {
        heading: 'What the method cannot do',
        body: [
          'Dimensionless constants are invisible to it. The &frac12; in S = vt + &frac12;at<sup>2</sup>, the 2&pi; in the pendulum, the 4&pi; in Coulomb-like laws — pure numbers carry no M, L or T, so dimensional bookkeeping is blind to them, and only experiment or full derivation recovers their values.',
          'It is also a filter, not a proof. An equation can be homogeneous and still wrong: v<sup>2</sup> = v<sub>0</sub><sup>2</sup> + 2aS is homogeneous, and so is the invented v<sup>2</sup> = v<sub>0</sub><sup>2</sup> + 2aS<sup>2</sup>/S — trivially — but so is F = ma<sup>2</sup>/a. Homogeneity is a necessary condition. It catches the algebra slips that break dimensions (the majority of careless errors), not the conceptual errors that preserve them.'
        ]
      },
      {
        heading: 'Using it as a working habit',
        body: [
          'The professional habit: after deriving or recalling any formula, spend five seconds checking dimensions before substituting numbers. Every term of every equation, every side against every other. The check costs nothing, requires no data, and catches exactly the class of error that numeric answers hide — because a dimensionally wrong formula can still produce plausible-looking numbers.',
          'The same habit works forward, as a memory aid. Forget how period scales with length? Dimension says &radic;(L/g), so quadrupling the length doubles the period — and that scaling conclusion is trustworthy even when the constant is forgotten. Dimensions constrain; constants complete.'
        ]
      }
    ],
    workedExample: {
      problem: 'A student writes v<sup>2</sup> = v<sub>0</sub><sup>2</sup> + 2aS. (a) Show the equation is dimensionally homogeneous. (b) Hence deduce the dimensions of a.',
      solution: [
        'Step 1 — left side: [v<sup>2</sup>] = (L T<sup>-1</sup>)<sup>2</sup> = L<sup>2</sup> T<sup>-2</sup>.',
        'Step 2 — first term right: [v<sub>0</sub><sup>2</sup>] = L<sup>2</sup> T<sup>-2</sup> — matches.',
        'Step 3 — second term right: [aS] = (L T<sup>-2</sup>) &times; (L) = L<sup>2</sup> T<sup>-2</sup> — matches. The equation is homogeneous.',
        'Step 4 — deduce [a]: from aS having the dimension of a squared speed, [a] = [v<sup>2</sup>]/[S] = L<sup>2</sup> T<sup>-2</sup> / L.',
        'Answer: [a] = L T<sup>-2</sup> — the dimension of acceleration, as expected. Check: the 2 in "2aS" is dimensionless and played no role; the method sees structure, not constants.'
      ]
    },
    keyPoints: [
      'Dimensions M, L, T are unit-independent: [v] = L T<sup>-1</sup>, [a] = L T<sup>-2</sup>, [F] = M L T<sup>-2</sup>, [W] = M L<sup>2</sup> T<sup>-2</sup>, [P] = M L<sup>-1</sup> T<sup>-2</sup>.',
      'Dimensional homogeneity: every additive term of a correct equation shares one dimension.',
      'A dimensionally inhomogeneous equation is certainly wrong; a homogeneous one is merely a candidate.',
      'Assume T = C m<sup>a</sup> L<sup>b</sup> g<sup>c</sup> and balance M, L, T separately to derive T &prop; &radic;(L/g).',
      'Dimensionless constants (2&pi;, &frac12;, 4&pi;) cannot be found this way — experiment or full theory must supply them.',
      'Five seconds of dimension-checking after any derivation catches the majority of algebra slips.'
    ],
    misconceptions: [
      { wrong: 'Dimensions and units are the same thing.', right: 'Units are human-sized rulers for a dimension: the length dimension L is measured by metres, feet or light-years. A quantity keeps its dimension while its units convert — that is exactly what unit conversion exploits.' },
      { wrong: 'If an equation is dimensionally correct, it is the correct law.', right: 'Homogeneity is necessary, not sufficient. F = 2ma is perfectly homogeneous and still wrong — the factor 2 is dimensionless and invisible to the check. The method filters; it does not certify.' },
      { wrong: 'Dimensional analysis is useless because it cannot find constants.', right: 'It derives <em>scaling laws</em>, which are half of physics: T &prop; &radic;(L/g) predicts that quadrupling length doubles period — a quantitative, testable claim obtained with zero mechanics.' }
    ],
    checks: [
      {
        q: 'Which equation is dimensionally inhomogeneous?',
        options: ['v = v<sub>0</sub> + at', 'v = v<sub>0</sub> + at<sup>2</sup>', 'S = vt + &frac12;at<sup>2</sup>', 'v<sup>2</sup> = v<sub>0</sub><sup>2</sup> + 2aS'],
        answer: 1,
        why: 'at<sup>2</sup> has dimension (L T<sup>-2</sup>)(T<sup>2</sup>) = L, a length — it cannot be added to speeds L T<sup>-1</sup>. The other three are homogeneous term by term.'
      },
      {
        q: 'The dimensions of the gravitational field g, defined by F = mg, are',
        options: ['L T<sup>-2</sup>', 'M L T<sup>-2</sup>', 'L T<sup>-1</sup>', 'M L<sup>2</sup> T<sup>-2</sup>'],
        answer: 0,
        why: '[g] = [F]/[m] = M L T<sup>-2</sup> / M = L T<sup>-2</sup> — an acceleration, which is why free-fall acceleration and gravitational field strength share the number 9.8.'
      },
      {
        q: 'For a pendulum, dimensional analysis gives T &prop; L<sup>a</sup> g<sup>b</sup>. The exponents are',
        options: ['a = &frac12;, b = &minus;&frac12;', 'a = &minus;&frac12;, b = &frac12;', 'a = 1, b = &minus;1', 'a = 2, b = &minus;2'],
        answer: 0,
        why: 'Balancing: L gives a + b = 0; T gives &minus;2b = 1, so b = &minus;&frac12; and a = +&frac12;. Hence T &prop; &radic;(L/g) — quadruple the length, double the period.'
      }
    ],
    faq: [
      { q: 'Why only M, L, T — what about temperature and current?', a: 'Mechanics runs on M, L, T alone, which is why this course introduces dimensional analysis here. Extending to thermal and electrical phenomena adds &Theta; (temperature) and I (current) as further base dimensions — same method, bigger alphabet.' },
      { q: 'Can dimensions be negative or fractional?', a: 'Yes — they are exponents, not counts. Frequency is T<sup>-1</sup>, diffusivity is L<sup>2</sup>T<sup>-1</sup>, and &radic;(L/g) involves half powers. Balance means the powers add up, whatever their sign.' },
      { q: 'How is this different from the unit check in lesson 1.1?', a: 'Same idea, different resolution: unit homogeneity compares concrete units (m/s versus m), dimensional analysis compares M, L, T powers. The dimension version works before you have committed to any unit system, which is what makes derivation possible.' }
    ]
  };
})(window.NERDLYY = window.NERDLYY || {});
