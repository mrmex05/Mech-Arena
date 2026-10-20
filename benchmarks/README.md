# Benchmark Evidence

`stage10b-flanking-analysis.{json,txt}` records a 432-run diagnostic capability experiment plus the unchanged Stage 10A 100-seed production control. Controlled durability/spawns and the defender-relative controller are non-production evidence, not design authority.

`stage10c-defender-orientation.{json,txt}` records 144 orientation-isolation runs across six diagnostic defender objectives, three turn rates, and mirrored orientations. It is non-authoritative evidence about current forward-only locomotion.

`stage10d-reverse-movement-analysis.{json,txt}` records 288 experimental reverse-locomotion runs across five speed ratios, three turn rates, open/obstacle-backed geometry, and mirrored orientations. The reverse primitive is diagnostic only.

`stage9a-combat-analysis.json` and `.txt` are non-authoritative causal-analysis evidence. They contain the unchanged Stage 8D control plus mirror-build FFAs and full-arena spawn-filtered/swapped duels. They are historical experimental results, not balance targets or design authority.

`stage9b-chassis-loadout-factorial.json` and `.txt` are non-authoritative factorial evidence. They preserve separate body, loadout, opponent, spawn-relationship, and side-orientation dimensions. Experimental hybrids are not production builds and the report is not balance authority.

`stage9c-durability-analysis.json` and `.txt` are non-authoritative durability-isolation evidence. They cross every body, native armor/structure package, and loadout while preserving all other production behavior. They are not production content or a tuning target.

`stage9d-armor-structure-analysis.json` and `.txt` are non-authoritative fixed-total layer-distribution evidence. They compare four experimental ratios at each production total across every body and loadout. No ratio is approved for production.

`stage9e-mobility-analysis.json` and `.txt` are non-authoritative speed/turn isolation evidence using a fixed Medium non-mobility body package. They measure the current model and do not approve mobility, accuracy, AI, or defense changes.

`stage9f-mobility-durability-analysis.json` and `.txt` are non-authoritative Light/Assault-speed × durability interaction evidence. They retain native 70/30 durability and fixed Medium turn/radius/thermal controls; no production change is approved.

`stage10a-directional-armor-control.json` and `.txt` are the bounded 100-seed mechanical control after directional armor. They prove all four facings occur without facing-aware AI and are not Stage 10B balance evidence. All Stage 9 artifacts above are historical pre-facing baselines.

Files in this directory are historical measurement artifacts, not design authority and not locked balance targets.

`stage7b-pre-tuning-100` uses 100 standard autonomous matches, seed series `uint64-consecutive-v1`, starting at `0000000000000000`. The JSON contains machine-readable aggregate and replay evidence; the text file is a concise human summary.

`stage8a-search-100` reruns the identical seeds and configuration after only the approved deterministic search/reacquisition behavior. It is the post-search side of the controlled A/B comparison and does not replace or reinterpret the Stage 7B artifact.

`stage8b-validation-1000` is the separate large-cohort validation evidence for seeds `0000000000000000` through `00000000000003e7`. Its first 100 matches reproduce the Stage 8A hash exactly. The JSON contains canonical deterministic cohort analysis and per-seed replay evidence; performance metadata is explicitly excluded from its batch and analysis hashes. This empirical artifact is not design authority or a balance target.

`stage8c-timeout-diagnostic` is read-only trace evidence for the isolated Stage 8B timeout seed plus three successful controls. It attributes the failure to early waypoint-tolerance advancement near radius-expanded obstacle corners and identical-route replanning. It is diagnostic evidence, not an approved correction.
`stage10e-reverse-navigation-analysis.*` is the Stage 10E production-design experiment. It preserves the Stage 10A production control while measuring deterministic bounded reverse-heading recovery, facing/velocity separation, terrain pinning, angular progress, and firing at 0/25/40/50 percent reverse speed. It is diagnostic evidence, not production movement authority.
`stage10f-angular-flanking-analysis.*` compares center, bounded angular-lead, and current-velocity intercept attacker objectives against the unchanged Stage 10E reverse executor, including speed, turn, terrain, flank-side, and congestion controls. It is diagnostic controller evidence, not production AI authority.
`stage10g-persistent-arc-analysis.*` compares Stage 10F controls with frozen four-waypoint world-space arcs. It records progression, invalidation, staleness, sector access, and firing, and concludes that arc execution remains too terrain-invalidated for tactical interpretation.
`stage10h-route-validity-analysis.*` prevalidates radius legality and path connectivity before execution, separating construction failure, execution failure, and tactical facing results. It is diagnostic evidence only.
`stage10i-facing-tactics-analysis.*` records opt-in same-policy duels across five capability matchups, four terrains, four reverse ratios, and both flank directions. It measures modes, route regeneration, facing, production firing, and counterplay; it is not production AI authority.
`stage10j-facing-defense-diagnosis.*` is read-only causal evidence for Stage 10I defense episodes. It records presentation error, physical turn tracking, reaction timing, reverse/objective motion, terrain rejection, and ordinary-closing controls without changing the referenced matches.
`stage10k-corrected-counterplay.*` re-runs the original 160-duel Stage 10I cohort with role-safe experimental attribution. The Stage 10I artifact is retained as historical evidence with a known ownership defect.

