# Placeholder Mech Art Integration

The supplied `Light Skirmisher`, `Medium Generalist`, `Heavy Fire Support`, and `Assault Brawler` idle rotations are connected to the existing `light-v1`, `medium-v1`, `heavy-v1`, and `assault-v1` presentation assets. The unrelated `Large` folder is intentionally not imported.

Each requested class supplied all eight 256×256 transparent PNG directions. Source names map directly to the renderer convention: `north` → `n`, `north-east` → `ne`, and so on. The art therefore preserves the existing heading contract: east is zero radians, north is positive π/2, and south is negative π/2. No image is mirrored, rotated, or substituted for another direction.

`scripts/import-placeholder-mech-art.ps1` performs the bounded conversion. It uses one 88/256 scale for every class and direction, recenters the visible alpha footprint horizontally, places the lowest visible pixel on row 90 above a shared row-91 contact line on a transparent 96×96 canvas, and writes 32-bit RGBA PNGs. The tactical view keeps the centered `(0.5, 0.5)` anchor. The 2.5D view uses the common `(0.5, 91/96)` ground/contact anchor so direction changes do not move a mech's feet around its authoritative world position. Chassis-specific `visualWorldDiameter` values remain unchanged.

All entries remain marked as development artwork. The renderer's existing requested-direction-to-primitive fallback is unchanged, so a missing, invalid, or failed frame still renders safely. Asset loading and drawing remain presentation-only and do not consume simulation RNG or alter snapshots, replays, combat rules, or the certified baseline.

Validation consists of the asset validator, presentation tests for all four complete sets and both anchors, the full automated suite, and the existing combat-baseline certification. Visual inspection should cover both **2D Tactical** and **2.5D Arena**, including direction changes and camera orbit.
