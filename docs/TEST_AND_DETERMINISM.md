# Test and Determinism Contract

This document records the implemented deterministic boundary and merge gate through Stage 6B.

Engagement-envelope calculation, positioning, navigation, and fire/hold decisions consume zero RNG. Target ties retain the Stage 6A one-draw rule and launched attacks retain Stage 5 per-projectile draws. The standard autonomous seed `0123456789abcdef` is executed independently twice and must reproduce event bytes, final state, and RNG draw count.

Stage 7B telemetry used `telemetry-v2`; its committed reports remain the pre-search control. Stage 8A uses `telemetry-v3` for search episodes, ticks, objectives, failures, reacquisitions, duration, and unresolved searches. Search consumes zero RNG. For seed `0123456789abcdef`, Stage 8A produces event hash `cf07b9dc20bf51e667470dc664127610841364676b59e307296d84f8d9b3589d`, final-state hash `03af8df897dab91026c9de11fa6e5b46f9d57858527b4bf8f956d10520521229`, telemetry hash `d9064b66a6fc075f61cdb4afb20f49a2a92b5cf5fbaa41eaa09b5acf984bd702`, and 340 draws. The changed gameplay hashes are intentional consequences of legitimate post-search combat, not telemetry.

Batch seed series `uint64-consecutive-v1` adds the zero-based match index to the normalized 64-bit seed modulo 2^64. Deterministic batch hashes cover ordered match evidence and aggregate data but exclude wall-clock performance.

Stage 8B runs seeds `0000000000000000` through `00000000000003e7`. Its first 100 matches reproduce Stage 8A batch hash `1b86aab93a17bc077b098fb6d1cb8440d23218ad8819188f187be1ca52bc22d9`. The 1,000-match batch hash is `05c19418df94dd51c949f64caf631cd85709ad680e5b037fa37150cd4d665baa`; the separate reporting-analysis hash is `89a6563aa6bc904157a242be600ac634af9a6427f7342e4d926a5e0c5d3282df`. An independent full rerun reproduced both exactly. Neither hash contains performance metadata.

Stage 8C diagnostic observation leaves seed `00000000000001b5` unchanged: event `43fa5cf6a6c9f526fa45f064c219b793001dced5b5be2315653235f05c32cf65`, final state `9f1646c8a106a8682c5cf0a6840e486b4b65e45e94a1c75c8270f8e52a9b9031`, telemetry `2d96ac43a82c5abe5fa0c4a44d5f462ff00cb73b490b89ee8e9447902a0d182e`, and 349 draws. A one-combatant fixture reproduces static corner blockage with zero new RNG and successful identical-route replanning.

Stage 8D converts that reproduction into a positive regression: while the next segment is blocked the waypoint index remains unchanged, motion continues toward the clearance corner without snapping, then navigation advances when the segment becomes executable. Seed `00000000000001b5` now ends in combat victory at active tick 1,801 with winner `combatant-07`, 376 draws, event hash `7203f4d03f930313556eeeece9863ecc1a37809ba0449f069ea72e5d36e688d6`, final-state hash `ac32e758ffed97092c35e8e604be2bc27fb8f28b52d14b1f892c6f53bdba415d`, and telemetry hash `adc3f21eb84dfe36b87018c3255b5303055c6a815545f1f47d78268e9ff42cf8`.

The Stage 8D 100-seed prefix hash is `c2082d7a8e31e4993ea1f6d22781f807e455d9afb905ec7c9f4b778b9730cb37`. The full 1,000-seed hash is `d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e`, with analysis hash `94d5e25915a4189e210269148205f742a5d1a93b0938cb37669287e3725595dd`; a complete independent rerun reproduced all three. It produced 968 victories, 32 zero-survivor finishes, no timeouts, 101,668 blocked ticks, 616 replans, and zero pathfinding failures.

