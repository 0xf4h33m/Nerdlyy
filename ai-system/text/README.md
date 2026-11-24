# Nerdlyy Text Engine

Framework independent text input, response adaptation, formatting, and streaming utilities. Brain remains responsible for teaching decisions and content generation; this package does not render Markdown/HTML, call a model, or own a UI or transport.

## API

- `normalizeTextInput(value)` validates v1 input, normalizes line endings and Unicode, and rejects blank, oversized, or unsupported control-character input.
- `adaptBrainResponse(value) accepts BrainResponse v2 and v3; deprecated adaptBrainResponseV2 remains as an alias` adapts the Brain v2 response envelope without importing or depending on the Brain package.
- `createTextDocument`, `formatTextDocument`, and `serializeTextDocument` validate, normalize, and serialize a v1 text document. Structured blocks are copied as bounded JSON data.
- `streamTextChunks(source, options)` adapts string deltas and provider-attempt reset controls into ordered v1 events. A reset clears the provisional attempt; cancellation and failures remain explicit, and partial output is never marked complete.

Run `npm install`, then `npm run typecheck`, `npm run lint`, `npm test`, `npm run example`, `npm run build`, and `npm run pack:check` from this directory. The deterministic example needs no provider credentials.

The v1 Text contracts are local to this package. The Brain adapter currently recognizes BrainResponse v2/v3 structurally. No cross-package contract library is assumed.
