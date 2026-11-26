/* Nerdlyy lesson content — Chapter 8: Physical Optics and Gravitational Waves */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 8.1 — Wave Nature of Light & Young's Double Slit */
  N.content['wave-nature-light'] = {
    intro: [
      'Shine a torch at a wall and you see a bright patch, nothing more. Yet hidden in that ordinary act is a question that argued its way through physics for a century: is light a stream of particles, or a wave? Newton backed particles, and his authority pushed the wave idea underground for a hundred years. Then, in 1801, a physician named Thomas Young did something disarmingly simple — he let light pass through <em>two</em> narrow slits side by side. On the screen behind them he did not see two bright stripes. He saw many: a regular comb of bright and dark bands called <strong>interference fringes</strong>.',
      'Fringes are the signature of waves. Two particle streams shot through two holes would pile up in two heaps; only waves, adding and cancelling each other, can paint alternating bright and dark bands on a screen. This topic rebuilds Young\u2019s experiment, derives the fringe-spacing formula Δy = λL/d from nothing but geometry, and shows why the experiment settled the wave nature of light for a century — until quantum mechanics refined the story without erasing it.'
    ],
    sections: [
      {
        heading: 'What Young actually did, and why it needed two slits',
        body: [
          'Young first passed sunlight through a single narrow slit, then through two slits cut a fraction of a millimetre apart in a card, and finally onto a screen about a metre away. The first slit matters more than it looks: light from one tiny source arrives at both of the double slits <em>in step</em>, with a fixed phase relationship. Sources like that are called <strong>coherent</strong>. Two separate torch bulbs can never interfere visibly, because their light jumps about in phase thousands of millions of times per second; the pattern averages away before any eye or camera could catch it. One source split in two is the trick.',
          'Monochromatic light — a single wavelength λ — makes the cleanest fringes, which is why the interactive experiment below lets you choose the wavelength the way Young chose coloured filters. With white light, each colour makes its own fringe set of its own spacing and the bands wash into coloured edges; with one wavelength, the pattern is crisp and measurable.'
        ]
      },
      {
        heading: 'Where the bright and dark bands come from',
        body: [
          'Each slit acts as a source of spreading waves (a result you met as Huygens\u2019 principle). Where the two wave trains overlap on the screen, their electric fields add. At the exact centre, both waves travel the same distance, so they arrive in step: crest meets crest, and the screen is bright. Move a little to one side and the path from one slit becomes longer than from the other. When the <strong>path difference</strong> is exactly one half wavelength, crest meets trough and the two fields cancel: a dark band. One full wavelength of difference brings the waves back in step: bright again.',
          'This is superposition, the same physics that made standing waves in Chapter 7 — except here the waves run past each other in the same direction and lock into a stable pattern in space. Nothing is destroyed at the dark fringes; the energy that is missing there is simply delivered to the bright fringes instead. Interference redistributes light; it never creates or destroys it.'
        ]
      },
      {
        heading: 'Deriving the fringe spacing Δy = λL/d',
        body: [
          'Let the slits be separated by distance d, and let the screen stand a distance L away, with L enormously larger than d. For a point P on the screen at height y above the axis, the path difference between the two slit-to-P distances is, to an excellent approximation, d sin θ, where θ is the angle of P from the centre line. Because L is huge compared with y, sin θ ≈ tan θ = y/L. The m-th bright fringe sits where the path difference is a whole number of wavelengths, d sin θ = mλ with m = 0, 1, 2, 3 …, so its height on the screen is y<sub>m</sub> = mλL/d.',
          'Subtracting neighbouring fringes (m + 1 and m) gives the spacing of the pattern, <strong>Δy = λL/d</strong>, one of the most useful formulas in optics. It says the fringes spread wider for longer wavelength (red wider than blue), for a farther screen, and for closer slits. Every one of these predictions you can check by slider in the laboratory below — and every one was a victory for the wave camp in 1801, because particle streams offered no reason at all to obey them.'
        ]
      },
      {
        heading: 'Reading the pattern like an instrument',
        body: [
          'The double slit is not just a demonstration; it is a <em>measuring device</em>. Rearranged as λ = Δy·d/L, the fringe formula turns a ruler, a card with two slits and a known geometry into a wavelength meter. Young used essentially this arithmetic to estimate the wavelength of visible light — a few ten-millionths of a metre, far smaller than anyone had guessed — and the same principle, scaled up, is how the diffraction gratings in modern spectrometers sort light by wavelength to reveal what stars are made of.',
          'The ideal pattern also has honest limits. Real slits have width, so each slit contributes its own broad diffraction envelope that modulates the fringe heights (the next topic is exactly that effect). And the two waves must stay coherent over their path difference, which is why the source slit is narrow. None of this moves the fringe <em>positions</em>; it only shapes their brightness — which is why Δy = λL/d survives as the working formula.'
        ]
      }
    ],
    workedExample: {
      problem: 'Green light of wavelength 550 nm falls on two slits separated by 0.20 mm, with a screen 2.00 m away. (a) Find the fringe spacing. (b) The source is swapped for red light of 700 nm — does the pattern widen or shrink, and to what?',
      solution: [
        'Step 1 — given: λ = 550 nm = 5.50 × 10<sup>−7</sup> m, d = 0.20 mm = 2.0 × 10<sup>−4</sup> m, L = 2.00 m.',
        'Step 2 — principle: fringe spacing Δy = λL/d.',
        'Step 3 — substitution: Δy = (5.50 × 10<sup>−7</sup> × 2.00) / (2.0 × 10<sup>−4</sup>) = 1.10 × 10<sup>−6</sup> / 2.0 × 10<sup>−4</sup> = 5.5 × 10<sup>−3</sup> m.',
        'Step 4 — answer (a): Δy = 5.5 mm — fringes easily seen with a ruler, which is exactly why Young could measure wavelengths with one.',
        'Step 5 — answer (b): red light: Δy = (7.00 × 10<sup>−7</sup> × 2.00)/(2.0 × 10<sup>−4</sup>) = 7.0 mm. The pattern widens, because Δy ∝ λ. Reasonableness check: 700/550 = 1.27, and 7.0/5.5 = 1.27 — consistent.'
      ]
    },
    keyPoints: [
      'Interference fringes — alternating bright and dark bands — are the fingerprint of wave behaviour; particles cannot produce them.',
      'Fringes need <strong>coherent</strong> sources: one source split into two, with a fixed phase relationship.',
      'Bright fringes: path difference = mλ (m = 0, 1, 2 …); dark fringes: path difference = (m + ½)λ.',
      'Fringe spacing <strong>Δy = λL/d</strong> — wider for longer λ, larger L, or smaller d.',
      'The m-th bright fringe sits at y<sub>m</sub> = mλL/d from the centre.',
      'Rearranged, λ = Δy·d/L turns the double slit into a wavelength-measuring instrument.'
    ],
    misconceptions: [
      { wrong: 'The dark fringes mean light is being destroyed there.', right: 'Interference redirects energy, it does not destroy it. The energy missing from dark fringes shows up as extra brightness at the bright fringes — the total is conserved.' },
      { wrong: 'Any two lamps shining on the same wall should interfere.', right: 'Independent lamps change phase randomly billions of times per second, so the pattern flickers away faster than any detector can follow. You need one source split into two coherent halves, which is exactly what the first slit in Young\u2019s arrangement provides.' },
      { wrong: 'Bringing the slits closer together squeezes the fringes together.', right: 'It is the opposite: Δy = λL/d, so halving d <em>doubles</em> the fringe spacing. Closer slits give a bigger spread pattern — try it in the lab below.' }
    ],
    checks: [
      {
        q: 'In a double-slit experiment the slit separation is halved while λ and L stay fixed. The fringe spacing',
        options: ['halves', 'doubles', 'stays the same', 'becomes zero'],
        answer: 1,
        explain: 'Δy = λL/d is inversely proportional to d, so d → d/2 gives Δy → 2Δy. Wider spacing, not narrower.'
      },
      {
        q: 'Why did Young pass the light through a single slit before the double slit?',
        options: ['To make the light brighter', 'To make the two slits coherent with each other', 'To polarize the light', 'To absorb half the energy'],
        answer: 1,
        explain: 'One narrow source illuminates both slits with the same phase history, making them coherent. Without that fixed phase relationship the interference pattern would average away.'
      },
      {
        q: 'At the centre of the pattern (m = 0) the screen is bright because',
        options: ['the path difference there is exactly one wavelength', 'the path difference is zero, so the two waves arrive in step', 'the screen absorbs more light there', 'one of the waves has been blocked'],
        answer: 1,
        explain: 'Both slits are equidistant from the centre point, the path difference is zero, and crest meets crest: constructive interference by definition of the m = 0 fringe.'
      }
    ],
    faq: [
      { q: 'Does Young\u2019s experiment still work one photon at a time?', a: 'Yes — with a detector sensitive enough, single photons still build up the same fringe pattern over time, one dot at a time. That is the quantum twist: each photon interferes with itself, and the pattern reveals the probability wave. The wave description survives; the classical picture of light as a smooth wave is what needed upgrading.' },
      { q: 'Why do I not see fringes through my own two eyelids?', a: 'Your eyelids act as a single broad, ragged slit, not a clean pair of coherent narrow slits. Fringes need a controlled geometry with slit separations comparable to a few wavelengths — a fraction of a millimetre for light.' },
      { q: 'How close are the lab\u2019s numbers to Young\u2019s own?', a: 'Very close in spirit. Young\u2019s separations were a few tenths of a millimetre and his screen about a metre away, giving fringe spacings of a fraction of a millimetre, which he measured with a fine rule and a magnifying lens.' }
    ]
  };

  /* 8.2 — Interference Fringes & Path Difference */
  N.content['interference-fringes'] = {
    intro: [
      'A fringe pattern is beautiful, but to a physicist it is something better: a map. Every point on the screen corresponds to one exact path difference between the two slits, so every bright band is a contour line where that difference equals a whole number of wavelengths, and every dark band a contour of the half-wavelengths in between. Read the map carefully and you can reconstruct the geometry of the experiment — including the wavelength of the light itself, which is too small to measure any direct way.',
      'This topic goes one level deeper than the fringe-spacing formula. Instead of only asking <em>how far apart</em> the fringes are, we ask <em>where exactly</em> each one sits, using the angular conditions d sin θ = mλ for bright fringes and d sin θ = (m + ½)λ for dark ones. The laboratory below turns the screen into a measuring workbench: an on-screen ruler, a fringe counter, and a wavelength-extraction challenge in which the light\u2019s colour is hidden and only your measurements can reveal it.'
    ],
    sections: [
      {
        heading: 'Path difference is the master variable',
        body: [
          'Track the two distances r<sub>1</sub> and r<sub>2</sub> from the slits to any point P on a far screen. Everything about the brightness at P is decided by the single number Δr = r<sub>2</sub> − r<sub>1</sub>, the path difference. If Δr = mλ, the waves arrive with a phase difference of 2πm — perfectly in step — and P lies on a bright fringe. If Δr = (m + ½)λ, the phase difference is an odd multiple of π and P is dark. Because the geometry varies smoothly across the screen, these conditions are met on alternating bands: the fringe pattern is literally a picture of the path difference growing linearly as you walk away from the centre.',
          'For a screen at distance L ≫ d, the path difference at height y is Δr = d sin θ with sin θ = y/√(L² + y²), which is extremely close to y/L for realistic fringes. That is why the small-angle positions y<sub>m</sub> = mλL/d work so well — and why the exact angular condition d sin θ = mλ is the more fundamental statement: it stays true even when the angles get large.'
        ]
      },
      {
        heading: 'Locating fringes by order number',
        body: [
          'The integer m is called the <strong>order</strong> of the fringe. The central bright fringe is m = 0. The first bright fringes on either side are m = ±1, sitting at sin θ = ±λ/d; the first dark fringes flank the centre at sin θ = ±λ/(2d), the (m + ½) condition with m = 0. Counting orders is how experimentalists talk about fringe patterns: "measure out to the third order" means walk to sin θ = 3λ/d and read your ruler there.',
          'The intensity across the pattern follows I = I<sub>0</sub>cos²(πd sin θ/λ), where I<sub>0</sub> is the peak intensity at the centre. Check that it reproduces the fringe conditions: at d sin θ = mλ the cosine\u2019s argument is mπ and I = I<sub>0</sub> (bright); at d sin θ = (m + ½)λ it is (m + ½)π and I = 0 (dark). The cos² curve is the smooth interpolation between those landmarks, and it is exactly the curve plotted live in the lab\u2019s intensity graph.'
        ]
      },
      {
        heading: 'Measuring a wavelength from a photograph',
        body: [
          'Here is the experiment inside the experiment. Set the slit separation d and the screen distance L — both are easy to measure with a ruler. Then measure the fringe spacing Δy from the pattern itself, ideally as the distance spanned by many fringes divided by their number, so that any reading error is shared out. The wavelength follows immediately: <strong>λ = Δy·d/L</strong>. This is how the double slit earns its keep as an instrument rather than a curiosity.',
          'The laboratory below hides the wavelength and hands you only the pattern, the ruler and the geometry. Measure, compute, and only then check the reveal. It is the same intellectual move a spectroscopist makes when a grating pattern hands them the wavelength of light from an unknown lamp — the geometry is the messenger, the wavelength is the message.'
        ]
      },
      {
        heading: 'What changes when you close one slit',
        body: [
          'Cover one slit and the fringe pattern vanishes — but not into uniform brightness. What remains is the <strong>single-slit diffraction pattern</strong> of the open slit: a broad central blob with much fainter side bands, the subject of the next topic. This is a decisive observation. Fringes need two coherent sources; the broad blob needs only one aperture. Two-slit interference and one-slit diffraction are different games with the same underlying referee — path differences between wavelets.',
          'It also settles a natural worry: maybe the "dark" fringes are somehow just shadows? They are not. With one slit open there is light at those same screen positions; only the arrival of the second, coherent wave train removes it by cancellation. Dark fringes are an active conspiracy of two waves, not the absence of light.'
        ]
      }
    ],
    workedExample: {
      problem: 'Yellow sodium light (λ = 589 nm) passes through slits separated by d = 0.25 mm onto a screen L = 1.80 m away. (a) At what angle does the m = 2 bright fringe sit? (b) How far is it from the centre of the pattern? (c) Where is the first dark fringe?',
      solution: [
        'Step 1 — given: λ = 5.89 × 10<sup>−7</sup> m, d = 2.5 × 10<sup>−4</sup> m, L = 1.80 m, m = 2.',
        'Step 2 — principle (a): bright fringes sit at d sin θ = mλ, so sin θ = mλ/d.',
        'Step 3 — substitution (a): sin θ = (2 × 5.89 × 10<sup>−7</sup>)/(2.5 × 10<sup>−4</sup>) = 4.712 × 10<sup>−3</sup>, giving θ = 0.270°.',
        'Step 4 — principle + substitution (b): y = L tan θ ≈ L sin θ = 1.80 × 4.712 × 10<sup>−3</sup> = 8.48 × 10<sup>−3</sup> m ≈ 8.5 mm.',
        'Step 5 — principle (c): dark fringes sit at d sin θ = (m + ½)λ; with m = 0, y = ½ λL/d = 0.5 × (5.89 × 10<sup>−7</sup> × 1.80)/(2.5 × 10<sup>−4</sup>) = 2.12 mm.',
        'Answer: θ = 0.27°, y<sub>2</sub> ≈ 8.48 mm, first dark fringe at 2.12 mm — note it sits exactly halfway to the m = 1 bright fringe at 4.24 mm, as the alternation demands.'
      ]
    },
    keyPoints: [
      'Brightness on the screen is decided by the path difference Δr = r<sub>2</sub> − r<sub>1</sub> = d sin θ.',
      'Bright fringes: d sin θ = mλ. Dark fringes: d sin θ = (m + ½)λ. The integer m is the fringe order.',
      'Intensity profile: I = I<sub>0</sub>cos²(πd sin θ/λ).',
      'Wavelength extraction: measure Δy, then λ = Δy·d/L.',
      'Measuring across many fringes and dividing reduces relative error.',
      'Blocking one slit removes the fringes but leaves the broad single-slit diffraction blob — proof that dark fringes are cancellation, not shadow.'
    ],
    misconceptions: [
      { wrong: 'The dark fringes are places the light simply does not reach.', right: 'With one slit covered, light reaches those same positions. The darkness appears only when the second coherent wave arrives and cancels the first — it is active destructive interference.' },
      { wrong: 'The m in d sin θ = mλ counts only bright fringes on one side.', right: 'The centre is m = 0, and orders run ±1, ±2, … on both sides, so "third-order fringe" means sin θ = 3λ/d on either side of the centre.' },
      { wrong: 'To find λ you must measure a single fringe spacing very precisely.', right: 'Better technique: measure the distance D spanned by N fringe gaps and use λ = (D/N)·d/L. The reading error is then divided by N instead of dominating a single small measurement.' }
    ],
    checks: [
      {
        q: 'A point on the screen sits where the path difference from the two slits is exactly 2.5λ. That point is',
        options: ['a bright fringe of order m = 2.5', 'a dark fringe, between orders 2 and 3', 'the central maximum', 'impossible — path differences never exceed 2λ'],
        answer: 1,
        explain: 'Half-integer path differences give cancellation: this is the dark fringe at d sin θ = (2 + ½)λ, exactly halfway between the m = 2 and m = 3 bright fringes.'
      },
      {
        q: 'In the lab you measure 10 fringe spacings spanning 55.0 mm, with d = 0.20 mm and L = 2.00 m. The wavelength is about',
        options: ['550 nm', '275 nm', '5.5 µm', '55 nm'],
        answer: 0,
        explain: 'Δy = 55.0/10 = 5.50 mm; λ = Δy·d/L = (5.50 × 10<sup>−3</sup> × 2.0 × 10<sup>−4</sup>)/2.00 = 5.5 × 10<sup>−7</sup> m = 550 nm. Measuring across ten fringes divides your ruler error by ten — the standard trick.'
      },
      {
        q: 'One slit of a double-slit pair is covered. What remains on the screen?',
        options: ['Complete darkness', 'The same fringes, half as bright', 'A broad single-slit diffraction pattern with no fine fringes', 'A single bright line at the centre only'],
        answer: 2,
        explain: 'With one coherent partner gone, two-source interference disappears. What survives is the diffraction pattern of the single open slit — a broad central maximum with weak side bands, covered in the next topic.'
      }
    ],
    faq: [
      { q: 'Why measure the distance across many fringes instead of one?', a: 'Rulers have a fixed reading error of a few tenths of a millimetre. Spread that error over ten fringe gaps and each spacing carries only a tenth of it. This simple trick is standard practice in every interference measurement.' },
      { q: 'Does the exact condition d sin θ = mλ ever disagree with y = mλL/d?', a: 'Only at large angles. The small-angle formula uses sin θ ≈ tan θ = y/L, excellent for θ under a few degrees, which covers every ordinary double-slit setup. Near 30° or beyond, the two drift apart and the angular condition is the trustworthy one.' },
      { q: 'Can path difference be negative?', a: 'Below the centre line the roles of the slits swap, so Δr changes sign. Physically only |Δr| matters — which is why the pattern is symmetric about m = 0.' }
    ]
  };

  /* 8.3 — Diffraction: Single Slit & Diffraction Grating */
  N.content['diffraction'] = {
    intro: [
      'Light bends around corners. It has to — waves spread whenever they meet an opening comparable to their wavelength — but for light the wavelength is so small that the bending is measured in fractions of a degree. The name for this spreading is <strong>diffraction</strong>, and it is not a defect of light but its proudest wave behaviour. Pass light through a single narrow slit and it fans out into a broad central band flanked by dark stripes and weak side bands; stack many identical slits side by side and the fan sharpens into a few dazzling, razor-thin beams at precise angles. That stacked device is a <strong>diffraction grating</strong>, and it is the workhorse of every spectrometer from a chemistry lab to the James Webb Space Telescope.',
      'This topic builds both patterns from one idea — a slit is a crowd of wavelet sources, and their path differences decide what survives — and extracts the two conditions you must know: minima of the single slit at a sin θ = mλ, and maxima of the grating at d sin θ = mλ. The lab below lets you widen the slit, add slits, and count orders until both formulas feel like common sense.'
    ],
    sections: [
      {
        heading: 'One slit, many wavelets',
        body: [
          'Treat a slit of width a as a line of tiny secondary sources (Huygens again). Straight ahead, all wavelets leave in step and arrive in step: maximum brightness. But at an angle θ, wavelets from different parts of the slit travel different distances to the faraway screen. Pair the wavelet at the top edge with the one at the centre: if their path difference is λ/2, they cancel. Pair the next strip down with the next strip below centre: same cancellation. When the full top-to-bottom path difference a sin θ reaches exactly one wavelength, the whole slit self-cancels in these pairs — the first <strong>minimum</strong>, at <strong>a sin θ = λ</strong> (and in general a sin θ = mλ for m = 1, 2, 3 …).',
          'Notice what the condition predicts: narrower slit (smaller a) forces the same mλ to be gathered from a bigger sin θ — the pattern <em>widens</em>. Halve the width and the central band doubles its angular width. Long wavelengths diffract more than short ones, so red fans wider than blue through the same slit. Both statements are direct readings of a sin θ = mλ, and both are live in the lab.'
        ]
      },
      {
        heading: 'The central maximum and its width',
        body: [
          'Between the first minima at ±sin θ ≈ ±λ/a lies the <strong>central maximum</strong>, by far the brightest part of the pattern — roughly twenty times the intensity of the side bands for a typical slit. Its full angular width is 2λ/a (in radians, for small angles), and on a screen at distance L it spans a linear width 2λL/a. This single number says the spreading is set by the <em>ratio</em> of wavelength to aperture, which is why a door-sized opening lets sound bend into the room audibly (λ ≈ 1 m vs a ≈ 1 m) while the same doorway barely spreads light at all (λ ≈ 5 × 10<sup>−7</sup> m).',
          'When the "slit" is an eyelash-narrow gap, λ/a becomes large enough for the spreading to be spectacular — the coloured fringes you can sometimes see near a bright lamp are single-slit diffraction at work on your own anatomy.'
        ]
      },
      {
        heading: 'The grating: interference with sharpened teeth',
        body: [
          'Now repeat one slit N times, at equal spacing d between corresponding points. Every slit sends wavelets in every direction; at most angles the contributions from different slits land out of step and cancel. But wherever the path difference between adjacent slits is a whole number of wavelengths — <strong>d sin θ = mλ</strong> — every slit\u2019s wave arrives in step with its neighbour\u2019s, and N sources reinforce into one narrow, blazing maximum called an <strong>order</strong>. The more slits, the sharper and brighter each order: intensity at the peak grows as N², while the width shrinks as 1/N.',
          'The order m can only climb while mλ/d stays below 1, so the number of visible orders is the largest whole number not exceeding d/λ. A grating of 500 lines per millimetre has d = 2 µm; with 550 nm light, sin θ = 0.275, 0.55, 0.825 for m = 1, 2, 3 and m = 4 would need sin θ = 1.1 — impossible — so exactly three orders appear on each side. Because each wavelength meets the condition at its own angle, a grating fans white light into its spectrum, and it does so far more sharply than a prism — which is why grating spectrometers dominate analytical physics.'
        ]
      },
      {
        heading: 'Telling interference from diffraction — honestly',
        body: [
          'The two words are often muddled. <strong>Interference</strong> usually names the few-source game: two slits, one path difference, cos² fringes of nearly equal height. <strong>Diffraction</strong> names the many-wavelet game: one aperture\u2019s own parts cancelling each other, producing a broad central band with weak side bands. They are the same underlying superposition — the two-slit pattern is really interference dressed in a single-slit envelope, each double-slit fringe brightness-shaped by the slit\u2019s own diffraction.',
          'The cleanest historical proof that diffraction is wave behaviour is the famous spot of Poisson (1818): Fresnel\u2019s wave theory predicted a bright point at the very centre of a disc\u2019s shadow. Poisson raised this as a reductio ad absurdum — and Arago\u2019s experiment found the light exactly where the waves said it would be. Nature had voted, and the vote was waves.'
        ]
      }
    ],
    workedExample: {
      problem: 'Light of wavelength 550 nm passes through a single slit of width a = 10 µm. (a) Find the angular position of the first minimum. (b) Find the full angular width of the central maximum. (c) What happens to that width if the slit is halved to 5 µm? (d) Now replace the slit by a 500 lines/mm grating: which orders are visible?',
      solution: [
        'Step 1 — given: λ = 5.50 × 10<sup>−7</sup> m, a = 1.0 × 10<sup>−5</sup> m.',
        'Step 2 — principle (a): minima at a sin θ = mλ, so sin θ<sub>1</sub> = λ/a = 5.50 × 10<sup>−7</sup>/1.0 × 10<sup>−5</sup> = 0.055.',
        'Step 3 — answer (a): θ<sub>1</sub> = sin<sup>−1</sup>(0.055) = 3.15° from the forward direction.',
        'Step 4 — (b): the central maximum spans from −θ<sub>1</sub> to +θ<sub>1</sub>, so its full width is 2θ<sub>1</sub> ≈ 6.3°.',
        'Step 5 — (c): with a = 5 µm, sin θ<sub>1</sub> = 0.110 and θ<sub>1</sub> ≈ 6.3°, so the width becomes ≈ 12.6° — halving the slit doubles the width, because width ∝ λ/a.',
        'Step 6 — (d): d = 1/500 mm = 2.0 × 10<sup>−6</sup> m. Orders satisfy m ≤ d/λ = 2.0 × 10<sup>−6</sup>/5.50 × 10<sup>−7</sup> = 3.6, so m = 1, 2, 3 are visible (at sin θ = 0.275, 0.55, 0.825, i.e. 16.0°, 33.4°, 55.6°) and m = 4 would need sin θ = 1.1, which is impossible.'
      ]
    },
    keyPoints: [
      'Diffraction is the spreading of waves past an aperture or edge; it matters whenever the opening is comparable to the wavelength.',
      'Single-slit minima: <strong>a sin θ = mλ</strong> (m = 1, 2, 3 …); the centre (m = 0) is the maximum.',
      'Central-maximum angular width ≈ 2λ/a (small angles); linear width on a screen: 2λL/a. Wider for longer λ, narrower for wider slit.',
      'Grating maxima (orders): <strong>d sin θ = mλ</strong>; visible orders stop at m = d/λ.',
      'More slits ⇒ sharper, brighter orders (peak intensity ∝ N², width ∝ 1/N).',
      'Interference = few sources, nearly equal fringes; diffraction = one aperture\u2019s wavelets self-cancelling; both are superposition.'
    ],
    misconceptions: [
      { wrong: 'A narrower slit makes a narrower light pattern.', right: 'Opposite: the first minimum obeys a sin θ = λ, so smaller a pushes sin θ up and the central band spreads wider. Halving a doubles the angular width.' },
      { wrong: 'Diffraction and interference are different physical laws.', right: 'Both are superposition. "Interference" traditionally labels patterns from a few discrete sources; "diffraction" labels the continuous self-cancellation of one aperture\u2019s wavelets. The two-slit fringe heights even wear the single-slit envelope as a modulation.' },
      { wrong: 'A grating\u2019s orders are the same thing as single-slit minima.', right: 'Different conditions with different symbols: single-slit <em>minima</em> at a sin θ = mλ (a = slit width); grating <em>maxima</em> at d sin θ = mλ (d = spacing between slits). One predicts darkness, the other blazing brightness.' }
    ],
    checks: [
      {
        q: 'A single slit is illuminated with 550 nm light and its first minimum appears at 3.15°. If the slit width is halved, the first minimum moves to about',
        options: ['1.6°', '3.15°', '6.3°', '12.6°'],
        answer: 2,
        explain: 'sin θ = λ/a doubles when a halves: sin θ = 0.110, θ ≈ 6.3°. The minimum — and the whole central band — doubles its angle from the forward direction.'
      },
      {
        q: 'A grating with d = 2 µm is lit with 550 nm light. How many orders appear on each side of the central maximum?',
        options: ['1', '2', '3', '4'],
        answer: 2,
        explain: 'Orders need sin θ = mλ/d ≤ 1, i.e. m ≤ 2.0 × 10<sup>−6</sup>/5.50 × 10<sup>−7</sup> = 3.6, so m = 1, 2, 3 fit; m = 4 would need sin θ = 1.1.'
      },
      {
        q: 'Why does a diffraction grating spread light into sharper lines than a prism can?',
        options: ['Gratings use reflection, prisms use refraction', 'Each wavelength meets d sin θ = mλ at its own precise angle, and many slits make each order extremely narrow', 'Prisms absorb most of the light', 'Gratings polarize the light first'],
        answer: 1,
        explain: 'The grating condition sends every wavelength to a definite angle, and adding slits (N) narrows each order\u2019s width as 1/N while brightening it as N² — a sharpness no refracting prism can match.'
      }
    ],
    faq: [
      { q: 'Why is there no m = 0 minimum for a single slit?', a: 'Setting a sin θ = 0 points straight ahead, where every wavelet arrives in step — that is the central maximum, the brightest part of the pattern. The minima conditions start at m = 1.' },
      { q: 'Can I hear diffraction?', a: 'Constantly. Sound has λ ≈ 1 m, the same order as doorways and corridors, so a sin θ ~ λ is easily satisfied and audio bends around corners generously. Light, with λ half a million times smaller, needs slits a fraction of a millimetre wide to show the same behaviour.' },
      { q: 'What are real gratings made of?', a: 'Fine diamond-tool rulings on metal, holographic patterns in photoresist, or replicated plastic copies of either. Laboratory gratings commonly run 300–1200 lines per millimetre; research spectrographs use thousands per millimetre.' }
    ]
  };

  /* 8.4 — Polarization of Light */
  N.content['polarization'] = {
    intro: [
      'Interference and diffraction proved that light behaves as a wave — but they left its shape undecided. Is it a longitudinal wave, squeezing and stretching along its direction of travel like sound? Or a transverse one, whipping sideways like a string? The experiment that answers this needs no fine slits at all, only a sheet of the right material and something to rotate. Pass light through such a sheet and it comes out <strong>polarized</strong>: its electric field now oscillates in one preferred plane. A second sheet, turned slowly, lets more or less of that light through — and at 90°, cuts it off completely. Sound can never be treated this way; only transverse waves can be polarized. That extinction, simple as it is, is the proof that light is a sideways wave.',
      'This topic defines polarized versus unpolarized light, builds the polarizer–analyzer pair, and shows why crossed polarizers go dark while a sneaky third sheet slipped between them lets light through again. Along the way it collects the everyday technology that runs on this physics: glare-cutting sunglasses, photographers\u2019 polarizing filters, and every liquid-crystal screen you have ever owned.'
    ],
    sections: [
      {
        heading: 'Unpolarized light and what a polarizer does',
        body: [
          'Light from the sun, a lamp or a flame is <strong>unpolarized</strong>: its electric field points in all directions perpendicular to the travel direction, flipping from one transverse direction to another every fraction of a wavelength-train. A sheet of <strong>polarizer</strong> (Polaroid, invented in the 1930s) contains long chain molecules aligned in one direction. These chains absorb the electric-field component oscillating <em>along</em> them, the way an antenna absorbs a signal it is aligned with, and pass the perpendicular component. What emerges is <strong>plane-polarized</strong> light, its field confined to one plane, called the polarizer\u2019s transmission axis.',
          'Because unpolarized light has, on average, equal field components in every direction, the transmitted component along the axis carries exactly half the incident intensity: <strong>a polarizer passes 50% of unpolarized light</strong>. This half-and-half result is not an imperfection of the material; it is geometry — averaging cos² over all directions gives exactly ½.'
        ]
      },
      {
        heading: 'The analyzer and the crossed-pair extinction',
        body: [
          'A second polarizer placed after the first is called an <strong>analyzer</strong>, because rotating it analyses the light\u2019s polarization. Only the component of the incoming polarized field <em>along</em> the analyzer\u2019s axis survives: with the axes aligned, all the polarized light passes; with the analyzer at angle θ, a fraction cos²θ survives (Malus\u2019s law, quantified in the next topic). Turn the analyzer to 90° — the pair is then said to be <strong>crossed</strong> — and the surviving component is exactly zero. The light goes out like a switch.',
          'That clean extinction is the transverse-wave signature. A longitudinal wave has no transverse direction to filter: a "polarizer" for sound would be a sheet with slots that mean nothing to a pressure wave, and no orientation of any sheet could cut an audible tone to silence. Every time your polarizing sunglasses kill the glare off a lake while the scene stays bright, you are watching a laboratory proof that light oscillates sideways.'
        ]
      },
      {
        heading: 'The three-polarizer surprise',
        body: [
          'Here is the experiment that convinces doubters. Cross two polarizers: nothing gets through. Now slip a <em>third</em> polarizer between them, at 45° to both. Intuition says still nothing — the middle sheet can only block more. Physics says otherwise: the middle polarizer projects the vertical field onto its 45° axis (passing cos²45° = half), and the last polarizer then projects <em>that</em> onto its horizontal axis (passing cos²45° = half again). The chain transmits ½ × ½ × ½ = <strong>1/8 = 12.5%</strong> of the original unpolarized light. Dark turns to dim.',
          'The lesson is that a polarizer does not merely block — it <em>re-prepares</em> the light\u2019s direction. Projection, not absorption alone, is the operation. This is why stacks of polarizers at small steps can rotate polarization almost losslessly, a trick used in optical instruments; the lab below includes the 45° middle sheet so you can watch 12.5% reappear from a crossed pair.'
        ]
      },
      {
        heading: 'Polarization at work',
        body: [
          'Sunlight bouncing off a horizontal surface (a lake, a wet road) becomes <em>partially</em> polarized in the horizontal plane — glare is mostly horizontally polarized light. Polarizing sunglasses wear a vertically oriented transmission axis and so reject the glare component while passing the rest of the scene at roughly half brightness. Photographers use the same filter to darken skies, cut window reflections and see into water. The full conditions for reflection polarization belong to Brewster\u2019s law, two topics ahead.',
          'Liquid-crystal displays are polarization machines: each pixel is a tiny cell that either rotates polarized light through 90° or not, sitting between crossed polarizers. Where the cell rotates, light passes; where it does not, extinction. Your phone, laptop and calculator screens are all two polarizers and a light valve — and if you look at one through polarized sunglasses and tilt your head, you will watch the screen go through its own extinction at 90°.'
        ]
      }
    ],
    workedExample: {
      problem: 'Unpolarized light of intensity 800 W/m² falls on a polarizer followed by a rotatable analyzer. (a) What intensity emerges when the analyzer is aligned with the polarizer? (b) When it is set to 60°? (c) When the pair is crossed? (d) With the pair crossed at 90°, a third polarizer is inserted between them at 45° — what now emerges?',
      solution: [
        'Step 1 — principle: a polarizer halves unpolarized light; an analyzer at angle θ then passes cos²θ of what arrives.',
        'Step 2 — (a): after the polarizer: 800 × ½ = 400 W/m². Aligned analyzer (θ = 0°): cos²0° = 1, so 400 W/m².',
        'Step 3 — (b): θ = 60°: 400 × cos²60° = 400 × 0.25 = 100 W/m².',
        'Step 4 — (c): crossed (θ = 90°): 400 × cos²90° = 0 W/m² — extinction.',
        'Step 5 — (d): middle sheet at 45°: after first polarizer 400; after middle: 400 × cos²45° = 200; after crossed analyzer (now 45° away): 200 × cos²45° = 100 W/m².',
        'Answer: 400, 100, 0 and (with the middle sheet) 100 W/m² — exactly 12.5% of the original, resurrected by projection through the 45° sheet.'
      ]
    },
    keyPoints: [
      'Only transverse waves can be polarized; the possibility of polarizing light proves its transverse nature.',
      'Unpolarized light: field direction random in the transverse plane. Plane-polarized: field confined to one plane.',
      'A polarizer passes exactly <strong>50% of unpolarized</strong> light, polarized along its transmission axis.',
      'An analyzer at angle θ to the polarization plane passes cos²θ (Malus\u2019s law); at 90° the pair is crossed and transmits zero.',
      'A third polarizer at 45° between crossed polarizers transmits 12.5% of the original light — projection, not just blocking.',
      'Uses: polarizing sunglasses (glare is horizontally polarized), photography filters, LCD screens (a polarizer–valve–analyzer sandwich).'
    ],
    misconceptions: [
      { wrong: 'Polarizing sunglasses make the world darker by absorbing half of everything equally.', right: 'They reject the (mostly horizontally polarized) reflected glare almost completely while passing about half of the rest. Reflected glare is the target; the direct scene keeps its colours and much of its brightness.' },
      { wrong: 'Crossed polarizers block light because the two sheets "fight each other".', right: 'The first sheet leaves the field vertical; the second has a horizontal axis, and the vertical field has zero component along it. Nothing arrives to pass — it is pure vector projection.' },
      { wrong: 'Adding a polarizer between crossed ones can only reduce the light further.', right: 'The 45° middle sheet re-projects the polarization: ½ × ½ × ½ = 12.5% of the original intensity gets through a chain that previously transmitted nothing. Polarizers transform as well as block.' }
    ],
    checks: [
      {
        q: 'Which of these waves could be polarized?',
        options: ['Sound in air', 'A wave on a stretched string', 'A pressure pulse in water', 'A slinky wave pushed along its own length'],
        answer: 1,
        explain: 'Only transverse waves have a transverse direction to filter. The string waves sideways (polarizable); sound, pressure pulses and longitudinal slinky waves oscillate along the propagation direction and cannot be polarized.'
      },
      {
        q: 'Unpolarized light of intensity I₀ passes one polarizer. The emerging intensity is',
        options: ['I₀', 'I₀/2', 'I₀/4', 'zero'],
        answer: 1,
        explain: 'Averaged over all field directions, the component along the transmission axis carries exactly half the intensity — geometry, not material imperfection.'
      },
      {
        q: 'Two polarizers are crossed (axes 90° apart). Inserting a third polarizer at 45° between them makes the transmitted intensity',
        options: ['stay zero', 'become 12.5% of the original', 'become 50% of the original', 'become 25% of the original'],
        answer: 1,
        explain: 'Each sheet projects: ½ (first, from unpolarized) × cos²45° (middle) × cos²45° (last) = ⅛ = 12.5% of the original. The middle sheet re-prepares the polarization so the final sheet now has something to project.'
      }
    ],
    faq: [
      { q: 'Can humans see polarization?', a: 'Not reliably. Some people notice a faint yellow-blue pattern (Haidinger\u2019s brushes) in polarized blue sky light, and bees and octopuses genuinely navigate by polarization, but for us polarization is invisible without a filter.' },
      { q: 'Do two stacked polarizers at 0° pass all the light?', a: 'Half, not all — the first sheet already discarded the perpendicular component of the unpolarized input. Ideal polarizers cannot create light, only select from what arrives (real ones absorb a few percent more).' },
      { q: 'Why do LCD screens look black through polarized sunglasses at some angles?', a: 'The screen emits polarized light, and the sunglasses are a fixed analyzer. At the angle where the two polarization planes cross at 90°, extinction rules — the same physics as the crossed pair in the lab.' }
    ]
  };

  /* 8.5 — Malus's Law */
  N.content['malus-law'] = {
    intro: [
      'Polarization gave light a direction; Malus\u2019s law tells you exactly how much light survives when that direction meets a filter at an angle. The answer is the beautifully blunt <strong>I = I₀cos²θ</strong>: square of the cosine of the angle between the light\u2019s polarization plane and the polarizer\u2019s transmission axis. At 0° everything passes, at 90° nothing does, and between those the curve swoops from full to zero in a way you can now measure rather than memorize.',
      'The law is named for Étienne-Louis Malus, who in 1808 studied sunlight reflecting off the windows of the Luxembourg Palace in Paris through a calcite crystal and noticed the brightness breathing as he rotated it. The laboratory below reproduces his measurement honestly: you rotate an analyzer in 5° steps, record the transmitted fraction, plot your own data points and lay the cos²θ curve over them. If your points hug the curve, you have measured the law yourself.'
    ],
    sections: [
      {
        heading: 'Where cos² comes from: one projection',
        body: [
          'Plane-polarized light carries its electric field along one direction. The polarizer\u2019s axis points along another, at angle θ to it. Only the field component <em>along</em> the axis can drive the transmitted wave, and resolving the field vector gives that component as E₀cos θ. Now comes the step students forget: intensity is proportional to the <em>square</em> of the field amplitude. The transmitted intensity is therefore I = I₀cos²θ — the cosine gets squared because energy goes as amplitude squared, exactly as it did for waves throughout Chapter 7.',
          'The angle θ is always the angle between the polarization plane of the incoming light and the transmission axis of the sheet — not "the rotation of the dial" in the abstract. If the incoming light is itself rotated 30° and the sheet 10°, what enters the formula is the 20° between them. Angles beyond 90° need no special cases: cos²(120°) = cos²(60°), so the law automatically treats a sheet at 120° like one at 60°, which is why I–θ plots repeat every 180°.'
        ]
      },
      {
        heading: 'The checkpoint values',
        body: [
          'A handful of angles anchor the whole curve and are worth knowing cold. θ = 0°: cos²0° = 1, full transmission. θ = 30°: cos²30° = (√3/2)² = 3/4 — 75%. θ = 45°: (1/√2)² = 1/2 — 50%. θ = 60°: (1/2)² = 1/4 — 25%. θ = 90°: 0 — extinction. Notice the symmetry about 45°: tilting from 30° to 60° quarters the transmission, while the first 30° of tilt costs only a quarter. The cos² curve is gentle near alignment and merciless near perpendicular — which is why small rotations barely matter when you are aligned, and why even a couple of degrees matters when you are near extinction.',
          'These are also the audit points of a real experiment. If a student\u2019s table shows 50% at 40° or 30% at 60°, the setup — not the law — is at fault. The lab below prints the cos² prediction beside every recorded value so you can see the agreement (or hunt down the disagreement) number by number.'
        ]
      },
      {
        heading: 'Measuring the law, and fitting it',
        body: [
          'A proper verification records I/I₀ at regular angle steps, plots the points, and asks how well they follow cos²θ. Deviations have honest sources: real polarizers absorb a few percent even when aligned (less than perfect transmission at θ = 0°), leak a little when crossed (extinction ratios are large but finite), and detectors have their own drift. The standard verdict is statistical — compute the deviation of each point from the prediction, take the root-mean-square, and declare the data consistent with Malus\u2019s law if the RMS deviation is within a few percent.',
          'In the workbench below, the same machinery runs backwards as a challenge: hide the angle of a source\u2019s polarization plane, and recover it by rotating the analyzer until transmission peaks. Because transmission is maximal exactly at alignment, the dial reading at the peak <em>is</em> the unknown angle. This is not a toy problem — finding an unknown polarization this way is a routine measurement in optical labs.'
        ]
      },
      {
        heading: 'Limits of the ideal formula',
        body: [
          'I = I₀cos²θ assumes ideal sheets: perfectly transmitting along the axis, perfectly absorbing perpendicular to it, and input light that is perfectly plane-polarized. Real Polaroid passes about 80–90% along its axis and leaks perhaps one part in a thousand when crossed, so a real curve tops out below 100% and bottoms out slightly above zero. None of this changes the <em>shape</em>; it compresses it slightly, and the fit verdict in the lab reports exactly that kind of honesty.',
          'The law also presumes I₀ is the intensity <em>after</em> any previous polarizer — the "I₀" of one stage is the "I" of the previous stage. Chains are worked stage by stage: unpolarized light halves at the first sheet, then each subsequent sheet multiplies by cos² of the relative angle. That stage-by-stage bookkeeping is how the three-polarizer result (12.5% through a 45° middle sheet) was computed, and how you should compute every such chain.'
        ]
      }
    ],
    workedExample: {
      problem: 'Plane-polarized light of intensity 600 W/m² strikes an analyzer. (a) Find the transmitted intensity at θ = 30°, 45° and 60°. (b) At what angle would exactly 150 W/m² be transmitted?',
      solution: [
        'Step 1 — given: I₀ = 600 W/m², already polarized (no initial halving — that applies to unpolarized input).',
        'Step 2 — principle: I = I₀cos²θ.',
        'Step 3 — (a) at 30°: I = 600 × cos²30° = 600 × 0.75 = 450 W/m².',
        'Step 4 — at 45°: I = 600 × 0.50 = 300 W/m². At 60°: I = 600 × 0.25 = 150 W/m².',
        'Step 5 — (b): need cos²θ = 150/600 = 0.25, so cos θ = 0.5 and θ = 60° (or 120° — cos² repeats every 180°).',
        'Answer: 450, 300 and 150 W/m²; and 150 W/m² corresponds to θ = 60° — the same value, as the 60° row of the table already showed.'
      ]
    },
    keyPoints: [
      '<strong>Malus\u2019s law: I = I₀cos²θ</strong>, θ = angle between the polarization plane of the light and the transmission axis.',
      'The square appears because intensity ∝ amplitude²; the projection gives the field a single cos θ.',
      'Checkpoints: 0° → 100%, 30° → 75%, 45° → 50%, 60° → 25%, 90° → 0%.',
      'cos²θ repeats every 180° and is symmetric about 90°: θ and 180° − θ give identical transmission.',
      'Verify by measuring: record I/I₀ at regular steps and fit the cos² curve (RMS deviation of a few percent ⇒ consistent).',
      'I₀ means "intensity arriving at this sheet"; chains multiply stage by stage (and the first sheet halves unpolarized input).'
    ],
    misconceptions: [
      { wrong: 'The law is I = I₀cos θ — just the projection.', right: 'The projection applies to the field amplitude; intensity is amplitude squared, so the transmitted <em>intensity</em> carries cos²θ. At 60°, cos θ = 0.5 but the light is not halved — it is quartered.' },
      { wrong: 'At 45° the analyzer passes half the light because it is "halfway" between aligned and crossed.', right: 'It does pass half — but by cos²45° = 0.5, a coincidence of the geometry at that angle, not a general "halfway" rule. At 30° (a third of the way to 90°) the law gives 75%, not a third.' },
      { wrong: 'Malus\u2019s law applies to sunlight directly.', right: 'Sunlight is unpolarized: the first sheet it meets simply halves it, whatever the angle. cos²θ governs sheets after the light is already polarized.' }
    ],
    checks: [
      {
        q: 'Polarized light meets an analyzer at 60°. The fraction transmitted is',
        options: ['60%', '50%', '25%', '13%'],
        answer: 2,
        explain: 'I/I₀ = cos²60° = (0.5)² = 0.25 = 25%. The amplitude projects by cos 60° = 0.5 and intensity squares it.'
      },
      {
        q: 'Your data table reads 48% at 45°. The most likely explanation is',
        options: ['Malus\u2019s law is wrong at 45°', 'experimental error or non-ideal polarizers — the prediction is 50%', 'the angle should be doubled before using the law', 'the light was unpolarized'],
        answer: 1,
        explain: 'cos²45° = 0.500 exactly; a 48% reading is a 2% deviation, entirely typical of real polarizer absorption and meter noise. The law survives; the equipment apologizes.'
      },
      {
        q: 'An analyzer is rotated from θ = 80° to θ = 85°. The transmitted intensity',
        options: ['changes very little', 'falls by roughly a factor of three', 'doubles', 'increases'],
        answer: 1,
        explain: 'cos²80° = 0.030, cos²85° = 0.0076 — a drop by a factor of about four. Near extinction every degree matters; this steepness is precisely what makes polarization measurements sensitive.'
      }
    ],
    faq: [
      { q: 'Why does my real polarizer pass less than 100% at θ = 0°?', a: 'Real sheets absorb or reflect a few percent even along their axis, and the "extinction" at 90° is a large-but-finite ratio rather than zero. The cos² shape remains; the curve is just slightly compressed. Good polarizers reach 80–90% aligned transmission and leakage below 0.1%.' },
      { q: 'Can Malus\u2019s law be used with three polarizers?', a: 'Yes — apply it stage by stage. Each sheet multiplies the current intensity by cos² of the angle to the <em>previous</em> polarization direction. The crossed pair with a 45° middle sheet gives ½ × ½ × ½ = 12.5% of the original unpolarized input.' },
      { q: 'How do I find an unknown polarization angle?', a: 'Rotate the analyzer and watch the transmission: it peaks (cos²θ = 1) exactly at alignment. The dial reading at maximum transmission is the unknown angle. The lab\u2019s challenge mode is exactly this measurement.' }
    ]
  };

  /* 8.6 — Brewster's Law & the Polarizing Angle */
  N.content['brewster-law'] = {
    intro: [
      'Stand by a lake on a bright afternoon and the water turns to hammered silver — a sheet of glare so strong the fish beneath it vanish. Fishermen know the cure: polarizing sunglasses, tipped slightly, cut the glare dramatically while the rest of the world keeps its light. The glare is not just bright, it is <em>partially polarized</em>, and at one special angle of incidence it becomes <em>completely</em> polarized. That angle is the <strong>polarizing angle</strong> θ<sub>p</sub>, and Sir David Brewster (1812) found the law that fixes it: <strong>tan θ<sub>p</sub> = n</strong>, the refractive index of the reflecting surface.',
      'This topic derives Brewster\u2019s law, computes the magic angles for glass (56.3°) and water (53.1°), and explains the elegant geometry hiding inside it: at θ<sub>p</sub> the reflected and refracted rays meet at exactly 90°. The lab below sends light onto glass, water and a mystery medium, meters the polarization of the reflected ray live, and challenges you to measure a refractive index with nothing but a protractor and tan.'
    ],
    sections: [
      {
        heading: 'Reflected light is born polarized — partly',
        body: [
          'When unpolarized light strikes a surface, it splits: a reflected ray bounces off, a refracted ray enters the medium, and the split is unfair to the two polarization components. Light polarized perpendicular to the plane of incidence (the "s" component) reflects more strongly than light polarized in that plane (the "p" component). The reflected ray is therefore a mixture richer in s-polarization — partially polarized — while the refracted ray, losing disproportionately much of its s-part, emerges partially polarized the other way.',
          'The effect grows with angle of incidence. At normal incidence the two components reflect equally (no polarization), and as the angle climbs, the imbalance grows — until, at one precise angle, the p-component\u2019s reflectance falls all the way to zero. There the reflected ray contains <em>only</em> the s-component: fully plane-polarized. That angle is θ<sub>p</sub>, and the Fresnel equations (the full theory of reflection amplitudes) predict it exactly; Brewster\u2019s law is their most usable summary.'
        ]
      },
      {
        heading: 'The 90° geometry and why tan θp = n',
        body: [
          'At the polarizing angle something remarkable happens to the rays themselves: the reflected and refracted beams become perpendicular. You can see it with Snell\u2019s law plus the extinction condition: at θ<sub>p</sub> the p-reflectance vanishes, which happens exactly when θ<sub>p</sub> + θ<sub>r</sub> = 90°, where θ<sub>r</sub> is the refraction angle. Substitute θ<sub>r</sub> = 90° − θ<sub>p</sub> into Snell\u2019s law, n<sub>1</sub>sin θ<sub>p</sub> = n<sub>2</sub>sin θ<sub>r</sub> = n<sub>2</sub>cos θ<sub>p</sub>, and immediately <strong>tan θ<sub>p</sub> = n<sub>2</sub>/n<sub>1</sub></strong>. From air (n<sub>1</sub> ≈ 1), tan θ<sub>p</sub> = n of the medium.',
          'The numbers are worth carrying in your head: ordinary glass, n = 1.5, gives θ<sub>p</sub> = arctan(1.5) = 56.3°. Water, n = 1.33, gives 53.1° — which is why glare off a lake peaks when you look at the water at a shallow 53° grazing geometry, and why polarizing sunglasses, with their vertical axes, are tuned by geometry to erase it. Diamond, n = 2.42, polarizes at a steep 67.5°.'
        ]
      },
      {
        heading: 'Why the p-component refuses to reflect at θp',
        body: [
          'A hand-waving but memorable picture: the light that enters the glass drives the electrons in it, and those oscillating electrons radiate the reflected wave. At the Brewster angle, the refracted ray and its electric oscillations point exactly along the single direction in which an oscillating charge cannot radiate — its own line of oscillation, which is parallel to the reflected ray\u2019s path. The p-polarized oscillations have nothing to give in the reflection direction, so the reflected ray carries no p-light at all.',
          'Whether or not you keep that picture, the geometry it encodes is exact: reflected ⊥ refracted at θ<sub>p</sub>, and the p-reflectance is zero. In the lab below, the "angle between reflected and refracted" meter reads 90.0° precisely when the polarization meter reads 100% — two independent signatures of the same condition, which is a satisfying cross-check that the model is honest.'
        ]
      },
      {
        heading: 'Using it: glare, photography, and measuring n',
        body: [
          'Brewster\u2019s law is a working tool. Polarizing sunglasses assume glare reflected near 53° from horizontal surfaces — water, roads, car bonnets — is largely s-polarized (horizontal), and block exactly that. Photographers rotate a polarizer to kill window reflections and see the fish, or to darken a sky whose scattered blue light is partially polarized. And because θ<sub>p</sub> depends only on n, measuring it <em>is</em> measuring the refractive index: find the angle where the reflected ray fully polarizes and compute n = tan θ<sub>p</sub>. The lab\u2019s mystery-medium challenge runs precisely this experiment.',
          'One honest caveat: n depends slightly on wavelength (dispersion), so θ<sub>p</sub> for red light differs by a fraction of a degree from θ<sub>p</sub> for blue. For white light the reflected beam is fully polarized only wavelength by wavelength; the residual is small but real, which is why the lab — like nature — lets you pick a wavelength and keeps its claims per-colour.'
        ]
      }
    ],
    workedExample: {
      problem: '(a) Find the polarizing angle for glass of refractive index 1.50. (b) Verify with Snell\u2019s law that the reflected and refracted rays are perpendicular there. (c) A mystery liquid polarizes reflected light fully at 53.1° — what is its refractive index?',
      solution: [
        'Step 1 — principle (a): Brewster\u2019s law, tan θ<sub>p</sub> = n (from air).',
        'Step 2 — substitution (a): θ<sub>p</sub> = arctan(1.50) = 56.31°.',
        'Step 3 — check (b): Snell: sin θ<sub>r</sub> = sin 56.31°/1.50 = 0.8321/1.50 = 0.5547, so θ<sub>r</sub> = 33.69°. Then θ<sub>p</sub> + θ<sub>r</sub> = 56.31° + 33.69° = 90.00° — perpendicular, as required.',
        'Step 4 — (c): n = tan 53.1° = 1.33 — the liquid behaves like water.',
        'Answer: θ<sub>p</sub> = 56.3° for the glass, confirmed by the 90° geometry; the mystery liquid has n = 1.33 (water).'
      ]
    },
    keyPoints: [
      'Reflected light is partially polarized (s-rich); refracted light is partially polarized the other way (p-rich).',
      'At the <strong>polarizing angle</strong> θ<sub>p</sub> the reflected ray is <em>fully</em> plane-polarized (p-reflectance = 0).',
      '<strong>Brewster\u2019s law: tan θ<sub>p</sub> = n<sub>2</sub>/n<sub>1</sub></strong> (from air: tan θ<sub>p</sub> = n).',
      'At θ<sub>p</sub> the reflected and refracted rays are exactly 90° apart — the geometric heart of the law.',
      'Glass n = 1.5 → 56.3°; water n = 1.33 → 53.1°; diamond n = 2.42 → 67.5°.',
      'Measuring θ<sub>p</sub> is measuring n: the lab\u2019s mystery-medium challenge is a refractometer built from a protractor and tan.'
    ],
    misconceptions: [
      { wrong: 'Brewster\u2019s angle is the angle of maximum reflection.', right: 'Reflectance actually keeps rising toward grazing incidence. θ<sub>p</sub> is the angle of maximum <em>polarization</em> of the reflected ray — where the p-component reflects zero, not where total reflection peaks.' },
      { wrong: 'The refracted ray disappears at θ<sub>p</sub>.', right: 'Nearly all the p-light is <em>transmitted</em> (that is where it goes instead of reflecting), and most of the s-light transmits too. The refracted beam is at its most p-polarized — and perfectly alive.' },
      { wrong: 'At Brewster\u2019s angle the reflected ray is polarized parallel to the surface because of the metal coating.', right: 'No coating is involved. For dielectrics like glass and water, the reflected ray at θ<sub>p</sub> is polarized perpendicular to the plane of incidence — horizontal for a horizontal surface, which is exactly the glare sunglasses block.' }
    ],
    checks: [
      {
        q: 'The polarizing angle for a medium with n = 1.33 is about',
        options: ['33.7°', '45.0°', '53.1°', '56.3°'],
        answer: 2,
        explain: 'θ<sub>p</sub> = arctan(1.33) = 53.1°. (56.3° belongs to n = 1.5, and 33.7° is the refraction angle that partners with 56.3°.)'
      },
      {
        q: 'At the polarizing angle, the angle between the reflected and refracted rays is',
        options: ['45°', '90°', '180°', 'equal to θ<sub>p</sub>'],
        answer: 1,
        explain: 'θ<sub>p</sub> + θ<sub>r</sub> = 90° is the condition whose substitution into Snell\u2019s law yields tan θ<sub>p</sub> = n. The lab\u2019s angle meter reads 90.0° exactly at the polarization peak.'
      },
      {
        q: 'Polarizing sunglasses block lake glare because',
        options: ['the lake reflects only blue light', 'reflected glare near 53° is largely horizontally polarized, and the lenses\u2019 vertical axes reject it', 'the lenses are crossed with each other', 'Brewster\u2019s law makes all reflection disappear at 53°'],
        answer: 1,
        explain: 'Near the polarizing angle the reflected light is almost fully s-polarized (horizontal for a horizontal surface). Lenses with vertical transmission axes pass cos²90° = 0 of it, while the mostly unpolarized scene survives at about half brightness.'
      }
    ],
    faq: [
      { q: 'Does Brewster polarization work for metals?', a: 'Not cleanly. Metals reflect both components strongly with phase shifts, so the reflected light never becomes fully polarized at a single angle. Brewster\u2019s law belongs to transparent dielectrics like glass, water and plastics.' },
      { q: 'Why does the transmitted ray not become fully polarized too?', a: 'At θ<sub>p</sub> the refracted light loses only its small reflected s-fraction — it is enriched in p but never purely p. Stacking many plates at Brewster\u2019s angle (a "pile of plates") polishes it toward full polarization, one partial reflection at a time.' },
      { q: 'Is the polarizing angle the same for red and blue light?', a: 'Almost — n varies slightly with wavelength (dispersion), so θ<sub>p</sub> shifts by a fraction of a degree across the visible spectrum. The lab works one wavelength at a time, which is the honest way to state the law.' }
    ]
  };

  /* 8.7 — Gravitational Waves: Production & Sources */
  N.content['gravitational-waves'] = {
    intro: [
      'Drop a stone in a pond and ripples race outward, carrying the news of the splash. Accelerate a mass, said Einstein\u2019s general relativity, and something similar happens to <em>space itself</em>: ripples in the geometry of spacetime that travel at the speed of light, stretching and squeezing distances as they pass. These are <strong>gravitational waves</strong>, predicted in 1916 and stubbornly undetectable for a century — until 2015, when the LIGO observatories caught the shudder of two black holes colliding a billion light-years away.',
      'One honesty rule governs everything in this topic: the simulation you will use is a <strong>model</strong>, not a measurement. It computes the orbit of two idealized compact objects from Newtonian gravity plus a leading-order general-relativistic energy loss, and it draws the consequences — a shrinking orbit, a rising frequency, a growing amplitude, the famous "chirp". Real spacetime is not being measured here; real detections are made by LIGO, Virgo and KAGRA, kilometre-scale laser interferometers described in the next topic. The model exists so you can see, with your own eyes, why orbiting dead stars radiate.'
    ],
    sections: [
      {
        heading: 'What radiates, and why almost nothing does',
        body: [
          'In electromagnetism, any accelerating charge radiates waves. Gravity\u2019s version is pickier. Mass is always positive, so there is no "mass dipole" to oscillate the way charge does; the leading gravitational radiation is <strong>quadrupole</strong> — it needs a mass distribution whose shape is accelerating asymmetrically, a system that would look different in a mirror and keeps changing. A perfectly spherical star pulsing in and out radiates nothing. A spinning perfect disc radiates nothing. Two stars circling each other radiate powerfully, because their quadrupole moment sweeps around twice per orbit.',
          'Even "powerfully" needs perspective: the radiated power of the Earth–Sun system is about 200 watts, a dim light bulb\u2019s worth of gravitational radiation from an entire planetary system. To radiate loudly, nature needs enormous masses moving at huge speeds — which means compact corpses: neutron stars and black holes in the final minutes of a death spiral.'
        ]
      },
      {
        heading: 'The binary inspiral and the chirp',
        body: [
          'Take two compact objects in a circular orbit. Newton\u2019s Kepler law sets the orbital frequency: f<sub>orbit</sub> = (1/2π)√(GM<sub>total</sub>/r³), with r the separation and M the total mass. The quadrupole radiation they emit is strongest at <em>twice</em> the orbital frequency — every half-orbit the mass arrangement repeats — so the dominant gravitational wave leaves at <strong>f<sub>GW</sub> = 2f<sub>orbit</sub></strong>. A model check: two objects totalling 2.0 × 10³⁰ kg at r = 1000 km give f<sub>orbit</sub> ≈ 1.84 Hz and f<sub>GW</sub> ≈ 3.68 Hz.',
          'The wave carries energy away, and the orbit must pay. Losing energy, the pair spirals closer; closer means faster (Kepler again), so the frequency rises; faster and tighter means a more violently changing quadrupole, so the amplitude grows. The result is the <strong>chirp</strong> — a wave that sweeps upward in both pitch and volume, ending abruptly at merger. In the leading-order equations (Peters, 1964), the separation obeys dr/dt = −(64/5)G³m₁m₂M/(c⁵r³), whose solution is r(t) = r₀(1 − t/t<sub>merge</sub>)<sup>1/4</sup>: slow decay for most of the life, then a catastrophic final plunge.'
        ]
      },
      {
        heading: 'How strong is a gravitational wave? The strain',
        body: [
          'Gravititational waves are measured by <strong>strain</strong>, h = (change in length)/(length). A passing wave alternately stretches one direction and squeezes the perpendicular one by this fractional amount. The numbers are humbling: even the colossal merger GW150914 — 36 and 29 solar masses becoming one 62-solar-mass black hole — produced a peak strain of about 10⁻²¹ by the time it reached Earth. A 4 km detector arm stretched and squeezed by a few parts in 10²¹: about two thousandths of a proton diameter.',
          'The amplitude scales with a combination of the masses called the <strong>chirp mass</strong>, 𝓜 = (m₁m₂)<sup>3/5</sup>/(m₁+m₂)<sup>1/5</sup>, and with frequency as f<sup>2/3</sup>, falling off as 1/distance. The lab exposes these dependencies honestly: heavier systems chirp louder, and everything fades with distance. When you change the sliders, you are exploring a formula, not tuning reality.'
        ]
      },
      {
        heading: 'What is real, and what the model cannot do',
        body: [
          'The historical chain is worth knowing. Indirect proof came first: the Hulse–Taylor binary pulsar (discovered 1974) loses orbital energy at exactly the rate general relativity\u2019s gravitational radiation predicts, work that earned the 1993 Nobel Prize. Direct detection waited until 14 September 2015, when LIGO\u2019s two 4 km interferometers (in Hanford and Livingston, USA) recorded the merger of two black holes about 1.3 billion light-years away — announced in February 2016. Virgo (Italy) joined in 2017, and KAGRA (Japan) after that; together they now catch dozens of events per year, from black-hole mergers to the neutron-star collision GW170817, which was also seen by ordinary telescopes.',
          'The simulation stops where honest physics does. The model integrates the slow-inspiral equations until the objects touch the merger scale, then halts — the final orbits and the merger itself require full numerical relativity, supercomputer solutions of Einstein\u2019s equations that took decades to master. Nothing in this chapter involves string theory or any other unproven framework; every claim here stands on general relativity and its tested predictions.'
        ]
      }
    ],
    workedExample: {
      problem: 'A model binary consists of two compact objects with total mass M = 2.0 × 10³⁰ kg in a circular orbit of separation r = 1.0 × 10⁶ m (1000 km). (a) Find the orbital frequency. (b) Find the gravitational-wave frequency. (Take G = 6.674 × 10⁻¹¹ N·m²/kg².)',
      solution: [
        'Step 1 — given: M = 2.0 × 10³⁰ kg, r = 1.0 × 10⁶ m.',
        'Step 2 — principle: Kepler for circular orbits, f<sub>orbit</sub> = (1/2π)√(GM/r³).',
        'Step 3 — substitution: GM = 6.674 × 10⁻¹¹ × 2.0 × 10³⁰ = 1.335 × 10²⁰ m³/s². r³ = 1.0 × 10¹⁸ m³.',
        'Step 4 — ratio and root: GM/r³ = 133.5 s⁻²; √133.5 = 11.55 rad/s.',
        'Step 5 — orbital frequency: f<sub>orbit</sub> = 11.55/(2π) = 1.84 Hz.',
        'Step 6 — GW frequency: f<sub>GW</sub> = 2f<sub>orbit</sub> = 3.68 Hz (the dominant quadrupole mode radiates at twice the orbital rate).',
        'Answer: f<sub>orbit</sub> ≈ 1.84 Hz, f<sub>GW</sub> ≈ 3.68 Hz — a slow, deep rumble; real LIGO detections catch the same physics in its final act, after the orbit has shrunk a hundredfold and the frequency has climbed to hundreds of hertz.'
      ]
    },
    keyPoints: [
      'Gravitational waves are ripples in spacetime geometry, predicted by general relativity (1916), travelling at light speed.',
      'Radiation is quadrupole: only asymmetrically accelerating mass systems radiate (a binary yes; a pulsing sphere no).',
      'For a circular binary, the dominant wave frequency is <strong>f<sub>GW</sub> = 2f<sub>orbit</sub></strong>, with f<sub>orbit</sub> = (1/2π)√(GM/r³).',
      'Energy loss shrinks the orbit (Peters: dr/dt ∝ −1/r³), so frequency and amplitude rise together — the chirp — ending at merger.',
      'Strain h = ΔL/L; real astrophysical events arrive at ~10⁻²¹, measured by LIGO, Virgo and KAGRA — not by any simulation.',
      'Honesty first: the lab is a leading-order model; merger itself needs numerical relativity, and nothing here rests on unproven speculation.'
    ],
    misconceptions: [
      { wrong: 'Gravitational waves are like sound waves travelling through space.', right: 'Sound is a pressure wave in a material medium. A gravitational wave is an oscillation of spacetime geometry itself — distances genuinely change as it passes. It needs no medium and is not "vibrating the vacuum like air".' },
      { wrong: 'The simulation shows a real detection.', right: 'It shows a computed model of idealized physics. The real detections — beginning with GW150914 in 2015 — were made by the LIGO and Virgo observatories from data a million times subtler than anything drawable.' },
      { wrong: 'Any two orbiting bodies will eventually collide because of gravitational waves.', right: 'On paper yes, but the timescales are absurd for ordinary systems: Earth\u2019s spiral into the Sun by gravitational radiation alone would take about 10¹³ years — a thousand times the current age of the universe. Only compact, massive, tight binaries chirp within the age of the universe.' },
      { wrong: 'Gravitational-wave discoveries confirm string theory.', right: 'They confirm general relativity, a theory from 1915 with a century of independent tests. String theory remains unproven and made no prediction these detections tested.' }
    ],
    checks: [
      {
        q: 'Why is the dominant gravitational-wave frequency of a circular binary twice its orbital frequency?',
        options: ['Because the wave travels twice as fast as light', 'The mass quadrupole pattern repeats every half-orbit, so the radiation peaks at 2f<sub>orbit</sub>', 'Because there are two objects', 'Because energy is radiated in pairs of waves'],
        answer: 1,
        explain: 'After half an orbit the two bodies have merely swapped places — the quadrupole (shape) pattern is back to its starting value. The source pattern repeats twice per orbit, and the radiation follows suit: f<sub>GW</sub> = 2f<sub>orbit</sub>.'
      },
      {
        q: 'As a binary loses energy to gravitational waves, its separation shrinks. What happens to the orbital frequency?',
        options: ['It falls, because energy is being lost', 'It stays constant', 'It rises, because Kepler\u2019s law gives f ∝ r<sup>−3/2</sup>', 'It rises linearly with the mass'],
        answer: 2,
        explain: 'Tighter orbit ⇒ faster motion: f<sub>orbit</sub> ∝ r<sup>−3/2</sup>. The frequency climb, with the growing amplitude, is the chirp the model displays.'
      },
      {
        q: 'Which statement about the inspiral lab is honest?',
        options: ['It records real spacetime strain', 'It is a leading-order physical model; real detections come from LIGO/Virgo/KAGRA', 'It solves the full merger with numerical relativity', 'It proves string theory\u2019s extra dimensions'],
        answer: 1,
        explain: 'The lab computes Kepler orbits plus leading-order radiation reaction and stops at the merger scale. The final orbits need numerical relativity, and real detections belong to the interferometer observatories — the model never claims to be a measurement.'
      }
    ],
    faq: [
      { q: 'Do gravitational waves affect us as they pass?', a: 'They pass through you constantly, but a strain of 10⁻²¹ changes your height by about 10⁻²¹ of itself — far below anything biological or mechanical. Only purpose-built kilometre interferometers with laser amplification can register them at all.' },
      { q: 'What does a gravitational wave sound like when converted to audio?', a: 'For the final moments of a merger, the chirp rises from tens of hertz to a few hundred — audibly like a bird\u2019s whistle sweeping upward. LIGO scientists routinely play these audio renderings of their detector data.' },
      { q: 'Where do the waves\u2019 energy go?', a: 'Into the waves themselves, then spread over an ever-growing sphere — by the time they reach us, essentially every joule has been diluted across a billion light-years, leaving the 10⁻²¹ strain that LIGO measures. In GW150914 about three solar masses of energy left as gravitational radiation.' }
    ]
  };

  /* 8.8 — Detecting Gravitational Waves: Interferometry */
  N.content['gw-detection'] = {
    intro: [
      'A wave that changes the length of everything it passes through presents a delicious problem: what ruler do you measure it with? The answer is light itself. A gravitational wave that stretches one direction while squeezing the perpendicular one will stretch one arm of a precision interferometer while relaxing the other — and interference, the physics you mastered at the start of this chapter, converts that tiny difference of length into a shift of fringes. That is the entire strategy of LIGO and Virgo: kilometres of laser light, folded and folded again, used as a ruler for spacetime itself.',
      'Again the honesty rule: the experiment below is a <strong>scaled model of a Michelson interferometer</strong> — a real bench-top instrument, but not a real gravitational-wave detector. It lets you inject a strain, watch the (hugely magnified) mirror motion and the fringe shift, and see a noise floor bury or reveal the signal. The numbers it computes are the true ones; the drawing needs a gain of about a trillion to make 10⁻²¹ visible at all — and understanding <em>why</em> is the whole point.'
    ],
    sections: [
      {
        heading: 'Strain: the number everything reduces to',
        body: [
          'A gravitational wave is described by its <strong>strain</strong> h — fractional length change. If a wave with h = 10⁻²¹ passes along a 4 km arm, that arm\u2019s length changes by ΔL = hL/2 = 2 × 10⁻¹⁸ m per arm (one arm lengthens while the perpendicular one shortens, so the <em>differential</em> change between arms is hL). Two trillionths of a nanometre. A proton is about four hundred times wider. No ruler or microscope can see that — an interferometer instead makes light <em>interfere</em> with itself and counts the phase.',
          'This is the deep continuity of the chapter: the fringe conditions d sin θ = mλ of Topic 8.2 and the phase sensitivity of the Michelson are the same physics. A change of half a wavelength in round-trip path difference swings a detector from bright to dark. The question is only how small a path change you can register before noise swamps it.'
        ]
      },
      {
        heading: 'The Michelson heart of LIGO',
        body: [
          'A Michelson interferometer splits a laser beam at a 45° beam splitter: half goes along the x-arm to a mirror, half along the y-arm to another mirror; both return, recombine, and fall on a photodetector. If the round-trip paths differ by a whole number of wavelengths, the beams arrive in step and the detector is bright; half a wavelength of difference makes them cancel and it goes dark. LIGO\u2019s arms are this layout scaled up: 4 km each (Virgo: 3 km), in vacuum tubes, with suspended mirrors.',
          'The gravitational wave does the rest. It stretches one arm while squeezing the other, alternating with the wave\u2019s frequency, and the photodetector output flickers in sympathy — a trace of light versus time that, for a passing chirp, draws the chirp. The detector model below reproduces exactly this chain: strain → arm-length change → path difference → phase → brightness, with every number on screen computed from the real formulas.'
        ]
      },
      {
        heading: 'Why a plain Michelson is not enough',
        body: [
          'Run the honest arithmetic for the real thing. A strain of 10⁻²¹ on a 4 km arm moves each mirror by ΔL = hL/2 = 2 × 10⁻¹⁸ m. The round-trip path difference changes by 4ΔL = 8 × 10⁻¹⁸ m. LIGO\u2019s laser has λ = 1064 nm ≈ 1.06 × 10⁻⁶ m, so the fringe pattern shifts by 8 × 10⁻¹⁸/1.06 × 10⁻⁶ ≈ 7.5 × 10⁻¹² of one fringe — one part in a hundred billion. A single-pass Michelson has no hope. LIGO\u2019s response: make the light bounce. Each arm is a resonant <strong>Fabry–Pérot cavity</strong> in which the beam reflects hundreds of times, multiplying the effective path by ~300; <strong>power recycling</strong> builds up the laser power (up to ~200 kW circulating) to beat photon-counting (shot) noise; ',
          'Then the world must be silenced: ground vibrations a million times larger than the signal are damped by multi-stage pendulum suspensions and isolation platforms; thermal jitters of the mirrors are tamed by fiber suspensions and cryogenics (KAGRA runs at 20 K); the arms are pumped to a vacuum emptier than near-Earth space. What remains is a detector sensitive to strains around 10⁻²³ in each hertz of bandwidth — the regime where black-hole chirps live.'
        ]
      },
      {
        heading: 'Noise, coincidence, and the first detection',
        body: [
          'Every detector output is signal plus noise — seismic rumble below ~10 Hz, thermal noise in the middle band, shot noise at high frequency. The lab\u2019s noise-floor slider makes the point with your own eyes: bury the signal and the photodetector trace is indistinguishable from silence; raise the strain (or lower the noise) and the sinusoid of the passing wave climbs out of the fuzz. This is why "sensitivity is everything": improving a gravitational-wave detector means almost nothing except lowering the noise floor, one decade at a time.',
          'The confirmation machinery is as impressive as the instruments. A real event must appear in two detectors thousands of kilometres apart within milliseconds (a coincidence that local vibrations cannot fake), with matching waveforms; Virgo\u2019s third arm adds sky localization. On 14 September 2015 this machinery fired for the first time — GW150914, two black holes of 36 and 29 solar masses merging 1.3 billion light-years away, peak strain ~10⁻²¹, three solar masses radiated as pure gravitational waves in a fifth of a second. The 2017 Nobel Prize went to Rainer Weiss, Barry Barish and Kip Thorne; since then the observatories have logged dozens of mergers, including GW170817,\u2019s the neutron-star collision that was also seen by ordinary telescopes.'
        ]
      }
    ],
    workedExample: {
      problem: 'A gravitational wave of strain h = 1.0 × 10⁻²¹ passes through a detector with 4.0 km arms and a 1064 nm laser. (a) By how much does each arm change length? (b) By how much does the round-trip path difference change? (c) What fraction of one interference fringe does that represent?',
      solution: [
        'Step 1 — given: h = 1.0 × 10⁻²¹, L = 4.0 × 10³ m, λ = 1.064 × 10⁻⁶ m.',
        'Step 2 — principle: one arm stretches by ΔL = hL/2 while the other shrinks by the same amount.',
        'Step 3 — substitution (a): ΔL = (1.0 × 10⁻²¹ × 4.0 × 10³)/2 = 2.0 × 10⁻¹⁸ m per arm.',
        'Step 4 — (b): the round trips differ by 2(L + ΔL) − 2(L − ΔL) = 4ΔL = 8.0 × 10⁻¹⁸ m.',
        'Step 5 — (c): fringe fraction = 4ΔL/λ = 8.0 × 10⁻¹⁸/1.064 × 10⁻⁶ = 7.5 × 10⁻¹² of one fringe.',
        'Answer: 2 × 10⁻¹⁸ m per arm, 8 × 10⁻¹⁸ m of path difference, ~7.5 parts in 10¹² of a fringe — about 1/400 of a proton diameter of motion, which is why LIGO multiplies the path with resonant cavities and fights every noise source to the floor.'
      ]
    },
    keyPoints: [
      '<strong>Strain h = ΔL/L</strong>; a wave of h = 10⁻²¹ changes a 4 km arm by hL/2 = 2 × 10⁻¹⁸ m per arm.',
      'A Michelson interferometer converts arm-length difference into a phase/brightness change: the fringe-shift physics of Topics 8.1–8.3 at work.',
      'Round-trip path difference changes by 4ΔL; the fringe fraction is 4ΔL/λ ≈ 7.5 × 10⁻¹² for the real LIGO numbers.',
      'LIGO/Virgo/KAGRA: 4 km (LIGO) / 3 km (Virgo) arms, 1064 nm laser, Fabry–Pérot cavities (~300 passes), power recycling, suspended mirrors, ultra-high vacuum.',
      'Sensitivity is everything: the battle is against seismic, thermal and shot noise; detectability means h ≥ noise floor.',
      'GW150914 (14 Sept 2015): first direct detection; two-detector coincidence, matched templates; Nobel Prize 2017. The lab is a model — the observatories are real.'
    ],
    misconceptions: [
      { wrong: 'LIGO detects gravitational waves by feeling the ground shake.', right: 'It detects them by light: the wave changes the relative arm lengths, and interference converts that to a photodetector signal. Ground shaking is the enemy — the mirrors are isolated from it by orders of magnitude precisely so the optics, not the ground, respond to the wave.' },
      { wrong: 'A strain of 10⁻²¹ is small, but modern electronics amplify tiny voltages easily.', right: 'The challenge is not amplification but noise: seismic, thermal and quantum fluctuations all dwarf the signal. Amplifying the output amplifies the noise with it — only physics (cavities, recycling, isolation) lowers the floor.' },
      { wrong: 'The detector simulation is a miniature LIGO.', right: 'It is a scaled model of the optical principle with honest formulas and a displayed gain of ~10¹² in the drawing. A real LIGO detector is 4 km per arm with resonant cavities; no bench-top instrument can reach 10⁻²¹.' }
    ],
    checks: [
      {
        q: 'A strain h = 10⁻²¹ passes a detector with L = 4 km. The change in each arm\u2019s length is about',
        options: ['4 × 10⁻¹⁸ m', '2 × 10⁻¹⁸ m', '2 × 10⁻²¹ m', '1 × 10⁻¹⁵ m'],
        answer: 1,
        explain: 'ΔL = hL/2 = (10⁻²¹ × 4 × 10³ m)/2 = 2 × 10⁻¹⁸ m. (The differential change between the two arms is twice this, hL.)'
      },
      {
        q: 'Why do LIGO\u2019s arms use Fabry–Pérot cavities?',
        options: ['To make the laser greener', 'To multiply the effective path length so a 10⁻²¹ strain produces a measurable phase change', 'To cool the mirrors', 'To block seismic waves'],
        answer: 1,
        explain: 'A single pass gives ~10⁻¹² of a fringe. Hundreds of reflections stretch the light\u2019s dwell time in each arm, multiplying the phase response by ~300 — one of several tricks that make the impossible measurement routine.'
      },
      {
        q: 'The noise-floor slider in the lab buries the signal. What does that model about real detectors?',
        options: ['That lasers flicker randomly', 'That a signal is only detectable when it rises above the noise floor — the entire meaning of sensitivity', 'That the mirrors melt', 'That gravitational waves stop near noise'],
        answer: 1,
        explain: 'Detector output is always signal + noise. The observation that matters is h comparable to or above the strain noise floor — which is why LIGO\u2019s history is a history of noise reduction.'
      }
    ],
    faq: [
      { q: 'Could a gravitational wave destroy or hurt anything?', a: 'No realistic one. To produce harmful strains a source would have to be catastrophically close — and the universe\u2019s violent mergers are far away. Even the strongest passing waves change lengths by parts in 10²¹; you are being stretched by them right now, by less than a proton\u2019s width.' },
      { q: 'Why two detectors far apart?', a: 'Coincidence. A real gravitational wave crosses both detectors within milliseconds (light travel time between them), while a local disturbance — a truck, a lightning strike — hits only one. Two detectors make a fake signal vastly harder; three or more also point back to the source\u2019s sky position.' },
      { q: 'What is the model in the lab actually computing?', a: 'The exact interferometer relations: ΔL = hL/2 per arm, round-trip difference 4ΔL, fringe shift 4ΔL/λ, and a photodetector brightness from the interference formula. Only the drawing is magnified (~10¹² gain, shown honestly) — the readouts are the true numbers.' }
    ]
  };
})(window.NERDLYY = window.NERDLYY || {});
