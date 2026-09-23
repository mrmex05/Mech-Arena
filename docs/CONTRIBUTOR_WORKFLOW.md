# Contributor Workflow

This workflow is for Steve, Steve's Codex, Steve's brother, the brother's Codex, and bounded local coding workers. Contributors do not need to share a filesystem; Git commits, task packets, and handoffs carry the work.

## Integration authority

`main` is the integration authority. Direct work on `main` is reserved for the integration owner or explicitly approved integration activity. Contributors use task-specific branches and do not independently change architecture, LOCKED decisions, deterministic contracts, or project scope.

Recommended branch names:

- `steve/<short-task>`
- `brother/<short-task>`
- `worker/<short-task>`

Start from the exact base commit named in the task packet. If the base differs, stop and reconcile before coding.

## Authority and change rules

- The design specification governs game design.
- Approved repository behavior/tests govern implemented contracts.
- No contributor changes a LOCKED decision without explicit approval.
- Provisional tuning changes require observed behavior, relevant telemetry, reproducible seeds/scenarios, and review before adoption.
- Do not implement FUTURE/DEFERRED features or neighboring stages.
- Do not reinterpret the project as tabletop BattleTech, turn-based, hex-grid, or physics-driven combat.
- Deterministic changes require senior review of ordering, RNG consumption, canonical identity, and golden fixtures.
- Tests authored by the implementation worker are evidence, not independent authority.

## Required task packet

Every coding task must state:

1. **Objective** - one bounded outcome.
2. **Authority/source** - design sections, approved decisions, and base commit.
3. **Allowed files** - exact modules or directories the worker may edit.
4. **Forbidden files** - contracts or neighboring systems that must not change.
5. **Interfaces that may not change** - public schemas, RNG, event, replay, or ordering boundaries.
6. **Exact requirements** - observable behavior and deterministic ordering.
7. **Required tests** - named unit/integration/determinism cases and commands.
8. **Prohibited scope** - deferred systems and tempting adjacent work.
9. **Completion evidence** - commands, counts, hashes, seeds, and expected status.
10. **Handoff notes** - limitations, deterministic impact, questions, and ending commit.

If a worker cannot remain inside the packet, it stops and reports the reason instead of widening scope.

## Worker suitability

Bounded workers are suitable for isolated pure functions, schema/type scaffolding inside an approved interface, repetitive invariant tests, deterministic fixtures, validation cases, documentation, and report formatting.

Integration Codex retains authority over deterministic tick ordering, RNG design/consumption, AI architecture, cross-module refactors, public event/replay schemas, acceptance of generated tests, golden-hash changes, and final verification.

## Implementation and handoff

1. Create the task branch from the packet's base commit.
2. Run the existing test gate before changes.
3. Read all allowed files plus the interfaces they consume.
4. Implement only the packet scope in small commits.
5. Add tests that fail for the missing behavior and pass for the implementation.
6. Run the complete gate, not only new tests.
7. Review the diff for forbidden files, dependencies, scope expansion, randomness, wall-clock behavior, and unintended tuning changes.
8. Write a short-lived handoff using [handoffs/README.md](handoffs/README.md).
9. Share commits/branch and handoff; do not claim merge authority.

## Integration review and merge

The integration owner or integration Codex:

1. Confirms the branch base and task authority.
2. Reviews every diff, including tests and generated fixtures.
3. Rechecks design status: implemented, locked, provisional, planned, or deferred.
4. Independently runs typecheck, full tests, determinism tests, `Math.random()` guard, and build.
5. Verifies RNG draw changes, event ordering, replay identity, and golden hashes when relevant.
6. Rejects tests that merely encode the worker's implementation instead of the approved requirement.
7. Merges only when scope, behavior, and evidence agree.
8. Updates durable documentation when an approved contract changes.

Prefer a clean merge or cherry-pick that preserves reviewable commits. Never hide a conflict by accepting one side wholesale when both changed authoritative code.

## Golden hashes and tuning

A golden hash changes only when authoritative deterministic inputs, state, ordering, or events intentionally change. The handoff must state old/new hashes and the exact cause. Never update a fixture merely to silence a failure.

Provisional values are not casually tuned during software-defect work. Report observed behavior, telemetry, and reproducible seeds first.

## Freeze tag

Do not create `MECH_SIM_V01_BASELINE` until the complete definition of done is broadly satisfied and explicitly reviewed. A passing stage or worker branch is not the baseline freeze.
