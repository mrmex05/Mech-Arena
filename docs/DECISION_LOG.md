# Decision Log

## Stage 10B — measure flanking capability before adding tactics

- Retain facing-unaware Balanced AI.
- Use a non-production defender-relative controller and controlled 560 armor / 240 structure durability.
- Define meaningful flank as 30 consecutive side/rear ticks plus a committed-fire opportunity.
- Compare static and non-facing-aware closing responses; closing is ordinary movement toward the attacker, not rear-defense logic.
- Treat `stage10b-flanking-analysis-v1` as experimental evidence only.

## Stage 10C — isolate movement objective from turn rate

- Hold the Stage 10B Light-like attacker/controller fixed.
- Compare stationary, closing, left/right lateral, retreating, and fixed-world objectives at three turn rates.
- Preserve forward-only production locomotion: retreat rotates the chassis toward the retreat destination and therefore presents rear armor.
- Do not infer approval for backpedaling, torso rotation, or facing-aware policy.

## Stage 10D — test reverse locomotion offline

- Keep reverse movement out of production MatchState and Balanced AI.
- Test five explicit ratios from 0% through 100% of forward speed.
- Face the attacker using production turn limits; translate opposite actual facing only after production-style clearance checks.
- Record that front preservation is mechanically feasible, but separation and obstacle handling remain limiting constraints.

## Stage 9A — controlled evidence precedes tuning

- **Decision:** Treat the Stage 8D 1,000-match FFA as control; add same-build mirror FFAs and full-arena, spawn-filtered, side-swapped 1v1s through the authoritative simulator.
- **Reason:** Headline FFA win rates conflate build effectiveness, matchup, survival opportunity, spawn geometry, and FFA dynamics.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** Analysis uses schema `stage9a-combat-analysis-v1`; no gameplay version or balance value changes. The full arena remains present in duels so public search geometry is not accidentally changed.

## Stage 9B — body/loadout factorial isolation

- **Decision:** Cross the four authoritative chassis snapshots with the four complete benchmark loadouts in an opt-in diagnostic harness.
- **Reason:** Standard builds couple durability, motion, thermal capacity, collision radius, and weapons; headline outcomes cannot attribute those effects.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** Equipment capacity remains a body-owned value. Over-capacity hybrids receive a diagnostic validation exemption only; production remains strict. Analysis schema is `stage9b-chassis-loadout-factorial-v1`; no gameplay identity changes.

## Stage 9C — durability causal isolation

- **Decision:** Cross all four bodies, exact production armor/structure packages, and all four loadouts in a 64-cell diagnostic experiment.
- **Reason:** Stage 9B found a large bundled body effect but could not distinguish durability from mobility, thermal capacity, or collision radius.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** Only armor and structure are substituted. Three accepted seeds per established spawn relationship and both orientations against four native controls produce 72 duels per cell and 4,608 total. Schema is `stage9c-durability-analysis-v1`; production content and gameplay identity remain unchanged.

## Stage 9D — fixed-total armor/structure isolation

- **Decision:** Cross four bodies, four loadouts, totals 50/100/150/200, and armor/structure ratios 30/70, 50/50, 70/30, and 90/10.
- **Reason:** Stage 9C established combined durability as the dominant body factor but all native packages share 70/30, leaving layer distribution unresolved.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** One accepted seed per established spawn relationship and both orientations against four native controls produces 24 duels per cell and 6,144 total. Ratio effects are contextual and substantially smaller than total-durability effects. Schema is `stage9d-armor-structure-analysis-v1`; no production identity changes.

## Stage 9E — speed and turn-rate isolation

- **Decision:** Hold the Medium non-mobility body package fixed and independently cross production relative speed and turn levels 10/8/6/4 with all four loadouts.
- **Reason:** Durability explains most body effects and layer ratio explains little, leaving mobility as the next bundled causal variable.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** Three accepted seeds per relationship and orientation against four native controls produce 72 duels per cell and 4,608 total. Speed has measurable positioning and hit-avoidance value; turn rate has little independent main effect. Schema is `stage9e-mobility-analysis-v1`; no production identity changes.

## Stage 9F — mobility × durability interaction

