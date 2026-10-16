# Stage 11C — Replay Timeline & Visual Inspection

Stage 11C is a bounded presentation-only extension to the Stage 11A/11B Canvas sandbox. It adds indexed replay seeking, timeline scrubbing, destruction markers, camera follow, and seek-safe transient effects without changing `render-replay-v1`, authoritative simulation, or the certified Combat Baseline v0.1.

## User-facing controls

Load a local `render-replay-v1` JSON file through **Load replay**. Replay mode displays a timeline with current and total simulation time. Dragging the native range control pauses playback and immediately seeks to the nearest recorded frame. **Play** resumes from that selection; **Pause**, **Restart**, **Start**, **End**, and 0.25×/0.5×/1×/2×/4× remain coherent. **Return to live** restores the ordinary live source and hides replay-only controls.

Red diamond markers identify authoritative `DESTROYED` render events. Their tooltips name the combatant and event time; clicking one seeks to that recorded frame. Stage 11C does not synthesize unsupported events or add authoritative metadata.

Clicking a combatant retains the Stage 11A inspection readout: identity/build, lifecycle, tactical mode, target, heat, directional armor, structure, selected sprite direction, and movement-authority values. **Follow selected combatant** centers the presentation camera on the selected copied position. Destroyed combatants remain valid follow targets because their copied wreck state remains in snapshots. Follow disables with a visible reason if selection is missing from a frame; manual drag disables follow while pan and zoom remain available.

## Replay indexing and seeking

`ReplayIndex` validates and indexes the replay once when loaded:

- format and snapshot schema versions;
- non-empty frame list and essential snapshot structure;
- positive timing values;
- strictly increasing recorded ticks;
- event ticks bounded by their containing frame;
- metadata start/end tick agreement;
- canonical stream hash during deserialization.

The index stores one tick per frame and a bounded list of destruction markers. Tick seeks use binary search and select the nearest recorded frame, resolving equal-distance ties to the earlier frame. Frame seeks round and clamp to the first/final frame. Seeking never constructs or advances `MatchState`, never consumes RNG, pauses replay, and restores `previous` to the immediately preceding recorded snapshot (or the first snapshot at frame zero), preventing stale interpolation on backward/repeated seeks.

## Seek-safe effects

The existing effects are short-lived presentation primitives. On ordinary forward playback, the browser consumes only the current event delta. Every seek increments a presentation-only revision and reconstructs effects from recorded events in the preceding 0.5 simulation seconds, with visual age derived from authoritative event and current ticks. Existing effects are replaced rather than appended. This bounded reset/rebuild policy prevents duplicates and stale post-seek artifacts while making repeated seeks to the same frame deterministic at the presentation-data level.

## Performance observations

The representative Stage 11A.5 seed `0000000000000004` remains 1,972 frames, 32.85 seconds, and 14,262,647 bytes of readable JSON with stream hash `a8f30aee73a18b2ed97c678a20b506f0a39bc0ab94353afe4a681cee1019c`. A local Node measurement deserialized and validated it in 372.41 ms, built the seven-marker index in 1.12 ms, and completed 100,000 deterministic tick seeks in 10.99 ms (about 0.11 microseconds per seek). It loaded and scrubbed without an observable interaction delay in Chrome. Normal playback advances the stored array by index; it does not scan all frames. Arbitrary tick lookup is logarithmic. Index memory is one numeric tick per frame plus major-event markers; recorded snapshots still dominate replay memory.

## Verification

Automated coverage includes exact/nearest and boundary seeks, forward/backward/repeated seeking, effect reconstruction, marker alignment, malformed structure/order/bounds, live/replay separation, playback transitions, camera-follow absence handling, sprite fallback, replay fidelity, and capture non-interference. The existing full suite independently verifies the certified 100-seed hash `c25300936dad0a174bd20920f57e91126b1aa7b0899b2bd7113286076aac4fbf`.

Manual Chrome inspection used seed `0000000000000004` and verified timeline visibility, mid-match scrubbing, backward marker seeking to an elimination, selected-combatant details, camera follow, live-mode return, primitive fallback, and temporary Light sprites.

## Known limitations

- `render-replay-v1` remains readable, uncompressed JSON; no binary format, streaming, or persistent replay library was added.
- Timeline markers intentionally include destruction only. Dense hit/damage markers would obscure this compact control.
- Seeking is limited to recorded frames; it does not fabricate sub-tick state.
- Effects remain diagnostic primitives rather than authoritative projectile animation.
- Camera selection/follow and UI preferences are not stored in replay files.
- Networking, website spectators, cloud storage, additional artwork, elevation, and 2.5D/3D presentation remain deferred.
