# Board Contract v1

## Presentation input

`BoardPresentation` has a version, id, title, optional theme and reveal mode, and ordered steps. A step can use `stack`, `split`, or `visual-focus` layout. Split layouts place nonvisual blocks in the main column and visual blocks in the companion column, then collapse to one column on narrow screens.

Each block is identified and version-independent within presentation v1: heading, paragraph, math, list, table, code, question, or visual. The board enforces unique step/block IDs, at most 100 steps and 400 total blocks, strict JSON-only values, plain object prototypes, and bounded text and depth. Table cells are text; code is displayed but never executed.

## Operations and state

`TeachingBoard.dispatch()` accepts the versioned operation union: next/previous/go-to step, reveal next/all, highlight, and clear highlight. It validates runtime input and returns a snapshot with presentation ID, step index, visible count, revision, and optional highlighted block. `appendBlock()` supports completed blocks from a stream; `updateBlock()` replaces one existing block while preserving its ID. A rejected update leaves the current presentation intact.

Events use `version: "1"`, monotonic local revision numbers, and typed `board.*` event names. Listener exceptions are isolated. Destroying the board removes only its own section and disposes registered visual adapters.

## Brain and Renderer boundaries

`presentationFromBrainResponse()` maps BrainResponse v3 text blocks and its versioned visual presentation into one board step; it does not validate or rewrite Brain's educational reasoning. Visual instructions are carried in response.presentation.visuals using visual protocol v1. The host adapter receives the connected content element and scene value, validates the scene through Renderer before display, and returns cleanup when it owns resources. Missing or failing adapters leave the rest of the lesson available.

The board cannot consume incomplete JSON fragments; streaming hosts append only complete validated blocks. The immersive classroom host uses the same Brain visual protocol and supplies the approved asset resolver for static educational images.

## Approved teaching images and classroom theme

Visual protocol v1 also accepts an image scene containing an approved asset ID, optional title/background, dimensions, and fit (contain or cover). The host must resolve that ID through its local approved-asset registry; model output never supplies a URL or filesystem path. The SVG renderer emits an image element only for a host-resolved same-origin static asset and otherwise displays a safe unavailable placeholder. Canvas2D-only adapters intentionally reject image scenes; use the SVG adapter for the classroom board.

The immersive classroom board uses a deep-navy surface with high-contrast body, heading, equation, code, and emphasis colours. SVG diagrams receive a dark-board theme that raises low-contrast authored strokes and labels. Text and visual cards are clipped to the board's content viewport; text pagination measures the same typography used for drawing and does not shrink long lessons to force them onto one page.
