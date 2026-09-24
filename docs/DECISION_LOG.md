# Decision Log

This log records durable approved decisions. It summarizes authority; it does not create new design decisions.

| Decision | Reason | Status | Consequences |
|---|---|---|---|
| Use TypeScript on Node.js 24 with strict compilation and `node:test`. | Matches the available environment, supports structured data/web integration, and stays easy for future workers to inspect. | Approved and implemented | Node major 24 is part of the determinism compatibility contract; runtime dependencies remain zero. |
| Use a fixed timestep with integer gameplay ticks. | Combat must not depend on render FPS or wall-clock scheduling. | Locked and implemented | Provisional rate is 60 Hz; durations convert once to ticks. |
| Own the seeded RNG in-project. | Gameplay randomness must be replayable and isolated from system randomness. | Locked and implemented | `xoshiro128**-v1`, SplitMix64 expansion, explicit purposes, snapshots, and draw counts; no `Math.random()`. |
| Use scoped deterministic compatibility, not universal bit identity. | IEEE-754 geometry is sufficient while avoiding unjustified fixed-point complexity. | Approved and implemented | Contract includes compatible Node major, versions, normalized inputs, arena/content/rules identity, and seed. |
| Canonically serialize and SHA-256 hash authoritative outputs. | Stable event/final-state verification makes replay failures diagnosable. | Approved and implemented | Object keys sort; array order is preserved; unsupported/non-finite values fail. |
| Simulate continuous 2D positions and continuous internal facing. | Supports readable motion and chassis-specific turn behavior without grid/hex reinterpretation. | Locked and implemented | Movement is not tile-, hex-, or eight-direction constrained. |
| Future top-down rendering may quantize facing to eight sprite directions. | Eight-direction art is a presentation choice, not a simulation constraint. | Locked design; renderer deferred | Art and renderer must not change movement/facing outcomes. |
| Use general Equipment with Weapon specialization. | Future equipment may be non-firing utility/defense. | Locked and implemented in data model | Equipment base has capacity/identity only; weapon fields remain specialized. |
| Keep Balanced AI generic and loadout-driven. | Chassis/build identity must emerge instead of being scripted by class. | Locked design; AI not implemented | No `light_skirmish`, `heavy_stay_back`, or equivalent branches. |
| Use one fixed Solaris diagnostic arena. | A stable environment supports reproducible behavior diagnosis before production arenas. | Locked direction; provisional content implemented | 120x90 scale and obstacle/spawn coordinates remain provisional. |
| Require direct LOS for every v0.1 weapon. | Keeps the initial combat model readable; indirect fire is deferred. | Locked design; enforced by scripted firing evaluation | Static blockers prevent all weapon fire, including LRM; live mechs do not block LOS. |
| Use deterministic visibility-graph navigation and A*. | Five rectangles and eight units do not justify a large navigation dependency. | Approved and implemented | Radius-aware edges, geometric costs, explicit stable tie-breaking. |
| Movement/navigation consumes no RNG. | Identical spatial inputs should produce identical routes without perturbing combat RNG. | Approved and implemented | Movement regression preserves draw count 7 after spawn shuffle. |
| Use snapshot proposals and symmetric separation instead of sequential pushing. | Avoids obvious entity-order advantage and rigid-body behavior. | Locked direction and implemented | Pair corrections accumulate symmetrically; exact ties use a stable fallback. |
| Presentation and product state cannot affect combat. | Fairness and replayability require simulation independence. | Locked | Renderer, camera, audio, latency, identity, accounts, popularity, purchases, rarity, bets, and bounties are non-authoritative. |
| Keep provisional values in content/configuration. | Telemetry and observed matches, not assumptions, should drive tuning. | Approved | Changes require evidence/review and must not become hidden architecture. |
| Future renderer observes state/events but never controls simulation. | Preserves headless execution and deterministic outcomes. | Locked design; renderer deferred | Removing rendering must not prevent matches or alter results. |
| Same-tick destruction is a simultaneous elimination with deterministic internal ordering only when uniqueness is required. | Avoids claiming a meaningful survival advantage where destruction shared a tick. | Provisional approved convention; schema support only | Preserve shared destruction tick/group; do not use damage/KOs/randomness as tie-breakers. |
| Freeze only at `MECH_SIM_V01_BASELINE` after definition of done. | Prevents premature expansion into renderer/product scope. | Locked | Do not create the tag during staged implementation. |
