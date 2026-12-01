# Local participant admission

Select External participation and Start / Resume. The loop waits for eight submissions unless the operator checks Allow simulated fillers. External viewers enter in FIFO order before fillers. Later arrivals wait for the next match. Manual and Continuous Demo use their existing rosters.

POST JSON to http://127.0.0.1:4173/api/join with Authorization: Bearer followed by the MECH_JOIN_TOKEN environment value (minimum 32 characters). Set the token before launching the server. The listener binds to IPv4 loopback. The operator and local submitting applications share this credential.

Example body:

    {"source":"local","externalUserId":"17","displayName":"Pilot 17","eventId":"join-17"}

Source, externalUserId and eventId each accept 1–64 ASCII letters, digits, periods, underscores or hyphens. Source is case-insensitive. User and event IDs are case-sensitive and scoped to source. Names normalize to NFC, retain letters, combining marks, numbers, spaces, periods, underscores and hyphens, and must have 1–40 code points after cleaning. Input names may contain up to 128 UTF-16 units. Request limit is 2048 bytes.

Accepted submissions return HTTP 201. The queue holds 64 waiting viewers. The adapter remembers the last 1024 accepted event keys and allows 120 authenticated submissions per rolling minute in external mode. Inspect the JSON result for invalid, duplicate-event, queued, active, disabled, full or rate-limit. Active viewers may submit a fresh event at results or after Stop Now. Rejected events can be retried. All queue, counter and deduplication state is in memory. The operator counters cover join events, excluding transport authentication failures.

From PowerShell in the repository:

    $env:MECH_JOIN_TOKEN=[guid]::NewGuid().ToString("N")
    Start-Process powershell -ArgumentList '-NoExit','-Command','npm run sandbox -- 0000000000000003'
    1..8 | ForEach-Object { .\scripts\join-local.ps1 "viewer-$_" "Pilot $_" }

Select External participation in the browser before running the third command. Both shells inherit the token from the same session. The helper uses default port 4173.
