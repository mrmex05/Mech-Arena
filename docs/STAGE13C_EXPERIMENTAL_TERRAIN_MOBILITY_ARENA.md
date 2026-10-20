# Stage 13C — Experimental Terrain Arena & Mobility Comparison

## Purpose and isolation

Stage 13C adds one deterministic, opt-in terrain arena and compares it with Solaris under production and Stage 13A/13B mobility. It changes no production arena, movement, AI, targeting, weapon, damage, armor, heat, chassis value, identity, or baseline tag. Results are diagnostic, not a production-arena or mobility decision.

## Arena geometry

The arena remains 120×90. All ten footprints are ordinary authoritative solid rectangles used identically by collision, pathfinding, and LOS.

| Footprint | minX | minY | maxX | maxY |
|---|---:|---:|---:|---:|
| central-nw | -24 | 6 | -8 | 20 |
| central-ne | 8 | 6 | 24 | 20 |
| central-sw | -24 | -20 | -8 | -6 |
| central-se | 8 | -20 | 24 | -6 |
| diagonal-southwest | -7 | -4 | -2 | 1 |
| diagonal-northeast | 2 | -1 | 7 | 4 |
| perimeter-west | -50 | -18 | -40 | 18 |
| perimeter-east | 40 | -18 | 50 | 18 |
| perimeter-north | -16 | 28 | 16 | 36 |
| perimeter-south | -16 | -36 | 16 | -28 |

Rotated rectangles are not part of the authoritative arena contract, so the two diagonal-theme blockers are bounded offset axis-aligned squares. Four cardinal spawns sit behind perimeter screening at `(-54,0)`, `(0,40)`, `(54,0)`, `(0,-40)`; four diagonal spawns are `(-38,38)`, `(38,38)`, `(38,-38)`, `(-38,-38)`. All face inward.

Arena hash: `ec45f9a0af341e891e335597173e73d7dd9c0d42b33b71afcaefa04b793f799e`.

## Clearance validation

- Arena and all eight spawn clearances pass the ordinary validator at the largest `2.6` collision radius.
- All 28 unordered spawn-pair routes are connected at radius `2.6`.
- Representative opposite-cardinal routes require multiple waypoints rather than penetrating perimeter/central blockers.
- LOS through a blocker and direct path clearance agree: a screened line is both LOS-blocked and unavailable as a direct radius-clear route.
- No isolated spawn pocket or unreachable spawn region was found.

## Four-cell method

Twenty consecutive seeds (`0000000000000000`–`0000000000000013`) ran in each cell after a three-seed pilot. Builds, combat rules, targeting, tactics, weapons, and seed policy were constant. Terrain and mobility were the only selected factors. Closed-loop states diverge after these interventions, so later tactical decisions are not assumed identical.

Meaningful angular maneuver retains Stage 12A's corrected attacker-owned definition: an `ANGULAR_POSITIONING` episode lasting at least 15 ticks, moving at least 2 units, and changing target-relative bearing by at least 22.5°. Repositioning requires an angular episode of at least 15 ticks and 3 units. Neither side/rear damage nor angle alone is counted as flanking.

## Results

| Cell | Mean / median duration | Opening LOS / legal | Exposed combatants | First elimination | Light early (<5s) | Light mean survival | Maneuver / reposition | Rotation-only | Replans / path failures |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Existing + production | 26.842 / 25.758 s | 85.7% / 46.3% | 160/160 | 0.486 s | 26/40 (65.0%) | 3.687 s | 5 / 20 | 7,105 | 1 / 0 |
| Experimental + production | 44.542 / 37.058 s | 28.6% / 25.9% | 120/160 | 2.384 s | 18/40 (45.0%) | 9.210 s | 7 / 34 | 10,992 | 5 / 0 |
| Existing + experimental | 28.417 / 28.150 s | 85.7% / 46.3% | 160/160 | 0.486 s | 27/40 (67.5%) | 3.648 s | 5 / 16 | 14,279 | 0 / 0 |
| Experimental + experimental | 45.269 / 44.708 s | 28.6% / 25.9% | 120/160 | 2.472 s | 17/40 (42.5%) | 10.365 s | 8 / 28 | 21,508 | 0 / 0 |

