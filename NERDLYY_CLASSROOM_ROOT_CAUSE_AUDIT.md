# Nerdlyy Classroom — Root-Cause Audit

**Scope:** `web/frontend` classroom (`/classroom`, `/room`), primary room + Future Learning Studio.
**Method:** static code trace (full read of the render/board/camera/animation paths), GLB header inspection, existing unit tests run, logic repro script. No production code modified. No deployment, migration, or push.
**Date:** 2026-12-10. **Commit context:** HEAD `82004e4` (local worktree also has uncommitted changes in `ImmersiveRoom.tsx`, `SiteHeader`, `NerdlyyAgent`, etc. — findings below are against the worktree files as read).

> Rules honoured: no code changed, nothing deleted/reset, user changes preserved, no mock result presented as runtime proof. Anything that needs a browser on the target hardware is marked *unreproduced* — not claimed passed.

---

## 1. Executive summary

The classroom is **one React component (`ImmersiveRoom`, 2,182 lines) driving two completely different renderers**, with camera + board state owned in three places at once. Most reported symptoms collapse into **four root-cause clusters**, not dozens of independent bugs:

| Cluster | One-line cause | Explains |
|---|---|---|
| **RC-1 Dual ownership / hidden-renderer proxy** | In Future mode the visible scene is an `<iframe>` (Three.js, `pointer-events:none`, z-1) *under* a still-mounted hidden `<model-viewer>` (z-2) that owns all pointer input and *proxies* camera state into the iframe. Two WebGL contexts, two cameras, one source of truth split across a postMessage-less bridge. | Future zoom/orbit fighting, slow/stuttery camera, double GPU memory on HD 620, “controls feel dead”, inconsistent framing |
| **RC-2 Double pagination / double board ownership** | Parent paginates text (`paginateTeachingBoardContent`) then the Future iframe *re-wraps char-by-char* and *shifts-discards* lines beyond 8. Board contract exists twice with different geometry. | Future board blank/stale/truncated, page flicker, missing lines, board “not working” |
| **RC-3 Camera constraint mismatch** | Parent presets allow polar φ=90° (`close`); Future `OrbitControls.maxPolarAngle = 89.1°`, and `setCameraState()` sets the camera then immediately calls `controls.update()` which re-clamps it. Zoom radius ranges also differ per room (12.2 m vs 23 m) with conversion through a 0–150 slider shared by both. | Zoom jumps/snaps back, preset framing differs room-to-room, zoom slider “does nothing” near limits |
| **RC-4 Two divergent colour/lighting pipelines** | Primary: model-viewer + HDR IBL + ACES @ exposure 0.8 + runtime material remapping (`classroomColorCorrection`). Future: procedural Three.js + PNG env + ACES @ ~1.04–1.14 + hemisphere/daylight/spots, tier-dependent. Same room *concept*, zero shared pipeline values. | Washed-out/whitish GLB in one room but not the other, colour inconsistency, brightness differences |

**Teacher animation** is comparatively sound (single controller + commander with turn-scoping and dedupe; 17 existing unit tests pass). Its failures are mostly *downstream* of RC-1 (in Future mode the Teacher still lives in the hidden model-viewer, so animation state and visual room state are in different renderers).

**Performance on the target (i5-7300U / HD 620 / ~11 GB):** the primary room is *designed* for this hardware (tier scoring explicitly penalises Intel HD 4xx–6xx; HD 620 scores ≈ **efficient**, ~42–55 depending on reported `deviceMemory`). The Future room defeats that design: it runs the full primary GLB Teacher (233 k tris, 197 clips, 8 MB) *plus* a second full Three.js scene in an iframe. That is the single largest avoidable GPU/memory cost — an implementation defect, not a hardware limit.

**Not reproduced in a browser:** live-site behaviour (sandbox blocked `nerdlyy.tech` by allowlist, HTTP 403), FPS on HD 620, and WebGL context-loss recovery under pressure. See §15–16. Static evidence for RC-1…RC-4 is strong (exact lines cited); the *magnitude* on real hardware remains unmeasured.

---

## 2. Classroom architecture and dependency map

```mermaid
flowchart TD
  subgraph Routes
    C[/ "app/classroom/page.tsx" /] --> IR
    R[/ "app/room/page.tsx" /] --> IR
  end
  IR[ImmersiveRoom.tsx 2182 LOC<br/>lesson state, camera state, board state, voice, speech]
  IR --> MV[ModelViewer.tsx 1260 LOC<br/>@google/model-viewer wrapper]
  MV --> GLB1[room-v3.glb 2.18MB<br/>62 meshes, 53 mats, 57k tris, 0 anims]
  MV --> GLB2[teacher-room-v2.glb 8.09MB<br/>71 meshes, 197 clips, 233k tris]
  IR --> TBC[TeachingBoardCanvas.tsx 1658 LOC<br/>primary board: 2048px canvas -> MAT_BOARD_SCREEN]
  IR --> TAC[teacherAnimationController.ts 642 LOC]
  IR --> CMD[teacherAnimationCommander.ts 158 LOC]
  TAC --> MV
  IR -->|bridge: direct property calls| FUT[public/rooms/future-learning-studio/app.js 1920 LOC<br/>procedural Three.js in iframe]
  FUT --> THREE[vendor/three-runtime.js 728K + embedded-assets.js 1.8M]
  IR --> API[/api/sessions -> /api/lesson SSE<br/>or guest /api/ai-teacher/]
  IR --> VOICE[ClassroomLiveVoice.ts 490 LOC]
  IR --> PERF[classroomPerformance.ts 430 LOC<br/>tier scoring]
  IR --> PREF[classroomPreferences.ts<br/>localStorage prefs via userPreferences]
```

