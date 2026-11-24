# Board Contract v1

## Presentation input

`BoardPresentation` has a version, id, title, optional theme and reveal mode, and ordered steps. A step can use `stack`, `split`, or `visual-focus` layout. Split layouts place nonvisual blocks in the main column and visual blocks in the companion column, then collapse to one column on narrow screens.

Each block is identified and version-independent within presentation v1: heading, paragraph, math, list, table, code, question, or visual. The board enforces unique step/block IDs, at most 100 steps and 400 total blocks, strict JSON-only values, plain object prototypes, and bounded text and depth. Table cells are text; code is displayed but never executed.

## Operations and state

`TeachingBoard.dispatch()` accepts the versioned operation union: next/previous/go-to step, reveal next/all, highlight, and clear highlight. It validates runtime input and returns a snapshot with presentation ID, step index, visible count, revision, and optional highlighted block. `appendBlock()` supports completed blocks from a stream; `updateBlock()` replaces one existing block while preserving its ID. A rejected update leaves the current presentation intact.

Events use `version: "1"`, monotonic local revision numbers, and typed `board.*` event names. Listener exceptions are isolated. Destroying the board removes only its own section and disposes registered visual adapters.

## Brain and Renderer boundaries

`presentationFromBrainResponse()` maps known BrainResponse v2/v3 text blocks and validates BrainResponse v3 visual protocol v1 scenes into one board step; it does not validate or rewrite Brain's educational reasoning. Render instructions are supplied as a `visual` block with `renderer: "nerdlyy-renderer-v1"` and a scene value. A host-provided adapter receives the already-connected content element and scene value; the adapter must call Renderer validation before display and return cleanup when it owns resources. Missing or failing adapters leave the rest of the lesson available.

The current Brain v2 response schema has no first-class visual block. Until its canonical protocol is versioned with Renderer and Text, hosts must add visual blocks through a separately validated adapter path. The board cannot consume incomplete JSON fragments; streaming hosts append only complete validated blocks.
