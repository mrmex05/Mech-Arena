# Art Handoff

This document tells an art contributor what can safely be assumed while simulation work continues. It is not a production art specification.

## Safe assumptions

- The simulation uses continuous 2D world-space positions.
- Internal facing is continuous in radians, counterclockwise from positive X.
- The intended initial presentation is top-down eight-direction mech sprites.
- The renderer quantizes continuous simulation facing into N/NE/E/SE/S/SW/W/NW presentation directions while authoritative facing remains continuous.
- Art must not force simulation movement or turning onto an eight-direction grid.
- The current arena is a provisional diagnostic layout, not final environment art.
- Light, Medium, Heavy, and Assault are diagnostic archetypes, not final production chassis.
- Collision radii are simulation values and are not final sprite dimensions or silhouettes.
- A Canvas renderer, camera, primitive effects, and initial directional PNG pipeline are implemented. Animation, audio, final effects, and final art are not.
- Future presentation consumes simulation snapshots/events; it does not control combat state.

## Safe to work on now

Work may be exploratory and non-binding:

- Mech visual-language and style studies.
- Top-down silhouette studies for Light, Medium, Heavy, and Assault readability.
- Eight-direction readability tests using continuous-facing examples.
- Scale and visual-separation experiments for an eight-mech arena view.
- Experiments distinguishing front, rear, and side orientation at livestream viewing sizes.
- Arena visual-language exploration inspired by a compact Solaris-style venue.
- Non-binding mockups for health, heat, targeting, weapon fire, and wreck readability.
- Palette, contrast, and broadcast-compression tests.

Label exploratory work clearly. Do not encode diagnostic chassis or arena geometry as final lore/content.

## Do not lock yet

The following renderer-facing specifications are unresolved unless a later approved authority defines them:

- Final production sprite resolution or world-unit scale beyond the Stage 11B 96×96 preview contract.
- Final pivot/origin placement beyond the Stage 11B centered preview anchor, and final collision-to-sprite alignment.
- Any direction scheme beyond Stage 11B's fixed eight half-open compass bins; mirroring is not used by the initial contract.
- Animation names, frame counts, timing, blending, and locomotion cadence.
- Chassis damage states, destruction/wreck variants, or component breakage visuals.
- Weapon hardpoint locations, muzzle sockets, projectile origins, and recoil animation.
- Beam, ballistic, missile, impact, heat, smoke, and environmental-pressure effects.
- Final camera framing, zoom, safe zones, overlays, and livestream composition.
- Final obstacle shapes, arena materials, elevation, cover language, or destructibility.
- Final compression, atlas strategy, color-space policy, or engine import settings beyond the Stage 11B separate transparent-PNG preview workflow.
- Production factions, chassis identities, lore, rarity language, and cosmetics.

Locking these now would create rework because the renderer and production content milestones have not begun.

## Current diagnostic geometry

The current arena is centered at `(0, 0)`, spans 120 by 90 provisional world units, and contains five axis-aligned rectangular blockers. It exists to test LOS and navigation lanes. It should inform readability experiments only, not final asset dimensions or composition.

The simulation keeps live combatants from overlapping their configured collision circles. Visual silhouettes may extend beyond those circles later, but the renderer must preserve a readable relationship between perceived size and collision footprint.

## Handoff back to simulation and renderer work

For each exploration, provide:

- The viewing size and assumed camera framing.
- Direction set and angle convention used.
- Whether frames are original or mirrored.
- Any assumed pivot, footprint, hardpoint, or animation rule.
- Which assumptions are exploratory versus recommended.
- Source files and exported previews separately.

Do not request simulation changes merely to accommodate an exploratory asset. Raise the constraint for architecture/art review first.

## Combat Baseline v0.1 renderer gate

The approved movement/facing contract, directional armor, and generic tactical AI are integrated and deterministically certified. Major movement/tactical loops are absent and the combat pipeline remains stable, so the `combat-baseline-v0.1` tag authorizes visual combat sandbox/renderer foundation work. The renderer must consume authoritative simulation output and must not become gameplay authority. Final balance, pilot skill, initiative, progression, livestream integration, persistence, and accounts are not renderer prerequisites.

Stage 11A now provides the primitive replacement seam: continuous authoritative position/facing and collision radius enter `render-snapshot-v1`, while Canvas draws a temporary numbered body, nose, health, armor-sector ring, and wreck mark. Future art should replace these drawing functions without changing simulation state, snapshot semantics, continuous-facing physics, or collision geometry.

Stage 11A.5 records deterministic renderer-inspection seeds for dominant/early-eliminated Assaults, high-placement Light/Medium/Heavy outcomes, strong multi-attacker pressure, rear exposure, longest duration, and median duration. Use the audit artifact rather than hand-picked anecdotes when choosing visual review cases.

## Stage 11B artist preview contract

The bounded initial contract is eight separate transparent PNGs per presentation identity, each exactly 96×96 pixels and named `n.png`, `ne.png`, `e.png`, `se.png`, `s.png`, `sw.png`, `w.png`, `nw.png`. Put them under `assets/mechs/light`, `medium`, `heavy`, or `assault`. Keep the ground/contact center at the same centered anchor in every frame; do not crop each direction independently. Pixel size and visual scale do not define collision size.

Run `npm run sandbox`, open `http://127.0.0.1:4173`, refresh after replacing images, choose Auto/Sprites/Primitives, and expand Asset validation to see completeness plus an eight-frame preview. Missing or bad art falls back to numbered primitives instead of stopping a match. See `docs/STAGE11B_RENDERER_ASSET_REPLAY_FOUNDATION.md` for the non-programmer workflow and replay commands.

Stage 11C adds a draggable recorded-match timeline, destruction markers, and selected-combatant follow camera. These are inspection tools only and add no new art requirement. Artists can now pause and scrub repeatedly across facing changes to inspect anchor stability using the same Stage 11B assets.

Stage 11D can display the same eight directional files as upright camera-facing billboards. The current centered development anchor is sufficient for feasibility, but production 2.5D art should keep one consistent ground/contact point across all directions and leave transparent room above it. Do not change collision geometry to fit a silhouette. Use 2D Tactical to inspect exact continuous facing and 2.5D Arena to inspect camera-relative frame choice, apparent scale, and anchor stability.
