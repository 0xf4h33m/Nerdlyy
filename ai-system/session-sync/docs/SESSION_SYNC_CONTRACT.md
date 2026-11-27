# Session Sync v1 contract

The host supplies one `SessionCoordinator` per lesson session and registers capability adapters. A validated `SessionTurnPlan` contains 1–64 ordered, JSON-only commands. Commands run serially; each carries a capability, command name, payload, and `continue` or `stop-turn` failure policy. Adapter-specific validation stays at the adapter boundary.

Turn submission is bounded (four pending by default); action execution times out (15 seconds by default). External `AbortSignal`, `interrupt(turnId)`, and `close()` interrupt active work and call the active adapter's best-effort `cancel` hook. Adapter events are accepted only while their action is active. Events receive a session-wide monotonic sequence and monotonic session-relative timestamp, and can be validated/reduced with `replaySessionEvents` without rerunning side effects.

This package does not yet adapt Brain responses or invoke actual Text, Voice, Renderer, Board, Teacher, or room engines. That integration follows the independent engine gates and must validate each engine's versioned contract before dispatch.