**Entry/gating (verified):** `/classroom` and `/room` both render `<ImmersiveRoom/>` and gate identically (open room; auth enforced server-side on `/api/sessions` + `/api/lesson`; guests use `/api/ai-teacher` quota). This matches the already-applied `nerdlyy-classroom-fixes.patch` (guest 401 → `/api/ai-teacher` fallback, question preserved on preflight failure, `retryAfterSeconds` clamp, migration `20261209100000`). **That patch is in the worktree, not in HEAD** — deployment status could not be verified from here (§16).

**Shared vs separate:**

- Shared: `ImmersiveRoom` shell (composer, modes Text/Voice/Text-to-Voice, POV bar, zoom slider, board pager UI, settings), lesson pipeline, speech chunking, `classroomPreferences`, tier *intent*.
- Separate: renderer (model-viewer/GLB vs raw Three.js/procedural), board renderer (hotspot canvas texture vs 8 canvas strips), camera (model-viewer orbit vs OrbitControls in iframe — *proxied*, see RC-1), lighting, quality implementation (same tier names, different budgets).

`ai-system/*` (brain/board/renderer packages) is **not** in the classroom render path; only `dist` artefacts matched the grep. The board contract that matters is the one between `ImmersiveRoom` ↔ `TeachingBoardCanvas` (primary) and `ImmersiveRoom` ↔ iframe bridge (future).

---

## 3. Primary room investigation

**Path:** `ModelViewer(src=room-v3.glb, extraModel=teacher-room-v2.glb)` + `TeachingBoardCanvas` as a model-viewer hotspot.

- **Board (primary):** `TeachingBoardCanvas` renders to a 2048×1152 canvas (`1600×900 × 1.28`), mirrors X (baked GLB U is reversed), attaches via `createCanvasTexture()` to material `MAT_BOARD_SCREEN` (base-colour + emissive slots), retries up to 180 RAFs, rebinds on every viewer `load` (room load, then Teacher load rebuilds the scene graph). Teardown disposes the texture. This path is coherent; its known fragility is the 180-retry silent give-up (`console.warn` only, §6).
- **Camera (primary):** model-viewer owns orbit/zoom; parent derives `cameraOrbit/cameraTarget/FOV` strings from POV presets + zoom override + optional custom direction; `minCameraOrbit="-18deg 70deg 5.2m"`, `maxCameraOrbit="18deg 96deg 15.5m"` (but slider radius max is 12.2 m — see RC-3 note). Pan disabled.
- **Teacher (primary):** extra-model at offset `4.75 0 -4.25`, scale 1.45. Controller picks clips by role from the 197-clip library with body/face lanes, crossfade 0.18 s, ambient presence sequence gated by profile.
- **Colour (primary):** HDR `/nerdlyy/studio/nerdlyy-web-ibl-52.hdr` (462 KB) unless tier forbids HDR, `toneMapping=aces`, `exposure=0.8`, `shadowIntensity=0` from the room (profile-driven in ModelViewer), plus `applyClassroomColorCorrection()` remapping ~20 named materials (walls deepened, ceiling emissive `#151B22`, board emissive forced black). Reveal is gated on correction completion — first visible frame is corrected; if correction hangs, loader hangs with it (fallback timer exists).

---

## 4. Future room investigation

**Path:** iframe `/rooms/future-learning-studio/index.html?embed=1` → `app.js` builds the *entire room procedurally* (boxes/cylinders/tubes, merged static batches), its own `WebGLRenderer`, `PerspectiveCamera(55°)`, `OrbitControls`, 8-strip canvas board, tiered lighting rig. Parent talks to it only via `window.__NERDLLY_ROOM_TEST__` bridge (`setCameraState`, `setLiveBoardText/append/clear`, `setBoardTheme`, `setQualityPreference`, `ready`).

Critical properties (all verified in source):

1. `iframe` has `pointer-events:none` and `z-index:1`; the hidden model-viewer `.scene` has `z-index:2` and sits *on top*. **All pointer/wheel input lands on the invisible model-viewer**, never on the Future scene's canvas. The Future `OrbitControls` (with its own damping, itself enabled) therefore receives *no* native input in embedded mode — it is a pure *display* camera driven by proxy calls.
2. The model-viewer stays fully mounted in Future mode: primary room mesh hidden via private Symbol(scene) `models[0].visible=false`, but the Teacher extra-model (`models[1]`, 233 k tris) remains loaded and animated — necessarily, since the Future scene has no Teacher at all. **Both WebGL contexts live simultaneously** (two canvases, two GL stacks, plus 1.8 MB embedded assets + 728 KB three-runtime already parsed).
3. Board: parent paginates → iframe re-wraps + shift-discards (§6).
4. Camera: parent is source of truth; `setCameraState` applies clamped distance but then `controls.update()` re-derives spherical from OrbitControls' internal state and clamps polar to `maxPolarAngle` — the fight in RC-3.
5. Render loop is *on-demand* (`scheduleRender`, renders only on change/stream/tween, pauses on `document.hidden`, throttled by tier `targetFps`). Good for idle cost; means a missed `scheduleRender` = frozen frame (the try/finally in `animate()` already fixed one such stuck-flag bug).
6. Lifecycle: **no teardown at all** — no `pagehide`/`beforeunload` dispose, geometries/materials/textures never disposed (only merge-time cache cleanup), `ResizeObserver` never disconnected. In an iframe this is mostly reclaimed on navigation… *except* the iframe is created/destroyed by React room-switching while the parent page lives, and `handleFutureRoomFrameLoad` resets `futureBoardTextRef` synchronously while the new bridge may not be ready for up to ~6 s (poll 120×50 ms, then silently `setFutureRoomReady(false)` forever — no retry, no user-visible error).

