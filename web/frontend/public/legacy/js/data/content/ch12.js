/* Nerdlyy lesson content — Chapter 12: Nuclear and Particle Physics */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 12.1 — Nuclear Structure & Properties */
  N.content['nuclear-structure'] = {
    intro: [
      'In 1909 Hans Geiger and Ernest Marsden, working under Rutherford, fired alpha particles at gold foil only a few hundred atoms thick. Almost every particle sailed straight through — but roughly one in eight thousand came <em>backwards</em>, rebounding from something small, heavy and fiercely positive hidden deep inside the atom. Rutherford said it was like firing a shell at tissue paper and having the shell bounce back and hit you. From that astonishment came the nuclear model of the atom: over 99.9% of the mass squeezed into a core about a hundred thousand times smaller than the atom itself.',
      'This topic builds the bookkeeping you will use for the whole chapter: how a nucleus is described by its proton number Z, neutron number N and mass number A; what isotopes are and why chemists and doctors care about them; how big and how staggeringly dense nuclear matter is; and which combinations of protons and neutrons nature allows to survive. The Nuclear Structure Lab below lets you build nuclei on the N–Z map yourself.'
    ],
    sections: [
      {
        heading: 'The cast: protons, neutrons and the notation ᴬ<sub>Z</sub>X',
        body: [
          'A nucleus contains two kinds of <strong>nucleon</strong>: the <strong>proton</strong>, charge +e = +1.602 × 10<sup>−19</sup> C and mass 1.00728 u, and the <strong>neutron</strong>, electrically neutral and slightly heavier at 1.00867 u. The number of protons Z fixes the element: every atom with Z = 6 is carbon, full stop, whatever else is in its nucleus. The number of neutrons is N, and together they give the <strong>mass number</strong> A = Z + N — the count of nucleons, since protons and neutrons weigh nearly the same.',
          'We write a nucleus as <sup>A</sup><sub>Z</sub>X: the element symbol X already tells you Z, the left superscript gives A, and you subtract to get N. Thus <sup>235</sup><sub>92</sub>U has 92 protons and 235 − 92 = 143 neutrons, and <sup>56</sup><sub>26</sub>Fe has 26 protons and 30 neutrons. Writing the charge number below and the nucleon number above keeps nuclear equations honest, because both numbers must balance on the two sides of every reaction and decay you will meet later in this chapter.'
        ]
      },
      {
        heading: 'Isotopes: same element, different recipe',
        body: [
          '<strong>Isotopes</strong> are nuclei with the same Z but different N — the same element wearing different masses. Hydrogen has three famous ones: <sup>1</sup><sub>1</sub>H (ordinary hydrogen, no neutrons), <sup>2</sup><sub>1</sub>H (deuterium, one neutron — the “heavy” in heavy water) and <sup>3</sup><sub>1</sub>H (tritium, two neutrons, radioactive). Carbon-12 (6 protons, 6 neutrons) makes up 98.9% of natural carbon, while carbon-14 (6 protons, 8 neutrons) is a rare radioactive isotope produced by cosmic rays — and the clock behind radiocarbon dating.',
          'Because isotopes share the same electron structure, their <em>chemistry</em> is essentially identical: your body cannot taste the difference between water and heavy water. But the <em>nucleus</em> knows. Nuclear stability, radioactivity and reaction rates depend on N and Z, which is why medicine and archaeology pick isotopes as deliberately as tools. Same element, radically different nuclear behaviour — the whole of this chapter rests on that distinction.'
        ]
      },
      {
        heading: 'How big, how dense',
        body: [
          'Scattering experiments give a beautifully simple rule for nuclear size: <strong>R ≈ 1.2 A<sup>1/3</sup> fm</strong>, where 1 fm (femtometre) = 10<sup>−15</sup> m. For iron-56, A<sup>1/3</sup> = 56<sup>1/3</sup> ≈ 3.83, so R ≈ 1.2 × 3.83 ≈ 4.6 fm — about four millionths of a nanometre. The atom around it is roughly 10<sup>−10</sup> m across, some ten thousand times wider: if the atom were a sports stadium, the nucleus would be a marble on the centre spot, which is why Rutherford’s alpha particles almost never hit anything.',
          'The cube-root law hides a profound fact. Volume goes as R<sup>3</sup>, and R<sup>3</sup> ∝ A, so volume is simply proportional to the number of nucleons — nucleons are incompressible identical bricks, and every nucleus is built at the same packing density. Work out that density once: mass ≈ A × 1.66 × 10<sup>−27</sup> kg packed into a sphere of radius 1.2 A<sup>1/3</sup> fm, and the A cancels, leaving ρ ≈ 2.3 × 10<sup>17</sup> kg/m<sup>3</sup> for <em>every</em> nucleus. A single cubic centimetre of nuclear matter would weigh about 2.3 × 10<sup>11</sup> kg — 230 million tonnes, the mass of a small mountain in a sugar cube.'
        ]
      },
      {
        heading: 'The stability band: who survives',
        body: [
          'Not every mixture of protons and neutrons holds together. Plot all known nuclei with Z along one axis and N along the other and the stable ones form a narrow <strong>stability band</strong>. For light nuclei it hugs the line N = Z: the two nuclear fluids mix best in equal parts. As Z grows the band bends upward toward more neutrons: lead-208 manages only 82 protons against 126 neutrons (N/Z ≈ 1.54), and every known nucleus with Z greater than 83 (bismuth) is radioactive.',
          'The reason is a tug-of-war between two forces you will meet properly in the next topic. The strong nuclear force glues nucleons together but only touches nearest neighbours, while the protons’ electric repulsion is weaker yet long-range — <em>every</em> proton pushes on <em>every</em> other proton. Extra neutrons dilute the repulsion and add binding without adding charge, so heavy nuclei need a neutron surplus. Bismuth-209, long counted as the last stable nucleus, was found in 2003 to decay with a half-life of 2 × 10<sup>19</sup> years — about a billion times the age of the universe, a reminder that “stable” is an experimental verdict, not a decree.'
        ]
      }
    ],
    workedExample: {
      problem: 'The iron-56 nucleus contains 26 protons and 30 neutrons. (a) Estimate its radius from R = 1.2 × A^(1/3) fm. (b) Estimate the density of nuclear matter, taking each nucleon as 1.66 × 10⁻²⁷ kg. (c) What would a 1 cm³ block of nuclear matter weigh?',
      solution: [
        'Step 1 — given: A = 56, so we need the cube root of 56. Since 3.8³ = 54.9 and 3.9³ = 59.3, A^(1/3) ≈ 3.83.',
        'Step 2 — radius: R ≈ 1.2 × 3.83 = 4.6 fm = 4.6 × 10⁻¹⁵ m.',
        'Step 3 — mass: m ≈ 56 × 1.66 × 10⁻²⁷ kg = 9.30 × 10⁻²⁶ kg.',
        'Step 4 — volume: V = (4/3)πR³ = (4/3)π(4.6 × 10⁻¹⁵)³ = (4/3)π(9.7 × 10⁻⁴⁴) = 4.1 × 10⁻⁴³ m³.',
        'Step 5 — density: ρ = m/V = (9.30 × 10⁻²⁶)/(4.1 × 10⁻⁴³) ≈ 2.3 × 10¹⁷ kg/m³.',
        'Step 6 — the cube: 2.3 × 10¹⁷ kg/m³ × 10⁻⁶ m³ = 2.3 × 10¹¹ kg, about 230 million tonnes.',
        'Answer: R ≈ 4.6 fm and ρ ≈ 2.3 × 10¹⁷ kg/m³. Note that the A in the mass and the A^(1/3) in the volume cancel, so this density comes out the same for every nucleus — which is exactly why R grows only as the cube root of A.'
      ]
    },
    keyPoints: [
      'A nucleus contains Z protons (fixing the element) and N neutrons, with mass number A = Z + N, written <sup>A</sup><sub>Z</sub>X.',
      '<strong>Isotopes</strong> share Z but differ in N: identical chemistry, very different nuclear behaviour (e.g. <sup>12</sup>C vs <sup>14</sup>C).',
      'Nuclear radius follows R ≈ 1.2 A<sup>1/3</sup> fm; because volume ∝ A, nuclear matter has the same density in every nucleus.',
      'That density is about 2.3 × 10<sup>17</sup> kg/m<sup>3</sup> — a sugar cube of it would outweigh a mountain.',
      'Stable nuclei form a band on the N–Z plot: N ≈ Z for light nuclei, N &gt; Z for heavy ones; nothing with Z &gt; 83 is stable.'
    ],
    misconceptions: [
      { wrong: 'Electrons must live inside the nucleus too, since atoms are neutral.', right: 'The nucleus is protons and neutrons only. Confining an electron (a light particle with a large quantum wavelength) inside a femtometre-sized box is forbidden by quantum mechanics — its minimum kinetic energy there would dwarf any binding it could gain. Atomic electrons live in the vastly larger space around the nucleus.' },
      { wrong: 'Isotopes are atoms of different elements that happen to weigh the same.', right: 'Atoms of different elements with the same A are called isobars, not isotopes. Isotopes have the same Z (same element) and different N: carbon-12 and carbon-14 are both carbon; carbon-14 and nitrogen-14 are isobars.' },
      { wrong: 'Heavy nuclei are huge compared with light ones, and their nucleons are packed looser.', right: 'Nucleons are incompressible identical objects. Since R ∝ A^(1/3), uranium-238 is only about 6 times wider than helium-4 while weighing 60 times more. The density is essentially the same constant 2.3 × 10¹⁷ kg/m³ for every nucleus in the table.' }
    ],
    checks: [
      {
        q: 'The nucleus ⁵⁶₂₆Fe contains',
        options: ['26 protons and 30 neutrons', '30 protons and 26 neutrons', '56 protons and 26 neutrons', '26 protons and 56 neutrons'],
        answer: 0,
        explain: 'The subscript Z = 26 gives the protons; the superscript A = 56 gives the total nucleons, so N = A − Z = 56 − 26 = 30 neutrons.'
      },
      {
        q: 'What change turns a neutral carbon-12 atom into a neutral carbon-14 atom?',
        options: ['Add two electrons', 'Add two neutrons to the nucleus', 'Add two protons to the nucleus', 'Remove two neutrons from the nucleus'],
        answer: 1,
        explain: 'Isotopes of carbon must keep Z = 6. Going from A = 12 to A = 14 at fixed Z means adding two neutrons: carbon-14 is 6 protons + 8 neutrons.'
      },
      {
        q: 'Nucleus X has twice the mass number of nucleus Y. Roughly how do their radii compare?',
        options: ['X is twice as wide as Y', 'X is half as wide as Y', 'X is about 1.26 times as wide as Y', 'X is eight times as wide as Y'],
        answer: 2,
        explain: 'R ∝ A^(1/3), and the cube root of 2 is 1.26. Doubling A adds only 26% to the radius — nuclear volume, not radius, tracks the mass number.'
      }
    ],
    faq: [
      { q: 'If the nucleus is so tiny, how can anyone measure its size?', a: 'By throwing things at it. The way fast particles scatter off a nucleus — how many bounce back at each angle — depends sensitively on the size and charge distribution of the target. Rutherford’s alpha scattering set the first upper limit; modern electron-scattering experiments map nuclear radii to a few percent.' },
      { q: 'Why don’t the protons in a nucleus just repel each other apart?', a: 'They would, if electricity were the only force acting. At femtometre distances a much stronger but very short-ranged attraction between nucleons — the strong nuclear force — overwhelms the electric repulsion. How strong, and at what cost, is the subject of the binding-energy topic and the fundamental-interactions topic.' },
      { q: 'Is anything smaller than a proton known?', a: 'Yes: quarks, which sit inside protons and neutrons, and the electron. As far as every experiment to date can tell, quarks, charged leptons and the force carriers are point-like — no internal structure has ever been resolved, down to scales of about 10⁻¹⁹ m.' }
    ]
  };

  /* 12.2 — Mass Defect & Binding Energy */
  N.content['binding-energy'] = {
    intro: [
      'Weigh the parts, then weigh the whole, and the whole comes up short. Two free protons and two free neutrons have a total mass of 4.0330 u; a helium-4 nucleus weighs 4.0026 u. About 0.0304 u — three-quarters of one percent — has simply vanished. Nothing is broken: the missing mass left the nucleus as radiant energy at the moment it assembled, in obedience to Einstein’s E = mc<sup>2</sup>. A helium nucleus is a discount that nature pays once, at formation.',
      'That missing mass, converted to energy, measures how tightly a nucleus is glued together — its <strong>binding energy</strong>. This topic turns the bookkeeping into arithmetic you can do on paper, then steps back to look at the single most consequential graph in applied physics: binding energy per nucleon against mass number. One curve explains why stars fuse, why reactors fission, and why iron, of all elements, is the ash at the bottom of the universe’s energy ladder. The Binding Energy Lab below lets you assemble nuclei and watch the balance settle.'
    ],
    sections: [
      {
        heading: 'Mass defect: the books that don’t balance',
        body: [
          'For a nucleus of mass M containing Z protons and N neutrons, the <strong>mass defect</strong> is Δm = Z m<sub>p</sub> + N m<sub>n</sub> − M: the difference between the sum of the free nucleon masses and the assembled nucleus. It is always positive for a bound nucleus — the whole is always lighter than its parts. Nuclear masses are measured to extraordinary precision by mass spectrometers that bend ion beams in magnetic fields, so Δm is an experimental number, not a guess.',
          'Nuclear physicists count mass in <strong>atomic mass units</strong>: 1 u = 1/12 of the mass of a neutral carbon-12 atom = 1.6605 × 10<sup>−27</sup> kg. In practice one uses <em>atomic</em> masses (of neutral atoms) rather than bare nuclear masses, because electrons come along for free: a hydrogen atom provides the proton <em>plus</em> its electron, and the Z electrons on each side of the bookkeeping cancel. Electron binding energies are a few electronvolts — utterly negligible against the millions of electronvolts (MeV) at stake in the nucleus.'
        ]
      },
      {
        heading: 'From missing mass to binding energy',
        body: [
          'Multiply the mass defect by c<sup>2</sup> and you have the <strong>binding energy</strong> E<sub>B</sub> = Δm c<sup>2</sup> — the energy that would have to be <em>supplied</em> to drag the nucleus apart into free nucleons, and (by energy conservation) the energy that was <em>released</em> when it formed. The conversion is worth memorising: 1 u of mass is equivalent to 931.5 MeV of energy. For helium-4, Δm ≈ 0.0304 u, so E<sub>B</sub> ≈ 0.0304 × 931.5 ≈ 28.3 MeV, or 7.07 MeV per nucleon.',
          'Notice the scale. Chemical bonds hold atoms together with a few electronvolts; the nuclear glue spends millions of electronvolts per nucleus. That factor of roughly a million between chemical and nuclear energy per event is why a kilogram of nuclear fuel can do what a thousand tonnes of coal does — and why the mass changes of chemistry (a charged battery really is a whisper heavier than a flat one) are far too small to weigh. The electronvolt (1 eV = 1.602 × 10<sup>−19</sup> J) is simply a convenient unit here.'
        ]
      },
      {
        heading: 'The binding-energy-per-nucleon curve',
        body: [
          'Total binding energy grows with A — bigger nuclei have more glue — so the informative quantity is <strong>binding energy per nucleon</strong>, B/A. Plotted against A, it rockets upward from deuterium’s 1.11 MeV to helium-4’s 7.07 MeV, climbs more gently to a broad peak of 8.79 MeV at iron-56, then slides slowly down to about 7.6 MeV at uranium. The peak is the whole story: iron-56 is the most tightly bound nucleus per nucleon, the energetic floor of nuclear matter.',
          'The shape has two causes. The strong force saturates — each nucleon bonds only to its nearest neighbours — so a nucleon on the nuclear surface has fewer bonds than one in the bulk, and small nuclei are mostly surface. That favors growth toward A ≈ 56. Working against it, proton–proton electric repulsion is long-range: it accumulates over the whole nucleus, growing roughly as Z<sup>2</sup>, and steadily erodes the binding of heavy nuclei. Beyond iron the electric bill wins, and stability per nucleon decays. Every energy-releasing nuclear process you know is a descent toward that iron peak.'
        ]
      },
      {
        heading: 'Fission, fusion and the descent to iron',
        body: [
          'A heavy nucleus can release energy by <strong>fission</strong>: splitting into two mid-weight fragments whose nucleons sit lower on the B/A curve. A uranium-235 fission releases about 200 MeV, roughly 0.85 MeV per nucleon. A light pair can release energy by <strong>fusion</strong>: deuterium and tritium merge into helium-4 and release 17.6 MeV — only a few percent of the uranium total, but an enormous 3.5 MeV per nucleon, four times fission’s rate. In December 1938, Lise Meitner and Otto Frisch read exactly this arithmetic off the curve within days of hearing of Hahn and Strassmann’s barium results, predicted the ~200 MeV release, and named the process fission.',
          'The curve also draws the universe’s energy budget. The Sun fuses about 600 million tonnes of hydrogen into helium each second, converting roughly 4 million tonnes of that mass into pure radiation — 3.8 × 10<sup>26</sup> W — while we sit 150 million kilometres away in the glow. And it sets the limits: fusing nuclei heavier than iron, or fissioning nuclei lighter than it, <em>costs</em> energy rather than releasing it.'
        ]
      }
    ],
    workedExample: {
      problem: 'Use atomic masses to find the binding energy of helium-4: hydrogen-1 atom = 1.007825 u, neutron = 1.008665 u, helium-4 atom = 4.002603 u. Also express the binding energy per nucleon and the fractional mass loss.',
      solution: [
        'Step 1 — given: Z = 2 protons (taken as 2 hydrogen atoms, so their electrons cancel against the 2 electrons in the helium atom), N = 2 neutrons, M(He-4) = 4.002603 u.',
        'Step 2 — principle: Δm = Z m_H + N m_n − M, using atomic masses; then E_B = Δm × 931.5 MeV.',
        'Step 3 — sum of the parts: 2 × 1.007825 + 2 × 1.008665 = 2.015650 + 2.017330 = 4.032980 u.',
        'Step 4 — mass defect: Δm = 4.032980 − 4.002603 = 0.030377 u ≈ 0.0304 u.',
        'Step 5 — binding energy: E_B = 0.030377 × 931.5 = 28.3 MeV.',
        'Step 6 — per nucleon and fraction: B/A = 28.3/4 = 7.07 MeV per nucleon; the mass loss is 0.0304/4.033 ≈ 0.75%.',
        'Answer: E_B ≈ 28.3 MeV, or 7.07 MeV per nucleon. Reasonable check: this sits below iron-56’s peak of 8.79 MeV per nucleon and far above deuterium’s 1.11 MeV — exactly where a light nucleus should sit on the curve.'
      ]
    },
    keyPoints: [
      'Mass defect: Δm = Z m<sub>p</sub> + N m<sub>n</sub> − M — always positive for a bound nucleus; the whole weighs less than the parts.',
      'Binding energy E<sub>B</sub> = Δm c<sup>2</sup>, with the essential conversion 1 u c<sup>2</sup> = 931.5 MeV.',
      'E<sub>B</sub> is the energy needed to pull the nucleus apart — equivalently the energy released when it assembled.',
      'B/A peaks at 8.79 MeV per nucleon at iron-56: light nuclei release energy by fusing, heavy ones by fissioning, both sliding down toward iron.',
      'Fission of U-235 releases about 200 MeV; D + T fusion releases 17.6 MeV (3.5 MeV per nucleon, versus fission’s 0.85).',
      'Nuclear energies are ~10<sup>6</sup> times chemical energies per event — the direct consequence of MeV-scale binding versus eV-scale bonds.'
    ],
    misconceptions: [
      { wrong: 'Binding energy is energy stored inside the nucleus, waiting to be let out.', right: 'The binding energy is the energy that has already been released at formation — or, equivalently, what you must now supply to break the nucleus apart. A tightly bound nucleus is a low-energy, low-mass state; that is precisely why it is stable.' },
      { wrong: 'The mass defect means mass was destroyed, contradicting conservation laws.', right: 'Mass and energy are one bookkeeping quantity. The missing mass left as radiation and kinetic energy when the nucleus formed; total mass-energy is exactly conserved. Lavoisier’s conserved mass is the near-perfect approximation that holds when energy changes are eV-scale rather than MeV-scale.' },
      { wrong: 'Since fission releases energy and fusion releases energy, any nuclear rearrangement must release energy.', right: 'Both processes only release energy because they move nuclei downhill toward iron-56 on the B/A curve. Fusing two iron nuclei, or fissioning carbon, would require energy input. Iron is the floor, not a starting point.' }
    ],
    checks: [
      {
        q: 'For a nucleus of mass M with Z protons and N neutrons, the mass defect is',
        options: ['M − (Z m_p + N m_n)', '(Z m_p + N m_n) − M', 'Z m_p + N m_n + M', '(Z − N) m_n'],
        answer: 1,
        explain: 'The defect is the shortfall of the assembled nucleus: the sum of the free parts minus the whole. It is positive for every bound nucleus — that positive Δm times c² is the binding energy.'
      },
      {
        q: 'One atomic mass unit of mass converted entirely into energy equals about',
        options: ['931.5 MeV', '1.602 × 10⁻¹⁹ J', '28.3 MeV', '1 MeV'],
        answer: 0,
        explain: '1 u = 1.6605 × 10⁻²⁷ kg, and E = mc² = (1.6605 × 10⁻²⁷)(3.00 × 10⁸)² ≈ 1.49 × 10⁻¹⁰ J ≈ 931.5 MeV. This single conversion factor powers most nuclear arithmetic.'
      },
      {
        q: 'On the binding-energy-per-nucleon curve, the broad maximum occurs at',
        options: ['hydrogen-1', 'helium-4', 'iron-56', 'uranium-238'],
        answer: 2,
        explain: 'B/A rises steeply for light nuclei, peaks at 8.79 MeV per nucleon at iron-56, then declines for heavy nuclei as proton repulsion accumulates. Both fusion and fission release energy by moving toward that peak.'
      }
    ],
    faq: [
      { q: 'Why is it legitimate to use atomic masses, with the electrons included?', a: 'Because the electrons cancel. Replace each bare proton mass with a hydrogen-atom mass and you have added exactly Z electrons; the tabulated atomic mass of the nucleus’s element also contains exactly Z electrons. Both sides of the bookkeeping carry the same electrons, and their chemical binding energies (a few eV) are a million times smaller than the MeV at stake.' },
      { q: 'Does E = mc² apply to ordinary energy changes too, like a hot cup of tea?', a: 'Yes, universally. A cooled tea really weighs less — but a 1 kg tea cooling by 80 °C loses about 3 × 10⁻¹² kg, utterly unweighable. Nuclear processes are special only because their energy changes per event are a million times larger, making the mass change about 1% and easily measurable.' },
      { q: 'Why does B/A fall for nuclei heavier than iron if the strong force keeps binding them?', a: 'The strong force saturates — each nucleon bonds only to nearby nucleons, so its contribution to B/A stops growing. But electric repulsion between protons is long-range and accumulates across the whole nucleus, roughly as Z². Past A ≈ 56 the electric bill grows faster than the nuclear glue, and binding per nucleon declines.' }
    ]
  };

  /* 12.3 — Radioactive Decay & Its Mathematics */
  N.content['radioactive-decay'] = {
    intro: [
      'In 1896 Henri Becquerel left a uranium salt sitting on a wrapped photographic plate in a drawer, waiting for sunshine to run his experiment. The plate fogged anyway, in the dark. Something inside the uranium was firing radiation of its own accord — no trigger, no fuel, no permission. The Curies chased the effect into new elements, and physics soon had to accept that some nuclei rearrange themselves spontaneously, shedding energy as they fall toward stability.',
      'The deep feature of radioactivity is its <strong>randomness</strong>. No measurement, no chemical trick and no amount of watching tells you which nucleus goes next, or when. Yet whole samples obey a law of surgical precision, because each nucleus carries the same fixed probability of decaying per second. This topic catalogues the three decay channels — alpha, beta and gamma — writes their balanced equations, and derives the exponential decay law and the activity A = λN. The Radioactive Decay Simulator below rolls hundreds of dice-nuclei so you can watch the statistics converge.'
    ],
    sections: [
      {
        heading: 'Three radiations, three personalities',
        body: [
          'An <strong>alpha particle</strong> (α) is a helium-4 nucleus: two protons, two neutrons, charge +2e, mass 4 u. It is heavy and doubly charged, so it ionises matter ferociously and exhausts itself within a few centimetres of air — paper or the dead layer of your skin stops it. A <strong>beta-minus particle</strong> (β<sup>−</sup>) is an electron born inside the nucleus: light, singly charged, penetrating a few millimetres of aluminium. A <strong>gamma ray</strong> (γ) is a high-energy photon — no charge, no mass — and is only <em>attenuated</em>, never fully stopped, by centimetres of dense lead, its intensity falling exponentially.',
          'The inverse relation between ionising power and penetration is worth internalising: the more eagerly a radiation dumps energy into matter, the sooner it is spent. Alpha is the most damaging per track and the least penetrating; gamma the reverse. That trade-off drives radiation protection, and explains why an alpha emitter is a minor hazard on your skin but a serious one inhaled.'
        ]
      },
      {
        heading: 'Writing the books: balanced decay equations',
        body: [
          'Every nuclear equation must conserve <strong>mass number A</strong> and <strong>charge number Z</strong> (nucleon number and electric charge). In alpha decay the exiting helium nucleus takes A = 4 and Z = 2: <sup>238</sup><sub>92</sub>U → <sup>234</sup><sub>90</sub>Th + <sup>4</sup><sub>2</sub>He — the uranium loses 4 nucleons and 2 protons, becoming thorium. In beta-minus decay a neutron converts to a proton, and the emitted electron carries charge −1 while carrying away no nucleons: <sup>14</sup><sub>6</sub>C → <sup>14</sub><sub>7</sub>N + e<sup>−</sup> + ν̄<sub>e</sub>, with A fixed at 14 and the books balanced by the electron’s −1 against the proton’s +1.',
          'Note carefully: the beta electron is <em>not</em> an atomic electron knocked loose — it is created in the nucleus at the instant of decay (n → p + e<sup>−</sup> + ν̄<sub>e</sub>). Its mirror channel, beta-plus decay (p → n + e<sup>+</sup> + ν), emits a positron from proton-rich nuclei. Gamma emission changes neither A nor Z: after an alpha or beta decay the daughter nucleus is often left excited and sheds the surplus as a photon — which is why gamma rays accompany the other radiations.'
        ]
      },
      {
        heading: 'Randomness made mathematical',
        body: [
          'Quantify the randomness: if each nucleus has a fixed probability λ (the <strong>decay constant</strong>, units s<sup>−1</sup>) of decaying per unit time, then a sample of N nuclei loses dN = −λN dt. Solve that differential equation and the population falls exponentially: <strong>N = N<sub>0</sub>e<sup>−λt</sup></strong>. The decay has no memory — the nuclei remaining are not “aging”; each is exactly as likely to decay in the next second as it was a century ago. The <strong>activity</strong> A = λN (measured in becquerels, where 1 Bq = one decay per second) inherits the same exponential fall, since it simply counts decays per second.',
          'The constant λ fixes the clock for each isotope, and it is most naturally quoted through the <strong>half-life</strong> t<sub>½</sub> — the time for half a sample to decay. Set N = N<sub>0</sub>/2 in the decay law: N<sub>0</sub>/2 = N<sub>0</sub>e<sup>−λt½</sup> gives 2 = e<sup>λt½</sup>, so <strong>λ = ln 2 / t<sub>½</sub> ≈ 0.693 / t<sub>½</sub></strong>. Long half-life means small λ — a sluggish isotope. Half-life gets its own topic next; the point here is that one measurable constant λ generates both the smooth curve and the per-nucleus lottery beneath it.'
        ]
      },
      {
        heading: 'The neutrino: a particle invented to save the books',
        body: [
          'By the 1920s beta decay looked broken: the emitted electrons emerged with a <em>continuous</em> spread of energies, as if energy (and angular momentum) vanished at random. Bohr was driven to suggest conservation might hold only statistically. In 1930 Wolfgang Pauli proposed a “desperate remedy”: an invisible, nearly massless, neutral particle shares out the energy at each decay. Enrico Fermi built the theory around it in 1934 and named it the neutrino — “little neutral one”.',
          'Because the neutrino interacts only through the weak interaction, it took until 1956 for Frederick Reines and Clyde Cowan to detect one, using the torrent streaming from a nuclear reactor (work later honoured with a Nobel Prize). The vindication was total: conservation laws stood, and the weak interaction’s faintness became a field of study. Today about 65 billion solar neutrinos pass through every square centimetre of you each second, nearly all sailing on through the Earth — ghostly confirmation that the books of beta decay balance.'
        ]
      }
    ],
    workedExample: {
      problem: 'Radium-226 (half-life 1600 years) was the historically important isotope — the curie was defined from it. Estimate the activity of a 1.0 mg sample of pure radium-226. (1 u = 1.66 × 10⁻²⁷ kg; 1 year = 3.156 × 10⁷ s.)',
      solution: [
        'Step 1 — given: mass m = 1.0 × 10⁻⁶ kg, A = 226, t½ = 1600 y.',
        'Step 2 — count the nuclei: each nucleus has mass ≈ 226 u = 226 × 1.66 × 10⁻²⁷ = 3.75 × 10⁻²⁵ kg, so N = (1.0 × 10⁻⁶)/(3.75 × 10⁻²⁵) ≈ 2.7 × 10¹⁸ nuclei.',
        'Step 3 — decay constant: t½ = 1600 × 3.156 × 10⁷ s = 5.05 × 10¹⁰ s, so λ = ln 2 / t½ = 0.693/(5.05 × 10¹⁰) ≈ 1.37 × 10⁻¹¹ s⁻¹.',
        'Step 4 — activity: A = λN = (1.37 × 10⁻¹¹)(2.7 × 10¹⁸) ≈ 3.7 × 10⁷ s⁻¹ = 3.7 × 10⁷ Bq.',
        'Step 5 — sanity check: a milligram is a thousandth of a gram, and the curie (3.7 × 10¹⁰ Bq) was historically the activity of one gram of radium — so we should get a thousandth of that, i.e. 3.7 × 10⁷ Bq. Exactly what the arithmetic gives.',
        'Answer: about 3.7 × 10⁷ Bq (37 MBq) — each second, some 37 million of the 2.7 × 10¹⁸ nuclei fire.'
      ]
    },
    keyPoints: [
      'α = helium nucleus (charge +2e, A = 4): stopped by paper. β<sup>−</sup> = electron created in the nucleus: stopped by a few mm of aluminium. γ = photon: only attenuated (exponentially) by thick lead.',
      'Balanced equations conserve A and Z on both sides: <sup>238</sup><sub>92</sub>U → <sup>234</sup><sub>90</sub>Th + <sup>4</sup><sub>2</sub>He, and <sup>14</sup><sub>6</sub>C → <sup>14</sup><sub>7</sub>N + e<sup>−</sup> + ν̄<sub>e</sub>.',
      'Per nucleus, decay is random with fixed probability λ per unit time; in bulk, N = N<sub>0</sub>e<sup>−λt</sup> follows with clockwork precision.',
      'Activity A = λN measures decays per second (SI unit the becquerel, 1 Bq = 1 s<sup>−1</sup>).',
      'The half-life link: λ = ln 2 / t<sub>½</sub> ≈ 0.693 / t<sub>½</sub>.',
      'The neutrino was predicted from beta decay’s missing energy (Pauli 1930) and detected in 1956 — conservation laws survived the crisis.'
    ],
    misconceptions: [
      { wrong: 'Heating, squeezing or chemically combining a radioactive sample changes its decay rate.', right: 'Decay is set by the nucleus’s internal quantum mechanics at MeV energies; chemistry, temperature and pressure shuffle electrons at eV energies, a million times too feeble to matter. No known practical treatment changes a half-life.' },
      { wrong: 'The beta particle is one of the atom’s orbital electrons being flung out.', right: 'The beta-minus electron is created inside the nucleus when a neutron converts to a proton. It was not sitting anywhere beforehand — pair creation of this kind is routine in nuclear physics, and the atom’s own electrons are bystanders.' },
      { wrong: 'A radioactive sample is finished once its half-life has elapsed.', right: 'After one half-life exactly half the nuclei remain and are just as radioactive, gram for gram. The sample never reaches exactly zero — it halves forever, which is why long-lived waste stays a hazard for many half-lives.' }
    ],
    checks: [
      {
        q: 'Which radiation is stopped by a few millimetres of aluminium but passes through paper?',
        options: ['Alpha', 'Beta-minus', 'Gamma', 'Neutrino flux'],
        answer: 1,
        explain: 'Alpha particles (heavy, +2e) are stopped by paper; gamma rays need centimetres of lead and are only attenuated. The beta electron, light and singly charged, penetrates paper but not a few millimetres of aluminium.'
      },
      {
        q: 'In the decay ¹⁴C → ¹⁴N + e⁻ + ν̄ₑ, which quantities are conserved?',
        options: ['Mass number only', 'Charge number only', 'Both mass number and charge', 'Neither'],
        answer: 2,
        explain: 'A: 14 = 14 + 0 + 0. Charge: 6 = 7 + (−1) + 0. Both books balance — as they must in every nuclear equation — with the antineutrino carrying away no charge and the electron’s −1 offsetting nitrogen’s extra proton.'
      },
      {
        q: 'An activity of one becquerel means',
        options: ['one joule of energy released per hour', 'one nuclear decay per second', 'one half-life completed', 'one gram of radium'],
        answer: 1,
        explain: 'Activity counts decays per second: 1 Bq = 1 s⁻¹ = λN. It is a rate, not an energy or a mass — the energy per decay (MeV-scale) is a separate property of the isotope.'
      }
    ],
    faq: [
      { q: 'Where does the released decay energy actually end up?', a: 'As kinetic energy of the fragments and any photons, which collisions rapidly convert to heat. That is why the Earth’s interior stays geologically warm (uranium, thorium and potassium-40 decaying) and why spacecraft like Voyager carried radioisotope generators whose only “engine” is decaying plutonium-238 warming a thermocouple.' },
      { q: 'If decay is random, how can half-life tables quote exact numbers?', a: 'The randomness is per nucleus; the law of large numbers makes the sample smooth. With 10²⁰ nuclei, the fraction decaying in any interval is pinned to extraordinary precision — fluctuations of one part in a trillion — even though no individual nucleus has a schedule.' },
      { q: 'Why is an antineutrino emitted in beta-minus decay but a neutrino in beta-plus?', a: 'Lepton bookkeeping, explored later in the chapter: creating an electron (lepton number +1) must be balanced by an antineutrino (−1), while creating a positron (−1) is balanced by a neutrino (+1). Nature refuses to let total lepton number slip.' }
    ]
  };

  /* 12.4 — Half-Life & Decay Curves */
  N.content['half-life'] = {
    intro: [
      'Pop a bag of popcorn: every kernel pops at an unpredictable instant, yet the bag as a whole follows a rhythm any cook can time — a rush, then fewer, then a straggle of lonely pops. Radioactive nuclei pop the same way. Watch any single atom and you will learn nothing about when it will decay; watch a trillion of them and the population halves in a fixed, measurable <strong>half-life</strong> with the reliability of a Swiss train.',
      'That statistical regularity turns unstable nuclei into clocks, and clocks into tools: archaeologists date a campfire with carbon-14, geologists read rocks with uranium, doctors choose an isotope for tomorrow’s scan by its half-life as deliberately as a carpenter chooses a saw. This topic defines half-life, links it to the decay constant from the previous topic, reads it off decay curves, and puts it to work. The Half-Life Lab below gives you a virtual sample and a Geiger counter to practise on.'
    ],
    sections: [
      {
        heading: 'Halving without memory',
        body: [
          'The <strong>half-life</strong> t<sub>½</sub> of an isotope is the time in which half the nuclei present in a sample decay. Start with N<sub>0</sub> nuclei: after one half-life N<sub>0</sub>/2 remain, after two, N<sub>0</sub>/4, after n half-lives <strong>N/N<sub>0</sub> = (1/2)<sup>n</sup> = 2<sup>−t/t½</sup></strong>. After three half-lives, 12.5% remains; after ten, under 0.1%. The rule is unchanged no matter when you start counting — decay has no memory, so every surviving nucleus is, at every moment, as good as new.',
          'On a graph of activity or population against time, the curve drops from full height to half at t<sub>½</sub>, to a quarter at 2t<sub>½</sub>, to an eighth at 3t<sub>½</sub>. A quick way to read half-life off a decay curve: find the time at which the curve has fallen to half its starting value; check that it falls to a quarter at double that time. Because activity A = λN tracks N exactly, an activity-versus-time curve shows the same halvings — in practice one usually measures activity, not atoms.'
        ]
      },
      {
        heading: 'Linking t½ and λ',
        body: [
          'Half-life and decay constant are two languages for one clock. Insert t = t<sub>½</sub> and N = N<sub>0</sub>/2 into the decay law N = N<sub>0</sub>e<sup>−λt</sup>: dividing by N<sub>0</sub> gives ½ = e<sup>−λt½</sup>, so λt<sub>½</sub> = ln 2, hence <strong>λ = ln 2 / t<sub>½</sub> ≈ 0.693 / t<sub>½</sub></strong>. A short half-life means a large decay constant and a frantic isotope; a long half-life means a lazy one. Iodine-131 (t<sub>½</sub> = 8.0 days) has λ = 0.693/(8.0 × 86,400 s) ≈ 1.0 × 10<sup>−6</sup> s<sup>−1</sup> — about one in a million of its nuclei decays each second.',
          'Both forms — the exponential with λ, and the halving form with t<sub>½</sub> — describe the same curve, and you should choose whichever makes the arithmetic kindest. For whole numbers of half-lives, the halving form is mental arithmetic: three half-lives is one-eighth, five is one thirty-second. For fractional times, use the exponential (and logarithms, as in the worked example below). Never interpolate linearly: halfway through a half-life is not three-quarters remaining.'
        ]
      },
      {
        heading: 'Carbon-14: the archaeological clock',
        body: [
          'Cosmic rays keep the atmosphere stocked with carbon-14: fast neutrons convert <sup>14</sup>N into <sup>14</sup>C (via <sup>14</sup>N + n → <sup>14</sup>C + p), which oxidises to CO<sub>2</sub> and walks into every living thing through photosynthesis and food. While you live, your carbon exchanges with the atmosphere and your <sup>14</sup>C fraction — roughly one carbon atom in 10<sup>12</sup> — stays fixed. At death the exchange stops, the clock starts, and the <sup>14</sup>C (t<sub>½</sub> = 5730 years) decays away while the stable <sup>12</sup>C just sits there.',
          'Measure the remaining <sup>14</sup>C activity of an artefact against living wood and the age follows: a sample at 25% of the modern activity has lived exactly two half-lives, 2 × 5730 = 11,460 years. After about 50,000 years — eight to nine half-lives, under 0.4% remaining — the signal drowns in background, which is the method’s honest limit: it can date a mammoth camp, never a dinosaur. Further honesty: the atmospheric ratio wobbles with solar activity and fossil-fuel burning, so laboratories correct radiocarbon ages against calibration curves built from tree rings and lake sediments of known age.'
        ]
      },
      {
        heading: 'Choosing a half-life for the job',
        body: [
          'Medical physics is half-life engineering. Technetium-99m, the workhorse of diagnostic imaging, has t<sub>½</sub> = 6.0 hours: intense signal today, nearly gone tomorrow, so a patient’s dose fades within a day or two. Iodine-131 (8 days) lingers long enough to irradiate a thyroid over days of therapy. Cobalt-60 (5.3 years) gives radiotherapy units a steady output for years; fluorine-18 (110 minutes) is so short-lived that PET hospitals must make it on site with a cyclotron and run, literally, while it decays.',
          'The same logic runs backwards for waste and for smoke detectors. Spent reactor fuel contains isotopes with half-lives from seconds to hundreds of thousands of years: the short ones supply the fierce early heat, the long ones the quiet, centuries-long tail that demands deep storage. Americium-241 (432 years) in a smoke detector ionises air at a gentle, nearly constant rate for the life of the device — long enough to outlive the gadget, short enough that a source’s activity is well characterised. Half-life is never “good” or “bad”; it is a dial, matched to the job.'
        ]
      }
    ],
    workedExample: {
      problem: 'A charcoal fragment from an ancient fire has a carbon-14 activity equal to 40% of that of living wood. Taking the half-life of carbon-14 as 5730 years, estimate the age of the charcoal.',
      solution: [
        'Step 1 — given: N/N₀ = 0.40 (activity ratio equals the number ratio, since A = λN), t½ = 5730 y.',
        'Step 2 — principle: N/N₀ = e^(−λt) with λ = ln 2 / t½, so t = (t½/ln 2) × ln(N₀/N).',
        'Step 3 — logarithm: ln(N₀/N) = ln(1/0.40) = ln 2.5 = 0.916.',
        'Step 4 — substitution: t = (5730/0.693) × 0.916 = 8268 × 0.916 ≈ 7570 years.',
        'Step 5 — sanity check: 40% lies between 50% (one half-life, 5730 y) and 25% (two half-lives, 11,460 y), and nearer to one, so the age must sit between those bounds and nearer 5730 — 7570 does.',
        'Answer: about 7.6 × 10³ years. The fire burned roughly seventy-five centuries ago.'
      ]
    },
    keyPoints: [
      'Half-life: the time for half the nuclei in a sample to decay; after n half-lives, N/N<sub>0</sub> = (1/2)<sup>n</sup>.',
      'Three half-lives leave 12.5%; ten leave under 0.1% — the curve approaches zero but never touches it.',
      'λ = ln 2 / t<sub>½</sub> ≈ 0.693 / t<sub>½</sub> converts between the decay-constant and half-life languages.',
      'Carbon-14 (t<sub>½</sub> = 5730 y) dates once-living material back about 50,000 years: N/N<sub>0</sub> = 0.25 means an age of 11,460 y.',
      'Isotope choice is half-life choice: Tc-99m (6 h) for imaging, I-131 (8 d) for therapy, Co-60 (5.3 y) for steady sources.',
      'Decay curves fall exponentially — never interpolate between half-lives linearly.'
    ],
    misconceptions: [
      { wrong: 'After two half-lives the sample is used up, so “total lifetime = 2 × half-life”.', right: 'After two half-lives a quarter of the nuclei remain, still radioactive. A sample has no fixed total lifetime: it halves indefinitely, which is precisely why long-lived waste and the 50,000-year limit of carbon dating both exist.' },
      { wrong: 'A nucleus gradually “ages” toward its decay, becoming more likely to fire as the half-life approaches.', right: 'Decay is memoryless. A carbon-14 nucleus that has sat intact for 30,000 years has exactly the same 50%-per-5730-years odds as a freshly made one. Only the shrinking population produces the smooth curve.' },
      { wrong: 'Carbon-14 dating can tell us the age of dinosaur bones or Moon rocks.', right: 'Beyond roughly 50,000 years too little ¹⁴C remains to measure, and the method needs material that once exchanged carbon with the atmosphere. Dinosaurs (66+ million years) and rocks are dated with long-lived isotopes such as uranium–lead or potassium–argon instead.' }
    ],
    checks: [
      {
        q: 'A fresh sample contains 1.6 × 10¹² unstable nuclei. After 3 half-lives, how many remain?',
        options: ['8 × 10¹¹', '5.3 × 10¹¹', '2 × 10¹¹', '1.25 × 10¹¹'],
        answer: 2,
        explain: 'Each half-life halves the population: 1.6 × 10¹² → 8 × 10¹¹ → 4 × 10¹¹ → 2 × 10¹¹. Three halvings leave one-eighth, i.e. 12.5% of the original.'
      },
      {
        q: 'Charcoal from an archaeological site has one-quarter the carbon-14 activity of living wood. Its age is about',
        options: ['2865 years', '5730 years', '11,460 years', '22,920 years'],
        answer: 2,
        explain: 'A factor of 4 is two halvings: t = 2 × 5730 = 11,460 years. Equivalently t = (5730/0.693) × ln 4, the same arithmetic through the exponential route.'
      },
      {
        q: 'A hospital wants a diagnostic tracer that gives a strong scan today but exposes the patient to almost nothing next week. It should have',
        options: ['a very long half-life, like uranium-238', 'a half-life of a few hours, like technetium-99m', 'a half-life of several years, like cobalt-60', 'a half-life of zero — a stable isotope'],
        answer: 1,
        explain: 'Short half-life = high activity now, fast fade: Tc-99m (6 hours) is essentially gone in a few days. A stable isotope emits nothing at all, so it also gives no image; long-lived isotopes keep irradiating the patient.'
      }
    ],
    faq: [
      { q: 'Why do tables quote 5730 years when older books say 5568?', a: 'Libby’s original value was 5568 y; refined measurement later gave the “Cambridge half-life” of 5730 y. Laboratories know both and correct accordingly — one more reason calibrated radiocarbon ages carry quoted uncertainties rather than being exact.' },
      { q: 'Can anything shorten or lengthen a half-life?', a: 'No known chemical or physical treatment does so by any measurable amount — decay is set by nuclear energies a million times larger than any electron-scale influence. Claims otherwise sit with the inventors of perpetual-motion machines.' },
      { q: 'If half always remains, is nuclear waste dangerous forever?', a: 'Danger tracks activity, which falls by half each half-life. After ten half-lives the activity is below 0.1% of the start — practically finished. The engineering problem is that some waste components have half-lives of tens of thousands of years, so “ten half-lives” is a very long civilisational commitment.' }
    ]
  };

  /* 12.5 — Nuclear Reactions & Conservation Laws */
  N.content['nuclear-reactions'] = {
    intro: [
      'In 1919 Rutherford bombarded nitrogen with alpha particles and found fast protons coming out: <sup>14</sup>N + <sup>4</sup>He → <sup>17</sup>O + <sup>1</sup>H. A nitrogen nucleus had been rebuilt into oxygen — the alchemists’ dream, achieved by hand, one atom at a time. In 1932 Chadwick used the same trick on beryllium to reveal the neutron, and by 1938 Hahn, Strassmann, Meitner and Frisch had split uranium. Transmutation stopped being a scandal and became a technology.',
      'What makes nuclear reactions tractable is that they obey a strict rulebook. Nucleon number and charge must balance; energy and momentum must be conserved; and every reaction carries an energy price tag, the <strong>Q value</strong>, computable from a table of masses before you ever run the experiment. This topic drills the rulebook, then applies it to the two reactions that define the nuclear age: fission and fusion. The Nuclear Reaction Balancer Lab below challenges you to balance books under time pressure.'
    ],
    sections: [
      {
        heading: 'The conservation rulebook',
        body: [
          'In every nuclear reaction, <strong>mass number A</strong> (total nucleons) and <strong>charge number Z</strong> are conserved: the sums on both sides of the equation must match. Rutherford’s transmutation checks out — A: 14 + 4 = 17 + 1; Z: 7 + 2 = 8 + 1 — and so does Chadwick’s <sup>9</sup>Be + <sup>4</sup>He → <sup>12</sup>C + n, where the neutral neutron (Z = 0) completes the charge ledger. When a product is unknown, write it as <sup>A</sup><sub>Z</sub>X and solve the two equations — the balancing act doubles as a detector.',
          'Energy and momentum are conserved too, but in their relativistic dress: mass is one of the accounts energy keeps. Where leptons appear, lepton number joins the rulebook, and in reactions of “strange” particles another quantum number (strangeness) is conserved by the strong interaction. The habit to build now is automatic A-and-Z balancing; the deeper books arrive with the particle-classification topic.'
        ]
      },
      {
        heading: 'Q value: the energy ledger',
        body: [
          'Every reaction swaps rest mass for kinetic energy (or the reverse). The <strong>Q value</strong> is the difference: <strong>Q = (Σm<sub>initial</sub> − Σm<sub>final</sub>)c<sup>2</sup></strong>. If the products weigh less than the reactants, Q &gt; 0 and the reaction is <em>exothermic</em> — the missing mass appears as kinetic energy and photons. If the products weigh more, Q &lt; 0 and the reaction is <em>endothermic</em>: it refuses to run unless the incoming particles bring at least |Q| of energy (plus a little extra, if momentum must be shared).',
          'The arithmetic is a mass subtraction times 931.5 MeV per u — the same conversion as the binding-energy topic, because Q is nothing but the change in total binding energy wearing different clothes. Engineers and physicists read Q before anything else: it tells them whether a proposed reaction heats a reactor, powers a star, or needs an accelerator’s worth of shove. Nature does not do credit; every endothermic book must be paid in full, up front.'
        ]
      },
      {
        heading: 'Fission: splitting the heavy',
        body: [
          'A slow neutron slips into uranium-235, and the nucleus — already strained by the proton repulsion of 92 charges — wobbles like a charged water drop and splits. A typical channel: <strong><sup>235</sup>U + n → <sup>144</sup>Ba + <sup>89</sup>Kr + 3n</strong> (A: 235 + 1 = 144 + 89 + 3; Z: 92 = 56 + 36), releasing about 200 MeV, mostly as kinetic energy of the two fragments. The split is rarely symmetric; barium-and-krypton-style unequal daughters are the norm, all of them neutron-rich and furiously radioactive.',
          'The three released neutrons are the whole of nuclear technology: each can trigger another fission, so each generation can multiply — a <strong>chain reaction</strong>. Reactors hold the multiplication at exactly one, with control rods of neutron-absorbing material (cadmium, boron) throttling the population, and moderators slowing neutrons to the speeds uranium-235 prefers. One kilogram of uranium-235 fissioned delivers about 8 × 10<sup>13</sup> J — the coal-equivalent of a small train of fuel, from a brick. The catch is the radioactive waste and the burnt fragments’ long half-lives, an engineering and political problem the physics refuses to wave away.'
        ]
      },
      {
        heading: 'Fusion: forcing the light together',
        body: [
          'Climb the binding-energy curve from the other end and light nuclei pay you to merge: <strong><sup>2</sup>H + <sup>3</sup>H → <sup>4</sup>He + n</strong> releases 17.6 MeV. Per nucleon that is 3.5 MeV — four times fission’s rate — with fuel from seawater and lithium, and no long-lived waste. The obstacle is the Coulomb barrier: two positive nuclei must be slammed together hard enough to touch, which means temperatures of tens to hundreds of millions of kelvin. No material holds that, so the fuel must be confined by magnetic fields (tokamaks such as ITER) or crushed by laser light (as at the National Ignition Facility, which in December 2022 achieved more fusion energy than the laser delivered to the target — a genuine milestone, still far from a power plant).',
          'Stars solve confinement with gravity, cheaply and at scale: the Sun fuses hydrogen through a slow chain of weak-interaction steps, converting about 4 million tonnes of mass into radiation every second. Terrestrial fusion remains an engineering siege rather than a failure of physics — the D–T reaction itself is textbook arithmetic, verified in every lab that has run it. The honest status: physics solved, engineering unfinished.'
        ]
      }
    ],
    workedExample: {
      problem: 'For the fusion reaction ²H + ³H → ⁴He + n, verify the conservation of nucleon number and charge, then compute Q from the masses: ²H = 2.014102 u, ³H = 3.016049 u, ⁴He = 4.002603 u, n = 1.008665 u. Compare the energy per nucleon with fission.',
      solution: [
        'Step 1 — balance: A: 2 + 3 = 4 + 1 = 5 on both sides. Z: 1 + 1 = 2 + 0 = 2 on both sides. The books balance.',
        'Step 2 — initial mass: 2.014102 + 3.016049 = 5.030151 u.',
        'Step 3 — final mass: 4.002603 + 1.008665 = 5.011268 u.',
        'Step 4 — mass difference: Δm = 5.030151 − 5.011268 = 0.018883 u (products lighter — energy released).',
        'Step 5 — Q value: Q = 0.018883 × 931.5 = 17.6 MeV, exothermic.',
        'Step 6 — per nucleon: 17.6 MeV / 5 nucleons = 3.5 MeV per nucleon, against fission’s 200 MeV / 236 nucleons ≈ 0.85 MeV per nucleon.',
        'Answer: Q ≈ +17.6 MeV — modest per event, but four times fission’s yield per nucleon, which is why fusion fuel is so energy-dense.'
      ]
    },
    keyPoints: [
      'Every nuclear equation conserves mass number A and charge number Z — plus energy, momentum, and lepton number where leptons take part.',
      'Q = (Σm<sub>initial</sub> − Σm<sub>final</sub>)c<sup>2</sup>: positive Q releases energy (products lighter), negative Q demands an energy threshold.',
      'Fission of U-235, e.g. → <sup>144</sup>Ba + <sup>89</sup>Kr + 3n, releases ~200 MeV; the emitted neutrons make a chain reaction possible.',
      'Reactor control = neutron bookkeeping: control rods absorb, moderators slow, the multiplication factor is held at one.',
      'D + T fusion releases 17.6 MeV (3.5 MeV per nucleon) but must first climb the Coulomb barrier — hence stellar temperatures.',
      'One kilogram of U-235 fissioned ≈ 8 × 10<sup>13</sup> J ≈ the energy of about 2,700 tonnes of coal.'
    ],
    misconceptions: [
      { wrong: 'Fission means the nucleus splits neatly into two equal halves.', right: 'The split is almost always lopsided — a heavy fragment and a lighter one, like barium-144 with krypton-89 — and it is these unequal, neutron-rich daughters that generate most of the waste radioactivity.' },
      { wrong: 'Nuclear reactors destroy mass, so matter simply vanishes as power.', right: 'Mass is converted, not destroyed: a 1 GW plant’s daily energy output corresponds to under a gram of mass-energy, debited exactly from the reactants’ rest mass in the Q-value ledger. Total mass-energy is conserved to the last digit.' },
      { wrong: 'If fission and fusion both release energy, any nucleus could power either process.', right: 'Energy is only released moving toward iron-56 on the binding-energy curve. Fusing iron, or trying to fission carbon, costs energy. The curve — not enthusiasm — decides which fuels work.' }
    ],
    checks: [
      {
        q: 'In ²³⁵U + n → ¹⁴⁴Ba + ⁸⁹Kr + ? — balancing A and Z, the missing products are',
        options: ['3 protons', '3 neutrons', '1 alpha particle', '3 electrons'],
        answer: 1,
        explain: 'A: 235 + 1 = 236 supplied, 144 + 89 = 233 used, so 3 nucleons are missing; Z: 92 = 56 + 36 already balances, so the missing particles carry no charge. Three neutrons complete the books — and make the chain reaction possible.'
      },
      {
        q: 'A proposed reaction has Q = −5 MeV. This means',
        options: ['it releases 5 MeV per event', 'it cannot occur at all, ever', 'the products weigh more than the reactants, so at least 5 MeV must be supplied', 'the reaction conserves energy perfectly with no net change'],
        answer: 2,
        explain: 'Negative Q means the final rest mass exceeds the initial: mass-energy must be injected. In practice the incoming particle must carry at least |Q| (slightly more, so momentum balances), which is exactly what accelerators are for.'
      },
      {
        q: 'Why is a slow neutron far better than a proton of the same energy at triggering fission in uranium-235?',
        options: ['Neutrons are heavier than protons', 'Neutrons feel no Coulomb repulsion from the nucleus', 'Protons are forbidden by charge conservation', 'Neutrons travel at the speed of light'],
        answer: 1,
        explain: 'A proton must first climb the uranium nucleus’s Coulomb barrier; a neutron, being neutral, strolls in untouched. Charge is conserved either way — the neutron’s Z = 0 simply means no electric bill to pay.'
      }
    ],
    faq: [
      { q: 'Where exactly does the 200 MeV of fission energy go?', a: 'Over 80% becomes kinetic energy of the two fragments, which tear through the fuel, ionising everything until they stop as heat. The rest is carried by the neutrons, prompt gamma rays and the later radioactive decays of the fragments. In a reactor all of it eventually becomes heat — the point of the plumbing is to turn that heat into steam.' },
      { q: 'Why is fusion so much harder to exploit than fission?', a: 'Fission is triggered by neutral neutrons at room temperature; fusion demands that two positive nuclei climb each other’s Coulomb barrier, requiring tens of millions of kelvin. Maintaining that temperature with a fuel density worth the trouble is the confinement problem — solved in stars by gravity, still an engineering siege on Earth.' },
      { q: 'Could a nuclear reactor detonate like a bomb?', a: 'Not in the physics of the design. Bombs require nearly pure fissile material assembled in microseconds; reactor fuel is low-enriched, held at exactly one fission per fission, and its heat physically disperses the core long before bomb-like multiplication. Chernobyl and Fukushima were steam, hydrogen and meltdown disasters — serious, but not nuclear explosions.' }
    ]
  };

  /* 12.6 — Fundamental Interactions & Forces */
  N.content['fundamental-interactions'] = {
    intro: [
      'Everything you have ever pushed, carried, felt or been hit by reduce to four interactions. Gravity keeps you in your chair and the Moon in its orbit. Electromagnetism binds electrons to nuclei, molecules to molecules, and repels the floor against your feet. The strong force glues quarks into protons and neutrons and holds the nucleus together against ferocious electric repulsion. The weak force rearranges quarks — powering every beta decay and the Sun’s slow burn.',
      'What makes the comparison bracing is the <em>spread</em>. Between the strongest and weakest of the four lies a factor of about 10<sup>38</sup> — the strong force out-muscles gravity by more than the number of seconds since the Big Bang, squared. This topic lays out the four forces honestly: their strengths, their ranges, the particles that carry them, and the unification programme that has already merged two of them. The Fundamental Forces Lab below stages the tug-of-war to scale.'
    ],
    sections: [
      {
        heading: 'The four interactions',
        body: [
          'The <strong>strong interaction</strong>, carried by gluons, acts on quarks — it assembles protons, neutrons and every hadron, and (through a residual effect between nucleons) binds nuclei. Its range is about 10<sup>−15</sup> m; beyond a femtometre it vanishes. The <strong>electromagnetic interaction</strong>, carried by photons, acts on electric charge: infinite range, inverse-square falloff, the force behind all chemistry, light and matter’s refusal to interpenetrate. The <strong>weak interaction</strong>, carried by the massive W and Z bosons, acts on quarks and leptons alike: it changes particle identities, drives beta decay and neutrino interactions, and is confined to about 10<sup>−18</sup> m.',
          '<strong>Gravity</strong>, the fourth, acts on energy and mass with infinite range, and its hypothesised carrier — the graviton — has never been detected; general relativity describes it as spacetime curvature instead. Honest labelling matters here: three interactions have experimentally observed mediators; gravity’s particle is a prediction of quantum theory applied to gravity, not an observation. Each force owns its jurisdiction: quarks in hadrons (strong), atoms and materials (electromagnetic), decays and the Sun’s furnace (weak), planets and galaxies (gravity).'
        ]
      },
      {
        heading: 'Strengths and ranges: the honest league table',
        body: [
          'Comparing two protons a femtometre apart, the relative strengths come out roughly <strong>strong : electromagnetic : weak : gravity ≈ 1 : 10<sup>−2</sup> : 10<sup>−6</sup> : 10<sup>−38</sup></strong>. Treat these as order-of-magnitude figures — the “strength of gravity” depends on what masses you use, and textbook tables vary by factors of ten — but the ranking is unambiguous. In the nucleus, strong beats electric; everywhere else in daily life, electric beats everything.',
          'Why, then, does gravity rule the cosmos? Because matter is neutral: every plus in a star is booked against a minus, so at large distances electromagnetism cancels out, while gravity has no opposite sign and never cancels — it only accumulates. A planet’s worth of tiny gravitational pulls adds up; a planet’s worth of electric charges adds to zero. Strength per interaction determines the nucleus; <em>additivity</em> determines the universe. The weak force’s 10<sup>−6</sup> ranking, meanwhile, understates its importance: it is the only force that changes particle flavours.'
        ]
      },
      {
        heading: 'Why range follows mass: the borrowing trick',
        body: [
          'Quantum mechanics lets a force carrier “borrow” energy ΔE to exist for a time Δt of order ΔE Δt ≈ ħ, so a mediator of mass m can only travel roughly R ≈ ħ/(mc) before it must be reabsorbed. The photon is massless: its range is unlimited, hence electricity’s inverse-square reach to infinity. The W boson weighs about 80 GeV/c<sup>2</sup>, giving R ≈ (197 MeV·fm)/(80,000 MeV) ≈ 2.5 × 10<sup>−3</sup> fm ≈ 10<sup>−18</sup> m — the weak force’s absurdly short reach, a thousand times smaller than a nucleon, is simply the price of a heavy messenger.',
          'The strong force tells both halves of the story. Gluons are massless, yet the strong force between <em>nucleons</em> peters out at about 1 fm, because the residual nuclear force is actually meson exchange: Yukawa predicted in 1935 that a mediator of about 100 MeV/c<sup>2</sup> would give exactly a femtometre range, and the pion (140 MeV/c<sup>2</sup>) turned up in cosmic rays in 1947, confirming the picture. Distinguish carefully: the <em>fundamental</em> strong force acts between quarks via gluons; the <em>residual</em> force binding proton to neutron via pion exchange is its van-der-Waals-like shadow.'
        ]
      },
      {
        heading: 'Unification: one force, many faces?',
        body: [
          'History has already merged two forces. Electricity and magnetism, separate phenomena in 1850, became electromagnetism under Maxwell. In the 1960s Glashow, Salam and Weinberg took the next step: at energies above roughly 100 GeV, electromagnetism and the weak interaction merge into a single <strong>electroweak</strong> force, described by one theory that predicted the masses of the W and Z bosons and a new neutral current. The W and Z were found at CERN in 1983 with the predicted masses — among the most confirmed predictions physics owns. At everyday energies the symmetry is hidden, split by the Higgs mechanism, and the two forces masquerade as different strengths and ranges.',
          'Push further and the road forks into honest speculation. Grand unified theories would fold the strong force into the electroweak at energies near 10<sup>16</sup> GeV — and predict proton decay, which dedicated experiments (Super-Kamiokande) have hunted for decades without seeing anything, pushing the proton’s lifetime beyond 10<sup>34</sup> years: GUTs remain unproven. Gravity resists quantisation altogether; string theory proposes an answer but is <em>speculative and unproven</em>, with no experiment to date able to test its distinctive claims. The electroweak unification is established physics; everything beyond it is, honestly, a research programme.'
        ]
      }
    ],
    workedExample: {
      problem: 'Two protons in a nucleus sit 2.0 × 10⁻¹⁵ m apart. (a) Compute the electric repulsion between them. (b) Compute the gravitational attraction. (c) Find their ratio, and state what it implies about the force that must bind nuclei. (k = 8.99 × 10⁹ N·m²/C², e = 1.602 × 10⁻¹⁹ C, m_p = 1.673 × 10⁻²⁷ kg, G = 6.674 × 10⁻¹¹ N·m²/kg².)',
      solution: [
        'Step 1 — given: r = 2.0 × 10⁻¹⁵ m, charges ±e, masses m_p each.',
        'Step 2 — Coulomb: F = ke²/r² = (8.99 × 10⁹)(1.602 × 10⁻¹⁹)²/(2.0 × 10⁻¹⁵)² = (2.31 × 10⁻²⁸)/(4.0 × 10⁻³⁰) = 57.7 N.',
        'Step 3 — gravity: F = Gm_p²/r² = (6.674 × 10⁻¹¹)(1.673 × 10⁻²⁷)²/(4.0 × 10⁻³⁰) = (1.87 × 10⁻⁶⁴)/(4.0 × 10⁻³⁰) = 4.7 × 10⁻³⁵ N.',
        'Step 4 — ratio: 57.7/(4.7 × 10⁻³⁵) ≈ 1.2 × 10³⁶.',
        'Step 5 — interpretation: 58 N is the weight of six litres of milk — between two particles too small to see. Gravity is a trillion trillion trillion times weaker and utterly irrelevant; a third interaction must exist, stronger than electromagnetism at this range yet shorter-ranged. That is the strong nuclear force.',
        'Answer: repulsion ≈ 58 N, attraction ≈ 4.7 × 10⁻³⁵ N, ratio ≈ 10³⁶ — the nucleus needs, and has, a specialist glue.'
      ]
    },
    keyPoints: [
      'Four interactions: strong (gluon, ~10<sup>−15</sup> m), electromagnetic (photon, infinite), weak (W and Z, ~10<sup>−18</sup> m), gravity (graviton hypothesised, infinite).',
      'Relative strengths between two protons: ≈ 1 : 10<sup>−2</sup> : 10<sup>−6</sup> : 10<sup>−38</sup> — order-of-magnitude, but the ranking is fixed.',
      'Gravity rules the cosmos not by strength but by additivity: matter is electrically neutral, and gravity never cancels.',
      'Mediator mass sets range, R ≈ ħ/(mc): massless photons reach forever; the 80 GeV W confines the weak force to ~10<sup>−18</sup> m.',
      'The force between nucleons is the <em>residual</em> strong force (pion exchange, ~1 fm), a shadow of the fundamental gluon force between quarks.',
      'Electroweak unification is experimentally established (W and Z, 1983); grand unification and quantum gravity remain open; string theory is speculative and unproven.'
    ],
    misconceptions: [
      { wrong: 'The strong force holds atoms and molecules together — it is the strongest, after all.', right: 'Atoms and molecules are pure electromagnetism; the strong force does not reach beyond the nucleus, and between nuclei it is repulsive-if-anything. Its jurisdiction ends at the femtometre border of hadrons and nuclei.' },
      { wrong: 'Gravity is the weakest force, so it can never dominate anything.', right: 'It dominates everything large. Electric charges come in ± pairs and cancel over bulk matter; gravity has one sign and accumulates without limit. On planetary scales the accumulated gravity of 10²⁵ kg dwarfs every residual electromagnetic effect.' },
      { wrong: 'The “nuclear force” between protons and neutrons is the fundamental strong interaction.', right: 'It is the residual strong force — pion exchange between colour-neutral nucleons — just as the van der Waals attraction between neutral atoms is a residual of electromagnetism. The fundamental strong force acts between quarks, via gluons, and is stronger still.' }
    ],
    checks: [
      {
        q: 'The weak interaction is mediated by',
        options: ['photons', 'gluons', 'the W and Z bosons', 'the graviton'],
        answer: 2,
        explain: 'Photons carry electromagnetism, gluons carry the strong force, and the graviton is an undetected hypothesis. The weak interaction’s carriers are the massive W and Z bosons — and their mass is exactly why the weak force is so short-ranged.'
      },
      {
        q: 'Which interaction has the shortest range?',
        options: ['Strong, about 10⁻¹⁵ m', 'Weak, about 10⁻¹⁸ m', 'Electromagnetic, about 10⁻¹⁰ m', 'Gravity, about 10⁻¹⁶ m'],
        answer: 1,
        explain: 'The weak force’s ~10⁻¹⁸ m range is a thousand times smaller than a nucleon. It follows from its heavy messengers: R ≈ ħ/(mc), and the W and Z are about 80–90 GeV/c² each.'
      },
      {
        q: 'Gravity is the weakest interaction, yet it governs the orbits of planets and the structure of galaxies. Why?',
        options: ['Because gravity acts faster than light', 'Because at large distances all other forces switch off completely by law', 'Because bulk matter is electrically neutral, while gravity is always attractive and accumulates', 'Because planets are made of dark matter'],
        answer: 2,
        explain: 'Every proton in a star is balanced by an electron, so electromagnetic forces cancel over bulk matter. Gravity has no negative charge and never cancels: over 10³⁰ kg it wins by sheer accumulation, despite being ~10³⁸ weaker per interaction.'
      }
    ],
    faq: [
      { q: 'Is the graviton a real particle that has been discovered?', a: 'No. It is a well-motivated prediction of what quantum gravity should look like — the quantum of a gravitational wave, analogous to the photon — but no detector has ever registered one, and individual gravitons are far too weak to detect with any foreseeable technology. Honest status: hypothesised, not observed.' },
      { q: 'What does “electroweak unification” mean in practice?', a: 'Above energies of order 100 GeV — routinely reached in particle colliders — the electromagnetic and weak interactions behave as a single symmetric force. At low energies that symmetry is hidden (the W and Z get mass from the Higgs field) and the two forces show very different faces. The predicted W and Z bosons were found in 1983 with the predicted masses.' },
      { q: 'Why do force-strength tables give different numbers in different books?', a: 'Because “strength” needs a convention: which particles, at what separation, at what energy. The ratios quoted here (1 : 10⁻² : 10⁻⁶ : 10⁻³⁸) compare two protons at ~1 fm; other choices shift the numbers by factors of ten. The ranking — strong, then EM, then weak, then gravity — is the robust content.' }
    ]
  };

  /* 12.7 — Matter, Antimatter & Annihilation */
  N.content['matter-antimatter'] = {
    intro: [
      'In 1928 Paul Dirac married quantum mechanics to special relativity and found his equation had twice as many solutions as electrons require: for every negative-energy solution there was a positive-energy twin. Rather than dismiss them, he made the boldest extrapolation in modern physics — those solutions must be <em>real particles</em>, identical to the electron in every way except charge. In 1932 Carl Anderson photographed a cosmic-ray track in a cloud chamber bending the <em>wrong way</em> in a magnetic field, with exactly the electron’s mass. The positron existed, predicted on paper four years before anyone saw it.',
      'Antimatter is not science fiction’s mirror-magic; it is ordinary physics, made in every decay and accelerator, and it is <em>expensive</em> to store because matter and antimatter annihilate on contact into pure radiation. This topic defines antiparticles precisely, computes the two great reactions — annihilation and pair production — and follows them into the hospital PET scanner and the deepest unsolved question in cosmology: why is there any matter left at all? The Antimatter Lab below lets you collide the pairs and balance the books yourself.'
    ],
    sections: [
      {
        heading: 'Antiparticles: same mass, opposite books',
        body: [
          'Every particle has an <strong>antiparticle</strong> with the <em>same mass and lifetime</em> but <em>opposite charge</em> and opposite values of quantum numbers such as lepton and baryon number. The electron’s antiparticle is the positron (+e); the antiproton (1955, Berkeley) carries −e; the antineutron (1956) is neutral yet distinct — its baryon number and internal structure are reversed. A particle and its antiparticle are distinct physical objects, not a matter particle and its absence. Notably, the photon is its own antiparticle.',
          'Antimatter responds to gravity and builds chemistry exactly as matter does: CERN experiments have assembled antihydrogen atoms, trapped them for long periods, measured their spectrum (indistinguishable from hydrogen, as symmetry demands), and in 2023 watched them fall — <em>down</em>, within experimental error, settling any lingering “antigravity” speculation with data. Antimatter is not “negative mass”. Any claim to that effect belongs to fiction, not measurement.'
        ]
      },
      {
        heading: 'Annihilation: matter meets its mirror',
        body: [
          'When an electron and positron meet at low speed, both masses convert to radiation: e<sup>−</sup> + e<sup>+</sup> → 2γ. The arithmetic is E = mc<sup>2</sup> at its purest: each particle contributes a rest energy of 511 keV, so the two photons carry 511 keV <em>each</em>, 1.022 MeV in total. Momentum dictates the geometry: the initial momentum is (nearly) zero, and a single photon cannot carry energy with zero momentum — so <strong>two photons are emitted back-to-back, at 180°</strong>, sharing the energy equally. Three-photon annihilation is possible but rare; one-photon annihilation is simply forbidden.',
          'The 511 keV signature is a permanent marker. At higher energies, annihilations of protons and antiprotons splash into sprays of mesons — the particle physicist’s daily tool — but the electron–positron case is the clean one to compute, and the one medicine exploits. Note the direction of the bookkeeping: the <em>total</em> rest energy of both particles converts, photon for photon, with not a joule lost or invented.'
        ]
      },
      {
        heading: 'Pair production: the film run backwards',
        body: [
          'Run annihilation in reverse and a sufficiently energetic photon can materialise as electron and positron — but only in the field of a nearby nucleus. Two conditions apply. First, energy: creating two electron masses needs <strong>E<sub>γ</sub> ≥ 2 × 511 keV = 1.022 MeV</strong>; any surplus becomes kinetic energy of the pair. Second, momentum: a lone photon cannot convert in empty space because there is no way to conserve momentum — the nucleus, essentially unmoved, quietly absorbs the recoil. This is the same conservation bookkeeping that forces annihilation to produce two photons, read from the other end of the film.',
          'Pair production is not a curiosity; it shapes the world’s radiation. High-energy gamma rays entering any matter convert in the nuclear fields, the produced pair slows and then annihilates into two 511 keV photons, which may convert again — the showering that astronomers’ gamma telescopes and radiation shields must both account for. The 1.022 MeV edge is also a clean calibration line for spectrometers, and the reason pair-producing detectors can tag gamma rays at all.'
        ]
      },
      {
        heading: 'PET scans and the missing-antimatter mystery',
        body: [
          'Positron emission tomography is applied annihilation. A hospital cyclotron makes fluorine-18 (half-life 110 minutes), labels a sugar molecule with it, and injects the tracer. Wherever the body burns sugar, the F-18 decays by beta-plus emission; each positron stops within a millimetre or two, annihilates with a nearby electron, and fires two 511 keV photons in opposite directions. Detectors ringing the patient register coincident pairs and draw the straight line each pair defines; a computer stacks thousands of lines into a metabolic map of the brain or tumour — from which the term “tomography”.',
          'The honest open question is why any of this is possible. The Big Bang should have produced matter and antimatter in equal amounts, which would have annihilated into a universe of light and nothing else. Something in the early universe favoured matter by roughly one part in a billion. The known asymmetry between matter and antimatter behaviour (CP violation, discovered in kaon decays in 1964) is real but far too small to explain the imbalance — baryogenesis, the process that tilted the books, remains one of physics’ great unsolved problems. And no: antimatter is not a stored energy source for civilisation — making it consumes vastly more energy than it returns, and storing it is an engineering nightmare. It is a tool of medicine and research, measured in nanograms.'
        ]
      }
    ],
    workedExample: {
      problem: 'An electron and a positron, essentially at rest, annihilate. (a) What is the energy of each photon produced? (b) At what angle are the photons emitted, and why? (c) Compute the wavelength of each photon. (h = 6.63 × 10⁻³⁴ J·s, c = 3.00 × 10⁸ m/s, 1 eV = 1.602 × 10⁻¹⁹ J.)',
      solution: [
        'Step 1 — given: rest energy of each lepton = 511 keV; initial momentum ≈ 0.',
        'Step 2 — total energy: E_total = 2 × 511 keV = 1022 keV = 1.022 MeV — this is exactly the pair-production threshold run backwards.',
        'Step 3 — geometry: with zero initial momentum, one photon alone cannot conserve momentum (it carries p = E/c no matter what). Two photons emitted back-to-back, at 180° to each other, cancel their momenta exactly — so each carries half the energy: 511 keV.',
        'Step 4 — wavelength: λ = hc/E = (6.63 × 10⁻³⁴ × 3.00 × 10⁸)/(511 × 10³ × 1.602 × 10⁻¹⁹) m = (1.99 × 10⁻²⁵)/(8.19 × 10⁻¹⁴) = 2.43 × 10⁻¹² m.',
        'Step 5 — sanity check: 2.4 pm lies in the hard gamma region, as expected for nuclear- and annihilation-scale events; the frequency is f = c/λ ≈ 1.2 × 10²⁰ Hz.',
        'Answer: two 511 keV photons, emitted in opposite directions, each of wavelength ≈ 2.4 × 10⁻¹² m — the exact signature a PET scanner waits for.'
      ]
    },
    keyPoints: [
      'Antiparticles have the same mass and lifetime as their particles but opposite charge and quantum numbers; the positron was predicted by Dirac (1928) and found by Anderson (1932).',
      'Antimatter is not negative mass: antihydrogen falls down (measured 2023) and its spectrum matches hydrogen.',
      'Annihilation: e<sup>−</sup> + e<sup>+</sup> → 2γ of 511 keV each, emitted back-to-back — momentum conservation forbids a single photon.',
      'Pair production needs E<sub>γ</sub> ≥ 1.022 MeV <em>and</em> a nearby nucleus to absorb recoil momentum.',
      'PET imaging is applied annihilation: F-18 positrons annihilate locally, and coincident 511 keV photon pairs triangulate the metabolism.',
      'Why the universe contains matter at all — the matter–antimatter asymmetry — is an unsolved problem; known CP violation is too small to explain it.'
    ],
    misconceptions: [
      { wrong: 'Antimatter has negative mass and would fall upward.', right: 'Every measurement says otherwise: antiparticles have positive mass, and CERN’s 2023 ALPHA-g experiment watched antihydrogen accelerate downward under gravity within about 20% of ordinary g. “Opposite” applies to charge and quantum numbers, never to mass.' },
      { wrong: 'Annihilation destroys the energy of the particles.', right: 'It converts rest energy into radiation — 1.022 MeV of photons per electron–positron pair, exactly as E = mc² demands. Nothing is destroyed; the books balance to the last digit, which is what makes the process so useful as a precision tool.' },
      { wrong: 'A single 1.022 MeV photon can turn into an electron and a positron anywhere in empty space.', right: 'Energy alone is not enough: a lone photon always carries momentum, and the pair (at rest, total momentum zero) cannot match it. A nearby nucleus must take the recoil — which is why pair production is observed in the fields of atoms, never in vacuum.' }
    ],
    checks: [
      {
        q: 'An electron and a positron annihilate at rest. The result is',
        options: ['one photon of 1.022 MeV', 'two photons of 511 keV each, emitted in opposite directions', 'two photons of 1.022 MeV each, in the same direction', 'a neutrino and a gamma ray'],
        answer: 1,
        explain: 'Total energy 2 × 511 keV must split between at least two photons, and with zero initial momentum they must emerge back-to-back with equal energies. A single photon is impossible — it cannot carry energy with zero momentum.'
      },
      {
        q: 'The minimum photon energy for electron–positron pair production is',
        options: ['511 keV', '1.022 MeV', '2.044 MeV', 'any energy, provided a nucleus is nearby'],
        answer: 1,
        explain: 'Two electron rest masses must be created: 2 × 0.511 MeV = 1.022 MeV. Extra photon energy beyond the threshold becomes kinetic energy of the pair, and a nucleus must be present to absorb momentum.'
      },
      {
        q: 'In a PET scan, the two detected photons arrive nearly simultaneously because',
        options: ['the positron emits them in the same direction', 'they are a back-to-back annihilation pair of 511 keV photons', 'the fluorine-18 nucleus splits in two', 'the scanner fires light into the body'],
        answer: 1,
        explain: 'Each F-18 positron stops and annihilates with an electron, sending two 511 keV photons in opposite directions. Detecting them in coincidence defines the line through the annihilation point — that line, stacked thousands of times, builds the image.'
      }
    ],
    faq: [
      { q: 'Could antimatter power spacecraft or cities, as in science fiction?', a: 'Not as an energy source. Antimatter is not fuel lying around; it must be manufactured, and the process costs enormously more energy than the annihilation returns — it is a storage medium at best (and a fearsomely impractical one: CERN’s total production to date is measured in nanograms). Annihilation’s real economy runs the other way: we spend energy to make antimatter for research and medicine.' },
      { q: 'Does antimatter look or behave differently from matter chemically?', a: 'No measurable difference exists. Antihydrogen’s spectrum matches hydrogen’s to high precision, and anti-atoms should form anti-molecules by the same quantum rules. An antimatter galaxy would be indistinguishable from a matter galaxy through a telescope — which is one reason astronomers look for telltale annihilation radiation from matter–antimatter boundaries, and find none nearby.' },
      { q: 'Where does the positron in beta-plus decay come from — was it stored in the nucleus?', a: 'It is created at the moment of decay, when a proton converts to a neutron via the weak interaction (p → n + e⁺ + ν). No positron sat inside the nucleus beforehand; creation and destruction of particles in reactions, with the books balanced, is routine physics — pair production is the same trick run with photons.' }
    ]
  };

  /* 12.8 — Classifying Particles: Hadrons & Leptons */
  N.content['particle-classification'] = {
    intro: [
      'By the late 1950s, physicists had a pantry problem. Cosmic-ray studies and the first accelerators had turned up the muon, the pion, the kaon, the lambda, the sigma, the xi — dozens of particles, with no obvious reason for any of them to exist. Willis Lamb joked in his 1955 Nobel lecture that a discoverer of a new particle ought to be fined ten pounds. The “particle zoo” needed a taxonomy, the way biology once needed Linnaeus.',
      'The sorting turned out to be beautifully simple. First, is a particle a bit of <em>matter</em> or a <em>messenger</em> — fermion or boson? Then, among matter particles: is it elementary, or built from quarks? Leptons (electron, muon, tau and their neutrinos) feel no strong force and appear point-like; hadrons (protons, neutrons, pions, kaons) are quark composites and feel everything. This topic builds the classification and then weaponises it: conservation books that let you test, on paper, whether any proposed decay is allowed. The Particle Zoo Explorer below is your field guide.'
    ],
    sections: [
      {
        heading: 'Fermions and bosons: matter and messengers',
        body: [
          'Quantum mechanics divides all particles by spin into two families with opposite temperaments. <strong>Fermions</strong> have half-integer spin (1/2, 3/2, …) and obey the Pauli exclusion principle — no two identical fermions can occupy the same quantum state. That stubbornness is why matter has structure: electrons stack into shells, nucleons fill nuclear levels, and solids refuse to collapse. <strong>Bosons</strong> have integer spin (0, 1, …), pile into the same state gladly, and act as the carriers of forces — photons, gluons, W and Z.',
          'The division of labour is total: you are made of fermions (electrons, up and down quarks), and every interaction you have ever experienced was brokered by bosons. The Higgs boson, spin 0, is the odd extra — not a force carrier but the ripple of the field that gives the others mass, as the final topic explains. The spin test is the cleanest first question to ask of any new particle.'
        ]
      },
      {
        heading: 'Leptons: untouched by the strong force',
        body: [
          'The <strong>leptons</strong> are the six elementary particles that ignore the strong interaction: the electron (0.511 MeV/c<sup>2</sup>), the muon (105.7 MeV/c<sup>2</sup> — 207 electron masses), the tau (1777 MeV/c<sup>2</sup>), and three neutrinos, one paired with each. Charged leptons feel electromagnetism and the weak force; neutrinos, being neutral and nearly massless, feel only the weak force (and gravity) — a MeV-energy neutrino could cross a light-year of lead with a fair chance of never touching anything.',
          'The six come in three <strong>generations</strong>: (e, ν<sub>e</sub>), (μ, ν<sub>μ</sub>), (τ, ν<sub>τ</sub>). Each generation is a heavier photocopy of the last with identical charges and interactions — the muon decays in 2.2 μs into an electron and neutrinos; the tau lasts under a picosecond. When the muon turned up in 1936, looking exactly like an electron but heavy, Isidor Rabi asked the question still open today: “Who ordered that?” Ordinary matter uses only generation one; the heavier pairs appear in cosmic rays and colliders, flare briefly, and decay back down. Whether the extra generations are accidents or necessities is an honest unknown.'
        ]
      },
      {
        heading: 'Hadrons: the strongly dressed',
        body: [
          'Everything that feels the strong force is a <strong>hadron</strong>, and every hadron is built from quarks — the topic that follows assembles them in detail. Hadrons split by quark count into two clans. <strong>Baryons</strong> are three-quark (qqq) fermions: the proton (uud) and neutron (udd) are the lightest and the only ones stable inside nuclei; heavier versions (lambda, sigma, xi) decay within nanoseconds. <strong>Mesons</strong> are quark–antiquark (qq̄) bosons: the pion family (~140 MeV/c<sup>2</sup>) and the kaons, heavier and “strange”, are the workhorses.',
          'Hadron masses are strikingly larger than their quark masses summed — the proton’s quarks contribute about 1% of its 938 MeV; the rest is binding energy and the restless gluon field, a fact the final topic returns to. In the classification game, hadron vs lepton is the first fork, baryon vs meson the second: does it feel the strong force, and is it a fermion (qqq) or a boson (qq̄)? Every zoo animal — some 200 catalogued by the 1980s — fits one of those slots, and the zoo became a periodic table.'
        ]
      },
      {
        heading: 'Conservation books: testing decays on paper',
        body: [
          'Classification earns its keep through conservation. Beyond charge and energy, two quantum books must balance in any reaction or decay: <strong>baryon number</strong> B (quarks and baryons carry +1/3 and +1; leptons zero) and <strong>lepton number</strong> — total L, and separately each generation’s flavour (L<sub>e</sub>, L<sub>μ</sub>, L<sub>τ</sub>). These books explain the ghost neutrino of beta decay: n → p + e<sup>−</sup> + ν̄<sub>e</sub> balances L<sub>e</sub> (0 → +1 − 1 = 0), while the neutrino-less version would leave an unbalanced +1 and has never been seen.',
          'Now the fun: proposed decays can be audited before anyone builds a detector. μ<sup>−</sup> → e<sup>−</sup> + γ balances charge but violates both lepton flavours (L<sub>μ</sub>: 1 → 0; L<sub>e</sub>: 0 → 1) — forbidden, and searched for to no avail with exquisite sensitivity. p → e<sup>+</sup> + π<sup>0</sup> balances charge and lepton number but destroys baryon number (1 → 0) — forbidden; the Super-Kamiokande experiment has watched huge volumes of water for years and pushed the proton’s lifetime beyond 10<sup>34</sup> years. The books are load-bearing predictions: when one appears to fail (beta decay, 1930), a new particle is hiding in the margins.'
        ]
      }
    ],
    workedExample: {
      problem: 'Audit these three proposed decays using conservation of charge, baryon number and lepton number (per generation). State for each whether it is allowed, and what observation supports the verdict. (n: Q = 0, B = 1. p: Q = +1, B = 1. e⁻: Q = −1, B = 0, Lₑ = +1. ν̄ₑ: Q = 0, Lₑ = −1. μ⁻: Q = −1, L_μ = +1. π⁰: Q = 0, B = 0.)',
      solution: [
        'Step 1 — decay (a) n → p + e⁻ + ν̄ₑ. Charge: 0 = +1 − 1 + 0 ✓. Baryon: 1 = 1 + 0 + 0 ✓. Lepton Lₑ: 0 = 0 + 1 − 1 ✓. All books balance — ALLOWED. Indeed observed: the free neutron decays with a half-life near 10 minutes.',
        'Step 2 — decay (b) μ⁻ → e⁻ + γ. Charge: −1 = −1 + 0 ✓. Baryon: 0 = 0 ✓. But lepton books: L_μ goes 1 → 0 (lost) and Lₑ goes 0 → 1 (created) ✗✗. FORBIDDEN — and experimentally never seen, though dedicated experiments have hunted it to extraordinary sensitivity.',
        'Step 3 — decay (c) p → e⁺ + π⁰. Charge: +1 = +1 + 0 ✓. But lepton number: 0 → −1 ✗, and crucially baryon number: 1 → 0 + 0 ✗. FORBIDDEN — proton decay has never been observed; the lifetime exceeds 10³⁴ years.',
        'Step 4 — pattern: charge conservation alone never suffices; the quantum-number books (B, L per generation) are what actually forbid processes and predict invisible particles when a decay seems to cheat.',
        'Answer: (a) allowed and observed; (b) forbidden by lepton-flavour conservation; (c) forbidden by baryon-number conservation — a limit verified by decades of proton-decay searches.'
      ]
    },
    keyPoints: [
      'Fermions (half-integer spin, Pauli-excluded) are matter; bosons (integer spin) are force carriers — and the Higgs is a spin-0 boson of a different job.',
      'Six leptons in three generations — e, μ, τ plus their neutrinos — feel the weak force but never the strong force.',
      'Hadrons feel the strong force and come in two clans: baryons (qqq fermions: p, n) and mesons (qq̄ bosons: pions, kaons).',
      'Hadron masses are mostly field energy, not quark mass: the proton’s quarks account for only ~1% of its 938 MeV.',
      'Conservation books — charge, baryon number, lepton number per generation — let you forbid or predict decays on paper.',
      'The heavier generations are unstable photocopies; only generation one (u, d, e) builds ordinary matter. Why three? Unknown.'
    ],
    misconceptions: [
      { wrong: 'Electrons and photons must be made of quarks too, since quarks make “everything”.', right: 'Quarks make hadrons only. The electron is a lepton and the photon is a boson — both are elementary, with no internal structure ever resolved. The strong force, and hence quark-compositeness, stops at the hadron border.' },
      { wrong: 'Mesons contain an antiquark, so mesons are “antimatter”.', right: 'A meson is a quark–antiquark pair — a neutral marriage of matter-like and antimatter-like parts, classified by neither label. It is the baryon (qqq) that carries baryon number +1, and the antibaryon (q̄q̄q̄) that carries −1.' },
      { wrong: 'The three generations are energy levels of the same particle, like rungs on a ladder.', right: 'They are distinct particles with the same charges and interactions but different masses — the muon is not an excited electron and never decays into one by emitting light. Whether nature needs three copies at all remains an open question.' }
    ],
    checks: [
      {
        q: 'The muon (μ⁻) is classified as a',
        options: ['meson', 'lepton', 'baryon', 'force carrier'],
        answer: 1,
        explain: 'The muon is a charged lepton — generation two, 207 electron masses, feels weak and electromagnetic forces but never the strong force. Mesons are qq̄ composites; baryons are qqq.'
      },
      {
        q: 'A meson is built from',
        options: ['three quarks (qqq)', 'three antiquarks', 'one quark and one antiquark (qq̄)', 'two electrons and a neutrino'],
        answer: 2,
        explain: 'Mesons pair a quark with an antiquark, which makes them bosons with baryon number zero. Three quarks make a baryon (like the proton); three antiquarks make an antibaryon.'
      },
      {
        q: 'Which proposed process is forbidden specifically by baryon-number conservation?',
        options: ['n → p + e⁻ + ν̄ₑ', 'p → e⁺ + π⁰', 'π⁺ → μ⁺ + ν_μ', 'e⁻ + e⁺ → 2γ'],
        answer: 1,
        explain: 'Baryon number goes from 1 (proton) to 0 (positron + pion). All the other processes balance every book — the neutron decay, the pion decay and the annihilation are all observed in nature or the laboratory.'
      }
    ],
    faq: [
      { q: 'What happened to the particle zoo — are those particles still “real”?', a: 'Real, but demystified. The hundreds of hadrons turned out to be combinations and excited states of a handful of quarks, the way hundreds of atomic spectral lines come from three particles (proton, neutron, electron) in different arrangements. The zoo became a periodic table; the animals are resonance entries in it.' },
      { q: 'Why do neutrinos pass through everything?', a: 'They have no charge and no color charge, so they interact only through the weak force, whose cross-section at ordinary energies is minuscule. A neutrino produced in the Sun’s core typically exits through 700,000 km of solar plasma untouched — and then through the Earth a good fraction of the time.' },
      { q: 'If only generation one matters, why do physicists bother with the tau and the top quark?', a: 'Because heavy particles are stress tests: they interact with the Higgs field and quantum corrections most strongly, so precision measurements of the heavy generations probe the Standard Model’s consistency at its most sensitive. The top quark’s mass, for instance, feeds directly into predictions the model must survive.' }
    ]
  };

  /* 12.9 — Quarks & the Quark Model */
  N.content['quarks'] = {
    intro: [
      'In 1964 Murray Gell-Mann and George Zweig noticed that the zoo’s hadrons fell into patterns — geometrical families that made sense only if each hadron were built from smaller pieces with electric charges of +⅔e and −⅓e. Fractional charge sounded absurd, and Gell-Mann named the pieces almost apologetically after a nonsense word in James Joyce’s <em>Finnegans Wake</em>: quarks. Four years later, experiments at SLAC firing high-energy electrons into protons found exactly what the model demanded — hard, point-like scatterers, three of them, rattling inside.',
      'Today the quark model is the backbone of particle physics: six flavours, three colours, and assembly rules that build every hadron ever seen. This topic lists the six quarks and their fractional charges, assembles protons, neutrons, pions and kaons from them, and confronts the model’s strangest feature — that no one has ever seen, and (the theory insists) no one will ever see, a lone quark. The Quark Combination Builder below hands you the parts bin.'
    ],
    sections: [
      {
        heading: 'Six flavours, two charge families',
        body: [
          'The six quarks come in three generation-pairs, each an “up-type” with charge <strong>+⅔e</strong> and a “down-type” with charge <strong>−⅓e</strong>: up and down (the light ones — a few MeV each), strange and charm (~95 and ~1270 MeV), bottom and top (~4180 and ~173,000 MeV). Their antiquarks carry the opposite charges. Every flavour has been observed directly — charm in 1974, bottom in 1977, and the top in 1995, the heaviest known elementary particle, about as massive as a tungsten atom.',
          'Ordinary matter is a down-payment on the first pair only: the proton and neutron are arrangements of up and down quarks. The heavier four flavours decay within tiny fractions of a second back toward up and down (the top quark decays faster than it can even form a hadron) — which is why they appear only in cosmic-ray collisions, accelerators and the first hot moments after the Big Bang. Each generation mirrors the lepton generations; why the pattern repeats remains unexplained.'
        ]
      },
      {
        heading: 'Building hadrons: the assembly rules',
        body: [
          'Two rules construct the catalogue. A <strong>baryon</strong> is three quarks, qqq; an <strong>antibaryon</strong> three antiquarks; a <strong>meson</strong> is one quark and one antiquark, qq̄. Now the charge arithmetic, in units of e: the proton (uud) is ⅔ + ⅔ − ⅓ = +1; the neutron (udd) is ⅔ − ⅓ − ⅓ = 0; the positive pion (u d̄) is ⅔ + ⅓ = +1; the positive kaon (u s̄) likewise +1. Try any combination and the total always comes out a whole number of e — three thirds always sum to an integer, and a quark–antiquark pair cancels its own fractions. Fractional charge is real but never naked.',
          'Two honesty notes. First, the quark content does not add masses: the up and down quarks weigh a few MeV, yet the proton weighs 938 MeV — the missing 99% is the energy of the gluon fields and quark motion inside, mass-from-energy on full display. Second, the “valence” quarks (uud) are not a static little trio: a proton at any instant is those three plus a boiling sea of virtual quark–antiquark pairs and gluons. The assembly rules are the bookkeeping layer; the full picture is quantum field theory.'
        ]
      },
      {
        heading: 'Colour: the charge that locks quarks in',
        body: [
          'A puzzle forced a new quantum number. The Δ<sup>++</sup> baryon is uuu with all three spins aligned — three identical fermions in the same state, which Pauli forbids. The resolution: each quark carries a strong-force charge called <strong>colour</strong>, in three varieties (arbitrarily named red, green, blue — labels, nothing visual), and the three up quarks differ in colour. Hadrons must be colourless: baryons mix one of each colour, mesons pair a colour with its anticolour. Colour is to the strong force what charge is to electromagnetism, with three kinds instead of two.',
          'Then comes the striking part. Gluons, which themselves carry colour, exchange it between quarks — and the force between quarks <em>does not weaken with distance</em>; it behaves like an unbreakable elastic string whose tension is roughly constant. Pull two quarks apart and the work you do quickly exceeds the energy needed to create a new quark–antiquark pair — so instead of two isolated quarks you get two mesons. Free quarks have never been observed, and this <strong>colour confinement</strong> is why: nature hides fractional charges inside whole-number hadrons, always. In colliders, produced quarks reveal themselves as <em>jets</em> — collimated sprays of hadrons.'
        ]
      },
      {
        heading: 'Flavour changes: beta decay from the inside',
        body: [
          'The weak interaction is the only one that changes quark flavour. Watch a neutron decay (n → p + e<sup>−</sup> + ν̄<sub>e</sub>) at quark level: one <em>down</em> quark in the neutron converts to an <em>up</em> quark by emitting a W<sup>−</sup> boson (d → u + W<sup>−</sup>), and the W<sup>−</sup> promptly materialises as the electron and antineutrino. Swap udd for uud and the neutron has become a proton — beta decay was a quark flavour change all along. The same machinery, acting on strange quarks, explains why strange particles live surprisingly long: to decay they must await the weak force, since the strong interaction conserves strangeness.',
          'The model’s edges are being pushed honestly. Experiments at LHCb have confirmed <strong>tetraquarks</strong> (qqq̄q̄) and <strong>pentaquarks</strong> (qqqqq̄) — exotic hadrons beyond the two-rule menu, exactly as the underlying theory permits. Heavy-ion collisions briefly melt hadrons into a quark–gluon plasma, the state of the universe’s first microseconds. The quark model is not a closed museum piece; it is a working floor that keeps revealing new rooms.'
        ]
      }
    ],
    workedExample: {
      problem: 'Predict the electric charges (in units of e) of: (a) a baryon with quark content u c s; (b) a meson with content u s̄ (anti-strange); (c) a meson with content d ū (anti-up). Then explain why no allowed quark combination can ever carry a fractional charge.',
      solution: [
        'Step 1 — charges of the parts: u = +2/3, c = +2/3, s = −1/3; antiquarks reverse the sign, so s̄ = +1/3 and ū = −2/3.',
        'Step 2 — baryon (a): 2/3 + 2/3 − 1/3 = 3/3 = +1e.',
        'Step 3 — meson (b): 2/3 + 1/3 = +1e — this combination is the familiar K⁺ (kaon-positive).',
        'Step 4 — meson (c): −1/3 + (−2/3) = −1e — this is the π⁻ (pion-negative).',
        'Step 5 — why always integer: every quark charge is a whole number of thirds (±2/3 or ±1/3, numerators ±1 and ±2). Three such numerators always sum to a multiple of 3 — e.g. (2+2−1)/3 = 1 — and in a meson the pair is q + q̄, whose numerators cancel (n − n = 0). Nature also enforces confinement, so the fractional pieces are never seen apart.',
        'Answer: (a) +1e, (b) +1e (the K⁺), (c) −1e (the π⁻) — and all hadrons, by arithmetic and by confinement, carry whole-number charges.'
      ]
    },
    keyPoints: [
      'Six quark flavours: up, charm, top (+⅔e) and down, strange, bottom (−⅓e), in three generation-pairs; antiquarks carry the opposite charges.',
      'Proton = uud → +1e; neutron = udd → 0; π<sup>+</sup> = u d̄ → +1e; K<sup>+</sup> = u s̄ → +1e.',
      'Baryons are qqq (fermions), mesons qq̄ (bosons); every allowed combination yields an integer charge.',
      'Quark masses sum to ~1% of the proton’s mass — the rest is gluon-field energy, mass from E = mc<sup>2</sup>.',
      'Colour is the strong-force charge (three kinds); hadrons are colourless, and confinement means free quarks are never seen — only jets.',
      'Beta decay is a flavour change (d → u + W<sup>−</sup> → e<sup>−</sup> + ν̄<sub>e</sub>); tetraquarks and pentaquarks exist beyond the basic menu.'
    ],
    misconceptions: [
      { wrong: 'If we pulled hard enough, we could eventually drag a quark out of a proton to study it alone.', right: 'The strong force does not weaken with distance — pulling apart costs energy that grows without limit, and before separation occurs, the stored energy creates new quark–antiquark pairs. The attempt always ends with more hadrons, never a naked quark. Confinement is not a technical shortcoming; it is how the force works.' },
      { wrong: 'A proton is just three little balls labelled u, u, d sitting still inside.', right: 'The valence quarks are only the bookkeeping skeleton. The real proton is those three in a boiling sea of gluons and virtual quark–antiquark pairs, with masses contributing about 1% of the total — the rest is field energy and motion.' },
      { wrong: 'Since electrons have charge −1, they must secretly contain three down quarks.', right: 'The electron is an elementary lepton, with no internal structure ever observed, and it feels no strong force — so it cannot contain quarks at all. Charges of −1 and quark sums of −1 arise independently; the electron is not a neutron-like composite.' }
    ],
    checks: [
      {
        q: 'The quark content of the neutron is',
        options: ['uud', 'udd', 'u s̄', 'd d̄'],
        answer: 1,
        explain: 'Charge check: ⅔ − ⅓ − ⅓ = 0, the neutron’s charge. The uud combination gives +1 (the proton); u s̄ is the K⁺ meson; d d̄ is a neutral pion-like meson.'
      },
      {
        q: 'The π⁺ meson is built from',
        options: ['u u d', 'u d̄', 'd ū', 'u s̄'],
        answer: 1,
        explain: 'π⁺ = up + anti-down: ⅔ + ⅓ = +1e. The anti-up option (d ū) gives −1e (the π⁻), and uus would be a baryon, not a meson.'
      },
      {
        q: 'Free quarks have never been observed because',
        options: ['they are too small to see', 'they decay instantly into electrons', 'the strong force between quarks does not weaken with distance — energy put into separation creates new hadrons instead', 'they have no electric charge'],
        answer: 2,
        explain: 'Confinement: the colour force behaves like a string of roughly constant tension, so pulling quarks apart costs energy without limit, and the stored energy materialises quark–antiquark pairs. Isolated colour charges are confined to colourless hadrons — jets in colliders are the visible consequence.'
      }
    ],
    faq: [
      { q: 'If no one has ever seen a quark, how do we know they are real?', a: 'The same way Rutherford knew atoms had nuclei: by scattering. SLAC’s deep-inelastic experiments (1968) showed electrons ricocheting off point-like charges inside protons, with statistics matching three constituents; later, jet patterns in colliders matched quark directions; and every hadron ever catalogued fits the assembly rules with correct charges and quantum numbers. Indirect evidence this consistent counts as knowledge.' },
      { q: 'Is “colour” anything visual? Do quarks have actual redness?', a: 'No — it is a label for a three-valued strong-force charge, borrowed from the way three primary colours combine to white. A quark is no more red than an electron is “negative” in colour. The name survives because the three-fold bookkeeping (red + green + blue = colourless) made the accounting vivid.' },
      { q: 'Can quarks change into other quarks?', a: 'Yes — through the weak interaction only. Down converts to up in beta decay, strange decays to up (slowly, hence strange particles’ long lives), and the heavy flavours cascade downward. This is the same weak force that changes neutrons to protons; flavour-changing is its signature power, and no other interaction can do it.' }
    ]
  };

  /* 12.10 — The Standard Model, the Higgs Boson & Beyond */
  N.content['standard-model'] = {
    intro: [
      'On 4 July 2012, two detector teams at CERN’s Large Hadron Collider announced the same bump in their data: a new particle near 125 GeV, at five sigma of certainty. It was the Higgs boson — the last missing piece of the Standard Model, predicted forty-eight years earlier. With that piece in place, physics holds a single framework describing every particle and every non-gravitational interaction ever observed, to the highest precision any science has achieved.',
      'The Standard Model is also, by its own authors’ account, incomplete: it says nothing about gravity, dark matter or why there is more matter than antimatter. This topic lays out the full table, explains at introductory depth what a quantum field theory is, shows how the Higgs field gives mass, and maps honestly what the model does <em>not</em> cover and where speculation begins. The Standard Model Explorer below is the full interactive table.'
    ],
    sections: [
      {
        heading: 'The table of contents of matter',
        body: [
          'The Standard Model’s roster has seventeen entries. Matter is twelve <strong>fermions</strong>: six quarks (u, c, t, d, s, b) and six leptons (e, μ, τ and three neutrinos), arranged in three generations of increasing mass. Forces contribute four <strong>boson</strong> types: the photon (electromagnetism), the gluon (strong force), the W (counting W<sup>+</sup> and W<sup>−</sup> as one) and the Z (neutral weak carrier). The seventeenth is the Higgs boson — not a force carrier but the quantum of the mass-giving field. (The gluon physically comes in eight colour states; the chart counts it once.)',
          'Everyday reality needs only the first floor: up and down quarks, electrons completing atoms, and the solar neutrinos streaming through you. Generations two and three are heavier, unstable copies — particles of the early universe and of colliders. The model’s economy is startling: chemistry, materials, light, nuclear power and stellar furnaces are all consequences of these seventeen entries and their couplings.'
        ]
      },
      {
        heading: 'Quantum field theory in one lesson',
        body: [
          'The Standard Model is a <strong>quantum field theory</strong> (QFT), and the idea deserves one careful paragraph. In QFT, the fundamental objects are not particles but <em>fields</em> filling all space, one for every entry in the table. What we call a particle is a quantised ripple in its field: an electron is the smallest possible excitation of the electron field, as a photon is of the electromagnetic field. Particles can be created and destroyed because ripples can be born and absorbed; interactions are the couplings between fields, drawn as the vertices of Feynman diagrams.',
          'Why believe such a picture? Because its arithmetic is verified to a degree unique in science. The theory of the electron’s magnetic moment, built from QFT, agrees with experiment to about one part in a trillion — twelve significant figures. This precision is why physicists speak of the Standard Model with reverence — and also why its known gaps sting: a framework this exact that still cannot say what dark matter is, is a framework loudly announcing its own incompleteness.'
        ]
      },
      {
        heading: 'The Higgs: mass from a field',
        body: [
          'Before 2012, one entry in the model had a hole: why do the W and Z have masses of 80–91 GeV/c<sup>2</sup> while the photon is massless? The answer, proposed in 1964 by Englert, Brout and Higgs (among others), is the <strong>Higgs field</strong> — a scalar field with a non-zero value everywhere in space. Particles that interact with this field are slowed by it, and what cannot travel at light speed necessarily has mass: the stronger the coupling, the heavier the particle — like a celebrity crossing a crowded room. The photon does not couple, so it stays massless; the W and Z couple strongly and are among the heaviest.',
          'Every field that can ripple must have a quantum, so the Higgs field implies a Higgs <em>boson</em> — and in 2012 it turned up at about 125 GeV/c<sup>2</sup>, completing the table (the 2013 Nobel Prize followed). Two honest footnotes. The Higgs field gives mass to <em>elementary</em> particles only: the proton’s 938 MeV is overwhelmingly strong-force binding energy, so the Higgs accounts for roughly 1% of your mass — you are mostly field energy. And neutrinos, which the minimal model declared massless, demonstrably have tiny masses (Nobel 2015, for oscillations) — physics beyond the original model, in plain view.'
        ]
      },
      {
        heading: 'What the model does not explain',
        body: [
          'Say it plainly: the Standard Model has <em>no gravity</em>. It is a quantum field theory of three interactions; general relativity, exquisitely tested in its own domain, resists quantisation in the same language, and no confirmed quantum theory of gravity exists. The model also has <em>no dark matter</em>: the universe’s matter budget is roughly 5% Standard Model particles, 27% gravitating-but-invisible something, and 68% dark energy — and the “something” matches no known entry. The matter–antimatter asymmetry, the pattern of particle masses, the reason for three generations, some twenty unexplained input numbers: all outside the model’s answers.',
          'Beyond the model lies a landscape of ideas at varying distances from evidence. Grand unified theories remain unproven — their signature proton decay has not been found. Supersymmetry predicted partner particles that the LHC has searched for and not seen. <strong>String theory is speculative and unproven</strong>: a mathematically rich proposal in which particles are vibrations of tiny strings, but one with no testable, distinctive prediction in four decades. The honest division of labour: the Standard Model is established, tested physics; extensions of it are research programmes, some promising, none confirmed. Knowing which side of that line an idea stands on is itself physics literacy; the search beyond the model is where the field’s frontier runs.'
        ]
      }
    ],
    workedExample: {
      problem: 'The Higgs boson has a mass of about 125 GeV/c². Convert this to kilograms and compare with the proton. Then show it is roughly the mass of a caesium atom (Cs-133, about 133 u). (1 eV = 1.602 × 10⁻¹⁹ J, c = 3.00 × 10⁸ m/s, m_p = 1.67 × 10⁻²⁷ kg, 1 u = 931.5 MeV/c².)',
      solution: [
        'Step 1 — given: m_H = 125 GeV/c², i.e. rest energy E = 125 GeV = 125 × 10⁹ eV.',
        'Step 2 — rest energy in joules: E = 125 × 10⁹ × 1.602 × 10⁻¹⁹ J = 2.00 × 10⁻⁸ J.',
        'Step 3 — mass from E = mc²: m = E/c² = (2.00 × 10⁻⁸)/(9.00 × 10¹⁶) = 2.2 × 10⁻²⁵ kg.',
        'Step 4 — compare with the proton: (2.2 × 10⁻²⁵)/(1.67 × 10⁻²⁷) ≈ 133 — the Higgs is about 133 proton-masses heavy.',
        'Step 5 — atomic comparison: 133 u × 931.5 MeV/u = 123,900 MeV ≈ 124 GeV, within about 1% of 125 GeV — a subatomic particle with the mass of a whole caesium atom.',
        'Answer: m_H ≈ 2.2 × 10⁻²⁵ kg ≈ 133 m_p ≈ one caesium atom. Producing such a particle requires the LHC’s trillion-electronvolt proton collisions — which is exactly why the boson hid until 2012.'
      ]
    },
    keyPoints: [
      'The Standard Model roster: 6 quarks + 6 leptons (three generations) + 4 force carriers (photon, gluon, W, Z) + the Higgs = 17 entries.',
      'It is a quantum field theory: particles are ripples in fields; interactions are field couplings; creation and destruction are routine.',
      'Its precision is unmatched in science — the electron’s magnetic moment matches prediction to about one part in a trillion.',
      'The Higgs field (quantum: the 125 GeV boson, found 2012) gives elementary particles mass by coupling; photons stay massless, W and Z do not.',
      'The Higgs explains only ~1% of your mass — the rest is strong-force binding energy inside protons and neutrons.',
      'The model omits gravity, dark matter (~27% of the universe) and dark energy (~68%); string theory is speculative and unproven — keep established physics and research programmes clearly separated.'
    ],
    misconceptions: [
      { wrong: 'The Standard Model is the theory of everything, finished in 2012.', right: '2012 completed the model’s roster, not physics. The model excludes gravity entirely, contains no dark-matter particle, cannot explain the matter–antimatter asymmetry, and needed patching for neutrino masses. Physicists describe it as spectacularly successful and manifestly incomplete — both at once.' },
      { wrong: 'The Higgs field gives mass to everything, including you.', right: 'It gives mass to elementary particles — electrons, quarks, W and Z. About 99% of your mass is the binding and kinetic energy of the strong force inside protons and neutrons, which would be there even if the Higgs field vanished. The Higgs is the tip of the mass iceberg.' },
      { wrong: 'String theory is part of the Standard Model and has been proved by the LHC.', right: 'String theory is not part of the model and is unproven. It is a speculative research programme — mathematically fertile, but with no experimental confirmation and no uniquely testable prediction made so far. The LHC has confirmed the Standard Model (notably the Higgs), and has found none of string theory’s or supersymmetry’s expected signatures.' }
    ],
    checks: [
      {
        q: 'Which of these is NOT an entry in the Standard Model’s particle table?',
        options: ['The gluon', 'The top quark', 'The graviton', 'The Higgs boson'],
        answer: 2,
        explain: 'The graviton — the hypothetical quantum of gravity — belongs to no confirmed theory and has never been observed. The Standard Model’s four carriers are the photon, gluon, W and Z; gravity lies entirely outside the model.'
      },
      {
        q: 'In the Standard Model, the masses of elementary particles arise from',
        options: ['their rotational energy', 'the strong nuclear force', 'interaction with the all-pervading Higgs field', 'friction with the quantum vacuum'],
        answer: 2,
        explain: 'Particles couple to the Higgs field, which has a non-zero value everywhere; the stronger the coupling, the heavier the particle. The photon does not couple and stays massless; the W and Z couple strongly and are heavy. The Higgs boson is the field’s own quantum.'
      },
      {
        q: 'Which observation lies beyond the original Standard Model’s scope?',
        options: ['The precision of the electron’s magnetic moment', 'Neutrino oscillations showing neutrinos have mass', 'The spectrum of the hydrogen atom', 'Back-to-back annihilation photons in PET scans'],
        answer: 1,
        explain: 'The minimal model set neutrino masses to zero; oscillations between neutrino flavours (Nobel 2015) prove tiny nonzero masses — a small, established crack through which physics beyond the model is already visible. The other three are triumphs of established theory.'
      }
    ],
    faq: [
      { q: 'Is the Standard Model the final word on physics?', a: 'No — and physicists say so plainly. It omits gravity, dark matter and dark energy, offers no reason for three generations or the observed pattern of masses, and required the neutrino-mass patch. It is best understood as an extraordinarily well-tested “effective theory”: exact within its enormous domain, and demonstrably not the whole story.' },
      { q: 'Why can’t physicists just add gravity to the model?', a: 'Direct attempts produce calculations that blow up into infinities — the mathematical signal that the framework does not fit. A quantum theory of gravity compatible with the Standard Model has resisted physics’ best efforts for a century; candidate structures exist (string theory among them) but none is tested or confirmed. This is a genuine open problem, not an oversight.' },
      { q: 'What is dark matter, if the model doesn’t contain it?', a: 'Something that gravitates — galaxy rotation curves, gravitational lensing and the cosmic microwave background all demand it — but interacts too weakly to match any known particle. Astronomers know its budget (about 27% of the universe) far better than its identity. Dedicated detectors and collider searches continue; whatever the answer, it is new physics beyond the current table.' }
    ]
  };

})(window.NERDLYY = window.NERDLYY || {});
