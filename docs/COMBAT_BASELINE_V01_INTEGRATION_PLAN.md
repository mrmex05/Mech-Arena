# Combat Baseline v0.1 Production Integration Plan

Status: **NEXT-STAGE PLAN; NOT IMPLEMENTED**  
Input authority: [Combat Baseline v0.1 Movement/Facing Decision](COMBAT_BASELINE_V01_DECISION.md)

## Bounded objective

Integrate generic facing-aware tactical intent and finite shared turn/translation execution into the authoritative simulator without changing chassis, weapon, heat, durability, arena, spawn, targeting, engagement-envelope, or combat tuning.

The recommended next stage is named:

> **Combat Baseline v0.1 Production Facing Integration**

It is not Stage 10S and should not reopen movement/facing research.

## Production modules likely to change

| Module | Current responsibility | Bounded intended change | Dependencies | Primary risk |
|---|---|---|---|---|
| `domain/ai-state.ts` | Persistent Balanced target, positioning, fire, and search state | Add generic tactical mode, commitment/staleness/progress evidence, and copied perceived-facing data where legitimately observed | Target memory and snapshots | Replay/snapshot schema and stale-state mistakes |
| `content/balanced-ai.ts` | Authoritative generic AI configuration | Add the minimal tactical thresholds/commitment fields actually required; normalize them into rules identity | Rules normalization | Accidental tuning surface or incomplete hashing |
| `ai/balanced-targeting.ts` | LOS perception, copied memory, validity, commitment, switching | Record legitimately perceived target facing in memory; preserve exclusive expiry and no live-reference boundary | LOS, AI state | Hidden-state leakage or changed target behavior |
| New production tactical-policy module under `ai/` | None currently | Select frontal engagement, advantageous angle, facing preservation, or recovery from copied inputs on scheduled tactical ticks | Targeting, positioning, armor state, route queries | Chassis-label branches, oscillation, route churn |
| `ai/balanced-positioning.ts` | Engagement-envelope objective selection | Convert tactical intent into bounded reachable positional/facing requests; preserve existing envelope behavior when angular tactics are not selected | Pathfinding, engagement envelope | Impossible-angle loops or changed range control |
| `domain/navigation.ts` / movement-intent types | Translation objective/path/status | Represent facing intent separately from translation intent without granting execution authority | AI state, movement | Schema growth and ambiguous ownership |
| `arena/movement.ts` | Authoritative turning, translation, avoidance, collision, waypoint execution | Resolve facing and translation through one finite per-tick opportunity while retaining caps and all clearance/collision stages | Navigation, movement config | Broad deterministic behavior change and regressions |
| `core/step-match.ts` | Authoritative phase ordering | Insert scheduled tactical selection and pass resolved intents before movement; preserve gather-before-damage and telemetry order | AI and movement | Same-tick ordering changes |
| Rules normalization/version modules | Gameplay identity | Advance simulator/rules identity for the intentional behavior change; include new authoritative configuration | Replay/match identity | Unexplained golden changes |
| Tests and headless reports | Regression/certification | Add focused information-boundary, shared-budget, tactical-failure, and cohort validation | Existing fixtures | Accepting changed goldens without cause |

Directional damage, attacks, fire control, heat, search policy, pathfinding geometry, and telemetry should remain unchanged unless compilation requires narrow type propagation.

## Ownership model

1. **Tactical policy owns intent selection.** It chooses mode, desired target-relative presentation, and whether an angular positional request is justified.
2. **Positioning owns translation-objective generation.** It produces stable, reachable candidates consistent with engagement envelope, LOS, and perceived geometry.
3. **Navigation owns path legality.** It may reject or route a translation objective; AI may not bypass it.
4. **Movement owns physical resolution.** It combines desired facing and path translation using finite opportunity, applies chassis caps, then existing avoidance/separation/clearance.
5. **Combat owns firing and damage.** Movement/facing changes geometry only; they do not modify attack accuracy or damage.