First fire, hit, and damage remained `0.250 s` in every aggregate cell: partial screening did not remove all legal opening combat. The arena reduced ordered LOS pairs from 85.7% to 28.6% and legal pairs from 46.3% to 25.9%, while leaving two combatants per match without any legal incoming attacker at activation.

Terrain, not experimental mobility, accounts for the large opening change: mean first elimination rose by about 1.90–1.99 seconds, Light early elimination fell by 20–25 percentage points, and Light mean survival rose by 5.52–6.72 seconds in terrain cells. Experimental mobility alone did not improve Light opening survival on Solaris.

Measured maneuver counts rose modestly with terrain (5 to 7–8), while repositioning rose from 20 to 34 under production mobility and to 28 under experimental mobility. This supports additional tactical opportunity, but longer survival contributes more observation time and the sample is small. It does not prove superior AI or balance.

Experimental mobility continued to impose substantially more rotation-only behavior. The combined terrain/mobility cell recorded 771 stop–turn episodes and 1,377 facing-directed static rejections. These were not pathfinding failures. Terrain produced five production-mobility replans across 20 matches, all without pathfinding failure or timeout.

Across the 20-match cells, waypoint arrivals increased from 7 to 71 under production mobility and from 5 to 67 under experimental mobility when the terrain arena was selected. Total movement likewise rose from 3,265.15 to 7,980.59 world units for production mobility and from 3,153.99 to 7,572.44 for experimental mobility. The added travel therefore reflects actual route execution through the terrain layout rather than timeout inflation.

Winner counts changed descriptively: Assault wins fell from 17/20 in both existing-arena cells to 8/20 with terrain/production mobility and 7/20 with terrain/experimental mobility. Heavy, Medium, and Light wins appeared in terrain cells. Twenty seeds are insufficient for balance claims.

## Representative seeds and visual limitation

- `0000000000000003`: highest measured maneuver/reposition evidence in both terrain cells.
- `0000000000000000`: longest experimental-arena/production-mobility match and a screened opening that delays first elimination.
- `000000000000000a`: longest combined terrain/experimental-mobility match and strong corner/stop-turn stress.

These seeds are metric-selected for later inspection. They were not represented as standard replays or claimed as visually inspected: the production replay recorder intentionally accepts certified standard configurations, and Stage 13C did not expand replay semantics or wire experimental configuration into the sandbox. Geometry, event, and trajectory evidence therefore remain headless in this stage.

## Determinism and certification

- Four-cell analysis and independent repeat: `11e8d5b07b7c2051882982c0adb0c80d8a770e0690bf45c0b787d69878807ad0`.
- Certified 100-seed control: `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.
- No cell timed out; no pathfinding failure or accepted collision violation occurred.
- Existing arena + production mobility reproduces ordinary event, final-state, telemetry, and RNG evidence.
- Arena construction, observation, and aggregation consume zero gameplay RNG.
- Production identities and `combat-baseline-v0.1` remain unchanged.

## Interpretation and recommendation

**Supported:** solid partial screening materially changes opening exposure, delays early elimination, extends Light survival, and increases measured repositioning opportunity without breaking navigation. The arena effect is much larger than the mobility-only effect in this cohort. Experimental mobility remains reliable but compounds stop–turn and facing-directed rejection costs in dense terrain.

**Not established:** that this exact layout should ship; that longer matches are automatically better; that any win distribution is balanced; that acceleration/braking should enter production; or that terrain alone fixes tactical AI.

Recommended next bounded stage: presentation-only experimental-arena inspection support, or a small arena-geometry validation stage that compares a few predeclared representative seeds visually without changing replay semantics. Do not tune combat or promote mobility/terrain from this evidence alone.