Stage 8E independently ran the same cohort twice. Both runs preserved gameplay batch hash `d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e` and produced diagnostic hash `00dc6751b51ac1bcd346f54fad1de18294a8c3073bff74f5a72ac54a313996db`. The observer accounts for all 101,668 blocked ticks and 616 replans without changing event, final-state, telemetry, or RNG identities. Of the replans, 592 regenerated the same route, 24 changed route, 608 were followed by useful displacement, and 8 remained unresolved only at match finish.

Stage 9A reproduced the same control batch hash and produced analysis hash `49ae698743a8482e71f8434cfc0da7ca6f54b711362aa4c72899f66bab2380c9` across 1,000 control and 5,800 experimental matches. Mirror FFAs use 250 consecutive seeds per build. Duels deterministically scan consecutive seeds for 100 assignments to each of three symmetric spawn pairs and reverse build order on identical seeds. Ten-match independent repeat checks produced identical mirror evidence hash `b8af702bb8caf2d37dc7ddac083b015b5b8726642f449ccd5f1f8f6948a5b00e` and duel evidence hash `67584fbb2d939feac54abd2efbc3ed74aec9bece0a924a5ff57e39cc75b67143`. Wall-clock performance is excluded from analysis identity.

Stage 9B again reproduces control hash `d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e`. Its 3,840 factorial duels use 10 accepted seeds per spawn relationship and orientation, four fixed control opponents per specimen, and analysis hash `5146db05f2f01921fab28b9c03936f04babb6ec9654deaef1cc1fdb80060628b`. The representative 48-match repeat hash is `008f27ec3699e21625cb6591dc88a3629f1507a52ca976694e5ae42399cacbe4` on both runs. Diagnostic construction uses no RNG beyond the authoritative match RNG already represented in each match result.

Stage 9C preserves that control hash and runs 4,608 durability-isolation duels: 64 body × durability × loadout cells, 72 matches per cell, three accepted seeds for each established spawn relationship and orientation, against four native controls. Its analysis hash is `ae97be2aeb499b4144c01d28c39bc3958a4ade75f47025b483c7858556bc18c0`. The representative 24-match Light-body × Assault-durability × Assault-loadout repeat hash is `15dc24c221f20f7ee8f29811a814fd4a01f5458acb8bef91eec2f28ba7c15526` on both runs. Durability substitution and analysis consume no additional gameplay RNG.

Stage 9D again preserves control hash `d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e`. Its 6,144 duels cover 256 body × loadout × total × ratio cells with 24 matches each. Analysis hash is `fc2dd3804754ceb1ee823d10749fbb23d4fd537a2aec67df8dcdc527a3e75440`; the repeated Light-body × Assault-loadout × 100-total × 90/10 cell hash is `39d2779b1b60f661999c8948d271c4c3aaf89c012de880a8c6ed54ee7df70be0` on both runs. Native 70/30 cases reproduce Stage 9C on identical inputs and ratio analysis adds no RNG.

Stage 9E preserves the same control hash across 4,608 mobility-isolation duels. Sixty-four speed × turn × loadout cells contain 72 matches each. Analysis hash is `7e78f8a80c531012cae0fd9e8706859811ff33791eacaced1d8c15c4fb86155a`; the repeated Light-speed × Assault-turn × Assault-loadout cell hash is `97e3fbf25c04a0ff021e83470d43d8adf5f7d496c8c0351e6795eacba79f15ad`. Read-only movement-commanded sampling and report generation add no gameplay RNG.

Stage 9F preserves control hash `d57738663c056791fefc9fa0b99698977b6b8d636b48a1e8d632bb845cb35d1e` across 2,304 mobility × durability duels. Thirty-two cells contain 72 matches each. Analysis hash is `19b8eb3a55698f0ee300bccf275d45de48a9f3f334388331fc9318e2b6c051f2`; the repeated Light-speed × 50-durability × Assault-loadout cell hash is `73bc55555e3080c818e1ac95c69a9a830ec3fdb97d7d8a4a464f4e92839eb170`. Construction and interaction analysis add no gameplay RNG.

