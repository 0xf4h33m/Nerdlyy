/* Nerdlyy lesson content — Chapter 5: Solids and Fluid Dynamics */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 5.1 — Elastic & Plastic Deformation */
  N.content['elastic-deformation'] = {
    intro: [
      'Bend a plastic ruler and it flexes back. Bend a paperclip and it keeps the bend. Pull a rubber band and it snaps home; pull a thin wire too far and it stays longer than it started — forever. Solids answer forces in two very different ways, and the difference between <strong>elastic</strong> deformation (which heals) and <strong>plastic</strong> deformation (which stays) decides whether a bridge survives a storm, whether a car crumple zone absorbs a crash, and whether your eyeglass frame forgives being sat upon.',
      'This topic builds the vocabulary for the whole elasticity suite: what is happening atom-by-atom when a solid stretches, how to read the elastic limit off a load–extension graph, and why ductile metals warn you before they fail while brittle materials do not. The laboratory below lets you load and unload a virtual wire and watch exactly where the point of no return sits.'
    ],
    sections: [
      {
        heading: 'Elastic and plastic: the two ways a solid gives way',
        body: [
          'A deformation is <strong>elastic</strong> if the body returns to its original shape when the load is removed. Within this regime, extension is proportional to load (Hooke\u2019s law for the sample) and the behaviour is reversible: load, unload, load again — the graph retraces itself. A deformation is <strong>plastic</strong> if it persists after the load is gone; the body has been permanently reshaped, and it will not restore itself no matter how long you wait. The two regimes meet at the <strong>elastic limit</strong>, the maximum stress (or load) the sample can take and still recover fully. Stretch a little past this limit and the sample acquires a <strong>permanent set</strong>: the small extension that remains after unloading.',
          'Everyday materials sit everywhere on this map. Rubber is elastic to enormous stretches (hundreds of percent). Mild steel is elastic only to about 0.2% strain but then deforms plastically over a wide range — which is exactly what makes it forgeable into car bodies. Glass and ceramics show almost no plastic region at all: elastic all the way to sudden fracture.'
        ]
      },
      {
        heading: 'The atomic-bond picture: springs between atoms',
        body: [
          'Why should a solid stretch at all, and why proportionally? Picture the atoms of a solid as balls joined by bonds that behave like tiny stiff springs. In equilibrium each pair sits at the bottom of its interatomic potential well. Pull on the solid and every bond along the pull lengthens slightly; release, and the bonds pull the atoms back. For small displacements the bond force is very nearly linear in the separation — stretch the solid by a billionth of its length per bond and you get a proportionally tiny restoring force per bond. Sum over some 10<sup>29</sup> bonds per cubic metre and the sample-level Hooke behaviour appears.',
          'The picture also explains the limit. Stretch far enough and the bonds are pulled so far from equilibrium that the atomic planes begin to <em>slip past one another</em> — a rearrangement, not a stretching. Broken and re-formed bonds in new positions cannot remember the old arrangement, so the change is permanent: that is plasticity. Yield is literally the start of slippage; the ductility of a metal is the ease with which its planes keep sliding, and the brittleness of glass is the absence of any easy slip path.'
        ]
      },
      {
        heading: 'Reading the load–extension graph: the elastic limit',
        body: [
          'Hang increasing loads on a wire and plot extension against load. The first segment is a straight line through the origin: doubling the load doubles the extension — elastic, proportional, fully recoverable. The last point on this straight part is the <strong>proportional limit</strong>. A little beyond it the curve usually keeps rising but bends: extension grows faster than load, and unloading from here leaves a permanent set — the <strong>elastic limit</strong> has been passed. For many metals the proportional and elastic limits nearly coincide, and textbooks often treat them as one.',
          'The loading–<em>unloading</em> experiment is the honest test. Unload from the straight region and the pen retraces the same line back to zero extension. Unload from beyond the limit and the pen drops along a nearly parallel line that lands not at zero but at the permanent set. In the lab below you can perform exactly this cycle and watch the unload path miss the origin.'
        ]
      },
      {
        heading: 'Ductile, brittle and the warning before failure',
        body: [
          'A <strong>ductile</strong> material — copper, mild steel, aluminium — deforms plastically for a long stretch before breaking, visibly thinning (\"necking\") as it approaches fracture. That visible warning is engineering gold: a ductile bridge beam sags before it collapses. A <strong>brittle</strong> material — glass, cast iron, ceramics — shows essentially no plastic region; it stays elastic until the bonds simply let go, and the fracture arrives without warning. Which behaviour you get is decided by the atomic slip paths, not by strength: cast iron is <em>stronger</em> than pure copper in compression, yet it is the copper you can bend by hand.',
          'Engineers choose by job. Crumple zones want plasticity — they must absorb energy by permanent deformation. Springs and instrument wires must stay deep inside the elastic region — a spring that has yielded is a spring that no longer springs.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 2.0 m steel wire of cross-section 1.0 mm² obeys Hooke\u2019s law up to a load of 120 N, at which its extension is 1.2 mm. (a) What extension does a 40 N load produce? (b) Is that deformation recoverable? (c) The wire is then loaded to 200 N (past its elastic limit), stretching 4.0 mm; on unloading it retains a 1.4 mm set. What fraction of the maximum extension is permanent?',
      solution: [
        'Step 1 — given: within the Hooke region, 120 N ↔ 1.2 mm, so extension scales linearly with load.',
        'Step 2 — (a) proportion: ΔL(40 N) = 1.2 mm × (40/120) = 0.40 mm.',
        'Step 3 — (b) 40 N is well inside the proportional (elastic) region, so the deformation is fully recoverable — unload and the wire returns to 2.0 m.',
        'Step 4 — (c) permanent set = 1.4 mm out of the 4.0 mm maximum extension: fraction = 1.4/4.0 = 0.35, i.e. 35% of the reached extension is permanent.',
        'Answer: 0.40 mm (elastic, recoverable); after the overload, 35% of the extension stays forever — the wire is now permanently 2.0014 m long. Reasonableness: the 40 N point lies exactly one third of the way up the straight line, so one third of 1.2 mm is expected.'
      ]
    },
    keyPoints: [
      'Elastic deformation is recoverable; plastic deformation leaves a permanent set.',
      'The elastic limit is the boundary: below it the sample heals, above it the shape changes forever.',
      'Atomically, elasticity is bond stretching; plasticity is planes of atoms slipping into new arrangements.',
      'Ductile materials (copper, mild steel) deform visibly before fracture; brittle ones (glass, cast iron) fail without warning.',
      'Loading–unloading cycles inside the elastic region retrace the same line; past the limit the unload path misses the origin.'
    ],
    misconceptions: [
      { wrong: 'A wire that has stretched has therefore been damaged.', right: 'Inside the elastic region the deformation is pure bond stretching and is perfectly reversible — no damage at all. Damage begins only past the elastic limit, where atomic planes slip.' },
      { wrong: 'The elastic limit is where the wire breaks.', right: 'The elastic limit is where permanent deformation begins — far below fracture for ductile metals. A mild-steel wire can stretch 20% plastically before it finally parts.' },
      { wrong: 'Brittle means weak.', right: 'Brittle means \u201cno plastic warning\u201d, not weak: glass is brittle yet resists enormous compression, and cast iron is brittle yet strong. Ductility and strength are independent properties.' }
    ],
    checks: [
      {
        q: 'A sample is loaded, unloaded, and found to have kept part of its extension. The load must have exceeded the sample\u2019s',
        options: ['proportional limit only', 'elastic limit', 'fracture point', 'ultimate strength'],
        answer: 1,
        explain: 'A retained extension is a permanent set, which appears only when the elastic limit has been passed. Fracture and ultimate strength lie far beyond, and the proportional limit alone need not be exceeded for a tiny set to appear.'
      },
      {
        q: 'In the atomic picture, plastic deformation corresponds to',
        options: ['bonds stretching slightly and pulling back', 'atomic planes slipping into new positions', 'atoms being destroyed', 'the wire heating until it melts'],
        answer: 1,
        explain: 'Elasticity is bond stretch; plasticity is slip. Once planes have slid and re-bonded in new positions, the old shape is not remembered — that is exactly why the set is permanent.'
      },
      {
        q: 'Which material gives a visible warning before breaking?',
        options: ['Glass', 'Ceramic', 'Mild steel', 'Chalk'],
        answer: 2,
        explain: 'Mild steel is ductile: it yields, stretches and necks before fracturing. Glass, ceramics and chalk are brittle — elastic until sudden failure with no warning.'
      }
    ],
    faq: [
      { q: 'Is the elastic limit the same as the proportional limit?', a: 'Not strictly. The proportional limit ends the straight Hooke line; the elastic limit ends full recoverability. Between them a material can be non-linear yet still elastic (like rubber on its way to large stretch). For many metals the two are experimentally almost identical.' },
      { q: 'Does a plastically deformed object get longer and longer every time you bend it?', a: 'Each cycle past the limit adds more slip and more permanent change, and repeated plastic cycling also work-hardens the material — it becomes stiffer and more brittle until it cracks. That is how you break a paperclip by wiggling it.' },
      { q: 'Why do engineers care so much about this distinction?', a: 'Because structures must stay elastic under working loads (or they would sag permanently) while crash structures must go plastic quickly (to absorb energy). Choosing the regime is choosing the job.' }
    ]
  };

  /* 5.2 — Stress, Strain & the Stress–Strain Curve */
  N.content['stress-strain'] = {
    intro: [
      'A hair-thin steel wire and a steel ship-cable of the same metal snap at wildly different forces — a few tens of newtons versus millions. Raw force is therefore a terrible way to describe how close a material is to failure. What the material itself experiences is the force <em>per unit area</em> pushing on its atoms, and how far its bonds are being stretched <em>relative to their length</em>. Normalize this way and every sample of a material — wire, cable, girder — tells one single story.',
      'The normalized variables are <strong>stress</strong> σ = F/A and <strong>strain</strong> ε = ΔL/L, and their graph, the stress–strain curve, is the complete biography of a material under tension: its stiffness, its yield, its ultimate strength and its fracture. This topic defines the two normalizations, walks through the curve landmark by landmark, and distinguishes the three ways a solid can be loaded.'
    ],
    sections: [
      {
        heading: 'Stress: force normalized by area',
        body: [
          'Stress is defined as force divided by the area on which it acts: <strong>σ = F/A</strong>, measured in pascals (1 Pa = 1 N/m²). A 100 N pull on a wire of area 1.0 mm² (= 1.0 × 10<sup>−6</sup> m²) is a stress of 100/10<sup>−6</sup> = 1.0 × 10<sup>8</sup> Pa = 100 MPa — the same stress as a 10<sup>6</sup> N pull on a cable of area 0.01 m². The atoms cannot tell the two apart: identical stress means identical bond stretching, whatever the sample\u2019s size.',
          'Tensile stress stretches (the pull is perpendicular to the area, pulling apart); compressive stress squeezes. Typical yield-level stresses are of order 10<sup>8</sup> Pa for structural metals — which is why engineering drawings speak in megapascals rather than newtons.'
        ]
      },
      {
        heading: 'Strain: extension normalized by length',
        body: [
          'Strain is the fractional extension: <strong>ε = ΔL/L</strong>, where L is the original length. It is a pure number (metres over metres), often quoted in percent. A 2.0 m wire stretched by 1.0 mm has strain 1.0 × 10<sup>−3</sup>/2.0 = 5.0 × 10<sup>−4</sup> = 0.05%. A 20 mm rubber band stretched 60 mm more (ΔL = 60 mm) has strain 3.0 = 300%. Because strain compares like with like, the same strain means the same <em>relative</em> bond stretch in any sample of any size.',
          'Normalization is the whole game: a thick bar and a thin wire of one material, pulled to the same stress, show the same strain. Curves drawn in raw force and extension are sample biographies; curves in stress and strain are material biographies.'
        ]
      },
      {
        heading: 'Reading the full curve: four landmarks',
        body: [
          'Pull a ductile metal to destruction and the stress–strain curve reads like a biography in four chapters. First a straight line through the origin — the <strong>proportional (Hooke) region</strong>, whose gradient (stress over strain) is Young\u2019s modulus, the material\u2019s stiffness. Second, the <strong>yield point</strong>: the curve bends and deformation becomes permanent; for mild steel a visible dip-and-plateau makes it unmistakable. Third, <strong>strain hardening</strong>: continued pulling actually raises the stress needed as dislocations tangle, up to the <strong>ultimate tensile stress</strong> (UTS), the highest point on the curve. Finally the sample <strong>necks</strong> — its waist narrows sharply — and although the <em>true</em> stress at the waist keeps rising, the <em>engineering</em> stress (force over the original area) falls until <strong>fracture</strong>.',
          'Rubber writes a different biography: it stays elastic (fully recoverable) to strains of hundreds of percent, with a low, flat, S-wiggle of stress, and then simply tears. The lab below plots both, plus aluminium, so you can compare the three life stories side by side.'
        ]
      },
      {
        heading: 'Three ways to load: tension, compression, shear',
        body: [
          'Tension and compression act perpendicular to the area and produce normal stress. <strong>Shear</strong> acts parallel to the area: push the top of a book sideways while holding the bottom and the pages slide — the shear stress is the sideways force divided by the area, and the strain is the sideways shift divided by the thickness. Rivets in a bridge joint are loaded in shear; columns in a building, in compression; cables, in tension. Each loading has its own modulus — Young\u2019s for tension/compression, the shear modulus for shear — but the stress–strain vocabulary is identical for all three.'
        ]
      }
    ],
    workedExample: {
      problem: 'A tensile test uses a steel wire of diameter 0.80 mm. In the elastic region a 100 N load gives a strain of 1.0 × 10⁻³. The yield load is 250 N and the wire fractures at 320 N. Find (a) the cross-sectional area, (b) the Young\u2019s modulus indicated by the elastic data, (c) the yield stress and the ultimate tensile stress.',
      solution: [
        'Step 1 — area: A = πd²/4 = π × (0.80 × 10⁻³)² / 4 = π × 6.4 × 10⁻⁷ / 4 = 5.03 × 10⁻⁷ m².',
        'Step 2 — elastic stress at 100 N: σ = F/A = 100 / 5.03 × 10⁻⁷ = 1.99 × 10⁸ Pa.',
        'Step 3 — modulus: Y = σ/ε = 1.99 × 10⁸ / 1.0 × 10⁻³ = 1.99 × 10¹¹ ≈ 2.0 × 10¹¹ Pa — textbook structural steel.',
        'Step 4 — yield stress: σ_y = 250 / 5.03 × 10⁻⁷ = 4.97 × 10⁸ Pa ≈ 500 MPa.',
        'Step 5 — UTS: σ_u = 320 / 5.03 × 10⁻⁷ = 6.4 × 10⁸ Pa ≈ 640 MPa, reached before necking reduces the recorded stress to fracture.',
        'Answer: A ≈ 5.0 × 10⁻⁷ m², Y ≈ 2.0 × 10¹¹ Pa, σ_y ≈ 500 MPa, σ_u ≈ 640 MPa. Reasonableness: all three stress figures sit exactly in the published band for hard-drawn steel wire.'
      ]
    },
    keyPoints: [
      'Stress σ = F/A (Pa) normalizes force by area; strain ε = ΔL/L (dimensionless) normalizes extension by length.',
      'Same stress, same strain — regardless of sample size — is what makes stress–strain curves material fingerprints.',
      'Curve landmarks in order: proportional limit → yield → ultimate tensile stress → necking → fracture.',
      'Young\u2019s modulus is the gradient of the linear region; the UTS is the curve\u2019s highest point.',
      'Loading modes: tensile and compressive stress act perpendicular to the area; shear stress acts parallel.'
    ],
    misconceptions: [
      { wrong: 'Stress is just another word for pressure.', right: 'They share units (pascals) and the F/A form, but pressure describes a fluid pushing outward on a boundary while stress is the internal force distribution inside a solid — and stress can be tensile, compressive or shear.' },
      { wrong: 'A bigger force always means a bigger stress.', right: 'Stress is force per area. A huge force spread over a huge area can be a modest stress; a tiny force concentrated on a hair-thin cross-section can be enormous — which is why sharp things cut.' },
      { wrong: 'The ultimate tensile stress is where the wire breaks.', right: 'Fracture happens slightly after the UTS, during necking, at a lower recorded engineering stress. The UTS is the maximum the curve reaches, not the final point.' }
    ],
    checks: [
      {
        q: 'Two wires of the same material have different lengths and diameters but are pulled to the same stress. Their strains are',
        options: ['different, the longer wire stretches more', 'identical', 'different, the thinner wire stretches more', 'impossible to compare'],
        answer: 1,
        explain: 'Strain depends only on stress through the material\u2019s stress–strain curve (σ = Yε in the elastic region). Equal stress on one material means equal strain; the longer wire\u2019s absolute extension ΔL = εL is larger, but its strain is the same.'
      },
      {
        q: 'On a stress–strain curve, the gradient of the initial straight section equals',
        options: ['the ultimate tensile stress', 'the yield point', 'Young\u2019s modulus', 'the breaking strain'],
        answer: 2,
        explain: 'The straight section is σ = Yε, so its slope is stress/strain = Young\u2019s modulus — the stiffness of the material in its Hooke region.'
      },
      {
        q: 'A strain of 0.002 is the same as',
        options: ['0.2%', '2%', '20%', '0.02%'],
        answer: 0,
        explain: 'Percent means \u201cper hundred\u201d: 0.002 × 100% = 0.2%. This is a typical elastic strain for steel just below yield — metals are elastic only over a few tenths of a percent.'
      }
    ],
    faq: [
      { q: 'Why does the curve fall after the ultimate tensile stress?', a: 'The sample necks: all further deformation concentrates in a narrowing waist. Force divided by the <em>original</em> area (engineering stress) falls even though the true stress in the waist keeps rising. Engineering curves use the original area for convenience.' },
      { q: 'Can a material be strong but not stiff?', a: 'Yes — strength is the stress at yield or fracture; stiffness is Young\u2019s modulus. Rubber is weak but not stiff; a piano wire is strong and stiff; nylon is strong-ish yet far less stiff than steel. The curve\u2019s height measures strength, its slope measures stiffness.' },
      { q: 'Is the stress–strain curve always the same for one material?', a: 'It depends on treatment and temperature: cold-worked or tempered steel yields higher; heat softens and lowers strengths. Published values are representative bands, and the lab\u2019s curves are idealized models of typical samples.' }
    ]
  };

  /* 5.3 — Young's Modulus */
  N.content['youngs-modulus'] = {
    intro: [
      'Within the elastic region, stress and strain are proportional: double one, double the other. The constant of proportionality is a property of the material alone — <strong>Young\u2019s modulus</strong>, Y = σ/ε. Steel\u2019s is about 2 × 10<sup>11</sup> Pa, aluminium\u2019s 7 × 10<sup>10</sup> Pa, rubber\u2019s a mere 10<sup>6</sup>–10<sup>7</sup> Pa. Same stress, wildly different strain: that is the difference between a guitar string that holds tune and a rubber band that stretches fivefold.',
      'Young\u2019s modulus is the number engineers reach for whenever a structure must not sag: cables, beams, rails, springs. This topic defines Y, derives the working formula ΔL = FL/(AY) that turns it into predictions, walks through the classical Searle\u2019s-wire experiment that measures it, and draws the crucial line between <em>stiffness</em> (Y) and <em>strength</em> (yield or fracture stress).'
    ],
    sections: [
      {
        heading: 'The stiffness fingerprint',
        body: [
          'Define Y as the ratio of stress to strain in the proportional region: <strong>Y = σ/ε = (F/A)/(ΔL/L)</strong>. Units are pascals, the same as stress (strain is dimensionless). Physically, Y measures how strongly the atomic bonds resist stretching: bond stiffness per unit area. That is why Y is enormous for diamond and steel, moderate for wood and bone, and tiny for polymers — and why it barely changes with heat treatment or work hardening, which rearrange defects rather than bonds.',
          'A useful mental scale: steel at a stress of 200 MPa (near its working limit) strains only 200 × 10<sup>6</sup> / 2 × 10<sup>11</sup> = 1.0 × 10<sup>−3</sup>, one tenth of a percent. Rubber at the same stress would strain enormously. Stiff materials simply do not move much under load.'
        ]
      },
      {
        heading: 'The working formula: ΔL = FL/(AY)',
        body: [
          'Rearranging the definition gives the prediction formula <strong>ΔL = F L / (A Y)</strong>. It reads like a sentence: longer wires stretch more (double L, double ΔL); fatter wires stretch less (double A, halve ΔL); stiffer materials stretch less (steel versus rubber is a factor of 10<sup>4</sup>–10<sup>5</sup>). Note what is <em>missing</em>: the original length beyond its single appearance, and any mention of the wire\u2019s total mass or volume — geometry enters only through L and A.',
          'The formula also exposes a subtlety: a heavy vertical wire stretches measurably under its <em>own</em> weight, with each element pulled down by everything below it. In precision work (and in the lab below) the load is applied through a hanging mass so the wire\u2019s self-weight is a disclosed small correction.'
        ]
      },
      {
        heading: 'Searle\u2019s experiment: measuring Y properly',
        body: [
          'The classical determination hangs a long wire, adds equal masses step by step, and reads the extension with a sensitive vernier. The procedure\u2019s discipline is the lesson. Measure the diameter with a micrometer at several places and orientations (A = πd²/4, so a 1% error in d becomes a 2% error in A — the dominant uncertainty). Wait out creep after each load. Plot load against extension and take the <em>gradient</em> of the straight section rather than any single point — a gradient averages out zero error and small scatter. Then compute Y = (gradient × L)/A.',
          'The laboratory below reproduces the whole ritual: micrometer the wire, stack the masses, read the extensions, and extract Y from the slope with an uncertainty estimate driven by your own scatter.'
        ]
      },
      {
        heading: 'Stiffness is not strength',
        body: [
          'Y says how steep the elastic line is; it says nothing about where that line ends. A spring steel and a mild steel can have nearly the same Y ≈ 2 × 10<sup>11</sup> Pa while the spring steel yields at three times the stress. Ranking by stiffness: steel ≈ 2 × 10<sup>11</sup>, copper ≈ 1.1 × 10<sup>11</sup>, aluminium ≈ 7 × 10<sup>10</sup>, glass ≈ 7 × 10<sup>10</sup>, wood ≈ 10<sup>10</sup>, nylon ≈ 3 × 10<sup>9</sup>, rubber ≈ 10<sup>6</sup>–10<sup>7</sup> Pa. Notice that glass is as stiff as aluminium but far more brittle — stiffness and toughness are independent too. When a problem asks \u201chow much does it stretch?\u201d you need Y; when it asks \u201cdoes it survive?\u201d you need the yield or fracture stress.'
        ]
      }
    ],
    workedExample: {
      problem: 'A Searle-type experiment on a steel wire: length L = 2.000 m (measured with a metre rule), mean diameter d = 1.13 mm (micrometer, six readings). A 100 N load produces an extension of 1.00 mm on the vernier. Find Y. Then predict the extension of an aluminium wire (Y = 7.0 × 10¹⁰ Pa) of identical geometry under the same load.',
      solution: [
        'Step 1 — cross-section: A = πd²/4 = π × (1.13 × 10⁻³)² / 4 = π × 1.277 × 10⁻⁶ / 4 = 1.003 × 10⁻⁶ m².',
        'Step 2 — principle: Y = F L / (A ΔL) — all quantities now in SI base units.',
        'Step 3 — substitution: Y = (100 × 2.000) / (1.003 × 10⁻⁶ × 1.00 × 10⁻³) = 200 / 1.003 × 10⁻⁹.',
        'Step 4 — value: Y = 1.99 × 10¹¹ Pa ≈ 2.0 × 10¹¹ Pa = 200 GPa.',
        'Step 5 — aluminium: ΔL = FL/(AY) = 200 / (1.003 × 10⁻⁶ × 7.0 × 10¹⁰) = 200 / 70,200 = 2.85 × 10⁻³ m ≈ 2.9 mm.',
        'Answer: Y ≈ 2.0 × 10¹¹ Pa (textbook steel) and the aluminium wire would stretch about 2.9 mm — nearly three times more, since ΔL ∝ 1/Y and 2.0/0.7 ≈ 2.9.'
      ]
    },
    keyPoints: [
      'Young\u2019s modulus Y = σ/ε = F L / (A ΔL) is the gradient of the elastic line — a material stiffness fingerprint.',
      'Working formula: ΔL = F L / (A Y) — longer and thinner stretch more; stiffer stretches less.',
      'Typical values: steel 2 × 10¹¹ Pa, aluminium 7 × 10¹⁰ Pa, rubber 10⁶–10⁷ Pa.',
      'Measure diameter with a micrometer (area goes as d², doubling the error) and extract Y from a load–extension gradient.',
      'Stiffness (Y) is independent of strength (yield/UTS) and of toughness — do not conflate them.'
    ],
    misconceptions: [
      { wrong: 'A material with a large Young\u2019s modulus is strong.', right: 'A large Y means a steep elastic line — small strains. Strength is where the line <em>ends</em> (yield or fracture stress). Rubber has tiny Y yet endures huge strains; glass has decent Y but breaks at modest strain.' },
      { wrong: 'Heating a wire changes its Young\u2019s modulus a lot.', right: 'Bond stiffness changes only slightly with temperature — a few percent over tens of kelvin. Heat treatment changes <em>strength</em> dramatically by rearranging defects, but Y hardly moves.' },
      { wrong: 'Thick wires are stiffer because Y is bigger.', right: 'Y depends only on the material. A thick wire is harder to stretch because its area A is larger — the ΔL = FL/(AY) effect — not because Y changed.' }
    ],
    checks: [
      {
        q: 'A wire is replaced by another of the same material and length but twice the diameter. Under the same load its extension is',
        options: ['the same', 'half', 'a quarter', 'double'],
        answer: 1,
        explain: 'Doubling d quadruples the area A, and ΔL = FL/(AY) is inversely proportional to A — so the extension halves. The quarter answer wrongly scales with area twice.'
      },
      {
        q: 'Which quantity does Young\u2019s modulus NOT tell you?',
        options: ['The strain at a given stress in the elastic region', 'The relative stiffness of two materials', 'The stress at which the material yields', 'The gradient of the stress–strain line'],
        answer: 2,
        explain: 'Y fixes the slope of the elastic line only. The yield stress — where the line ends — is a separate strength property, not encoded in Y.'
      },
      {
        q: 'In a Young\u2019s modulus experiment, the most critical single measurement is usually',
        options: ['the length L, measured to the nearest mm', 'the wire diameter d, because A ∝ d²', 'the room temperature', 'the mass of the wire'],
        answer: 1,
        explain: 'A 2% error in d becomes a 4% error in the area and hence in Y, while a 1 mm slip in a 2 m length is only 0.05%. That is why the micrometer is taken at several points and orientations.'
      }
    ],
    faq: [
      { q: 'Why is Young\u2019s modulus the same in tension and compression for most materials?', a: 'The bond-stretch curve is symmetric near its minimum, so the same slope governs both directions. Materials like concrete, full of micro-cracks, break the symmetry and are assigned different tensile and compressive moduli in precise work.' },
      { q: 'Can I use ΔL = FL/(AY) for rubber?', a: 'Only as a rough first estimate over small stretches: rubber\u2019s stress–strain curve is S-shaped, so its effective modulus changes with stretch, and it also depends on how fast you pull (viscoelasticity). The formula is exact only inside a truly linear region.' },
      { q: 'Why take a gradient instead of one load–extension pair?', a: 'A single pair inherits any zero error (unloaded extension), creep and reading scatter in full. The straight-line gradient cancels zero offsets and averages dozens of readings — the standard defence of graph-based measurement.' }
    ]
  };

  /* 5.4 — Elastic Potential Energy */
  N.content['elastic-energy'] = {
    intro: [
      'Stretch a spring and your muscles do work; release it and it flings a pellet, closes a door, or snaps a wristwatch\u2019s balance wheel back. The work you did is not lost — it is <strong>stored</strong> in the stretched bonds as elastic potential energy, ready to be returned on release. For a spring in its linear range that store is famously U = ½kx²; for a stretched wire it is U = ½FΔL; and both are nothing but the <em>area under the loading curve</em>.',
      'This topic makes that area picture precise, converts between spring language (k) and material language (stress, strain, volume), follows the energy when a wire is pulled past yield (spoiler: it does not all come back), and compares materials by <strong>resilience</strong> — the energy they can store per unit volume, the number that separates a steel spring from a rubber band.'
    ],
    sections: [
      {
        heading: 'Work done while stretching: the area under the curve',
        body: [
          'Work is force times displacement, but in a spring or wire the force grows as you go. Split the stretch into thin slices: in each slice the work is the (nearly constant) force times the tiny extension, which is the area of a thin rectangle under the force–extension graph. Sum the slices and the work done on the sample — the energy stored, if the deformation is elastic — is exactly the <strong>area under the loading curve</strong>. For a straight loading line from 0 to F with final extension ΔL, that area is a triangle of base ΔL and height F: <strong>U = ½ F ΔL</strong>.',
          'Because the line is straight only inside the Hooke region, the triangle formula is an elastic-region result. For curved loading (rubber at large stretch) you must integrate or count squares under the curve — the area picture itself remains exactly true.'
        ]
      },
      {
        heading: 'Springs: U = ½kx²',
        body: [
          'A spring obeying Hooke\u2019s law F = kx stores <strong>U = ½kx²</strong> when stretched (or compressed) by x from natural length. The ½ is the triangle again: force ramps from 0 to kx, average kx/2, times displacement x. Doubling the stretch stores four times the energy — which is why winding a clock spring to double tension takes four times the stored energy, and why a drawn longbow is so much more dangerous than a half-drawn one.',
          'The same expression with x the compression powers every launcher problem: a dart gun with k = 400 N/m compressed 15 cm stores ½ × 400 × (0.15)² = 4.5 J, all of which can become kinetic energy on release.'
        ]
      },
      {
        heading: 'Wires: U = ½FΔL and the material form',
        body: [
          'For a wire, substitute F = σA and ΔL = εL into ½FΔL to get <strong>U = ½ σε · (AL) = ½ (stress)(strain) × volume</strong>. The energy is stored throughout the material, uniformly if the stress is uniform. This material form lets you compare samples without geometry: the stored energy per unit volume — the <strong>resilience</strong> — is ½σε, and at the elastic limit it becomes ½ σ<sub>limit</sub> ε<sub>limit</sub>, the maximum elastic energy density the material can hold.',
          'Numbers make the comparison vivid. Spring steel at a working stress of 400 MPa with strain 2.0 × 10<sup>−3</sup> stores ½ × 4.0 × 10<sup>8</sup> × 2.0 × 10<sup>−3</sup> = 4.0 × 10<sup>5</sup> J/m³. Rubber at a modest stress of 2 MPa strained to 300% stores ½ × 2 × 10<sup>6</sup> × 3 = 3 × 10<sup>6</sup> J/m³ — nearly ten times more per kilogram of material even more. That is why slingshots are rubber, not steel.'
        ]
      },
      {
        heading: 'Past yield: where the energy goes',
        body: [
          'Unload from inside the elastic region and the sample retraces the loading curve: every stored joule comes back (idealized — real materials lose a tiny hysteresis fraction as heat). Unload from beyond the elastic limit and the unloading line drops parallel to the Hooke slope but lands at the permanent set. The area under the <em>unloading</em> triangle is the energy returned; the sliver between loading and unloading curves — the enclosed loop — is the energy that went into the permanent deformation and ended mostly as heat. Bend a wire back and forth and the loop is why it warms and eventually work-hardens to fracture.',
          'Crash engineering exploits this deliberately: a car\u2019s crumple zone is designed to yield, so the collision\u2019s kinetic energy is spent plastically deforming metal instead of deforming passengers.'
        ]
      }
    ],
    workedExample: {
      problem: 'A spring of stiffness k = 400 N/m is compressed by x = 15 cm. Separately, the steel wire of the Young\u2019s modulus lesson (L = 2.0 m, A = 1.0 mm²) carries F = 100 N and stretches ΔL = 1.0 mm. (a) Find the spring\u2019s stored energy. (b) Find the wire\u2019s stored energy and its energy per unit volume.',
      solution: [
        'Step 1 — (a) spring: U = ½kx² = ½ × 400 × (0.15)² = 200 × 0.0225 = 4.5 J.',
        'Step 2 — (b) wire: U = ½FΔL = ½ × 100 × 1.0 × 10⁻³ = 0.050 J.',
        'Step 3 — wire volume: V = A L = 1.0 × 10⁻⁶ × 2.0 = 2.0 × 10⁻⁶ m³.',
        'Step 4 — energy density: U/V = 0.050 / 2.0 × 10⁻⁶ = 2.5 × 10⁴ J/m³.',
        'Step 5 — cross-check with the material form: σ = 100/10⁻⁶ = 1.0 × 10⁸ Pa, ε = 10⁻³/2 = 5.0 × 10⁻⁴, so ½σε = ½ × 10⁸ × 5 × 10⁻⁴ = 2.5 × 10⁴ J/m³ — agreement.',
        'Answer: 4.5 J in the spring; 0.050 J in the wire (25 kJ/m³). Reasonableness: the spring stores ~100× more because it is built to be stretched far, while the steel wire is deliberately kept at tiny strain.'
      ]
    },
    keyPoints: [
      'Stored elastic energy = area under the force–extension (or stress–strain) loading curve.',
      'Spring: U = ½kx² — quadruple the energy for double the stretch.',
      'Wire: U = ½FΔL = ½ (stress)(strain) × volume.',
      'Resilience = stored energy per unit volume = ½σε; at the elastic limit it is the material\u2019s maximum elastic energy density.',
      'Unloading past yield returns only the unloading triangle; the loop area is energy lost to permanent deformation and heat.'
    ],
    misconceptions: [
      { wrong: 'Energy stored is F × ΔL (force times full extension).', right: 'The force grows from zero to F during the stretch, so only the average force F/2 acts over ΔL: U = ½FΔL. Using FΔL double-counts.' },
      { wrong: 'A stiffer spring stores more energy at the same stretch.', right: 'Stiffer means larger k, and U = ½kx² does grow with k at fixed x. But at the same <em>force</em> the softer spring stretches further and stores more (U = F²/2k). Which is \u201cmore\u201d depends on what you hold fixed.' },
      { wrong: 'Energy stored in a stretched wire waits forever.', right: 'Inside the elastic region, essentially yes — the bonds hold it. Past yield, part of the work has already been spent on permanent rearrangement and heat and can never be recovered by unloading.' }
    ],
    checks: [
      {
        q: 'A spring is stretched twice as far as before. The stored energy becomes',
        options: ['twice', 'the same', 'four times', 'half'],
        answer: 2,
        explain: 'U = ½kx² is quadratic in x: doubling x multiplies U by 2² = 4. This is the single most-tested elastic-energy fact.'
      },
      {
        q: 'The area between the loading and unloading curves of an over-stretched wire represents',
        options: ['the elastic energy recovered', 'the energy spent on permanent deformation (mostly heat)', 'the wire\u2019s resilience', 'zero, because energy is conserved'],
        answer: 1,
        explain: 'Loading up past yield does more work than unloading returns. The enclosed loop is exactly the difference — the plastic work that became heat and permanent set, not recoverable elastic energy.'
      },
      {
        q: 'Two equal volumes of rubber and spring steel are each loaded to their elastic limit. Which stores more energy?',
        options: ['Steel, because its stress is far higher', 'Rubber, because its strain is enormously higher', 'They store the same', 'Cannot be compared'],
        answer: 1,
        explain: 'Resilience is ½σε. Rubber\u2019s strain at limit (order 1–3) outweighs steel\u2019s stress advantage: rubber reaches ~10⁶–10⁷ J/m³ while spring steel tops out near ~4 × 10⁵ J/m³. That is why elastic bands and catapults are rubber.'
      }
    ],
    faq: [
      { q: 'Where exactly is the energy sitting in a stretched spring?', a: 'In the interatomic bonds: stretching shifts every atom pair slightly off the minimum of its potential well, and the raised potential energy summed over ~10²⁹ bonds per cubic metre is the macroscopic ½kx².' },
      { q: 'Why does a repeatedly bent paperclip get hot?', a: 'Each bend past yield traces a hysteresis loop whose area is dissipated as heat. Wiggle fast enough and the plastic work per cycle has nowhere to go but temperature.' },
      { q: 'Is U = ½kx² valid for compressive springs?', a: 'Yes — x is the magnitude of the displacement from natural length, in either direction. The sign of the restoring force changes, but the stored energy depends on x² only.' }
    ]
  };

  /* 5.5 — Archimedes' Principle & Buoyancy */
  N.content['archimedes-buoyancy'] = {
    intro: [
      'A shipyard crane lifts a 10,000-tonne hull as if it were nothing — provided the hull stays underwater. The same steel in air would snap the cable. The invisible helper is <strong>buoyancy</strong>: every fluid pushes up on anything immersed in it, and the push can be enormous. Archimedes is said to have discovered the rule in a bath and run home shouting <em>eureka</em>; whether or not the story is true, the principle he gets credit for is one of the cleanest in physics.',
      'This topic derives the upthrust from nothing deeper than the pressure difference between the top and bottom of a submerged object, states Archimedes\u2019 principle, applies it to fully and partly submerged bodies, and builds the classic laboratory trick: weigh an object in air and in water, and its density falls out of two numbers.'
    ],
    sections: [
      {
        heading: 'Upthrust from the pressure difference',
        body: [
          'Pressure in a liquid grows with depth, P = P<sub>0</sub> + ρgh. Now immerse a box. The water pushes sideways on its sides too — but those pushes are equal and opposite at every height and cancel. What cannot cancel is the push on the <em>bottom</em> versus the push on the <em>top</em>: the bottom sits deeper, where the pressure is larger by exactly ρ g h<sub>height</sub>. The net upward force from that difference is F = ΔP × A = ρ g (h A) = ρ g V — the weight of a column of fluid with the box\u2019s own volume. Upthrust is thus not a mystery force; it is unbalanced pressure, and it exists whether or not the object floats.',
          'The same argument explains why upthrust does not depend on depth for a fully submerged incompressible object: the pressure difference top-to-bottom depends only on the object\u2019s height, not on how deep it sits.'
        ]
      },
      {
        heading: 'Archimedes\u2019 principle: weight of displaced fluid',
        body: [
          'The general statement: <strong>a body immersed in a fluid experiences an upward force equal to the weight of the fluid it displaces</strong>, F<sub>b</sub> = ρ<sub>fluid</sub> V<sub>displaced</sub> g. The proof by replacement is elegant: imagine the object replaced by an identically shaped parcel of the same fluid. That parcel is in equilibrium (fluid at rest stays at rest), so the surrounding fluid pushes up on it exactly its weight — and the surroundings cannot know what is inside the shape, so they push the same on any occupant.',
          'Note the fine print: it is the <em>displaced</em> volume that counts. A fully submerged object displaces its own volume; a floating object displaces only the volume below the waterline. And it is the <em>fluid\u2019s</em> density that enters, never the object\u2019s — a cubic metre of iron and a cubic metre of foam, held underwater, feel exactly the same 9800 N of upthrust in water.'
        ]
      },
      {
        heading: 'Float, sink or hover: the density verdict',
        body: [
          'Compare the two vertical forces on a fully submerged body: weight W = ρ<sub>body</sub> V g downward and upthrust F<sub>b</sub> = ρ<sub>fluid</sub> V g upward. The volumes cancel, and the verdict is pure density. Average density less than the fluid\u2019s: net force up — the body rises and floats. Greater: it sinks. Equal: it hovers at any depth (neutral buoyancy), the trick fish and submarines manage.',
          'A floating body settles exactly where upthrust equals weight: ρ<sub>fluid</sub> V<sub>sub</sub> g = ρ<sub>body</sub> V<sub>body</sub> g. Since the same material can be shaped to enclose air, average density is what matters — a solid steel bolt sinks while a steel ship of a million times the mass floats, because the hull\u2019s enclosed air drags the average below 1000 kg/m³.'
        ]
      },
      {
        heading: 'Weighing in water: density determination',
        body: [
          'Hang an object from a spring scale: it reads the true weight W in air. Now submerge it fully, still hanging: the scale reads the <em>apparent</em> weight W<sub>app</sub> = W − F<sub>b</sub>. The difference is the buoyant force, so the displaced volume is V = (W − W<sub>app</sub>)/(ρ<sub>fluid</sub> g). Combine with mass m = W/g and the density of the object is ρ<sub>body</sub> = m/V = ρ<sub>fluid</sub> W/(W − W<sub>app</sub>) — a complete density measurement from two scale readings and a known fluid.',
          'This is the standard method for odd-shaped objects that would defeat a ruler, and the lab below automates it: set the densities, dunk the block, and watch the scale, the displaced volume and the density verdict stay mutually consistent.'
        ]
      }
    ],
    workedExample: {
      problem: 'A metal object weighs 4.90 N in air and 3.10 N when fully submerged in water (ρ = 1000 kg/m³, g = 9.8 m/s²). Find (a) the buoyant force, (b) the displaced volume, (c) the object\u2019s mass and density, and identify the metal.',
      solution: [
        'Step 1 — (a) buoyancy: F_b = W − W_app = 4.90 − 3.10 = 1.80 N.',
        'Step 2 — (b) volume: F_b = ρ V g → V = 1.80 / (1000 × 9.8) = 1.84 × 10⁻⁴ m³ = 184 cm³.',
        'Step 3 — (c) mass: m = W/g = 4.90/9.8 = 0.500 kg.',
        'Step 4 — density: ρ = m/V = 0.500 / 1.84 × 10⁻⁴ = 2720 kg/m³.',
        'Answer: F_b = 1.80 N, V ≈ 184 cm³, ρ ≈ 2720 kg/m³ — aluminium (published ≈ 2700 kg/m³). Reasonableness: 0.5 kg of aluminium should occupy 0.5/2700 ≈ 185 cm³, exactly what the water displacement reported.'
      ]
    },
    keyPoints: [
      'Upthrust is unbalanced fluid pressure: deeper bottom than top gives a net upward push.',
      'Archimedes: F_b = ρ_fluid V_displaced g — the weight of displaced fluid, nothing else.',
      'Fully submerged: compare average densities to decide float, sink or neutral hover.',
      'Floating: the body submerges just far enough that displaced fluid weight equals body weight.',
      'Weigh in air and in water: ρ_body = ρ_fluid · W/(W − W_app) — density from two readings.'
    ],
    misconceptions: [
      { wrong: 'Heavy objects sink, light objects float.', right: 'Density decides, not weight. A 100,000-tonne ship floats; a 10 g bolt sinks. For fully submerged bodies the verdict is ρ_body versus ρ_fluid, independent of size.' },
      { wrong: 'Buoyancy gets stronger deeper down.', right: 'For a fully submerged object of fixed volume, F_b = ρVg is depth-independent — pressure grows on all faces alike, and the top-to-bottom difference depends only on the object\u2019s own height.' },
      { wrong: 'There is no buoyancy in air.', right: 'Air is a fluid with ρ ≈ 1.2 kg/m³, so every object is buoyed by its displaced air — about 0.012 N per litre. Negligible for iron, decisive for balloons and significant in precision weighing.' }
    ],
    checks: [
      {
        q: 'A 2.0 L block is held fully underwater (ρ = 1000 kg/m³, g = 9.8 m/s²). The buoyant force is',
        options: ['19.6 N', '2.0 N', '196 N', 'depends on the block\u2019s density'],
        answer: 0,
        explain: 'F_b = ρVg = 1000 × 2.0 × 10⁻³ × 9.8 = 19.6 N. The object\u2019s own density changes its weight, never the upthrust on a given displaced volume.'
      },
      {
        q: 'A block floats with half its volume submerged. The ratio ρ_block : ρ_fluid is',
        options: ['1 : 2', '2 : 1', '1 : 1', '1 : 4'],
        answer: 0,
        explain: 'Floating requires ρ_fluid (V/2) g = ρ_block V g, so ρ_block = ρ_fluid/2 — the submerged fraction equals the density ratio.'
      },
      {
        q: 'An object weighs 20 N in air and 12 N in water. The displaced water weighs',
        options: ['12 N', '8 N', '20 N', '32 N'],
        answer: 1,
        explain: 'The scale reads W − F_b, so the buoyant force — which by Archimedes equals the weight of displaced fluid — is 20 − 12 = 8 N.'
      }
    ],
    faq: [
      { q: 'Does the shape of a boat matter for Archimedes\u2019 principle?', a: 'The principle cares only about displaced volume. Shape matters for <em>how much</em> volume ends up below the waterline at a given mass and for stability — a flat-bottomed hull floats shallower and steadier than a round one — but F_b = ρVg holds whatever the geometry.' },
      { q: 'Why does a helium balloon rise while a hot-air balloon needs a burner?', a: 'Both are average-density games. Helium\u2019s density is far below air\u2019s, giving net lift even with the envelope. Hot air is only ~25% less dense than cold air, so the balloon must be huge and kept hot to displace enough air — the burner is fighting leakage continuously.' },
      { q: 'Is buoyant force a reaction force in Newton\u2019s third law?', a: 'The fluid pushes the body up with F_b; by the third law the body pushes the fluid down with the same magnitude. That is exactly why the reading on a scale under a water tank increases when you dunk something in.' }
    ]
  };

  /* 5.6 — Floating Bodies */
  N.content['floating-bodies'] = {
    intro: [
      'An iceberg shows about the length of a bus above water — and hides a city block of ice below it. A loaded cargo ship sits deeper than an empty one, stamped with Plimsoll marks that say exactly how deep is too deep. Floating looks like a binary yes/no, but it is a precise balancing act: the body sinks until it has displaced exactly its own weight of fluid, and geometry — how deep it sits — is therefore calculable.',
      'This topic turns Archimedes\u2019 principle into the working rules of floatation: the submerged fraction as a density ratio, iceberg and ship-loading arithmetic, the law of floatation stated in its classical form, and a qualitative look at <strong>stability</strong> — why most boats refuse to capsize, and what the metacentre has to do with it.'
    ],
    sections: [
      {
        heading: 'The law of floatation',
        body: [
          'A floating body is in equilibrium under two forces: its weight W = ρ<sub>body</sub> V<sub>body</sub> g and the upthrust from the displaced fluid, F<sub>b</sub> = ρ<sub>fluid</sub> V<sub>sub</sub> g. Equating them gives the <strong>law of floatation</strong>: a floating body displaces its own weight of fluid. Everything about how deep it sits is contained in that one sentence plus geometry. The classical statement — \u201ca floating body displaces its own weight of the liquid in which it floats\u201d — is just Archimedes specialized to equilibrium.',
          'It also draws the line that cannot be crossed: the maximum possible upthrust is the full volume submerged, ρ<sub>fluid</sub> V<sub>body</sub> g. If the body\u2019s weight exceeds even that (that is, if ρ<sub>body</sub> &gt; ρ<sub>fluid</sub>), no equilibrium exists and the body sinks to the bottom, where the floor supplies the missing force.'
        ]
      },
      {
        heading: 'How deep does it sit? The submerged fraction',
        body: [
          'Divide the equilibrium equation by V<sub>body</sub> and the answer is one line: <strong>V<sub>sub</sub>/V<sub>body</sub> = ρ<sub>body</sub>/ρ<sub>fluid</sub></strong>. The submerged fraction equals the density ratio — no size, no shape, just densities. Wood of density 600 kg/m³ floats with 60% of its volume under water, ice (917 kg/m³) floats in sea water (1025 kg/m³) with 917/1025 ≈ 0.90, the famous \u201cnine tenths of the iceberg\u201d. In fresh water the same ice sits slightly deeper at 917/1000 ≈ 0.92.',
          'The rule is also a hydrometer: measure the submerged fraction of a calibrated float and you have measured the fluid\u2019s density. Battery-acid testers and wine mustimeters work exactly this way.'
        ]
      },
      {
        heading: 'Icebergs and loading a ship',
        body: [
          'Because sea water is only about 12% denser than ice, an iceberg must submerge ~90% of itself to find balance — and since icebergs calve with irregular shapes, the visible 10% can spread or tower unpredictably, which is what makes them lethal to shipping. The arithmetic of loading is more controllable. A ship is a hollow shell: its <em>average</em> density (steel shell + cargo + enclosed air) must stay below 1025 kg/m³, and every tonne loaded pushes the hull deeper until exactly one tonne more of sea water is displaced. Naval architects mark the safe waterlines (Plimsoll lines) for fresh versus salt water and for different seasons — cold water is denser, so the ship rides higher for the same load.',
          'The limit of loading is a neat calculation: the extra load that just submerges a floating body equals the unused buoyancy, ρ<sub>fluid</sub> V g − W. For a 0.020 m³ wooden block (ρ = 600) in water that is 196 N − 117.6 N = 78.4 N — about 8 kg of extra cargo before the deck reaches the waterline.'
        ]
      },
      {
        heading: 'Stability: the metacentre',
        body: [
          'Floating upright is not automatic — it must be designed. Tilt a floating body slightly and two things happen: the centre of gravity G stays put, while the centre of buoyancy B (the centroid of the displaced volume) shifts toward the tilted side, since more volume is now submerged there. If the line of the upthrust through the new B meets the ship\u2019s centreline above G — at the <strong>metacentre</strong> M — the couple of upthrust and weight rotates the hull back upright: stable. If M lies below G, the same couple capsizes it.',
          'This is why wide, shallow hulls (B shifts a lot for a small tilt) are stable, and why stacking cargo high raises G and eats the safety margin — the classic cause of capsize. A full quantitative treatment belongs to naval architecture; for this course the message is that floating equilibrium and floating <em>stability</em> are separate questions, and only the first follows from Archimedes alone.'
        ]
      }
    ],
    workedExample: {
      problem: 'A wooden raft of volume 0.020 m³ and density 600 kg/m³ floats in water (ρ = 1000 kg/m³, g = 9.8 m/s²). Find (a) the submerged fraction and volume, (b) the buoyant force and its weight, (c) the greatest extra load (in newtons and kilograms) it can carry while staying afloat.',
      solution: [
        'Step 1 — (a) fraction: V_sub/V = ρ_wood/ρ_water = 600/1000 = 0.60 — 60% submerged.',
        'Step 2 — volume: V_sub = 0.60 × 0.020 = 0.012 m³ below the waterline.',
        'Step 3 — (b) buoyancy: F_b = 1000 × 0.012 × 9.8 = 117.6 N. Weight: W = 600 × 0.020 × 9.8 = 117.6 N — equal, as floating demands.',
        'Step 4 — (c) maximum buoyancy (fully submerged): F_max = 1000 × 0.020 × 9.8 = 196 N.',
        'Step 5 — spare capacity: F_max − W = 196 − 117.6 = 78.4 N, i.e. m = 78.4/9.8 = 8.0 kg of cargo.',
        'Answer: 60% submerged (0.012 m³); buoyancy = weight = 117.6 N; up to 78.4 N ≈ 8.0 kg extra. Reasonableness: the spare fraction (1 − 0.60 = 40% of full buoyancy, 78.4/196) exactly mirrors the unused volume.'
      ]
    },
    keyPoints: [
      'Law of floatation: a floating body displaces exactly its own weight of fluid.',
      'Submerged fraction = density ratio: V_sub/V = ρ_body/ρ_fluid.',
      'Ice in sea water: 917/1025 ≈ 90% below the surface; in fresh water ≈ 92%.',
      'Extra load capacity = ρ_fluid V g − W, the unused buoyancy.',
      'Stability is separate from floating: metacentre above centre of gravity means self-righting; below means capsize.'
    ],
    misconceptions: [
      { wrong: 'An object floats because it is light.', right: 'It floats because its average density is below the fluid\u2019s. A floating supertanker outweighs a sinking coin by a factor of a billion.' },
      { wrong: 'A body floats higher in deeper water.', right: 'The submerged fraction depends only on densities. A boat rides at the same waterline over a sandbank as over an abyss — depth below the keel is irrelevant to Archimedes.' },
      { wrong: 'Ice floats because it is cold.', right: 'It floats because water expands on freezing: ice\u2019s density 917 kg/m³ is below liquid water\u2019s 1000 kg/m³. Cold liquid water (0–4 °C aside) would still sink if it were denser; the anomaly is the expansion, not the temperature.' }
    ],
    checks: [
      {
        q: 'What fraction of an iceberg\u2019s volume lies below the sea surface (ρ_ice = 917, ρ_sea = 1025 kg/m³)?',
        options: ['about 50%', 'about 70%', 'about 90%', 'about 99%'],
        answer: 2,
        explain: 'V_sub/V = 917/1025 = 0.895 ≈ 90%. The \u201ctip of the iceberg\u201d is literally about one tenth of the story.'
      },
      {
        q: 'You load crates onto a floating barge. It',
        options: ['floats higher because it is heavier', 'sits deeper, displacing exactly the crates\u2019 weight more water', 'sits deeper, displacing more than the crates\u2019 weight', 'sinks a fixed amount per crate regardless of weight'],
        answer: 1,
        explain: 'Each newton loaded must be matched by one newton more of buoyancy, i.e. one newton more of displaced water\u2019s weight. Load and extra displacement are exactly equal at equilibrium.'
      },
      {
        q: 'A ship sails from the sea into a fresh-water river. It',
        options: ['rides higher', 'rides slightly lower', 'is unchanged', 'capsizes'],
        answer: 1,
        explain: 'Fresh water (1000 kg/m³) is less dense than sea water (1025), so the same weight needs about 2.5% more displaced volume — the hull sinks slightly deeper. Plimsoll marks include a separate fresh-water line for exactly this reason.'
      }
    ],
    faq: [
      { q: 'Does melting a floating iceberg raise the sea level?', a: 'No (to first order): floating ice already displaces exactly its own weight of sea water, and meltwater fills precisely that volume. Sea-level rise comes from land ice and from thermal expansion — a nice Archimedes exam classic.' },
      { q: 'Why do iron ships float but iron bars sink?', a: 'The hull encloses air, so the average density of ship + air + cargo is below water\u2019s. Submarine the trick in reverse: flood the tanks, average density rises above water\u2019s, and it dives — neutral trim at equality.' },
      { q: 'What keeps a canoe from rolling over?', a: 'Stability, not buoyancy magnitude. Its wide beam shifts the centre of buoyancy far to the low side when it tilts, putting the metacentre well above the centre of gravity, so the weight–upthrust couple rights it. Kneel upright and lower your centre of gravity and you add margin; lean out over the gunwale and you remove it.' }
    ]
  };

  /* 5.7 — Pressure in Fluids */
  N.content['fluid-pressure'] = {
    intro: [
      'A drawing pin is pushed by the same thumb that, flattened, cannot dent paper. A ballet dancer\u2019s full weight on point shoes scores the floor; the same weight on flat sneakers does nothing. The difference is not force but <strong>pressure</strong> — force spread over area — and in fluids this simple ratio becomes the organizing idea of everything from dams to car brakes.',
      'This topic defines pressure and the pascal, derives how pressure grows with depth in a liquid (P = P<sub>0</sub> + ρgh), meets Pascal\u2019s principle and the hydraulic machines built on it, and reads the two classic instruments — barometer and manometer — that turn liquid columns into pressure gauges.'
    ],
    sections: [
      {
        heading: 'Pressure: force spread over area',
        body: [
          'Pressure is the normal force per unit area: <strong>P = F/A</strong>, in pascals (1 Pa = 1 N/m²). Because the pascal is tiny, everyday pressures arrive in kilopascals or atmospheres: atmospheric pressure is about 101.3 kPa = 1 atm, meaning the air pushes with about 10 N on every square centimetre — a tonne of force on your shoulders, balanced by the pressure inside you.',
          'In a fluid at rest the force on any surface is always perpendicular to it: a fluid cannot sustain a shear, so any sideways component would simply make it flow until the push is normal. Small area concentrates force (needles, stilettos, wasp stings); large area spreads it (snowshoes, tank tracks, wide dam bases).'
        ]
      },
      {
        heading: 'Pressure grows with depth: P = P₀ + ρgh',
        body: [
          'Consider a vertical column of liquid of height h and cross-section A. Its weight is ρ Ah g, and the base must push up with exactly that: P = weight/area = ρ g h. Add whatever pressure P<sub>0</sub> presses on the free surface (usually the atmosphere) and the pressure at depth h is <strong>P = P<sub>0</sub> + ρ g h</strong>. The <em>gauge</em> pressure ρgh is the part above atmospheric; the <em>absolute</em> pressure includes P<sub>0</sub>. In water, gauge pressure grows by 9800 Pa ≈ 1 kPa per centimetre — one full atmosphere every 10.3 m, a rule divers recite.',
          'Two consequences deserve emphasis. Depth matters, shape does not: pressure at a given depth is the same in a thimble, a well and a lake (the \u201chydrostatic paradox\u201d), which is why connected vessels fill to a common level. And the pressure acts equally in all directions at a point — push down on the fluid anywhere and it relays the extra push to every wall and every point at that depth.'
        ]
      },
      {
        heading: 'Pascal\u2019s principle and the hydraulic lever',
        body: [
          '<strong>Pascal\u2019s principle</strong>: pressure applied to an enclosed fluid is transmitted undiminished to every point of the fluid and the walls of the container. Put a small piston of area A<sub>1</sub> on one side and a large piston of area A<sub>2</sub> on the other of a fluid-filled U. Push with F<sub>1</sub> and the fluid pressure rises by F<sub>1</sub>/A<sub>1</sub> everywhere, so the large piston delivers <strong>F<sub>2</sub> = F<sub>1</sub> A<sub>2</sub>/A<sub>1</sub></strong>. Fifty newtons on 1 cm² becomes 2500 N on 50 cm²: a fifty-fold force multiplier.',
          'There is no free energy. Volume is conserved, so the small piston must travel A<sub>2</sub>/A<sub>1</sub> times farther than the big one rises: 50 cm down to lift 1 cm up. Work in = F<sub>1</sub>d<sub>1</sub> = F<sub>2</sub>d<sub>2</sub> = work out. Hydraulics trade distance for force, exactly like a lever — car jacks, excavator arms, and disc brakes are all this one sentence in steel.'
        ]
      },
      {
        heading: 'Measuring pressure: barometer and manometer',
        body: [
          'Torricelli\u2019s <strong>barometer</strong> inverts a mercury-filled tube into a dish. The atmosphere pushing on the dish supports a column whose weight per area equals atmospheric pressure: h = P<sub>atm</sub>/(ρ<sub>Hg</sub> g) = 101,300/(13,600 × 9.8) ≈ 0.76 m of mercury — the origin of the unit \u201cmmHg\u201d. The space above the mercury is essentially vacuum. Water would work too, but needs a 10.3 m column — an inconveniently tall instrument.',
          'A <strong>manometer</strong> is a U-tube of liquid connected to a gas supply: the gas\u2019s gauge pressure balances ρg times the difference in column heights, P<sub>gas</sub> − P<sub>atm</sub> = ρ g Δh. Read a ruler, know a pressure. Both instruments convert pressure into a length — the standard laboratory trick, and the display the lab below uses.'
        ]
      }
    ],
    workedExample: {
      problem: 'A hydraulic press has an input piston of area 1.0 cm² and an output piston of area 50 cm². The input piston is pushed with 50 N. (a) Find the fluid pressure. (b) Find the lifting force. (c) How far does the input piston move to raise the load 1.0 cm, and check the work balance.',
      solution: [
        'Step 1 — (a) pressure: P = F₁/A₁ = 50 / 1.0 × 10⁻⁴ = 5.0 × 10⁵ Pa (about 5 atm).',
        'Step 2 — (b) output force: F₂ = P A₂ = 5.0 × 10⁵ × 50 × 10⁻⁴ = 2500 N — fifty times the input, matching A₂/A₁ = 50.',
        'Step 3 — (c) volume conservation: A₁d₁ = A₂d₂ → d₁ = (50/1) × 1.0 cm = 50 cm.',
        'Step 4 — work check: W_in = 50 N × 0.50 m = 25 J; W_out = 2500 N × 0.010 m = 25 J. Equal — the press multiplies force, not energy.',
        'Answer: 5.0 × 10⁵ Pa, 2500 N, input travels 50 cm per cm of lift, 25 J = 25 J. Reasonableness: a car jack you can pump by hand moves exactly this way — many small strokes, one slow lift.'
      ]
    },
    keyPoints: [
      'Pressure P = F/A in pascals; in a static fluid it acts perpendicular to every surface.',
      'Depth law: P = P₀ + ρgh; gauge pressure is the ρgh part (about 1 atm per 10 m of water).',
      'Pressure depends on depth and density, never on the container\u2019s shape.',
      'Pascal: enclosed fluids transmit pressure unchanged; hydraulics give F₂ = F₁A₂/A₁ at the price of distance (no energy gain).',
      'Barometer: atmospheric pressure supports ≈ 760 mm of mercury; manometer: P_gas − P_atm = ρgΔh.'
    ],
    misconceptions: [
      { wrong: 'A wider container has more pressure at the bottom because it holds more water.', right: 'Pressure at depth h is ρgh regardless of the total volume: the extra water\u2019s weight is spread over extra area. Shape and total mass are irrelevant; only depth counts.' },
      { wrong: 'A hydraulic press multiplies energy as well as force.', right: 'Force gain is exactly paid for by distance loss (volume conservation), so work in equals work out. Claiming otherwise violates energy conservation — the press is a lever in fluid form.' },
      { wrong: 'Suction pulls liquid up a straw.', right: 'Nothing pulls: you lower the pressure in your mouth, and the atmosphere <em>pushes</em> the liquid up. That is also why soda stalls above about 10 m of straw — one atmosphere cannot support more.' }
    ],
    checks: [
      {
        q: 'The gauge pressure 10 m below the surface of a lake (ρ = 1000 kg/m³, g = 9.8 m/s²) is about',
        options: ['98 Pa', '9.8 kPa', '98 kPa', '1.0 MPa'],
        answer: 2,
        explain: 'P_gauge = ρgh = 1000 × 9.8 × 10 = 98,000 Pa ≈ 98 kPa — one atmosphere per 10 m of water, the diver\u2019s rule of thumb.'
      },
      {
        q: 'The base of a dam is built thicker than its top because',
        options: ['water is denser at the bottom', 'pressure increases with depth, pushing harder near the base', 'the dam\u2019s weight acts at the bottom', 'it looks better'],
        answer: 1,
        explain: 'P = ρgh rises linearly with depth, so the wall must resist a triangular pressure distribution — strongest where the push is largest. The extra thickness also resists the overturning torque about the base.'
      },
      {
        q: 'In a hydraulic system the small piston is pressed 10 cm; the large piston rises 0.5 cm. The force multiplication is',
        options: ['0.05×', '5×', '20×', '50×'],
        answer: 2,
        explain: 'Volume conservation forces the small piston to travel the same ratio by which force is gained: d₁/d₂ = 20, so F₂/F₁ = A₂/A₁ = 20 as well.'
      }
    ],
    faq: [
      { q: 'Why do we not feel the atmosphere crushing us?', a: 'We are not sealed vessels: the pressure of fluids inside our bodies — air in lungs, blood in tissue — matches the outside push, so the net force across our skin is ~zero. It only hurts when the balance breaks, as divers and air travellers know.' },
      { q: 'Does atmospheric pressure depend on the weather?', a: 'Yes — high- and low-pressure systems move sea-level pressure between roughly 97 kPa and 105 kPa, which shifts the barometer\u2019s mercury by centimetres. Weather maps are literally pressure maps.' },
      { q: 'Why does a beer-can crush demonstration work?', a: 'Boil a little water in the can, seal it, and the trapped steam condenses to a few drops — internal pressure collapses toward vacuum while the atmosphere still pushes 101 kPa outside. The thin aluminium has no chance: the same tonne-per-hand that your balanced body ignores crushes an unbalanced can.' }
    ]
  };

  /* 5.8 — Fluid Flow: Streamline & Turbulent */
  N.content['flow-types'] = {
    intro: [
      'Open a tap a little and the water leaves as a clear, glassy rope. Open it fully and the rope turns opaque, spluttering and white — the same water, the same pipe, utterly different behaviour. The calm version is <strong>laminar</strong> (streamline) flow; the agitated one is <strong>turbulent</strong>. Which one you get is not a matter of taste but of a single dimensionless number.',
      'Before the big applications — continuity, Bernoulli — can be trusted, we must say exactly what kind of flow they describe. This topic defines steady flow and streamlines, states the four ideal-fluid assumptions those applications lean on, shows what laminar and turbulent flow look like and cost, and introduces the Reynolds number that flags the boundary between them.'
    ],
    sections: [
      {
        heading: 'Steady flow and streamlines',
        body: [
          'Flow is <strong>steady</strong> when the velocity of the fluid at every fixed point in space stays constant in time — the water at a given spot in the pipe always moves at the same speed in the same direction, even though different water keeps arriving. A <strong>streamline</strong> is a curve whose tangent everywhere gives the local velocity direction. In steady flow the streamlines are fixed in space, they never cross (a crossing would mean two velocities at one point), and a dye injected at a point glides along one indefinitely — Reynolds\u2019 classic demonstration.',
          'A bundle of streamlines forms a virtual pipe called a stream-tube; no fluid crosses its walls. In the next topic the whole pipe can be treated as one stream-tube, which is what makes the continuity argument clean.'
        ]
      },
      {
        heading: 'The ideal-fluid assumptions',
        body: [
          'The textbook fluid used in continuity and Bernoulli arguments is an <strong>ideal fluid</strong> with four properties: it is <em>incompressible</em> (density constant — a good model for liquids and for gases at speeds well below sound); <em>non-viscous</em> (no internal friction, so it flows without loss — honest only as a first approximation); <em>irrotational</em> (no spinning eddies, so the analysis can follow one streamline); and the flow is <em>steady</em>. Each assumption is a simplification that fails somewhere: air becomes compressible near the speed of sound; every real fluid has some viscosity; turbulence is rotational by definition.',
          'The discipline is to know where the ideal model is licensed. Water flowing at 2 m/s in a household pipe is near enough ideal for engineering; honey being poured, or air past a fighter jet, is not.'
        ]
      },
      {
        heading: 'Laminar versus turbulent',
        body: [
          'In <strong>laminar</strong> flow the fluid moves in orderly layers (laminae) that slide past one another without mixing; a dye thread stays a thread. Momentum is carried along the flow, and cross-stream exchange happens only by molecular diffusion — slow. In <strong>turbulent</strong> flow the layers break into a tangle of eddies over a wide range of sizes; a dye thread explodes into the cross-section within centimetres. Turbulence mixes momentum as well as dye, flattening the velocity profile and hugely increasing the drag and the pumping cost: for flow in a smooth pipe, the pressure drop per metre grows roughly as speed to the power 1.75–1.9 once turbulent, versus just linearly when laminar.',
          'Everyday signs: cigarette smoke rising in a smooth ribbon that suddenly shreds (the transition is visible), syrup pouring smoothly, a stern wake\u2019s white water, the sound of a tap changing from hiss to gurgle.'
        ]
      },
      {
        heading: 'The Reynolds number: one number decides',
        body: [
          'Whether inertia or viscosity dominates a flow is measured by the <strong>Reynolds number</strong>, <strong>Re = ρ v d / η</strong> — density times speed times a characteristic length, divided by the viscosity. It is dimensionless: a pure ratio of inertial to viscous scales, which is why the same number flags the same regime for a model in a wind tunnel and the full-size aircraft. For pipes, experiment puts the boundaries at roughly <strong>Re &lt; 2000: laminar</strong>, <strong>Re &gt; 3000: turbulent</strong>, with an unreliable transitional band between.',
          'Sample verdicts: water (ρ = 1000, η = 0.001) at 0.05 m/s in a 20 mm pipe gives Re = 1000, laminar; at 0.5 m/s, Re = 10,000, turbulent. The same 0.5 m/s in light oil (ρ = 900, η = 0.1) gives Re = 9 — deeply laminar, because viscosity wins. And air, despite its tiny viscosity, runs turbulent at everyday sizes: 5 m/s in an 8 cm duct gives Re = 1.2 × 5 × 0.08/1.8 × 10<sup>−5</sup> ≈ 27,000. Viscosity per se does not make flow laminar — the ratio does.'
        ]
      }
    ],
    workedExample: {
      problem: 'Water (ρ = 1000 kg/m³, η = 1.0 × 10⁻³ Pa·s) flows in a pipe of diameter 2.0 cm. (a) At v = 0.05 m/s, find Re and the regime. (b) At v = 0.5 m/s? (c) The same 0.5 m/s in light oil (ρ = 900, η = 0.10 Pa·s)?',
      solution: [
        'Step 1 — (a) Re = ρvd/η = 1000 × 0.05 × 0.020 / 0.001 = 1000/1... compute: numerator 1000 × 0.05 × 0.02 = 1.0; Re = 1.0/0.001 = 1000.',
        'Step 2 — verdict: 1000 < 2000 → laminar; a dye thread would stay intact.',
        'Step 3 — (b) scale: v is 10× larger, so Re = 10,000 → well above 3000, turbulent.',
        'Step 4 — (c) oil: Re = 900 × 0.5 × 0.020 / 0.10 = 9/0.10 → 900 × 0.5 × 0.02 = 9; Re = 9/0.10 = 90.',
        'Step 5 — verdict: 90 ≪ 2000 → laminar; viscosity dominates completely (near-creeping flow).',
        'Answer: Re = 1000 (laminar), 10,000 (turbulent), 90 (laminar). Reasonableness: a tenfold speed rise moved Re exactly tenfold — Re is linear in v — and the 100× more viscous oil dropped it 100-fold.'
      ]
    },
    keyPoints: [
      'Steady flow: velocity at each fixed point is constant in time; streamlines are fixed, non-crossing velocity-tangent curves.',
      'Ideal fluid: incompressible, non-viscous, irrotational, steady — the licensed domain of continuity and Bernoulli.',
      'Laminar flow moves in unmixed layers; turbulent flow is an eddy tangle that mixes momentum and multiplies drag.',
      'Reynolds number Re = ρvd/η measures inertia versus viscosity; pipe rules: < 2000 laminar, > 3000 turbulent.',
      'Re is dimensionless, so model and full-scale share physics when they share Re.'
    ],
    misconceptions: [
      { wrong: 'Slow flow is always laminar, fast flow always turbulent.', right: 'Mostly, but the boundary depends on density, size and viscosity. Air at 5 m/s in an 8 cm duct is already turbulent (Re ≈ 27,000); oil flows laminar even at high speed. The number decides, not the adjective.' },
      { wrong: 'Turbulence means the flow is unsteady, so streamlines do not exist there.', right: 'Steady-in-the-mean turbulent flow has a well-defined average velocity field, but instantaneous streamlines fluctuate and tangle. The textbook streamline picture strictly belongs to laminar flow.' },
      { wrong: 'Viscosity is what pushes the fluid along.', right: 'Viscosity is internal friction — it always opposes relative motion. Pressure differences (or gravity) drive the flow; viscosity only brakes it, laminar or turbulent.' }
    ],
    checks: [
      {
        q: 'A dye thread injected into water moving along a glass pipe stays a thin straight line. The flow is',
        options: ['turbulent', 'laminar (streamline)', 'unsteady', 'compressible'],
        answer: 1,
        explain: 'Intact dye threads are the signature of laminar flow: layers slide without cross-mixing. In turbulence the thread would shred within centimetres.'
      },
      {
        q: 'Which is NOT one of the four ideal-fluid assumptions?',
        options: ['incompressible', 'non-viscous', 'constant temperature', 'steady flow'],
        answer: 2,
        explain: 'The ideal model asks for incompressible, non-viscous, irrotational and steady. Temperature constancy is not among them (though isothermal flow is a separate, later assumption in Bernoulli applications).'
      },
      {
        q: 'Doubling the speed of flow in a given pipe does what to the Reynolds number?',
        options: ['halves it', 'doubles it', 'squares it', 'leaves it unchanged'],
        answer: 1,
        explain: 'Re = ρvd/η is linear in v: doubling v doubles Re. That linear dependence is why modest speed-ups flip pipe flow from laminar to turbulent.'
      }
    ],
    faq: [
      { q: 'Why is turbulence so hard to compute?', a: 'The eddies span a huge range of sizes, and each size interacts with the others, so brute-force solution demands resolution that grows steeply with Re. Engineers instead use semi-empirical turbulence models — which is also why this lab shows a visualization rather than a true turbulence simulation.' },
      { q: 'Is blood flow laminar?', a: 'In healthy arteries, mostly yes: Re is of order a few hundred. Where a plaque narrows the vessel, speed rises (continuity) and Re can cross the transitional band — one source of the sounds a doctor hears through a stethoscope.' },
      { q: 'Why does golf ball dimples help?', a: 'Dimples trip the boundary layer turbulent at a smaller Re; turbulent flow hugs the ball further round the back, shrinking the low-pressure wake and cutting pressure drag — more than the extra skin friction costs. Same Reynolds physics, exploited.' }
    ]
  };

  /* 5.9 — The Continuity Equation */
  N.content['continuity'] = {
    intro: [
      'Put your thumb over the end of a garden hose and the jet that escaped as a lazy trickle leaves as a stinging line of water. Nothing pumped harder; no energy was added. The water simply had a promise to keep: whatever volume enters the hose each second must leave it each second. Squeeze the exit and the only way to honour the promise is to go faster.',
      'That promise, written as an equation, is the <strong>continuity equation</strong> — conservation of mass dressed for pipe flow. This topic derives A<sub>1</sub>v<sub>1</sub> = A<sub>2</sub>v<sub>2</sub> from first principles, defines the volume flow rate Q = Av and its units, follows the rule into nozzles, taps and narrowed arteries, and shows the lab below making the trade-off visible.'
    ],
    sections: [
      {
        heading: 'Conservation of mass made local',
        body: [
          'Take a steady stream-tube (a bundle of streamlines) with cross-sectional area A<sub>1</sub> where the speed is v<sub>1</sub>, narrowing to A<sub>2</sub> with speed v<sub>2</sub>. In a time Δt, the fluid that enters past the first cross-section occupies a cylinder of length v<sub>1</sub>Δt: its mass is ρ A<sub>1</sub> v<sub>1</sub> Δt. Because mass is conserved and the flow is steady (no build-up anywhere in between), exactly that mass must cross the second section in the same Δt: ρ A<sub>2</sub> v<sub>2</sub> Δt. Cancel ρΔt and you have the <strong>continuity equation</strong>: <strong>A<sub>1</sub>v<sub>1</sub> = A<sub>2</sub>v<sub>2</sub></strong>.',
          'The cancellation of ρ is the incompressibility assumption at work: if the density is the same everywhere, conserving <em>mass</em> is the same as conserving <em>volume</em>. For gases moving fast enough to compress (nozzle steam, rocket exhaust), keep the densities: ρ<sub>1</sub>A<sub>1</sub>v<sub>1</sub> = ρ<sub>2</sub>A<sub>2</sub>v<sub>2</sub> — mass flow rate ṁ is the truly conserved quantity, of which Q = Av is the incompressible shadow.'
        ]
      },
      {
        heading: 'Volume flow rate: Q = Av',
        body: [
          'The shared value A<sub>1</sub>v<sub>1</sub> = A<sub>2</sub>v<sub>2</sub> = Q is the <strong>volume flow rate</strong>: the cubic metres of fluid passing any cross-section per second, <strong>Q = Av</strong> in m³/s. Household intuition prefers litres: 1 m³/s = 1000 L/s, so a 2.0 cm pipe (A = 3.14 × 10<sup>−4</sup> m²) carrying water at 0.5 m/s delivers Q = 1.57 × 10<sup>−4</sup> m³/s ≈ 0.157 L/s — a tap half open. Multiply Q by density for the mass flow rate ṁ = ρQ in kg/s: for the same tap, 0.157 kg/s of water.',
          'Q is set by the pump (or gravity), not by the pipe: the pipe\u2019s geometry can only redistribute Q between area and speed. Read the equation as a seesaw — with Q fixed, area down means speed up, always in inverse proportion.'
        ]
      },
      {
        heading: 'The speed–area trade in action',
        body: [
          'The arithmetic is one division: v<sub>2</sub> = A<sub>1</sub>v<sub>1</sub>/A<sub>2</sub>. Halve the area, double the speed. A pipe of area 0.01 m² carrying water at 2 m/s (Q = 0.02 m³/s = 20 L/s) narrows to 0.002 m² — one fifth the area — and the water must run at 10 m/s. In terms of diameter, since A ∝ d², the speed goes as the inverse square of the diameter ratio: halving the diameter quadruples the speed.',
          'Note what continuity does <em>not</em> say: it says nothing about pressure or energy. Speeding up in the throat is not free — the energy bookkeeping is Bernoulli\u2019s business, the next topic. Continuity is the older, simpler law: mass in equals mass out.'
        ]
      },
      {
        heading: 'Nozzles, hoses and arteries',
        body: [
          'The rule reads the same everywhere. A fire-fighter\u2019s nozzle narrows to hurl water further; a shower head\u2019s small holes jet faster than the supply pipe; a river quickens through a gorge and slows in the pool below (A up, v down). Falling water shows the inverse trade: as gravity speeds a falling stream, continuity shrinks its cross-section — the taper of water leaving a tap.',
          'Medicine leans on it daily: a partially blocked artery of reduced area carries the same blood flow only by running faster, and the raised speed (via Bernoulli) lowers the local pressure — the dynamics behind sounds and shear that plaque diagnostics listen for. Garden-hose thumb: your thumb leaves perhaps a quarter of the exit area, so the jet leaves at about four times the speed it had in the hose.'
        ]
      }
    ],
    workedExample: {
      problem: 'Water flows through a pipe of cross-sectional area 0.010 m² at 2.0 m/s. (a) Find the volume flow rate in m³/s and L/s and the mass flow rate. (b) The pipe narrows to 0.0020 m². Find the new speed. (c) A garden hose of diameter 2.0 cm carries 0.50 m/s; the thumb leaves one quarter of the exit area. Find the jet speed.',
      solution: [
        'Step 1 — (a) flow rate: Q = A₁v₁ = 0.010 × 2.0 = 0.020 m³/s = 20 L/s.',
        'Step 2 — mass flow: ṁ = ρQ = 1000 × 0.020 = 20 kg/s.',
        'Step 3 — (b) continuity: v₂ = A₁v₁/A₂ = 0.010 × 2.0 / 0.0020 = 0.020/0.0020 = 10 m/s — five times faster, matching A₁/A₂ = 5.',
        'Step 4 — (c) area quarters → speed quadruples: v_jet = 4 × 0.50 = 2.0 m/s.',
        'Answer: Q = 0.020 m³/s (20 L/s), ṁ = 20 kg/s; v₂ = 10 m/s; jet = 2.0 m/s. Reasonableness: check A₂v₂ = 0.0020 × 10 = 0.020 m³/s — the same Q, as promised.'
      ]
    },
    keyPoints: [
      'Continuity is mass conservation for steady incompressible flow: A₁v₁ = A₂v₂.',
      'Volume flow rate Q = Av (m³/s); mass flow rate ṁ = ρAv (kg/s) is what is truly conserved.',
      'With Q fixed by the source, area and speed trade inversely: halve the area, double the speed.',
      'In diameter terms, v ∝ 1/d²: halve the diameter, quadruple the speed.',
      'Continuity says nothing about pressure or energy — that is Bernoulli\u2019s job.'
    ],
    misconceptions: [
      { wrong: 'Narrowing a pipe increases the flow rate.', right: 'The flow rate Q is fixed by what pushes the fluid. Narrowing redistributes Q into speed (v up) while A goes down — their product, the flow rate, is unchanged.' },
      { wrong: 'The fluid speeds up in the throat because it is squeezed.', right: 'Squeezing is a geometry statement, not a force. The speed-up is a logical necessity: the same volume must pass a smaller gate each second, so it must move faster. Any force-level story is Bernoulli\u2019s, not continuity\u2019s.' },
      { wrong: 'Continuity works for any fluid.', right: 'A₁v₁ = A₂v₂ assumes incompressible steady flow with no leaks. For gases at high speed, use ρ₁A₁v₁ = ρ₂A₂v₂; for leaking or branching pipes, sum the branches — outflow must balance inflow.' }
    ],
    checks: [
      {
        q: 'Water flows at 2 m/s through a pipe of area 0.01 m² that narrows to 0.002 m². The speed in the narrow section is',
        options: ['0.4 m/s', '2 m/s', '10 m/s', '20 m/s'],
        answer: 2,
        explain: 'A₁v₁ = A₂v₂ = 0.02 m³/s, so v₂ = 0.02/0.002 = 10 m/s. The flow rate is fixed; squeeze the area and the speed must rise.'
      },
      {
        q: 'The SI unit of volume flow rate is',
        options: ['m/s', 'm²', 'm³/s', 'kg/s'],
        answer: 2,
        explain: 'Q = A v carries units m² × m/s = m³/s — a volume per second. kg/s would be the mass flow rate ṁ = ρQ.'
      },
      {
        q: 'A river 20 m wide and 2 m deep flows at 0.5 m/s, then enters a gorge 10 m wide and 1 m deep. Its speed becomes',
        options: ['0.25 m/s', '0.5 m/s', '1.0 m/s', '2.0 m/s'],
        answer: 3,
        explain: 'Cross-section drops from 40 m² to 10 m² (a quarter), so by continuity the speed quadruples to 2.0 m/s.'
      }
    ],
    faq: [
      { q: 'Does the speed of a falling stream keep increasing without limit?', a: 'Gravity keeps accelerating it, so continuity keeps shrinking the cross-section — but only until the stream breaks into droplets (surface tension) or air drag balances gravity. The tapering taper of a tap stream is continuity made visible before that breakup.' },
      { q: 'Why does putting your thumb partly over the hose make the water reach further?', a: 'Smaller exit area means higher exit speed by continuity; with a higher launch speed the jet follows a longer parabola before landing. The pump is doing the same work — you have just re-packaged the flow.' },
      { q: 'How do flow meters exploit continuity?', a: 'Many measure speed in a deliberately narrowed section (a venturi or a paddle wheel) where geometry guarantees the relation between local speed and total flow, then multiply by the known area — turning a velocity reading into a Q reading.' }
    ]
  };

  /* 5.10 — Bernoulli's Principle & Applications */
  N.content['bernoulli'] = {
    intro: [
      'Blow between two hanging balloons and they swing <em>toward</em> each other. A lorry on a motorway in a crosswind feels its canvas cover bulge outward. A carburettor sucks fuel into an airstream with no moving pump. All three are the same sentence: where an ideal fluid speeds up, its pressure drops. That sentence is <strong>Bernoulli\u2019s principle</strong>, and it is nothing more mystical than the conservation of energy written per unit volume.',
      'This topic states Bernoulli\u2019s equation and the conditions it demands, unfolds the pressure–speed trade-off through the venturi meter, drains a tank with Torricelli\u2019s beautiful v = √(2gh), and then tours the applications — wings, spinning balls, atomizers — with an honest eye on where the textbook story needs care.'
    ],
    sections: [
      {
        heading: 'Energy conservation per unit volume',
        body: [
          'Push a small parcel of ideal fluid along a streamline from region 1 to region 2. Work is done on it by pressure, and its energy — kinetic plus gravitational — may change; with no viscosity there is nothing to dissipate. Bookkeeping the energy per unit volume (divide everything by the parcel\u2019s volume, using ρ = mass/volume) gives <strong>P + ½ρv² + ρgh = constant</strong> along a streamline. Each term is an energy density in pascals: P the pressure \u201caccount\u201d, ½ρv² the kinetic energy per volume (the <em>dynamic pressure</em>), ρgh the gravitational potential per volume.',
          'The licence plate matters: incompressible, non-viscous, steady flow, along one streamline, with no pumps or turbines between the points. Real fluids violate all of this slightly; the equation is excellent for short stretches of fast flow where viscous loss has no distance to act, and progressively optimistic along long, narrow, slow pipes.'
        ]
      },
      {
        heading: 'The pressure–speed trade-off: the venturi',
        body: [
          'A horizontal pipe that narrows (a <strong>venturi</strong>) makes the trade-off algebraic. Height is constant, so ρgh cancels between sections, leaving P<sub>1</sub> + ½ρv<sub>1</sub>² = P<sub>2</sub> + ½ρv<sub>2</sub>². Continuity forces v<sub>2</sub> = A<sub>1</sub>v<sub>1</sub>/A<sub>2</sub> &gt; v<sub>1</sub> in the throat, so the pressure <em>must</em> fall: <strong>P<sub>1</sub> − P<sub>2</sub> = ½ρ(v<sub>2</sub>² − v<sub>1</sub>²)</strong>. Water driven from 2 m/s to 10 m/s through a five-to-one area drop loses ½ × 1000 × (100 − 4) = 48,000 Pa ≈ 48 kPa of pressure — about half an atmosphere, plainly visible as a manometer difference.',
          'The venturi meter reads flow from exactly this drop, and the atomizer and the Bunsen burner\u2019s air intake both use the throat\u2019s low pressure to entrain a second fluid: fast gas over the nozzle, suction, spray.'
        ]
      },
      {
        heading: 'Torricelli\u2019s tank: v = √(2gh)',
        body: [
          'Puncture a tank a depth h below the surface. Apply Bernoulli from the free surface (speed ≈ 0 if the tank is wide, pressure atmospheric) to the jet just outside the hole (pressure atmospheric again, height lower by h): the pressure and the ρgh terms leave nothing but ½ρv² = ρgh, so <strong>v = √(2gh)</strong> — <strong>Torricelli\u2019s theorem</strong>. The water leaves with exactly the speed a stone would gain falling the same height h from rest. Five metres of head give √(2 × 9.8 × 5) = √98 = 9.9 m/s.',
          'As the tank drains, h falls and the jet weakens with it — the reason a watering can\u2019s arc slowly dies. And the jet\u2019s range is a projectile problem: with the hole a height y above the ground, the range works out to 2√(hy), maximal when the hole sits at half the water depth — a lovely bit of bookkeeping the lab lets you check.'
        ]
      },
      {
        heading: 'Applications — and where to be careful',
        body: [
          'The tour of applications: an <strong>aerofoil</strong> is shaped and angled so that air flowing over the top is faster than air below, lowering the pressure above and lifting the wing — but beware the popular \u201cequal transit time\u201d story (that the two streams must reunite at the trailing edge); that explanation is simply false, and the real physics is about the wing turning the flow downward, with Bernoulli a fair bookkeeping of the speed field once you have it. A <strong>spinning ball</strong> drags a boundary layer around with it, changing the speed difference between its two sides (the Magnus effect): the curve of a free kick, the dip of a topspin lob. A <strong>chimney</strong> draws better in a wind because fast air at the stack top lowers the pressure there; a <strong>shower curtain</strong> is pushed inward by the fast falling water\u2019s low pressure — helped along by airflow entrainment.',
          'The honest caveat: Bernoulli\u2019s equation describes an ideal fluid, and the applications live in a real one. It tells the truth about the speed–pressure bookkeeping along a streamline you already know; it does not by itself predict the flow pattern. That is why this chapter\u2019s laboratory measures pressure and speed directly instead of asserting them.'
        ]
      }
    ],
    workedExample: {
      problem: 'A horizontal venturi carries water (ρ = 1000 kg/m³): A₁ = 0.010 m², v₁ = 2.0 m/s, throat A₂ = 0.0020 m², upstream pressure P₁ = 200 kPa. (a) Find v₂ and Q. (b) Find the pressure drop and the throat pressure. (c) Separately, a tank is punctured 5.0 m below the water surface: find the efflux speed.',
      solution: [
        'Step 1 — (a) continuity: v₂ = A₁v₁/A₂ = 0.010 × 2.0/0.0020 = 10 m/s; Q = A₁v₁ = 0.020 m³/s.',
        'Step 2 — (b) Bernoulli (horizontal): P₁ − P₂ = ½ρ(v₂² − v₁²) = ½ × 1000 × (100 − 4) = 48,000 Pa = 48 kPa.',
        'Step 3 — throat pressure: P₂ = 200 − 48 = 152 kPa.',
        'Step 4 — (c) Torricelli: v = √(2gh) = √(2 × 9.8 × 5.0) = √98 = 9.9 m/s.',
        'Answer: v₂ = 10 m/s, Q = 0.020 m³/s; ΔP = 48 kPa, P₂ = 152 kPa; efflux 9.9 m/s. Reasonableness: check the totals — P₁ + ½ρv₁² = 200,000 + 2,000 = 202 kPa and P₂ + ½ρv₂² = 152,000 + 50,000 = 202 kPa: the Bernoulli sum is conserved.'
      ]
    },
    keyPoints: [
      'Bernoulli: P + ½ρv² + ρgh = constant along a streamline of steady incompressible non-viscous flow.',
      'Each term is an energy per unit volume (pascals): pressure, dynamic ½ρv², and gravitational ρgh.',
      'Horizontal venturi: P₁ − P₂ = ½ρ(v₂² − v₁²); faster means lower pressure.',
      'Torricelli: v = √(2gh) — efflux speed equals free-fall speed from the surface to the hole.',
      'Applications (wings, spinning balls, atomizers, chimneys) use the trade-off — but the \u201cequal transit time\u201d wing story is a myth; Bernoulli bookkeeps a flow field, it does not derive it.'
    ],
    misconceptions: [
      { wrong: 'Fast-moving fluid has lower pressure because it is less dense.', right: 'At everyday speeds the density change is negligible (that is the incompressibility assumption). The pressure falls because energy has been shifted into kinetic form along the streamline — a trade, not a thinning.' },
      { wrong: 'Bernoulli explains flight because air must travel farther over the curved top and therefore faster (equal transit time).', right: 'Equal transit time is experimentally false — the upper stream actually arrives early. Lift comes from the wing turning flow downward; Bernoulli then correctly relates the resulting speed difference to the pressure difference. Use the principle, drop the myth.' },
      { wrong: 'Bernoulli\u2019s equation applies anywhere in any flow.', right: 'It is a streamline statement under ideal-flow conditions. Mixing points from different streamlines in complicated (especially turbulent or separated) flow, or ignoring viscous losses in long pipes, gives wrong answers.' }
    ],
    checks: [
      {
        q: 'Water speeds up from 2 m/s to 10 m/s in a horizontal venturi (ρ = 1000 kg/m³). The pressure drop is',
        options: ['4.8 kPa', '48 kPa', '480 kPa', 'zero'],
        answer: 1,
        explain: 'ΔP = ½ρ(v₂² − v₁²) = ½ × 1000 × (100 − 4) = 48,000 Pa = 48 kPa. The kinetic energy gained per volume is paid for by pressure.'
      },
      {
        q: 'Torricelli\u2019s theorem gives the efflux speed from a hole a depth h below the surface as',
        options: ['√(gh)', '√(2gh)', '2gh', 'gh/2'],
        answer: 1,
        explain: 'Bernoulli between surface (atmospheric, ~zero speed) and jet (atmospheric, depth h lower) leaves ½ρv² = ρgh, so v = √(2gh) — the free-fall speed through height h.'
      },
      {
        q: 'Two identical tanks drain through identical holes, one filled with water and one with mercury (ρ = 13,600 kg/m³), both filled to the same depth h. The efflux speeds compare as',
        options: ['mercury much faster', 'water much faster', 'equal — density cancels', 'mercury, but only slightly'],
        answer: 2,
        explain: 'v = √(2gh) contains no density: the heavier fluid\u2019s extra pressure head is exactly cancelled by the extra mass it must accelerate. Torricelli\u2019s result is density-blind.'
      }
    ],
    faq: [
      { q: 'If pressure drops where flow is fast, does the pressure recover when the pipe widens again?', a: 'Yes — that is the diffuser: continuity slows the flow and Bernoulli gives the pressure back (minus viscous losses). The venturi meter deliberately widens after the throat to recover most of the drop it measured.' },
      { q: 'Can a wing\u2019s lift really be explained without Bernoulli?', a: 'Yes — Newton\u2019s third law on the downwash does the job: the wing pushes air down, air pushes wing up. Bernoulli and downwash are two bookkeepings of the same flow, not rival theories. The version to distrust is only the equal-transit-time story.' },
      { q: 'Why does a shower curtain move inward?', a: 'The falling water and the air it drags move faster than the still air outside the curtain, so the inside pressure is lower and the outside air pushes the curtain in. Bernoulli is the main term; entrainment of air by the jet reinforces it.' }
    ]
  };

  /* 5.11 — Viscosity, Stokes' Law & Terminal Velocity */
  N.content['viscosity-stokes'] = {
    intro: [
      'Pour water and pour honey from the same spoon: one leaves in a splash, the other in a rope that seems to think about it. The difference is <strong>viscosity</strong> — the internal friction of a fluid, the property that decides how much a fluid resists the sliding of its own layers. It is why lubricants exist, and why a small steel sphere dropped in oil falls at a speed you can time with a wristwatch.',
      'This topic defines viscosity and its unit, states Stokes\u2019 drag law, derives the terminal velocity by balancing three forces, builds the falling-sphere method for measuring η, and ends with the honest cold exception: superfluid helium.'
    ],
    sections: [
      {
        heading: 'Internal friction: what viscosity is',
        body: [
          'Imagine two parallel plates with fluid between them, the top plate dragged slowly. The fluid sticks to both plates, so a velocity gradient forms: layers near the top move fast, layers near the bottom hardly at all. The force needed to keep the plate moving grows with the gradient: F/A = η (dv/dy), and the constant of proportionality <strong>η (eta)</strong> is the <strong>coefficient of viscosity</strong>, unit Pa·s (pascal-second: force per area per speed gradient). Water\u2019s η ≈ 1.0 × 10<sup>−3</sup> Pa·s; machine oil ≈ 0.5; glycerin ≈ 1.5; honey ≈ 10 (and wildly temperature-dependent — cooling honey by 10 °C can double it). Gases are thinner than water (air ≈ 1.8 × 10<sup>−5</sup> Pa·s) and, oddly, get <em>more</em> viscous when heated, unlike liquids.',
          'Viscosity is momentum diffusion: it is the mechanism by which faster layers hand momentum to slower ones. In pipes it sets the pressure drop per metre (Poiseuille flow, where the flow rate goes as the fourth power of the radius — the physics of narrowed arteries); around moving bodies it sets the drag.'
        ]
      },
      {
        heading: 'Stokes\u2019 law: drag on a small slow sphere',
        body: [
          'For a sphere of radius r moving slowly (speed v) through a fluid of viscosity η, George Stokes derived the drag exactly: <strong>F = 6π η r v</strong>. The formula is valid for <em>creeping flow</em> — when the sphere\u2019s own Reynolds number Re<sub>p</sub> = ρ<sub>f</sub> v d/η is of order 1 or less, meaning viscous forces dominate inertia around the sphere — and for a sphere far from walls. Note the structure: drag is proportional to speed (not speed squared, as for large fast bodies), to radius (not cross-sectional area), and of course to η.',
          'The validity flag matters and the lab displays it live. A 2 mm steel sphere terminal in oil (v = 0.030 m/s) has Re<sub>p</sub> = 900 × 0.030 × 0.002/0.5 ≈ 0.1 — comfortably creeping, so Stokes applies. The same sphere in water would run at 15 m/s with Re<sub>p</sub> ~ 30,000: utterly outside Stokes\u2019 regime, which is why falling-sphere viscometry uses oils and glycerin, never water.'
        ]
      },
      {
        heading: 'Terminal velocity: three forces in balance',
        body: [
          'Drop the sphere in. Three vertical forces act: weight W = (4/3)πr³ρ<sub>s</sub>g downward, buoyancy F<sub>b</sub> = (4/3)πr³ρ<sub>f</sub>g upward, and Stokes drag 6πηrv upward (opposing motion). At first the speed is small, drag is negligible, and the sphere accelerates at nearly g(1 − ρ<sub>f</sub>/ρ<sub>s</sub>). As v grows, drag grows proportionally, until the net force vanishes and the speed settles at the <strong>terminal velocity</strong>: set the sum to zero and solve,',
          '<strong>v<sub>t</sub> = 2r²(ρ<sub>s</sub> − ρ<sub>f</sub>)g / (9η)</strong>. The formula reads like a ranking: bigger, denser spheres fall faster (r² — area versus volume in competition); denser or colder (thicker) fluids slow everything down. A 1.0 mm radius steel sphere (ρ<sub>s</sub> = 7800) in machine oil (ρ<sub>f</sub> = 900, η = 0.5 Pa·s) gives v<sub>t</sub> = 2 × (10<sup>−3</sup>)² × 6900 × 9.8/(9 × 0.5) = 0.030 m/s — three centimetres per second, timed comfortably by eye. The v–t curve flattens onto v<sub>t</sub> within a few hundredths of a second; the lab plots it live.'
        ]
      },
      {
        heading: 'The falling-sphere method for measuring η',
        body: [
          'Invert the terminal-velocity formula and you have a viscometer: <strong>η = 2r²(ρ<sub>s</sub> − ρ<sub>f</sub>)g / (9 v<sub>t</sub>)</strong>. Drop a sphere of known radius and density into the fluid, time its steady fall between two marks a measured distance apart (well below the entry region, so the speed is truly terminal), and η falls out. The classical refinements are honest experimental craft: use a wide tall vessel (wall corrections shrink as container radius over sphere radius grows), constant-temperature baths (η moves percent-level per kelvin), and many spheres averaged — plus a check that Re<sub>p</sub> stayed below ~1 so Stokes was valid.',
          'This is the method the lab below runs as its challenge mode: choose a mystery oil, time the fall, and solve for η yourself.'
        ]
      },
      {
        heading: 'The cold exception: superfluids',
        body: [
          'Every rule in this topic assumes the fluid has <em>some</em> internal friction. Nature keeps one spectacular exception in the cold: below 2.17 K, liquid helium-4 enters a <strong>superfluid</strong> phase. Its viscosity, measured by flow through fine capillaries, is so small that no upper bound has ever been detected in that flow mode — it leaks through microscopic cracks that block normal liquids and creeps up the container walls and over the rim as a thin film. This is genuinely quantum behaviour — a macroscopic fraction of the atoms condenses into a single collective state — and it cannot be described by Stokes\u2019 law or Poiseuille flow, which both presuppose internal friction. Two-fluid hydrodynamics, which treats superfluid helium as a mixture of a normal and a superfluid component, is the honest description, and it lies beyond this course. The takeaway is a clean boundary: everything in this chapter belongs to viscous fluids; helium below its lambda point has left the room.'
        ]
      }
    ],
    workedExample: {
      problem: 'A steel sphere of radius 1.0 mm (ρ_s = 7800 kg/m³) falls through machine oil (ρ_f = 900 kg/m³, η = 0.50 Pa·s); g = 9.8 m/s². (a) Find the terminal velocity. (b) Verify the Stokes drag at that speed equals the effective weight. (c) In a falling-sphere experiment the same sphere falls 15.0 cm between marks in 5.0 s. Find η from the measurement.',
      solution: [
        'Step 1 — (a) formula: v_t = 2r²(ρ_s − ρ_f)g/(9η).',
        'Step 2 — substitution: numerator = 2 × (1.0 × 10⁻³)² × (7800 − 900) × 9.8 = 2 × 10⁻⁶ × 6900 × 9.8 = 0.1352.',
        'Step 3 — divide: v_t = 0.1352/(9 × 0.50) = 0.1352/4.5 = 0.0300 m/s.',
        'Step 4 — (b) drag: F = 6πηrv_t = 6π × 0.50 × 0.001 × 0.0300 = 2.83 × 10⁻⁴ N. Effective weight: (4/3)πr³(ρ_s − ρ_f)g = (4/3)π × 10⁻⁹ × 6900 × 9.8 = 2.83 × 10⁻⁴ N — equal, as terminal balance demands.',
        'Step 5 — (c) inverse problem: measured v = 0.150/5.0 = 0.030 m/s; η = 2r²(ρ_s − ρ_f)g/(9v) = 0.1352/(9 × 0.030) = 0.50 Pa·s — the true value recovered.',
        'Answer: v_t = 0.0300 m/s (3.0 cm/s); drag = effective weight = 2.83 × 10⁻⁴ N; η measured = 0.50 Pa·s. Reasonableness: Re_p = 900 × 0.030 × 0.002/0.5 = 0.11 < 1, so Stokes\u2019 law was valid throughout.'
      ]
    },
    keyPoints: [
      'Viscosity η is internal friction: F/A = η(dv/dy); unit Pa·s; water 10⁻³, oil 0.5, honey ~10 (all strongly temperature-dependent).',
      'Stokes\u2019 law for a slow small sphere: F = 6πηrv — drag proportional to speed, valid only for Re_p = ρ_f v d/η ≲ 1.',
      'Terminal velocity: v_t = 2r²(ρ_s − ρ_f)g/(9η), from weight = buoyancy + drag.',
      'Falling-sphere viscometry inverts it: η = 2r²(ρ_s − ρ_f)g/(9v_t) — time a terminal fall, know the viscosity.',
      'Superfluid helium below 2.17 K has effectively zero viscosity in some flow modes — a quantum state outside Stokes/Poiseuille physics altogether.'
    ],
    misconceptions: [
      { wrong: 'Heavier objects always reach a higher terminal velocity in a fluid.', right: 'For Stokes spheres, v_t ∝ r²(ρ_s − ρ_f): a lead and a glass sphere of equal radius both fall slower in glycerin than in oil, and buoyancy subtracts. Only the density <em>difference</em> and r² drive v_t.' },
      { wrong: 'Terminal velocity means the drag equals the weight.', right: 'It means drag plus buoyancy equals weight. In dense fluids buoyancy matters: for ρ_s → ρ_f the sphere never falls at all (neutral buoyancy), no matter how small η is.' },
      { wrong: 'Stokes\u2019 law works for any sphere in any fluid.', right: 'It is a creeping-flow result: Re_p = ρ_f v d/η must be ~1 or less, and the sphere must be far from walls. A steel ball in water violates it by four orders of magnitude; use the quadratic drag regime there instead.' }
    ],
    checks: [
      {
        q: 'The SI unit of viscosity is',
        options: ['Pa', 'Pa·s', 'N·s/m', 'J·s'],
        answer: 1,
        explain: 'From F/A = η(dv/dy): η = (Pa)/(s⁻¹) = Pa·s. (The older unit, the poise, equals 0.1 Pa·s.)'
      },
      {
        q: 'Doubling the radius of a Stokes sphere in the same fluid changes the terminal velocity by a factor of',
        options: ['2', '4', '8', '½'],
        answer: 1,
        explain: 'v_t ∝ r²: weight and buoyancy grow as r³ but drag grows only as r, so the balance speed scales as r². Doubling radius quadruples v_t.'
      },
      {
        q: 'In the falling-sphere method you time a terminal fall and compute η. The measurement is invalid if',
        options: ['the sphere is steel rather than glass', 'the sphere\u2019s Reynolds number is much greater than 1', 'the fall distance is 15 cm rather than 20 cm', 'the room is slightly warm'],
        answer: 1,
        explain: 'Stokes\u2019 law — the basis of the inversion — holds only for creeping flow, Re_p ≲ 1. Material choice, mark spacing and temperature are all manageable; leaving the creeping regime breaks the formula itself.'
      }
    ],
    faq: [
      { q: 'Why does honey get runnier when warm and air get thicker?', a: 'In liquids, viscosity is molecules sliding past neighbours over an energy barrier — heat helps them hop, so η falls. In gases, viscosity comes from molecules flying between layers carrying momentum; heat makes them fly faster, so η rises. Opposite mechanisms, opposite signs.' },
      { q: 'Is terminal velocity reached only in viscous liquids?', a: 'Any fluid gives a terminal speed once drag grows with speed enough to balance the driving force — a raindrop in air, a skydiver, a hailstone. What changes is the drag law: Stokes (F ∝ v) for tiny slow things, quadratic (F ∝ v²) for big fast ones.' },
      { q: 'What is actually happening at the superfluid transition?', a: 'Below the lambda point (2.17 K for helium-4) a macroscopic fraction of the atoms occupies one quantum state (a Bose–Einstein condensate). That component flows without the momentum-exchanging collisions we call viscosity — hence film creep and eternal flow in rings, and hence the need for a theory beyond this chapter.' }
    ]
  };
})(typeof window !== 'undefined' ? (window.NERDLYY = window.NERDLYY || {}) : (globalThis.NERDLYY = globalThis.NERDLYY || {}));
