# Feature Registry

This registry prevents planned or historical ideas from being mistaken for implementation authority.

| Feature | Status | Current boundary |
|---|---|---|
| Deterministic RNG | IMPLEMENTED | `xoshiro128**-v1`, SplitMix64 expansion, explicit draws/snapshots. |
| Replay identity/manifests | IMPLEMENTED | Seed, versions, normalized combatants, arena and hashes, including authoritative movement rules. |
| Match state machine | IMPLEMENTED | Initialization, deployment, simultaneous activation, escalation transition, hard-timeout finish. |
| Same-tick elimination convention | PROVISIONAL | Domain/schema support only; destruction not implemented. |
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
| Heat foundation | IMPLEMENTED / PROVISIONAL | Fixed-tick cooling, capacity hysteresis, projected heat, and pure thermal legality; no firing, shutdown, or damage. |
| Weapon definitions/groups | IMPLEMENTED-DATA | Five weapons and four grouped builds validate; no firing behavior. |
| Weapon cooldown/firing | PLANNED | Stage 5. |
| Missile partial volleys | LOCKED-DESIGN / PLANNED | Stage 5 deterministic resolution. |
| Attack/projectile state | IMPLEMENTED-SCAFFOLD | Types/arrays only; no launch/advance/resolution. |
| Armor/structure damage | LOCKED-DESIGN / PLANNED | Data initialized; damage/overflow absent. |
| Destruction, KO, placement | LOCKED-DESIGN / PLANNED | Schema/event slots exist; mechanics absent. |
| Balanced AI | LOCKED-DESIGN / PLANNED | Doctrine/state shapes only; no perception/targeting/tactical objectives. |
| Target memory/threat override | LOCKED-DESIGN / PLANNED | Shapes only; behavior absent. |
| FFA behavior | LOCKED-DESIGN / PLANNED | Eight active units exist; autonomous combat absent. |
| Escalation thermal pressure | IMPLEMENTED-HOOK / PROVISIONAL | Deterministic base-plus-linear-ramp hook; both current rates are zero pending testing. |
| Telemetry foundation | IMPLEMENTED-SCAFFOLD | Match/spawn/activation basics only. |
| Full telemetry/outliers | PLANNED | Combatant, weapon, heat, range, movement, targeting, spawn aggregation absent. |
| Headless match stepping | IMPLEMENTED-PARTIAL | Synthetic lifecycle/movement runs without rendering; autonomous combat absent. |
| Headless batches/reports | PLANNED | No batch runner or benchmark report. |
| Renderer/replay viewer | DEFERRED | Separate milestone after simulator freeze. |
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
