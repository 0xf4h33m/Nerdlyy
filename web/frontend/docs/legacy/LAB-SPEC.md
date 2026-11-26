# Nerdlyy — Lab + Content Expansion Spec (v2, full-curriculum build)

You are implementing the laboratories AND lesson content for **one chapter** of
**Nerdlyy**, a static, zero-build Physics learning platform (vanilla HTML/CSS/JS,
no frameworks, no bundler, must work from `file://` and any static server).

**Canonical root:** `/home/z/my-project/public/nerdlyy/`

The platform already exists: 12-chapter curriculum manifest (129 topics, 130 lab
pages), core pages, progress tracking, quiz engine, graph engine, lab toolkit and
8 working labs. Your chapter's topic pages already exist as shells that load
`js/data/content/ch<N>.js` — your job is to create that content file and build
every lab page assigned to your chapter.

## READ FIRST (in this order)
1. `/home/z/my-project/worklog.md` — what previous agents did (append your entry at the end)
2. `js/data/curriculum.js` — find `module: '<your-chapter-id>'`: your exact topics (ids, names,
   objectives, equations, experiments = lab ids) and lab metadata (name, short, summary, sims)
3. `docs/LAB-SPEC.md` (this file) and `docs/CONTENT-SPEC.md`
4. `css/style.css` — the design system. USE THESE CLASSES. Do not invent new CSS paradigms.
5. `js/core/utils.js` — `NERDLYY.utils` (icon, el, esc, fmt, sci, toast, fitCanvas, clamp, deg2rad)
6. `js/core/progress.js` — `NERDLYY.progress` (markLabComplete, recordPrediction, recordQuiz)
7. `js/core/quiz.js` — `NERDLYY.quiz.render(containerEl, {labId, title, questions, onPass})`
   Question shape: `{q, options:[..], a: index, why: 'explanation shown after answering'}`
8. `js/core/graph.js` — `new NERDLYY.Graph(canvas)` → `.setSeries([{points:[{x,y}],color,label,dashed}], {xLabel,yLabel})`, `.setMarker(x,y,color)`, `.draw()`
9. `js/core/labkit.js` — `bindSlider(id, onParam, labelFn)`, `runButtons({onRun,onPause,onReset})`,
   `makeLoop({subDt,step,draw,onDone})`, `completeButton(labId)`, `prediction({inputId,btnId,resultId,labId,compute})`
10. REFERENCE IMPLEMENTATIONS (copy their patterns exactly):
    - `labs/circuits.html` + `js/labs/circuits.js` + `js/physics/circuits.js` + `test/circuits.test.js` (2D lab)
    - `labs/newtons-laws.html` + `js/labs/newtons-laws.js` (sliders + run + graphs)
11. `/home/z/my-project/scripts/legacy-content/*.js` — older module-level lesson prose you should
    MINE, adapt and expand for your chapter's topics where relevant (do not copy wholesale).

