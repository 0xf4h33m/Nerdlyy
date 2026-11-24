# Text Engine contract

Text is a small backend/frontend-neutral boundary package. It validates and normalizes user text, adapts a versioned Brain response, and exposes provider-neutral text stream events. It owns no HTTP server, browser UI, Markdown renderer, model, or teaching policy.

`TextInput` and `TextDocument` use contract version `1`. Brain input is recognized as `BrainResponse` version `2` and adapted without a package dependency. Text documents preserve Brain's bounded structured blocks as opaque JSON so a later board or renderer can interpret its own block kinds.

`streamTextChunks` consumes an async iterable of strings and reset controls. Events have monotonic sequence numbers, explicit reset events, and exactly one terminal outcome: completed, cancelled, or failed. A reset clears the current provisional attempt. A failed/cancelled stream has partial deltas but no completion event. The host owns provider selection, transport framing, retries, and user-visible presentation.

This module was verified in Node and in the offline Brain-to-Text stream consumer. Browser bundling, production transports, and end-to-end UI behavior remain outside the verified scope.
