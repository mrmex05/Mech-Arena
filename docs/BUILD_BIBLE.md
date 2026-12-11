# Garage Gaming Live Mech Combat Simulator Build Bible

## Resume here · implementation through Stage 15B

Verified implementation HEAD `11e5ef6` on main. Eight viewers can enter a local queue, watch autonomous combat, see their placements and rejoin a later match. The local vertical slice works through HTTP. The intended livestream slice requires an actual TikTok viewer's chat command to complete that same path. TikTok first, Twitch later. Steve reports mobile recognition after his first brief LIVE. TikFinity Desktop login is the immediate blocker. Desktop broadcasting, actual LIVE ingestion, provider access and commercial permission remain open.

### Run and recover on Windows

Use Node 24.x and npm with the committed lockfile (TypeScript 5.9.2 and @types/node 24.5.2). In PowerShell:

```powershell
cd D:\GarageGamingLive\mech-combat-simulator
git status --short --branch
git log -1 --oneline
npm ci
npm run typecheck
npm run build
npm test
npm run sandbox -- 0000000000000003
```

Install once on a fresh checkout. For daily operation only the last command is needed. Open http://127.0.0.1:4173/ and keep the server shell running. Ctrl+C shuts it down and clears the in-memory queue/history. If the port is busy, stop your previous server or set `$env:MECH_SANDBOX_PORT="4174"` before launch and adjust the browser URL. The supplied join helper uses port 4173.

- Manual single match: select the seed and arena before starting. Start / Resume begins a three-second countdown. Pause freezes playback. Same-seed restart returns to pre-match. Save current stream, load the replay, then seek on the timeline. Return to live for another simulation.
- Continuous Demo: Start / Resume admits eight of sixteen generated viewers. At 4× watch seeds ending in 3, 4 and 5. Five seconds of playback time at results precede each next admission. Stop After Current lets the result finish. Stop Now pauses immediately without recording a partial result. Return to idle before switching mode.
- Choose Certified arena + production mobility for the production control. Original experimental or INNER each supports production or experimental mobility. The browser starts on original experimental + experimental mobility. Switch 2D Tactical / 2.5D Arena independently. Auto Camera starts on. Drag, zoom, orbit, reset, double-click or follow to take manual control. Toggle Auto Camera to resume direction.
- External participation: generate the token before launching the server as described below. If stuck at WAITING, inspect the authenticated submissions, selected mode and queued count. Enable fillers explicitly to start with fewer than eight. Broader transport or platform problems require separate diagnosis.

### State ownership and data flow

1. `src/content` supplies builds, rules and arena inputs. `src/core/initialize-match.ts` and `step-match.ts` own seeded match state and fixed-step progression. `src/core/prng.ts` supplies xoshiro128**. Use 16 hexadecimal digits for the seed. Stable ordering, configuration identity and deterministic draws govern repeated outcomes.
2. `src/arena` owns static geometry, LOS and radius-aware routes. `src/ai` selects targets and positioning, including approach/retreat/hold relative to weapon envelopes, angular movement, recovery and no-target search. `src/combat` resolves firing, heat, damage and elimination. `src/events` and `src/telemetry` supply ordered evidence. `src/headless` drives the same simulator without presentation.
3. `src/presentation/sandbox-host.ts` owns one live match or indexed replay, countdown and capture. `snapshot.ts` copies authoritative state and events for the browser. `replay.ts` records presentation frames. `browser/app.ts`, `camera-director.ts` and `arena-2-5d.ts` consume those frames. Camera, labels, interpolation and cosmetic depth do not feed simulation state or RNG.
4. `src/tools/run-sandbox.ts` owns the localhost HTTP listener and playback clock. `participant-ingress.ts` validates external joins. `continuous-match-loop.ts` owns waiting/admitted rosters, match numbering and the last ten completed summaries. Each admission creates a fresh SandboxMatchHost. Same participant ID may map to a different combatant on a later admission. The seed shuffles physical spawn assignment independently.

### Current production combat reference

| Combatant IDs | Chassis | Weapons | Total durability | Front/left/right/rear/structure | Max speed | Turn rad/s | Radius | Heat cap |
|---|---|---|---:|---|---:|---:|---:|---:|
| 01–02 | Light Skirmisher | 4 medium lasers | 50 | 14/7/7/7/15 | 7.5 | 3.5 | 1.5 | 70 |
| 03–04 | Medium Generalist | 2 autocannons, 2 medium lasers | 100 | 28/14/14/14/30 | 6 | 2.8 | 1.8 | 80 |
| 05–06 | Heavy Fire Support | 2 LRMs, 1 heavy energy, 1 medium laser | 150 | 42/21/21/21/45 | 4.5 | 2.1 | 2.1 | 90 |
| 07–08 | Assault Brawler | 2 SRMs, 2 autocannons, 2 medium lasers | 200 | 56/28/28/28/60 | 3 | 1.4 | 2.4 | 100 |
All classes cool 10 heat/s. Hot enters at 60% and clears at 55%. Critical enters at 85% and clears at 75%. Facing selects front/side/rear armor (40/20/20/20% split across four faces). Overflow reaches shared structure. Production movement shares turn and forward translation authority. Range effectiveness interpolates across weapon-specific distances, movement penalizes accuracy, maximum accuracy is 95% and minimum firing chance is 30%. See `src/content/{chassis,builds,equipment,combat-rules,movement}.ts`. Current builds have no ammo economy, jump jets, pilot skills or location-specific internal structures.

| Weapon | Damage | Cooldown s | Heat | Base accuracy | Hard range | Delivery |
|---|---:|---:|---:|---:|---:|---|
| Medium laser | 6 | 2 | 8 | .85 | 72 | Instant |
| Autocannon | 12 | 4 | 4 | .80 | 90 | Projectile, speed 60 |
| LRM | 14 total | 5 | 12 | .75 | 102 | 10 missiles, speed 24 |
| Heavy energy | 20 | 6 | 20 | .70 | 94 | Instant |
| SRM | 16 total | 4 | 10 | .75 | 42 | 6 missiles, speed 36 |

### Certification and evidence