- **Decision:** Cross Light/Assault speed with 50/100/150/200 durability, fixed Medium turn/radius/thermal properties, native 70/30, and all four loadouts.
- **Reason:** Stage 9E did not establish whether speed becomes disproportionately valuable to fragile combatants.
- **Status:** IMPLEMENTED / DIAGNOSTIC.
- **Consequences:** Thirty-two cells with 72 duels each produce 2,304 matches. Speed improves positioning and hit avoidance at every total but does not extend low-durability survival; interactions vary by loadout and spawn. Schema is `stage9f-mobility-durability-analysis-v1`; no production identity changes.

## Stage 10A — directional armor foundation

- **Decision:** Replace runtime single-pool armor with FRONT/LEFT/RIGHT/REAR armor at a generic provisional 40/20/20/20 distribution and retain shared structure.
- **Reason:** Facing, mobility, and turn rate require a minimal deterministic flanking consequence before further controlled study.
- **Status:** IMPLEMENTED / PROVISIONAL.
- **Consequences:** Facing is selected at impact from stored attack origin and current defender pose, consumes zero RNG, and is exposed through event schema v6 and telemetry v4. Balanced AI remains facing-unaware. Stage 9 evidence remains valid only for the historical single-pool model.

This log records durable approved decisions. It summarizes authority; it does not create new design decisions.

## Stage 6B — loadout-derived autonomy (PROVISIONAL)

- Sample collective expected DPS every 1 world unit and use the contiguous 80%-of-peak band around the earliest peak.
- Position and fire using generic capability/loadout inputs only; no chassis or benchmark policy branches.
- Positioning and holding consume no RNG. Existing target ties and launched attacks retain their established draw contracts.

## Stage 7A — observational identity boundary

- Decision: telemetry configuration and accumulators do not participate in match/rules identity or authoritative final-state hashes.
- Reason: telemetry observes gameplay and must not redefine replay equivalence.
- Consequence: telemetry has a separate schema and canonical hash. Stage 8A used `telemetry-v3`; Stage 10A advances the current observational contract to `telemetry-v4` for directional-armor evidence.

## Stage 7B — deterministic benchmark evidence

- Decision: use sequential CPU-speed execution and `uint64-consecutive-v1` seeds before considering parallelism.
- Decision: wall-clock throughput is report metadata and excluded from deterministic batch hashing.
- Decision: committed benchmark output is historical evidence, not normative tuning or design authority.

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
| Keep Balanced AI generic and loadout-driven. | Chassis/build identity must emerge instead of being scripted by class. | Locked design; Stage 6A targeting implemented | No `light_skirmish`, `heavy_stay_back`, or equivalent branches. |
| Balanced targeting uses only current LOS snapshots and copied remembered state. | Prevents omniscient reads from authoritative enemy objects. | Implemented | Hidden live position, velocity, durability, navigation, heat, and private target state cannot affect scoring. |
| Genuine top-score ties consume exactly one seeded draw; unique results consume none. | Keeps target choice deterministic without unnecessary RNG drift. | Implemented | Candidates are ID-sorted before the single `target-score-tie` draw. |
| Use one fixed Solaris diagnostic arena. | A stable environment supports reproducible behavior diagnosis before production arenas. | Locked direction; provisional content implemented | 120x90 scale and obstacle/spawn coordinates remain provisional. |
| Require direct LOS for every v0.1 weapon. | Keeps the initial combat model readable; indirect fire is deferred. | Locked design; enforced by scripted firing evaluation | Static blockers prevent all weapon fire, including LRM; live mechs do not block LOS. |
| Use deterministic visibility-graph navigation and A*. | Five rectangles and eight units do not justify a large navigation dependency. | Approved and implemented | Radius-aware edges, geometric costs, explicit stable tie-breaking. |
| Movement/navigation consumes no RNG. | Identical spatial inputs should produce identical routes without perturbing combat RNG. | Approved and implemented | Movement regression preserves draw count 7 after spawn shuffle. |
| Use snapshot proposals and symmetric separation instead of sequential pushing. | Avoids obvious entity-order advantage and rigid-body behavior. | Locked direction and implemented | Pair corrections accumulate symmetrically; exact ties use a stable fallback. |
| Presentation and product state cannot affect combat. | Fairness and replayability require simulation independence. | Locked | Renderer, camera, audio, latency, identity, accounts, popularity, purchases, rarity, bets, and bounties are non-authoritative. |
| Keep provisional values in content/configuration. | Telemetry and observed matches, not assumptions, should drive tuning. | Approved | Changes require evidence/review and must not become hidden architecture. |
| Future renderer observes state/events but never controls simulation. | Preserves headless execution and deterministic outcomes. | Locked design; renderer deferred | Removing rendering must not prevent matches or alter results. |
| Same-tick destruction is a simultaneous elimination with deterministic destruction-event ordering only when unique placement is required. | Avoids claiming a meaningful survival advantage where destruction shared a tick. | Provisional approved convention; implemented | Preserve shared destruction tick/group; do not use damage/KOs/randomness as tie-breakers. |
| Damage removes armor, then structure; actual durability removed drives contribution and the final structural blow earns the KO. | Matches the locked v0.1 durability and credit model without component mechanics. | Implemented | Overkill is diagnostic only; late impacts on destroyed targets cannot award damage or KO. |
| All attacks due on a tick resolve before survivor/winner evaluation. | Preserves gathered same-tick fire and permits deterministic mutual destruction. | Implemented | Shooter death never cancels an already-launched attack; zero survivors finishes without inventing a winner. |
| Freeze only at `MECH_SIM_V01_BASELINE` after definition of done. | Prevents premature expansion into renderer/product scope. | Locked | Do not create the tag during staged implementation. |

