# Stage 11D — 2.5D Arena Feasibility Prototype

Status: **implemented, presentation-only experiment**. Recommendation: **CONDITIONAL GO**.

## Question and approach

Stage 11D asks whether the certified two-dimensional authoritative match can be presented as a readable 2.5D spectator arena without converting simulation physics or replacing the existing tactical renderer. The prototype retains dependency-free browser Canvas 2D. A deterministic oblique projection maps authoritative simulation `(x, y)` to presentation ground-plane `(x, z)`; a cosmetic height input only lifts pixels on screen. This was the smallest viable approach because the sandbox already has a Canvas renderer, eight combatants, immutable copied snapshots, directional PNGs, and common LIVE/REPLAY sources. WebGL or a framework would add migration and dependency cost without improving this feasibility answer.

The existing **2D Tactical** view remains available. **2.5D Arena** is selected at runtime and consumes the same interpolated `render-snapshot-v1` plus the same recorded render events. Switching views never restarts or advances the match.

## Rendering architecture

`arena-2-5d.ts` owns pure projection, camera-relative sprite direction, wrapped camera yaw, and stable far-to-near ordering. Simulation X/Y, facing, collision radius, tick time, events, and all combat facts remain unchanged. The browser owns view selection, projection camera, pan, zoom, orbit, sprite choice, geometry drawing, and cosmetic effects.

The camera uses a 30-degree ground tilt and deterministic orthographic-oblique mapping. **Orbit** changes presentation yaw in 15-degree steps; **Reset view** restores yaw, pan, and zoom. Wheel zoom, drag pan, click selection, and selected-combatant follow continue to work. Follow uses the copied combatant position in either view.

Solaris bounds form the ground plane. A grid supports depth reading. Each authoritative rectangle obstacle becomes a five-world-unit-tall cosmetic prism, but its base exactly matches the copied authoritative min/max X/Y footprint. Height, visible side faces, and occlusion are presentation only and imply no elevation, collision, cover, or LOS rule.

Combatants and obstacles share a stable camera-depth list and render far-to-near, with stable identity tie-breaking. Directional PNGs remain upright billboards. Their selected frame is the authoritative world facing rotated into camera space; the bitmap itself is not continuously rotated like a top-down token. Missing images use an upright labeled silhouette with a ground shadow. The existing Auto/Sprites/Primitives modes and collision-footprint overlay remain available.

## LIVE, replay, and effects

LIVE and REPLAY use the unchanged `SandboxFrame` source contract. Timeline scrubbing, destruction markers, start/end, speed, pause, restart, return-to-live, selection, and follow are renderer-independent. The same Stage 11C effect-event rebuild drives 2D and 2.5D fire lines, hit/damage rings, and destruction state. In 2.5D, event endpoints receive only cosmetic visual height; recorded event meaning and timing are unchanged.

## Verification

Automated tests cover deterministic coordinate projection, cosmetic height, all eight camera-relative sprite directions and angle wrap, stable depth order before/after orbit, camera yaw normalization, and unchanged copied replay snapshot identity after both-view calculations. Existing presentation tests continue to cover asset fallback, replay fidelity, seeking, effects, capture non-interference, and camera follow.

Manual Chrome verification used a fresh explicitly navigated local tab and confirmed:

- LIVE 2D/2.5D switching without restarting the match;
- angled ground plane, dimensional blockers, depth order, camera orbit/reset, pan/zoom, and selected follow;
- Auto directional Light artwork and upright primitive fallback for incomplete chassis art;
- seed `0000000000000004` in replay mode, destruction-marker seeking backward to tick 99, paused replay state, reconstructed wreck/effect input, selection, target line, and return to LIVE;
- live seeds `000000000000006e` and `0000000000000239`, including crowded combat, firing lines, damage/destruction, and final battlefield preservation;
- responsive layout at 390×844 CSS pixels: the canvas measured 363×432, retained the full arena and eight identities, and placed controls below it rather than shrinking the arena to desktop-column width.

The representative eight-combatant view remained visually smooth at 1× and 4× during inspection. A local Node micro-check completed 100,000 projection calls in 8.73 ms and 100,000 stable 13-object depth sorts in 57.98 ms. The browser normally performs only tens of projections and one such sort per frame; no authoritative simulation cost changes. Precise GPU/frame-time telemetry is not persisted in this bounded prototype.

## Readability and limitations

Numbers, health bars, nose lines, target/path line styles, wreck marks, and selection remain independent of color. The angled plane and blocker top/side contrast improve depth reading. At phone width, the whole arena and participant identities remain visible, while dense debug text intentionally moves below the primary view.

Limitations:

- Existing temporary Light artwork was designed to validate the directional contract, not as final upright 2.5D art. Production silhouettes need a shared foot/contact anchor suitable for billboards.
- Prism height is a fixed cosmetic constant. There is no elevation, shadow map, 3D physics, or gameplay occlusion.
- Depth sorting is object-level painter ordering; intersecting translucent effects and very large future sprites may eventually justify a WebGL depth buffer.
- Directional armor sectors remain clearest in 2D Tactical. The 2.5D prototype preserves the collision overlay and exact facing nose but does not invent projected armor wedges.
- Camera tilt is fixed; orbit, pan, zoom, and follow are sufficient for feasibility but not a final cinematic camera.
- Browser frame cadence was visually smooth but not recorded as authoritative benchmark data.

## Recommendation

**CONDITIONAL GO** for a 2.5D spectator presentation direction. The experiment demonstrates that identical authoritative LIVE and REPLAY data can produce a coherent arena with upright directional sprites, dimensional Solaris blockers, depth, effects, and spectator movement while preserving the tactical view and all deterministic boundaries. Before treating 2.5D as the primary production view, validate purpose-built upright sprite anchors for all four chassis and profile the final-art crowded scene on representative phone hardware. Do not introduce gameplay elevation or migrate frameworks on the strength of this prototype alone.