Tag `combat-baseline-v0.1` resolves to `b0e533d7cea075e38fbbc5dd31910a0d1fe88885`. Reproduce with `npm run certify:combat-baseline`. The 100-seed assertion also runs under `npm test` in `tests/integration/headless-batch.test.ts`. Expected hash `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`. The committed report `benchmarks/combat-baseline-v01-certification.txt` records a repeated 1,000-seed hash, 958 victories, 42 zero-survivor finishes and zero timeouts. This measures repeatability for a fixed roster and configuration. It does not establish all-slot fairness or livestream readiness. Documentation pass checked stored evidence, with no new certification or test run.

### Implementation history and evidence provenance

Earlier milestone findings follow in the historical record below. Stage 11 milestones were renderer foundation (1ce4164), FFA ecology (0a261c8), replay/assets (2533049), timeline (f5a3ea9) and 2.5D (329b4d6). Stage 12A/B/C investigated pacing (13cef7d), opening geometry (0a78224) and volley lethality (74cad9a). For earlier commits and test evidence use `git log --reverse --oneline`, the milestone narratives and checked-in benchmark reports. A historical diagnostic value applies to its original configuration.

The following stage summaries include prior operator and Codex reports from Steve’s migration handoff. Suite counts and Steve’s visual observations are historical. The local HTTP demonstration inspected the opening frame through the API. No fresh browser inspection was performed during migration.

### Stage 13A–D: movement, terrain, sandbox
- 13A `bcdcd8ffde3208e6c0fdb221af0bcc43965c200a`: isolated physical acceleration/braking, current forward speed, turn limits, shared budget, collision and recovery. Accel/brake Light 15/18, Medium 9/12, Heavy 5/7, Assault 2.5/3 units/s². Sharp turns may stop–turn–accelerate.
- 13B `e40ecc5bc020cbedffa42129df0bf3c9a66d94b8`: opt-in mobility integrated with navigation; 32/32 fixtures, zero reported navigation/collision failures; 20 paired seeds, mean duration 26.842→28.417s.
- 13C `962ff4c79f88d5b96269394f7b2ec59c7141e4cb`: experimental 120×90 arena, four central square buildings, two offset central blockers, four perimeter screens, eight inward-facing spawns; all 28 Assault spawn-pair routes connected. Same authoritative collision/LOS/pathfinding geometry.

| 20-seed comparison | Mean match | First KO | Light deaths before 5s | Light survival |
|---|---:|---:|---:|---:|
| Old arena + production movement | 26.84s | 0.49s | 65% | 3.69s |
| New arena + production movement | 44.54s | 2.38s | 45% | 9.21s |
| Old arena + experimental movement | 28.42s | 0.49s | 67.5% | 3.65s |
| New arena + experimental movement | 45.27s | 2.47s | 42.5% | 10.37s |

Terrain was the dominant improvement. Opening LOS 85.7%→28.6%, legal fire 46.3%→25.9%; 80 matches completed without reported navigation failure, collision violation or timeout. First damage still 0.25s. Small sample, not proof of balance.
- 13D `c7725393a76c176af936825a1af498c3a1f02fd2`: all four arena/mobility combinations in sandbox; experimental+experimental browser default at that stage only. Debug speed, paths, target, collision, blocked/replan/rotation, LOS/facing; experimental replay metadata; 354 tests and certified hash passed.
- Art `4f5c907`: integrated 32 transparent 96×96 foot-anchored placeholder directional sprites (8 per chassis) in 2D and 2.5D. Source `D:\GarageGamingLive\mech art\{Assault Brawler, Heavy Fire Support, Light Skirmisher, Medium Generalist}\Idle\rotations`; importer `scripts/import-placeholder-mech-art.ps1`, doc `docs/PLACEHOLDER_MECH_ART_INTEGRATION.md`. 354 tests passed. Placeholder art, not final animation/art direction.

### Stage 13E: INNER spawn variant
Steve observed physical top/bottom center spawns trapped between corner mechs, including near-instant Light deaths. In one screenshot IDs 8 and 2 occupied those slots, but IDs do not identify fixed slots. Steve proposed moving those spawns to the inner side of existing horizontal screens, rather than adding buildings or buffing Lights. Implemented `d72cd8e`.
- `stage13c-spawn-03`: (0,40)→(0,24); `stage13c-spawn-07`: (0,-40)→(0,-24). 4-unit clearance vs 2.4 Assault radius; other six spawns and ten obstacles unchanged; 28/28 routes connected.
- 15 matched seeds, two moved slots: legal attackers 2→1; damage at 1s 40.200→7.067, 3s 59.649→27.873, 5s 82.669→38.207; first eliminations 8→5; mean survival 9.661→15.908s; wins 1→3; replans/failures 3/0→0/0.
- Adjacent corner legal attackers 60→0, center/other 0→30. Exposure shifted rather than vanished. Small sample; no definitive all-slot fairness claim. 360/360 tests; repeat audit hash reported abbreviated `cafe083e…bee6d7`; certified hash unchanged.
- Run `npm run experiment:stage13e`; comparison seeds `0000000000000012`, `0000000000000003`, `0000000000000002`, `0000000000000000`, `000000000000000d`. Docs `STAGE13E_INNER_SPAWN_PLACEMENT.md`, `benchmarks/stage13e-inner-spawn-placement.txt`. Keep INNER available/preferred for evaluation, not production-certified. Steve explicitly decided it is good enough for now because multiple arenas will eventually exist.

### Stage 14A: presentation — `baa064e`
Reused deterministic canvas renderer, health bars, immutable presentation snapshots/events, replay capture/seeking, same-seed restart, sprites, selectors. Added eight placeholder names/classes, three-second presentation-only countdown, compact health/damage/KO board, persistent elimination feed, winner and placement/results screen, authoritative damage/hit/KO/placement data, responsive layout. Initial suite 363/364 due to obsolete replay-length assumption; corrected and 21 affected tests passed. Independent 1,000-seed repeat matched; certified hash unchanged. Steve visually ran seed 3 and confirmed everything was present. Doc `docs/STAGE14A_VERTICAL_SLICE_PRESENTATION.md`.