## Stage 8A — public-arena deterministic search

- **Decision:** No-target Balanced combatants patrol stable, radius-valid arena spawn points through existing navigation (`arena-spawns-v1`).
- **Reason:** Stage 7B measured 30% hard timeouts and 576,931 final-opponent no-target ticks after LOS/memory loss.
- **Status:** Implemented; policy remains provisional.
- **Consequences:** Search has no hidden enemy input and zero RNG. Simulator/rules advance to Stage 8A, events to v5, and observational telemetry to v3. Stage 7B artifacts remain the pre-search control.

## Stage 8B — large-cohort evidence remains observational

- **Decision:** Validate Stage 8A with exactly 1,000 sequential `uint64-consecutive-v1` seeds and keep cohort analysis outside authoritative gameplay identity.
- **Reason:** A 100-match controlled correction is encouraging but too small to characterize rare timeout/search and spawn×build interactions.
- **Status:** Implemented reporting evidence; no gameplay change.
- **Consequences:** The 100-seed prefix must reproduce before interpretation; performance is excluded from deterministic hashes; empirical rates remain investigation inputs, not balance requirements.

## Stage 8C — diagnose before correcting

- **Decision:** Attribute the isolated timeout with external read-only traces and a production-component reproduction; do not alter movement/search.
- **Reason:** Valid pathfinding plus zero reported failures did not explain the extreme blocked/replan counts.
- **Status:** Diagnostic evidence complete; correction unapproved.
- **Consequences:** Evidence identifies early waypoint advancement before obstacle-corner clearance and identical-route replanning. Authoritative versions and hashes remain unchanged.

## Stage 8D — gate non-final waypoint advancement by executable clearance

- **Decision:** Within ordinary tolerance, accept a non-final waypoint only when the segment from the actual position to the next waypoint is radius-clear.
- **Reason:** Stage 8C proved that tolerance-only advancement can cut a radius-expanded corner and create an endless identical-route replan loop.
- **Status:** IMPLEMENTED; the convention is generic movement/navigation behavior.
- **Consequences:** Global waypoint tolerance, pathfinding geometry, final arrival, movement tuning, and RNG remain unchanged. Simulator/rules version labels advance to Stage 8D for the authoritative algorithm change; normalized rules configuration data does not change.

## Stage 8E — normalize blockage evidence before another correction

- **Decision:** Keep Stage 8D gameplay frozen and classify blocked intervals in a separate `stage8e-movement-diagnostic-v1` observer.
- **Reason:** Raw build totals confound movement exposure, survival, turn behavior, collision radius, and physical blockage.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Gameplay versions/hashes remain unchanged. Evidence shows turning-in-place dominates the current blocked counter; Assault's raw dominance is primarily exposure-related, while radius and build remain confounded by content.
## Stage 10E: test bounded reverse-aware execution before production adoption

- **Decision:** Keep reverse locomotion opt-in and diagnostic. Test 0/25/40/50-percent ratios with independent desired facing and deterministic local headings at 0, ±15, ±30, ±45, and ±60 degrees from directly backward.
- **Reason:** Stage 10D established tactical value but its direct backstep repeatedly struck terrain. The bounded candidate layer tests whether a small executor can recover without a second pathfinder or unrestricted strafing.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Production AI, movement, versions, hashes, and replay behavior remain unchanged. Terrain recovery is feasible around obstacles, but arena boundaries can still legitimately pin a reverse-only command. No production ratio is selected.

