# Voice provider bridge protocol

The server adapter defines a small host/provider bridge and keeps credentials on the server. Recognition sends `multipart/form-data` with `audio`, `requestId`, and optional `locale`; the response is either one version-1 transcript JSON object or newline-delimited version-1 `VoiceRecognitionEvent` objects. Synthesis sends a version-1 JSON `VoiceSynthesisRequest` and expects an `audio/*` response body. Response bytes may stream as one continuous media container.

Endpoint URLs, `fetch`, and an asynchronous authorization-header callback are injected. The adapter has no built-in secret, account, provider, or deployment assumptions. A consuming host route can translate this bridge to its chosen provider SDK/API. Browser code never receives the authorization callback.

Provider errors expose a stable error category and HTTP status only; response bodies and authorization headers are not copied into errors or events. The host controls authentication, rate limits, storage, retries, and timeout policy.
