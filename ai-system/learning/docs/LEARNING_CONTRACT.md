# Learning Engine v1

Inputs are structured `AssessmentResult` values: scope is supplied separately by the trusted host; the record contains subject/skill IDs, outcome, difficulty, hints used, optional rubric-assigned misconception codes, and timestamp. Free-form answers are deliberately excluded. Assessment IDs are idempotency keys.

The engine uses a Beta(2,2) prior. Correct/partial/incorrect outcomes add weighted evidence; challenging items add 1.2 weight, easy items 0.8, and any hint halves weight. It reports the posterior mean, evidence-based confidence, deterministic mastery bands, misconception-code counts, and a bounded next-review interval. Its plan contains reasons and priorities only; Brain still chooses explanations and teaching strategies.

`LearningRepository.transactAssessment` must atomically deduplicate the attempt, append the structured result, read the current skill profile, apply the supplied pure reducer, and persist the replacement. A production adapter owns tenant/user isolation, durability, retention, and transaction semantics. The memory adapter is non-durable.

For Brain interoperability, `toBrainObservations()` maps profiles to its existing learner-observation contract without importing Brain types. The host retains authorization and persistence and should use stable observation IDs so Brain updates its summary rather than accumulating duplicate mastery records.