## Stage 10F: retain reverse as experimental after angular-controller isolation

- **Decision:** Compare center chasing against simple 30-degree angular-lead and current-velocity intercept controllers without changing Stage 10E locomotion.
- **Reason:** Stage 10E could not distinguish mechanical flank denial from controller limitations.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Light speed increases angular generation relative to Assault speed, but the tested experimental controllers produce no meaningful flanks and show substantial moving-objective stalls. More bounded controller research is required before production reverse integration; gameplay identity remains unchanged.

## Stage 10G: persistent arcs remain experimentally non-executable

- **Decision:** Test four frozen world-space waypoints at 45-degree spacing without altering production navigation or Stage 10E reverse.
- **Reason:** Stage 10F's continuously recomputed angular destinations were not a fair mechanical flanking test.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Persistence reduces stalled exposure, but arena-invalid waypoints dominate positive-reverse cells and waypoint reach remains too low for tactical interpretation. Production integration remains deferred; gameplay identity is unchanged.

## Stage 10H: prevalidate angular routes before tactical interpretation

- **Decision:** Validate every candidate point and inter-point path before freezing the experimental route.
- **Reason:** Stage 10G mixed illegal route construction with execution and tactical outcomes.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Valid static routes demonstrate Light traversal and side/rear access; moving routes mostly execute while the defender preserves front. This supports a later bounded production-policy design review, not immediate integration or tuning.

## Stage 10I: test one generic facing-aware policy without production integration

- **Decision:** Apply the same capability/geometry policy to both participants using short Stage 10H routes, 60-tick minimum commitment, bounded deterministic staleness, and unchanged Stage 10E reverse controls.
- **Reason:** Stage 10H established route feasibility but did not test voluntary attacker/defender counterplay from identical decision logic.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Mobile specimens select angular movement and slow front-armor-favored specimens select facing defense without label branches. The evidence is not approval to integrate or tune production AI.

## Stage 10J: separate physical facing defense from counterplay attribution

- **Decision:** Observe unchanged Stage 10I runs and reconstruct defense episodes, turn authority, latency, translation, terrain rejection, and ordinary-closing controls.
- **Reason:** Stage 10I reported no clean defender denial despite activating facing defense.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Defenders presented FRONT for every sampled defense tick; the apparent loss classification used the first participant's own presentation streak. A future bounded stage may correct only diagnostic ownership and re-run classification before considering any tactical change.

## Stage 10K: correct experimental role ownership

- **Decision:** Derive attacker and defender evidence ownership from actual Stage 10I tactical modes and preserve the historical report unchanged.
- **Reason:** Participant ordering is not semantic role ownership.
- **Status:** IMPLEMENTED in experimental reporting only.
- **Consequences:** The corrected cohort contains no genuine defender-presentation loss; production integration remains deferred because facing defense appears nearly perfect and route abandonment is common.

## Stage 10L: isolate facing authority from movement coupling

- **Decision:** Compare the exact Stage 10E facing/reverse executor with two diagnostic production-navigation controls without changing physical turn rates or production gameplay.
- **Reason:** Correct Stage 10K ownership showed perfect front presentation, leaving controller privilege versus raw turn authority unresolved.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Ordinary closing movement also preserves front presentation; forcing travel away through ordinary forward-only navigation exposes rear armor because movement heading owns facing. This demonstrates a real authority difference, but not a healthy production retreat policy. Further production integration remains unapproved.

## Stage 10M: test constrained facing preservation with explicit movement cost

- **Decision:** Add a diagnostic controller that translates backward only while sufficiently aligned, otherwise rotates stationary, and uses a bounded forward-coupled reposition only after persistent geometry rejection.
- **Reason:** Stage 10L compared two extremes but did not measure a physically constrained intermediate defense.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** The controller preserved FRONT but delivered only 75.5% of desired backpedal distance overall; no transition openings appeared, and attacker-route failure remained dominant. Production integration and tuning remain unapproved.

## Stage 10N: isolate a prevalidated angular challenge

