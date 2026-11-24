# Shared Contracts

**Status: visual protocol v1 is shared across Brain, Renderer, and Board.** Its canonical source is contracts/visual-contract.ts; scripts/sync-contracts.mjs copies it into each independently buildable package. Brain-specific request, capability, and event schemas remain package-local.

Add other definitions here only when at least two real modules need the same stable interface. Specify its owner, versioning and compatibility policy, runtime validation, error semantics, and dependency direction before moving or duplicating any existing type. Do not use `shared/` as a general-purpose dumping ground or create dependencies that prevent Brain from working alone.

The `contracts/`, `schemas/`, `types/`, and `errors/` directories are reserved organizational homes. Their READMEs explain the admission rule; they do not contain placeholder implementations.
