# AI System Architecture

## Current execution boundary

`@nerdlyy/brain` is the only implemented AI module. It is an independently built TypeScript library invoked directly by a consuming backend. It creates no listener, server, or separate deployment. Text, Voice, Renderer, and Shared currently contain documentation and planned directories only.

The host owns the application lifecycle and chooses which available modules to call. The architectural direction below describes responsibilities; it does not require direct imports among all modules.

```text
                    Browser frontend
              UI, device permissions, display
                          │ host API
                    Host backend
       auth · routes · storage · lifecycle · policy
                │                    │
                ▼                    ▼
             Brain              optional adapters
       intent / teaching       Text · Voice · Renderer
       decisions / plans       input/output execution
                │                    ▲
                └─ versioned data ───┘

         Shared contracts only when genuinely shared
```

The host sends a validated request and trusted principal to Brain. Brain returns a versioned response and declarative capability/behaviour requests. The host validates those requests and dispatches only capabilities it supports. Executing Voice or Renderer is optional and does not change Brain's ability to operate by itself.

## Dependency direction

- Brain owns its domain, schemas, policy, orchestration, and provider routing. It does not import incomplete Text, Voice, Renderer, or shared packages.
- Text adapters transform interaction data but do not determine intent or generate educational content.
- Voice adapters handle audio interaction and can pass recognized text through the host to Brain.
- Renderer consumes validated visual specifications and runs without a live Brain.
- Cross-module contracts are owned by `shared/` only after multiple implemented consumers establish a real need.
- The host integrates modules through explicit contracts/adapters; modules do not launch servers just because they have separate directories.

Teacher, Teaching Room, and the asset library stay under `assets/`. Their future controllers/engines belong to their roadmap modules; their source assets do not move into this workspace.