- **Decision:** Freeze Stage 10M defense and compare the existing Stage 10I route with the complete prevalidated, defender-relative Stage 10H waypoint sequence.
- **Reason:** Stage 10M could not interpret most cells because angular delivery failed its provisional gate.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** The preconstructed route increased angular travel but not valid-challenge or completion rate. Light/Medium challenges were valid in every tested cell; the defender retained FRONT while losing additional useful displacement. Production integration remains unapproved.

## Stage 10O: isolate stationary facing-recovery authority

- **Decision:** Replay paired Stage 10N challenges under frozen stationary recovery, identical explicit opportunity accounting, and ordinary production-coupled reposition-only recovery.
- **Reason:** Stage 10N could not distinguish physical turn capability from the controller's separate stationary recovery action.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Stationary controls retained 100% FRONT at 80.3% useful movement. Coupled reposition produced sustained side/rear exposure and 28.9% useful movement in valid Light-Assault cells. The stationary action is materially stronger, while the coupled counterfactual is too severe to approve as production policy.

## Stage 10P: share finite turn and translation opportunity

- **Decision:** Add one experiment-only recovery condition where turn and bounded translation consume complementary fractions of a single per-tick budget; preserve all Stage 10O controls and report both the legacy validity gate and a frozen-route qualification.
- **Reason:** Stage 10O compared independent stationary facing with forward-coupled travel-away, leaving the bounded middle ground unmeasured and its validity gate response-dependent.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Shared authority retained 100% FRONT in all 32 challenge-qualified primary cells while reducing useful movement to 61.4%. It created no SIDE/REAR windows for unchanged combat to exploit. The new qualification restored paired denominator visibility without redefining the legacy gate. Production integration remains unapproved.

## Stage 10Q: test an angular-demand radius ladder

- **Decision:** Hold chassis capabilities and Stage 10P shared authority fixed while varying only experiment-local route radius from 4 to 16 units; qualify delivered demand independently of presentation.
- **Reason:** Stage 10P did not establish whether its challenge exceeded the defender's physical facing capacity.
- **Status:** IMPLEMENTED as experimental evidence only.
- **Consequences:** Route construction succeeded for all Light cells, but only 8/48 Light cells delivered the requested demand while shared defense was concurrently active, all at radius 16. Those cells retained 100% FRONT and paid 35.2 of 111.4 units of shared-budget translation opportunity. Higher-demand route-valid cells failed the realized-rate qualification, so the current harness cannot resolve the strongest Light-versus-Assault physical relationship. No production decision is approved.

## Stage 10R: diagnose Light angular-challenge delivery

- **Decision:** Freeze the Stage 10Q route and Stage 10P defense, then add read-only execution analysis for radial/tangential velocity, radius maintenance, turn-limited movement, waypoint transitions, route-center displacement, tactical exits, and sustained angular-rate thresholds.
- **Reason:** Geometrically valid close-radius routes did not deliver their requested demand, so theoretical speed/radius was not evidence of executable capability.
- **Status:** IMPLEMENTED as diagnostic evidence only.
- **Consequences:** Smaller requested radii did not increase sustained delivery. Close cells spent little time near the requested radius and combined turn-limited forward locomotion, radial correction, frozen-center/defender separation, waypoint execution, and tactical exits. No production movement or balance decision is implemented.

## Combat Baseline v0.1 movement/facing freeze

- **Decision:** Close Stage 10 research and approve directional armor, unequal chassis mobility, forward-oriented locomotion, generic capability-driven angular positioning, and physically costly facing preservation as the production integration contract. Turning and translation must share finite opportunity when tactical facing is exercised.
- **Reason:** Stages 8–10 separate path correctness, mobility, route feasibility, facing authority, and delivered angular pressure sufficiently to select architecture without further movement experiments.
- **Status:** IMPLEMENTED; SEPARATE BASELINE CERTIFICATION/TAG PENDING.
- **Consequences:** Production now contains clean generic tactical policy, copied perceived facing, reachable finite angular candidates, and shared turn/translation authority. Stage 10 modules remain experiment-only. Reverse, strafe, pilot skill, flank bonuses, balance tuning, and perfect orbit remain deferred/rejected. The Combat Baseline tag still waits for its separate certification stage.

## Combat Baseline v0.1 certification

