# Stage 12C — Opening Volley Concentration & Lethality Attribution

## Purpose and scope

Stage 12C is a read-only attribution audit over the exact Stage 12A `BASELINE` and `WIDE_SEPARATION` configurations. It explains how legal opening fire becomes damage and early elimination without changing production combat, targeting, weapons, armor, movement, AI, arena geometry, identities, or the certified tag.

Paired seeds `0000000000000000` through `0000000000000027` provide 40 matches per variant. A second independent execution reproduced the complete analysis hash. The observer reads the authoritative attack and event streams after normal simulation and never resolves damage or feeds data back into gameplay.

## Exact timing and opening-window definition

Activation is tick 61. The first autonomous decision is tick 76: `(76 - 61) / 60 = 0.250` seconds. “15 ticks after activation” and “tick 76” therefore describe the same decision using relative and absolute tick coordinates, not different events.

The **opening decision window** is the half-open launch interval `[first WEAPON_GROUP_FIRED tick, first fire tick + aiDecisionIntervalTicks)`. In this cohort that is `[76, 91)`. An attack is an opening-volley member only by its authoritative launch tick. Every member is followed to its authoritative resolution even when a projectile resolves after tick 90. This avoids excluding slow missiles while also excluding the next autonomous firing decision.

Definitions:

- **Same tick:** equal authoritative event tick. Events are still sequential and totally ordered by `sequence`; “same tick” does not mean physically simultaneous.
- **Physical weapon launch:** one weapon instance listed by `WEAPON_GROUP_FIRED`.
- **Individual attack:** one authoritative attack resolution. Missile launchers create multiple individual missile attacks per physical launch.
- **Positive damage:** applied armor plus structure damage; a hit with zero applied damage is retained as a hit but not called damaging.
- **Early elimination:** destruction before 5.0 active seconds, matching Stage 12A.
- **Before meaningful movement:** less than 2 world units of cumulative travel before destruction. This is an observational threshold, not a gameplay rule or proof of failed tactical intent.

## Opening-volume and concentration results

| Measure per match | Baseline | Wide separation |
|---|---:|---:|
| Physical group volleys | 18 | 16 |
| Physical weapon launches | 36 | 32 |
| Individual attacks | 92 | 68 |
| Hits | 58.950 | 46.025 |
| Actual damage, mean | 216.668 | 190.050 |
| Actual damage, median | 211.100 | 191.100 |
| Actual damage P25–P75 | 198.700–236.600 | 166.700–208.900 |
| Mean maximum damage to one target | 56.448 | 61.275 |
| Mean largest-target share of opening damage | 26.1% | 32.2% |
| Opening heat generated | 304 | 264 |

Wide separation reduced total launch, attack, hit, and damage volume, consistent with Stage 12B's reduced legal-pair count. It did **not** spread the remaining damage more evenly: the most-damaged participant received a larger average share. This is measured association, not a controlled proof that geometry causes target concentration; the geometry also changes available targets and later RNG-consuming trajectories.

### Defender-build exposure

Each build has 80 appearances per variant (two per match).

| Build | Baseline damage | Wide damage | Baseline unique opening attackers | Wide unique opening attackers | Baseline multi-damaging-attacker rate | Wide rate |
|---|---:|---:|---:|---:|---:|---:|
| Assault Brawler | 32.174 | 28.648 | 1.087 | 1.137 | 18.8% | 41.3% |
| Heavy Fire Support | 27.858 | 24.700 | 0.912 | 0.988 | 0.0% | 33.8% |
| Light Skirmisher | 17.620 | 14.032 | 0.988 | 0.900 | 10.0% | 20.0% |
| Medium Generalist | 30.682 | 27.645 | 1.012 | 0.975 | 20.0% | 33.8% |

The low observed Light damage is truncated by its low durability: applied damage cannot exceed remaining armor/structure, so it must not be read as low attack pressure. The exact lethal traces below are more informative.

## Weapon-family contribution

| Weapon family | Baseline attacks / hits / damage | Wide attacks / hits / damage |
|---|---:|---:|
| Medium Laser | 720 / 608 / 3,576.0 | 720 / 493 / 2,831.0 |
| Autocannon | 320 / 225 / 2,448.0 | 320 / 252 / 2,638.0 |
| Heavy Energy | 80 / 44 / 825.0 | 80 / 56 / 1,077.0 |
| LRM | 1,600 / 928 / 839.733 | 1,600 / 1,040 / 1,056.0 |
| SRM | 960 / 553 / 978.0 | no opening launches |

Counts distinguish individual missile attacks from physical launches. Medium Lasers contribute the most opening damage in both variants and, as Stage 12B established, always provide the first positive-damage event. Heavy Energy can independently destroy a Light in the first tick: it depletes a 7-point side section, penetrates structure, and a following Medium Laser finishes the remaining structure. Wide separation removes opening SRM launches but does not remove medium/long-range lethality.

Heat generated is deterministic within each layout (304 baseline, 264 wide) because the opening physical launch set is constant across these seeds. Per-evaluation heat-withhold attribution is unavailable: production retains only current-tick fire-control diagnostics. The audit did not change telemetry semantics to manufacture that history.

## Early lethality