### Stage 14B: broadcast — `07a1154`
Deterministic auto-camera based on copied snapshots/events, priority elimination→damage→hit/fire→active cluster, 3s bounded event hold, winner framing, backward seek clears stale camera/highlight state; brief damage/elimination emphasis. Auto Camera starts ON; drag, zoom, orbit, reset, double-click or follow selection disables it; toggle resumes. Existing replay and 2D/2.5D preserved. 369/369 tests, baseline unchanged. Steve visually confirmed camera changes focus during battle. Doc `docs/STAGE14B_AUTOMATED_BROADCAST.md`. Further cinematic quality is not a vertical-slice blocker.

### Stage 15A: continuous loop — `c0a0bb2`
Reused `SandboxMatchHost`, presentation/replay/camera. Deterministic simulated participant IDs, FIFO duplicate prevention, explicit participant-to-combatant mapping, lifecycle IDLE→COUNTDOWN→MATCH→RESULTS→next match, sequential reproducible seeds, fresh state each match, ten-match in-memory results history, pause/resume, stop after current, stop now, Manual/Continuous Demo selector. Demo refills to 16 before admission: 8 active, 8 waiting; generates another 8 before next admission. 378/378 tests, TypeScript and certified hash passed. Full three-match manual visual check not reported; automated tests cover unattended operation.

### Stage 15B: external participants — `11e5ef6`
Existing lifecycle now accepts external viewers in FIFO order, waits for eight unless explicit Allow simulated fillers enabled. Later arrivals wait for next match; active viewers can rejoin with fresh event ID once results appear. Authenticated loopback-only local HTTP endpoint; contract fields `source`, `externalUserId`, `displayName`, `eventId`. Source-namespaced identities, sanitized names, queue cap 64, submissions cap 120/minute, last 1,024 accepted event IDs remembered by source. Operator panel shows adapter readiness, queue size, sources, acceptance counts. 380/380 tests, TypeScript, certified hash passed. Live LOCAL HTTP test rejected unauthenticated request and accepted eight authenticated viewers visible in opening frame; two consecutive external matches, roster/results mapping and rejoin tested. This was not TikTok LIVE integration. No accounts/database/persistence.

### External join contract and operator procedure

Select External participation and Start / Resume. The loop waits for eight submissions unless the operator checks Allow simulated fillers. External viewers enter in FIFO order before fillers. Later arrivals wait for the next match. Manual and Continuous Demo use their existing rosters.

POST JSON to http://127.0.0.1:4173/api/join with Authorization: Bearer followed by the MECH_JOIN_TOKEN environment value (minimum 32 characters). Set the token before launching the server. The listener binds to IPv4 loopback. The operator and local submitting applications share this credential.

Example body:

    {"source":"local","externalUserId":"17","displayName":"Pilot 17","eventId":"join-17"}

Source, externalUserId and eventId each accept 1–64 ASCII letters, digits, periods, underscores or hyphens. Source is case-insensitive. User and event IDs are case-sensitive and scoped to source. Names normalize to NFC, retain letters, combining marks, numbers, spaces, periods, underscores and hyphens, and must have 1–40 code points after cleaning. Input names may contain up to 128 UTF-16 units. Request limit is 2048 bytes.

Accepted submissions return HTTP 201. The queue holds 64 waiting viewers. The adapter remembers the last 1024 accepted event keys and allows 120 authenticated submissions per rolling minute in external mode. Inspect the JSON result for invalid, duplicate-event, queued, active, disabled, full or rate-limit. Active viewers may submit a fresh event at results or after Stop Now. Rejected events can be retried. All queue, counter and deduplication state is in memory. The operator counters cover join events, excluding transport authentication failures.

From PowerShell in the repository:

    $env:MECH_JOIN_TOKEN=[guid]::NewGuid().ToString("N")
    Start-Process powershell -ArgumentList '-NoExit','-Command','npm run sandbox -- 0000000000000003'
    1..8 | ForEach-Object { .\scripts\join-local.ps1 "viewer-$_" "Pilot $_" }

Select External participation in the browser before running the third command. Both shells inherit the token from the same session. The helper uses default port 4173.

HTTP outcomes from `src/tools/run-sandbox.ts`: 201 accepted, 400 invalid (including invalid JSON), 401 unauthorized, 405 post-required, 409 disabled/queued/active/duplicate-event/full, 413 oversize, 429 rate-limit, 503 token-unconfigured. Example response `{"result":"accepted"}`. The 1,024-entry cache is global, keyed by normalized source and event ID. The quota is shared across authenticated submissions passed to ingress in external mode. The join credential authenticates the local submitting application. It does not verify platform ownership of the asserted identity. Keep the endpoint local and the bearer token private.

### Stage 16 decision gates and proposed backlog

Conversation-derived direction, December 11, 2026. Steve owns platform access. The next Codex task, once requested, is a bounded feasibility diagnostic. First obtain the exact Desktop error or a redacted screenshot, identify which sign-in/connection step fails and check current official setup instructions. Mobile recognition on the free plan followed a brief phone LIVE. Desktop login and desktop LIVE Studio permission require independent confirmation.

Prior research identified TikFinity Desktop's documented local Event API candidate `ws://localhost:21213/`. Verify the current documentation, free-tier availability, handshake and actual event fields before implementation. With authorized access, use a short LIVE and another viewer's exact `!join`. Verify stable user ID, message/event ID, name, text, reconnect behavior and data minimization. Label synthetic fixtures separately. No paid trial, reverse engineering or public listener is authorized.

After feasibility, a thin local adapter should filter joins and carry stable IDs through bounded retries/backoff into the existing bearer-authenticated endpoint. Preserve explicit fillers and demo mode. Then verify broadcast access and run a controlled actual TikTok join → queue → countdown → battle → results → next match/rejoin. Platform authorization, commercial licensing and real payload availability are open decisions. Twitch follows TikTok.

Future proposals include multiple arenas and final animation/art, more readable mobile battles, tactical cover and customization, persistent viewer identities and mech ownership, damage carryover, repairs, salvage, progression and economy. Gifts, likes and follows need product and platform decisions. A full-view website and shared gateway for other Garage Gaming Live titles are possible later directions. None has a delivery commitment. Steve considers INNER adequate for evaluation and wants to resume from Desktop login.

### Navigation and recovery