When facing and translation conflict, movement computes the authoritative angular work first under chassis turn limits and reduces that tick's translation opportunity by the resolved shared fraction. Small correction leaves nearly full travel; a full-turn tick may leave zero travel. Collision loss must remain distinct from budget-forfeited translation.

## Angular-positioning design

- Request a reachable advantageous position, not an orbit.
- Generate a small fixed ordered candidate set from perceived target position/facing, current engagement envelope, own radius, and public arena geometry.
- Prevalidate candidate position and path without issuing navigation during scoring.
- Score only generic factors: angular advantage, range/envelope utility, LOS, path cost, and progress from current state.
- Commit to one candidate long enough to execute meaningfully.
- Mark intent stale on target-memory change, material target displacement/facing change after legitimate perception, loss of route feasibility, timeout, or insufficient useful progress.
- On failure, enter recovery/reassessment and fall back to an ordinary valid envelope objective. Do not continuously shrink radius, regenerate a perfect arc, or chase hidden current state.

## Facing-defense design

- Select the perceived threat through existing target/threat rules; do not create omniscient nearest-attacker logic.
- Desired facing points protected presentation toward that legitimate threat.
- Facing preservation competes with navigation translation through the shared physical budget.
- Tactical policy may abandon preservation for search, invalid target, stronger threat under existing override rules, objective urgency, route failure, or bounded non-progress.
- Perfect FRONT is an outcome, not an invariant.

## Implementation order

1. Add types and pure shared-budget math with unit tests; do not wire runtime.
2. Extend copied perception/memory with target facing and prove hidden live facing cannot leak.
3. Add pure capability-driven tactical-policy evaluation and structural no-name/no-ID tests.
4. Add stable angular candidate generation and route-feasibility tests.
5. Add facing/translation intent representation.
6. Integrate shared physical resolution in `arena/movement.ts`, preserving clearance, avoidance, separation, speed caps, and Stage 8D waypoint behavior.
7. Schedule tactical policy through `step-match.ts` without altering fire-control frequency or combat ordering.
8. Add event/diagnostic data only where an existing authoritative state transition requires it; avoid noisy per-tick events.
9. Update normalized rules identity and intentional deterministic fixtures.
10. Run focused, regression, 100-seed, then 1,000-seed certification. Stop on loops, hidden-state leakage, unexplained hashes, or pathfinding regressions.

## Test order and success criteria

### Focused tests

- Shared budget never exceeds one; no full turn plus full translation.
- Chassis speed/turn/radius remain authoritative.
- Straight travel with negligible facing demand retains expected movement.
- Strong correction visibly forfeits translation without being counted as collision blockage.
- No snap, teleport, reverse, or strafe.
- Same generic policy produces capability-dependent choices without name/class branches.
- Perceived target facing is copied; hidden facing changes do not affect decisions before reacquisition.
- Angular candidates are legal, reachable, stable, and use perceived geometry only.
- Stale/non-progressing angular intent exits deterministically.
- Existing search, target commitment, threat override, fire control, heat, missile, destruction, and simultaneous-resolution tests remain healthy.

### Certification scenarios

- Existing deterministic replay/control regression.
- Stage 8 movement, congestion, invalid-objective, blocked/replan, and corner-waypoint regressions.
- No-timeout and zero-pathfinding-failure checks.
- Light–Assault, Medium–Assault, and symmetric 1v1 facing scenarios.
- Multi-attacker directional-pressure scenarios without special bonuses.
- Open, obstacle, boundary, and congestion terrain.
- Target switching and immediate-threat override while facing intent exists.
- LOS loss, copied memory, expiration, search, and reacquisition.
- Heat and firing compatibility, including same-tick mutual fire.
- Zero hidden-information and no chassis/build-name branch tests.
- Headless performance measurement.
- Exact 100-seed regression followed by 1,000 seeds if practical.

