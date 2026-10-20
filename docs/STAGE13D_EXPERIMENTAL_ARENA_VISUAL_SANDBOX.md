# Stage 13D — Experimental Arena Visual Sandbox

## Purpose and launch

Stage 13D makes the Stage 13C arena and Stage 13A/13B mobility watchable without promoting either to production. Run `npm run sandbox`, then open `http://127.0.0.1:4173/`. The browser launcher defaults to **Experimental arena + experimental mobility** for this evaluation; the reusable `SandboxMatchHost` and production simulator retain **Existing arena + production mobility** defaults.

## Configuration and architecture

The Stage 13D selector exposes all four Stage 13C cells:

1. Existing arena + production mobility.
2. Experimental arena + production mobility.
3. Existing arena + experimental mobility.
4. Experimental arena + experimental mobility.

Changing the selector resets the current seed into LIVE mode. The host constructs the same Stage 13C match configuration and, only when selected, injects the unchanged Stage 13B movement step through the existing experimental movement seam. AI, targeting, combat, RNG, and match orchestration remain the real simulator. The renderer receives copied snapshots and copied events only.

The snapshot boundary now copies arena spawns, velocity-derived current speed, navigation status and cumulative navigation diagnostics. The authoritative obstacle array already used by collision, pathfinding, and LOS drives both 2D rectangles and cosmetic 2.5D extrusions. Interpolation changes only displayed position, velocity, and wrapped facing between copied frames.

## Controls and overlays

Existing pause/resume, reset, seed, 0.25×–4× speed, pan, zoom, selected-mech follow, sprite fallback, tactical/2.5D switching, effects, and replay timeline controls remain available. Added observation toggles are:

- legal spawn markers;
- authoritative terrain outlines;
- collision radii;
- velocity vectors;
- selected navigation route/objective;
- selected target line.

Selecting a combatant reports current speed, navigation status, blocked/replan/recovery counters, movement-authority use, and whether the current sample is rotation-only/stop-turn. These are copied production/experimental fields, not inferred gameplay telemetry. A facing-directed rejection is not emitted as an authoritative event, so the sandbox does not fabricate a separate rejection marker.

## Replay support

Live experimental capture uses the existing `render-replay-v1` copied stream. An optional presentation-only sandbox configuration field records which of the four cells produced the stream. Playback remains simulation-free and supports seeking, pause, restart, speed changes, effects reconstruction, and final-state display. Older replays without the additive field display `RECORDED` for arena/mobility rather than guessing. No authoritative replay or production event semantics changed.

## Representative browser inspection

Actual inspection was performed in Chrome at normal desktop size:

- `0000000000000000`: confirmed partial-screen deployment, clear corridors, readable obstacle outlines, and successful switch between experimental/experimental and existing/production.
- `0000000000000003`: Stage 13C's highest maneuver/reposition seed; watched in 2.5D through 5.2 seconds with all eight combatants active and moving around solid footprints.
- `000000000000000a`: Stage 13C's longest combined-cell seed; watched in 2D at 4× through 24.7 seconds with velocity vectors enabled. The final two combatants remained legible and destroyed units retained clear wreck markers.

Both 2D and 2.5D used the same combatant identities, positions, facing, events, and terrain geometry. The temporary Light directional sprites and primitive fallbacks remained operational. The 2.5D view is useful for spectator depth, while 2D remains better for diagnosing exact clearance and paths.

## Validation

- All four configurations initialize with eight combatants and the expected five or ten obstacle footprints.
- Existing/production execution matches the ordinary certified simulator.
- Experimental/experimental execution matches the Stage 13C harness event, final-state, and RNG evidence.
- Pause and different advancement chunk sizes reproduce identical results.
- Experimental replay capture/playback preserves configuration and frames without advancing authoritative state.
- Snapshot conversion and debug overlays do not mutate the match or consume RNG.
- The certified 100-seed hash remains `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.

## Known limitations and recommendation

The sandbox displays cumulative blockage/replan diagnostics rather than transient cause labels. Stop-turn is shown for the current selected sample, not reconstructed as a historical episode chart. Experimental replay files are local presentation streams and are not certified authoritative replay manifests. No new art, terrain texture, LOS heatmap, or replay editor was added.

Recommended next bounded stage: a qualitative mobility/terrain review using the documented seeds and controls, producing explicit promotion criteria for arena geometry and mobility separately. Do not tune combat or promote either experiment from visual impressions alone.
