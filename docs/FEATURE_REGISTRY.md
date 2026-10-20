# Feature Registry

| Flanking capability analysis | DIAGNOSTIC | Stage 10B exercises production movement/combat through a defender-relative experimental controller; no production flanking or rear-defense AI. |
| Defender orientation analysis | DIAGNOSTIC | Stage 10C measures objective→movement→body-facing coupling; no reverse movement or facing-aware AI. |
| Reverse locomotion feasibility | DIAGNOSTIC | Stage 10D tests experiment-local backward translation; production movement remains forward-only. |
| Reverse-aware locomotion design | DIAGNOSTIC | Stage 10E separates facing from signed reverse travel and tests bounded clearance recovery; production movement/AI remain reverse-unaware. |
| Angular attacker isolation | DIAGNOSTIC | Stage 10F compares center/angular/intercept objectives against Stage 10E reverse with speed, terrain, direction, and congestion controls; no production controller. |
| Persistent-arc flanking isolation | DIAGNOSTIC | Stage 10G freezes world-space arc points and measures progression/staleness; execution remains terrain-invalidated, with no production policy. |
| Prevalidated angular routes | DIAGNOSTIC | Stage 10H separates route construction, execution, and tactical facing using existing radius geometry/pathfinding; no production policy. |

This registry prevents planned or historical ideas from being mistaken for implementation authority.

| Balanced engagement envelope | IMPLEMENTED / PROVISIONAL | Collective expected-DPS curve and 80% preferred band. |
| Autonomous positioning | IMPLEMENTED / PROVISIONAL | Generic approach, retreat, and hold using target memory. |
| Autonomous group fire control | IMPLEMENTED / PROVISIONAL | Per-tick LOS/readiness/accuracy/heat decisions. |
| Stage 7A telemetry accumulation | IMPLEMENTED | Event-derived facts, post-resolution samples, final metrics, outlier flags. |
| Stage 7B batch/reporting | IMPLEMENTED | Sequential headless batches, aggregation, JSON/text output, replay seed evidence. |
| Stage 8A search/reacquisition | IMPLEMENTED / PROVISIONAL | Zero-RNG public-arena patrol prevents indefinite no-target paralysis without hidden enemy knowledge. |
| Stage 8B large-cohort validation | IMPLEMENTED | Reporting-only 1,000-seed evidence, including build×spawn and search/outlier analysis. |
| Stage 8C timeout diagnosis | IMPLEMENTED | Read-only blockage attribution and one-combatant reproduction; no gameplay correction. |
| Stage 8D corner-waypoint execution | IMPLEMENTED | Non-final early advancement requires actual-position radius clearance to the following waypoint; tolerance and path geometry are unchanged. |
| Stage 8E residual-blockage diagnosis | IMPLEMENTED / DIAGNOSTIC | Read-only interval attribution and exposure-normalized cohort analysis; no gameplay change. |
| Stage 9A combat causal analysis | IMPLEMENTED / DIAGNOSTIC | Unchanged control, mirror FFAs, spawn-filtered/swapped duels, opportunity normalization, and separate analysis identity. |
| Stage 9B body × loadout factorial | IMPLEMENTED / DIAGNOSTIC | Sixteen opt-in specimens, balanced control opponents/spawn sides, main-effect and interaction contrasts; no production hybrids or tuning. |
| Stage 9C durability isolation | IMPLEMENTED / DIAGNOSTIC | Sixty-four body × durability × loadout cells; armor/structure-only substitutions, controlled spawn/orientation evidence, no production tuning. |
| Stage 9D armor/structure isolation | IMPLEMENTED / DIAGNOSTIC | 256 fixed-total body × loadout × total × ratio cells; immutable layer evidence, no production ratio or tuning change. |
| Stage 9E mobility isolation | IMPLEMENTED / DIAGNOSTIC | Fixed Medium body, 4×4 speed/turn matrix across four loadouts; read-only defense/positioning evidence, no gameplay change. |
| Stage 9F mobility × durability | IMPLEMENTED / DIAGNOSTIC | Light/Assault speed × four native-ratio durability totals × four loadouts; interaction and marginal contrasts, no tuning. |
| Stage 10A directional armor | IMPLEMENTED / PROVISIONAL | Four independent armor facings feed shared structure; impact-time geometry, facing telemetry, no facing-aware AI. |
| Further Stage 8 remediation/tuning | PLANNED | Requires review of Stage 8D evidence and separate approval. |

