# Combat Baseline v0.1 Movement/Facing Decision

Status: **APPROVED DESIGN CONTRACT; PRODUCTION INTEGRATION PENDING**  
Decision baseline: commit `7374ae05f34d7405e85e4286d0ccf6add2333b29`  
Scope: movement, facing, directional armor, and the future generic Balanced tactical layer.

This document closes the Stage 10 movement/facing research program. It is authoritative planning for the next bounded integration stage, but it does not claim that facing-aware tactics or shared turn/translation authority are implemented in production. Historical benchmark artifacts remain evidence rather than design authority.

## Evidence basis

- Stage 8C isolated an exact-corner waypoint execution loop; Stage 8D fixed it at the shared movement boundary; Stage 8E showed that most remaining legacy blocked ticks represented turning-in-place rather than literal collision blockage. The corrected 1,000-match cohort had no timeout or pathfinding failure.
- Stage 9A–9F separated build, loadout, durability, armor/structure ratio, speed, and turn effects. Total durability dominated controlled survival differences; speed improved positioning and hit avoidance; nominal turn rate had little independent effect under the then-current locomotion abstraction. These results prohibit treating headline FFA outcomes or nominal speed alone as a facing design rule.
- Stage 10A established production directional armor with FRONT/LEFT/RIGHT/REAR sections and no artificial flank multiplier. Stage 10B–10H demonstrated that geometry can create directional exposure, but route construction, route execution, and delivered pressure are distinct.
- Stage 10J/K corrected experimental role ownership: the explicit defender did not lose presentation in the Stage 10I episodes. Stage 10O showed that free stationary recovery was materially stronger than ordinary forward-coupled repositioning. Stage 10P showed that a finite shared turn/translation budget can express facing cost without free full translation plus full rotation.
- Stage 10Q/R showed that valid close-radius Light routes did not become sustained close circles. Turn-limited forward locomotion, radial correction, waypoint changes, frozen-route-center displacement, and tactical exits combined. A single Light in open space did not force meaningful Assault SIDE/REAR exposure.

No reviewed evidence conflicts with this decision contract.

## Accepted for Combat Baseline v0.1

1. Directional armor remains authoritative. Directional advantage comes from the struck section and its remaining armor, not a hidden accuracy or damage bonus.
2. Chassis-specific speed, turn rate, and collision radius remain authoritative and unequal.
3. Forward-oriented, physically constrained locomotion remains the foundation. Navigation, bounds, static clearance, local avoidance, collision separation, and waypoint execution remain authoritative.
4. Facing-aware defense is an approved tactical concept. A combatant may spend physical opportunity to present protected armor toward a legitimately perceived threat.
5. When tactical facing is exercised, turn and translation consume a finite shared opportunity. Stronger correction reduces translation; neither full independent rotation plus full translation nor snap rotation is allowed.
6. Facing-aware offensive positioning is an approved tactical concept. The AI may seek a reachable advantageous angle; it may not assume a requested angle or orbit will be delivered.
7. One generic, capability-driven Balanced tactical policy operates across all builds. Different behavior must emerge from capabilities, equipment, geometry, perceived state, and generic rules.
8. Tactical decisions and execution remain deterministic. Navigation and combat pipelines remain authoritative.
9. Existing production targeting, heat, firing, attack, damage, destruction, placement, and directional-armor behavior remain the integration baseline.

## Deferred

- Production reverse locomotion and the Stage 10E reverse executor.
- Strafing or independent lateral locomotion.
- Pilot skill and initiative effects.
- Explicit evasion mechanics.
- Flank accuracy bonuses, flank damage multipliers, or rear multipliers beyond existing section durability.
- Movement-stat, armor/durability, weapon, heat, accuracy, and engagement-envelope balance tuning.
- Final production content and final balance certification.

Future deterministic pilot hooks may eventually influence reevaluation timing, commitment, threat recognition, route tolerance, staleness recognition, or activation thresholds, but they have no Combat Baseline v0.1 gameplay effect.

## Rejected for Combat Baseline v0.1

- A perfect or success-seeking orbit controller.
- Teleporting, snapping, or kinematic angular positioning that bypasses production movement.
- Free independent facing correction while retaining full translation.
- Unrestricted reverse or strafing disguised as positioning.
- Chassis-name, build-name, combatant-ID, or spawn-ID tactical branches.
- Tactical decisions based on hidden live opponent state.
- Treating route construction as proof of delivered angular pressure.
- Requiring a lone Light in open space to orbit an Assault and force rear exposure.

## Directional-armor contract

Production retains the Stage 10A sector geometry and damage path. Attack facing is derived from immutable attack origin and defender pose under the established instant/projectile timing rules. Damage depletes the struck section before shared structure. FRONT, LEFT, RIGHT, and REAR remain physically meaningful. No additional flank reward is approved.

Rear exposure should emerge from geometry and circumstance: target fixation or switching, multiple attackers, terrain and LOS changes, movement commitments, retreat/disengagement, positional mistakes, or a successfully executed angular maneuver.

## Movement/facing contract