Stage 10A intentionally changes authoritative gameplay, snapshots, events, rules identity, and prior gameplay hashes. The 100-seed `uint64-consecutive-v1` control (`0000000000000000` through `0000000000000063`) repeats with batch hash `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67` and analysis hash `1c1c093e0a767955093819697d806852ccaea9ef1b3653c2502347864cfd085e`. Facing classification, section damage, overflow, and telemetry consume zero RNG. Stage 9A–9F artifacts are explicitly pre-facing baselines and remain unchanged.

Stage 10B reproduces that batch hash unchanged. Its 432 diagnostic runs produce analysis hash `33c0d804ad7e7f4f893f171fa97ab84143da9d93e24a76b95db01c6c58b2cdcc` and representative repeat hash `6b737a7d959bdfe37bf8faf6ab4d96b750068911fe045e0b2a2c39b29d2afb70`. Controller decisions and observations consume no RNG; only production spawn and attack draws remain. Diagnostic configuration is not a production gameplay golden.

Stage 10C again reproduces production batch hash `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67`. Its 144 diagnostic runs produce analysis hash `92932a73fc7c2a17f67f3e231a9f2575568f9295e791f796df70e4b75f736e6f` and representative repeat hash `5126bed41cb62a56d7d4900ae3a9a81de3ccae245ef6d690877ad94252f261df`. Defender objective selection and all orientation measurements consume zero RNG.

Stage 10D reproduces the same production control. Its 288 diagnostic runs produce analysis hash `372801dd703195505a36dc7494e3f641b65b62360cefe5001db6be98d9fc63f0` and representative repeat hash `ebe93f999a579dcf421c26454b8e190acefce26e41fff8acbf98f26d39e08554`. Experimental reverse translation and clearance diagnostics consume zero RNG.

Stage 10E again preserves production control `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67`. Its 216 diagnostic runs produce analysis hash `6f296a3ddcc9b01e18bd86d764c9ee68227da910a8bdf778326dd1aa9c2a71d8` and representative repeat hash `38020cc0e6dacd5a779039d9bfcfe26a2b76d847c2ae76ecb717fbf3d83ab860`. The experiment distinguishes chassis facing from signed reverse travel and uses stable bounded clearance candidates. Candidate selection, recovery, and measurements consume zero RNG; production movement and replay identity remain unchanged.

Stage 10F preserves the same production control. Its 576 diagnostic runs produce analysis hash `a051cb44300c4318b6d0f4189f616e58f929fe83e8e7ae7b836d6a05abf32cb1` and representative repeat hash `68533c15498a652a74812b31fd10992054a633fca7c9620c39978f49242980a5`. Center/angular/intercept objective generation, side selection, interception, congestion setup, and analysis consume zero RNG; only ordinary production spawn and weapon draws remain.

Stage 10G preserves production control `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67`. Its 576 diagnostic runs produce analysis hash `b9d8039a4a4492b4244434aba8f928a624786a620a36601a9c1eb0dd27e47c6e` and representative repeat hash `6ac78600c03a8fd22f7fe80ba2e8bf8370d27b9c25c65e7198a7332ecb546ac6`. Frozen arc creation, persistence, invalidation, waypoint progression, and analysis consume zero RNG.

Stage 10H preserves the same production control. Its 76 diagnostic runs produce analysis hash `a5e9b429137e0c7fbd3a7e5b92edc1538ac9e44756b65f8843969b2f8335ed27` and representative repeat hash `2e9c5a272d77d3e29bcd8754e9d4ffcaedfda7ca527ffe214ecb79bbe0a205d8`. Candidate generation, legality/path validation, connected-subsequence selection, route freezing, execution classification, and analysis consume zero RNG.

Stage 10I preserves production control `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67`. Its opt-in policy evaluation, commitment, short-route staleness, and reverse selection consume zero RNG. Only production initialization and weapon launches draw. Stage 10I report/repeat hashes are diagnostic identities; production Balanced AI has no Stage 10I integration.

Stage 10J attaches an optional frozen read-only observer to identical Stage 10I execution. Tests compare observed and unobserved Stage 10I result hashes, events, state, decisions, and RNG. Episode construction, turn-rate counterfactuals, motion decomposition, and failure classification consume zero RNG and have a separate diagnostic analysis hash.

