# Stage 11A — Visual Combat Sandbox / Renderer Foundation

Status: **implemented, observational, provisional presentation**. Combat Baseline v0.1 remains authoritative and unchanged.

## Technology choice

The first sandbox uses browser-native HTML Canvas 2D with no renderer dependency. A small Node HTTP host owns the authoritative simulator and exposes copied JSON render frames. This is smaller than Phaser/Pixi/WebGL for eight diagnostic combatants, works in ordinary browsers, and preserves a path to website, livestream, replay, or remote spectator clients. A later renderer may replace Canvas without changing simulation or the snapshot contract.

## Boundary and schema

`SandboxMatchHost` owns `MatchState` and fixed-tick stepping. `toRenderSnapshot` copies and freezes presentation-safe match, arena, combatant, navigation, heat, armor, structure, target, tactical-mode, and movement-authority values. `toRenderEvents` maps authoritative events to presentation facts for fire, projectiles, hit/miss, damage, and destruction. The browser receives only serialized render frames and commands for wall-clock playback; it never receives mutable `MatchState`.

The `render-snapshot-v1` contract is transport-neutral. A frame contains previous/current snapshots and the authoritative event delta. This is the seam for a future recorded-frame replay source or remote spectator transport.

## Interpolation

The browser interpolates position, velocity, and facing between the previous and current authoritative snapshots. Facing uses the shortest wrapped angular delta across ±π. Interpolation is clamped, visual-only, and never written back to the host. Fixed 60 Hz simulation ticks remain authoritative at all playback speeds.

## Visuals and controls

- Solaris bounds and its five authoritative blockers are drawn directly from arena content.
- Eight numbered, color-plus-label circles show collision footprint; a high-contrast nose line makes continuous facing explicit; wrecks use an X and reduced brightness.
- Health bars, target lines, navigation/objective lines, event beams/flashes, and selected-mech details make combat readable.
- Selected armor sectors use the exact half-open FRONT/LEFT/REAR/RIGHT geometry exported by directional armor and show remaining section strength through color.
- Selected debug text shows target, tactical mode, heat, directional armor, structure, realized translation, and facing-related translation cost.
- Pan, wheel zoom, click selection, double-click centering, pause/resume, same-seed restart, new seed, and 0.25/0.5/1/2/4× playback are available.
- Playback controls change wall-clock tick scheduling only. Finished matches stop automatically and preserve final state.

## Accessibility

Combatants use stable numbers, distinct hues, facing lines, health bars, and wreck symbols; meaning never relies solely on red/green. Target and route lines use different dash patterns. Controls use native labeled HTML elements and the canvas has an accessible description.

## Determinism and non-interference

Snapshot/event adaptation and interpolation consume no RNG and mutate no authoritative state. Tests compare hashes and draw counts before/after observation, verify frozen copies, wrapped interpolation, destroyed mapping, and same-seed host completion. The certified 100-seed hash remains `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.

## Performance and limitations

Canvas redraw is intentionally simple and comfortably handles the eight-combatant sandbox at browser animation-frame cadence. Simulation remains headless-speed capable; live playback intentionally schedules fixed ticks against wall time. Exact browser GPU frame timing is not yet persisted.

Projectile events currently provide launch origin and target-at-launch, not authoritative per-frame projectile positions. The sandbox therefore uses explicit cosmetic event primitives rather than claiming simulated trajectories. Effects are diagnostic, not final VFX. There is no complete recorded replay format, networking, final HUD, sprite atlas, audio, or asset pipeline.

## Art, replay, and spectator seams

Primitive combatant drawing is a replaceable presentation function keyed by stable combatant/build identity. Future sprites, effects, and UI consume the same render snapshot and event facts. A replay source can emit the same previous/current/event frame shape. Website and livestream clients can consume an equivalent serialized transport without importing mutation-capable simulation APIs.

## Launch

```text
npm run sandbox
```

Open `http://127.0.0.1:4173`. An optional initial 16-character hexadecimal seed may be passed after the script separator.