---

## 5. Room-to-room comparison

| Axis | Primary (classic) | Future Learning Studio | Consequence |
|---|---|---|---|
| Renderer | `@google/model-viewer` (internal Three) | Raw Three.js r1xx in iframe, `vendor/three-runtime.js` | Two GL contexts alive in Future mode (RC-1) |
| Room source | `room-v3.glb` 2.18 MB, 57 k tris, 53 baked mats, 117 textures | Procedural boxes/cylinders/tubes + 512² maps + merged batches | Different silhouette/material response by construction |
| Teacher | GLB extra-model, 197 clips | *Same hidden GLB* (no teacher in iframe) | Animation ≠ visible room renderer in Future mode |
| Board surface | One 2048×1152 CanvasTexture on `MAT_BOARD_SCREEN`; X-mirrored | 8 strips × 1536×104 canvases on planes + header strip; group `visible=false` until first flush | Two board contracts (RC-2) |
| Board pagination owner | `TeachingBoardCanvas.paginateBoardText` (measure-cache, grapheme splitter) | Parent pre-paginates (8 lines) **and** iframe re-wraps + shifts | Double processing, divergent line breaks |
| Camera owner | model-viewer orbit (native input) | Parent model-viewer (hidden!) proxies → `setCameraState` → OrbitControls (display-only) | RC-1 + RC-3 |
| Radius range | Slider 5.2–12.2 m; viewer max 15.5 m | Slider 5.2–23 m; controls maxDistance 23 | Shared 0–150 slider means different dolly speed/scale per room |
| Polar limits | Viewer 70°–96° | `min 0.12 rad … max 89.1°` (π·0.495) | `close` preset φ=90° illegal in Future (RC-3) |
| Tone/exposure | ACES, exposure 0.8, HDR IBL (`ibl-52`) or neutral | ACES, exposure 1.14→tier 1.04–1.06, PNG env, `environmentIntensity` 0.46–0.72 | RC-4 washout differs per room |
| Lights | model-viewer env + profile shadow | Hemisphere + directional + 4 spots (tier-gated) + env | Future: up to 6 dynamic lights; primary: env-driven |
| Shadows | Profile `shadowIntensity` 0–0.36 | Tier-gated PCFSoft 2048²→off | Different grounding/contact look |
| Quality tiers | `classroomPerformance.ts` (DPR floor 31–100%, blindAu… tier presets) | Duplicate `GRAPHICS_PROFILES` in `app.js`, same tier *names* | Two implementations to keep in sync; parent pushes only `qualityPreference` string |
| Idle render | model-viewer on-demand-ish | Explicit on-demand + visibility pause | Future cheaper at idle, primary cheaper overall (one context) |
| Cleanup | Viewer listeners/timers removed; board texture disposed | Nothing disposed; observer/listeners leak per frame-load | RC-1 lifecycle tail |

---

## 6. Board system investigation

### Primary path (trace)
`streamText` (flushed every `boardPublishIntervalMs` 32–72 ms by tier) → `TeachingBoardCanvas` repaint RAF loop (typewriter reveal by grapheme) → offscreen 2048 canvas → mirror-publish into model-viewer CanvasTexture → `MAT_BOARD_SCREEN` base+emissive slots. Pagination via cached line-layout maps. Works *if* material attaches within 180 RAF retries.

### Future path (trace)
`streamText/answer` → effect `ImmersiveRoom.tsx:1622` → `paginateTeachingBoardContent(source,false,8,1432,42/34,58)` → page string → prefix-test vs `futureBoardTextRef` → `appendLiveBoardText(suffix)` or `setLiveBoardText(page)` → iframe `pendingText` → next `animate()` → `flushLiveBoardText(now)` (throttled 30–90 ms by tier) → char-by-char re-wrap at 1432 px → **if lines > 8: `lines.shift()` (top line discarded)** → draw changed strips → `texture.needsUpdate` → render.

### Confirmed defects

**F-BOARD-1 (RC-2, High, Future) — Double pagination with divergent geometry.**
Parent paginates for an 8-line page; iframe then re-wraps the *page text* again against its own measure context and *scrolls by discarding* lines past 8. The two wrappers use different fonts/metrics (parent probe: 42/34-scaled classic metrics at width 1432; iframe: `600 42px Inter` measure). Result: line breaks differ from what the pager counted, pages overflow the 8 strips, and overflow *deletes* the top line instead of paginating — silently. The comment at `ImmersiveRoom.tsx:1628` (“never silently discarded”) describes the parent's intent; the iframe violates it.