Start with [architecture](ARCHITECTURE.md), [decision log](DECISION_LOG.md), [test and determinism](TEST_AND_DETERMINISM.md), [art import](PLACEHOLDER_MECH_ART_INTEGRATION.md) and [contributor workflow](CONTRIBUTOR_WORKFLOW.md). Art lives under `assets/mechs/{light,medium,heavy,assault}` with `assets/mechs/manifest.json`. Validate with `npm run assets:validate`. The importer takes eight 256×256 transparent idle directions per class and produces 96×96 frames with a shared foot anchor. Missing frames fall back to primitives.

- [STAGE11A5_FFA_ECOLOGY_AUDIT](STAGE11A5_FFA_ECOLOGY_AUDIT.md)
- [STAGE11A_RENDERER_FOUNDATION](STAGE11A_RENDERER_FOUNDATION.md)
- [STAGE11B_RENDERER_ASSET_REPLAY_FOUNDATION](STAGE11B_RENDERER_ASSET_REPLAY_FOUNDATION.md)
- [STAGE11C_REPLAY_TIMELINE_VISUAL_INSPECTION](STAGE11C_REPLAY_TIMELINE_VISUAL_INSPECTION.md)
- [STAGE11D_2_5D_ARENA_FEASIBILITY](STAGE11D_2_5D_ARENA_FEASIBILITY.md)
- [STAGE12A_COMBAT_PACING_TACTICAL_OPPORTUNITY](STAGE12A_COMBAT_PACING_TACTICAL_OPPORTUNITY.md)
- [STAGE12B_OPENING_ENGAGEMENT_GEOMETRY_AUDIT](STAGE12B_OPENING_ENGAGEMENT_GEOMETRY_AUDIT.md)
- [STAGE12C_OPENING_VOLLEY_LETHALITY_AUDIT](STAGE12C_OPENING_VOLLEY_LETHALITY_AUDIT.md)
- [STAGE13A_EXPERIMENTAL_PHYSICAL_MOBILITY](STAGE13A_EXPERIMENTAL_PHYSICAL_MOBILITY.md)
- [STAGE13B_EXPERIMENTAL_MOBILITY_NAVIGATION_INTEGRATION](STAGE13B_EXPERIMENTAL_MOBILITY_NAVIGATION_INTEGRATION.md)
- [STAGE13C_EXPERIMENTAL_TERRAIN_MOBILITY_ARENA](STAGE13C_EXPERIMENTAL_TERRAIN_MOBILITY_ARENA.md)
- [STAGE13D_EXPERIMENTAL_ARENA_VISUAL_SANDBOX](STAGE13D_EXPERIMENTAL_ARENA_VISUAL_SANDBOX.md)
- [STAGE13E_INNER_SPAWN_PLACEMENT](STAGE13E_INNER_SPAWN_PLACEMENT.md)
- [STAGE14A_VERTICAL_SLICE_PRESENTATION](STAGE14A_VERTICAL_SLICE_PRESENTATION.md)
- [STAGE14B_AUTOMATED_BROADCAST](STAGE14B_AUTOMATED_BROADCAST.md)
- [STAGE15A_PARTICIPANT_QUEUE_CONTINUOUS_LOOP](STAGE15A_PARTICIPANT_QUEUE_CONTINUOUS_LOOP.md)
- [STAGE15B](STAGE15B.md)

On resuming, check branch, HEAD and pending changes, compare with the last implementation commit, and read the relevant report before changing code. Preserve local edits. Reproduce the seed-3 local demo if needed. Record separately what the operator saw, what a fixture demonstrated and what a live platform delivered.

## Historical engineering record

The following original notes retain stage-specific status, design decisions and benchmark context. For current operator procedures and roadmap use the sections above.

Stage 6B implements the single Balanced doctrine's collective weapon engagement envelope, deterministic approach/retreat/hold objectives, and autonomous per-group fire control through the existing combat pipeline. The first standard seed is reproducible but reaches hard timeout with two survivors; this remains a Stage 7 diagnostic finding rather than a tuning change.

Stage 7A implements deterministic observational telemetry and outlier flags. The known timeout was diagnosed as final-pair LOS loss followed by target-memory expiration: both survivors have no valid target/search behavior for most of the remaining match. This is an observed behavior for later review, not a Stage 7A gameplay change.

Stage 7B implements single-match and sequential batch execution, deterministic consecutive seeds, build/spawn/weapon aggregation, JSON and text reports, diagnostic replay seed selection, and wall-clock throughput measurement outside deterministic identity. The official 100-match pre-tuning evidence is stored under `benchmarks/`.

Stage 8A implements generic no-target search/reacquisition. Search uses only own state and public arena spawn geometry, persists an objective until arrival/failure/reacquisition, advances in stable combatant-relative order, delegates motion to existing navigation, and consumes zero RNG. It does not know hidden enemy locations. In the controlled 100-seed comparison, hard timeouts changed from 30 to 0; this is evidence for the isolated behavior change, not balance approval.

The identical 100-seed Stage 8A cohort produced 96 combat victories, 4 zero-survivor finishes, no timeouts, mean duration 31.81 seconds, median 31.15, P90 42.33, and P95 55.45. It recorded 167 search episodes, 165 reacquisitions, 80,362 search ticks, and two unresolved searches at match finish. Stage 7B remains the normative historical control for comparison; neither report authorizes tuning.

Stage 8B is observational validation of the unchanged Stage 8A simulator over 1,000 consecutive seeds. It produced 965 combat victories, 34 zero-survivor finishes, and one hard timeout; mean/median duration were 31.39/29.98 seconds. Search reacquired in 1,691 of 1,761 episodes (96.02%), with 70 searches unresolved only because their matches finished. The single timeout seed `00000000000001b5` is the primary next diagnostic case. These results are empirical evidence, not locked targets or authority to tune builds/spawns.

Stage 8C reproduces that timeout and attributes it to a movement/path-execution boundary: waypoint tolerance advances at 0.15 units, while the survivors stop 0.130 and 0.107 units short of radius-expanded obstacle corners. The next segment then fails static clearance, and deterministic replanning returns the same path. The survivors remain far apart and never enter avoidance/separation proximity. A one-combatant production-component fixture reproduces the loop. No correction is approved by this evidence alone.

Stage 8D applies the approved narrow correction at the shared movement/navigation boundary. For a non-final waypoint inside ordinary tolerance, navigation advances only if the segment from the actual current position to the next waypoint is radius-clear for that combatant. If not, the mech continues toward the current clearance waypoint; final-destination arrival is unchanged. The 1,000-seed validation produced 968 combat victories, 32 zero-survivor finishes, no timeouts, 101,668 blocked ticks, 616 replans, and zero pathfinding failures. This is validation evidence, not permission for balance tuning.

