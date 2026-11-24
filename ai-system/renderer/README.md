# Nerdlyy Visual Renderer

Independent browser rendering package for validated declarative scenes. Brain describes a visual through data; Renderer validates and executes only fixed primitives and an allowlisted math instruction set. It never evaluates model-generated JavaScript, HTML, or shader source.

- Root import: scene contracts, bounds validation, safe math graphs, deterministic projectile simulation, and SVG serialization; usable in Node for independent fixtures and preview generation.
- `@nerdlyy/renderer/browser`: Canvas2D drawing and a simulation player with play/pause/seek, cancellation, and low/balanced/high quality caps.
- `@nerdlyy/renderer/three`: optional Three.js procedural geometry, instancing, controlled asset registry lookup, declarative rotate/pulse/orbit animation, on-demand rendering, resource disposal, and an SVG fallback.

The Three.js entry is an optional peer dependency pinned to the same `0.187.0` already used in `dev/room-lab/`. Consumers that use SVG/Canvas do not need to import it. Existing assets are resolved through a host-owned ID registry; scene data cannot specify arbitrary URLs or asset paths.

Default graphics quality uses a 1× device-pixel ratio, disables shadows, bounds primitive counts and geometry detail, and renders on demand. The 2D API caps device-pixel ratio at 1.5. The room lab remains a fixed integration prototype and is not imported here.

Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run example`, `npm run perf`, and `npm run pack:check` from this directory. Browser and WebGL behavior must also be checked in a real browser; Node tests alone do not establish graphics-driver compatibility.
