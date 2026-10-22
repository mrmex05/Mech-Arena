# Stage 13E — bounded inner-spawn placement experiment

This experiment leaves the certified production arena and the original Stage 13C arena available unchanged. Its separately identified `INNER` variant changes only stable physical slots `stage13c-spawn-03` and `stage13c-spawn-07`; combatant numbers are randomized occupants and are not slot identities.

The north building spans `y=28..36`, and the original north slot is `(0,40)`. Reflecting the slot's 4-unit building-edge offset across the building puts it at `(0,24)`, south of the building. The south geometry mirrors this exactly: `(0,-40)` becomes `(0,-24)`, north of the `y=-36..-28` building. Both retain 4 units of edge clearance, leaving 1.6 units beyond the maximum Assault collision radius of 2.4. Both face the arena center. Validation checks every pairwise route at radius 2.4, spawn separation, inward facing, unchanged obstacles, and unchanged remaining slots.

Run `npm run experiment:stage13e`. The runner first gates on certified production hash `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`, then selects a bounded matched-seed cohort that covers every moved slot × chassis stratum at least three times, including Light in each slot. It compares opening LOS and legal attackers, damage at 1/3/5 seconds, first elimination, survival, wins, movement intents, replans, path failures, and whether initial legal exposure moves from the adjacent corner slots to center/other slots. Results are written to `benchmarks/stage13e-inner-spawn-placement.{json,txt}`.

For visual comparison, run `npm run sandbox [-- SEED]`, open `http://127.0.0.1:4173/`, and switch between **Original experimental arena** and **Inner-spawn variant** while keeping the same mobility selection and seed. This reuses the existing sandbox; it adds no renderer or replay architecture.

The cohort is diagnostic, bounded, and opt-in. It does not approve or promote the variant, and matched seeds do not imply identical later histories after the placement intervention changes closed-loop combat.
