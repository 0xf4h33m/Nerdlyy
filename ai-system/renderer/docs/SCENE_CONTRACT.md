# Visual scene v1

All scenes are JSON data with `version: "1"` and one of four kinds: `diagram`, `graph`, `simulation`, or `three`. Runtime validation enforces size, coordinate, element, sample, mesh, and detail limits. IDs are logical identifiers, not file paths.

Graphs use bounded reverse-polish instructions (`x`, numeric constants, and the allowlisted arithmetic/trigonometric operators). The evaluator checks stack shape, finite intermediate values, division by zero, and numeric bounds. It never calls `eval` or compiles source text.

Simulations use fixed-step 2D gravity and at most 32 bodies over at most 6,000 steps. `simulateAt` is deterministic for a scene/time pair. The browser player uses requestAnimationFrame only while playing and supports seek, pause, speed limits, and cancellation.

3D scenes contain at most 200 boxes, spheres, cylinders, cones, tori, planes, or host-registry assets. Repeated geometry/material groups use `InstancedMesh`; geometry subdivisions are bounded. Motion data is restricted to rotate, pulse, or orbit parameters and is sampled by caller-provided time. WebGL renders on demand with no shadow maps. If WebGL initialization fails, the adaptive entry replaces the canvas with a safely serialized SVG projection.

SVG labels are XML-escaped. No scene accepts arbitrary markup, script, CSS, shader source, callbacks, or URLs. Hosts own asset registry mapping and any lesson-specific asset authorization.