Stage 8E observes the unchanged Stage 8D cohort. Of 101,668 blocked-counter ticks, 91,089 carry turning-in-place evidence, 5,075 static-geometry attribution, 866 deliberate Stage 8D clearance-gate evidence, 4,349 objective/route-change attribution, and only 8 nearby-live-combatant ticks. Assault produces 80.10% of raw blocked ticks but also 78.77% of movement-commanded exposure; its 43.16 blocked ticks per 1,000 commanded ticks is below Heavy's 52.39. These measurements are diagnostic, not approved tuning conclusions.

Stage 9A closes the current movement investigation and establishes non-authoritative combat experiments. The unchanged Stage 8D control hash is reproduced, mirror FFAs hold build constant, and duels use the full Solaris arena with deterministic seeds filtered for three symmetric spawn pairs and reversed build order. Results support both large matchup effects and an arena/spawn confound—especially the Heavy mirror's central/perimeter split—but do not authorize tuning.

Stage 9B separates each benchmark into its existing chassis/body definition and complete loadout definition, then crosses all four of each diagnostically. Across 3,840 controlled duels, averaged win rates varied more by body (14.3% Light to 75.4% Assault) than loadout (37.5% Light package to 55.5% Assault package). This supports a strong body/survival-opportunity association while retaining measurable loadout and interaction effects. Hybrids are not production content, and the evidence does not approve balance changes.

Stage 9C isolates armor and structure inside that body effect. Four production durability packages—35/15, 70/30, 105/45, and 140/60—are crossed with every body and loadout in 4,608 spawn-controlled duels. Within every body, higher durability strongly increases survival and victories. Holding durability equal reduces the prior body gradient to comparatively small and non-monotonic differences. Non-durability body properties and loadout interactions remain measurable, so the result does not identify a fair durability target or authorize production changes.

Stage 9D separates durability layers at fixed totals. Across 6,144 controlled duels, aggregate win rates range from 46.35% for 90/10 armor-heavy to 48.37% for 30/70 structure-heavy, compared with Stage 9C's roughly 14%–80% total-durability range. Ratio effects vary by body, loadout, total, and spawn relationship; production 70/30 is not mechanically singular and no alternate ratio is approved.

Stage 9E isolates relative speed and turn rate on a fixed Medium body package across all four loadouts. Speed levels 10/8/6/4 map to 7.5/6.0/4.5/3.0 world-units per second; turn levels map to 3.5/2.8/2.1/1.4 radians per second. Higher speed improves preferred-envelope occupancy and reduces enemy hit rate, but mean survival remains nearly flat. Turn rate produces little independent main effect. This evidence describes the existing abstraction and does not approve added evasion or mobility tuning.

Stage 9F holds Medium turn/radius/thermal properties fixed while crossing Light versus Assault speed with 50/100/150/200 durability at native 70/30. Fast movement reduces enemy hit rate and improves envelope occupancy at every total, but at 50 durability it shortens survival by about two seconds and adds only 2.1 win-rate points. Speed's outcome value peaks at intermediate durability and varies strongly by loadout/spawn. It does not substitute for an additional 50 durability in the tested duels.

Stage 10A extends the simplified Alpha-Strike-inspired durability model to four directional armor pools and shared structure; it does not implement classic hit locations or components. Every chassis uses the provisional FRONT 40%, LEFT 20%, RIGHT 20%, REAR 20% distribution while preserving total armor. Delayed attacks classify facing at impact using the defender's current pose and the stored launch origin. AI has no facing knowledge. The 100-seed control produced 93 combat victories, 7 zero-survivor finishes, no timeouts, and natural hits on all four facings.

Stage 10B preserves that control hash and adds non-production capability experiments. The controller selects defender-relative positions, but movement, pathfinding, firing, heat, RNG, damage, and facing remain production systems. Meaningful flank means 30 consecutive side/rear ticks plus a committed-fire opportunity. The 432-run experiment demonstrates sustained side/rear firing while also showing that ordinary closing movement naturally rotates defenders and strongly suppresses rear access. No facing-aware policy is implemented or approved.

Stage 10C holds the Light-like attacker and Stage 10B controller constant while varying defender objective and turn rate. Closing presents front armor because production movement rotates the chassis toward its destination; retreating instead presents rear armor because translation is forward-only along body facing. Lateral movement predictably presents side armor. This is locomotion evidence only and does not approve reverse movement or facing-aware AI.

Stage 10D adds an experiment-local backstep primitive, not production locomotion. Ratios 0/25/50/75/100% retain actual chassis facing toward the attacker and validate each backward segment against production static clearance, bounds, and live separation. The model preserves front armor and permits ordinary fire, but the Assault-speed defender never opens distance from the Light and becomes heavily clearance-limited near terrain.

Stage 10E tests a smaller production-design contract without changing production: desired chassis facing, reverse travel direction, and signed speed are distinct experimental inputs. Direct reverse is preferred; a stable sequence of ±15/30/45/60-degree candidates supplies local clearance recovery while excluding lateral/forward motion. Open and obstacle-adjacent cells improve useful translation over blind backsteps, while boundary-adjacent cells show that bounded local execution appropriately stops when no useful reverse route exists. No reverse ratio or tactical policy is approved.

Stage 10F keeps that reverse executor unchanged and compares center chasing with 30-degree angular-lead and bounded current-velocity intercept objectives. Light speed creates more angle than Assault speed under the same controller, but neither experimental objective produces meaningful flank access in the full cohort. Moving-objective stalls, terrain sensitivity, and directional asymmetry prevent attributing the result solely to reverse physics. Production adoption is not approved.

Stage 10G replaces the moving carrot with four frozen world-space points at 45-degree spacing and 15-unit radius. Persistence reduces stalled ticks from Stage 10F's 198,068 angular-control ticks to 60,385, but only 1,139 of 60,724 generated points are reached; 14,665 arcs encounter invalid waypoint geometry, dominated by boundary relationships. The experimental route still fails to execute reliably, so zero meaningful flanks are not evidence that reverse defense is physically unflankable.

