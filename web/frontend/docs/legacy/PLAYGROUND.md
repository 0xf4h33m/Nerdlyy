# Nerdlyy Physics Playground

A procedural 3D scientific workshop built into the Nerdlyy site: place detailed
laboratory equipment in a scene editor, wire real circuits that are solved by a
modified-nodal-analysis engine, type equations into the **Equation Studio** and
see them rendered as 2D graphs and glowing 3D bench curves, and inspect results
on live model displays.

Pages:

- `playground.html` — the workshop (catalogue, 3D scene editor, inspector,
  circuit panel, Equation Studio + advanced console)
- `model-gallery.html` — every registered model with live previews and the
  full in-browser quality audit

Everything below is generated **by application code** — no downloaded model
files, no flat images pretending to be 3D, no emoji props.

## Architecture

```
js/playground/
  core/
    materials.js   cached PBR material library (metals, ceramics, glass, PCB…)
    textures.js    procedural CanvasTextures (labels, scales, LCDs, breadboard
                   faces, IC tops) — Node-safe (returns null without a DOM)
    part.js        geometry builders: rounded boxes, helical springs/coils,
                   toroid windings, gears, screws, knobs, binding posts,
                   croc clips, terminal markers (PT.mark), live screens
  models/          model factories by discipline
    electronics.js                passives (resistors, caps, inductors,
                                  transformer, switches, pots, LDR, LEDs…)
    electronics-semiconductors.js BJTs, MOSFET, JFET, op-amp, 555, logic,
                                  regulator, optocoupler, thyristor…
    electronics-workbench.js      breadboards, perfboard, PCB, headers,
                                  jumpers, banana/croc leads, batteries, tools
    instruments.js                bench PSU, oscilloscope, DMM/analog meters,
                                  function generator, LCR meter, electronic
                                  load, variac, breaker panel, probes, clamp
    mechanics.js                  36 models: pendulums, gears, flywheel,
                                  gyroscope, tensile frame, Newton's cradle…
    optics.js / waves.js          lenses (real curved glass), mirrors, prisms,
                                  benches, laser, gratings; forks, pipes,
                                  ripple tank, speakers, AF generator
    fluids.js / thermodynamics.js glassware with separate liquid meshes,
                                  venturi, gauges, pumps; calorimeter,
                                  Stirling engine, refrigeration trainer…
    magnetism.js                  coils with real windings, motors/generators,
                                  relays, CRT, Helmholtz coils, galvanometer
    astronomy.js / modern.js      Earth/Moon/Sun, orrery, telescopes, rockets;
                                  Bohr atom (schematic), Geiger counter,
                                  cloud chamber, detector stack, interferometer
  model-registry.js  catalogue + `createModel(id)` + `audit()` quality gate
  circuit.js         MNA solver: DC (Newton + SPICE pnjlim), backward-Euler
                     transient, complex small-signal AC sweep, diagnostics
  gizmo.js           translate/rotate/scale manipulator (camera-plane drag,
                     numeric snapping, hover/active feedback)
  engine.js          scene editor: picking, wires, netlist building, result
                     application (LED glow, motor spin, meter displays),
                     undo/redo, save/load, screenshots
  terminal.js        restricted command DSL (tokenizer → parser → evaluator;
                     no eval/new Function), SI units + dimensional checking,
                     equations, validated parameter bindings
  equation-studio.js friendly maths box: type sin(x) → 2D graph + glowing
                     3D curve on the bench; example chips; routes commands
                     and SI-unit arithmetic to the advanced console
  ui.js              panels: toolbar (incl. fullscreen), catalogue, inspector,
                     circuit panel, plots, toasts, keyboard shortcuts
  main.js            bootstrap      gallery.js  gallery page bootstrap
```

## Model catalogue

207 models across 10 categories (electronics 52 · mechanics 36 · fluids 22 ·
optics 21 · magnetism 17 · thermodynamics 15 · waves 14 · instruments 11 ·
astronomy 11 · modern 8). Every model:

- is assembled from composite parts (body + hardware + labels + terminals) —
  coils are real helical/toroidal tube geometry, gears have real teeth,
  scales are readable CanvasTextures
- carries a stable registry id, category, description, tags
- declares its parameters (with ranges/defaults) and simulation metadata
- records its terminals with `PT.mark()` so connector metadata, the wire
  system and the audits can never drift apart

`model-registry.audit()` instantiates **every** model and checks: construction,
non-empty geometry, valid materials, finite transforms, plausible bounding
boxes, triangle budgets, declared-vs-marked terminal agreement, duplicate ids.
It runs in Node (`test/playground-models.test.js`) and in the browser
(model-gallery page, "Audit" line at the top).

## Electrical simulation — what is real

The solver (`js/playground/circuit.js`) works on pure JSON netlists and is
fully covered by hand-computed tests. Supported elements:

- resistors, lamps, motors, speakers, heaters, fuses (with blow detection)
- potentiometers (3-terminal), switches (SPST/SPDT), push buttons
- voltage sources (with optional internal resistance), current sources,
  AC/function-generator sources (sine/square/triangle, DC offset)
- capacitors, inductors (backward-Euler companions in transient)
- diodes, LEDs (emission calibrated to forward current), Zeners (reverse
  breakdown), bridge rectifiers (expanded internally)
- BJTs (Ebers-Moll), MOSFETs and JFETs (square-law), op-amps (finite gain,
  Thevenin output resistance, rail clamping), 3-terminal regulators
- LDRs (light-dependent) and NTC thermistors (exponential models)
- meters (voltmeter/ammeter modes), relays (coil + switched contacts),
  transformers (winding-resistance DC model)

Analyses: **DC** operating point (damped Newton with SPICE-style junction
voltage limiting), **transient** (backward Euler, user timestep/duration,
full node/branch probe histories), **AC** (log frequency sweep, small-signal
phasors, magnitude/phase response).

Diagnostics never fabricate answers: missing ground, floating nodes, singular
matrices (source loops / shorts) and non-convergence return structured errors
with actionable hints. Blown fuses are reported as warnings.

**Honest scope:** components whose registry metadata has no simulation model
(555 timer, logic ICs, optocoupler, thyristor, laser module, photodiode) are
detailed visual models; the UI and terminal report them as "not electrically
simulated" rather than animating fake numbers. Mechanical apparatus (pendulums,
gyroscopes, etc.) is visually placeable; quantitative mechanics lives in the
dedicated lesson laboratories, which remain untouched. The Bohr atom model is
explicitly labelled a schematic teaching model in its registry description.

## Scene editor

- click to select; Move/Rotate/Scale gizmo (G/R/S keys) with 15° rotation and
  0.05 m translation snapping (toggleable), plane handles and centre free-move
- Wire mode (W): terminal markers become visible; click two terminals to
  connect; coloured sagging wire tubes re-route automatically as objects move
- duplicate (Ctrl+D), delete (X or Delete), rename, undo/redo (Ctrl+Z/Y, 60 levels)
- save/load to browser storage; export/import scene JSON; PNG screenshot
- inspector: numeric transforms, per-model parameters (ranges enforced),
  terminal list, simulation metadata

## Physical placement rules

Parts are constrained to the tabletop footprint. Drag or use X/Z coordinates to move them across the bench; the Y coordinate is read-only in the inspector and the vertical translate handles are disabled. Dropping the centre of a part over another model rests it on that model, otherwise it rests on the experiment mat. This prevents accidental free-air placement while still allowing simple stacking for experiments. The terminal's `object.move(id, x, y, z)` reports the final supported position; Y is resolved by the support surface.

## Equation Studio & advanced console

The **Equation Studio** is the default surface below the 3D view (replacing the
old always-open console — the terminal felt like a Linux shell and was hard to
use). Type any expression in one variable and it renders instantly:

- a crisp 2D graph (device-pixel-ratio aware, hover shows `x`/`y` values), and
- a glowing 3D tube curve dropped onto the lab bench (rebuilt on bench change).

Domain/window handling is automatic: the plot scans ±2π, then ±10, then ±100
until numbers appear, trims to the finite span (`sqrt(x)` starts at 0), and
percentile-clips the y-window so `tan(x)` and `1/x` stay readable. Plain
arithmetic (with or without SI units, e.g. `2.2V * 4.7k`) answers inline.
Assignments (`x = 5`) and scene commands route to the **Advanced console**,
which keeps the full restricted command language:

```
demo("divider")                         object.create("capacitor-electrolytic")
object.move("r_1", 5cm, 0, 0)           object.set("r_1", "resistance", 4.7k)
wire.connect("psu_1.plus", "r_1.a")     object.models("inductor")
experiment.run()                        experiment.run("tran", 0.5)
measure.voltage("r_1.b")                measure.current("led_1")
plot.add("v(c_1.plus)")                 scene.save() / scene.load()
equation.define("ohm", "V = I * R")     equation.eval("ohm", I=2, R=10)
equation.bind("l_1.inductance", "1/(4*pi^2*f^2*C)", f=1k, C=100nF)
help  ·  help "wire."  ·  clear  ·  about
```

Numbers carry SI units with dimensional checking (`2kohm * 10mA` → 20 V;
`2V + 3A` is an error; `sqrt(4m^2)` → 2 m works, `sqrt(4V)` does not).
`equation.bind` drives experiment parameters through validated expressions
re-evaluated before every run. Command history (↑/↓), Tab autocomplete,
"did you mean" suggestions, and `help` documentation for every command.

## Tests

- `test/playground-models.test.js` — instantiates all 207 models in Node,
  asserts registry invariants and per-category coverage floors
- `test/playground-circuit.test.js` — ~45 hand-computed solver checks
  (dividers, power balance, RC/RL time constants, AC −3 dB point, zener
  regulation, LED current, BJT saturation, MOSFET switching, op-amp gain,
  fuse blowing, diagnostics)
- `test/playground-terminal.test.js` — parser/evaluator, units and dimension
  errors, commands with a mock engine, autocomplete, and a source scan that
  fails if `eval()`/`new Function` appear in the terminal implementation
- `test/equation-studio.test.js` — every example chip plots real data, routing
  (plot vs number vs advanced console), domain/y-window robustness
  (sqrt, 1/x, tan), exact maths through the shared parser, and the same
  no-eval source scan for the studio

Run everything with `node test/run-all.js` (the playground suites join the
existing 119 files automatically).

## Performance notes

- geometry/material sharing through caches; instanced grids avoided in favour
  of baked textures where cheaper
- live canvas screens (LCDs, oscilloscope) redraw only when values change
- shadows from a single tight key light; pixel ratio clamped to 2
- deleted objects dispose their unique geometries; shared assets persist
- gallery renders previews through one shared offscreen renderer

## Simple editing controls

The playground supports Blender-style selection transforms: **G** for move, **R** for rotate, **S** for scale, and **X** (or Delete) to delete the selected object. Use **Ctrl+Z** to undo a deletion. **Shift+G** toggles the grid. The toolbar buttons show the same keycaps, and the **Ask AI** button sends the current bench and selected model context to Nerdlyy AI Teacher.


## Beginner-friendly quick starts

The playground launcher contains seven workbenches and 17 ready-made guided experiment cards. Search by topic to open a staged scene, focus the relevant apparatus, and see short step-by-step instructions with a link to the existing lesson. These cards guide exploration; a scene is not described as a quantitative simulation unless the circuit solver or linked lesson actually supplies those results.

Controls use Blender-style shortcuts: **G** move, **R** rotate, **S** scale, and **X** delete (or Delete). **Shift+G** toggles the grid. Object selection and hover use a dark ink outline plus a Nerdlyy coral/blue edge for visibility; the playground keeps the site's original light/coral palette.
