# Stage 11B — Renderer Asset & Replay Input Foundation

Stage 11B is presentation-only. It adds directional PNG assets and recorded presentation-stream input without changing the certified simulator, rules, events, telemetry, or gameplay identity.

## Architecture

The browser Canvas renderer consumes one `SandboxFrame` contract from either a live or replay presentation source:

```text
authoritative match -> copied render-snapshot-v1/events -> LIVE source
render-replay-v1 file -------------------------------> REPLAY source
                                      both -> interpolation -> Canvas renderer
```

Live capture copies and freezes presentation data after authoritative ticks. Replay playback never creates or advances a `MatchState`. Asset loading, direction selection, interpolation, effects, camera state, and replay scheduling are presentation concerns and consume no gameplay RNG.

## Directional PNG contract

Each presentation identity has eight separate transparent PNGs:

```text
assets/mechs/<asset-id>/
  n.png  ne.png  e.png  se.png
  s.png  sw.png  w.png  nw.png
```

The initial source contract is exactly 96 × 96 pixels for every direction. All frames use the same canvas and the declared centered anchor (`0.5, 0.5`); images must not be tightly cropped per direction. Source pixels, presentation scale, anchor, and the authoritative collision circle are independent. `assets/mechs/manifest.json` maps the four benchmark presentation roles to `light-v1`, `medium-v1`, `heavy-v1`, and `assault-v1`; this mapping has no gameplay use.

Continuous simulation facing is radians counterclockwise from +X. Presentation bins are half-open 45-degree sectors with E centered on 0, N on +π/2, W on ±π, and S on -π/2. An exact boundary belongs to the counterclockwise adjacent bin. Wraparound at ±π is deterministic.

Auto mode prefers a valid loaded frame. Sprites mode attempts a sprite but still falls back safely. Primitives mode always draws the Stage 11A marker. Fallback order is requested direction -> primitive marker; Stage 11B deliberately does not mirror, rotate, or substitute a wrong direction. A partial, missing, invalid, or failed image set remains renderable and is reported in the Asset validation panel.

`npm run assets:validate` validates manifest keys, duplicates, anchors, PNG signature/IHDR, 96 × 96 dimensions, and an alpha-capable PNG color type. It reports COMPLETE, PARTIAL, MISSING, or INVALID without making missing final art a build failure. The repository includes a deliberately simple generated `light-v1` development set so the image path can be verified; it is not final art.

## Artist workflow

1. Export eight transparent 96 × 96 PNG files. Keep the mech ground/contact center in the same pixel location in every image.
2. Put the files in the appropriate folder under `assets/mechs/`: `light`, `medium`, `heavy`, or `assault`.
3. Name them exactly `n.png`, `ne.png`, `e.png`, `se.png`, `s.png`, `sw.png`, `w.png`, and `nw.png`.
4. Run `npm run sandbox` and open `http://127.0.0.1:4173`.
5. Choose Auto, Sprites, or Primitives under Presentation. Refresh the browser after replacing files.
6. Expand Asset validation. It reports missing or invalid directions and shows all eight frames in compass order.
7. Look for the mech jumping sideways/up/down while cycling frames. That indicates anchor drift: recenter the art on the same 96 × 96 canvas rather than cropping that one frame.

No conversion tool is required for preview. `npm run assets:validate` is an optional textual check.

## Replay contract

`render-replay-v1` is deterministic, inspectable JSON. It records metadata (simulator/rules identity and rules hash, seed, arena hash, snapshot schema, tick rate, tick range, result, combatant presentation identities), copied snapshots, copied render events, and a canonical stream hash. It never serializes mutable `MatchState` for re-execution.

Record any seed with:

```powershell
npm run replay:record -- 0000000000000004 output.render-replay.json
```

In the sandbox, **Save current stream** downloads the captured live stream, **Load replay** selects a local JSON file, and **Return to live** restores live simulation. Replay supports play, pause, restart/start, end, and 0.25×/0.5×/1×/2×/4× scheduling. Arbitrary scrubbing is deferred.

The Stage 11A.5 Assault-dominant seed `0000000000000004` was used for bounded verification: 1,972 frames, 32.85 simulation seconds, 14,262,647-byte readable JSON, stream hash `a8f30aee73a18b2ed97c678a20b506f0a39bc0ab94353afe4a681cee1019c`. The large generated file is not committed. The same command works for every representative audit seed.

## Fidelity, determinism, and limitations

Tests compare every replay snapshot/event and final result with the captured copied stream, reject incompatible versions or hashes, prove same-replay deterministic output, and compare captured versus ordinary authoritative execution for event/final-state/telemetry/RNG identity. Replay playback has no authoritative gameplay output.

The renderer retains participant numbers, labels, health bars, selection, target/path line styles, collision overlay, and wreck marks so identity is not conveyed by color alone. Atlas/sprite-sheet loading, animation, damage-state art, attachments, cosmetics, compression, arbitrary seeking, cloud storage, replay browsing, and remote spectator transport remain future presentation work.