Stage 10K derives semantic roles from actual tactical-mode ownership and reclassifies the unchanged 160 Stage 10I matches. Corrected attribution consumes zero RNG and is cross-checked against Stage 10J defender observations. The historical Stage 10I analysis remains immutable provenance.

## Compatibility contract

Given the same simulator/rules version, compatible Node runtime major, arena version/content, normalized combatant configuration, relevant content/rules identity, seed, and authoritative inputs, the simulator must reproduce the same canonical gameplay event stream and final state.

The current contract targets Node.js major 24 and IEEE-754 number behavior within that declared compatibility boundary. It does not claim universal cross-runtime bit identity. Fixed-point arithmetic is not justified at this stage.

## RNG

- Algorithm: project-owned `xoshiro128**`, identity `xoshiro128ss-v1`.
- Seed expansion: project-owned SplitMix64 into four unsigned 32-bit state words.
- Seed syntax: exactly 16 hexadecimal characters, normalized to lowercase.
- State: four nonzero-as-a-set 32-bit words plus an exact draw count.
- API: `nextUint32`, half-open `nextFloat01`, unbiased bounded integer, choose index, deterministic Fisher-Yates shuffle, snapshot/restore.
- Every draw receives a diagnostic purpose string.
- Authoritative source must not call `Math.random()`.
- Movement, pathfinding, avoidance, separation, and blocked recovery consume zero RNG.
- Firing evaluation, cooldown/LOS/range/heat checks, travel, and resolution consume zero RNG. Each committed direct shot consumes one launch roll; each missile consumes one in weapon-instance then ordinal order, including 0%/100% chances.

Spawn assignment is currently the only normal match RNG consumer. Shuffling eight spawns consumes seven draws.

## Time and ordering

Gameplay uses integer ticks, provisionally 60 per second. No gameplay decision depends on wall-clock time. Stable IDs order combatants, obstacles, nodes, events, and normalized configuration where required. A* explicitly breaks ties by total cost, path cost, then stable node ID.

Events use immutable copied payloads and monotonically increasing sequence numbers within a match. Canonical event serialization is one canonical JSON object per line in event order with a trailing newline for nonempty streams.

## Canonical serialization and hashing

Canonical JSON:

- Sorts object keys lexicographically.
- Preserves array order.
- Normalizes negative zero through JSON number encoding.
- Rejects undefined, bigint, functions, symbols, non-finite numbers, sparse arrays, circular structures, dates/classes, and other non-plain objects.

SHA-256 hashes canonical arena content, event streams, and final snapshots. Match IDs derive from the normalized match configuration hash.

## Replay manifests

`mech-replay-v1` separates:

- Version identities.
- Deterministic inputs: seed, tick rate, normalized combatants, full arena, arena hash, rules hash, content hash.
- Expected verification: event hash, final-state hash, event count, RNG draw count.
- Optional diagnostics for finished matches.

Presentation state is never included.

The rules hash covers movement/navigation, accuracy, heat, Balanced targeting, and the `arena-spawns-v1` search policy. Weapon range, cooldown, heat, damage, attack mode, projectile speed, and missile count participate in content identity. Simulator/rules version labels identify Stage 8D; normalized rules hash remains unchanged because Stage 8D changes an algorithm rather than data. Content remains Stage 5B and events remain `mech-events-v5`.

## Golden regression policy

Golden hashes protect approved deterministic behavior. They may change only when an intentional, approved change affects authoritative inputs, update ordering, serialized events, or final state. A legitimate change report includes:

- Old and new hashes.
- Exact source of the change.
- Whether RNG draw counts changed and why.
- Confirmation that the result is expected under the version/replay contract.

Never regenerate hashes solely because a test fails.

## Current known fixtures

### Stage 6A no-combat synthetic match