`stage10l-facing-authority.*` is the diagnostic-only facing-authority isolation. It compares the frozen Stage 10E reverse executor with ordinary production movement coupling and a forward-translation-away counterfactual, while preserving production turn rates, navigation, firing, terrain, and the Stage 10B production control. These alternatives are not production AI or approved movement behavior.

`stage10m-physically-constrained-facing.*` adds an experiment-only defender that alternates stationary turn-limited facing recovery, aligned bounded backpedal, and a short production-coupled reposition only after persistent reverse rejection. It measures route validity, positional cost, transitions, and directional exploitation without approving the controller for production.

`stage10n-valid-angular-challenge.*` freezes the Stage 10M defender and compares the existing short/regenerating Stage 10I route with a full prevalidated frozen Stage 10H angular route. Both execute through production navigation. The artifact separates delivered angular demand, terrain denial, positional cost, and defender-relative exposure; it is not an AI proposal.

`stage10o-facing-recovery.*` replays the Stage 10N preconstructed challenge with paired seeds against stationary recovery, explicit translation-opportunity accounting, and production-coupled reposition-only controls. Metrics are interpreted only for cells passing the valid-challenge gate. The controls are diagnostic and not production movement policy.

`stage10p-shared-authority.*` adds a paired experiment-only controller where rotation and bounded translation share one normalized tick budget. It preserves the Stage 10O legacy gate and separately reports frozen-route challenge qualification, action-budget allocation, presentation windows, movement cost, unchanged-combat consequences, and deterministic hashes. It is evidence, not production policy.

`stage10q-angular-demand.*` varies only the experiment's orbit radius and separates theoretical request, route validity, realized concurrent angular demand, delivered-demand qualification, shared-budget response, presentation, and exposure-window combat. Undelivered high-demand cells are not counted as defender successes. The artifact is diagnostic evidence, not a production movement contract.

`stage10r-light-delivery-diagnosis.*` replays all 48 Stage 10Q Light cells plus four bounded Medium controls. It decomposes actual velocity into defender-relative radial and tangential components, measures radius stability and sustained angular thresholds, and attributes delivery loss without changing the frozen route, shared defense, combat, or production identity.

Stage 10R closes the movement/facing experiment sequence. The resulting production decision and integration plan live under `docs/`; these benchmark artifacts remain immutable evidence and are not themselves runtime requirements.

`stage11a5-ffa-ecology-audit.*` is the observational certified-baseline 1,000-seed FFA audit. It adds copied per-tick target-attention, selected-target presentation, tactical occupancy, directional windows, interaction attribution, and metric-selected replay seeds while preserving the certified gameplay control. It is ecology evidence, not balance authority.

Stage 11B does not commit large generated replay fixtures. `npm run replay:record -- <seed> <output.json>` records any Stage 11A.5 representative seed as inspectable `render-replay-v1` JSON; tests verify the format and stream fidelity with bounded in-memory fixtures.

Stage 11C indexes those local replay files at load time for timeline seeking and destruction markers. No additional benchmark or replay JSON is committed; seed `0000000000000004` remains the bounded 1,972-frame manual/performance case.

`stage13a-experimental-physical-mobility.*` records 36 deterministic, experiment-only fixtures across four chassis classes and nine motion situations. It measures acceleration, braking, stopping, heading changes, waypoint arrival, physical rejection, recovery, and close-angular travel while preserving the certified production hash. Parameters and behavior are provisional evidence, not production mobility authority.
`stage13b-experimental-mobility-navigation-integration.*` records 32 route/chassis fixtures plus a paired 20-seed production/experimental combat cohort. It separates deliberate stop-turn behavior, facing-directed physical rejection, invalid route observations, true replans, and collision violations while preserving the certified production hash. It is integration evidence, not production mobility or balance authority.
`stage13c-experimental-terrain-mobility-arena.*` records one ten-blocker arena, deterministic clearance evidence, and a 20-seed-per-cell existing/experimental arena × production/experimental mobility comparison. It is diagnostic opportunity/navigation evidence, not production content or balance authority.