Stage 10H constructs a connected subsequence from twelve 15-degree radius-15 candidates, validating each point and connection with production clearance/pathfinding before movement. All twelve static-open routes construct; Light completes 6/6 and Assault 1/6 within 1,800 ticks. Static defenders permit sustained side access in every run and rear access in four of six Light runs. Against the moving Stage 10E defender, 60/64 routes execute but no sustained side/rear flank occurs. This is capability evidence, not a production tactical policy.

Stage 10I applies one experiment-only tactical state machine to both participants. Choices derive from speed capability, current geometry, own directional armor, route feasibility, and perceived target pose; chassis/build labels and enemy armor health are excluded. Short Stage 10H routes and Stage 10E reverse execution are reused with production firing and heat active. This establishes bounded capability-dependent interaction, not permission for normal FFA integration.

Stage 10J observes the unchanged experiment and finds that explicit facing defense physically held front presentation; Stage 10I's defender-loss label was based on the wrong participant's presentation streak. This closes the physical-failure question for the tested sample but does not approve production integration or a tactical correction.

Stage 10K corrects that reporting ownership without changing the policy. Angular evidence follows the actual angular-mode owner and presentation evidence follows the actual facing-defense owner. The corrected bounded evidence shows no defender-facing loss, so a further physical-permissiveness investigation is required before integration.

Stage 10L performs that investigation diagnostically. The Stage 10E executor may rotate toward its target at the chassis turn limit while applying signed reverse translation, so facing and travel heading are independent; rotation has no angular acceleration or inertia. Ordinary production movement instead turns facing toward the path direction and translates forward. Stage 10L retains the same physical turn rates while comparing exact Stage 10E behavior, ordinary closing, and a target-opposed forward-translation counterfactual. The counterfactual exposes movement/facing coupling costs but is not a proposed production controller.

Stage 10M tests an intermediate controller without production integration. Backpedal is bounded to the experimental 0/25/40/50-percent controls and occurs only after facing recovery; rotation otherwise costs translation. Persistent rejected reverse attempts trigger one short ordinary forward-coupled reposition, after which facing must be recovered again. The bounded cohort preserved front presentation at measurable displacement cost, but attacker-route failures prevent a general counterplay conclusion.

Stage 10N freezes that defender and supplies either the existing Stage 10I route or the complete prevalidated Stage 10H angular sequence. A valid challenge requires constructed/path-valid execution plus meaningful route progress or angular travel and sustained angular demand. In central Light/Medium-vs-Assault cells both sources qualified consistently; the longer preconstructed route increased demand and positional cost without producing side/rear exposure.

Stage 10O replays the preconstructed route against three recovery authorities. Stationary recovery and explicit opportunity accounting are deliberately behavior-identical controls. Production-coupled reposition removes the direct facing action and uses ordinary forward-coupled navigation only. In valid Light-Assault cells it creates sustained side/rear windows but sacrifices substantially more movement, demonstrating that recovery authority—not raw turn rate alone—materially controls presentation.

Stage 10P is diagnostic only. It adds a shared finite action budget in which the fraction of one tick's normal turn used leaves only the complementary fraction of bounded translation. Across the frozen paired cohort, this intermediate controller retained 100% FRONT in every challenge-qualified Light-Assault cell while realizing 61.4% useful movement, versus 80.8% for stationary recovery and 57.8% for production coupling. It therefore measured positional cost without producing an exploitable directional opening; no production policy or tuning changed.

Stage 10Q varies only experiment-local orbit radius over 4, 5, 6, 8, 12, and 16 units. The Light's theoretical angular demand spans 1.875 to 0.469 rad/s against the unchanged 1.4-rad/s Assault turn capacity. Delivery requires concurrent angular-attack/facing-defense observation for at least 60 ticks, at least 90 degrees of travel, and mean realized rate at least half the requested theoretical rate. Only the radius-16 Light challenges consistently delivered under that definition; every delivered cell retained 100% FRONT while forfeiting translation. Higher requested demands were route-valid but not realized strongly enough while shared defense remained active, so the maximum physical relationship remains unresolved rather than proven unflankable.

## Purpose

The simulator exists to answer one vertical-slice question: can eight autonomous mechs produce readable, varied, tactically coherent, and entertaining free-for-all battles using chassis characteristics, equipment loadouts, positioning, weapon groups, heat, movement-based accuracy and evasion, and one generic Balanced AI?

The current repository proves deterministic configuration, deployment, arena geometry, movement/navigation, range/accuracy/heat, and complete scripted mechanical combat through match finish.

## Current status

**IMPLEMENTED through Stage 8D:**

- TypeScript project and strict build/test workflow on Node.js 24.
- Typed domain models and versioned diagnostic content.
- Project-owned deterministic RNG, canonical serialization, SHA-256 verification, replay manifests, and deterministic match IDs.
- Match phases `INITIALIZING`, `DEPLOYMENT`, `ACTIVE`, `ESCALATION`, and `FINISHED` with simultaneous activation.
- Fixed Solaris v0.1 diagnostic arena, eight seeded perimeter spawn assignments, validation, geometry, and static-obstacle direct LOS.
- Continuous facing, rate-limited turning, continuous movement, radius-aware deterministic pathfinding, local avoidance, symmetric separation, and blocked-path recovery toward externally supplied objectives.
- Immutable copied events for implemented state changes and telemetry/replay foundation types.
- Automated tests, deterministic golden fixtures, and a `Math.random()` source guard.
- Versioned piecewise-linear weapon ranges, world-speed accuracy penalties, clamped probability calculations, fixed-tick cooling, hysteretic heat states, projected heat/thermal legality, and an escalation-heat hook.
- Independent physical cooldowns, partial-ready weapon groups, gathered immutable firing intents, stable commit order, launch-time RNG, deterministic travel, and partial missile hits.
- Armor-to-structure overflow, exact fractional damage, destruction/inertness, final-blow KO credit, actual-damage contribution records, simultaneous-elimination groups, provisional unique placement, and winner/zero-survivor combat finishes.
- One generic Balanced target policy with scheduled direct-LOS perception, copied two-second memory, path/loadout/travel scoring, two-second commitment, deterministic tied-score RNG, and conservative recent-attacker override.