**F-BOARD-2 (RC-2, High, Future) — Prefix-append breaks as pages shift during streaming.**
While streaming, page boundaries move as text grows. `nextText.startsWith(previousText)` frequently fails → `setLiveBoardText` → `fullRedraw` (all 8 strips re-uploaded). Conversely when it succeeds, only the delta is appended — but the iframe re-wrap of (previous+delta) need not equal parent(previous)+delta, so displayed wrapping drifts from the pager's. Symptom: flicker/redraw bursts + wrapped-line glitches mid-answer.

**F-BOARD-3 (RC-2, Medium, Future) — Silent dead-board window.**
Board effects gate on `futureRoomReady`. Ready-poll gives up after ~6 s (120×50 ms) with no retry and no UI signal; any lesson started before ready has its board updates dropped (text still goes to `answer` pane). Also `handleFutureRoomFrameLoad` zeroes `futureBoardTextRef` immediately; if ready lags, the first effect after ready re-sends the *current page only* — earlier pages/context lost without notice.

**F-BOARD-4 (Low, Primary) — 180-retry silent give-up.**
If `MAT_BOARD_SCREEN` never resolves (≥180 RAFs ≈ 3 s), primary board warns to console only; learner sees a blank board with no fallback message. Baked-name matching (`__BAKED_`, `BOARD_SCREEN_SURFACE`) mitigates but does not surface failure.

*Cosmetic, not stability:* header strip (“TEACHER / LIVE EXPLANATION”) and 42 px glyphs at 1536 px wide are small at wide framing — readability, not correctness.

---

## 7. Camera and zoom investigation

Ownership chain in Future mode:
`slider/drag/wheel on hidden model-viewer` → parent state (`zoomOverride`, `sharedCameraState`, `povOverride`) → derived `cameraOrbit/cameraTarget/FOV` strings → **both** (a) hidden viewer props and (b) effect `ImmersiveRoom.tsx:1757` parses those strings back to numbers → spherical→Cartesian → `bridge.setCameraState` → iframe OrbitControls clamps + `controls.update()`.

**F-CAM-1 (RC-1+RC-3, Critical, Future) — Two cameras, one hidden master.**
The *visible* camera (iframe) never receives input; the *input* camera (hidden model-viewer) is never seen. Every gesture round-trips: model-viewer damping → `camera-change` (gated by `cameraGestureActiveRef` + `futureRoomCameraInitializedRef`) → `syncFutureRoomCamera` → `setCameraState` → OrbitControls `update()` (its own damping state from the *previous* call) → render. Any dropped `camera-change` (flags not yet set, viewer not loaded, programmatic update suppressed) desyncs the two cameras permanently until a preset/slider change forces a resync. This is the “zoom behaves incorrectly” report: steps are lost, then snap.

**F-CAM-2 (RC-3, High, Future) — Polar clamp fight on `close`.**
Parent `FUTURE_ROOM_PRESETS.close.phi = 90`; iframe `maxPolarAngle = π·0.495 = 89.1°`. `setCameraState` positions the camera at φ=90°, then `controls.update()` clamps spherical φ to 89.1° and rewrites position/target-derived state — the preset can never land as authored; framing differs from primary `close` (viewer allows 96°). Same class of bug, milder: parent `wide` radius 17.4 m is legal (≤23) but primary slider mapping caps at 12.2 m, so the shared slider's meaning changes when switching rooms (`zoomOverride` is keyed by room — correct — but preset→slider conversion uses different ranges per room, and `mobileFitRadius` can exceed 23 m on narrow viewports, producing a radius the iframe then clamps to 23 ≠ parent's belief).

**F-CAM-3 (RC-3, Medium, Both) — String-roundtrip state.**
Camera truth is serialised to `"theta phi radius"` + `"x y z"` strings, rendered into model-viewer props, then re-parsed with `parseFloat`. Precision loss is negligible; *ownership* loss is not: three writers (slider handler, `commitCameraSnapshot`, preset chooser) + two override records (`povOverride`, `zoomOverride`, `lastPresetOverride`) keyed by `defaultId` — stale overrides survive correctly only because of the keying discipline. Any new writer that forgets the key reintroduces snap-back bugs. This is fragile-by-design, currently held together by convention.

**F-CAM-4 (Medium, Future) — Iframe OrbitControls still enabled with damping.**
`controls.enableDamping=true` and input listeners attached to the (unreachable) canvas; `goToView/smoothCamera` tweens exist but are dead code in embedded mode (parent drives). Harmless visually, but `controls.update()` in `setCameraState` consumes residual damping velocity from *initialisation* (`presets.wide` + `controls.update()` at startup) — first preset apply can drift. Also `setZoomSlider()` inside the iframe writes to hidden DOM (`#zoom` display:none in embedded) — dead work per call.

**Primary camera:** internally consistent (single owner). Only nit: viewer `maxCameraOrbit 15.5m` vs slider max 12.2 m — unreachable band, harmless.

---

## 8. Teacher animation investigation

**Architecture:** `TeacherAnimationController` (clip selection, body/face lanes, pair-tracking, ambient sequence, dispose) ← `TeacherAnimationCommander` (turn-scoped, event-deduped single decision point: greet/thinking/writing/speaking/explaining/…/idle). UI/lesson/voice events only enter via commander (or direct `playExplaining/playIdle` fallbacks in a few lesson paths — see below).

Verified strengths: `finished`-event recovery to idle, paired body+face completion tracking, ambient timers cleared on dispose, performance-profile gating (face roles, idle cadence), no RAF loop in controller (model-viewer drives playback).