## STRICT RULES
- **Create ONLY files assigned to you** (your chapter's labs, physics, tests, content file).
  NEVER modify shared files: `css/style.css`, `js/core/*`, `js/data/curriculum.js`,
  `js/pages/*`, `index.html`, `labs.html`, `curriculum.html`, `about.html`, `topics/*`,
  other chapters' labs. If a shared change seems needed, note it in your final report.
- No external network resources, no CDNs, no new libraries. Everything local and relative.
- No emoji anywhere. Use `NERDLYY.utils.icon(name)` (names: atom, book, flask, play, pause,
  reset, arrow, check, chart, info, warn, target, bolt, orbit, camera, search, menu, home, ask).
- All displayed numbers must carry units (m, m/s, N, J, W, V, A, Ω, Hz, Pa, K, MeV …).
- Physics must be PURE and Node-testable; rendering strictly separate.
- No `alert()/confirm()`; use `NERDLYY.utils.toast(msg, 'ok'|'info'|'warn')`.
- Guard every division against zero; clamp slider ranges; validate numeric inputs.
- Canvas sizing: call `U.fitCanvas(canvas)` on init and resize (see reference labs).
- The site is dark-ink-on-paper themed (`--paper #FAF8F3`, ink `#172747`, coral `#FF6B50`,
  blue `#8DB5F4`, mint `#9DD9C7`). Canvas backgrounds: white/`#fff` or `#FAF8F3`; tracks/grid
  in light grays or `#E7E1D5`; objects in ink/coral/blue/mint; labels readable (12px+, ink).
- Reduced motion: wrap non-essential animation in a `matchMedia('(prefers-reduced-motion: reduce)')`
  check when cheap (paused-by-default labs are fine).

## File pattern per lab (example lab id `demo`, chapter 4)
- `labs/demo.html` — page shell (template below)
- `js/physics/demo.js` — pure physics, NO DOM/canvas:
  `(function(N){ ... })(typeof window!=='undefined'?(window.NERDLYY=window.NERDLYY||{}):(globalThis.NERDLYY=globalThis.NERDLYY||{}));`
- `js/labs/demo.js` — rendering + UI wiring + quiz (DOMContentLoaded)
- `test/demo.test.js` — Node test: load physics with
  `eval(fs.readFileSync('.../js/physics/demo.js','utf8'))`, assert against HAND-CALCULATED
  values (independent arithmetic written as comments). End `process.exit(failures?1:0)`.
  Run it: `cd /home/z/my-project/public/nerdlyy && node test/demo.test.js`
- Some chapters have lab "modes" (two topics share one engine, e.g. vectors-addition /
  vector-components / vector-products). Then: one `js/physics/vectors.js` engine + one
  `js/labs/vectors.js` app reading `window.LAB_CONFIG = {mode:'components'}` set by each
  page's inline script — but each topic still gets its OWN html page with its OWN title,
  learn section, controls focus and quiz. Tests cover every mode.

## Lab page requirements (every lab, no exceptions)
1. **Head** (copy from `labs/circuits.html`): charset, viewport, description, title
   `LAB NAME — Nerdlyy`, theme-color `#172747`, OG/Twitter cards with
   `../assets/brand/social-preview.png`, favicon `../assets/img/favicon.ico`,
   apple-touch-icon, manifest `../assets/web/site.webmanifest`, stylesheet, scripts:
   utils, progress, curriculum, nav, graph, quiz, labkit, your physics, your lab app.
2. **Body** (`data-page="lab" data-root="../"`): header div, crumbs
   Home / Laboratories / LAB NAME, `.page-head` with badges
   (`Interactive experiment — complete` + `Chapter N · CHAPTER NAME`), h1, desc (from
   curriculum lab `short`), meta-row linking the topic lesson (`topics/<id>.html`) and labs.html.
3. **Subnav**: `#learn` (1 · Learn), `#experiment` (2 · Experiment), `#understand` (3 · Understand).
4. **Learn section**: 2–3 paragraphs teaching the physics (plain language + precision),
   `.eq-list` with the key equations, optionally a `.note note-info` for model assumptions.
5. **Experiment section**: canvas visualization (`.panel` with `.panel-head` title +
   `.panel-body`), control panel (sliders/inputs via `.slider`/`.num-input`/`.btn` classes —
   copy structure from newtons-laws.html), live readouts (`.kv` measurement rows or a
   `.data-table`), Run/Pause/Reset buttons, a **prediction challenge** (`labkit.prediction`)
   where a numeric prediction is meaningful, and a guided investigation prompt
   (`.note note-warn` "Try this").
6. **Understand section**: `NERDLYY.quiz.render` with 3 questions (each with `why`
   explanations), then `<button id="complete-btn">` wired via `labkit.completeButton('<lab-id>')`.
7. Every interactive control must alter real model variables. No dead buttons.
8. Verify: `node --check` every JS file you wrote; run your tests; open the page with the
   agent-browser CLI if available (`agent-browser` skill) and fix any console error.

## Content file: js/data/content/ch<N>.js
See `docs/CONTENT-SPEC.md`. One file registers `N.content` entries for EVERY topic of
your chapter (keyed by topic id, exactly as in curriculum.js). 600–900 words of prose
per topic + quiz. The topic shells already load this file.

## Honesty requirements
- Simulations of models (GW detector, binary inspirals, artificial gravity, QFT/string)
  must say clearly they are models, not measurements; string theory must be labelled
  speculative/unproven.
- Never claim a value is "guaranteed in board exams".
- Where a formula is an idealization (no air resistance, ideal gas, point charges…),
  state the assumption in the lab UI or Learn section.

## When you finish
1. Run ALL your tests: `cd /home/z/my-project/public/nerdlyy && for f in test/<your>*.test.js; do node $f; done`
2. Run `node test/run-all.js` (it auto-discovers every test file — all must pass, including
   pre-existing ones you did not touch).
3. Append your worklog entry to `/home/z/my-project/worklog.md` (template at its bottom):
   Task ID, Agent, Task, Work Log bullets, Stage Summary.
4. Report: files created, test results, any physics values you verified by hand, any
   shared-file issues you noticed.
