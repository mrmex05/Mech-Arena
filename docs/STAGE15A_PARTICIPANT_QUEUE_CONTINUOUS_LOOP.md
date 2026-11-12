# Stage 15A — participant queue and continuous match loop

Stage 15A wraps the existing `SandboxMatchHost` with a presentation/orchestration-only `ContinuousMatchLoop`. Manual mode still delegates to one host and preserves same-seed restart and replay behavior. Continuous Demo dequeues eight deterministic simulated viewers in FIFO order, maps them to stable combatant order, creates a fresh host, runs the existing countdown and match, holds results for five seconds, records a ten-match in-memory history, refills the queue, and starts again.

Seeds advance reproducibly from the entered base seed (`base`, `base + 1`, and so on, wrapping at 64 bits). Simulated viewers have deterministic IDs and display names. The queue refills to sixteen immediately before admission, leaving eight waiting after each roster is selected. Empty and underfilled queues therefore recover without operator input; there is no persistence or external ingestion.

Run `npm run sandbox -- 0000000000000003`, open `http://127.0.0.1:4173/`, select **Continuous Demo**, and press **Start / Resume**. Pause freezes both countdown/match ticks and result-hold timing. **Stop After Current Match** records the result and returns idle after its result screen. **Stop Now** freezes the current host immediately without creating a partial history record. Switch back to Manual mode while idle for ordinary same-seed restart and replay operation.

Stage 15B should introduce an external participation adapter behind the queue boundary, with validation, rate limiting, disconnect/rejoin policy, and explicit fallback to simulated viewers. Platform APIs, authentication, persistence, progression, economy, and gameplay changes remain out of scope.