**F-TEACH-1 (Medium, Both) — Direct controller calls bypass commander turn-scoping.**
Guest-fallback path calls `teacherAnimationControllerRef.current?.playExplaining()` directly (`ImmersiveRoom.tsx:~1199`), and error paths call `playIdle()` directly, while the main path goes through commander with turn IDs. Commander dedupe (`handledEvents`, capped 64) cannot see these; worst case is a redundant restart of the same loop or an idle interrupting a commander-owned `writing` clip. Cosmetic-to-mild, not a stuck-state (controller's finished-handler still recovers).

**F-TEACH-2 (Medium, Future) — Teacher lives in the hidden renderer.**
In Future mode the visible room is the iframe, but the Teacher model + animations render in the hidden model-viewer *on top* (z-2 canvas is transparent where the primary room mesh is hidden… the extra-model remains visible because its canvas composites above the iframe). Consequences: teacher framing/occlusion is governed by the *hidden* camera proxy, not the visible room's geometry (teacher can appear to float relative to the procedural room when cameras desync per F-CAM-1); and the 233 k-tri / 197-clip GLB + its animation updates run every frame on HD 620 *in addition to* the iframe scene. Not a controller bug — an RC-1 consequence.

**F-TEACH-3 (Low) — Ambient presence vs reduced motion/profile.**
Ambient sequence correctly gated by `ambientIdleAnimation`; reduced-motion profile also forces board reveal ∞. No defect found; noted because `playRole('explaining', true)` loops indefinitely until commander completes the turn — if a lesson SSE hangs without `completeLesson/failLesson`, teacher explains forever next to a finished answer. Bounded by lesson abort/timeout handling upstream (not fully traced — §16).

No stuck-forever state machine found in controller/commander. Existing tests cover commander scoping + controller lane logic (17 pass, §15).

---

## 9. WebGL and rendering lifecycle investigation

| Stage | Primary | Future |
|---|---|---|
| Renderer creation | model-viewer internal (one per viewer element) | `new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'})` (`app.js:19`) |
| Context count | 1 | **2** (iframe + hidden viewer) — browsers cap ~8–16 contexts; classroom + any other 3D (maths/physics pages are separate routes) fits, but context *memory* doubles |
| Colour space / tone | model-viewer defaults + `aces`, exposure 0.8 | `SRGBColorSpace`, `ACESFilmic`, exposure 1.14→tier |
| DPR | `minimumRenderScale` adaptive floor by tier (0.31–1.0), `keepCameraSharp` opt-in | `setPixelRatio(min(dpr, tier.maxDpr≤1.25))`, init `min(dpr,1)`; resize observer handles stage/DPR change |
| Shadows | model-viewer profile intensity | PCFSoft, tier-gated, map disposed on tier shrink (correct) |
| Loop | model-viewer internal | On-demand RAF + timeout throttle; `document.hidden` pause; try/finally flag fix present |
| Resize | model-viewer handles | ResizeObserver + window resize + orientationchange (redundant but harmless); `camera.aspect` updated before size check |
| Context lost | model-viewer `error` → poster fallback + `onViewerUnavailable`; classroom keeps lesson tools (answer pane) | `preventDefault()` + cancel RAF; on restore `scheduleRender(true)` — **but textures/materials were never disposed/rebuilt explicitly**; Three.js re-uploads on next render typically works, unproven here (§15) |
| Disposal | Listeners/timers/observers removed; board texture disposed; extra-model released with viewer | **None.** No dispose of geometries/materials/textures/renderer; caches cleared only at merge time. Bombarded only on frame reload/room-switch — iframe document teardown reclaims it, *if* the iframe element is actually removed (React conditional render does remove it) |
| Double loops | One (viewer) | Viewer loop + iframe on-demand loop; iframe renders only on demand, so idle cost is the viewer's |

**F-GL-1 (RC-1, High, Future) — Two live WebGL contexts + two frame schedulers.** On HD 620 (shared memory, small caches) this halves effective GPU memory and doubles shader/texture residency. The hidden viewer's room mesh is invisible but its *scene still renders Teacher* — cost is not just context overhead, it's a full second render of a 233 k-tri skinned model every frame.

**F-GL-2 (Medium, Future) — No disposal path.** Repeated room switching (classic→future→classic) creates/destroys iframe documents; undisposed GPU resources are reclaimed by context destruction on document unload in practice, but the *parent-side* model-viewer persists across switches and re-`load`s the Teacher scene graph each time (board rebind exists precisely because of this). Leak risk is bounded but real on long sessions; needs runtime heap/GPU measurement to quantify (§16).

**F-GL-3 (Low, Both) — Renderer warning surface.** No deprecated-API usage found in classroom code (no `outputEncoding`, no `physicallyCorrectLights` legacy, `useLegacyLights` absent). `powerPreference:'high-performance'` on integrated-only hardware is a no-op hint, not a defect.

---

## 10. Performance and hardware analysis (i5-7300U / HD 620 / ~11 GB)

**Asset facts (measured from files):**
- `room-v3.glb`: 2.18 MB, 62 meshes, 53 materials, 117 textures/images, ~56.9 k tris, buffer 2.06 MB, 0 animations.
- `teacher-room-v2.glb`: 8.09 MB, 71 meshes, 10 materials, 13 textures, ~233 k tris, buffer 4.53 MB, **197 animation clips**.
- Future: `app.js` 97 KB + `three-runtime.js` 728 KB + `embedded-assets.js` 1.8 MB (base64 textures) + procedural geometry (merged batches; exact tri count only available at runtime via `rendererInfo`).
- HDRs: `ibl-52` 462 KB (primary), `spruit-sunrise-1k` 1.5 MB (legacy/available).

**Tier scoring for HD 620** (`classroomPerformance.ts:305–375`): base 62 −12 (4 cores) −25 (Intel HD 6xx regex — matches `HD Graphics 620`) +6 (WebGL2) +4 (maxTex ≥8192) ± memory (Chrome `deviceMemory` caps at 8 → +7; if null → −3) ± heap-limit bonus. **Estimated score ≈ 42–55 → tier `efficient`** (38–57 band), `minimal` only if `acceleratedWebgl=false` (−35, i.e. software fallback) or memory signals missing. Efficient profile: adaptive render floor 50%, board publish 56 ms, restrained shadow, full Teacher library retained (by design — renderer budgets adapt, clips don't shrink).

**Verdict:** the *primary* room's cost on HD 620 is dominated by (a) 290 k tris total, (b) 117 room textures (many small baked maps — texture *count* and state changes more than texel memory), (c) skinning 197 clips' worth of skeleton updates (clip count itself is cheap; per-frame bone updates are the cost — model-viewer only updates active actions). This is a *tight but legitimate* workload for HD 620 at efficient tier; expect the adaptive scale to sit near its floor under 1080p. **No evidence the primary room needs lower settings as_cfg — it needs its adaptive path left alone.**

The *Future* room on the same hardware runs **all of the above plus** a second scene (procedural, likely 50–150 k tris post-merge — unmeasured) and a second context. Its own auto-downshift (`fps < target·0.72` for 4 windows → tier−1) will fight the parent's React-side adaptation: **two independent auto-quality controllers, no shared signal** (parent pushes only the *preference* string; iframe auto-detect/downshift is sovereign). Symptoms: quality oscillates, exposure/light rig changes mid-lesson (RC-4 visible). This is an implementation defect (duplicated authority), not a hardware limit.

**CPU-side:** `ImmersiveRoom` re-renders on every flushed stream chunk (32–72 ms) + board repaint RAF + pager measure RAF. `paginateTeachingBoardContent` for Future allocates a fresh measure canvas *per effect run* (per flush) — measurable GC churn during streaming, minor vs GPU. Teacher animation itself adds no timers beyond ambient scheduling.

---

## 11. Confirmed root causes

(Criteria: exact code path traced end-to-end; symptom follows deterministically.)

### RC-1 — Hidden-renderer proxy ownership (Critical, Future)
**Files:** `ImmersiveRoom.module.css:13–31` (`.scene` z2 / `.alternateRoomFrame` z1 + `pointer-events:none`), `ImmersiveRoom.tsx:1842` (`hidePrimaryModel`), `ImmersiveRoom.tsx:475–497` (`syncFutureRoomCamera` gating), `ModelViewer.tsx:1239` (`setPrimaryModelVisible` via Symbol), `app.js:37–48` (OrbitControls), `app.js:1471–1492` (`setCameraState`).
**Sequence:** gesture → hidden viewer (only element receiving events) → gated `camera-change` → parent state → stringified orbit props → effect re-parse → bridge `setCameraState` → OrbitControls clamp/update → render. Any gate miss = desync; guaranteed double context + double scene cost (F-GL-1). Explains: future zoom/orbit incorrectness, snapping, perceived dead controls during init (before `futureRoomCameraInitializedRef`), teacher/world misalignment (F-TEACH-2).
**Minimal correction direction (not applied):** one owner. Either (a) give the iframe the canvas + input (`pointer-events:auto`, hide/disable viewer input in future mode, stop proxying), or (b) drop the iframe renderer and render the future room *in* model-viewer as a GLB. (a) is smaller: parent keeps lesson/board state, iframe becomes restored input owner, bridge shrinks to board-text + preset intents.
**Regression risk:** touch/pinch handling ownership (parent currently intercepts wheel etc.); settings page camera smoothness/sensitivity prefs apply to model-viewer today — must map or retire in future mode.

### RC-2 — Double-owned board contract (High, Future)
**Files:** `ImmersiveRoom.tsx:1622–1655`, `TeachingBoardCanvas.tsx:909–935` (`paginateTeachingBoardContent`), `app.js:120–160` (strips), `app.js:443–530` (`append/set/clear/flushLiveBoardText`, shift-on-overflow).
**Sequence:** §6. Parent paginates → iframe re-wraps + discards. Explains blank/stale/truncated future board, flicker during streaming, pager count ≠ displayed lines.
**Minimal correction:** single pagination owner. Parent sends *raw page text* and iframe renders lines without re-wrapping/discarding (render exactly the lines given, hard-cap with ellipsis→next page), **or** parent sends raw *stream* and iframe owns wrapping+scroll (delete parent paginator for future; pager reads iframe metrics). Either deletes one wrapper. The current hybrid is the worst of both.
**Regression risk:** pager UI (`boardPageCount` from parent effect) must follow the chosen owner; primary path untouched.

### RC-3 — Constraint/preset mismatch + string state (High, Future; Medium, Both)
**Files:** `ImmersiveRoom.tsx:140–156` (presets), `:1723–1732` (mobileFitRadius), `:1757–1785` (effect), `app.js:44–47` (controls limits), `app.js:1471–1492`.
**Sequence:** `close` φ=90° > iframe max 89.1° → `controls.update()` rewrites; radius conversions differ per room (12.2 vs 23) over one slider; mobile fit can exceed iframe max → clamped silently. Explains preset framing differences + zoom snap-back at limits.
**Minimal correction:** one constants table shared by both sides (delete duplication): min/max radius, min/max polar per preset validated ≥ room limits; `setCameraState` must *not* call `controls.update()` after direct placement in embedded mode (or must sync OrbitControls' internal spherical first). Medium-term: replace string round-trip with a numeric camera-state object in parent state.
**Regression risk:** primary framing is tuned by feel (board-fit radius math) — validate primary presets untouched; only future constants move.

### RC-4 — Divergent colour pipelines (Medium, Both — cosmetic/stability boundary)
**Files:** `ImmersiveRoom.tsx` ModelViewer props (`exposure=0.8`, `toneMapping=aces`, HDR path), `ModelViewer.tsx:581–720` (`applyClassroomColorCorrection`, ceiling emissive `#151B22`, board `#E3EAF2` + black emissive), `app.js:50–74` (exposure 1.14, PNG env 0.72), `app.js:1370–1405` (tier rigs: hemisphere 1.0–1.6, daylight, spots, env 0.46–0.72, exposure 1.04–1.06).
**Cause:** washed-out look is *pipeline divergence*, not a single bad value: primary deepens albedos then lights at 0.8; future lights much brighter (hemi+daylight+spots+env stacking) on pale procedural albedos (`0xf5f0e8`, `0xfafcff`…) at ~1.05. Each is “correct” alone; side-by-side they differ, and tier switches inside future re-light the room mid-lesson.
**Minimal correction:** pick one target exposure/albedo budget and encode it in both pipelines; gate future tier changes to *preference* only (kill sovereign auto-downshift, RC-1/perf §10) so lighting doesn't change under a live lesson. Verify with screenshots per tier on HD 620 before touching numbers (§15).
**Regression risk:** primary correction values were calibrated against Blender renders (`dev/classroom-color-review/*`); don't retune primary blind.

---

## 12. Suspected root causes requiring reproduction

| ID | Candidate | Why unconfirmed | Repro needed |
|---|---|---|---|
| S-1 | Future board "never appears" specifically from `futureRoomReady` 6 s give-up on slow devices (iframe parse of 1.8 MB embedded assets + 728 KB runtime on HD 620 can exceed 6 s) | Static: poll cap is real; duration on target unknown | Cold-load future room on HD 620, log ready-poll count + `__NERDLLY_ROOM_TEST__.ready` timing |
| S-2 | First-frame flash of uncorrected GLB (primary) if `ensureClassroomColorCorrection` resolves after reveal gate elsewhere (e.g. fallback timer path) | Reveal gate looks correct; fallback timer interaction untested | Throttle CPU/network, record first frames |
| S-3 | Context-loss non-recovery in future iframe (Three re-upload assumption) | No dispose/rebuild code exists; Three.js behaviour version-dependent | Force `WEBGL_lose_context` in both rooms, observe restore |
| S-4 | Teacher stuck in `explaining` loop if lesson SSE stalls (commander turn never completes) | Upstream timeout not fully traced | Stall `/api/lesson`, watch commander state |
| S-5 | Long-session GPU memory growth from undisposed future resources + board texture rebinds | Static leak paths exist (F-GL-2) but browser GC/context teardown may mask | Room-switch loop ×20 on HD 620, `renderer.info.memory` + `performance.memory` sampling |
| S-6 | HD 620 future-mode FPS collapse (dual context) quantitative claim | §10 is analytic, not measured | Playwright/local capture on target-class hardware (software GL in sandbox is *not* representative — do not substitute) |

Symptoms with **unknown** cause: none of the four reported symptom groups (future board, future zoom, washed-out, teacher) lacks a confirmed mechanism above. If a symptom persists after RC-1…RC-4 fixes, re-open with runtime traces.

---

## 13. Root-cause dependency graph

```mermaid
flowchart LR
  RC1[RC-1 Hidden-renderer proxy<br/>dual context + dual camera]
  RC3[RC-3 Constraint mismatch<br/>phi/radius/string state]
  RC2[RC-2 Double board ownership]
  RC4[RC-4 Divergent colour pipelines]
  P1[Two auto-quality sovereigns oscillate]
  Z1[Future zoom snaps / dead zones]
  B1[Future board blank/truncated/flicker]
  W1[Washed-out inconsistency]
  T1[Teacher misaligned in future room]
  H1[HD 620 GPU/memory pressure]
  RC1 --> Z1
  RC1 --> T1
  RC1 --> H1
  RC1 --> RC3
  RC3 --> Z1
  RC2 --> B1
  RC1 --> P1
  P1 --> W1
  RC4 --> W1
  P1 --> H1
```

Reading: fix RC-1 first — RC-3's worst effects (snap-back, desync) and F-TEACH-2/F-GL-1/P1 all hang off it. RC-2 is independent (board only). RC-4 is independent as a *values* problem but its mid-lesson visibility is amplified by RC-1's duplicate quality authority.

---

## 14. Prioritized remediation plan

**P0 — RC-1 (Future mode single camera/context owner).** Make iframe the input owner in future mode (pointer-events, hide viewer input surface but keep Teacher rendering — see risk note) *or* retire iframe renderer. Acceptance: drag/wheel/pinch on the visible room moves it directly; `setCameraState` no longer in gesture path; one `camera-change` source. *Note:* Teacher currently renders through the hidden viewer canvas composited above the iframe — removing the viewer removes the Teacher. The honest fix may be: keep viewer, but stop *proxying its camera*; feed its camera *from* the iframe's (reverse direction) or render Teacher as an overlay with matched camera. Decide explicitly; don't half-proxy.

**P0 — RC-2 (single board pagination owner, Future).** Per §11. Acceptance: pager count == displayed pages; no line ever discarded by the renderer; streaming shows no full-redraw flicker (upload count via `getBoardTextMetrics` stays ~1 strip/line).

**P1 — RC-3 (shared camera constants + no clamp-fight).** One table; validate every preset against both rooms' limits; remove `controls.update()`-after-place (or sync spherical state) in `setCameraState`. Acceptance: `close` lands at authored φ in both rooms; slider extremes match rendered radius exactly.

**P1 — Duplicate quality authority.** Parent tier wins; iframe `applyGraphicsTier` becomes preference-only (delete sovereign auto-downshift or feed it parent's measured FPS). Acceptance: changing tier in settings changes *both* rooms once, predictably; no mid-lesson relight.

**P2 — RC-4 values alignment.** Screenshot matrix (both rooms × tiers × HD 620) → align exposure/env/albedo budget → re-shoot. Don't tune by numbers alone.

**P2 — Lifecycle hygiene.** Future: add `pagehide` dispose (renderer.dispose, textures/geometries traverse-dispose, observer disconnect). Primary: surface board-attach failure in UI after retries (F-BOARD-4). Replace 6 s silent give-up with retry + visible notice (F-BOARD-3/S-1).

**P3 — Commander bypass cleanup.** Route guest/error paths through commander (`explain/idle` with event IDs) instead of direct controller calls (F-TEACH-1). Cheap, do anytime.

Explicit non-goals: no lighting/material/asset changes as symptom-masking; no primary-room retune; no `ai-system` changes (not in path).

---

## 15. Verification and regression test plan

**Executed in this audit (real, not mocked):**
- Vitest: `boardPagination.test.ts` (4), `teacherAnimationCommander.test.ts` (7), `teacherAnimationController.test.ts` (6) — **17/17 pass**.
- GLB header parse (tris/materials/clips above). Logic-repro script confirming RC-1/RC-3 static facts (z-order, pointer-events, polar numbers, paginator args).

**Not executed (blocked):** live site and browser runtime — sandbox proxy returned `403 host is not on the allow list` for `www.nerdlyy.tech` (all paths). Local dev-server + Playwright run was *not* substituted because software-GL numbers would misrepresent HD 620; run the below on the target machine / a deployed preview instead.

**Browser repro script (target hardware, both rooms):**
1. Cold load each room ×3; record time-to-`ready`, first-frame correctness, console warnings (`[Teacher board]`, context tools `__NERDLLY_ROOM_TEST__` where present: `getBoardTextMetrics`, `getCameraState`, `getRenderState`, `rendererInfo`).
2. Board: submit a >8-line answer; screenshot final frame; assert pager count vs visible lines; watch texture upload count during streaming.
3. Camera: every preset × slider extremes × pinch/wheel; assert final radius/φ via diagnostics; repeat after room switch and after settings tier change.
4. Teacher: greet→ask→voice interrupt→error paths; assert no frozen/mid-air teacher (future), no stuck loop on stalled SSE (S-4).
5. Lifecycle: switch rooms ×10, leave/re-enter; sample `renderer.info.memory` + JS heap; force context loss (`loseContext`) both rooms (S-3).
6. Perf: 60 s lesson on HD 620 at auto tier; record tier landed, FPS (`getRenderState`), draw calls/tris; compare primary vs future (validates §10 + S-6).

**Regression gates after fixes:** existing 17 tests + `npm run typecheck` + build; add tests for: shared camera-constants validation (every preset legal in both rooms), future board single-owner contract (mock bridge captures calls — assert no discard path), commander turn-completion on SSE stall/timeout path.

---

## 16. Remaining unknowns and limitations

1. **Live deployment state unknown.** `nerdlyy-classroom-fixes.patch` content is present in the worktree but uncommitted; HEAD is `82004e4`. Whether production (`nerdlyy.tech`) runs HEAD, the patch, or the dirty worktree could not be determined from the sandbox (allowlist 403). Findings describe the *worktree code*; confirm against deployed build before acting.
2. **No runtime measurement on HD 620.** FPS, tri counts (future procedural scene), texture memory, and ready-poll durations are analytic estimates. S-1/S-6 must be measured on target-class hardware (or a faithful preview + real device), not inferred.
3. **Context-loss recovery unproven** (S-3) — code inspection only.
4. **SSE stall path** (`/api/lesson` timeouts → commander completion) traced only partially (S-4).
5. **Future scene stats** (draw calls/tris post-merge) exist only at runtime (`rendererInfo`); static count not attempted.
6. Internal line numbers cite the worktree as of 2026-12-10; the file changes frequently (multiple `Deploy Nerdlyy` commits/day) — re-verify before implementing.
7. Cosmetic-only items intentionally not promoted to findings: board strip glyph size at wide framing, header strip legibility, loader aesthetics.

---

*End of audit. No production code was modified during this investigation.*
