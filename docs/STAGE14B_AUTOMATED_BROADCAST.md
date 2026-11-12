# Stage 14B — automated broadcast presentation

Stage 14B adds a small deterministic camera director to the existing Stage 14A sandbox. It consumes copied render snapshots and events only. Eliminations outrank damage, hits, and firing; the director frames attacker and target for three simulation seconds, then returns to the active-combatant cluster. Match end frames the authoritative winner. Backward replay seeks reset held focus before rebuilding from the sought frame.

Auto Camera is on by default. The operator panel keeps Start/Play, Pause, same-seed restart, Auto Camera, replay endpoints, speed, seed, arena, mobility, and replay controls together. Dragging, zooming, orbiting, resetting, double-clicking, or enabling selected-combatant follow switches Auto Camera off. Press **Auto Camera: OFF** to re-enable it.

Run `npm run sandbox -- 0000000000000003`, open `http://127.0.0.1:4173/`, and press **Start / Play**. This stage changes no authoritative combat, content, RNG, terrain, or spawn data.