- Desired facing and desired translation are distinct tactical inputs, but physical execution resolves them together.
- Chassis turn rate caps angular change; chassis speed caps translation.
- A normalized shared opportunity prevents combined use beyond one tick's physical budget.
- Navigation supplies a legal path/translation direction and remains authoritative for clearance and collision.
- Strong facing correction may yield zero or very small translation for that tick. This is an explicit physical cost, not blockage or teleportation.
- Existing forward locomotion remains the default when no tactical facing demand is active.
- Firing does not grant or consume extra movement authority. Fire control reads the post-movement geometry at its established pipeline point.

The Stage 10P formula is evidence for this design direction, not frozen production code or necessarily the final production allocation formula.

### Production integration status

The subsequent production stage implemented a clean finite shared-opportunity resolver. Tactical facing intent is resolved in `arena/movement.ts`; normalized rotation demand consumes the same per-tick authority that would otherwise permit forward translation. Chassis turn rate and speed remain hard bounds, navigation/collision remain authoritative, and ordinary movement without tactical facing intent retains its prior contract. This status note does not retroactively alter the frozen decision or Stage 10 evidence.

## Balanced tactical contract

The future production tactical layer should express concepts equivalent to:

- `FRONTAL_ENGAGEMENT`: pursue the existing engagement envelope without special angular intent.
- `ADVANTAGEOUS_ANGLE`: request a reachable angle that may improve directional presentation while preserving useful range/LOS.
- `FACING_PRESERVATION`: prioritize defender-facing intent at a measurable positional cost.
- `RECOVER_REASSESS`: abandon stale, unreachable, or non-progressing tactical intent and return to a valid generic choice.

Exact names are not locked. Selection must use capabilities and perceived geometry, not labels. Commitment and staleness must prevent per-tick oscillation. Failure must degrade gracefully rather than regenerate an impossible orbit indefinitely.

## Information boundary

Allowed production inputs include own authoritative state; legitimately perceived target position and facing; remembered data retained by existing memory rules; own armor, heat, weapons, speed, turn rate, and radius; public arena geometry; LOS; and read-only route feasibility.

Forbidden inputs include unseen live opponent position, velocity, facing, armor, structure, heat, target, navigation, destination, firing intent, or diagnostic truth unavailable through perception. A memory record must remain a copied observation, never a live combatant reference.

Stage 10 experiment code often reads both participants directly and therefore must not be imported as production policy. Its omniscient experiment setup, role labels, frozen routes, counterfactual controllers, diagnostic observers, and result classification remain outside production decision-making.

## Multi-attacker expectation

Directional armor is expected to be more tactically expressive in multi-attacker combat than in an isolated open-field duel. A defender cannot necessarily present FRONT to several threats simultaneously. This is an intended emergent source of directional pressure; no dogpile director, flank bonus, or hidden multi-attacker modifier is approved.

## Experimental-code audit

| Component | Classification | Decision |
|---|---|---|
| `combat/directional-armor.ts` sector geometry | **A — safe to reuse directly** | Already production-owned, deterministic, tested, and used by attack/damage resolution. |
| Production directional damage handling | **A — safe to reuse directly** | Existing section depletion, overflow, events, KO, and placement semantics remain authoritative. |
| Stage 10H angular route construction | **B — reuse concept; reimplement** | Candidate legality, connectivity, and stable ordering are useful. Frozen defender-relative arcs and experiment assumptions must not become runtime policy. |
| Stage 10I tactical mode logic | **B — reuse concept; reimplement** | Generic modes, commitment, and staleness are useful patterns. Direct participant access, experiment setup, short routes, and diagnostic role formation are unsuitable for production. |
| Stage 10E reverse executor | **C — diagnostic only** | Production reverse is deferred; do not import it. |
| Stage 10P shared-authority controller | **B — reuse concept; reimplement** | Finite complementary opportunity is approved. The experiment directly mutates pose and uses bounded reverse translation, so it must not be transplanted. |
| Stage 10Q demand ladder | **C — diagnostic only** | It is a qualification/measurement harness, not gameplay logic. |
| Stage 10R observer/analyzer | **C — diagnostic only** | It is read-only evidence and may support later validation, not runtime decisions. |
| Stage 10J/K corrected role attribution | **D — historical/diagnostic** | Preserve as provenance for correct analysis ownership; no runtime role system is implied. |

No Stage 10 experimental module is currently imported by production runtime code. Production integration preserved that boundary: Stage 10P was reused as a concept, while Stage 10H/I informed stable candidates and tactical lifecycles without code promotion.

## Renderer handoff

The visual combat sandbox may begin after production movement/facing integration and certification establish:

- the movement/facing contract in production;
- stable directional armor;
- integrated generic tactical AI;
- deterministic, healthy simulation;
- no major movement or tactical loops;
- stable combat pipeline; and
- passed baseline certification.

Certification passed under the dedicated certification stage and authorizes the canonical `combat-baseline-v0.1` tag. Final balance, pilot skill, progression, livestream integration, persistence, and accounts are not prerequisites for renderer work.

## Certification record

The authoritative record is `benchmarks/combat-baseline-v01-certification.{json,txt}`. The corrected 100-seed hash is `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`; two independent 1,000-seed runs reproduce `ea59769d9da96c7a3dbaad365d58213c8eb520a583d6d49deac369ae767af481`. No balance value changed. Certification found and corrected progress accounting that conflated physical facing cost with replan-worthy blockage; it also proved prior sparse timeouts were a harness setup artifact.