Certification has no desired win-rate target.

## Implementation outcome

Completed under simulator `0.1.0-combat-baseline-facing` / rules `mech-rules-v0.1-combat-baseline-facing`:

- copied perceived target facing in ordinary target memory;
- generic deterministic tactical modes and bounded commitment/staleness;
- a finite, stable set of reachable angular candidates rather than an orbit;
- voluntary facing intent and finite shared turn/translation resolution;
- navigation-owned objectives, clearance, collision, and Stage 8D waypoint behavior;
- read-only facing certification reporting.

The complete suite passes 289 tests. The official 100-seed hash is `3c846be32413b75976362555fcbe8610c15d29e321b00741485872c54769826b`; the 1,000-seed hash is `ad2563ef2eb76368678be3da1d07ae095f864b439207b2f1ea943702e8d1a4a3`. The large cohort produced 958 combat victories, 42 zero-survivor finishes, no hard timeouts, and no pathfinding failures. Certification is evidence for mechanics and stability, not balance approval.

## Determinism safeguards

- Tactical evaluation remains scheduled on integer ticks in stable combatant-ID order.
- Candidate generation and tie resolution use fixed ordering; add no RNG unless a separately approved genuine tie requires it.
- Movement resolution remains stable and zero-RNG.
- Gather all firing intents before damage as today.
- Canonical snapshots contain only authoritative state; observational diagnostics remain separate.
- Every intentional hash change must identify the responsible behavior and version transition. Never regenerate goldens merely because tests fail.

## Information-boundary safeguards

- Policy APIs accept copied own/perception/memory/capability data, not `MatchState` or enemy `CombatantState` when avoidable.
- Route queries receive remembered/perceived positions only.
- Tests mutate unseen live position, facing, velocity, durability, heat, target, and navigation independently and prove no decision change.
- Stage 10 observer truth and experimental participant roles never enter production APIs.

## Rollback boundaries

Keep changes separable in this order: types/pure math; perception copy; policy; candidate generation; movement integration; orchestration/versioning. If certification fails, revert the last bounded integration layer rather than altering tuning. Do not delete historical Stage 10 code or reports.

## Expected identity/documentation changes

The integration is authoritative gameplay behavior and should advance the simulator version and rules identity. New authoritative AI/movement configuration must be explicitly normalized. Content, arena, RNG, event, replay, and telemetry schemas advance only if their serialized contracts genuinely change. Update README, Build Bible, Architecture, Decision Log, Feature Registry, Test/Determinism, and this plan with implemented results.

## Explicitly out of scope

- Reverse, strafing, orbit locomotion, pilot skill, initiative, evasion, flank/rear bonuses.
- Chassis, durability, weapon, heat, accuracy, range, arena, spawn, target-scoring, commitment, or engagement-envelope tuning.
- Renderer, art production, accounts, progression, persistence, economy, or livestream integration.
- Balance conclusions or required win rates.
- Creation of the Combat Baseline v0.1 tag before certification passes.

## Certification completion

The bounded integration is certified. The final simulator/rules identities are `0.1.0-combat-baseline-v01` and `mech-rules-v0.1-combat-baseline-v01`; the normalized rules configuration hash remains `4baaa26047c3326b9c0d0e3d9de8bb6d7318d40ef40938f909742637c84b30e8`. The certification correction changes only authoritative progress/replan behavior: deliberate shared-authority translation sacrifice no longer accumulates false blockage, and static rejection caused by facing/path divergence no longer requests an equivalent route that cannot resolve it. Navigation and collision remain authoritative.

The repeated 1,000-seed cohort hash is `ea59769d9da96c7a3dbaad365d58213c8eb520a583d6d49deac369ae767af481`; it has no hard timeout, no pathfinding failure, no equivalent-route replan, and 30 changed-route replans that all restore useful progress. The plan is complete; subsequent work begins with the visual combat sandbox/renderer foundation and must consume authoritative simulation output.