| Feature | Status | Current boundary |
|---|---|---|
| Deterministic RNG | IMPLEMENTED | `xoshiro128**-v1`, SplitMix64 expansion, explicit draws/snapshots. |
| Replay identity/manifests | IMPLEMENTED | Seed, versions, normalized combatants, arena and authoritative content/rules hashes. |
| Match state machine | IMPLEMENTED | Initialization, deployment, simultaneous activation, escalation transition, hard-timeout finish. |
| Same-tick elimination convention | IMPLEMENTED / PROVISIONAL | Shared tick/group metadata; unique placement uses deterministic destruction-event order pending final design review. |
| Solaris diagnostic arena | IMPLEMENTED / PROVISIONAL | Fixed 120x90 content, five rectangles; not final arena design. |
| Eight perimeter spawns | IMPLEMENTED / PROVISIONAL | Validated fixed geometry; combatant assignment is seeded. |
| Direct static-obstacle LOS | IMPLEMENTED | Center-to-center; tangency blocks; live mechs do not block. |
| Continuous 2D movement | IMPLEMENTED | Externally supplied objectives only. |
| Continuous turning | IMPLEMENTED | Rate-limited internal facing; no instant rotation. |
| Eight-direction sprite presentation | LOCKED-DESIGN | Future renderer mapping only; never constrains simulation facing. |
| Visibility-graph pathfinding | IMPLEMENTED | Deterministic radius-aware A* and direct-path optimization. |
| Live-mech avoidance/separation | IMPLEMENTED / PROVISIONAL | Bounded local avoidance and symmetric pair correction. |
| Blocked recovery | IMPLEMENTED / PROVISIONAL | Tick-based detection, deterministic replan, safe retry. |
| Range effectiveness | IMPLEMENTED / PROVISIONAL | Five validated piecewise-linear world-unit profiles; range changes hit probability, not damage. |
| Accuracy and movement penalties | IMPLEMENTED / PROVISIONAL | Actual world speed drives target/shooter curves; pure result clamps to 95%; no chassis modifier or RNG roll. |
| Heat foundation | IMPLEMENTED / PROVISIONAL | Cooling, hysteresis, projection, thermal legality, and committed weapon heat; no shutdown or damage. |
| Weapon definitions/groups | IMPLEMENTED / PROVISIONAL | Five weapons and benchmark groups drive independent-member scripted firing. |
| Weapon cooldown/firing | IMPLEMENTED / PROVISIONAL | Every physical weapon owns `readyTick`; groups coordinate eligible members through scripted requests. |
| Missile partial volleys | IMPLEMENTED / PROVISIONAL | SRM uses 6 and LRM 10 launch-time rolls; deterministic partial masks are preserved. |
| Attack/projectile state | IMPLEMENTED / PROVISIONAL | Deterministic IDs, launch snapshots, travel, stored hit/miss, and due-attack damage resolution. |
| Armor/structure damage | IMPLEMENTED | Armor first, exact overflow, fractional damage preserved, durability clamped at zero. |
| Destruction, KO, placement | IMPLEMENTED / PROVISIONAL | Final blow earns KO; same-tick groups and deterministic unique placement are implemented; same-tick placement remains provisional. |
| Balanced AI | IMPLEMENTED / PARTIAL | Generic perception and target choice implemented; positioning and autonomous firing remain Stage 6B. |
| Target memory/threat override | IMPLEMENTED / PROVISIONAL | Two-second copied memory and conservative nearby recent-attacker override; no revenge table. |
| FFA behavior | IMPLEMENTED / PROVISIONAL | Eight Balanced combatants autonomously target, position, search, fire, and finish matches. |
| Escalation thermal pressure | IMPLEMENTED-HOOK / PROVISIONAL | Deterministic base-plus-linear-ramp hook; both current rates are zero pending testing. |
| Telemetry foundation | IMPLEMENTED-SCAFFOLD | Match/spawn/activation basics only. |
| Full telemetry/outliers | IMPLEMENTED | Event-derived and sampled combat, heat, movement, targeting, search, spawn, and outlier metrics. |
| Headless match stepping | IMPLEMENTED | Autonomous CPU-speed match execution without rendering or real-time waits. |
| Headless batches/reports | IMPLEMENTED | Deterministic sequential batches, aggregate JSON/text reports, and replay evidence. |
| Renderer/replay viewer | FOUNDATION IMPLEMENTED | Stage 11A supplies Canvas rendering; Stage 11B adds versioned recorded presentation-stream capture/playback through the same LIVE/REPLAY source seam. |
| Visual combat sandbox foundation | IMPLEMENTED | Stage 11A dependency-free Canvas viewer consumes frozen render snapshots/events with interpolation, controls, arena/facing/armor/combat debug visuals, and replay/spectator seams. Final art and full replay remain deferred. |
| Directional mech asset foundation | IMPLEMENTED | Stage 11B supports separate N/NE/E/SE/S/SW/W/NW 96×96 transparent PNGs, stable anchors/scales, validation, preview, render-mode selection, and primitive fallback. Animation/atlases/final art remain deferred. |
| Replay timeline and visual inspection | IMPLEMENTED | Stage 11C adds validated tick/frame indexing, timeline scrubbing, destruction markers, selected-combatant follow, and seek-safe transient effects without replay simulation. |
| Production art/animation/camera/sound | DEFERRED | No presentation implementation. |
| Accounts and guest identity | DEFERRED | Must never influence combat. |
| Guest claiming | FUTURE | Broader product only. |
| Website/Garage | DEFERRED | Broader product only. |
| Database/cloud persistence | DEFERRED | Broader product only. |
| Chassis collection | FUTURE | Ownership system outside simulator baseline. |
| Economy/rarity | DEFERRED | Must never influence combat resolution. |
| Equipment salvage/stealing | FUTURE | Economy/risk system outside v0.1. |
| Crafting/upgrading | FUTURE | Outside v0.1. |
| Pilot progression/skills/injuries | FUTURE | Pilot modifier remains zero in v0.1. |
| Production doctrines | FUTURE | Balanced only in v0.1; future doctrines alter decisions, not hidden stats. |
| Facing-aware tactical policy | IMPLEMENTED / PROVISIONAL | Production Balanced AI has generic frontal, angular, facing-preservation, and recovery modes using copied perception. Stage 10I remains historical experiment evidence. |
| Facing-defense causal diagnosis | DIAGNOSTIC | Stage 10J read-only episode/turn/latency analysis; no behavior or tuning change. |
| Role-safe counterplay attribution | DIAGNOSTIC | Stage 10K corrected Stage 10I reporting ownership; historical evidence retained. |
| Facing-authority/coupling isolation | DIAGNOSTIC | Stage 10L compares experimental reverse-facing authority with production-coupled movement; no production integration. |
| Physically constrained facing defense | DIAGNOSTIC | Stage 10M experiment-only hold/backpedal/reposition controller and positional-cost analysis. |
| Valid angular challenge isolation | DIAGNOSTIC | Stage 10N compares existing and full prevalidated routes against the frozen Stage 10M defender. |
| Facing-recovery authority isolation | DIAGNOSTIC | Stage 10O paired recovery-mode controls; no production integration. |
| Shared turn/translation authority | DIAGNOSTIC | Stage 10P finite-budget controller and dual validity analysis; no production integration. |
| Angular-demand threshold isolation | DIAGNOSTIC | Stage 10Q orbit-radius ladder with delivered-demand qualification; no production integration. |
| Light angular-delivery diagnosis | DIAGNOSTIC | Stage 10R read-only radial/tangential, radius, turn, waypoint, route-motion, and sustained-demand analysis; no new controller. |
| Combat Baseline v0.1 movement/facing contract | CERTIFIED | Generic facing tactics, directional armor, finite shared authority, navigation ownership, information boundaries, and deterministic cohorts passed certification. |
| Production facing-aware Balanced tactics | IMPLEMENTED / PROVISIONAL | Generic capability-driven policy with finite shared turn/translation opportunity; no reverse, strafe, orbit, or label branches. |
| Certified FFA ecology audit | OBSERVATIONAL | Stage 11A.5 1,000-seed build, heat, presentation, movement, attention, interaction, and replay-seed evidence; no gameplay or balance change. |
| Optional 2.5D arena presentation | EXPERIMENTAL / PRESENTATION | Stage 11D Canvas oblique ground, cosmetic blocker prisms, upright directional billboards, stable depth, orbit, and common LIVE/REPLAY input; no elevation or gameplay change. |
| Combat pacing/tactical opportunity audit | EXPERIMENTAL / DIAGNOSTIC | Stage 12A paired 40-seed baseline, half-damage, and wide-separation cells; controls are isolated from production and support a MIXED pacing plus capability/policy diagnosis. |
| Opening engagement geometry audit | EXPERIMENTAL / DIAGNOSTIC | Stage 12B activation geometry and authoritative event traces explain the exact 0.25-second damage onset without changing production. |
| Opening-volley lethality attribution | EXPERIMENTAL / DIAGNOSTIC | Stage 12C joins authoritative launches, resolutions, directional damage, and deaths to explain early lethality without changing production. |
| Physical mobility foundation | EXPERIMENTAL | Stage 13A adds opt-in persistent speed, acceleration, braking, stopping, and direction-change fixtures; production movement remains unchanged. |
| Production reverse/strafe | DEFERRED | Not part of Combat Baseline v0.1 integration. |
| Teams/duos/team doctrines | FUTURE | FFA only in v0.1. |
| Predictions/bets | FUTURE | Spectator system; cannot influence combat. |
| Bounties | FUTURE | Rewards only; cannot influence targeting. |
| Livestream/OBS/platform integrations | DEFERRED | TikTok, Twitch, YouTube, and OBS are outside simulator baseline. |
| Support equipment/AMS/designation | FUTURE | Equipment extension points only; do not implement now. |
| Ammunition limits | FUTURE | Deferred physical tradeoff. |
| Component damage/critical systems | FUTURE | v0.1 uses whole-mech armor/structure only. |
| Melee/ramming/knockdowns | DEFERRED | Contact only prevents overlap. |
| Elevation/cover/forests | DEFERRED | No tactical terrain bonuses. |
| Indirect fire | DEFERRED | All v0.1 weapons require direct LOS. |
| Destructible/random terrain | DEFERRED | Fixed static arena only. |
| Production chassis/content/final balance | DEFERRED | Diagnostic content only until simulator behavior is proven. |
| Mobility/navigation integration | EXPERIMENTAL | Stage 13B maps real waypoints and copied tactical facing intent into unchanged Stage 13A physics through an opt-in adapter; production movement remains unchanged. |
| Terrain/mobility arena comparison | EXPERIMENTAL | Stage 13C compares one solid-blocker arena across production and Stage 13A/13B mobility; production arena and movement remain unchanged. |
| Stage 13D experimental arena sandbox | Experimental/presentation | Complete | Four sandbox-only terrain/mobility cells, authoritative geometry, copied movement diagnostics, and local replay capture; no production promotion. |