| Measure (<5 s) | Baseline | Wide separation |
|---|---:|---:|
| Early eliminations | 106 | 88 |
| With ≥2 damaging attackers before death | 25 (23.6%) | 43 (48.9%) |
| With ≥2 damaging attackers on lethal tick | 3 | 8 |
| Lethal attack belonged to opening volley | 71 (67.0%) | 39 (44.3%) |

The opening volley is directly lethal in most baseline early deaths. Wide separation reduces early eliminations and makes later attacks more important, but the early deaths that remain more often contain contributions from multiple attackers. Same-tick multi-attacker deaths are a minority in both configurations. Most “multi-attacker” early deaths therefore accumulate sequential authoritative damage across ticks rather than being simultaneous dogpiles.

### Light-specific result

| Measure | Baseline | Wide separation |
|---|---:|---:|
| Light early eliminations / 80 appearances | 58 (72.5%) | 47 (58.8%) |
| Before 2 units cumulative movement | 55 / 58 | 38 / 47 |
| Mean opening-volley damage among early-dead Lights | 21.983 | 23.340 |
| Mean total damage at early Light death | 24.724 | 27.800 |

The Light starts with only 22 total armor-plus-structure durability. A single attacker can therefore destroy it without target concentration. In observed tick-76 traces, one Heavy can apply 7 side armor damage plus 13 structure damage with Heavy Energy, then the same attacker's Medium Laser applies the final 2 structure. A single opposing Light can likewise apply four ordered Medium Laser hits totaling 22 through one side and structure. Multi-attacker concentration is real in some traces, but it is not required for opening Light destruction.

Seed `0000000000000001` contains a baseline same-tick multi-attacker Light death: one Light strips LEFT armor and damages structure, then Heavy Energy from a second attacker strikes RIGHT armor/structure and supplies the lethal event. The six positive-damage events all occur at tick 76 but retain distinct event sequences 128–148.

Consequently, **mechanically established** relationships are: the damage pipeline applies ordered hits to directional armor then structure; 22 applied points are sufficient to destroy a pristine Light; and one legal opening attacker can deliver that amount in the first decision tick. **Associated but not isolated**: layouts with larger maximum-target damage shares and multi-attacker histories show concentrated pressure. A targeting counterfactual would be required to claim concentration itself causes the population-level early-death rate.

## Baseline versus wide separation

Wide separation removes four physical weapon launches and 24 individual attacks per match, reduces opening damage by 12.3%, and reduces early eliminations by 17.0%. Light early elimination falls by 11 of 80 appearances. It does not create an opening-safe Light: 38 of the 47 wide-layout early Light deaths still occur before 2 units of movement, and long/medium-range single-attacker sequences remain sufficient for destruction.

The comparison supports a combined mechanism:

1. Legal firing opportunities exist at the first decision in both layouts.
2. Baseline offers more opening fire volume.
3. Damage sometimes concentrates through multiple attackers, especially in the wide cell's surviving lanes.
4. Light's low total and per-facing durability allows single-attacker opening sequences to be lethal even without concentration.

This stage does not establish which production parameter should change, whether one should change, or a healthy target value.

## Representative diagnostic seeds

- Baseline `0000000000000002`: most early eliminations and a fully ordered, same-tick two-attacker Light destruction.
- Baseline `0000000000000014`: highest total opening damage.
- Baseline `0000000000000019`: highest target-concentration score (damaging-attacker count, then target damage).
- Wide `0000000000000012`: highest total opening damage.
- Wide `0000000000000022`: highest target-concentration score.
- Wide `0000000000000019`: most early eliminations.

Selection is deterministic from measured metrics with seed order as the tie-break; these are diagnostic examples, not hand-selected dramatic cases.

## Determinism, limitations, and determination

The certified 100-seed production hash reproduced exactly as `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`. Two independent 80-match analyses reproduced hash `bcd3e400f11f2d8f471a78bf3306e053ed52f7a38476d6a5496310fc1b5ba51d`. Observed and unobserved runs match event hash, final-state hash, and RNG draw count in focused tests.

Limitations:

- Wide-separation results are paired by seed but not paired in subsequent RNG trajectory after geometry changes combat opportunities.
- Applied damage is capped by remaining durability; target damage means cannot represent uncapped incoming potential.
- Target selection was observed, not experimentally controlled; concentration is not proven causal.
- The 2-unit movement threshold is a compact observational proxy. It does not prove that a tactical reassessment would otherwise have succeeded.
- Opening heat generation is measured, but per-evaluation heat restrictions are not historically retained.

**Evidence-backed determination:** opening lethality is not solely a many-attacker focus-fire phenomenon. It is the combination of immediate legal fire, high opening weapon volume, occasional multi-attacker concentration, directional section depletion, and—most decisively for Lights—enough single-attacker per-tick damage to exhaust their 22 total durability before movement can develop. Wide separation lowers volume and early deaths but leaves that single-attacker mechanism intact.

Recommended next bounded stage: a controlled **opening lethality-factor isolation** experiment with the same small paired seed set, varying exactly one factor per cell (for example damage scale versus a clean target-dispersion control, if one can be implemented entirely in the experiment harness). This would distinguish raw durability/damage sufficiency from target concentration. No production value should be changed in that stage.
