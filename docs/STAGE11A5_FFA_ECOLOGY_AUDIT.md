# Stage 11A.5 — Certified FFA Ecology Audit

## Authority and scope

This is observational evidence for the certified `combat-baseline-v0.1` gameplay. It uses the unchanged standard eight-combatant composition—two each of Light Skirmisher, Medium Generalist, Heavy Fire Support, and Assault Brawler—and consecutive seeds `0000000000000000` through `00000000000003e7`. It neither changes nor approves changes to chassis, weapons, heat, AI, facing, navigation, arena, RNG, or match rules.

The runner first reproduces certified 100-seed hash `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`. A read-only per-tick observer then copies target attention, selected-target-relative presentation, exposure windows, tactical modes, facing translation cost, event interactions, and destruction residue. Tests compare observed and ordinary execution hashes and RNG counts.

## Cohort result

The 1,000 matches produced 958 combat victories, 42 zero-survivor finishes, no hard timeout, mean duration 24.83 seconds, median 23.36 seconds, P95 44.00 seconds, and maximum 112.55 seconds. Each build appeared 2,000 times.

The primary and independent repeat both produced Stage 11A.5 analysis hash `f159c19d7b736f2b3bfa0204a688fef73b71f4efa4640c2a0eb203803ff72254`. The primary observer-enabled run took 216.81 seconds at 276.74 matches/minute; both complete runs took 434.01 seconds. Wall-clock values are excluded from deterministic hashing.

| Build | Wins | Win/appearance | Mean placement | Top 2 | Survival | Mean life | KOs | Damage | Damage/live sec |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Assault Brawler | 665 | 33.25% | 2.29 | 65.85% | 33.25% | 21.64 s | 3,995 | 297,817.6 | 6.88 |
| Heavy Fire Support | 166 | 8.30% | 4.20 | 16.80% | 8.30% | 10.82 s | 1,335 | 142,379.5 | 6.58 |
| Medium Generalist | 122 | 6.10% | 4.68 | 15.60% | 6.10% | 9.11 s | 1,451 | 147,796.1 | 8.11 |
| Light Skirmisher | 5 | 0.25% | 6.83 | 1.75% | 0.25% | 2.88 s | 261 | 71,395.6 | 12.38 |

Win/appearance is normalized for two copies per match; it is not the fraction of match victories owned by a build. Zero-survivor matches have no winner.

## Physical asymmetry

Starting durability is 50 Light, 100 Medium, 150 Heavy, and 200 Assault. Assault therefore has 4× Light, 2× Medium, and 1.33× Heavy durability. Maximum speeds are 7.5, 6.0, 4.5, and 3.0 world units/second respectively; turn rates are 3.5, 2.8, 2.1, and 1.4 radians/second. Assault also has the largest nominal cycle damage (68) and nominal cooldown-normalized damage opportunity (20/s versus approximately 12/s for the other three), although range, hit probability, heat, and survival constrain realized output.

Light dealt the most damage per live second, but its short survival converted that intensity into only 0.13 KOs/appearance. Assault combined long survival, 1.998 KOs/appearance, the largest raw damage, and the strongest total durability. This supports benchmark-value asymmetry as a major association; it does not by itself establish a balance defect.

## Heat and firepower

Assault accuracy was 58.37%, Heavy 56.40%, Medium 70.15%, and Light 77.57%. Medium remained NORMAL for all sampled live time. Assault spent 11.47% HOT and had 12,766 heat-withheld evaluations; Heavy spent 10.24% HOT with 824 withheld evaluations. Light spent 28.47% HOT and 14.56% CRITICAL with 22,239 withheld evaluations. Thus Light's nominal 16 heat/s burden materially constrained its firing opportunities, while Assault's larger capacity supported much more total combat despite substantial withholding.

## Directional presentation and facing

