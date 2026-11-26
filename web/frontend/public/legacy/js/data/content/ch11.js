/* Nerdlyy lesson content — Chapter 11: Special Theory of Relativity */
(function (N) {
  'use strict';
  N.content = N.content || {};

  /* 11.1 — Inertial Frames & the Postulates of Relativity */
  N.content['frames-postulates'] = {
    intro: [
      'Sit in a smoothly flying aeroplane with the window shades down and nothing inside the cabin tells you that you are moving at 250 m/s. Coffee pours straight down, a dropped pen falls vertically, a ball thrown to a friend behaves exactly as it did at the airport. This experience, going back to Galileo, is the <strong>principle of relativity</strong>: no experiment performed entirely inside a uniformly moving frame can detect that frame\u2019s absolute speed. There is no wind of motion and no instrument that can point along the Earth\u2019s travel through space.',
      'By the end of the nineteenth century this comfortable idea collided with a new and very stubborn fact: Maxwell\u2019s theory of electromagnetism predicts that light travels at exactly c = 299,792,458 m/s \u2014 with no mention of who is measuring. If speeds simply add, a runner chasing a light beam should see it slow down, the way an overtaken car seems to crawl past. In 1887 Michelson and Morley built the most sensitive speed-measuring device of their age to catch exactly that effect, and found <em>nothing</em>: the Earth\u2019s 30 km/s orbital motion produced no shift in light\u2019s speed in any direction. Einstein\u2019s 1905 masterstroke was to stop treating this as a puzzle and treat it as a postulate.'
    ],
    sections: [
      {
        heading: 'Inertial frames and Galilean velocity addition',
        body: [
          'An <strong>inertial frame</strong> is any reference frame in which a free object moves in a straight line at constant speed \u2014 a frame that is not accelerating or rotating. The cabin of a cruising aircraft is (nearly) inertial; a braking bus is not, because passengers lurch forward with no force pushing them. A train travelling at constant velocity v along a straight track defines an excellent inertial frame, and so does the embankment beside it. Neither frame is privileged: both are equally valid laboratories.',
          'Before 1905, converting between such frames was assumed to be trivial. If a passenger throws a ball forward at u\u2032 = 5 m/s inside a train rolling at v = 20 m/s, the ground sees the ball at u = u\u2032 + v = 25 m/s. In general the Galilean rule says velocities add: u = u\u2032 + v, and conversely the train measures u\u2032 = u \u2212 v. For every ball, river boat and cannon ever measured this worked, because nothing anyone had thrown moved anywhere near light speed.'
        ]
      },
      {
        heading: 'The two postulates',
        body: [
          'Einstein built all of special relativity on just two statements. <strong>Postulate 1 (relativity):</strong> the laws of physics are identical in every inertial frame. <strong>Postulate 2 (light-speed invariance):</strong> light travels through empty space at c = 299,792,458 m/s in every inertial frame, regardless of the motion of the source or the observer. The second postulate is the radical one. It says that if you chase a light beam at 0.9c, you will still measure the beam receding from you at exactly c \u2014 not 0.1c.',
          'Taken together, the two postulates are incompatible with Galilean addition. If light moved at c relative to the train and the train moved at v relative to the ground, Galileo demands c + v on the ground, while postulate 2 demands exactly c. Both cannot hold. Einstein\u2019s conclusion was surgical: the addition rule must break, and with it our untutored beliefs about space and time. The correct replacement, u = (u\u2032 + v)/(1 + u\u2032v/c\u00b2), arrives with the spacetime topic; it agrees with Galileo whenever both speeds are far below c \u2014 which is why nobody noticed the error before.'
        ]
      },
      {
        heading: 'The Michelson\u2013Morley null result',
        body: [
          'The Michelson\u2013Morley experiment split a light beam along two perpendicular arms, reflected it back and recombined it into an interference pattern sensitive to sub-wavelength differences between the two round trips. If light travelled through a medium \u2014 the \u201cluminiferous ether\u201d \u2014 at speed c only relative to that medium, then the Earth\u2019s orbital motion of about 30 km/s would make the arms\u2019 round-trip times differ as the apparatus rotated, shifting the fringes. The predicted shift was readily detectable.',
          'No shift was found \u2014 not in 1887, not in any season or orientation. Light\u2019s two-way speed was the same in every direction regardless of the Earth\u2019s motion. Ether-dragging and contraction patches were proposed to save the ether, but Einstein\u2019s reading was cleaner: no ether, no preferred frame, no detectable absolute motion. The null result became the historical seed of postulate 2, though Einstein later said he was guided more by the symmetry of Maxwell\u2019s equations than by the experiment itself.'
        ]
      },
      {
        heading: 'Why nobody notices at everyday speeds',
        body: [
          'A jet at v = 250 m/s moves at only 8.3 \u00d7 10<sup>\u22127</sup> of c. The relativistic correction factor \u03b3 = 1/\u221a(1 \u2212 v\u00b2/c\u00b2) differs from 1 by just 3.5 \u00d7 10<sup>\u221213</sup> there. No stopwatch, ruler or vehicle ever built by hand can detect that. This is why Galilean intuition is not wrong so much as it is a superb approximation: the true (Einstein) velocity addition u = (u\u2032 + v)/(1 + u\u2032v/c\u00b2) reduces to u\u2032 + v to one part in 10<sup>16</sup> when u\u2032 and v are hundreds of metres per second.',
          'The corrections only climb out of the noise when speeds become an appreciable fraction of c \u2014 which is why they were discovered by interferometers and later confirmed by cosmic rays, particle accelerators and atomic clocks rather than by trains and cricket balls. Throughout this chapter, treat v/c (\u03b2) as the small number that matters: relativity is the physics of what happens when \u03b2 is no longer negligible.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rocket moves past the Earth at v = 0.5c and fires a probe forward at u-prime = 0.8c relative to the rocket. (a) What probe speed does Galilean addition predict, and why is it unacceptable? (b) What speed does the Einstein rule u = (u-prime + v)/(1 + u-prime v / c-squared) give?',
      solution: [
        'Step 1 — given: u\u2032 = 0.8c (probe relative to rocket), v = 0.5c (rocket relative to Earth).',
        'Step 2 — Galilean attempt: u = u\u2032 + v = 0.8c + 0.5c = 1.3c. Unacceptable: postulate 2 (and every experiment ever performed) forbids any object or signal exceeding c.',
        'Step 3 — principle: Einstein velocity addition u = (u\u2032 + v)/(1 + u\u2032v/c\u00b2), which never exceeds c for inputs below c.',
        'Step 4 — substitution: u = (0.8c + 0.5c)/(1 + (0.8)(0.5)) = 1.3c/1.4 = 0.9286c.',
        'Step 5 — sanity checks: with u\u2032 = 0.01c the same formula gives (0.51c)/(1.005) \u2248 0.5075c, close to the Galilean 0.51c, as everyday experience demands. And if the \u201cprobe\u201d is a light beam (u\u2032 = c): u = (c + 0.5c)/(1 + 0.5) = c exactly \u2014 the postulate survives its own formula.',
        'Answer: Galilean 1.3c (forbidden); correct answer 0.929c \u2014 faster than the rocket, but still below c.'
      ]
    },
    keyPoints: [
      'An <strong>inertial frame</strong> is non-accelerating and non-rotating; free objects move in straight lines at constant speed within it.',
      '<strong>Postulate 1:</strong> the laws of physics are the same in every inertial frame \u2014 no experiment can reveal absolute uniform motion.',
      '<strong>Postulate 2:</strong> light in vacuum travels at c = 299,792,458 m/s in <em>every</em> inertial frame, whatever the source\u2019s or observer\u2019s motion.',
      'Galilean addition u = u\u2032 + v (equivalently u\u2032 = u \u2212 v) works only when speeds are tiny compared with c.',
      'The Michelson\u2013Morley interferometer found no change in light\u2019s speed with the Earth\u2019s motion \u2014 the null result that pushed physics toward postulate 2.',
      'At everyday speeds (250 m/s jet) the correction factor \u03b3 differs from 1 by \u2248 3 \u00d7 10<sup>\u221213</sup> \u2014 relativity is invisible to human senses but exact.'
    ],
    misconceptions: [
      { wrong: 'The speed of light is constant because it is measured relative to the ether or to the source.', right: 'It is constant relative to every inertial observer, full stop. Emission theories (speed relative to the source) and ether theories (speed relative to a medium) both fail experiment: Michelson-Morley rules out the ether frame, and observations of binary stars rule out light inheriting the source speed.' },
      { wrong: 'If light always moves at c, then two observers moving relative to each other must be measuring different things.', right: 'They are measuring the same physical quantity with different rulers and clocks. What breaks is not the light but the assumption that time intervals and distances are the same for everyone - the next three topics show exactly which familiar quantities are frame-dependent.' },
      { wrong: 'Relativity means everything is relative, so no measurement can be trusted.', right: 'Quite the opposite. Speeds near c force us to sort quantities into frame-dependent ones (simultaneity, length, duration) and invariants all frames agree on (the spacetime interval, rest mass, the speed c). The invariants are more trustworthy in relativity than in Newtonian physics, not less.' }
    ],
    checks: [
      {
        q: 'A passenger on a train moving at 20 m/s throws a ball forward at 5 m/s relative to the train. According to Galilean relativity, the ground observer measures the ball at',
        options: ['5 m/s', '15 m/s', '25 m/s', 'c + 25 m/s'],
        answer: 2,
        explain: 'Velocities add: u = u\u2032 + v = 5 + 20 = 25 m/s. Equivalently the train transforms ground speeds by u\u2032 = u \u2212 v. This rule is experimentally fine here because 25 m/s is about one hundred-millionth of c.'
      },
      {
        q: 'A spaceship moving at 0.5c switches on its headlight. The speed of the light beam measured from the ground is',
        options: ['0.5c', 'c', '1.5c', 'somewhere between 0.5c and c depending on the observer'],
        answer: 1,
        explain: 'Postulate 2: light travels at c in every inertial frame. Galilean addition would demand 1.5c, which is exactly the contradiction that forces us to abandon it for light.'
      },
      {
        q: 'The Michelson\u2013Morley experiment is famous because it',
        options: ['measured the speed of light for the first time', 'detected the ether wind from the Earth\u2019s orbital motion', 'found no difference in light\u2019s speed along different directions, whatever the Earth\u2019s motion', 'showed that light travels faster in water than in air'],
        answer: 2,
        explain: 'Its sensitive interference fringes never shifted as the apparatus rotated: the two-way speed of light is isotropic regardless of the Earth\u2019s 30 km/s orbital motion \u2014 the null result that made an ether-based explanation untenable.'
      }
    ],
    faq: [
      { q: 'Is the Earth\u2019s surface an inertial frame?', a: 'Only approximately. Rotation (equatorial speed \u2248 465 m/s) and orbital motion make it non-inertial, which is why Foucault pendulums precess and cyclones spin. For most laboratory physics the deviations are negligible; for precision work (gyroscopes, long-range ballistics, ring-laser gyroscopes) the non-inertial effects are real and measurable.' },
      { q: 'Did Einstein know about the Michelson\u2013Morley result when he wrote his 1905 paper?', a: 'He certainly knew of it, though he later claimed the symmetry of Maxwell\u2019s equations guided him more directly. History credits the experiment as the decisive empirical pressure; Einstein\u2019s contribution was refusing to patch the ether and instead promoting light-speed invariance to a first principle.' },
      { q: 'If I drive at night and turn on the headlights, does the beam reach a stationary observer faster than c because of my motion?', a: 'No \u2014 the observer measures exactly c. What your motion does change is the beam\u2019s frequency (the Doppler effect, Chapter 7): light from your approaching headlights is blueshifted. Its speed stays pinned at c for everyone.' }
    ]
  };

  /* 11.2 — The Relativity of Simultaneity */
  N.content['simultaneity'] = {
    intro: [
      'You have probably never doubted that the question \u201cdid two things happen at the same time?\u201d has an objective yes-or-no answer. Lightning struck the two ends of a field \u2014 either the bolts were simultaneous or they were not. Special relativity\u2019s first casualty is precisely this belief. \u201cAt the same time\u201d is not a property of the two events alone; it is a joint property of the events <em>and</em> the observer\u2019s frame of reference. Two observers moving relative to each other can give different, equally correct verdicts about the same pair of events.',
      'The mechanism could not be more concrete. To decide that distant events are simultaneous you cannot stand in one place and look \u2014 you must wait for signals (light being the fastest) to reach you, and then subtract off their travel times, or station helpers with synchronized clocks at each event. Einstein\u2019s famous train thought experiment shows that the synchronization step hides an assumption: that light\u2019s travel time is the same in both directions for everyone. Once postulate 2 fixes light\u2019s speed at c for every inertial observer, the assumption of universal simultaneity cannot survive.'
    ],
    sections: [
      {
        heading: 'The train and the lightning, step by step',
        body: [
          'Picture a train of proper length L\u2080 speeding past an embankment at velocity v. A ground observer stands exactly midway along the track. At the instant the train\u2019s midpoint passes this observer, lightning strikes both ends of the train \u2014 arranged (by whatever means) to be <strong>simultaneous in the ground frame</strong>, leaving scorch marks on both the train and the embankment. Both flashes are emitted from the same ground-frame height and travel the same distance to the mid-track observer, who therefore receives both together and correctly concludes: the strikes were simultaneous.',
          'Now ride at the train\u2019s midpoint. In your frame, the train is at rest with length L\u2080, and you sit exactly halfway between its ends \u2014 so any light reaching you from either end has covered the same distance L\u2080/2 at the same speed c, taking the same time. Yet you do <em>not</em> receive the flashes together \u2014 every frame agrees on that bare fact (the ground watcher sees you racing toward the incoming front flash and away from the rear one). Equal distances, equal speeds, unequal arrivals: the only consistent conclusion is that the strikes themselves did not happen at the same time in your frame. The rear strike must have occurred later.'
        ]
      },
      {
        heading: 'The arithmetic of the disagreement',
        body: [
          'Run the numbers for a train of proper length L\u2080 = 600 m at v = 0.5c (\u03b3 = 1.155). In the ground frame the train is contracted to L\u2080/\u03b3 \u2248 519.6 m, and the mid-train observer meets the flash from the front strike after t<sub>front</sub> = (L/2)/(c + v) \u2248 0.578 \u00b5s and the rear flash after t<sub>rear</sub> = (L/2)/(c \u2212 v) \u2248 1.733 \u00b5s \u2014 a gap of 1.155 \u00b5s. (The front flash meets the train observer first because the observer is moving <em>toward</em> the incoming front flash.)',
          'The train rider\u2019s own clock, present at both arrival events, measures the proper time between them: vL\u2080/c\u00b2 = (0.5 \u00d7 600 m)/(3.0 \u00d7 10\u2078 m/s) \u2248 1.0 \u00b5s. Working backwards \u2014 equal distances L\u2080/2 from each end, light at c, arrivals separated by 1.0 \u00b5s \u2014 the rider concludes the <strong>front strike happened about 1.0 \u00b5s before the rear one</strong>. Same lightning, two honest verdicts: ground says simultaneous, train says front first. The general train-frame offset between the strikes is \u0394t\u2032 = vL\u2080/c\u00b2, which grows with both speed and length and is exactly zero only when v = 0.'
        ]
      },
      {
        heading: 'What everyone agrees on',
        body: [
          'Relativity does not collapse into \u201canything goes.\u201d All observers, in every inertial frame, agree on the <em>events themselves</em>: that two flashes were emitted, where the scorch marks sit on the train and on the embankment, and in what order each given observer received the signals. They also agree on cause-and-effect orderings: if one event can influence another (a signal slower than or equal to light could connect them), <strong>every</strong> frame agrees on which came first. Simultaneity is negotiable only for events far enough apart in space \u2014 beyond c\u0394t \u2014 that neither could have caused the other.',
          'The honest summary is that \u201csimultaneous\u201d joins length and duration on the list of <strong>frame-dependent (coordinate-dependent) quantities</strong>, while the spacetime interval between events (Chapter 11.5), the speed of light and each particle\u2019s rest mass are <strong>invariants</strong> on which no observer disagrees. Losing absolute simultaneity costs us a comfortable assumption but buys a fully consistent physics of light.'
        ]
      },
      {
        heading: 'Why this forces new kinematics',
        body: [
          'The disagreement is not a trick of perception. It follows with mathematical necessity from the two postulates, and once you accept it, the rest of special relativity falls out: if observers disagree about which clocks are synchronized, they will disagree about time intervals (time dilation) and about the measured length of moving objects (length contraction). The three effects are one effect seen from three angles.',
          'This is also why the effect is invisible daily. For a 600 m train at 300 m/s, vL\u2080/c\u00b2 \u2248 2 \u00d7 10<sup>\u221212</sup> s \u2014 picoseconds, beyond any everyday clock. Only when v/c becomes appreciable does the relativity of simultaneity leave the thought-experiment world for the laboratory.'
        ]
      }
    ],
    workedExample: {
      problem: 'A 600 m (proper length) maglev train passes a station at v = 0.5c. Two lightning strikes hit its front and rear simultaneously in the station frame, at the moment the train midpoint passes the station observer. Find (a) the arrival-time gap the mid-train rider measures between the flashes, and (b) how much earlier the train frame says the front strike occurred. Take c = 3.0 x 10^8 m/s.',
      solution: [
        'Step 1 — given: L\u2080 = 600 m, v = 0.5c, \u03b3 = 1/\u221a(1 \u2212 0.25) = 1.155.',
        'Step 2 — (a) arrival gap on the rider\u2019s clock (proper time between the two meeting events): \u0394\u03c4 = vL\u2080/c\u00b2.',
        'Step 3 — substitution: \u0394\u03c4 = (0.5 \u00d7 3.0 \u00d7 10\u2078 \u00d7 600)/(3.0 \u00d7 10\u2078)\u00b2 = 9.0 \u00d7 10\u00b9\u2070/9.0 \u00d7 10\u00b9\u2076 = 1.0 \u00d7 10\u207b\u2076 s = 1.0 \u00b5s.',
        'Step 4 — (b) the rider is equidistant (300 m) from both strike points, so each flash covers 300 m in 300/(3.0 \u00d7 10\u2078) = 1.0 \u00b5s. Arrivals separated by 1.0 \u00b5s with equal flight times of 1.0 \u00b5s force the front strike\u2019s emission 1.0 \u00b5s before the rear\u2019s... checking: front arrives at 1.0 \u00b5s \u2212 0.5 \u00b5s = 0.5 \u00b5s after the front strike; rear arrives 0.5 \u00b5s after the rear strike. Arrivals 1.0 \u00b5s apart therefore mean the front strike led by 1.0 \u00b5s.',
        'Answer: the rider receives the flashes 1.0 \u00b5s apart (front first) and concludes the front strike led the rear strike by 1.0 \u00b5s \u2014 while the station, with equal strike-to-observer distances and simultaneous strikes, stands by its \u201csimultaneous\u201d verdict. Both are right.'
      ]
    },
    keyPoints: [
      '\u201cSimultaneous\u201d is <strong>frame-dependent</strong>: two events simultaneous in one inertial frame generally are not simultaneous in another moving relative to it.',
      'Train thought experiment: strikes simultaneous on the ground \u2192 the mid-train rider, equidistant from both ends, receives the <strong>front flash first</strong> and concludes the front strike happened earlier.',
      'Train-frame offset between the strikes: \u0394t\u2032 = vL\u2080/c\u00b2 \u2014 larger for faster or longer trains, zero only at rest.',
      'All observers agree on the events themselves, on who received which signal when, and on the causal order of events that could influence one another.',
      'Simultaneity, length and duration are coordinate-dependent; the spacetime interval, rest mass and c are invariants.',
      'At everyday speeds vL\u2080/c\u00b2 is femtoseconds \u2014 the effect is real but unmeasurably small without relativistic velocities.'
    ],
    misconceptions: [
      { wrong: 'The train observer just sees the flashes at different times because the train is moving - the strikes really are simultaneous for everyone.', right: 'Seeing is not the issue. The rider corrects for the equal, known distances (L0/2 each way) and equal light speed c; the unequal arrival times then logically require unequal emission times in the rider frame. Both frames do valid physics and reach opposite verdicts about simultaneity itself.' },
      { wrong: 'One of the two observers must be wrong - relativity just says we cannot tell which.', right: 'Neither is wrong. There is no fact of the matter about absolute simultaneity to be right or wrong about. Each frame computes emission times consistently from its own measurements, and quantities all frames DO agree on (the events, causal orderings, the interval) agree perfectly.' },
      { wrong: 'Relativity of simultaneity means effect can come before cause.', right: 'Never for genuinely connected events. If light (or anything slower) can travel from event A to event B, every inertial frame agrees A precedes B. Order flips only for pairs so far apart in space that no signal could link them - pairs that were never cause and effect to begin with.' }
    ],
    checks: [
      {
        q: 'In the train experiment, the strikes are simultaneous in the ground frame. The observer riding at the middle of the train receives',
        options: ['both flashes together', 'the rear flash first', 'the front flash first', 'no flash at all, since the train outruns light'],
        answer: 2,
        explain: 'The mid-train observer moves toward the point where the front strike\u2019s light is coming from and away from the rear\u2019s, so the front flash arrives first. Being equidistant from both ends in the train frame, the rider concludes the front strike happened earlier.'
      },
      {
        q: 'The ground observer at the middle of the track receives both flashes together because',
        options: ['the strikes were simultaneous in the ground frame and the observer is equidistant from them', 'light travels faster toward stationary observers', 'the train\u2019s motion cancels the lightning\u2019s speed', 'the ground frame is the only true frame'],
        answer: 0,
        explain: 'Simultaneous emission plus equal distances plus one common speed c means equal flight times. The same recipe applied in the train frame - where the strikes are NOT simultaneous - restores consistency there too.'
      },
      {
        q: 'Which statement about the pair of strikes is the same in every inertial frame?',
        options: ['Their time separation', 'Their distance separation', 'The order in which the mid-train rider sees the flashes', 'None of the above - time gaps and spatial gaps are both frame-dependent'],
        answer: 3,
        explain: 'Both the time interval and the space interval between the strikes change between frames (only their combination, the spacetime interval, is invariant). What everyone does agree on is each concrete observation: which observer received which flash first.'
      }
    ],
    faq: [
      { q: 'Could the ground crew not just phone the train and settle who is right?', a: 'They can compare notes, and both analyses will be internally perfect. The disagreement is not about sloppy measurement - it is that simultaneity is genuinely a frame-relative concept, like "level" depends on which way gravity points locally. The phone call itself cannot fix this, because synchronizing distant clocks already requires conventionally chosen signal speeds, which is where the frame dependence entered.' },
      { q: 'Does this mean time itself is an illusion?', a: 'No - each clock faithfully records the sequence of events at its own location, and those local records (proper times) are as real as anything in physics. What is frame-dependent is comparing separated clocks: how the readings of clocks at different places line up depends on the observer\u2019s motion.' },
      { q: 'Has the relativity of simultaneity actually been tested?', a: 'Yes, indirectly but thoroughly: every test of time dilation (muon lifetimes, particle accelerators, GPS clocks) is also a test of relativity of simultaneity, because in Einstein\u2019s framework the three effects derive from the same Lorentz transformations. GPS could not navigate to metre accuracy if synchronization were frame-absolute.' }
    ]
  };

  /* 11.3 — Time Dilation */
  N.content['time-dilation'] = {
    intro: [
      'A clock is anything that repeats: a swinging pendulum, a quartz crystal, a beating heart \u2014 or the simplest clock imaginable, a pulse of light bouncing between two parallel mirrors. Mount that <strong>light clock</strong> on a rail cart and send it past you at speed v, and you have a machine whose behaviour is fixed by nothing but postulate 2 and the Pythagorean theorem. The verdict it returns is strange but impeccably derived: <em>the moving clock ticks slow</em>, by exactly the factor \u03b3 = 1/\u221a(1 \u2212 v\u00b2/c\u00b2).',
      'Before dismissing this as a property of clever mirrors, note what the principle of relativity demands. Postulate 1 says the cart rider cannot detect the cart\u2019s motion by any internal experiment \u2014 so the light clock, the rider\u2019s wristwatch, the rider\u2019s pulse and an atomic clock bolted to the cart must all run at the same rate as each other. If the light clock slows as seen from the ground, <em>every</em> clock on the cart slows with it. The effect is not about mechanisms; it is about time itself as measured between frames in relative motion.'
    ],
    sections: [
      {
        heading: 'Deriving \u0394t = \u03b3\u0394\u03c4 from the light-clock geometry',
        body: [
          'Let the mirrors be separated by distance D, at rest on the cart. In the cart frame the pulse simply shuttles up and down, covering 2D per round trip: the <strong>proper</strong> tick is \u0394\u03c4 = 2D/c. \u201cProper\u201d means the clock is present at both the start and end of the tick \u2014 the events happen at one place in that frame.',
          'Now watch from the ground while the cart rolls at v. The pulse no longer travels straight up and down: each bounce maps onto a <strong>diagonal</strong> of a right triangle whose vertical side is D and whose horizontal side is v\u0394t/2 (the ground distance covered in half a tick). Light still travels at c \u2014 postulate 2 \u2014 so for the half-tick, (c\u0394t/2)\u00b2 = D\u00b2 + (v\u0394t/2)\u00b2. Solving: \u0394t\u00b2(c\u00b2 \u2212 v\u00b2)/4 = D\u00b2, so \u0394t = 2D/\u221a(c\u00b2 \u2212 v\u00b2) = (2D/c) \u00b7 1/\u221a(1 \u2212 v\u00b2/c\u00b2) = \u03b3\u0394\u03c4. The geometry is elementary; the only physics input was that c is c for both observers. Note the direction: the ground frame, in which the clock moves, always measures the <em>longer</em> interval between ticks \u2014 proper time is the shortest reading any clock can register between two events.'
        ]
      },
      {
        heading: 'The Lorentz factor and its mild-then-violent behaviour',
        body: [
          'The factor \u03b3 = 1/\u221a(1 \u2212 \u03b2\u00b2), with \u03b2 = v/c, equals exactly 1 at rest and grows smoothly from there: \u03b3 = 1.25 at 0.6c, 1.667 at 0.8c, then explodes \u2014 7.09 at 0.99c, 10.0 at 0.995c, and without bound as v \u2192 c. This shape explains two facts at once: why the effect is invisible in daily life (a 250 m/s jet has \u03b3 \u2212 1 \u2248 3.5 \u00d7 10<sup>\u221213</sup>) and why particle physicists live with it daily (a 0.999999c proton in the LHC has \u03b3 \u2248 700).',
          'Be precise: \u201cmoving clocks run slow\u201d is a statement about the duration between two events as measured in different frames \u2014 a coordinate-dependent quantity. What the cart rider calls one tick (\u0394\u03c4), the ground calls \u03b3\u0394\u03c4 \u2014 and symmetrically, the cart rider measures the ground\u2019s stationary clocks running slow by the same factor. Neither clock is damaged; each is honestly measuring time between events along different paths through spacetime.'
        ]
      },
      {
        heading: 'Evidence: muons and flying clocks',
        body: [
          'Cosmic rays smash into the upper atmosphere some 15 km up and create <strong>muons</strong> \u2014 unstable particles whose own clocks give them a mean life of 2.2 \u00b5s at rest. Even at almost c, a Newtonian muon could travel on average only c\u0394\u03c4 \u2248 660 m before decaying; essentially none should reach sea level. They arrive in profusion. At 0.995c, \u03b3 = 10.0: the ground measures each muon\u2019s internal clock running tenfold slow, stretching its range to \u2248 6.6 km \u2014 and experiments at CERN (1977, muons stored in a ring at \u03b3 = 29.3) confirmed the dilation formula to about one part in a thousand.',
          'In 1971 Hafele and Keating flew caesium atomic clocks around the world on airliners and compared them with stayed-home twins: the eastbound clocks came back about 59 ns slow (special-relativistic dilation partly offset by a general-relativistic gravitational effect beyond this chapter\u2019s scope). Today the Global Positioning System re-runs the experiment continuously: satellite clocks at 3.87 km/s run slow by \u2248 7.2 \u00b5s per day from time dilation, while gravitational effects speed them up by \u2248 45.7 \u00b5s per day, and the net +38.5 \u00b5s per day is corrected by design. Without those programmed corrections, GPS positions would drift by kilometres per day.'
        ]
      },
      {
        heading: 'The twin paradox, resolved in one paragraph',
        body: [
          'If moving clocks run slow, and motion is relative, why is it not contradictory for each of two observers to call the other\u2019s clock slow? It is not \u2014 as long as both remain inertial, they compare different pairs of events (each \u201ctwo ticks of one clock\u201d) and both statements are true. The famous <strong>twin paradox</strong> asks what happens if one twin flies to a star and returns: who is younger at the reunion? The situation is no longer symmetric \u2014 the travelling twin must accelerate (turn around), switching inertial frames, while the home twin does not. The reunion events happen at one place for both twins, so the stay-at-home\u2019s elapsed time is proper for the outbound-plus-return path, and the traveller\u2019s clock unambiguously reads less. Acceleration is detectable from inside the spaceship (coffee sloshes at the turn), so postulate 1\u2019s symmetry never applied to the traveller in the first place.'
        ]
      }
    ],
    workedExample: {
      problem: 'A muon is created 6.0 km above the ground, moving straight down at v = 0.995c. Its rest-frame mean lifetime is 2.2 microseconds. (a) How far would it travel before decaying without time dilation? (b) With time dilation, what distance does the ground frame expect? Take c = 3.0 x 10^8 m/s.',
      solution: [
        'Step 1 — given: v = 0.995c, \u0394\u03c4 = 2.2 \u00d7 10\u207b\u2076 s (proper lifetime \u2014 the muon\u2019s own clock is present at its birth and death).',
        'Step 2 — Lorentz factor: \u03b3 = 1/\u221a(1 \u2212 0.995\u00b2) = 1/\u221a(1 \u2212 0.990025) = 1/\u221a0.009975 = 10.0.',
        'Step 3 — (a) without dilation: d = v\u0394\u03c4 = 0.995 \u00d7 3.0 \u00d7 10\u2078 \u00d7 2.2 \u00d7 10\u207b\u2076 \u2248 657 m \u2248 0.66 km. The muon would decay far above the ground.',
        'Step 4 — (b) ground frame: \u0394t = \u03b3\u0394\u03c4 = 10.0 \u00d7 2.2 \u00b5s = 22 \u00b5s, so d = v\u0394t \u2248 0.995 \u00d7 3.0 \u00d7 10\u2078 \u00d7 22 \u00d7 10\u207b\u2076 \u2248 6.6 \u00d7 10\u00b3 m = 6.6 km.',
        'Answer: 0.66 km without dilation versus 6.6 km with it \u2014 a factor of ten (\u03b3), exactly the measured abundance of sea-level muons. Cross-check from the muon\u2019s own frame: the atmosphere is length-contracted to 6.0 km/\u03b3 = 600 m, which the ground streaming past at 0.995c covers in 600/(0.995 \u00d7 3 \u00d7 10\u2078) \u2248 2.0 \u00b5s \u2014 inside the muon\u2019s 2.2 \u00b5s lifetime. Both frames agree the muon makes it.'
      ]
    },
    keyPoints: [
      'Proper time \u0394\u03c4 is the interval recorded by a clock present at both events; it is the <strong>shortest</strong> time any frame measures between them.',
      'A moving clock\u2019s tick as measured in the lab: <strong>\u0394t = \u03b3\u0394\u03c4</strong>, with \u03b3 = 1/\u221a(1 \u2212 v\u00b2/c\u00b2) \u2265 1.',
      'The light-clock derivation uses only Pythagoras plus light-speed invariance: (c\u0394t/2)\u00b2 = D\u00b2 + (v\u0394t/2)\u00b2.',
      'Sample factors: \u03b3 = 1.25 at 0.6c, 1.667 at 0.8c, 7.09 at 0.99c; \u03b3 \u2192 \u221e as v \u2192 c.',
      'All clocks on the moving object slow together (postulate 1) \u2014 the effect concerns time, not clock mechanisms.',
      'Evidence: sea-level muons (10\u00d7 range extension at 0.995c), the 1971 flying atomic clocks, and GPS satellite clocks corrected for \u22127.2 \u00b5s/day of dilation.',
      'Durations between separated events are frame-dependent; each clock\u2019s own (proper) reading is invariant.'
    ],
    misconceptions: [
      { wrong: 'Time dilation is an illusion or a trick of measurement - clocks do not really change.', right: 'The clock readings are as real as any measurement in physics. When a cosmic-ray muon that should decay in 660 m is detected at sea level, its internal "clock" has demonstrably registered less proper time than the ground clocks register for the same journey. No instrument malfunction can produce that consistently.' },
      { wrong: 'Moving clocks run slow, so if my friend drives past me, I will age more than them in an absolute sense.', right: 'While both of you keep moving inertially, the comparison is symmetric - each measures the other slow, and both are correct because they compare different event pairs. An absolute age difference at a reunion (the twin scenario) requires one party to turn around, breaking the symmetry via acceleration.' },
      { wrong: 'At 0.99c the Lorentz factor is about 1.99 - roughly double for nearly double the speed.', right: 'Gamma is not linear in v: it is 1.25 at 0.6c but 7.09 at 0.99c, and it diverges as v approaches c. Doubling beta from 0.5 to 0.99 multiplies gamma by more than six. The last few percent of c is where gamma earns its reputation.' }
    ],
    checks: [
      {
        q: 'A light clock ticks once every 1.0 s in its own rest frame while flying past at 0.8c. The time the laboratory measures between its ticks is',
        options: ['0.60 s', '1.0 s', '1.67 s', '0.80 s'],
        answer: 2,
        explain: '\u03b3 at 0.8c is 1/\u221a(1 \u2212 0.64) = 1/0.6 = 1.667, so \u0394t = \u03b3\u0394\u03c4 = 1.67 s. The lab, in which the clock moves, always measures the longer interval.'
      },
      {
        q: 'Which time interval between two events is the same for every inertial observer?',
        options: ['The interval measured in the frame where the events are simultaneous', 'The proper time recorded by a clock present at both events, when one exists', 'The coordinate time in the laboratory frame', 'The average of all frames\u2019 measurements'],
        answer: 1,
        explain: 'If a single clock is present at both events, its reading is the proper time - the invariant minimum. Frames in which the events occur at different places all measure longer coordinate intervals \u0394t = \u03b3\u0394\u03c4.'
      },
      {
        q: 'GPS satellite clocks need relativistic corrections because',
        options: ['their batteries drain faster in orbit', 'their orbital speed makes them run slow by about 7.2 \u00b5s per day, while gravity makes them run fast by a larger amount', 'the Earth\u2019s magnetic field distorts quartz oscillations', 'signals take several minutes to reach receivers'],
        answer: 1,
        explain: 'At 3.87 km/s, time dilation slows the satellite clocks by \u2248 7.2 \u00b5s/day; the general-relativistic (weaker gravity) effect speeds them up by \u2248 45.7 \u00b5s/day. The net +38.5 \u00b5s/day is engineered away - uncorrected, navigation errors would grow by kilometres per day.'
      }
    ],
    faq: [
      { q: 'Does time dilation mean time travel is possible?', a: 'In the one-way forward sense, yes and routinely: the travelling twin scenario is a genuine jump into the future, verified with atomic clocks. Going "fast" simply lets you experience less proper time between two fixed world events. Backward time travel is an entirely different proposition that special relativity neither requires nor permits for ordinary matter.' },
      { q: 'Since dilation is symmetric, is it not self-contradictory?', a: 'Each observer comparing ticks of one moving clock against two of their own synchronized clocks is comparing different pairs of events. Remove the ambiguity by defining which clock is present at both events being compared - that clock reads proper time, the shortest interval, and every other frame agrees it reads less than they do.' },
      { q: 'Do biological processes really slow down at high speed?', a: 'Yes, in the same sense as clocks: the traveller\u2019s heartbeat, thoughts and aging all register the same proper time as any other process in the spaceship. There is no separate "physical time" and "biological time" - both are readings of the same underlying clockwork.' }
    ]
  };

  /* 11.4 — Length Contraction */
  N.content['length-contraction'] = {
    intro: [
      'If moving clocks run slow, rulers cannot be spared. Measuring the length of something requires noting where its two ends are <em>at the same time</em> \u2014 and the previous topic just dismantled the idea that \u201cat the same time\u201d is frame-independent. So the length you assign to a moving object inherits the relativity of simultaneity, and the arithmetic works out to a beautifully simple law: along its direction of motion the object measures L = L\u2080/\u03b3, shorter than its rest (proper) length by exactly the same factor that stretches moving time.',
      'Picture a 100 m spaceship sliding past a space station at 0.8c. Station sensors that trip when the nose and tail pass \u2014 tripping <strong>simultaneously in the station frame</strong> \u2014 sit only 60 m apart. The crew, measuring their own ship with no motion involved, get a stubborn 100 m. Neither ruler is stretched or squashed; the two parties are slicing spacetime on different angles and sampling different pairs of \u201cend positions\u201d.'
    ],
    sections: [
      {
        heading: 'Deriving L = L\u2080/\u03b3 from time dilation',
        body: [
          'The cleanest derivation reuses the time-dilation result. Watch the spaceship pass one fixed station clock. The nose crosses the clock, and later the tail crosses it; these two events happen <strong>at the same place</strong> (the clock), so the station measures the proper time \u0394\u03c4 between them \u2014 actually the station clock measures the proper interval since it is present at both. In the ship frame, it is the station clock that flies past the ship\u2019s full proper length L\u2080 at speed v, taking \u0394t\u2032 = L\u2080/v. The station clock is moving in the ship frame, so the ship says it runs slow: the station-frame interval is \u0394t = \u0394t\u2032/\u03b3... but in the station frame the ship of contracted length L passes in time \u0394t = L/v.',
          'Equating the two expressions for the same pair of events: L/v = L\u2080/(\u03b3v), so <strong>L = L\u2080/\u03b3 = L\u2080\u221a(1 \u2212 v\u00b2/c\u00b2)</strong>. The contracted length is what a frame measures when both end-positions are sampled simultaneously <em>in that frame</em> \u2014 the operational definition of a length measurement. Check the bookkeeping at 0.8c: \u03b3 = 1.667, so 100 m \u2192 60 m; at 0.6c, 100 m \u2192 80 m. At everyday speeds the factor is one part in 10<sup>13</sup> or less, which is why parked cars show no measurable shrink.'
        ]
      },
      {
        heading: 'Proper length and the one-direction rule',
        body: [
          '<strong>Proper length L\u2080</strong> is the length measured in the object\u2019s rest frame \u2014 the only frame in which \u201cwhere the ends are\u201d needs only one instant, trivially, and no simultaneity convention at all. Every other frame, moving along the object\u2019s axis, measures less. But motion has a direction, and contraction follows it: dimensions <strong>perpendicular</strong> to the motion are untouched. A cube flying past face-first flattens into a slab; flying edge-on it becomes a thin bar; a sphere becomes a flattened disc \u2014 never an ellipsoid squeezed sideways. A 2 m-tall astronaut flying horizontally is still 2 m tall, whatever the speed.',
          'Symmetry deserves a clear statement because it looks like a contradiction: the station says the ship is short, and the ship says the station\u2019s docking bay is short. Both are right \u2014 each is quoting the length of an object measured with the simultaneity convention of a frame in which it moves. This mirror-image disagreement is exactly the same structure as mutual time dilation, and it resolves just as cleanly whenever the two parties meet at one place (which requires someone to turn around).'
        ]
      },
      {
        heading: 'The muon\u2019s side of the story',
        body: [
          'The sea-level muon from the previous topic can tell the tale from its own chair. In the muon\u2019s frame it is at rest, living its normal 2.2 \u00b5s; the Earth and its atmosphere rush up at 0.995c. The atmosphere\u2019s proper 15 km is contracted to 15 km/\u03b3 \u2248 1.5 km in the muon\u2019s frame \u2014 actually to 15 km/10.0 \u2248 1.5 km. The ground covers this in 1.5 \u00d7 10\u00b3/(0.995 \u00d7 3 \u00d7 10\u2078) \u2248 5.0 \u00b5s, comfortably inside the muon\u2019s lifetime. Time dilation in the ground frame and length contraction in the muon frame are two coordinate descriptions of one invariant fact: the muon reaches the ground.',
          'This is the deepest pattern of the chapter. Time intervals, lengths and simultaneity are <strong>frame-dependent bookkeeping</strong>; the things all observers agree on \u2014 the spacetime interval between events, rest masses, the speed c \u2014 are the actual physics. Whenever a relativistic problem seems paradoxical, hunt for the invariant description and the paradox dissolves.'
        ]
      },
      {
        heading: 'What you would actually see (the Terrell caveat)',
        body: [
          'L = L\u2080/\u03b3 is what you <em>measure</em> with simultaneous sensors, not what you would <em>photograph</em>. A camera catches light that arrived at one instant \u2014 light that left the object\u2019s far side earlier than light from its near side. At relativistic speeds those travel-time differences matter, and the photographed object appears rotated and distorted rather than simply shortened, an effect analysed by James Terrell in 1959: a fast sphere still photographs as a circle (slightly rotated-looking), not as a pancake. The contraction is no less real for that \u2014 a measuring gate that both ends of the object pass simultaneously will register exactly L\u2080/\u03b3 \u2014 but the honest statement is: <strong>measurements contract; photographs deceive</strong>. The lab for this topic lets you perform the measurement honestly with simultaneous gate triggers.'
        ]
      }
    ],
    workedExample: {
      problem: 'A rocket has proper length L0 = 100 m. (a) How long does it measure in the station frame as it passes at v = 0.8c? (b) At what speed would it measure 80 m?',
      solution: [
        'Step 1 — given: L\u2080 = 100 m; (a) v = 0.8c.',
        'Step 2 — Lorentz factor at 0.8c: \u03b3 = 1/\u221a(1 \u2212 0.64) = 1/0.6 = 1.667.',
        'Step 3 — (a) contraction: L = L\u2080/\u03b3 = 100/1.667 = 60 m.',
        'Step 4 — (b) required factor: L/L\u2080 = 0.80 = \u221a(1 \u2212 \u03b2\u00b2), so 1 \u2212 \u03b2\u00b2 = 0.64, \u03b2\u00b2 = 0.36, \u03b2 = 0.60.',
        'Answer: 60 m at 0.8c; and 80 m at 0.6c (where \u03b3 = 1.25 exactly, L = 100/1.25 = 80 m). Reasonableness check: the contraction must lie between L\u2080 (at rest) and 0 (approaching c) \u2014 60 m and 80 m both do, and the milder speed gives the milder contraction.'
      ]
    },
    keyPoints: [
      'Length along the motion: <strong>L = L\u2080/\u03b3 = L\u2080\u221a(1 \u2212 v\u00b2/c\u00b2)</strong>, where L\u2080 is the proper length measured at rest.',
      'A length measurement requires the end positions to be sampled <em>simultaneously in the measuring frame</em> \u2014 that is where frame dependence enters.',
      'Contraction acts <strong>only along the direction of motion</strong>; heights and widths perpendicular to v are unchanged.',
      'Sample values: 100 m at 0.6c \u2192 80 m; at 0.8c \u2192 60 m; at 0.995c \u2192 10 m.',
      'The contraction is mutual and paradox-free: ship and station each measure the other\u2019s objects short.',
      'Photographs differ from measurements (Terrell rotation): cameras record delayed light and show distortion, not simple contraction.',
      'Muon story completed: the 15 km atmosphere is \u2248 1.5 km in the muon\u2019s frame \u2014 contraction and dilation are two views of one invariant fact.'
    ],
    misconceptions: [
      { wrong: 'Objects physically squash when they move fast, and could be crushed by the pressure.', right: 'Nothing is compressed - no stress appears in the object, whose own frame still measures the full proper length L0. Contraction is about how other frames, sampling end positions with their own simultaneity, assign a length. A rider feels nothing at 0.9c.' },
      { wrong: 'Since lengths contract, a moving sphere becomes an observable pancake.', right: 'Measurements of its width do contract along the motion. But what you SEE in a photograph is dominated by light-travel-time differences - the sphere appears rotated rather than flattened (Terrell rotation). The pancake is what your simultaneous sensors record, not what your camera pixels show.' },
      { wrong: 'Contraction and dilation cannot both be true - they would cancel or double-count.', right: 'They operate on different legs of the same journey and combine into consistent predictions. The muon reaches the ground: the ground explains it by the muon clock running slow; the muon explains it by the atmosphere being short. Each frame uses exactly one effect, and the invariant outcome agrees.' }
    ],
    checks: [
      {
        q: 'A 100 m (proper) spacecraft passes a station at 0.8c. Station sensors that trip simultaneously as the nose and tail pass are separated by',
        options: ['167 m', '100 m', '60 m', '36 m'],
        answer: 2,
        explain: '\u03b3 = 1.667 at 0.8c, so L = L\u2080/\u03b3 = 100/1.667 = 60 m. The sensors must trip at the same station-frame instant - that simultaneity convention is what makes the contracted length the measured one.'
      },
      {
        q: 'The same spacecraft is 4 m in diameter (perpendicular to its motion). As it passes at 0.8c, the station measures its diameter as',
        options: ['2.4 m', '4 m', '6.7 m', 'it depends on the observer\u2019s position'],
        answer: 1,
        explain: 'Contraction acts only along the direction of travel. The diameter, perpendicular to v, is untouched: still 4 m. This one-direction rule follows from the Lorentz transformation, which mixes only the time and motion-axis coordinates.'
      },
      {
        q: 'From the muon\u2019s own rest frame at 0.995c relative to the ground, the 15 km atmosphere is',
        options: ['still 15 km', 'about 1.5 km', 'about 150 km', 'zero'],
        answer: 1,
        explain: 'The atmosphere moves at 0.995c in the muon frame, so its length contracts by \u03b3 \u2248 10: 15 km/10 \u2248 1.5 km. The ground then crosses this short distance within the muon\u2019s undilated 2.2 \u00b5s lifetime.'
      }
    ],
    faq: [
      { q: 'If I am in the ship, do I see the station contracted?', a: 'Yes, and by the same factor. In your frame the station (and its docking bay, rulers and all) moves, so its lengths along your motion measure short. The situation is perfectly symmetric while both parties stay inertial, just as with mutual time dilation.' },
      { q: 'Could contraction make an object fit inside a container smaller than its proper length?', a: 'Yes - this is the famous pole-and-barn scenario. A 20 m pole moving at 0.87c (\u03b3 \u2248 2) measures 10 m and fits inside a 10 m barn momentarily, in the barn frame. The pole frame disagrees about whether both doors were ever shut simultaneously with the pole inside - the resolution is once again the relativity of simultaneity, not a paradox.' },
      { q: 'Why bring up photographs and Terrell rotation at all?', a: 'Because the distinction between measuring and seeing trains good physical habits. A measurement specifies which events you sample (here: end positions at one instant in your frame). A photograph samples light arrival at one instant - a different, messier set of events. Confusing the two is the source of most "relativity disproved" claims.' }
    ]
  };

  /* 11.5 — Spacetime & Minkowski Diagrams */
  N.content['spacetime-diagrams'] = {
    intro: [
      'Three chapters\u2019 worth of strange verdicts \u2014 simultaneity is relative, moving clocks lag, moving rulers shorten \u2014 turn out to be a single geometric fact in disguise. In 1908 Hermann Minkowski saw that Einstein\u2019s kinematics is precisely the geometry of a four-dimensional unity, spacetime, in which time and space trade places depending on the observer. He wrote that \u201chenceforth space by itself, and time by itself, are doomed to fade away into mere shadows.\u201d The tool that makes this visible is the <strong>spacetime diagram</strong> \u2014 one ordinary graph that replaces three separate thought experiments.',
      'The recipe is spare: plot the position x of every object against ct (the distance light travels in time t) on perpendicular axes, both in metres. Every particle\u2019s entire history becomes a curve \u2014 a <strong>worldline</strong>. A parked car is a vertical line. A car at 60 km/h is a line leaning minutely from vertical. Light itself is locked at exactly 45\u00b0, the universal speed limit drawn as a pair of lines through every event. Nothing you can do to a worldline tips it flatter than those diagonals.'
    ],
    sections: [
      {
        heading: 'Worldlines, light cones and causality',
        body: [
          'A point on the diagram is an <strong>event</strong>: a place and an instant together. Your life is a worldline woven from events \u2014 here at noon, there at midnight. The 45\u00b0 light lines through any event P divide the diagram into its <strong>light cone</strong>: the upward funnel contains every event P could possibly influence (signals at or below c travel up the cone\u2019s interior), and the downward funnel contains every event that could have influenced P. Worldlines never escape the light cone \u2014 to do so would mean outrunning light.',
          'The cone settles causality at a glance. An event inside your future cone can be affected by you; one on the cone itself is reachable only by a light signal; one outside can exchange no signal with you at all \u2014 too far away in space for the time available. The relativity of simultaneity gets a geometric home too: events outside each other\u2019s cones can have their time order swapped by a moving frame, but no frame can reorder cause and effect inside a cone, because tilting axes (as we will see) can never rotate a worldline across the light lines.'
        ]
      },
      {
        heading: 'The Lorentz boost: axes that tilt',
        body: [
          'Draw the ground frame\u2019s axes: ct vertical, x horizontal. Now add an observer moving at velocity v. Their history is the worldline x = vt, i.e. x = \u03b2ct \u2014 a straight line through the origin tilted right by the angle whose tangent is \u03b2. This line <em>is</em> the moving observer\u2019s ct\u2032 axis: it is literally where they stand as time passes. At v = 0.5c the tilt is atan(0.5) = 26.6\u00b0.',
          'The striking step is the x\u2032 axis \u2014 the moving observer\u2019s \u201cline of now\u201d, the set of events they call simultaneous. Lorentz transformations give t\u2032 = 0 along ct = \u03b2x: the x\u2032 axis tilts <strong>up</strong> from the horizontal by the same angle atan(\u03b2), squeezing toward the light line as a mirror image of the ct\u2032 axis. Both primed axes lean symmetrically toward the 45\u00b0 diagonal, which alone stays fixed \u2014 a geometric picture of light-speed invariance. On the diagram, the moving frame\u2019s \u201cnow\u201d slices spacetime at a different angle: that tilt <em>is</em> the relativity of simultaneity, visible as a picture.'
        ]
      },
      {
        heading: 'Reading dilation and contraction off the paper',
        body: [
          'Time dilation becomes a triangle comparison. Take the event where the moving clock completes one tick of its own time: it lies on the ct\u2032 axis. Calibrating with the hyperbola (ct)\u00b2 \u2212 x\u00b2 = (1 m)\u00b2 \u2014 the invariant curve that plays the ruler for every frame \u2014 that tick-event sits where the ct\u2032 axis crosses the unit hyperbola. Its ground-frame coordinates work out to ct = \u03b3 \u00b7 (1 m), x = \u03b2\u03b3 \u00b7 (1 m). The ground reads the moving tick as lasting \u03b3 times its face value: 26.6\u00b0 of tilt at 0.5c already means \u03b3 = 1.155.',
          'Length contraction is the same hyperbola read horizontally: the moving rod\u2019s worldlines (two parallel tilted lines) cut a slice of the x-axis between simultaneity lines, and the intercept measures L\u2080/\u03b3. One diagram, two classic effects \u2014 plus a third insight the separate formulas hide: the <strong>spacetime interval</strong> s\u00b2 = (ct)\u00b2 \u2212 x\u00b2 between two events is identical in every frame. Boosting an event only slides it along its hyperbola, the way rotating a point on a circle preserves its radius. Simultaneity, length and duration are coordinate shadows; the interval is the invariant bone structure.'
        ]
      },
      {
        heading: 'Using the diagram like a professional',
        body: [
          'Physicists reach for Minkowski diagrams whenever verbal reasoning starts to wobble. The twin paradox becomes a picture: the stay-home twin\u2019s worldline is straight between the departure and reunion events, the traveller\u2019s is bent \u2014 and the straight worldline between two events always accumulates the <em>most</em> proper time, while bent paths log less (the opposite of Euclidean geometry, where the straight line is shortest). The pole-and-barn paradox dissolves into two differently angled \u201cnow\u201d slices crossing four worldlines.',
          'The diagram also keeps you honest about what is convention. The grid lines of any single frame are its own bookkeeping; Nature supplies only the events, the light cones, and the hyperbolas of fixed interval. When the lab below lets you drag the boost slider, watch the primed grid tilt while the light lines and every event stay exactly where they were \u2014 coordinates shifting around invariant facts, which is the whole chapter in one sentence.'
        ]
      }
    ],
    workedExample: {
      problem: 'An event occurs at t = 2.00 microseconds after some origin, at x = 300 m, in the ground frame. (a) Compute the spacetime interval s-squared = (ct)-squared minus x-squared. (b) Find the same event\u2019s coordinates in a frame moving at beta = 0.5, using t-prime = gamma (t minus beta x / c) and x-prime = gamma (x minus beta c t), and verify the interval is unchanged. Take c = 3.00 x 10^8 m/s.',
      solution: [
        'Step 1 — given: t = 2.00 \u00d7 10\u207b\u2076 s \u2192 ct = 3.00 \u00d7 10\u2078 \u00d7 2.00 \u00d7 10\u207b\u2076 = 600 m; x = 300 m; \u03b2 = 0.5, \u03b3 = 1.155.',
        'Step 2 — (a) interval: s\u00b2 = (ct)\u00b2 \u2212 x\u00b2 = 600\u00b2 \u2212 300\u00b2 = 360000 \u2212 90000 = 270000 m\u00b2.',
        'Step 3 — (b) boosted time: t\u2032 = \u03b3(t \u2212 \u03b2x/c) = 1.155 \u00d7 (2.00 \u00d7 10\u207b\u2076 \u2212 0.5 \u00d7 300/3.00 \u00d7 10\u2078) = 1.155 \u00d7 (2.00 \u2212 0.50) \u00d7 10\u207b\u2076 = 1.733 \u00d7 10\u207b\u2076 s, so ct\u2032 = 519.6 m.',
        'Step 4 — boosted position: x\u2032 = \u03b3(x \u2212 \u03b2ct) = 1.155 \u00d7 (300 \u2212 0.5 \u00d7 600) = 1.155 \u00d7 0 = 0 m \u2014 the event happens at the moving observer\u2019s origin.',
        'Step 5 — invariance check: s\u2032\u00b2 = (ct\u2032)\u00b2 \u2212 x\u2032\u00b2 = 519.6\u00b2 \u2212 0\u00b2 = 269984 m\u00b2 \u2248 270000 m\u00b2 (identical up to the rounding of \u03b3; with \u03b3 kept exact the agreement is exact).',
        'Answer: s\u00b2 \u2248 2.70 \u00d7 10\u2075 m\u00b2 in both frames. The event lies inside the light cone of the origin (|x| < ct), so all frames also agree on its time order relative to the origin event.'
      ]
    },
    keyPoints: [
      'A spacetime diagram plots x horizontally against <strong>ct vertically</strong>, both in metres; every particle\u2019s history is a <strong>worldline</strong>.',
      'Light worldlines sit at exactly <strong>45\u00b0</strong> (x = ct) in every frame \u2014 the diagram\u2019s fixed skeleton.',
      'The <strong>light cone</strong> of an event splits spacetime into its influenceable future, its causal past, and unreachable elsewhere; worldlines never cross it.',
      'A frame moving at v has its ct\u2032 axis tilted by atan(\u03b2) from vertical and its x\u2032 (\u201cnow\u201d) axis by the same angle from horizontal \u2014 both squeeze toward the 45\u00b0 light line.',
      'Time dilation and length contraction are read directly off the tilted axes and the calibration hyperbolas (ct)\u00b2 \u2212 x\u00b2 = const.',
      'The <strong>interval s\u00b2 = (ct)\u00b2 \u2212 x\u00b2</strong> is invariant: boosts slide events along hyperbolas without changing s\u00b2.',
      'Between two events, the straight (inertial) worldline accumulates the most proper time \u2014 the geometric heart of the twin paradox.'
    ],
    misconceptions: [
      { wrong: 'The moving observer\u2019s x-prime axis is just the x axis relabelled, or tilts the opposite way to ct-prime.', right: 'The x-prime axis - the events the mover calls simultaneous - tilts UP toward the light line by the same angle as the ct-prime axis tilts right. If it stayed horizontal, the moving frame would disagree with the ground about light\u2019s speed, violating postulate 2.' },
      { wrong: 'Since simultaneity is relative, a cause could be an effect in another frame.', right: 'Check the light cone. If event B lies inside (or on) A\u2019s future cone, the segment AB stays within the cone under every boost - axis tilts are mathematically incapable of flipping such orderings. Order flips only for pairs outside each other\u2019s cones, which were never cause and effect.' },
      { wrong: 'Spacetime diagrams are just pretty graphs - the interval is another name for distance.', right: 'The interval is not Euclidean distance: it subtracts space from time, which is why its curves of constant value are hyperbolas, not circles, and why the straight worldline maximizes rather than minimizes proper time. That sign flip is the entire novelty of Minkowski geometry.' }
    ],
    checks: [
      {
        q: 'On a spacetime diagram with ct vertical and x horizontal, a photon\u2019s worldline makes an angle of',
        options: ['0\u00b0 with the x-axis', '30\u00b0 with the ct-axis', 'exactly 45\u00b0 with both axes', '90\u00b0 with the ct-axis'],
        answer: 2,
        explain: 'Light satisfies x = ct, which on equal-scale ct\u2013x axes is the line of slope 1: exactly 45\u00b0. This is the one feature no boost can change - every frame draws the same light lines.'
      },
      {
        q: 'In a frame moving at \u03b2 = 0.5, the ct\u2032 and x\u2032 axes are tilted from the ground\u2019s ct and x axes by',
        options: ['45\u00b0 and 0\u00b0', 'atan(0.5) \u2248 26.6\u00b0, both toward the light line', 'atan(0.5) in opposite directions, away from the light line', 'they do not tilt at all'],
        answer: 1,
        explain: 'The ct\u2032 axis follows the mover\u2019s worldline x = \u03b2ct (tilt atan \u03b2 from vertical), and the x\u2032 simultaneity axis obeys ct = \u03b2x (the same tilt from horizontal). Both lean toward the 45\u00b0 diagonal, which never moves.'
      },
      {
        q: 'Two events have s\u00b2 = (ct)\u00b2 \u2212 x\u00b2 > 0. A frame moving at high speed relative to the first frame will measure for the same pair',
        options: ['the same s\u00b2 and the same time order', 'a different s\u00b2 but the same time order', 'the same s\u00b2 but possibly reversed time order', 'a different s\u00b2 and possibly reversed order'],
        answer: 0,
        explain: 'The interval is invariant under boosts, and positive s\u00b2 (timelike separation, inside the light cone) means every frame agrees on which event came first. Only spacelike-separated pairs (s\u00b2 < 0, outside each other\u2019s cones) can have their order swapped - and those can never be cause and effect.'
      }
    ],
    faq: [
      { q: 'Why plot ct instead of t on the vertical axis?', a: 'Plotting ct (in metres) puts time and space on the same scale, so light automatically sits at 45\u00b0 and the light cones are right angles. One metre of ct is the time light takes to cross one metre - about 3.34 nanoseconds - a perfectly natural unit pair for relativity.' },
      { q: 'What is the physical meaning of the hyperbolas drawn on the diagram?', a: 'Each hyperbola (ct)\u00b2 - x\u00b2 = constant is the set of all events with one fixed interval value from the origin. Because the interval is invariant, a boost can only slide an event along its hyperbola, never between hyperbolas. They are the relativity equivalent of circles around the origin in ordinary graphs - the calibration curves of spacetime.' },
      { q: 'Can two worldlines cross? What does that mean?', a: 'Yes - a crossing point is simply an event where two objects are at the same place at the same instant: a meeting or a collision. Nothing forbids it; what is forbidden is a worldline lying flatter than 45\u00b0 anywhere, since that segment would represent motion faster than light.' }
    ]
  };

  /* 11.6 — Relativistic Energy & E = mc² */
  N.content['relativistic-energy'] = {
    intro: [
      'Accelerate a proton through a modest laboratory voltage and it obeys ½mv\u00b2 cheerfully. Push it to 90% of light speed, though, and the classical formula starts to lie badly: it predicts a kinetic energy of 380 MeV where the true value is 1214 MeV \u2014 an error of nearly a factor of three. Keep pushing and the error does not stabilise but diverges without limit, because kinetic energy grows without bound as v \u2192 c. No particle accelerator on Earth has ever nudged anything with rest mass to c, and the energy books explain exactly why: <strong>c is where the energy bill becomes infinite</strong>.',
      'The formula on the world\u2019s T-shirts, E = mc\u00b2, is only the rest term of a richer structure. Special relativity demands that energy and momentum join space and time as frame-dependent partners with an invariant core: the rest mass. This topic assembles the full set \u2014 total energy E = \u03b3mc\u00b2, kinetic energy K = (\u03b3 \u2212 1)mc\u00b2, momentum p = \u03b3mv \u2014 shows where the classical formulas stop working, and follows the consequences from particle physics to nuclear power and the GPS in your pocket.'
    ],
    sections: [
      {
        heading: 'Rest energy and the full energy formula',
        body: [
          'The centrepiece is mass\u2013energy equivalence: a particle of rest mass m at rest carries energy <strong>E\u2080 = mc\u00b2</strong>. The arithmetic is stupefying \u2014 one milligram of anything holds mc\u00b2 = 10<sup>\u22126</sup> kg \u00d7 (3.0 \u00d7 10\u2078 m/s)\u00b2 \u2248 9 \u00d7 10\u00b9\u2070 J, roughly the chemical energy in 7000 litres of petrol or a small thunderstorm\u2019s worth of lightning. In particle units, the proton\u2019s rest energy is 938.3 MeV and the electron\u2019s a tidy 0.511 MeV \u2014 numbers quoted at every accelerator control room on Earth.',
          'In motion, the total energy is <strong>E = \u03b3mc\u00b2</strong>: rest energy plus kinetic. Splitting off the rest term gives the relativistic kinetic energy <strong>K = (\u03b3 \u2212 1)mc\u00b2</strong>. Expand \u03b3 for small \u03b2 and the classic reappears: K \u2248 \u00bdmv\u00b2 + corrections of order \u00b2\u2074. That is why physics classes used ½mv\u00b2 unchastened for three centuries \u2014 at 30 m/s the correction is one part in 2 \u00d7 10<sup>13</sup>, while at 0.9c (\u03b3 = 2.294) the classical formula captures barely 31% of the proton\u2019s true kinetic energy.'
        ]
      },
      {
        heading: 'Momentum and the energy\u2013momentum relation',
        body: [
          'Momentum needs the same upgrade: <strong>p = \u03b3mv</strong>, which reduces to mv at low speed but grows without bound as \u03b2 \u2192 1 \u2014 nature\u2019s way of letting energy and momentum pile up while speed saturates. A proton at 0.8c carries p = \u03b3\u03b2mc = 1.667 \u00d7 0.8 \u00d7 938.3 MeV/c \u2248 1251 MeV/c, about 6.7 \u00d7 10<sup>\u221219</sup> kg\u00b7m/s. Particle physicists quote momenta in MeV/c precisely to avoid such tiny kilogram numbers.',
          'Energy and momentum are frame-dependent, but they lock into an invariant: <strong>E\u00b2 = (pc)\u00b2 + (mc\u00b2)\u00b2</strong> \u2014 a Minkowski-style hyperbola relating the two. For light (m = 0) it collapses to E = pc: pure momentum-carrying energy with no rest frame. For matter at rest it returns E = mc\u00b2. The relation is how particle experiments reconstruct masses: measure a decay\u2019s energy and momentum budget, and the invariant mass of the missing piece falls out \u2014 the bookkeeping behind essentially every particle discovery, including the Higgs boson.'
        ]
      },
      {
        heading: 'Where ½mv\u00b2 fails, and by how much',
        body: [
          'Set the two kinetic-energy formulas side by side. Up to \u03b2 \u2248 0.1 the curves are graphically identical (difference under 1%). By \u03b2 = 0.3 the classical value is 2% low \u2014 engineers\u2019 territory for ignoring it ends around here. At \u03b2 = 0.5, ½mv\u00b2 is 7% low; at 0.8c, 27% low; at 0.9c, 31% low (380 MeV versus 1214 MeV for a proton); and past \u03b2 = 0.99 the classical formula remains finite while the true K \u2248 6.6 \u00d7 rest energy and climbing. The rule of thumb every accelerator physicist carries: <strong>relativity becomes engineering, not pedantry, somewhere near a third of c</strong>.',
          'The deeper reading of the divergence: kinetic energy does not buy speed indefinitely; it increasingly buys momentum, inertia and \u2014 if you collide it \u2014 new particles. The Large Hadron Collider drives protons to \u03b3 \u2248 7000, i.e. 0.999999991c. The last 9 km/s of speed below c costs roughly 6.5 TeV per proton. Speed saturates; energy does not.'
        ]
      },
      {
        heading: 'E = mc\u00b2 at work: nuclei, annihilations and GPS',
        body: [
          'Mass\u2013energy equivalence is daily technology wherever mass changes. In the Sun, fusing hydrogen to helium converts about 0.7% of the mass into radiation \u2014 four million tonnes of mass leave as light every second. Nuclear power stations split uranium and harvest a similar fraction; the mass of the fission fragments is measurably less than the mass of the original nucleus. Even chemistry quietly obeys: burning methane converts about 10<sup>\u221210</sup> of its mass \u2014 far too little for any balance, which is why the nineteenth century never noticed.',
          'The Global Positioning System closes the chapter\u2019s loop with clocks as much as energy. Satellite clocks are corrected for time dilation (\u22127.2 \u00b5s/day) and gravitational blueshift (+45.7 \u00b5s/day); uncorrected, position errors would accumulate near 10 km per day \u2014 c times 38.5 \u00b5s is about 11.5 km, so every missed microsecond of satellite time is a 300 m error on the ground. And the ultimate application stares back from every PET scan: annihilation of an electron with a positron releases 2 \u00d7 0.511 MeV of back-to-back gamma rays, E = mc\u00b2 turned directly into medical imaging.'
        ]
      }
    ],
    workedExample: {
      problem: 'A proton (rest energy 938.3 MeV) is accelerated to v = 0.9c. (a) Find gamma. (b) Compute its relativistic kinetic energy in MeV. (c) Compare with the classical prediction 0.5 m v-squared, expressed in MeV as 0.5 beta-squared times the rest energy.',
      solution: [
        'Step 1 — given: mc\u00b2 = 938.3 MeV, \u03b2 = 0.9.',
        'Step 2 — (a) \u03b3 = 1/\u221a(1 \u2212 0.81) = 1/\u221a0.19 = 1/0.43589 = 2.294.',
        'Step 3 — (b) relativistic KE: K = (\u03b3 \u2212 1)mc\u00b2 = 1.294 \u00d7 938.3 MeV = 1214 MeV.',
        'Step 4 — (c) classical KE: K\u2091 = \u00bdm\u03b2\u00b2c\u00b2 = 0.5 \u00d7 0.81 \u00d7 938.3 MeV = 380 MeV.',
        'Step 5 — comparison: 380/1214 = 0.31 \u2014 the classical formula captures only 31% of the true kinetic energy at 0.9c. Total energy for completeness: E = \u03b3mc\u00b2 = 2.294 \u00d7 938.3 = 2153 MeV.',
        'Answer: \u03b3 = 2.294; K = 1214 MeV versus the classical 380 MeV. Reasonableness: relativistic K must exceed \u00bdmv\u00b2 (extra terms are positive), and the gap must widen with speed \u2014 both confirmed.'
      ]
    },
    keyPoints: [
      'Rest energy: <strong>E\u2080 = mc\u00b2</strong> \u2014 proton 938.3 MeV, electron 0.511 MeV, 1 mg of matter \u2248 9 \u00d7 10\u00b9\u2070 J.',
      'Total energy <strong>E = \u03b3mc\u00b2</strong>; kinetic energy <strong>K = (\u03b3 \u2212 1)mc\u00b2</strong>; momentum <strong>p = \u03b3mv</strong>.',
      'Invariant energy\u2013momentum relation: <strong>E\u00b2 = (pc)\u00b2 + (mc\u00b2)\u00b2</strong>; for light, E = pc.',
      'K \u2248 \u00bdmv\u00b2 is the low-speed limit (under 1% error below \u03b2 \u2248 0.14... at \u03b2 = 0.1 the error is 0.8%); past \u03b2 \u2248 0.3 the gap becomes engineering-significant.',
      'At 0.9c a proton\u2019s true K is 1214 MeV versus the classical 380 MeV \u2014 relativity is not a refinement there, it is the physics.',
      'As v \u2192 c, \u03b3 \u2192 \u221e: infinite energy would be needed to reach c, so massive particles never attain it.',
      'Applications: solar fusion (0.7% mass \u2192 light), fission reactors, PET scans (2 \u00d7 0.511 MeV gammas), and GPS clock corrections keeping navigation metre-accurate.'
    ],
    misconceptions: [
      { wrong: 'E = mc-squared says mass can be destroyed and turned into energy.', right: 'Mass and energy are not separate substances being exchanged; they are the same conserved quantity bookkept together. In any reaction the total energy (including the energy equivalent of rest mass) is conserved - what changes is how much of it rides as rest mass of the products versus kinetic energy and radiation.' },
      { wrong: 'Objects get heavier as they approach light speed.', right: 'The modern convention keeps rest mass m fixed and lets energy E = gamma m c-squared and momentum p = gamma m v grow. What diverges near c is the energy and momentum, not the invariant rest mass - which is why every frame agrees on a proton being 938.3 MeV worth of rest energy, whatever its speed.' },
      { wrong: 'Relativistic energy formulas only matter to particle physicists.', right: 'They matter wherever mass changes or precision timing travels. GPS satellites correct their clocks for relativistic effects every orbit; PET hospitals image with annihilation energy; and the "lost mass" of nuclear fuel is weighed (via energy output) in every reactor\u2019s accounting.' }
    ],
    checks: [
      {
        q: 'A proton is accelerated from rest to 0.9c. Its kinetic energy is closest to',
        options: ['about 380 MeV (the classical value)', 'about 1214 MeV', 'exactly 938.3 MeV', '938.3 MeV divided by 2.294'],
        answer: 1,
        explain: 'K = (\u03b3 \u2212 1)mc\u00b2 with \u03b3 = 2.294 and mc\u00b2 = 938.3 MeV gives 1.294 \u00d7 938.3 \u2248 1214 MeV. The classical \u00bdmv\u00b2 = 380 MeV is only 31% of the truth at this speed.'
      },
      {
        q: 'Complete annihilation of 1 mg of matter with 1 mg of antimatter would release about',
        options: ['9 \u00d7 10\u2074 J', '9 \u00d7 10\u00b9\u2070 J from the 1 mg, doubled to 1.8 \u00d7 10\u00b9\u00b9 J total', 'zero, since antimatter has negative mass', '3 \u00d7 10\u2078 J'],
        answer: 1,
        explain: 'Each milligram carries mc\u00b2 = 10\u207b\u2076 kg \u00d7 (3 \u00d7 10\u2078 m/s)\u00b2 = 9 \u00d7 10\u00b9\u2070 J, and both masses convert, giving \u2248 1.8 \u00d7 10\u00b9\u00b9 J - roughly 43 kilotonnes of TNT equivalent. Antimatter mass is positive; it is its charge that is reversed.'
      },
      {
        q: 'As a particle\u2019s speed approaches c, its momentum p = \u03b3mv',
        options: ['approaches the value mc', 'decreases back toward zero', 'grows without bound', 'stays constant because v cannot exceed c'],
        answer: 2,
        explain: '\u03b3 \u2192 \u221e as v \u2192 c, so momentum (and energy) diverge while speed saturates. That unbounded momentum bill is the physical reason massive objects are never pushed to light speed.'
      }
    ],
    faq: [
      { q: 'Why do physicists use MeV and MeV/c instead of joules and kg m/s?', a: 'Scale and convenience: a joule is an enormous unit for particles (a proton rest energy is 1.5 x 10^-10 J but a tidy 938.3 MeV), and MeV/c makes the invariant E-squared = (pc)-squared + (mc-squared)-squared trivially checkable by eye on a calculator.' },
      { q: 'Does E = mc-squared apply to things that are not nuclear?', a: 'Yes, universally - it is not a nuclear-only rule. Stretching a spring adds mass (about 10^-15 of a gram per joule); a hot cup of tea is measurably heavier than a cold one in principle (10^-14 kg per kilogram per kelvin). Nuclear and particle reactions simply change mass by the largest fractions, which is why they revealed the law first.' },
      { q: 'If infinite energy is needed to reach c, how do massless photons move at c effortlessly?', a: 'Photons have zero rest mass, so the divergent factor never applies: their energy E = pc is finite at speed c by nature, and there is no frame in which a photon is at rest. The speed limit binds only things with rest mass.' }
    ]
  };
})(window.NERDLYY = window.NERDLYY || {});