- Seed: `0123456789abcdef`
- Spawn assignment by combatant order: `spawn-02`, `spawn-07`, `spawn-01`, `spawn-05`, `spawn-04`, `spawn-08`, `spawn-03`, `spawn-06`
- RNG draw count: `7`
- Event stream SHA-256: `184c1e9e065c89b39e13a64c1d445af5ff6e787aae27c983d0c21feb283c956e`
- Final state SHA-256: `6c8fcfc8dc3683ab279493c84fca79ae03d82e5c69441c7843374353277fe9da`

### Stage 6A obstacle-detour movement regression

- Seed: `0123456789abcdef`
- Objective: isolated first combatant moves from `(-15, 0)` to `(15, 0)` for 600 ticks after activation.
- Deterministic path: `(-9.51, 7.51)`, `(9.51, 7.51)`, `(15, 0)`
- RNG draw count before/after movement: `7` / `7`
- Event stream SHA-256: `879caf1fc0efb1a9ac1bb8ce93ccde31846aa0d0441230a2659150b5a40b8665`
- Final state SHA-256: `ccb497a293a42aa8be3ae2b16f41aafdcfd2d0bd82a0ba3c85908f6e7eccb2c1`

### Stage 5C scripted firing fixtures

- Direct seed `0123456789abcdef`: draws `7` to `8`; event `57c13d922a1d052792a7c9ce9bf849776e9a9b686708dcae572a39cadb47c8e2`; final `4636aed2ca329ec7260d61bbbb9caf156a06bf7a067a9cc9bf249cce1999bb21`.
- SRM partial seed `0000000000000003`: draws `7` to `13`; event `64256374483a0bc96826171be33b7b317a616521334035422604ca525fa03584`; final `a914b5e0d6296aa9adba13ba67523f884d173d2fa0dd7c3c7818caf47a05ab61`.

## Required merge gate

Run from the repository root:

```text
npm run typecheck
npm test
npm run test:determinism
npm run test:math-random
npm run build
```

Before merge, also verify the working diff, dependency files, expected RNG draw count, relevant golden hashes, and absence of wall-clock gameplay dependencies.

## Current test coverage

The suite covers configuration/content validation, equipment generality, RNG vectors and draw accounting, canonical JSON, fixed-tick conversion, state transitions and simultaneous activation, immutable events, arena/obstacle/spawn validation, LOS edge behavior, seeded spatial initialization, geometry, turning, direct and obstructed paths, radius-dependent clearance, continuous movement, boundary/static constraints, two- and multi-mech separation, head-on progress, invalid objectives, tick-based blocked recovery, repeated movement hashes, and the source-level `Math.random()` prohibition.

Stage 5A covers range/accuracy/heat. Stage 5B adds readiness, independent cooldowns, rejection diagnostics, gather-before-commit exchanges, launch RNG accounting, travel timing, shooter-independence after launch, partial missile masks, and scripted-fire fixtures. Stage 5C adds armor overflow, fractional damage, overkill accounting, destruction/inertness, KO credit, same-tick groups, placement, mutual destruction, zero-survivor finish, timeout precedence, and a completed scripted eight-mech fixture. Stage 5C consumes no RNG beyond Stage 5B launch rolls.

Stage 6A covers LOS snapshots, copied memory and its exclusive expiry boundary, accessibility/loadout/travel scoring, commitment and margin switching, invalidation, recent-attacker override/cooldown, unique-best zero draws, exact-tie one draw, knowledge-leak resistance, and chassis-label independence. Stage 6B covers autonomous positioning/fire control. Stage 8A adds search entry/exit, objective persistence/progression, unreachable recovery, no-event-spam behavior, hidden-state independence, and zero search RNG.

Stage 10L tests deterministic angular-demand calculation, presentation thresholds, movement/facing coupling, all three experiment-only authority models, implicit-versus-explicit Stage 10E control equivalence, role-safe ownership inherited from Stage 10K, and exact production-control isolation. Policy selection and diagnostics add zero RNG; ordinary combat retains its existing draws.

Stage 10M adds tests for repeated constrained-controller cells, bounded backward displacement, absence of teleport-scale movement, role-safe defender ownership, route-validity evidence, symmetric controls, and exact production isolation. Controller transitions and analysis consume no RNG; attack RNG remains authoritative.