- **Decision:** Certify the frozen production movement/facing contract after correcting progress detection that treated deliberate facing-authority cost as route-solvable blockage. Preserve collision rejection and all balance values.
- **Evidence:** The repeated 1,000-seed hash is `ea59769d9da96c7a3dbaad365d58213c8eb520a583d6d49deac369ae767af481`: 958 victories, 42 zero-survivor finishes, no hard timeout, and no pathfinding failure. Progress deficits fell from 517,388 diagnostic ticks to 12,335; replans fell from 4,265 to 30, all changed-route and followed by useful progress; equivalent replans fell to zero. Forty corrected sparse scenarios completed without timeout.
- **Sparse-timeout finding:** The integration harness removed participants before deployment, after which authoritative activation restored them. The reported sparse timeouts therefore came from a mislabeled harness setup, not a production-reachable deadlock. Participant removal now occurs after activation and before the first active gameplay tick.
- **Consequences:** Simulator identity is `0.1.0-combat-baseline-v01`; rules identity is `mech-rules-v0.1-combat-baseline-v01`; the normalized rules hash remains unchanged because no configuration or tuning changed. Renderer foundation work is authorized after the certification tag.

## Stage 11A renderer foundation

- **Decision:** Use dependency-free HTML Canvas 2D behind a serialized, frozen `render-snapshot-v1` and event adapter hosted by Node.
- **Reason:** Eight-combatant diagnostic rendering needs no engine dependency; keeping Node-only simulation outside the browser creates a clean live/replay/spectator boundary.
- **Consequences:** Canvas primitives are replaceable by sprites later. Visual interpolation, camera, effects, selection, and playback scheduling remain non-authoritative. No gameplay identity or combat hash changes.

## Stage 11A.5 certified FFA ecology audit

- **Decision:** Measure the unchanged certified standard FFA across 1,000 consecutive seeds with an observational ecology adapter; do not tune from sandbox impressions.
- **Evidence:** Assault won 665/2,000 appearances and combined 200 durability, the highest nominal damage opportunity, 87.96% selected-target FRONT presentation, longest survival, and lowest incoming damage/live second. Its normalized concurrent attention was lowest, while Heavy's was highest. No timeout or pathfinding failure occurred. Independent 1,000-seed runs reproduce analysis hash `f159c19d7b736f2b3bfa0204a688fef73b71f4efa4640c2a0eb203803ff72254`.
- **Classification:** A + C + E. Benchmark asymmetry and mobility/facing behavior combine; target ecology is associated but not isolated as the primary cause.
- **Consequences:** Preserve current gameplay and record representative seeds. Any future balance or causal intervention requires a separately authorized controlled stage.

## Stage 11B renderer asset and replay input foundation

- **Decision:** Support eight separate 96×96 transparent directional PNGs and a versioned JSON presentation replay through one LIVE/REPLAY frame interface.
- **Reason:** The Canvas sandbox needs a non-programmer-friendly art path and deterministic recorded input without coupling rendering to mutable simulation state.
- **Consequences:** Missing or invalid assets visibly fall back to primitives; continuous authoritative facing remains unchanged; replay capture is copied and observational; playback runs no gameplay simulation. Atlases, animation, arbitrary timeline seeking, remote spectators, and final art remain deferred.

## Stage 11C replay timeline and visual inspection

- **Decision:** Retain `render-replay-v1` and build an in-memory tick/frame index with native range scrubbing, destruction markers, copied-state camera follow, and a deterministic 0.5-second recorded-event effect rebuild after seeking.
- **Reason:** Practical combat inspection requires backward/forward navigation without re-simulation or stale visual state.
- **Consequences:** Replay tick lookup is logarithmic, ordinary playback remains indexed, corrupt ordering/bounds/structure fail before indexing, and all controls remain presentation-only. Compression, dense event markers, remote storage, and spectator networking remain deferred.

## Stage 11D 2.5D arena feasibility

- **Decision:** Add an optional dependency-free Canvas oblique renderer beside the unchanged tactical renderer and classify the result **CONDITIONAL GO**.
- **Reason:** Copied X/Y snapshots already contain sufficient position, facing, geometry, and event facts to test upright billboard sprites, arena depth, dimensional obstacles, and spectator movement without simulation conversion.
- **Consequences:** Both views share LIVE/REPLAY input. Cosmetic height has no gameplay meaning. Final adoption remains conditional on upright production-sprite anchor validation and phone profiling with final art; WebGL, elevation, and final camera work remain deferred.

## Stage 12A combat pacing and tactical opportunity