**PLANNED/NEXT:** Stage 10B may measure directional armor effects before any facing-aware tactics are considered. No tuning is implied by Stage 10A.

**NOT IMPLEMENTED:** general balance remediation, renderer, livestream adapters, accounts, website/Garage, and deferred gameplay/product systems.

## Permanent repository and technology

- Repository: `D:\GarageGamingLive\mech-combat-simulator`
- Runtime: Node.js 24
- Language: strict TypeScript targeting ES2023 with NodeNext modules
- Tests: Node's built-in `node:test`
- Runtime dependencies: none
- Development dependencies: TypeScript and Node type declarations

## Source authority hierarchy

1. The approved `Garage_Gaming_Live_Mech_Combat_Simulator_v0.1_Design_Spec.docx` governs game-design decisions.
2. Current approved repository behavior and tests govern implemented technical contracts.
3. This Build Bible, [architecture](ARCHITECTURE.md), [decision log](DECISION_LOG.md), and related documentation explain those authorities.
4. An approved task packet governs bounded implementation scope.
5. Historical conversations and planning are supporting context only.

If authorities genuinely conflict, stop and request review. Do not silently choose the convenient interpretation.

## Status language

- **IMPLEMENTED:** Exists in current production source and is covered proportionately by tests.
- **LOCKED design:** Required direction for v0.1. It may be unimplemented.
- **PROVISIONAL:** Initial test configuration or behavior intended for evidence-driven tuning; it is not a permanent architectural assumption.
- **PLANNED/NEXT:** Approved near-term work that does not yet exist.
- **FUTURE/DEFERRED:** Extension point or product concept outside the current simulator milestone. Do not implement it without a new approved scope.

See the [feature registry](FEATURE_REGISTRY.md) for per-system status.

## Diagnostic content

### Arena

Solaris v0.1 is a fixed, provisional, centered 120 by 90 world-unit arena with five axis-aligned rectangular movement/LOS blockers and eight perimeter spawns. The origin is at the center, positive X points east, positive Y points north, and facing is measured counterclockwise from positive X. This is diagnostic content, not final level design or art.

### Chassis templates

Light, Medium, Heavy, and Assault are exaggerated diagnostic templates. Their armor, structure, relative speed/turn rate, heat capacity, cooling, equipment capacity, and collision radii are configuration data. They are not production chassis.

### Weapons and builds

The repository defines five provisional test weapons: Medium Laser, Autocannon, SRM Launcher, LRM Launcher, and Heavy Energy. It also defines Light Skirmisher, Medium Generalist, Heavy Fire Support, and Assault Brawler benchmark builds, with two copies of each in the normalized eight-combatant configuration.

Definitions, groups, range profiles, cooldowns, attack modes, projectile speeds, and missile counts are validated. Scripted requests use the production firing pipeline; autonomous firing is not implemented. Equipment remains the general base model and does not imply weapon-only behavior.

The provisional diagnostic launch mapping uses instant Medium Laser/Heavy Energy attacks, projectile Autocannon/SRM/LRM attacks, six missiles per SRM volley, and ten per LRM volley. Every missile is rolled independently at launch. These values exist to exercise both timing paths and are not production effects specifications.

## Deterministic architecture

Authoritative simulation advances on integer ticks at a provisional 60 ticks per second. Gameplay randomness is owned by versioned `xoshiro128**` with project-owned SplitMix64 seed expansion. Every deterministic draw requires an explicit purpose and increments the draw count. Movement/navigation consumes zero RNG.

Canonical JSON sorts object keys, preserves array order, rejects unsupported/non-finite values, and feeds SHA-256 event/final-state verification. Stable entity ordering and deterministic event sequence numbers avoid incidental collection-order behavior. See [test and determinism](TEST_AND_DETERMINISM.md).

## Spatial and movement architecture

The simulation uses continuous 2D positions and continuous internal facing. Direct LOS is center-to-center against static rectangles; live mechs do not block LOS. Obstacle contact/tangency blocks under the documented geometry tolerance.

Navigation answers only how to reach a supplied objective. It does not choose tactical objectives. A direct radius-clear path is preferred; otherwise deterministic A* uses a visibility graph built from radius-expanded obstacle corners. A non-final waypoint is accepted early only when the following segment is radius-clear from the actual position; this preserves the 0.15 ordinary tolerance without cutting an expanded corner. Turning is rate-limited, translation follows current facing, and motion is independently validated against boundaries and static geometry. Live units use snapshot-based local avoidance and accumulated symmetric separation rather than rigid-body physics or sequential pushing. Blockage is measured in ticks and triggers deterministic replanning.

## Module boundaries

- `src/content`: versioned configuration and diagnostic content; no combat algorithms.
- `src/domain`: IDs, state, and schema types; no orchestration.
- `src/core`: normalization, match initialization/lifecycle, deterministic primitives, snapshots, hashes, and replay manifests.
- `src/arena`: geometry, arena validation, LOS, path clearance, pathfinding, and movement.
- `src/events`: immutable event creation and canonical event-stream serialization.
- `tests`: unit, integration, and determinism contracts.

Future telemetry observes events/snapshots without changing simulation state. Future reporting formats results without affecting combat. A future renderer consumes state/events and never controls the simulation.

## Guardrails

- No renderer or platform/account state may influence combat.
- Balanced AI must remain generic; behavior emerges from chassis, loadout, world state, and generic rules.
- Do not introduce chassis-specific tactical functions.
- Do not add arbitrary chassis-class weapon restrictions.
- Do not use `Math.random()` in authoritative source.
- Do not use wall-clock time for gameplay.
- Do not promote provisional values into permanent assumptions.
- Do not implement future/deferred systems because an extension appears easy.
- Do not create the `MECH_SIM_V01_BASELINE` tag before the complete definition of done is met and reviewed.

## Milestone history

