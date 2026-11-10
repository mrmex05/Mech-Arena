# Stage 14A — vertical-slice presentation foundation

Stage 14A turns the existing visual sandbox into one coherent single-match spectator flow without changing gameplay. The existing canvas renderer, immutable snapshots, authoritative event mapping, replay capture/seeking, same-seed restart, placeholder sprites, health bars, selection details, and Stage 13 arena/mobility selectors remain in use.

The presentation layer now adds eight deterministic placeholder names with chassis classes, a presentation-only three-second countdown that holds the simulator at tick zero, a compact live status board, a persistent four-entry elimination feed, and a match-end winner/results overlay. Results use existing authoritative placement, damage, hit, and KO data. Replay and restart continue through the existing host; Stage 13E remains available as the opt-in `INNER` arena.

Run `npm run sandbox -- 0000000000000003`, open `http://127.0.0.1:4173/`, and press **Start / Play**. Use **Same-seed restart** for another identical run, or save/load the render replay with the existing controls.

This stage does not add streaming APIs, queues, profiles, progression, economy, new arenas, commentator audio, broadcast scene switching, or a full mobile redesign. Stage 14B should focus on visual polish and broadcast operation: stronger event emphasis, better compact/mobile hierarchy, optional auto-camera behavior, and streamlined operator controls while retaining the one-way presentation boundary.