- **Decision:** Classify the bounded evidence as **MIXED**; do not rebalance production.
- **Evidence:** Half damage increased mean duration from 26.98s to 42.17s and measured meaningful angular maneuvers from 13 to 71, but Light still had 50% sub-five-second eliminations and converted only 7/106 angular attempts. Wide separation increased maneuver evidence but left first damage at 0.25s. Assault remained the leading winner in all cells.
- **Consequences:** Opening lethality materially limits opportunity, while existing physical/policy constraints remain. A target-concentration control was omitted because no policy-independent seam exists. Any next work must remain causal and bounded.

## Stage 12B opening engagement geometry

- **Decision:** Treat the 0.25-second onset as explained, not a telemetry artifact; make no production change.
- **Evidence:** In both 40-seed cells, first fire/hit/damage occurs exactly at the first scheduled AI decision. Wide separation cuts LOS and legal pairs but leaves all 320 participant appearances exposed to at least one legal attacker. Every first-damage pair was legal at activation, and all first damage came from instant Medium Lasers.
- **Consequences:** Remaining LOS plus weapon reach and deterministic decision/event timing dominate onset. A future audit may attribute simultaneous opening-volley concentration and elimination, without changing targeting or combat.

## Stage 12C opening-volley lethality attribution

- **Decision:** preserve production unchanged. Define the opening volley as attacks launched from first fire through the tick before the next AI decision, then follow those attacks to resolution.
- **Evidence:** wide separation reduces opening volume and early deaths, while single-attacker Heavy Energy + Medium Laser or four-Medium-Laser sequences can still consume a Light's 22 durability at the first decision. Multi-attacker pressure contributes but is not necessary.
- **Not decided:** no targeting, damage, durability, weapon, spawn, or timing change is authorized; observational association does not establish concentration as the causal balance lever.

## Stage 13A experimental physical mobility

- **Decision:** classify persistent forward speed with deterministic acceleration, braking, stopping, and turn-rate-limited direction change as technically viable in an isolated fixture harness.
- **Evidence:** all four chassis complete straight, waypoint, recovery, and close-angular fixtures; physical rejection resets speed; combined shared authority stays at or below one; independent trajectory hashes match; certified production remains exact.
- **Constraint discovered:** the unchanged shared-authority allocation produces stop-turn-accelerate behavior for heading errors larger than one tick of turn opportunity. Production integration requires a bounded navigation experiment, not silent promotion or parameter tuning.
- **Not authorized:** no production mobility, AI, combat, identity, or balance change.
## Stage 13B experimental mobility/navigation integration

- **Decision:** Connect unchanged Stage 13A physics to real navigation only through an explicit experimental adapter.
- **Evidence:** All 32 route/chassis fixtures completed; the paired 20-seed cohort had no timeout, path failure, accepted overlap, or authority violation. Analysis repeated at `9f1caa84e06af2b6a77f84083748b3b57fff18b78c2b5c2a01150f851a89751c`.
- **Bounded correction:** Use epsilon arrival at a non-final clearance waypoint only until its following segment is radius-clear; Stage 13A's default tolerance and equations remain unchanged.
- **Consequence:** Stage 13C is technically supportable as another opt-in experiment. Production promotion, tuning, and balance conclusions remain unauthorized.
## Stage 13C experimental terrain/mobility comparison

- **Decision:** Retain one Warhammer-inspired solid-blocker arena as opt-in evidence only.
- **Evidence:** All 28 largest-radius spawn routes connect. Across 20 paired seeds per cell, terrain reduced opening LOS from 85.7% to 28.6%, delayed mean first elimination from 0.486 s to 2.38–2.47 s, and reduced Light early elimination from 65–67.5% to 42.5–45%, with no timeout or pathfinding failure.
- **Caution:** First damage remained 0.250 s, and experimental mobility substantially increased rotation-only/facing-rejection cost. Small-sample winner changes are descriptive.
- **Consequence:** No production arena or mobility promotion. Future work may add bounded visual inspection of experimental configuration before any design decision.
## Stage 13D — Experimental arena visual sandbox

- Expose the four Stage 13C arena/mobility cells only through the local presentation host.
- Default the browser evaluation launcher, but not production or the reusable host, to experimental arena plus experimental mobility.
- Permit additive local presentation replay metadata for cell identity; do not change authoritative replay/event semantics.
- Keep transient rejection causes unavailable when they are not authoritative events rather than inventing telemetry.