- **Stage 1:** repository/environment and complete design-authority review.
- **Stage 2:** approved module plan, deterministic policy, update ordering, data/event/replay/test strategy.
- **Stage 3A-3D:** repository/tooling, typed domain/content, deterministic primitives, match/state-machine foundation.
- **Stage 4A:** fixed arena, geometry, validation, LOS, spawns, deterministic spatial initialization.
- **Stage 4B:** continuous movement/turning, deterministic visibility-graph navigation, collision/separation, blockage recovery.
- **Stage 4B.1:** movement/navigation tuning added to replay identity and version labels reconciled.
- **Stage 5A:** deterministic range effectiveness, accuracy penalties, hit chance, cooling, heat hysteresis, projected heat, and thermal firing eligibility.
- **Stage 5B:** independent weapon readiness, gathered firing intents, attacks/projectiles, launch-time rolls, and partial missile success without damage.
- **Stage 5C:** armor/structure damage, destruction, KO and contribution accounting, simultaneous elimination, placement, and combat finish.
- **Stage 6A:** fair-knowledge perception, target memory/scoring/commitment, tie RNG, and conservative threat override without autonomous movement or fire.

## Definition of done philosophy

Passing unit tests is necessary but not sufficient. The simulator freezes only when eight autonomous mechs reliably finish deterministic FFA battles; behavior, heat, mobility, range control, targeting, and build identity are coherent; pathological stuck/dogpile/flicker states are absent; most normal battles are reasonably near the 60-120 second target; headless batches and replayable telemetry diagnose failures; and controlled visual review supports the intended experience. Then, and only then, create `MECH_SIM_V01_BASELINE` and stop adding simulator scope.

Stage 10R is the final diagnostic movement/facing evidence package. Production facing integration subsequently implemented the frozen contract without reverse, strafe, orbit, speed/turn tuning, or balance changes. The same generic policy operates across builds; navigation remains authoritative and facing correction forfeits translation through finite shared opportunity.

The Combat Baseline v0.1 movement/facing decision closes Stage 10 research. Directional armor, unequal chassis mobility, forward-coupled locomotion, capability-driven angular intent, and physically costly facing defense are implemented and certified. Stage 10P's concept was reimplemented at production AI/movement boundaries; experimental controllers remain isolated. Certification corrected progress detection so intentional facing-authority sacrifice and facing-directed static rejection do not masquerade as route-solvable blockage. Reverse, strafe, perfect orbit, pilot skill, flank bonuses, and balance tuning remain deferred or rejected.

Stage 11A is the first visual milestone. Its browser-native Canvas sandbox is observational: simulation stepping remains fixed-tick and authoritative in the host, while copied snapshots/events drive interpolation, camera, primitive combatants, directional-armor debug sectors, and temporary combat effects. Presentation must never select targets, resolve hits, move combatants, consume gameplay RNG, or write interpolated state back.

Stage 11A.5 audits the unchanged certified eight-combatant FFA ecology. Its diagnostic observer copies target attention, selected-target-relative armor presentation, tactical modes, movement-authority cost, and event interactions. Findings are empirical evidence only: they do not lock desired win rates or authorize balance changes.

Stage 11B locks only an initial presentation interchange: separate transparent 96×96 PNGs for N/NE/E/SE/S/SW/W/NW, stable centered anchors, primitive fallback, and versioned `render-replay-v1` copied streams. Sprite scale remains distinct from collision geometry. LIVE and REPLAY are interchangeable renderer inputs; neither asset nor replay code is gameplay authority.

Stage 11C keeps `render-replay-v1` intact and makes its recorded frames inspectable through validated indexing, deterministic seeking, timeline scrubbing, major-event markers, camera follow, and bounded effect reconstruction. Seeking is presentation navigation, never simulation re-execution.

Stage 11D keeps 2D Tactical and adds a selectable 2.5D presentation experiment. Its ground tilt, visual height, camera orbit, billboard direction, and depth order are non-authoritative. No gameplay elevation, new obstacle semantics, or art requirement is established.

Stage 12A is a bounded experimental pacing diagnosis. Copied 50%-damage and wide-perimeter-spawn configurations are never production defaults. The evidence is MIXED: survival time unlocks measurable maneuver, but locomotion/policy and benchmark asymmetry still constrain who benefits. No balance value or arena change is approved.

Stage 12B establishes that first damage at 0.25 seconds is the exact first autonomous decision tick. The wide layout reduces opening LOS/legal-pair counts but leaves every combatant with a legal incoming attacker; instant Medium Laser hits can resolve in the selection tick. This is diagnostic evidence only and approves no production change.

Stage 12C establishes that first-decision fire contains 36 physical weapon launches / 92 individual attacks in baseline and 32 / 68 in wide separation. Opening damage is sometimes multi-attacker concentrated, but a single attacker can exhaust a Light's 22 total durability at tick 76. This evidence is observational and approves no production change.

Stage 13A provides an opt-in fixed-step physical-mobility foundation. Persistent forward speed accelerates and brakes under provisional class parameters while unchanged maximum speed, turn rate, collision radius, shared authority, and arena clearance remain binding. It is technically viable in fixtures but not production-approved; strict stop-turn behavior must be evaluated with real navigation before integration.

## Deferred product systems

Renderer and production art, TikTok/Twitch/YouTube/OBS integrations, website/Garage, accounts, guests/claiming, persistence, economy, rarity, chassis collection, salvage/stealing, crafting, pilot progression/skills, production doctrines, teams/duos, predictions/bets, bounties, support equipment, AMS, target designation, ammunition, component damage, melee, knockdowns, injuries, elevation/cover, indirect fire, destructible terrain, production arenas/chassis/content, and final balance are outside the current milestone.

## Deterministic configuration identity

Simulator identity is `0.1.0-combat-baseline-facing`; rules identity is `mech-rules-v0.1-combat-baseline-facing`. Diagnostic content, arena, RNG, replay, telemetry, and event schemas retain their established identities because their contracts did not change. New tactical configuration participates explicitly in the normalized rules hash. Historical hashes remain evidence for their historical identities.
Stage 13B validates an opt-in adapter from ordinary navigation waypoints and copied tactical facing intent into unchanged Stage 13A mobility. Production `stepMatch` remains on production movement. Clearance-corner precision, blockage attribution, recovery, and live separation remain experimental; no parameter, gameplay rule, or identity is approved or changed.
Stage 13C is a diagnostic 2×2 terrain/mobility experiment. Its ten solid rectangle footprints and alternate spawns exist only in copied experimental configuration; production Solaris, movement, rules, and identities remain authoritative and unchanged.
Stage 13D is presentation-only: all four Stage 13C cells are watchable in the sandbox, while production and the reusable host default remain certified existing-arena/production-mobility behavior.
