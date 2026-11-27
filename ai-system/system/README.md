# @nerdlyy/ai-system

Optional composition and lifecycle package for the independently versioned Nerdlyy engines. It does not import any engine package. A consuming application registers small adapters around public engine APIs, chooses a server or browser composition, and installs only those engine packages it uses.

The system validates package metadata, runtime boundaries, dependencies, capability inputs/outputs, JSON-only payloads, request IDs, timeouts, cancellation, backpressure, lifecycle ordering, and shared system events. It delegates all teaching and engine behavior to registered packages.

Use separate server and browser instances. Brain and Learning run server-side; Renderer, Board, Teacher Animation, and Room Controller run in the browser. Host transport moves versioned data between them. See `examples/consumer-node/` for a real multi-package consumer and `docs/COMPOSITION.md` for the adapter contract.