Stage 10N tests preconstructed-route repetition, observer non-interference, defender-relative ownership, physically traversed waypoint evidence, CW/CCW controls, explicit existing-route comparison, and exact production-control preservation. Route construction and analysis consume zero RNG.

Stage 10O tests all recovery identities, exact behavioral equivalence of stationary and opportunity-accounted controls under paired seeds, absence of stationary facing actions in the coupled control, deterministic defender-relative exposure windows, observer non-interference, and production isolation. Analysis uses only valid-challenge cells and adds no RNG.

Stage 10P tests all four recovery identities, frozen-control equivalence, finite shared-budget accounting, authoritative chassis speed/turn caps, absence of snap/full-turn-plus-full-translation behavior, dual legacy/challenge qualification, defender-relative exposure windows, repeatability, observer non-interference, and production isolation. The 384-run artifact has analysis hash `459755234b299597e369a31ecc1f5d86fecf63e8ce508c92565dd67023441a21`; its production-control hash remains `0adf6525636af2934baf8eea9cfb45d71a9562fe5dca098000e3db75e11cbb67`. The experiment adds zero RNG draws.

Stage 10Q tests systematic radius construction, theoretical demand, collision-minimum enforcement, CW/CCW pairing, exposure-independent delivery qualification, route-failure separation, concurrent realized-rate measurement, exposure windows, crossover selection, frozen Stage 10P budget/capabilities, repeatability, observer non-interference, and exact production control. Its 144-run analysis hash is `9af34d1da205788e3b7d58082a446900cc112a919c02551efc8667cab840cda8`; representative repeat hash is `a86501a09380d7dc94fdb551a5f82d44a2db85bf0b4162a7c10106a6c13df5be`. Geometry and observation add zero RNG draws.

Stage 10R tests velocity decomposition, wrapped angular-rate calculation, contiguous sustained-demand thresholds, exact Stage 10Q event/state/RNG reproduction, frozen Light/Assault capabilities, deterministic repetition, and the unchanged production control. The 52-run diagnostic analysis hash is `eb13fb628c0495c34f621836f0babb289a13b632233e664740b3d962c9fb9420`; representative repeat hash is `ae9ec2929b62a122ff7ea882bb9d1a811117f8ee63d9b8625098c116459873b4`. Observation and analysis consume zero RNG.

The Combat Baseline v0.1 decision freeze changed documentation only. Production integration intentionally advanced simulator/rules identity, and certification advanced them once more for the narrow progress-accounting defect correction. Focused tests cover shared authority, copied-facing knowledge boundaries, generic capability policy, tactical staleness, no-name branches, observer non-interference, sparse-harness initialization, progress attribution, equivalent-route detection, and production isolation. The certified 100-seed hash is `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`; two independent 1,000-seed executions reproduce `ea59769d9da96c7a3dbaad365d58213c8eb520a583d6d49deac369ae767af481`. Diagnostic analysis reproduces `6631bc2041ed2a7a28b5af0299a92e1124f3d0e6ec25a9e66101708d3b43d34f`. Tactical policy, shared movement resolution, and observers consume no RNG; changed match RNG counts arise only from changed authoritative combat opportunities.

Stage 11A presentation tests prove copied/frozen snapshot conversion, exact directional-armor mapping, destroyed-state and event mapping, interpolation endpoints, shortest wrapped facing interpolation, zero RNG use, no authoritative mutation, and same-seed host completion identity. Presentation additions do not advance simulator, rules, content, arena, RNG, event, replay, or telemetry identity.

