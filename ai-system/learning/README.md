# @nerdlyy/learning

Deterministic progress and review scheduling from structured assessment outcomes. It updates bounded Bayesian mastery estimates, confidence, misconception-code counts, and spaced-review dates; it does not inspect free-form answers, generate teaching content, choose teaching strategy, or replace Brain decisions.

The host supplies an already-authorized opaque learner scope and an atomic `LearningRepository`. A durable adapter must commit each assessment event and profile update in one transaction and deduplicate assessment IDs. `MemoryLearningRepository` is only a deterministic test/example adapter.

`toBrainObservations()` emits a small versioned batch whose rows match Brain's existing `LearnerObservation` shape (`kind: mastery`, `{ level, ... }` value). The host can pass them through Brain's existing scoped learner-memory port. The Learning package has no import dependency on Brain and does not persist learner identity or raw answers.
