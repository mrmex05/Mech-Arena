# Stage 12B — Opening Engagement Geometry Audit

## Purpose and status

Stage 12B explains why Stage 12A's wide-separation cell still records first damage at approximately 0.25 seconds. It is a read-only diagnostic over the exact Stage 12A `BASELINE` and `WIDE_SEPARATION` configurations. No production rule, arena, spawn, weapon, target policy, identity, replay contract, or certified tag changed.

## Exact measurement

“First damage” is the earliest authoritative `ARMOR_DAMAGED` or `STRUCTURE_DAMAGED` event whose `amountApplied` is positive. Its time is `(event.tick - activeStartTick) / 60`. It is neither a reporting floor nor an average artifact: all 40 baseline and all 40 wide-separation matches produced first fire, first hit, and first positive damage exactly 15 ticks—0.250 seconds—after activation.

Combatants activate at tick 61 and receive `nextDecisionTick = activation + 15`. At tick 76, targeting refreshes perception and selects targets, movement executes, fire control evaluates the selected target, and eligible instant weapons resolve in that same authoritative tick. Therefore 0.25 seconds is the first scheduled autonomous decision opportunity. When several attacks resolve at tick 76, “first” within the tick follows deterministic combatant/group/attack event order; it does not imply that only one combatant caused opening pressure.

## Method

Five pilot seeds validated the observer, followed by paired seeds `0000000000000000` through `0000000000000027`—40 per variant. The observer captures activation geometry, calls the existing pure authoritative weapon-group evaluator, and observes events as emitted. It does not calculate hits or damage, draw RNG, mutate match state, or feed decisions.

Opening concepts are kept separate:

- **In hard range:** at least one group weapon's hard maximum reaches the target.
- **LOS:** the existing arena LOS helper reports no static-obstacle intersection.
- **Legal firing solution:** the existing weapon-group evaluator accepts at least one group, including operational/readiness, LOS, hard range, minimum accuracy, and heat legality.
- **Selected:** production target selection actually chooses the target at the first decision.
- **Firing arc:** `NOT_APPLICABLE`; production has no weapon-facing arc restriction.

## Opening geometry

Each variant contains 2,240 ordered attacker-target observations across 40 seeds.

| Measure | Baseline | Wide separation |
|---|---:|---:|
| Mean center distance | 76.999 | 75.331 |
| Minimum center distance | 22.204 | 40.000 |
| Unobstructed LOS pairs | 1,920 / 2,240 (85.7%) | 960 / 2,240 (42.9%) |
| At least one weapon in hard range | 1,356 / 2,240 (60.5%) | 1,515 / 2,240 (67.6%) |
| Authoritative legal firing pairs | 1,040 / 2,240 (46.4%) | 712 / 2,240 (31.8%) |
| Combatants with ≥1 legal incoming attacker | 320 / 320 | 320 / 320 |

Wide separation raises the minimum separation substantially and halves unobstructed lanes, but it does not increase the overall mean distance: its evenly distributed perimeter points remove both the baseline's very close and very distant relationships. More pairs fall inside some long-range weapon's reach, while fewer have both LOS and sufficient accuracy to be legally fired. Crucially, every participant still has at least one legal incoming attacker.

### Initial exposure by build

| Build | Baseline legal incoming | Wide legal incoming | Baseline LOS incoming | Wide LOS incoming | Exposed in both |
|---|---:|---:|---:|---:|---:|
| Assault Brawler | 3.150 | 2.250 | 6.000 | 2.900 | 100% |
| Heavy Fire Support | 3.025 | 2.100 | 6.000 | 2.900 | 100% |
| Light Skirmisher | 3.525 | 2.237 | 6.000 | 2.950 | 100% |
| Medium Generalist | 3.300 | 2.313 | 6.000 | 3.250 | 100% |

The wide layout reduces concurrent geometric opportunity for every build, including Light, but never creates an opening-safe participant.

## Causal traces

| Timing | Baseline | Wide separation |
|---|---:|---:|
| First physical fire | 0.250 s in 40/40 | 0.250 s in 40/40 |
| First successful hit | 0.250 s in 40/40 | 0.250 s in 40/40 |
| First positive damage | 0.250 s in 40/40 | 0.250 s in 40/40 |
| Mean first elimination | 0.757 s | 1.388 s |
| Median first elimination | 0.633 s | 0.917 s |

Every first-damage attacker-target pair was already a legal opening pair at activation. In baseline, first damage occurred at 22.204 world units in all 40 seeds; neither participant had translated or rotated. In wide separation, mean first-damage distance was 40.743 units. Seven traces had some participant translation and 24 had some rotation during the tick, but those pairs had already passed the activation-time legal eligibility test. Movement was therefore not required to create the firing opportunity.

All 80 first-damage events came from an instant Medium Laser. Its 72-unit hard maximum and nonzero range effectiveness at approximately 40 units allow an immediate shot once the scheduled target is selected. Projectile weapons can fire at the same decision but resolve later; deterministic event ordering makes an instant laser damage event the first recorded positive damage.

Representative seed `0000000000000000`:

- Baseline: combatant 01 fires four Medium Lasers at combatant 05 from 22.204 units at tick 76. Both are unmoved/unrotated; the hit damages LEFT armor in the same tick.
- Wide separation: combatant 01 fires four Medium Lasers at combatant 06 from 40 units at tick 76. Both are unmoved/unrotated; the hit damages RIGHT armor in the same tick.

The latest first-damage seed is also `0000000000000000` because every seed ties at tick 76; seed ordering is the deterministic representative tie-break.

## Supported explanation

The dominant supported explanation is the interaction of **remaining opening LOS plus existing weapon reach**, activated by the **first scheduled target-selection/fire-control tick**. Targeting is necessary to choose among legal visible opponents, but no special target-concentration behavior is needed to explain onset: every participant has at least one legal incoming solution, and every observed first-damage pair is legal before the first decision. Initial facing is not a firing restriction because production has no weapon arc rule.

Wide separation does reduce exposure and delays mean elimination by 0.631 seconds, so it is not ineffective. It simply does not eliminate all opening lanes, and Medium Lasers remain effective at the resulting distances. The evidence does not establish that range, LOS, spawn geometry, or targeting should be changed in production.

## Determinism, limitations, and conclusion

The certified 100-seed hash reproduced exactly as `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`. Independent reports reproduced analysis hash `d4f63c6071c464d4a10b4c438feea7f8f0f97e2816861e4a64796d459c36cba4`.

Limitations:

- Group eligibility is authoritative and pure, but actual Balanced firing also requires target selection and its heat-state selectivity threshold.
- Wide geometry is paired by seed, but later combat trajectories and RNG-consuming attacks necessarily diverge.
- This audit identifies the onset mechanism; it does not establish a healthy desired opening time.
- It does not isolate a target-concentration counterfactual or propose balance values.

**Conclusion:** The 0.25-second onset is fully explained. It is the exact first AI decision interval, at which existing long/medium-reach weapons—consistently an instant Medium Laser for the first damage event—can fire through at least one surviving LOS lane. Wide separation reduces legal pair count but leaves every combatant exposed to at least one legal opening attacker.

Recommended next bounded stage: an observational **opening-volley concentration and lethality attribution** audit. Measure how many attackers fire at each target on tick 76, the damage contributed by weapon family/build, and how that simultaneous opening pressure produces the 0.25–1.4 second elimination distribution. Do not change targeting, damage, range, or spawns in that stage.