Stage 11A.5 tests build/placement normalization, target-attention and interaction attribution, directional presentation, deterministic representative-seed selection, independent analysis repetition, and exact observed-versus-unobserved event/final-state/telemetry/RNG identity. The runner refuses to continue unless the certified 100-seed hash remains `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.

Stage 11B tests every directional angle sector and exact boundary/wrap behavior, asset completeness/partial/missing validation, anchor descriptors, replay serialization/version/hash validation, full frame/event/final-result fidelity, deterministic playback, and capture non-interference. Captured and uncaptured authoritative executions must retain identical event, final-state, telemetry, and RNG results. Asset selection, interpolation, replay capture, and playback consume no gameplay RNG; replay playback produces no authoritative result.

Stage 11C tests replay ordering/bounds/essential structure, indexed exact and nearest tick selection, first/final clamping, forward/backward/repeated seeking, previous/current restoration, destruction-marker alignment, deterministic transient-event reconstruction, live/replay separation, camera-follow missing-selection behavior, and existing asset fallback. The certified 100-seed test remains authoritative; presentation navigation cannot update gameplay state or consume gameplay RNG.

Stage 11D tests pure X/Y-to-ground projection, cosmetic height, camera-relative selection of all eight sprite frames, yaw wrap, stable far-to-near depth order, and unchanged copied snapshot identity across view calculations. The optional view adds no RNG and does not change replay capture, events, state, or the certified cohort hash.

Stage 12A tests exact default-configuration isolation, copied half-damage definitions, arena-only wide-spawn construction, deterministic per-build aggregation, tactical-opportunity attribution, independent analysis repetition, and observer/RNG non-interference. Its runner refuses to proceed unless the certified 100-seed hash remains `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.

Stage 12B tests pairwise spawn geometry, distinct LOS/range/legal classifications, authoritative fire-hit-damage-elimination event ordering, exact tick-based timing, observed-versus-unobserved event/state/RNG identity, and independent report repetition. The runner also gates on the certified 100-seed hash.

Stage 12C tests opening-window membership, multiple attacks on one target, exact same-tick sequence ordering, directional armor/structure attribution, lethal ownership, repeated aggregation, observer non-interference, and event/final-state/RNG identity. `npm run audit:stage12c` independently repeats the paired 40-seed-per-variant report and gates on the certified 100-seed hash.

Stage 13A tests fixed-step acceleration and speed caps, braking without reversal, 90°/180° heading changes, normalized turn/translation authority, radius-aware obstacle rejection, blocked-speed reset, waypoint arrival, recovery, finite close-angular motion, trajectory repetition, and exact certified production reproduction. `npm run experiment:stage13a` emits deterministic JSON/text evidence without activating experimental mobility in production.

The isolated Stage 5C scripted eight-mech fixture still uses seed `0000000000000008`, finishes at tick 1520 with `combatant-08` winning, and consumes 21 draws. Under Stage 6A identity its event hash is `721a28af02a5fcfd8222f0f64b947900e9b44ea973b83b6e5f7583725ec4a5c4` and final-state hash is `b2fc6bbfe0961d0675fed06f91988c4b88efb6c7c6724bd1021f910c441f87e7`.

The tied-target fixture uses seed `0123456789abcdef`, consumes exactly one target tie draw (`7` to `8`), selects `combatant-02`, and verifies event hash `3b83891a8006e0f0d4afebdd9bdf9c4576230d344c206eccc4e3f322bde9a957` and final-state hash `5057cc9e636e042c53dfd76131b683fcdff42bc8b53fa0508715cb3cf0956763`.
Stage 13B tests exact production movement-step equivalence, opt-in isolation, copied waypoint intent, right-angle and reversal behavior, Stage 8 clearance corners, narrow passage, genuine obstacle recovery, collision rejection, authority bounds, closed-loop completion, independent trajectory/report repetition, and the certified 100-seed hash. `npm run experiment:stage13b` emits deterministic JSON/text evidence; runtime performance is excluded from deterministic hashes.
Stage 13C tests opt-in arena isolation, legal spawns, largest-radius connectivity, LOS/path footprint agreement, partial opening screening, deterministic four-cell execution, zero accepted experimental collision violations, exact ordinary-match equivalence, independent report repetition, and the certified 100-seed hash. `npm run experiment:stage13c` emits bounded JSON/text evidence.
Stage 13D verifies all four sandbox cells, exact certified production equivalence, exact Stage 13C experimental equivalence, pause/speed independence, copied-debug non-interference, and experimental presentation replay fidelity.