Selected-target-relative FRONT presentation was 87.96% Assault, 79.19% Medium, 77.95% Light, and 72.68% Heavy. Assault REAR presentation was 0.13%, with one >=60-tick rear window; Light was effectively never rear-presented but frequently died through SIDE sectors. Assault suffered 1,248 of 1,335 lethal penetrations through FRONT and none through REAR. This associates current facing preservation with Assault survival, while also showing that FRONT is not forced and sustained SIDE windows remain common.

Presentation is measured against the defender's selected target. In a multi-attacker FFA it is not a claim that the same sector faced every attacker.

## Target attention and FFA pressure

Normalized mean concurrent attackers were 0.696 Assault, 0.802 Medium, 0.819 Light, and 1.146 Heavy. Assault accumulated the most raw selected-target ticks and incoming damage because it lived much longer, but received the lowest concurrent pressure per live tick. Heavy experienced the strongest normalized attention and multi-attacker pressure. Assault's 6.08 incoming damage/live second was also the lowest, versus 7.30 Medium, 8.97 Light, and 9.79 Heavy.

The evidence therefore associates FFA ecology with outcomes, but does not support the simple hypothesis that Assault is ignored: it absorbed the most total damage and attacks. Its advantage combines lower normalized concurrency, high durability, strong facing, long opportunity, and high firepower.

## Mobility and tactics

Assault traveled the greatest aggregate distance because it survived longest, with average translating speed 2.22 and 25.92% stationary time. Its tactical occupancy included 35.57% facing preservation, 12.28% angular positioning, and 27.80% recovery/reassessment. Heavy was 85.51% stationary and 46.49% in facing preservation; Light was 72.58% stationary despite high maximum speed because its median survival was only 0.63 seconds and facing/turning consumed much of its brief opportunity. No build recorded a pathfinding failure; only 30 replans occurred across the cohort.

Raw stationary or progress counts are not treated as defects. Certified navigation semantics and prior Stage 8E evidence remain authoritative.

## Interaction evidence

The machine-readable artifact includes all 16 attacker-build → defender-build cells with target ticks, attacks, hits, actual damage, KOs, and struck sectors. These are natural-FFA interactions, not duel results. Examples: Assault produced 1,219 KOs against Medium, 1,110 against Heavy, 710 against Light, and 956 against Assault; Light produced only three KOs against Assault despite 14,731.3 actual damage. Cross-build differences include survival opportunity, third-party pressure, range, and target selection and must not be interpreted as isolated matchup odds.

## Representative replay seeds

- Assault dominant victory: `0000000000000004` (maximum deterministic Assault KO-plus-damage score among Assault wins).
- Assault early elimination: `000000000000006e` (earliest destroyed Assault).
- Light high placement: `0000000000000034` (best Light placement, stable seed tie-break).
- Medium high placement: `000000000000000b`.
- Heavy high placement: `0000000000000019`.
- Strong multi-attacker pressure: `0000000000000010`.
- Meaningful rear exposure: `0000000000000239`.
- Longest match: `0000000000000045`.
- Median-duration representative: `00000000000000c1`.

## Interpretation

Supported classification: **A + C + E**. Expected benchmark-build asymmetry is a major contributor; production mobility/facing behavior materially strengthens Assault presentation and survival; multiple mechanisms combine. Target ecology is associated—especially lower normalized Assault concurrency and extreme Heavy pressure—but is not independently established as the primary cause.

Unsupported: equal win rates as a fairness requirement; isolated 1v1 conclusions from FFA interactions; a numerical balance correction; a claim that speed alone should let Light defeat Assault; or a claim that stationary time is necessarily defective.

## Limitations and future-only questions

Presentation is relative to selected target rather than all incoming bearings. Existing events support weapon-group launches and heat withholding, but do not reconstruct every counterfactual firing opportunity. Destruction residue is sampled after authoritative damage resolution. No causal variable was manipulated.

Future design topics recorded without implementation: acceleration, braking, inertia, reverse, chassis-class mobility commitments; MASC, stealth and their drawbacks; evasion only if physical mobility evidence warrants it; arena cover/terrain ecology; and non-destructive ownership with damage-linked salvage, repairs, research, crafting, and manufacture. These are not Combat Baseline v0.1 mechanics.
